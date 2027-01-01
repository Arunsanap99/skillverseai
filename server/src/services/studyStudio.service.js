import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { PDFDocument } from 'pdf-lib';
import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { db as adminDb } from '../config/firebase.js';
import { renderNotesPdfWithPlaywright } from './pdfNotesRenderer.service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REPO_ROOT = path.resolve(__dirname, '../../..');
const PYTHON_EXE = path.join(REPO_ROOT, 'ai-study-env', 'Scripts', 'python.exe');
const WORKER_PY = path.resolve(__dirname, '../../python/study_worker.py');
const STORAGE_ROOT = path.resolve(__dirname, '../../storage/study-studio');
const CHROMA_DIR = path.join(STORAGE_ROOT, 'chroma');
const LOCAL_STORE_PATH = path.join(STORAGE_ROOT, 'local_store.json');
const PENDING_WRITES_PATH = path.join(STORAGE_ROOT, 'pending_firestore_writes.json');
const PENDING_OVERFLOW_PATH = path.join(STORAGE_ROOT, 'pending_firestore_overflow.jsonl');

fs.mkdirSync(STORAGE_ROOT, { recursive: true });
fs.mkdirSync(CHROMA_DIR, { recursive: true });

export const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.docx',
  '.pptx',
  '.txt',
  '.md',
  '.png',
  '.jpg',
  '.jpeg',
]);

// Bounded concurrency queue (1 worker avoids ChromaDB SQLite write-lock races)
const MAX_CONCURRENT_JOBS = 1;
let activeWorkers = 0;
const jobQueue = [];
const memoryJobs = new Map();
const memoryCollections = new Map(); // collectionName -> Map<id, doc>

// Hydrate local durable fallback store on startup so jobs/lessons survive server restarts even if Firestore times out
try {
  if (fs.existsSync(LOCAL_STORE_PATH)) {
    const raw = JSON.parse(fs.readFileSync(LOCAL_STORE_PATH, 'utf-8'));
    for (const [col, entries] of Object.entries(raw || {})) {
      const m = new Map(Object.entries(entries || {}));
      memoryCollections.set(col, m);
    }
  }
} catch (_) {}

function flushLocalStore() {
  try {
    const out = {};
    for (const [col, m] of memoryCollections.entries()) {
      out[col] = Object.fromEntries(m.entries());
    }
    fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(out), 'utf-8');
  } catch (_) {}
}

function getMemCol(col) {
  if (!memoryCollections.has(col)) memoryCollections.set(col, new Map());
  return memoryCollections.get(col);
}

function sanitizeId(raw = '') {
  return String(raw).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

export function getUserDocDir(uid, docId) {
  const safeUid = sanitizeId(uid);
  const safeDoc = sanitizeId(docId);
  if (!safeUid || !safeDoc) throw new Error('Invalid userId or documentId');
  const dir = path.join(STORAGE_ROOT, 'files', safeUid, safeDoc);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

let firestoreCooldownUntil = 0;
const USER_LIST_CACHE_TTL = env.NODE_ENV === 'production' ? 10 * 60 * 1000 : 2 * 60 * 1000;
const MAX_LIST_CACHE_ENTRIES = 500;
const MAX_PENDING_WRITES = 300;
const userListCache = new Map(); // `${col}:${uid}` -> { ts, items }
const inFlightUserLists = new Map(); // `${col}:${uid}` -> Promise<items>
const pendingFirestoreWrites = new Map(); // `${col}:${id}` -> { col, id, payload, queuedAt }
let flushingPending = false;
let overflowCount = 0;

function persistPendingWrites() {
  try {
    const tmp = `${PENDING_WRITES_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(Object.fromEntries(pendingFirestoreWrites.entries())), 'utf-8');
    fs.renameSync(tmp, PENDING_WRITES_PATH);
  } catch (err) {
    logger.warn({ err: err.message }, 'Failed to persist pending Firestore writes queue');
  }
}

function hydratePendingWrites() {
  try {
    if (!fs.existsSync(PENDING_WRITES_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(PENDING_WRITES_PATH, 'utf-8'));
    for (const [key, item] of Object.entries(raw || {})) {
      if (item?.col && item?.id && item?.payload) {
        pendingFirestoreWrites.set(key, item);
      }
    }
  } catch (err) {
    logger.warn({ err: err.message }, 'Failed to hydrate pending Firestore writes queue');
  }
}

hydratePendingWrites();

function quarantineOverflowWrite(entry) {
  overflowCount += 1;
  try {
    fs.appendFileSync(
      PENDING_OVERFLOW_PATH,
      JSON.stringify({ ...entry, quarantinedAt: new Date().toISOString() }) + '\n',
      'utf-8'
    );
  } catch (err) {
    logger.error({ err: err.message, col: entry?.col, id: entry?.id }, 'Failed to quarantine overflow pending write');
  }
  logger.warn({ col: entry?.col, id: entry?.id, overflowCount }, 'Pending Firestore write overflow quarantined (no silent drop)');
}

function invalidateUserListCache(col, uid) {
  if (!uid) return;
  userListCache.delete(`${col}:${uid}`);
}

function setUserListCache(key, items) {
  if (userListCache.size >= MAX_LIST_CACHE_ENTRIES) {
    const oldestKey = userListCache.keys().next().value;
    if (oldestKey) userListCache.delete(oldestKey);
  }
  userListCache.set(key, { ts: Date.now(), items });
}

function isFirestoreAvailable() {
  return Boolean(adminDb) && Date.now() >= firestoreCooldownUntil;
}

function isQuotaExhaustedErr(err) {
  const code = err?.code;
  const msg = String(err?.message || '');
  return code === 8 || /RESOURCE_EXHAUSTED|quota exceeded/i.test(msg);
}

function handleFirestoreErr(err) {
  if (isQuotaExhaustedErr(err)) {
    firestoreCooldownUntil = Date.now() + 15 * 60 * 1000; // 15m cooldown — never retry quota errors
  } else if (/timeout|unavailable|deadline/i.test(String(err?.message || ''))) {
    firestoreCooldownUntil = Date.now() + 30_000;
  }
}

function queuePendingWrite(col, id, payload) {
  const key = `${col}:${id}`;
  const existing = pendingFirestoreWrites.get(key);
  const incomingTs = Date.parse(payload?.updatedAt || '') || 0;
  const existingTs = Date.parse(existing?.payload?.updatedAt || '') || 0;
  // Never overwrite a newer queued write with a stale snapshot.
  if (existing && existingTs > incomingTs) {
    return { queued: false, reason: 'stale_skipped' };
  }
  if (pendingFirestoreWrites.size >= MAX_PENDING_WRITES && !existing) {
    const oldestKey = pendingFirestoreWrites.keys().next().value;
    if (oldestKey) {
      const oldest = pendingFirestoreWrites.get(oldestKey);
      pendingFirestoreWrites.delete(oldestKey);
      if (oldest) quarantineOverflowWrite(oldest);
    }
  }
  pendingFirestoreWrites.set(key, { col, id, payload, queuedAt: Date.now() });
  persistPendingWrites();
  return { queued: true, size: pendingFirestoreWrites.size };
}

export function getPendingWriteStats() {
  return {
    pendingCount: pendingFirestoreWrites.size,
    overflowCount,
    maxQueueSize: MAX_PENDING_WRITES,
    cooldownActive: Date.now() < firestoreCooldownUntil,
    cooldownUntil: firestoreCooldownUntil ? new Date(firestoreCooldownUntil).toISOString() : null,
  };
}

async function flushPendingFirestoreWrites(maxBatch = 20) {
  if (flushingPending || pendingFirestoreWrites.size === 0 || !isFirestoreAvailable()) return { flushed: 0, skipped: true };
  flushingPending = true;
  let flushed = 0;
  try {
    const entries = Array.from(pendingFirestoreWrites.entries()).slice(0, maxBatch);
    for (const [key, item] of entries) {
      if (!isFirestoreAvailable()) break;
      const queuedTs = Date.parse(item.payload?.updatedAt || '') || 0;
      const latestMem = getMemCol(item.col).get(item.id);
      const latestTs = Date.parse(latestMem?.updatedAt || '') || 0;
      const toWrite = latestMem && latestTs >= queuedTs ? latestMem : item.payload;
      const writtenTs = Date.parse(toWrite?.updatedAt || '') || 0;
      try {
        await Promise.race([
          adminDb.collection(item.col).doc(item.id).set(toWrite, { merge: true }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('Firestore timeout')), 2500)),
        ]);
        // Only remove from queue if no newer write arrived while this flush was in flight.
        const current = pendingFirestoreWrites.get(key);
        const currentTs = Date.parse(current?.payload?.updatedAt || '') || 0;
        if (!current || currentTs <= writtenTs) {
          pendingFirestoreWrites.delete(key);
        }
        flushed += 1;
      } catch (err) {
        handleFirestoreErr(err);
        break;
      }
    }
    if (flushed > 0) persistPendingWrites();
    return { flushed, remaining: pendingFirestoreWrites.size };
  } finally {
    flushingPending = false;
  }
}

export { queuePendingWrite, flushPendingFirestoreWrites, hydratePendingWrites };

async function saveDoc(col, id, data) {
  const existing = getMemCol(col).get(id) || {};
  const payload = { ...existing, ...data, id, updatedAt: new Date().toISOString() };
  getMemCol(col).set(id, payload);
  invalidateUserListCache(col, payload.userId || existing.userId);
  flushLocalStore();
  if (isFirestoreAvailable()) {
    try {
      await Promise.race([
        adminDb.collection(col).doc(id).set(payload, { merge: true }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('Firestore timeout')), 2500)),
      ]);
      if (pendingFirestoreWrites.delete(`${col}:${id}`)) {
        persistPendingWrites();
      }
      if (pendingFirestoreWrites.size > 0) {
        void flushPendingFirestoreWrites(10);
      }
    } catch (err) {
      handleFirestoreErr(err);
      queuePendingWrite(col, id, payload);
      logger.warn({ col, id, pending: pendingFirestoreWrites.size, err: err.message }, 'Study Firestore write queued for recovery');
    }
  } else {
    queuePendingWrite(col, id, payload);
  }
  return payload;
}

async function getDocById(col, id) {
  if (isFirestoreAvailable()) {
    try {
      const snap = await Promise.race([
        adminDb.collection(col).doc(id).get(),
        new Promise((_, rej) => setTimeout(() => rej(new Error('Firestore timeout')), 2500)),
      ]);
      if (snap.exists) {
        const d = { id: snap.id, ...snap.data() };
        getMemCol(col).set(id, d);
        return d;
      }
    } catch (err) {
      handleFirestoreErr(err);
    }
  }
  return getMemCol(col).get(id) || null;
}

async function listUserDocs(col, uid) {
  const memItems = Array.from(getMemCol(col).values()).filter((d) => d.userId === uid);
  const cacheKey = `${col}:${uid}`;
  const cached = userListCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < USER_LIST_CACHE_TTL) {
    return cached.items;
  }
  if (!isFirestoreAvailable()) {
    return memItems;
  }
  if (inFlightUserLists.has(cacheKey)) {
    return inFlightUserLists.get(cacheKey);
  }
  const reqPromise = (async () => {
    try {
      const snap = await Promise.race([
        adminDb.collection(col).where('userId', '==', uid).get(),
        new Promise((_, rej) => setTimeout(() => rej(new Error('Firestore timeout')), 2500)),
      ]);
      const merged = new Map();
      snap.forEach((d) => {
        const item = { id: d.id, ...d.data() };
        merged.set(d.id, item);
        getMemCol(col).set(d.id, item);
      });
      memItems.forEach((item) => {
        if (!merged.has(item.id)) merged.set(item.id, item);
      });
      const result = Array.from(merged.values());
      setUserListCache(cacheKey, result);
      return result;
    } catch (err) {
      handleFirestoreErr(err);
      if (memItems.length > 0) setUserListCache(cacheKey, memItems);
      return memItems;
    } finally {
      inFlightUserLists.delete(cacheKey);
    }
  })();
  inFlightUserLists.set(cacheKey, reqPromise);
  return reqPromise;
}

async function deleteDocById(col, id) {
  const existing = getMemCol(col).get(id);
  getMemCol(col).delete(id);
  if (existing?.userId) invalidateUserListCache(col, existing.userId);
  flushLocalStore();
  if (isFirestoreAvailable()) {
    try {
      await Promise.race([
        adminDb.collection(col).doc(id).delete(),
        new Promise((_, rej) => setTimeout(() => rej(new Error('Firestore timeout')), 2500)),
      ]);
    } catch (err) {
      handleFirestoreErr(err);
    }
  }
}

function runPythonWorker(args, onStage) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(PYTHON_EXE)) {
      return reject(new Error('PYTHON_WORKER_UNAVAILABLE'));
    }
    const cleanPath = (process.env.PATH || '')
      .split(path.delimiter)
      .filter((p) => p && p !== '.' && fs.existsSync(p))
      .join(path.delimiter);

    let child;
    try {
      child = spawn(PYTHON_EXE, [WORKER_PY, ...args], {
        cwd: REPO_ROOT,
        env: { ...process.env, PATH: cleanPath, PYTHONIOENCODING: 'utf-8' },
        windowsHide: true,
      });
    } catch (spawnErr) {
      return reject(spawnErr);
    }

    let stdout = '';
    let stderr = '';
    let settled = false;
    const finish = (fn, val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn(val);
    };

    child.on('error', (err) => {
      finish(reject, err);
    });
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      const text = chunk.toString();
      stderr += text;
      for (const line of text.split(/\r?\n/)) {
        if (line.startsWith('STAGE:')) {
          onStage?.(line.slice(6).trim());
        }
      }
    });

    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch (_) {}
      finish(reject, new Error('Document processing timed out after 180s'));
    }, 180000);

    child.on('close', (code) => {
      if (code === 0) {
        try {
          const lastLine = stdout.trim().split(/\r?\n/).pop() || '{}';
          finish(resolve, JSON.parse(lastLine));
        } catch (err) {
          finish(resolve, { ok: true, raw: stdout.trim() });
        }
      } else {
        finish(reject, new Error(stderr.trim() || stdout.trim() || `Worker exited with code ${code}`));
      }
    });
  });
}

async function processDocumentNodeFallback({ filePath, title }) {
  const ext = path.extname(filePath || '').toLowerCase();
  if (ext === '.txt' || ext === '.md') {
    const rawText = fs.readFileSync(filePath, 'utf-8').slice(0, 120000);
    return {
      pageCount: 1,
      chunkCount: Math.max(1, Math.ceil(rawText.length / 1200)),
      pages: [{ page: 1, heading: title || 'Document', text: rawText.slice(0, 1800) }],
    };
  }
  if (ext === '.docx') {
    try {
      const result = await mammoth.extractRawText({ path: filePath });
      const rawText = String(result?.value || '').trim().slice(0, 120000);
      if (rawText) {
        const pageChunks = [];
        for (let i = 0; i < rawText.length && pageChunks.length < 120; i += 1800) {
          pageChunks.push({
            page: pageChunks.length + 1,
            heading: pageChunks.length === 0 ? (title || 'Word Document') : `Section ${pageChunks.length + 1}`,
            text: rawText.slice(i, i + 1800),
          });
        }
        return {
          pageCount: pageChunks.length,
          chunkCount: pageChunks.length,
          pages: pageChunks,
        };
      }
    } catch (err) {
      logger.warn({ err: err.message, filePath }, 'DOCX mammoth fallback failed');
    }
  }
  if (ext === '.pdf') {
    let parser;
    try {
      const bytes = fs.readFileSync(filePath);
      parser = new PDFParse({ data: bytes });
      const parsed = await parser.getText();
      const rawPages = Array.isArray(parsed?.pages) ? parsed.pages : [];
      const count = Math.max(1, Number(parsed?.total) || rawPages.length || 1);
      const extractedPages = rawPages.slice(0, 120).map((p, idx) => ({
        page: Number(p?.num) || idx + 1,
        heading: idx === 0 ? (title || 'PDF Document') : `Page ${Number(p?.num) || idx + 1}`,
        text: String(p?.text || '').trim().slice(0, 1800),
      }));
      const hasAnyText = extractedPages.some((p) => p.text.length > 0);
      if (hasAnyText) {
        return {
          pageCount: count,
          chunkCount: extractedPages.filter((p) => p.text.length > 0).length,
          pages: extractedPages,
        };
      }
      // Scanned / image-only PDF: report clearly instead of pretending text exists
      return {
        pageCount: count,
        chunkCount: 0,
        pages: [{
          page: 1,
          heading: title || 'PDF Document',
          text: `Scanned or image-based PDF (${count} page${count > 1 ? 's' : ''}). No selectable text layer found; visual page view is used for reading and AI explanations.`,
        }],
      };
    } catch (err) {
      logger.warn({ err: err.message, filePath }, 'PDFParse text extraction failed; falling back to pdf-lib page count');
      try {
        const bytes = fs.readFileSync(filePath);
        const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const count = Math.max(1, pdfDoc.getPageCount());
        return {
          pageCount: count,
          chunkCount: 0,
          pages: [{
            page: 1,
            heading: title || 'PDF Document',
            text: `${title || 'PDF Document'} (${count} page${count > 1 ? 's' : ''}). Text could not be extracted automatically.`,
          }],
        };
      } catch {
        return {
          pageCount: 1,
          chunkCount: 0,
          pages: [{ page: 1, heading: title || 'PDF Document', text: `${title || 'PDF Document'} uploaded.` }],
        };
      }
    } finally {
      if (parser) {
        await parser.destroy().catch(() => {});
      }
    }
  }
  return {
    pageCount: 1,
    chunkCount: 0,
    pages: [{ page: 1, heading: title || 'Document', text: `${title || 'Document'} uploaded.` }],
  };
}

async function updateJob(jobId, patch) {
  const prev = memoryJobs.get(jobId) || {};
  const next = { ...prev, ...patch, id: jobId, updatedAt: new Date().toISOString() };
  memoryJobs.set(jobId, next);
  await saveDoc('studyProcessingJobs', jobId, next);
  return next;
}

function drainQueue() {
  while (activeWorkers < MAX_CONCURRENT_JOBS && jobQueue.length > 0) {
    const task = jobQueue.shift();
    activeWorkers += 1;
    processIngestionJob(task)
      .catch(() => {})
      .finally(() => {
        activeWorkers -= 1;
        drainQueue();
      });
  }
}

async function processIngestionJob({ jobId, uid, docId, filePath, previewPdfPath, workspaceId, title }) {
  try {
    await updateJob(jobId, { stage: 'validating', status: 'processing', progress: 15 });
    const resultJsonPath = path.join(path.dirname(filePath), 'ingest_result.json');

    let res;
    let fullPages = [];
    let embeddingModel = 'all-MiniLM-L6-v2';
    let embeddingDim = 384;
    let hasPreviewPdf = Boolean(previewPdfPath && fs.existsSync(previewPdfPath));

    if (fs.existsSync(PYTHON_EXE)) {
      res = await runPythonWorker(
        [
          'ingest',
          '--input',
          filePath,
          '--output-json',
          resultJsonPath,
          '--chroma-dir',
          CHROMA_DIR,
          '--user-id',
          uid,
          '--workspace-id',
          workspaceId || '',
          '--document-id',
          docId,
          '--title',
          title || path.basename(filePath),
          '--preview-pdf',
          previewPdfPath || '',
        ],
        async (stage) => {
          const pctMap = {
            extracting_text: 30,
            running_ocr: 45,
            chunking: 60,
            generating_embeddings: 75,
            indexing: 90,
          };
          await updateJob(jobId, { stage, status: 'processing', progress: pctMap[stage] || 50 });
          await saveDoc('studyDocuments', docId, { userId: uid, status: stage, processingStage: stage });
        }
      );

      if (fs.existsSync(resultJsonPath)) {
        const parsed = JSON.parse(fs.readFileSync(resultJsonPath, 'utf-8'));
        fullPages = Array.isArray(parsed.pages) ? parsed.pages : [];
        embeddingModel = parsed.embeddingModel || embeddingModel;
        embeddingDim = parsed.embeddingDim || embeddingDim;
        hasPreviewPdf = Boolean(parsed.previewPdf && fs.existsSync(parsed.previewPdf));
      }
    } else {
      // Cloud Linux / Render fallback: never crash spawning a missing Windows python.exe
      logger.info({ docId }, 'Python worker unavailable on this host — using Node.js PDF fallback ingestion');
      const fallback = await processDocumentNodeFallback({ filePath, title });
      res = { pageCount: fallback.pageCount, chunkCount: fallback.chunkCount, usedOcr: false };
      fullPages = fallback.pages;
      embeddingModel = 'none';
      embeddingDim = 0;
    }

    const existingDoc = getMemCol('studyDocuments').get(docId);
    await saveDoc('studyDocuments', docId, {
      userId: uid,
      ...(!existingDoc?.title && title ? { title } : {}),
      status: 'ready',
      processingStage: 'ready',
      pageCount: res.pageCount || fullPages.length || 1,
      chunkCount: res.chunkCount || 0,
      usedOcr: Boolean(res.usedOcr),
      embeddingModel,
      embeddingDim,
      hasPreviewPdf,
      pages: fullPages.slice(0, 120).map((p) => ({
        page: p.page,
        heading: p.heading,
        text: String(p.text || '').slice(0, 1800),
      })),
    });

    await updateJob(jobId, {
      stage: 'ready',
      status: 'ready',
      progress: 100,
      pageCount: res.pageCount || fullPages.length || 1,
      chunkCount: res.chunkCount || 0,
      usedOcr: Boolean(res.usedOcr),
    });

    await logStudyActivity(uid, {
      type: 'document_processed',
      documentId: docId,
      workspaceId: workspaceId || '',
      title: `Processed ${title}`,
    });
  } catch (err) {
    const message = err?.message || 'Document processing failed';
    await saveDoc('studyDocuments', docId, {
      userId: uid,
      status: 'failed',
      processingStage: 'failed',
      errorMessage: message,
    });
    await updateJob(jobId, {
      stage: 'failed',
      status: 'failed',
      error: message,
    });
  }
}

export async function enqueueDocumentIngestion({
  uid,
  file,
  subjectId = '',
  subject = 'General',
  workspaceId = '',
  workspaceName = '',
}) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw Object.assign(new Error(`Unsupported file type: ${ext}`), { statusCode: 400 });
  }
  const docId = `doc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const jobId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const dir = getUserDocDir(uid, docId);
  const safeName = path.basename(file.originalname || `document${ext}`).replace(/[^a-zA-Z0-9._-]/g, '_');
  const destPath = path.join(dir, safeName);
  if (file.path && fs.existsSync(file.path)) {
    fs.copyFileSync(file.path, destPath);
    try { fs.unlinkSync(file.path); } catch {}
  } else {
    fs.writeFileSync(destPath, file.buffer);
  }

  const previewPdfPath = ['.docx', '.pptx'].includes(ext) ? path.join(dir, 'preview.pdf') : '';

  const docRecord = await saveDoc('studyDocuments', docId, {
    userId: uid,
    title: file.originalname || safeName,
    fileName: safeName,
    fileType: ext.slice(1).toUpperCase(),
    mimeType: file.mimetype || 'application/octet-stream',
    fileSize: file.size || (file.buffer ? file.buffer.length : 0),
    subjectId,
    subject,
    workspaceId,
    workspaceName,
    status: 'uploading',
    processingStage: 'uploading',
    storagePath: destPath,
    previewPdfPath,
    hasPreviewPdf: false,
    pageCount: 0,
    chunkCount: 0,
    createdAt: new Date().toISOString(),
  });

  const jobRecord = await updateJob(jobId, {
    userId: uid,
    documentId: docId,
    workspaceId,
    title: docRecord.title,
    stage: 'uploading',
    status: 'processing',
    progress: 5,
  });

  jobQueue.push({
    jobId,
    uid,
    docId,
    filePath: destPath,
    previewPdfPath,
    workspaceId,
    title: docRecord.title,
  });
  drainQueue();

  return { document: docRecord, job: jobRecord };
}

export async function getJobStatus(uid, jobId) {
  const job = memoryJobs.get(jobId) || (await getDocById('studyProcessingJobs', jobId));
  if (!job) return null;
  if (job.userId !== uid) {
    throw Object.assign(new Error('Forbidden'), { statusCode: 403 });
  }
  return job;
}

export async function queryStudyChunks({ uid, queryText, documentId = '', workspaceId = '', topK = 5 }) {
  if (!fs.existsSync(PYTHON_EXE)) return [];
  try {
    const res = await runPythonWorker([
      'query',
      '--chroma-dir',
      CHROMA_DIR,
      '--user-id',
      uid,
      '--query',
      queryText,
      '--document-id',
      documentId || '',
      '--workspace-id',
      workspaceId || '',
      '--top-k',
      String(topK || 5),
    ]);
    return Array.isArray(res?.chunks) ? res.chunks : [];
  } catch (err) {
    logger.warn({ err: err.message }, 'ChromaDB query error');
    return [];
  }
}

export async function deleteUserDocumentCascade(uid, docId) {
  const existing = await getDocById('studyDocuments', docId);
  if (!existing) return { ok: false, notFound: true };
  if (existing.userId !== uid) {
    throw Object.assign(new Error('Forbidden'), { statusCode: 403 });
  }

  // Delete primary document record immediately so UI/refresh sees deletion right away
  await deleteDocById('studyDocuments', docId);

  // Clean up associated highlights & reading progress owned by this user
  try {
    const highlights = await listUserDocs('studyHighlights', uid);
    await Promise.all(
      highlights.filter((h) => h.documentId === docId).map((h) => deleteDocById('studyHighlights', h.id))
    );
    await deleteDocById('studyReadingProgress', `${uid}__${docId}`);
  } catch (_) {}

  // Clean up ChromaDB vectors & disk directory asynchronously (never block HTTP DELETE)
  runPythonWorker(['delete', '--chroma-dir', CHROMA_DIR, '--user-id', uid, '--document-id', docId]).catch((err) => {
    logger.warn({ docId, err: err.message }, 'ChromaDB vector deletion warning');
  });

  try {
    const dir = getUserDocDir(uid, docId);
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  } catch (_) {}

  return { ok: true, id: docId };
}

export function getDocumentFullPages(uid, docId, fallbackPages = []) {
  try {
    const resultJsonPath = path.join(getUserDocDir(uid, docId), 'ingest_result.json');
    if (fs.existsSync(resultJsonPath)) {
      const parsed = JSON.parse(fs.readFileSync(resultJsonPath, 'utf-8'));
      if (Array.isArray(parsed?.pages) && parsed.pages.length > 0) {
        return parsed.pages;
      }
    }
  } catch (_) {}
  return Array.isArray(fallbackPages) ? fallbackPages : [];
}

function buildGeminiUserParts(userPrompt, imageBase64 = '') {
  const parts = [{ text: userPrompt }];
  const cleanB64 = String(imageBase64 || '').replace(/^data:image\/[a-zA-Z+]+;base64,/, '').trim();
  if (cleanB64 && cleanB64.length < 4 * 1024 * 1024) {
    parts.push({
      inlineData: {
        mimeType: 'image/jpeg',
        data: cleanB64,
      },
    });
  }
  return parts;
}

export async function callGeminiStudy(systemPrompt, userPrompt, maxTokens = 1600, imageBase64 = '', json = false) {
  const geminiKey = (env.GEMINI_API_KEY || '').trim();
  if (geminiKey) {
    const geminiModels = Array.from(new Set([
      env.GEMINI_STUDY_MODEL,
      'gemini-3.5-flash-lite',
      'gemini-3-flash-preview',
      'gemini-3.1-flash-lite',
    ].filter(Boolean)));
    const userParts = buildGeminiUserParts(userPrompt, imageBase64);

    for (const studyModel of geminiModels) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 30000);
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(studyModel)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: userParts }],
            generationConfig: {
              ...(json ? { responseMimeType: 'application/json' } : {}),
              temperature: 0.25,
              maxOutputTokens: maxTokens,
            },
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const txt = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
          if (txt) return txt;
          logger.warn({ model: studyModel }, 'Gemini study call returned empty text');
        } else {
          logger.warn({ model: studyModel, status: res.status }, 'Gemini study call failed with HTTP error');
          if (res.status === 401 || res.status === 403) break;
        }
      } catch (err) {
        logger.warn({ model: studyModel, err: err.message }, 'Gemini study call failed');
      } finally {
        clearTimeout(timer);
      }
    }
  }

  const groqKey = (env.GROQ_API_KEY || '').trim();
  if (groqKey) {
    const groqBase = env.GROQ_API_BASE_URL || 'https://api.groq.com/openai/v1';
    const groqModels = Array.from(new Set([
      env.GROQ_MODEL,
      'openai/gpt-oss-120b',
      'openai/gpt-oss-20b',
    ].filter(Boolean)));

    for (const groqModel of groqModels) {
      try {
        const isReasoningModel = /gpt-oss|o1|o3|r1/i.test(groqModel);
        const res = await fetch(`${groqBase}/chat/completions`, {
          signal: AbortSignal.timeout(25000),
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
          body: JSON.stringify({
            model: groqModel,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            ...(isReasoningModel ? { reasoning_effort: 'low' } : {}),
            temperature: 0.25,
            max_tokens: maxTokens,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const txt = data?.choices?.[0]?.message?.content?.trim() || null;
          if (txt) return txt;
          logger.warn({ model: groqModel }, 'Groq study call returned empty text');
        } else {
          logger.warn({ model: groqModel, status: res.status }, 'Groq study call failed with HTTP error');
          if (res.status === 401 || res.status === 403) break;
        }
      } catch (err) {
        logger.warn({ model: groqModel, err: err.message }, 'Groq study call failed');
      }
    }
  }
  return null;
}

export async function callGeminiStudyStream(
  systemPrompt,
  userPrompt,
  { maxTokens = 1800, imageBase64 = '', onChunk, signal } = {}
) {
  const startedAt = Date.now();
  let ttftMs = null;
  let fullText = '';
  let lastErrorCode = '';
  let lastErrorMessage = '';

  const emit = (delta) => {
    if (!delta) return;
    if (ttftMs === null) ttftMs = Date.now() - startedAt;
    fullText += delta;
    onChunk?.(delta);
  };

  const geminiKey = (env.GEMINI_API_KEY || '').trim();
  if (geminiKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    const onParentAbort = () => controller.abort();
    signal?.addEventListener('abort', onParentAbort, { once: true });

    try {
      const streamModel = env.GEMINI_STUDY_MODEL || 'gemini-3.5-flash-lite';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(streamModel)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(geminiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: buildGeminiUserParts(userPrompt, imageBase64) }],
          generationConfig: {
            temperature: 0.25,
            maxOutputTokens: maxTokens,
          },
        }),
      });

      if (res.ok && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() || '';
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data:')) continue;
            const payload = trimmed.slice(5).trim();
            if (!payload || payload === '[DONE]') continue;
            try {
              const parsed = JSON.parse(payload);
              const parts = parsed?.candidates?.[0]?.content?.parts || [];
              for (const p of parts) {
                if (p.text) emit(p.text);
              }
            } catch (_) {}
          }
        }
        if (fullText.trim()) {
          return {
            text: fullText.trim(),
            provider: 'gemini-2.5-flash',
            ttftMs: ttftMs ?? Date.now() - startedAt,
            totalMs: Date.now() - startedAt,
          };
        }
      } else {
        const errBody = await res.text().catch(() => '');
        if (res.status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(errBody)) {
          lastErrorCode = 'QUOTA_EXHAUSTED';
          lastErrorMessage = 'Gemini API quota temporarily exhausted.';
        } else {
          lastErrorCode = `HTTP_${res.status}`;
          lastErrorMessage = `Gemini API returned HTTP ${res.status}.`;
        }
        logger.warn({ status: res.status, code: lastErrorCode }, 'Gemini stream failed, checking fallback');
      }
    } catch (err) {
      if (signal?.aborted) {
        return { text: fullText.trim(), aborted: true, provider: 'gemini-2.5-flash', ttftMs, totalMs: Date.now() - startedAt };
      }
      lastErrorCode = err?.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK_ERROR';
      lastErrorMessage = err?.message || 'Gemini stream connection failed';
      logger.warn({ err: lastErrorMessage }, 'Gemini stream error');
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onParentAbort);
    }
  } else {
    lastErrorCode = 'MISSING_API_KEY';
    lastErrorMessage = 'GEMINI_API_KEY is not configured.';
  }

  // Fallback to Groq SSE streaming if Gemini failed or quota-limited (text-only fallback)
  const groqKey = (env.GROQ_API_KEY || '').trim();
  if (groqKey && !signal?.aborted) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35000);
    const onParentAbort = () => controller.abort();
    signal?.addEventListener('abort', onParentAbort, { once: true });
    try {
      const streamGroqModel = env.GROQ_MODEL || 'openai/gpt-oss-120b';
      const isReasoningModel = /gpt-oss|o1|o3|r1/i.test(streamGroqModel);
      const res = await fetch(`${env.GROQ_API_BASE_URL || 'https://api.groq.com/openai/v1'}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
        signal: controller.signal,
        body: JSON.stringify({
          model: streamGroqModel,
          stream: true,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          ...(isReasoningModel ? { reasoning_effort: 'low' } : {}),
          temperature: 0.25,
          max_tokens: maxTokens,
        }),
      });
      if (res.ok && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() || '';
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data:')) continue;
            const payload = trimmed.slice(5).trim();
            if (!payload || payload === '[DONE]') continue;
            try {
              const parsed = JSON.parse(payload);
              const delta = parsed?.choices?.[0]?.delta?.content;
              if (delta) emit(delta);
            } catch (_) {}
          }
        }
        if (fullText.trim()) {
          return {
            text: fullText.trim(),
            provider: env.GROQ_MODEL || 'llama-3.3-70b-versatile',
            ttftMs: ttftMs ?? Date.now() - startedAt,
            totalMs: Date.now() - startedAt,
          };
        }
      }
    } catch (err) {
      if (signal?.aborted) {
        return { text: fullText.trim(), aborted: true, provider: 'groq', ttftMs, totalMs: Date.now() - startedAt };
      }
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onParentAbort);
    }
  }

  return {
    text: '',
    errorCode: lastErrorCode || 'PROVIDER_UNAVAILABLE',
    errorMessage: lastErrorMessage || 'AI provider is temporarily unavailable. Please retry.',
    totalMs: Date.now() - startedAt,
  };
}

export async function exportNotesToPdfBuffer({ title = 'Study Notes', content = '', style = 'printed', handwritingStyle = 'Neat Student Pen', formatLabel = '', subject = 'General' }) {
  try {
    return await renderNotesPdfWithPlaywright({ title, content, style, handwritingStyle, formatLabel, subject });
  } catch (err) {
    if (String(err?.message || '').includes('exceeding the 50-page')) throw err;
    logger.warn({ err: err?.message }, 'Playwright PDF renderer failed, falling back to Python worker');
  }
  const tmpDir = fs.mkdtempSync(path.join(STORAGE_ROOT, 'pdfexp_'));
  const inputJson = path.join(tmpDir, 'notes.json');
  const outputPdf = path.join(tmpDir, 'notes.pdf');
  try {
    fs.writeFileSync(inputJson, JSON.stringify({ title, content }), 'utf-8');
    await runPythonWorker(['export_pdf', '--input-json', inputJson, '--output-pdf', outputPdf]);
    if (!fs.existsSync(outputPdf)) {
      throw new Error('PDF export did not produce an output file');
    }
    const pdfBuf = fs.readFileSync(outputPdf);
    const pdfDoc = await PDFDocument.load(pdfBuf);
    const pageCount = pdfDoc.getPageCount();
    if (pageCount > 50) {
      throw new Error(`Exported PDF has ${pageCount} pages, exceeding the 50-page maximum. Condense or split the note.`);
    }
    return pdfBuf;
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch (_) {}
  }
}

export async function logStudyActivity(uid, event) {
  const id = `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  return saveDoc('studyActivity', id, {
    userId: uid,
    ...event,
    createdAt: new Date().toISOString(),
  });
}

export const studyRepository = {
  saveDoc,
  getDocById,
  listUserDocs,
  deleteDocById,
};
