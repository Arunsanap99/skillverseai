import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { db as imageQuotaDb } from '../config/firebase.js';
import { withImageQuota } from '../services/researchImageQuota.service.js';
import fs from 'fs';
import { Router } from 'express';
import multer from 'multer';
import { logger } from '../config/logger.js';
import { authenticate } from '../middleware/authenticate.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import {
  ALLOWED_EXTENSIONS,
  callGeminiStudy,
  callGeminiStudyStream,
  deleteUserDocumentCascade,
  enqueueDocumentIngestion,
  exportNotesToPdfBuffer,
  getDocumentFullPages,
  getJobStatus,
  logStudyActivity,
  queryStudyChunks,
  studyRepository,
} from '../services/studyStudio.service.js';
import {
  generateAiVideoPlaylist,
  generateFlashcardDeck,
  generateGroundedQuiz,
  generateStudyCourse,
  getLearningTrackerSummary,
  regenerateCourseLesson,
  reviewFlashcard,
  sanitizeQuizForActiveTest,
  searchYouTubeEducational,
  submitQuizAttempt,
  summarizeVideoLesson,
  askVideoTeacherAi,
} from '../services/studyStudioPhase2.service.js';
import {
  assistFlashcardWithAi,
  computeCardRetentionPct,
  convertDeckToQuiz,
  createCardsFromQuizMistakes,
  generateSmartFlashcards,
  isCardDue,
  previewFsrsIntervals,
  regenerateSingleCard,
  reviewCardWithFsrs,
  undoLastFsrsReview,
} from '../services/flashcardsFsrs.service.js';
import { getAvailableVoices, regenerateSingleChapter, synthesizeSceneAudio, verifyStudyVideoOwnership } from '../services/studyWhiteboardEngine.service.js';
import {
  controlVideoJob,
  enqueueTopicWithSubVideo,
  enqueueWhiteboardVideo,
  generateVideoCourseBatch,
  getVideoLessonDir,
  reconcileStaleVideoJobs,
  sanitizeVideoLessonDto,
} from '../services/studyVideoQueue.service.js';
import { generateIntelligentStudyPlan, runDeepResearch } from '../services/studyPhase3Extras.service.js';
import {
  clearActiveRun,
  createResearchDraft,
  executeAutonomousResearch,
  exportResearchPdfBuffer,
  generateResearchPlan,
  answerStudyChat,
  registerActiveRun,
  runFollowUpResearch,
  stopActiveRun,
} from '../services/deepResearchEngine.service.js';
import {
  extractUrlContent,
  getProviderHealthReport,
  parseUploadedAttachment,
} from '../services/deepResearchProviders.service.js';
import { buildResearchDocxBuffer } from '../services/deepResearchDocx.service.js';
import { getDynamicModelCatalog } from '../services/deepResearchModels.service.js';
import {
  buildResearchCsvBuffer,
  buildResearchPptxBuffer,
  buildResearchXlsxBuffer,
  generateImageWithCloudflare,
  searchImages,
} from '../services/deepResearchMultimodal.service.js';
import {
  generateAiStudyPlanPreview,
  saveStudyPlan,
  computeIntelligentReschedule,
  detectScheduleConflicts,
  getStudyPlannerStats,
  askStudyPlannerMentor,
  extractSyllabusOcrFromImage,
  syncPlannerActivityProgress,
  pickSubjectColor,
  inferModuleResourceType,
  parseTimeToMinutes,
  minutesToTimeStr,
} from '../services/studyPlanner.service.js';
import {
  generateAcademicNotesStructured,
  streamAcademicNotes,
  transformNoteContent,
} from '../services/smartNotesEngine.service.js';
import {
  getStudentUnlockStatus,
  getYouTubeAnalytics,
  setDailyUnlockLimit,
  unlockVideoForStudent,
} from '../services/youtubeGateway.service.js';

const router = Router();
router.use(authenticate);
router.use((req, res, next) => {
  if (req.method === 'POST' || req.path.includes('/stream')) {
    return aiRateLimiter(req, res, next);
  }
  return next();
});

const uploadTmpDir = path.join(os.tmpdir(), 'skillverse-study-uploads');
try { fs.mkdirSync(uploadTmpDir, { recursive: true }); } catch {}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadTmpDir),
    filename: (_req, file, cb) => {
      const safeExt = path.extname(file.originalname || '').replace(/[^a-zA-Z0-9.]/g, '').slice(0, 10);
      cb(null, `up_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${safeExt}`);
    },
  }),
  limits: { fileSize: 25 * 1024 * 1024 },
});

function getUid(req) {
  return req.user?.uid || req.user?.id || '';
}

function isAdminUser(req) {
  return Boolean(req.user?.admin === true || req.user?.role === 'admin' || req.user?.claims?.admin === true);
}

function assertOwner(item, uid) {
  if (!item) return { status: 404, message: 'Resource not found' };
  if (item.userId !== uid) return { status: 403, message: 'Forbidden' };
  return null;
}

// ─── DASHBOARD OVERVIEW (REAL CALCULATED STATS) ───────────────────────────────
router.get('/dashboard', async (req, res) => {
  try {
    const uid = getUid(req);
    const [subjects, workspaces, documents, notes, activities, progressList] = await Promise.all([
      studyRepository.listUserDocs('studySubjects', uid),
      studyRepository.listUserDocs('studyWorkspaces', uid),
      studyRepository.listUserDocs('studyDocuments', uid),
      studyRepository.listUserDocs('studyNotes', uid),
      studyRepository.listUserDocs('studyActivity', uid),
      studyRepository.listUserDocs('studyReadingProgress', uid),
    ]);

    const sortedActs = [...activities].sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
    const totalStudySeconds = progressList.reduce((sum, p) => sum + Number(p.studySeconds || 0), 0);
    const processedDocuments = documents.filter((d) => d.status === 'ready').length;

    const continueLearning = [...progressList]
      .sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime())
      .slice(0, 6)
      .map((p) => {
        const doc = documents.find((d) => d.id === p.documentId);
        return {
          documentId: p.documentId,
          title: doc?.title || p.documentTitle || 'Study Document',
          subject: doc?.subject || p.subject || 'General',
          lastPage: p.lastPage || 1,
          updatedAt: p.updatedAt,
        };
      })
      .filter((c) => documents.some((d) => d.id === c.documentId));

    return res.json({
      data: {
        stats: {
          totalStudySeconds,
          activeSubjects: subjects.filter((s) => !s.archived).length,
          activeWorkspaces: workspaces.filter((w) => !w.archived).length,
          totalDocuments: documents.length,
          processedDocuments,
          savedNotes: notes.length,
          recentTopicsCount: new Set(sortedActs.slice(0, 10).map((a) => a.title).filter(Boolean)).size,
        },
        continueLearning,
        subjects,
        workspaces,
        recentActivity: sortedActs.slice(0, 15),
      },
    });
  } catch (err) {
    logger.error({ err: err.message }, 'Study dashboard error');
    return res.status(500).json({ error: { message: 'Failed to load study dashboard' } });
  }
});

// ─── SUBJECTS ─────────────────────────────────────────────────────────────────
router.get('/subjects', async (req, res) => {
  const uid = getUid(req);
  const items = await studyRepository.listUserDocs('studySubjects', uid);
  return res.json({ data: { subjects: items } });
});

router.post('/subjects', async (req, res) => {
  const uid = getUid(req);
  const { name, description = '', icon = 'book' } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: { message: 'Subject name is required' } });
  }
  const cleanName = String(name).trim();
  const existing = await studyRepository.listUserDocs('studySubjects', uid);
  if (existing.some((s) => s.name?.toLowerCase() === cleanName.toLowerCase())) {
    return res.status(409).json({ error: { message: 'A subject with that name already exists.' } });
  }
  const id = `subj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const created = await studyRepository.saveDoc('studySubjects', id, {
    userId: uid,
    name: cleanName,
    description: String(description || '').trim(),
    icon,
    archived: false,
    createdAt: new Date().toISOString(),
  });
  await logStudyActivity(uid, { type: 'subject_created', subjectId: id, title: `Created subject ${cleanName}` });
  return res.status(201).json({ data: { subject: created } });
});

router.patch('/subjects/:id', async (req, res) => {
  const uid = getUid(req);
  const item = await studyRepository.getDocById('studySubjects', req.params.id);
  const err = assertOwner(item, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const { name, description, icon, archived } = req.body || {};
  const updated = await studyRepository.saveDoc('studySubjects', req.params.id, {
    ...item,
    ...(name !== undefined ? { name: String(name).trim() } : {}),
    ...(description !== undefined ? { description: String(description) } : {}),
    ...(icon !== undefined ? { icon } : {}),
    ...(archived !== undefined ? { archived: Boolean(archived) } : {}),
  });
  return res.json({ data: { subject: updated } });
});

router.delete('/subjects/:id', async (req, res) => {
  const uid = getUid(req);
  const item = await studyRepository.getDocById('studySubjects', req.params.id);
  const err = assertOwner(item, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  await studyRepository.deleteDocById('studySubjects', req.params.id);
  return res.json({ data: { deleted: true, id: req.params.id } });
});

// ─── WORKSPACES ───────────────────────────────────────────────────────────────
router.get('/workspaces', async (req, res) => {
  const uid = getUid(req);
  const items = await studyRepository.listUserDocs('studyWorkspaces', uid);
  return res.json({ data: { workspaces: items } });
});

router.post('/workspaces', async (req, res) => {
  const uid = getUid(req);
  const { name, subjectId = '', subjectName = 'General', description = '', icon = 'folder' } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: { message: 'Workspace name is required' } });
  }
  const cleanName = String(name).trim();
  const existing = await studyRepository.listUserDocs('studyWorkspaces', uid);
  if (existing.some((w) => w.name?.toLowerCase() === cleanName.toLowerCase() && (w.subjectId || '') === (subjectId || ''))) {
    return res.status(409).json({ error: { message: 'Workspace with this name already exists in this subject.' } });
  }
  const id = `ws_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const created = await studyRepository.saveDoc('studyWorkspaces', id, {
    userId: uid,
    name: cleanName,
    subjectId,
    subjectName,
    description: String(description || '').trim(),
    icon,
    favorite: false,
    archived: false,
    createdAt: new Date().toISOString(),
  });
  await logStudyActivity(uid, { type: 'workspace_created', workspaceId: id, title: `Created workspace ${cleanName}` });
  return res.status(201).json({ data: { workspace: created } });
});

router.patch('/workspaces/:id', async (req, res) => {
  const uid = getUid(req);
  const item = await studyRepository.getDocById('studyWorkspaces', req.params.id);
  const err = assertOwner(item, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const { name, description, icon, favorite, archived, subjectId, subjectName } = req.body || {};
  const updated = await studyRepository.saveDoc('studyWorkspaces', req.params.id, {
    ...item,
    ...(name !== undefined ? { name: String(name).trim() } : {}),
    ...(description !== undefined ? { description: String(description) } : {}),
    ...(icon !== undefined ? { icon } : {}),
    ...(favorite !== undefined ? { favorite: Boolean(favorite) } : {}),
    ...(archived !== undefined ? { archived: Boolean(archived) } : {}),
    ...(subjectId !== undefined ? { subjectId } : {}),
    ...(subjectName !== undefined ? { subjectName } : {}),
  });
  return res.json({ data: { workspace: updated } });
});

router.delete('/workspaces/:id', async (req, res) => {
  const uid = getUid(req);
  const item = await studyRepository.getDocById('studyWorkspaces', req.params.id);
  const err = assertOwner(item, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  await studyRepository.deleteDocById('studyWorkspaces', req.params.id);
  return res.json({ data: { deleted: true, id: req.params.id } });
});

// ─── DOCUMENTS & INGESTION ────────────────────────────────────────────────────
router.get('/documents', async (req, res) => {
  const uid = getUid(req);
  const docs = await studyRepository.listUserDocs('studyDocuments', uid);
  const sorted = [...docs].sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
  return res.json({ data: { documents: sorted } });
});

router.post('/documents/upload', upload.single('file'), async (req, res) => {
  try {
    const uid = getUid(req);
    if (!req.file) {
      return res.status(400).json({ error: { message: 'File is required' } });
    }
    const { subjectId = '', subject = 'General', workspaceId = '', workspaceName = '' } = req.body || {};
    const out = await enqueueDocumentIngestion({
      uid,
      file: req.file,
      subjectId,
      subject,
      workspaceId,
      workspaceName,
    });
    return res.status(202).json({ data: out });
  } catch (err) {
    logger.warn({ err: err.message }, 'Study document upload failed');
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Upload failed' } });
  }
});

router.get('/jobs/:jobId', async (req, res) => {
  try {
    const uid = getUid(req);
    const job = await getJobStatus(uid, req.params.jobId);
    if (!job) return res.status(404).json({ error: { message: 'Job not found' } });
    return res.json({ data: { job } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message } });
  }
});

router.get('/documents/:docId', async (req, res) => {
  const uid = getUid(req);
  const doc = await studyRepository.getDocById('studyDocuments', req.params.docId);
  const err = assertOwner(doc, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  return res.json({ data: { document: doc } });
});

router.get('/documents/:docId/file', async (req, res) => {
  const uid = getUid(req);
  const doc = await studyRepository.getDocById('studyDocuments', req.params.docId);
  const err = assertOwner(doc, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const wantPreview = req.query.preview === 'true' && doc.previewPdfPath && fs.existsSync(doc.previewPdfPath);
  const target = wantPreview ? doc.previewPdfPath : doc.storagePath;
  if (!target || !fs.existsSync(target)) {
    return res.status(404).json({ error: { message: 'Stored file not found on server' } });
  }
  if (wantPreview || doc.fileType === 'PDF') {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${doc.fileName || 'document.pdf'}"`);
  } else {
    res.setHeader('Content-Disposition', `attachment; filename="${doc.fileName || 'document'}"`);
  }
  return fs.createReadStream(target).pipe(res);
});

router.patch('/documents/:docId', async (req, res) => {
  const uid = getUid(req);
  const doc = await studyRepository.getDocById('studyDocuments', req.params.docId);
  const err = assertOwner(doc, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const { title, subjectId, subject, workspaceId, workspaceName } = req.body || {};
  const updated = await studyRepository.saveDoc('studyDocuments', req.params.docId, {
    ...doc,
    ...(title !== undefined ? { title: String(title).trim() } : {}),
    ...(subjectId !== undefined ? { subjectId } : {}),
    ...(subject !== undefined ? { subject } : {}),
    ...(workspaceId !== undefined ? { workspaceId } : {}),
    ...(workspaceName !== undefined ? { workspaceName } : {}),
  });
  return res.json({ data: { document: updated } });
});

router.delete('/documents/:docId', async (req, res) => {
  try {
    const uid = getUid(req);
    const result = await deleteUserDocumentCascade(uid, req.params.docId);
    if (result.notFound) return res.status(404).json({ error: { message: 'Document not found' } });
    return res.json({ data: result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message } });
  }
});

// ─── HIGHLIGHTS & READING PROGRESS ────────────────────────────────────────────
router.get('/highlights', async (req, res) => {
  const uid = getUid(req);
  const all = await studyRepository.listUserDocs('studyHighlights', uid);
  const docId = req.query.documentId;
  const filtered = docId ? all.filter((h) => h.documentId === docId) : all;
  return res.json({ data: { highlights: filtered } });
});

router.post('/highlights', async (req, res) => {
  const uid = getUid(req);
  const {
    documentId,
    page = 1,
    text = '',
    color = 'yellow',
    type = 'highlight',
    note = '',
    anchor = null,
    rects = null,
    strokes = null,
    point = null,
  } = req.body || {};
  if (!documentId || (!text && !Array.isArray(strokes) && !point && !Array.isArray(rects))) {
    return res.status(400).json({ error: { message: 'documentId and annotation content are required' } });
  }
  const doc = await studyRepository.getDocById('studyDocuments', documentId);
  const err = assertOwner(doc, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });

  const id = `hl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const created = await studyRepository.saveDoc('studyHighlights', id, {
    userId: uid,
    documentId,
    documentTitle: doc.title,
    page: Number(page) || 1,
    type: String(type || 'highlight'),
    text: String(text || '').slice(0, 4000),
    color: String(color || 'yellow'),
    note: String(note || '').slice(0, 4000),
    anchor,
    rects: Array.isArray(rects) ? rects.slice(0, 60) : null,
    strokes: Array.isArray(strokes) ? strokes.slice(0, 40) : null,
    point: point && typeof point === 'object' ? point : null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  return res.status(201).json({ data: { highlight: created } });
});

router.patch('/highlights/:id', async (req, res) => {
  const uid = getUid(req);
  const item = await studyRepository.getDocById('studyHighlights', req.params.id);
  const err = assertOwner(item, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const { color, note, text, rects, strokes, point } = req.body || {};
  const updated = await studyRepository.saveDoc('studyHighlights', req.params.id, {
    ...item,
    ...(color !== undefined ? { color: String(color) } : {}),
    ...(note !== undefined ? { note: String(note).slice(0, 4000) } : {}),
    ...(text !== undefined ? { text: String(text).slice(0, 4000) } : {}),
    ...(rects !== undefined ? { rects } : {}),
    ...(strokes !== undefined ? { strokes } : {}),
    ...(point !== undefined ? { point } : {}),
    updatedAt: new Date().toISOString(),
  });
  return res.json({ data: { highlight: updated } });
});

router.delete('/highlights/:id', async (req, res) => {
  const uid = getUid(req);
  const item = await studyRepository.getDocById('studyHighlights', req.params.id);
  const err = assertOwner(item, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  await studyRepository.deleteDocById('studyHighlights', req.params.id);
  return res.json({ data: { deleted: true, id: req.params.id } });
});

router.get('/reading-progress/:docId', async (req, res) => {
  const uid = getUid(req);
  const id = `${uid}__${req.params.docId}`;
  const prog = await studyRepository.getDocById('studyReadingProgress', id);
  return res.json({ data: { progress: prog || { documentId: req.params.docId, lastPage: 1, studySeconds: 0 } } });
});

router.post('/reading-progress', async (req, res) => {
  const uid = getUid(req);
  const { documentId, lastPage = 1, addSeconds = 0 } = req.body || {};
  if (!documentId) return res.status(400).json({ error: { message: 'documentId is required' } });
  const doc = await studyRepository.getDocById('studyDocuments', documentId);
  const err = assertOwner(doc, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const id = `${uid}__${documentId}`;
  const existing = (await studyRepository.getDocById('studyReadingProgress', id)) || {};
  const saved = await studyRepository.saveDoc('studyReadingProgress', id, {
    userId: uid,
    documentId,
    documentTitle: doc.title,
    subject: doc.subject,
    lastPage: Number(lastPage) || 1,
    studySeconds: Number(existing.studySeconds || 0) + Math.max(0, Number(addSeconds) || 0),
  });
  return res.json({ data: { progress: saved } });
});

// ─── SMART NOTES CRUD + AI GENERATION ─────────────────────────────────────────
router.get('/notes', async (req, res) => {
  const uid = getUid(req);
  const notes = await studyRepository.listUserDocs('studyNotes', uid);
  const sorted = [...notes].sort(
    (a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime()
  );
  return res.json({ data: { notes: sorted } });
});

router.post('/notes', async (req, res) => {
  const uid = getUid(req);
  const {
    title = 'Untitled Note',
    content = '',
    contentHtml = '',
    subjectId = '',
    subject = 'General',
    workspaceId = '',
    documentId = '',
    sourcePage = null,
    favorite = false,
    tags = [],
    language = 'English',
    citations = [],
    mindMapMermaid = '',
    quickRevision = '',
    noteStyle = 'printed',
    printedStyle = 'Classic Academic',
    handwritingStyle = 'Neat Student Pen',
  } = req.body || {};
  const id = `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const created = await studyRepository.saveDoc('studyNotes', id, {
    userId: uid,
    title: String(title || 'Untitled Note').trim(),
    content: String(content || ''),
    contentHtml: String(contentHtml || ''),
    subjectId,
    subject,
    workspaceId,
    documentId,
    sourcePage,
    favorite: Boolean(favorite),
    tags: Array.isArray(tags) ? tags.map(String).slice(0, 10) : [],
    language: String(language || 'English'),
    citations: Array.isArray(citations) ? citations.slice(0, 12) : [],
    mindMapMermaid: String(mindMapMermaid || ''),
    quickRevision: String(quickRevision || ''),
    noteStyle: String(noteStyle || 'printed'),
    printedStyle: String(printedStyle || 'Classic Academic'),
    handwritingStyle: String(handwritingStyle || 'Neat Student Pen'),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  await logStudyActivity(uid, { type: 'note_saved', noteId: id, title: `Saved note ${created.title}` });
  return res.status(201).json({ data: { note: created } });
});

router.patch('/notes/:id', async (req, res) => {
  const uid = getUid(req);
  const item = await studyRepository.getDocById('studyNotes', req.params.id);
  const err = assertOwner(item, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const {
    title,
    content,
    contentHtml,
    subjectId,
    subject,
    workspaceId,
    favorite,
    tags,
    language,
    citations,
    mindMapMermaid,
    quickRevision,
    noteStyle,
    printedStyle,
    handwritingStyle,
  } = req.body || {};
  const prevVersions = Array.isArray(item.versions) ? item.versions : [];
  const nextVersions =
    content !== undefined && String(content) !== String(item.content || '') && String(item.content || '').trim().length > 20
      ? [
        {
          savedAt: item.updatedAt || new Date().toISOString(),
          title: item.title || 'Untitled Note',
          content: String(item.content || ''),
          contentHtml: String(item.contentHtml || ''),
        },
        ...prevVersions,
      ].slice(0, 8)
      : prevVersions;

  const updated = await studyRepository.saveDoc('studyNotes', req.params.id, {
    ...item,
    ...(title !== undefined ? { title: String(title).trim() } : {}),
    ...(content !== undefined ? { content: String(content) } : {}),
    ...(contentHtml !== undefined ? { contentHtml: String(contentHtml) } : {}),
    ...(subjectId !== undefined ? { subjectId } : {}),
    ...(subject !== undefined ? { subject } : {}),
    ...(workspaceId !== undefined ? { workspaceId } : {}),
    ...(favorite !== undefined ? { favorite: Boolean(favorite) } : {}),
    ...(tags !== undefined ? { tags: Array.isArray(tags) ? tags.map(String).slice(0, 10) : [] } : {}),
    ...(language !== undefined ? { language: String(language || 'English') } : {}),
    ...(citations !== undefined ? { citations: Array.isArray(citations) ? citations.slice(0, 12) : [] } : {}),
    ...(mindMapMermaid !== undefined ? { mindMapMermaid: String(mindMapMermaid || '') } : {}),
    ...(quickRevision !== undefined ? { quickRevision: String(quickRevision || '') } : {}),
    ...(noteStyle !== undefined ? { noteStyle: String(noteStyle || 'printed') } : {}),
    ...(printedStyle !== undefined ? { printedStyle: String(printedStyle || 'Classic Academic') } : {}),
    ...(handwritingStyle !== undefined ? { handwritingStyle: String(handwritingStyle || 'Neat Student Pen') } : {}),
    versions: nextVersions,
  });
  return res.json({ data: { note: updated } });
});

router.delete('/notes/:id', async (req, res) => {
  const uid = getUid(req);
  const item = await studyRepository.getDocById('studyNotes', req.params.id);
  const err = assertOwner(item, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  await studyRepository.deleteDocById('studyNotes', req.params.id);
  return res.json({ data: { deleted: true, id: req.params.id } });
});

router.post('/generate-notes', async (req, res) => {
  try {
    const uid = getUid(req);
    const data = await generateAcademicNotesStructured(uid, req.body || {});
    return res.json({ data });
  } catch (error) {
    logger.error({ error }, 'Study generate-notes error');
    return res.status(error.statusCode || 500).json({ error: { message: error.message || 'Failed to generate notes' } });
  }
});

router.post('/generate-notes/stream', async (req, res) => {
  const uid = getUid(req);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const ac = new AbortController();
  req.on('close', () => ac.abort());

  const sendEvent = (event, payload) => {
    if (res.writableEnded) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const data = await streamAcademicNotes(uid, req.body || {}, {
      signal: ac.signal,
      onProgress: (stage, detail) => sendEvent('progress', { stage, detail }),
      onChunk: (delta, fullText) => sendEvent('chunk', { delta, length: fullText.length }),
    });
    sendEvent('done', data);
  } catch (error) {
    sendEvent('error', { message: error.message || 'Failed to stream notes' });
  } finally {
    if (!res.writableEnded) res.end();
  }
});

router.post('/notes/transform', async (req, res) => {
  try {
    const uid = getUid(req);
    const data = await transformNoteContent(uid, req.body || {});
    return res.json({ data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ error: { message: error.message || 'Failed to transform note' } });
  }
});

router.post('/notes/tts', async (req, res) => {
  let tmpWav = '';
  try {
    const uid = getUid(req);
    const { text = '', language = 'English', voiceId = '' } = req.body || {};
    const plain = String(text || '')
      .replace(/```[\s\S]*?```/g, ' Code block omitted. ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/[#*_`>|]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 1800);
    if (!plain) {
      return res.status(400).json({ error: { message: 'Note text is required for audio synthesis' } });
    }
    const isHindi = /^(hindi|hinglish)$/i.test(String(language || ''));
    const chosenVoice = voiceId || (isHindi ? 'piper:hi_IN-pratham-medium' : 'piper:en_US-amy-low');
    const tmpDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../storage/study-studio/tmp_tts');
    fs.mkdirSync(tmpDir, { recursive: true });
    tmpWav = path.join(tmpDir, `note_${uid.replace(/[^a-zA-Z0-9_-]/g, '_')}_${Date.now()}.wav`);

    await synthesizeSceneAudio(plain, chosenVoice, tmpWav, language);
    const wavBuf = fs.readFileSync(tmpWav);
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Content-Length', String(wavBuf.length));
    return res.send(wavBuf);
  } catch (error) {
    logger.error({ err: error?.message }, 'Notes TTS error');
    return res.status(500).json({ error: { message: error?.message || 'Failed to synthesize note audio' } });
  } finally {
    if (tmpWav) {
      try { fs.unlinkSync(tmpWav); } catch { }
    }
  }
});

router.post('/notes/export-pdf', async (req, res) => {
  try {
    const {
      title = 'Study Notes',
      content = '',
      style = 'printed',
      printedStyle = 'Classic Academic',
      handwritingStyle = 'Neat Student Pen',
      formatLabel = '',
      subject = 'General',
    } = req.body || {};
    if (!String(content || '').trim()) {
      return res.status(400).json({ error: { message: 'Notes content is required for PDF export' } });
    }
    const pdfBuffer = await exportNotesToPdfBuffer({
      title: String(title),
      content: String(content),
      style: String(style || 'printed'),
      printedStyle: String(printedStyle || 'Classic Academic'),
      handwritingStyle: String(handwritingStyle || 'Neat Student Pen'),
      formatLabel: String(formatLabel || ''),
      subject: String(subject || 'General'),
    });
    const safeName = String(title || 'study_notes').replace(/[^a-zA-Z0-9._-]/g, '_') || 'study_notes';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}.pdf"`);
    return res.send(pdfBuffer);
  } catch (error) {
    logger.error({ err: error.message }, 'Notes PDF export error');
    return res.status(500).json({ error: { message: 'Failed to export notes to PDF' } });
  }
});

// ─── GROUNDED AI TUTOR & CONVERSATIONS ────────────────────────────────────────
router.get('/conversations', async (req, res) => {
  const uid = getUid(req);
  const items = await studyRepository.listUserDocs('studyConversations', uid);
  const sorted = [...items].sort(
    (a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime()
  );
  return res.json({ data: { conversations: sorted } });
});

router.post('/conversations', async (req, res) => {
  const uid = getUid(req);
  const {
    id,
    title = 'Study Studio Session',
    mode = 'general',
    topic = '',
    language = 'english',
    level = 'beginner',
    depth = 'balanced',
    documentId = '',
    workspaceId = '',
    lastPage = 1,
    mistakes = [],
    quizSummary = null,
    messages = [],
  } = req.body || {};
  const convId = id || `conv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  let existing = null;
  if (id) {
    existing = await studyRepository.getDocById('studyConversations', id);
    if (existing && existing.userId !== uid) {
      return res.status(403).json({ error: { message: 'Forbidden' } });
    }
  }
  const nowIso = new Date().toISOString();
  const saved = await studyRepository.saveDoc('studyConversations', convId, {
    userId: uid,
    title: String(title || topic || 'Study Studio Session').slice(0, 120),
    mode,
    topic: String(topic || '').slice(0, 160),
    language,
    level,
    depth,
    documentId,
    workspaceId,
    lastPage: Number(lastPage) || 1,
    mistakes: Array.isArray(mistakes) ? mistakes.slice(-20) : [],
    quizSummary: quizSummary || null,
    messages: Array.isArray(messages) ? messages.slice(-40) : [],
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso,
  });
  return res.json({ data: { conversation: saved } });
});

router.delete('/conversations/:id', async (req, res) => {
  const uid = getUid(req);
  const item = await studyRepository.getDocById('studyConversations', req.params.id);
  const err = assertOwner(item, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  await studyRepository.deleteDocById('studyConversations', req.params.id);
  return res.json({ data: { deleted: true, id: req.params.id } });
});

function parseFollowUpsFromReply(raw = '') {
  const match = String(raw).match(/<<<FOLLOWUPS>>>([\s\S]*?)<<<END_FOLLOWUPS>>>/);
  if (!match) {
    return { cleanReply: String(raw || '').trim(), followUps: [] };
  }
  const cleanReply = String(raw).replace(/<<<FOLLOWUPS>>>[\s\S]*?<<<END_FOLLOWUPS>>>/, '').trim();
  let followUps = [];
  try {
    const parsed = JSON.parse(match[1].trim());
    if (Array.isArray(parsed)) {
      followUps = parsed.map((q) => String(q || '').trim()).filter(Boolean).slice(0, 3);
    }
  } catch (_) { }
  return { cleanReply, followUps };
}

function lexicalPageFallback(pages, queryText, currentPage) {
  const tokens = String(queryText || '')
    .toLowerCase()
    .split(/[^\u0900-\u097fa-z0-9]+/)
    .filter((t) => t.length >= 3);
  const scored = pages
    .map((p) => {
      const text = String(p.text || '').trim();
      if (!text) return null;
      const lower = text.toLowerCase();
      let hits = 0;
      for (const tok of tokens) {
        if (lower.includes(tok)) hits += 1;
      }
      const isCurrent = Number(p.page) === Number(currentPage);
      return {
        page: Number(p.page) || 1,
        heading: p.heading || '',
        text,
        score: hits + (isCurrent ? 0.5 : 0),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);
  return scored;
}

async function prepareStudyChatExecution(uid, body = {}) {
  const {
    question,
    mode = 'document',
    action = '',
    language = 'english',
    level = 'beginner',
    depth = 'balanced',
    topic = '',
    documentId = '',
    workspaceId = '',
    documentTitle = '',
    selectedText = '',
    page = null,
    clientPageText = '',
    pageImageBase64 = '',
    history = [],
    contextType = '',
    contextPayload = null,
  } = body;

  if (!question || typeof question !== 'string') {
    return { errorStatus: 400, errorCode: 'INVALID_REQUEST', errorMessage: 'Question string is required' };
  }

  let doc = null;
  if (documentId) {
    doc = await studyRepository.getDocById('studyDocuments', documentId);
    const err = assertOwner(doc, uid);
    if (err) {
      return { errorStatus: err.status, errorCode: err.status === 403 ? 'FORBIDDEN' : 'NOT_FOUND', errorMessage: err.message };
    }
    if (doc.status === 'failed') {
      return {
        earlyReply: {
          grounded: false,
          mode,
          errorCode: 'EXTRACTION_FAILED',
          citations: [],
          followUps: [],
          reply: `Document processing failed for "${doc.title}": ${doc.errorMessage || 'Unable to extract content.'} Please re-upload or try another file.`,
        },
      };
    }
  }

  const langDirective =
    language === 'hindi'
      ? 'Respond in clear, natural Hindi (Devanagari script) while keeping technical keywords, code, and formulas accurate.'
      : language === 'marathi'
        ? 'Respond in clear, natural Marathi (Devanagari script — मराठी) while keeping technical keywords, code, and formulas accurate.'
        : language === 'hinglish'
          ? 'Respond in natural Hinglish (conversational Hindi + English technical terms).'
          : 'Respond in clear, concise academic English.';

  const levelDirective = `Adapt difficulty for a ${level} learner with ${depth} explanation depth.`;
  const teacherActionDirective =
    action === 'teach_topic'
      ? 'Teach step-by-step like a supportive personal teacher: 1) Intuitive overview, 2) Core concept breakdown, 3) Real-life example, 4) Code/formula/Mermaid diagram if helpful, 5) Quick 1-question check for understanding.'
      : action === 'practice_question'
        ? 'Give 1 clear conceptual or coding practice problem matching the topic and level, without revealing the full answer immediately, and invite the student to reply with their attempt.'
        : action === 'evaluate_answer'
          ? 'Evaluate the student answer kindly and accurately: point out what is right, explain any mistake clearly, give a hint or corrected solution, and suggest the next step.'
          : '';

  const effectiveTitle = doc?.title || documentTitle || 'Selected Document';
  const targetPageNum = Number(page) || 1;
  const fullPages = doc ? getDocumentFullPages(uid, doc.id, doc.pages) : [];
  const currentPageObj = fullPages.find((p) => Number(p.page) === targetPageNum) || null;
  const prevPageObj = fullPages.find((p) => Number(p.page) === targetPageNum - 1) || null;
  const nextPageObj = fullPages.find((p) => Number(p.page) === targetPageNum + 1) || null;

  const isMetaPageAction =
    ['explain_page', 'summarize_page', 'key_concepts', 'explain_diagram', 'short_notes', 'detailed_notes'].includes(action) ||
    /\b(explain|summarize|summary|key concepts?|overview|notes|diagram|this page|current page)\b/i.test(question);
  const isFullDocAction =
    ['summarize_document', 'chapter_summary'].includes(action) ||
    /\b(full pdf|entire document|whole document|full summary|chapter summary|all pages)\b/i.test(question);

  let citations = [];
  let grounded = false;
  let promptContext = '';
  const hasVisualPage = Boolean(pageImageBase64 && String(pageImageBase64).length > 100);

  if ((mode === 'selection' || selectedText.trim()) && selectedText.trim()) {
    grounded = true;
    const neighborText = currentPageObj?.text ? `\n\nSurrounding Page ${targetPageNum} Context:\n${String(currentPageObj.text).slice(0, 2200)}` : '';
    promptContext = `Selected Content from "${effectiveTitle}" (Page ${targetPageNum}):\n"""\n${selectedText.slice(0, 4500)}\n"""${neighborText}`;
    if (doc?.id || documentId) {
      citations = [
        {
          documentId: doc?.id || documentId,
          title: effectiveTitle,
          page: targetPageNum,
          heading: currentPageObj?.heading || 'Selected Passage',
          excerpt: selectedText.slice(0, 220),
          score: 1,
        },
      ];
    }
  } else if (mode === 'document' && (doc || workspaceId)) {
    const contextParts = [];
    const citedPages = new Set();

    // 1. Full-document / multi-page hierarchical sampling when requested
    if (isFullDocAction && fullPages.length > 0) {
      const sampleStep = fullPages.length <= 12 ? 1 : Math.ceil(fullPages.length / 12);
      const sampled = fullPages.filter((_, idx) => idx % sampleStep === 0).slice(0, 14);
      for (const sp of sampled) {
        const txt = String(sp.text || '').trim();
        if (!txt) continue;
        contextParts.push(`[Document Page ${sp.page}${sp.heading ? ` | ${sp.heading}` : ''}]:\n${txt.slice(0, 1200)}`);
        if (!citedPages.has(sp.page)) {
          citedPages.add(sp.page);
          citations.push({
            documentId: doc.id,
            title: effectiveTitle,
            page: Number(sp.page) || 1,
            heading: sp.heading || '',
            excerpt: txt.slice(0, 220),
            score: 0.9,
          });
        }
      }
    }

    // 2. Always anchor with current page (+ neighbors) for page-level actions or when current page has content
    const effectivePageText = String(currentPageObj?.text || clientPageText || '').trim();
    if (effectivePageText) {
      contextParts.push(`[Current Page ${targetPageNum}${currentPageObj?.heading ? ` | ${currentPageObj.heading}` : ''}]:\n${effectivePageText.slice(0, 3500)}`);
      if (!citedPages.has(targetPageNum)) {
        citedPages.add(targetPageNum);
        citations.push({
          documentId: doc?.id || documentId,
          title: effectiveTitle,
          page: targetPageNum,
          heading: currentPageObj?.heading || '',
          excerpt: effectivePageText.slice(0, 220),
          score: 0.98,
        });
      }
      if (isMetaPageAction) {
        for (const nb of [prevPageObj, nextPageObj].filter(Boolean)) {
          const nbTxt = String(nb.text || '').trim();
          if (nbTxt) {
            contextParts.push(`[Adjacent Page ${nb.page}]:\n${nbTxt.slice(0, 900)}`);
          }
        }
      }
    }

    // 3. Fast in-memory lexical retrieval across fullPages (avoids spawning cold Python process for <= 15 page PDFs)
    const lexHits = fullPages.length > 0 ? lexicalPageFallback(fullPages, question, targetPageNum) : [];
    const strongLex = lexHits.filter((lp) => lp.score >= 1).slice(0, 4);
    for (const lp of strongLex) {
      if (citedPages.has(lp.page)) continue;
      citedPages.add(lp.page);
      contextParts.push(`[Page ${lp.page}${lp.heading ? ` | ${lp.heading}` : ''}]:\n${lp.text.slice(0, 2200)}`);
      citations.push({
        documentId: doc?.id || documentId,
        title: effectiveTitle,
        page: lp.page,
        heading: lp.heading,
        excerpt: lp.text.slice(0, 220),
        score: Math.min(0.95, 0.5 + lp.score * 0.1),
      });
    }

    // 4. Semantic RAG retrieval (ChromaDB) only when workspace-wide, large PDF (> 15 pages), or lexical found < 2 hits
    const needSemanticRag = !documentId || (fullPages.length > 15 && strongLex.length < 2 && !isMetaPageAction);
    if (needSemanticRag) {
      const ragChunks = await queryStudyChunks({
        uid,
        queryText: question,
        documentId,
        workspaceId,
        topK: 5,
      });
      const strongChunks = ragChunks.filter((c) => Number(c.score || 0) >= 0.18);
      for (const c of strongChunks) {
        if (citedPages.has(Number(c.page)) && Number(c.page) === targetPageNum) continue;
        contextParts.push(`[RAG Source | ${c.title} | Page ${c.page}]:\n${c.excerpt}`);
        if (!citedPages.has(Number(c.page))) {
          citedPages.add(Number(c.page));
          citations.push({
            documentId: c.documentId,
            title: c.title,
            page: Number(c.page) || 1,
            heading: c.heading || '',
            excerpt: String(c.excerpt || '').slice(0, 220),
            score: c.score,
          });
        }
      }
    }

    // 5. Fallback to top lexical pages if contextParts is still empty
    if (contextParts.length === 0 && lexHits.length > 0) {
      for (const lp of lexHits.slice(0, 3)) {
        contextParts.push(`[Page ${lp.page}${lp.heading ? ` | ${lp.heading}` : ''}]:\n${lp.text.slice(0, 2200)}`);
        citations.push({
          documentId: doc?.id || documentId,
          title: effectiveTitle,
          page: lp.page,
          heading: lp.heading,
          excerpt: lp.text.slice(0, 220),
          score: 0.6,
        });
      }
    }

    // 5. Visual page fallback (certificates, scanned/diagram-heavy pages)
    if (contextParts.length === 0 && hasVisualPage) {
      contextParts.push(`[Visual Page ${targetPageNum} of "${effectiveTitle}" attached as image — inspect all visible text, logos, diagrams, equations, tables, and signatures directly.]`);
      citations.push({
        documentId: doc?.id || documentId,
        title: effectiveTitle,
        page: targetPageNum,
        heading: `Page ${targetPageNum} (Visual)`,
        excerpt: 'Visual page snapshot analyzed directly.',
        score: 0.85,
      });
    }

    if (contextParts.length === 0) {
      const stillProcessing = doc && !['ready', 'failed'].includes(doc.status);
      return {
        earlyReply: {
          grounded: false,
          mode: 'document',
          errorCode: stillProcessing ? 'STILL_PROCESSING' : 'NO_GROUNDED_EVIDENCE',
          citations: [],
          followUps: [],
          offerGeneralFallback: !stillProcessing,
          reply: stillProcessing
            ? `"${effectiveTitle}" is still being indexed (${doc.processingStage || doc.status}). Wait a few seconds and retry.`
            : 'No readable text or visual evidence was found in the selected document for this query. Switch to General Tutor mode if you want a general explanation.',
        },
      };
    }

    grounded = true;
    promptContext = contextParts.join('\n\n').slice(0, 14000);
  }

  const histBlock =
    Array.isArray(history) && history.length > 0
      ? `\nRecent Conversation:\n${history
        .slice(-6)
        .map((m) => `${m.sender === 'user' ? 'Student' : 'Tutor'}: ${String(m.text || '').slice(0, 450)}`)
        .join('\n')}\n`
      : '';

  const systemPrompt =
    mode === 'general'
      ? `You are SkillVerse AI Study Assistant, a multilingual personal teacher. ${langDirective} ${levelDirective} ${teacherActionDirective} Use clean Markdown, code blocks, Mermaid diagrams when helpful, and KaTeX ($...$ or $$...$$) for math. Never invent document citations.`
      : `You are SkillVerse AI Study Assistant (Document-Grounded Mode). ${langDirective} ${levelDirective} ${teacherActionDirective} Answer accurately from the provided document context and any attached page image, citing [Page X] inline. Use clean Markdown, bullet points, and KaTeX ($...$ / $$...$$) for formulas. Never fabricate facts or page numbers not present in the source.`;

  const ctxIntro =
    contextType && contextPayload
      ? `Contextual Focus (${contextType}):\n${JSON.stringify(contextPayload).slice(0, 1800)}\n\n`
      : '';

  const followUpInstruction =
    '\n\nAt the very end of your response, on a new line, output EXACTLY this JSON metadata block with 3 specific, non-repetitive follow-up questions grounded in this document/page:\n<<<FOLLOWUPS>>>["Question 1?", "Question 2?", "Question 3?"]<<<END_FOLLOWUPS>>>';

  const userPrompt = `${ctxIntro}${topic ? `Topic Focus: ${topic}\n` : ''}${promptContext ? `Grounded Document Context:\n${promptContext}\n` : ''}${histBlock}\nStudent Request (Action: ${action || 'ask'}, Page: ${targetPageNum}): ${question}${followUpInstruction}`;

  return {
    doc,
    grounded,
    mode,
    action,
    citations: citations.slice(0, 6),
    systemPrompt,
    userPrompt,
    pageImageBase64: hasVisualPage ? pageImageBase64 : '',
  };
}

router.post('/chat', async (req, res) => {
  try {
    const uid = getUid(req);
    const prep = await prepareStudyChatExecution(uid, req.body || {});
    if (prep.errorStatus) {
      return res.status(prep.errorStatus).json({ error: { code: prep.errorCode, message: prep.errorMessage } });
    }
    if (prep.earlyReply) {
      return res.json({ data: prep.earlyReply });
    }

    const startedAt = Date.now();
    const rawReply = await callGeminiStudy(prep.systemPrompt, prep.userPrompt, 1800, prep.pageImageBase64);
    if (!rawReply) {
      return res.status(503).json({ error: { code: 'PROVIDER_UNAVAILABLE', message: 'AI Tutor provider is temporarily unavailable. Please retry.' } });
    }

    const { cleanReply, followUps } = parseFollowUpsFromReply(rawReply);
    await logStudyActivity(uid, {
      type: 'tutor_question',
      documentId: prep.doc?.id || req.body?.documentId || '',
      title: `Asked AI Tutor: ${String(req.body?.question || '').slice(0, 60)}`,
    });

    return res.json({
      data: {
        reply: cleanReply,
        grounded: prep.grounded,
        mode: prep.mode,
        citations: prep.citations,
        followUps,
        totalMs: Date.now() - startedAt,
      },
    });
  } catch (error) {
    logger.error({ error: error.message }, 'Study Assistant chat error');
    return res.status(500).json({ error: { message: 'Internal study assistant error' } });
  }
});

router.post('/chat/stream', async (req, res) => {
  const uid = getUid(req);
  const prep = await prepareStudyChatExecution(uid, req.body || {});
  if (prep.errorStatus) {
    return res.status(prep.errorStatus).json({ error: { code: prep.errorCode, message: prep.errorMessage } });
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendEvent = (event, data) => {
    if (res.writableEnded) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  if (prep.earlyReply) {
    sendEvent('meta', { grounded: prep.earlyReply.grounded, mode: prep.earlyReply.mode, citations: [] });
    sendEvent('chunk', { delta: prep.earlyReply.reply });
    sendEvent('done', prep.earlyReply);
    return res.end();
  }

  const abortController = new AbortController();
  req.on('close', () => {
    abortController.abort();
  });

  sendEvent('meta', {
    grounded: prep.grounded,
    mode: prep.mode,
    action: prep.action,
    citations: prep.citations,
  });

  let streamBuffer = '';
  let sentLength = 0;

  const result = await callGeminiStudyStream(prep.systemPrompt, prep.userPrompt, {
    maxTokens: 1800,
    imageBase64: prep.pageImageBase64,
    signal: abortController.signal,
    onChunk: (delta) => {
      streamBuffer += delta;
      // Hold back only if the trailing <<<FOLLOWUPS>>> marker has started
      const markerIdx = streamBuffer.indexOf('<<<FOLLOWUPS');
      const safeEnd = markerIdx >= 0 ? markerIdx : Math.max(0, streamBuffer.length - 14);
      if (safeEnd > sentLength) {
        sendEvent('chunk', { delta: streamBuffer.slice(sentLength, safeEnd) });
        sentLength = safeEnd;
      }
    },
  });

  if (result.aborted) {
    sendEvent('done', { aborted: true, ttftMs: result.ttftMs, totalMs: result.totalMs });
    return res.end();
  }

  if (!result.text) {
    sendEvent('error', {
      code: result.errorCode || 'PROVIDER_UNAVAILABLE',
      message: result.errorMessage || 'AI Tutor provider is temporarily unavailable.',
    });
    return res.end();
  }

  const { cleanReply, followUps } = parseFollowUpsFromReply(result.text);
  if (cleanReply.length > sentLength) {
    sendEvent('chunk', { delta: cleanReply.slice(sentLength) });
  }

  await logStudyActivity(uid, {
    type: 'tutor_question',
    documentId: prep.doc?.id || req.body?.documentId || '',
    title: `Asked AI Tutor: ${String(req.body?.question || '').slice(0, 60)}`,
  }).catch(() => { });

  sendEvent('done', {
    reply: cleanReply,
    grounded: prep.grounded,
    mode: prep.mode,
    citations: prep.citations,
    followUps,
    provider: result.provider,
    ttftMs: result.ttftMs,
    totalMs: result.totalMs,
  });
  return res.end();
});

// ─── EXISTING QUIZ / FLASHCARDS / MINDMAP / PLAN ENDPOINTS (PRESERVED) ────────
router.post('/generate-quiz', async (req, res) => {
  try {
    const { topic, count = 5, difficulty = 'Medium', type = 'MCQ', context = '' } = req.body || {};
    if (!topic) return res.status(400).json({ error: { message: 'Topic is required' } });
    const raw = await callGeminiStudy(
      `Return ONLY valid JSON array of ${Math.min(Number(count) || 5, 15)} ${difficulty} ${type} questions on "${topic}". Each item: {"id":"q1","question":"...","options":["A","B","C","D"],"correctAnswer":"...","explanation":"..."}.`,
      context ? `Context:\n${context.slice(0, 4000)}` : `Topic: ${topic}`,
      1800
    );
    let questions = null;
    if (raw) {
      try {
        const match = raw.match(/\[[\s\S]*\]/);
        if (match) questions = JSON.parse(match[0]);
      } catch (_) { }
    }
    if (!Array.isArray(questions) || questions.length === 0) {
      questions = [];
    }
    return res.json({ data: { topic, difficulty, type, questions } });
  } catch (error) {
    return res.status(500).json({ error: { message: 'Failed to generate quiz' } });
  }
});

router.post('/generate-flashcards', async (req, res) => {
  try {
    const { topic, count = 6, context = '' } = req.body || {};
    if (!topic) return res.status(400).json({ error: { message: 'Topic is required' } });
    const raw = await callGeminiStudy(
      `Return ONLY a valid JSON array of ${Math.min(Number(count) || 6, 20)} flashcards on "${topic}". Each item: {"id":"fc1","front":"...","back":"..."}.`,
      context ? `Context:\n${context.slice(0, 4000)}` : `Topic: ${topic}`
    );
    let cards = null;
    if (raw) {
      try {
        const match = raw.match(/\[[\s\S]*\]/);
        if (match) cards = JSON.parse(match[0]);
      } catch (_) { }
    }
    return res.json({ data: { topic, cards: Array.isArray(cards) ? cards : [] } });
  } catch (error) {
    return res.status(500).json({ error: { message: 'Failed to generate flashcards' } });
  }
});

router.post('/generate-mindmap', async (req, res) => {
  try {
    const { topic, context = '' } = req.body || {};
    if (!topic) return res.status(400).json({ error: { message: 'Topic is required' } });
    const raw = await callGeminiStudy(
      `Return ONLY valid JSON: {"label":"${topic}","children":[{"label":"Subtopic","children":[{"label":"Detail"}]}]}.`,
      context ? `Context:\n${context.slice(0, 3000)}` : `Topic: ${topic}`
    );
    let tree = null;
    if (raw) {
      try {
        const match = raw.match(/\{[\s\S]*\}/);
        if (match) tree = JSON.parse(match[0]);
      } catch (_) { }
    }
    return res.json({ data: { topic, tree } });
  } catch (error) {
    return res.status(500).json({ error: { message: 'Failed to generate mind map' } });
  }
});

router.post('/generate-plan', async (req, res) => {
  try {
    const { subjects = [], goal = 'Exam Preparation', dailyHours = 2, days = 7 } = req.body || {};
    const subjectList = Array.isArray(subjects) && subjects.length > 0 ? subjects : ['Core Subject'];
    const plan = Array.from({ length: Math.min(Number(days) || 7, 14) }, (_, idx) => ({
      id: `day-${idx + 1}`,
      day: `Day ${idx + 1}`,
      subject: subjectList[idx % subjectList.length],
      task: idx % 3 === 2 ? `Quiz & Spaced Repetition Review (${dailyHours}h)` : `Deep Study & Notes (${dailyHours}h)`,
      completed: false,
    }));
    return res.json({ data: { goal, dailyHours, plan } });
  } catch (error) {
    return res.status(500).json({ error: { message: 'Failed to generate study plan' } });
  }
});

// ─── PHASE 2: AI COURSE BUILDER ───────────────────────────────────────────────
router.get('/courses', async (req, res) => {
  const uid = getUid(req);
  const items = await studyRepository.listUserDocs('studyCourses', uid);
  const sorted = [...items].sort(
    (a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime()
  );
  return res.json({ data: { courses: sorted } });
});

router.post('/courses/generate', async (req, res) => {
  try {
    const uid = getUid(req);
    const { documentId = '', workspaceId = '', title = '', targetLevel = 'Intermediate' } = req.body || {};
    if (documentId) {
      const doc = await studyRepository.getDocById('studyDocuments', documentId);
      const err = assertOwner(doc, uid);
      if (err) return res.status(err.status).json({ error: { message: err.message } });
    }
    if (workspaceId) {
      const ws = await studyRepository.getDocById('studyWorkspaces', workspaceId);
      const err = assertOwner(ws, uid);
      if (err) return res.status(err.status).json({ error: { message: err.message } });
    }
    const course = await generateStudyCourse(uid, { documentId, workspaceId, title, targetLevel });
    return res.status(201).json({ data: { course } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to generate course' } });
  }
});

router.get('/courses/:id', async (req, res) => {
  const uid = getUid(req);
  const course = await studyRepository.getDocById('studyCourses', req.params.id);
  const err = assertOwner(course, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  return res.json({ data: { course } });
});

router.patch('/courses/:id', async (req, res) => {
  const uid = getUid(req);
  const course = await studyRepository.getDocById('studyCourses', req.params.id);
  const err = assertOwner(course, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const { title, overview, chapters, lastLessonId } = req.body || {};
  const updated = await studyRepository.saveDoc('studyCourses', course.id, {
    ...course,
    ...(title !== undefined ? { title: String(title).trim() } : {}),
    ...(overview !== undefined ? { overview: String(overview).trim() } : {}),
    ...(Array.isArray(chapters) ? { chapters } : {}),
    ...(lastLessonId !== undefined ? { lastLessonId: String(lastLessonId) } : {}),
  });
  return res.json({ data: { course: updated } });
});

router.post('/courses/:id/lessons/:lessonId/regenerate', async (req, res) => {
  try {
    const uid = getUid(req);
    const course = await studyRepository.getDocById('studyCourses', req.params.id);
    const err = assertOwner(course, uid);
    if (err) return res.status(err.status).json({ error: { message: err.message } });
    const updated = await regenerateCourseLesson(uid, course, req.params.lessonId);
    return res.json({ data: { course: updated } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to regenerate lesson' } });
  }
});

router.delete('/courses/:id', async (req, res) => {
  const uid = getUid(req);
  const course = await studyRepository.getDocById('studyCourses', req.params.id);
  const err = assertOwner(course, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  await studyRepository.deleteDocById('studyCourses', course.id);
  return res.json({ data: { deleted: true, id: course.id } });
});

// ─── PHASE 2: QUIZ GENERATOR & ATTEMPTS ───────────────────────────────────────
router.get('/quizzes', async (req, res) => {
  const uid = getUid(req);
  const [quizzes, attempts] = await Promise.all([
    studyRepository.listUserDocs('studyQuizzes', uid),
    studyRepository.listUserDocs('quizAttempts', uid),
  ]);
  return res.json({
    data: {
      quizzes: [...quizzes]
        .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
        .map(sanitizeQuizForActiveTest),
      attempts: [...attempts].sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      ),
    },
  });
});

router.post('/quizzes/generate', async (req, res) => {
  try {
    const uid = getUid(req);
    const body = req.body || {};
    if (body.documentId) {
      const doc = await studyRepository.getDocById('studyDocuments', body.documentId);
      const err = assertOwner(doc, uid);
      if (err) return res.status(err.status).json({ error: { message: err.message } });
    }
    if (body.noteId) {
      const note = await studyRepository.getDocById('studyNotes', body.noteId);
      const err = assertOwner(note, uid);
      if (err) return res.status(err.status).json({ error: { message: err.message } });
    }
    if (body.courseId) {
      const course = await studyRepository.getDocById('studyCourses', body.courseId);
      const err = assertOwner(course, uid);
      if (err) return res.status(err.status).json({ error: { message: err.message } });
    }
    const quiz = await generateGroundedQuiz(uid, body);
    return res.status(201).json({ data: { quiz: sanitizeQuizForActiveTest(quiz) } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to generate quiz' } });
  }
});

router.get('/quizzes/:id', async (req, res) => {
  const uid = getUid(req);
  const quiz = await studyRepository.getDocById('studyQuizzes', req.params.id);
  const err = assertOwner(quiz, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  return res.json({ data: { quiz: sanitizeQuizForActiveTest(quiz) } });
});

router.post('/quizzes/:id/attempt', async (req, res) => {
  try {
    const uid = getUid(req);
    const quiz = await studyRepository.getDocById('studyQuizzes', req.params.id);
    const err = assertOwner(quiz, uid);
    if (err) return res.status(err.status).json({ error: { message: err.message } });
    const { answers = {}, timeSpentSeconds = 0 } = req.body || {};
    const attempt = await submitQuizAttempt(uid, quiz, answers, timeSpentSeconds);
    syncPlannerActivityProgress(uid, { topic: quiz.topic || quiz.title || '', resourceType: 'quiz', completed: true }).catch(() => { });
    return res.status(201).json({ data: { attempt } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to submit quiz' } });
  }
});

// ─── PHASE 2: FLASHCARDS & SPACED REPETITION ──────────────────────────────────
router.get('/flashcards/decks', async (req, res) => {
  const uid = getUid(req);
  const now = new Date();
  const decks = await studyRepository.listUserDocs('flashcardDecks', uid);
  const enriched = decks.map((d) => {
    const retention = Number(d.retention || 0.9);
    const cards = (d.cards || []).map((c) => ({
      ...c,
      intervalPreviews: previewFsrsIntervals(c, retention, now),
    }));
    const dueCount = cards.filter((c) => isCardDue(c, now)).length;
    const retList = cards.map((c) => computeCardRetentionPct(c, now)).filter((v) => v !== null);
    const predictedRetention = retList.length ? Math.round(retList.reduce((a, b) => a + b, 0) / retList.length) : null;
    return { ...d, cards, dueCount, predictedRetention };
  });
  const sorted = [...enriched].sort(
    (a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime()
  );
  return res.json({ data: { decks: sorted } });
});

router.post('/flashcards/generate', async (req, res) => {
  try {
    const uid = getUid(req);
    const body = req.body || {};
    if (body.documentId) {
      const doc = await studyRepository.getDocById('studyDocuments', body.documentId);
      const err = assertOwner(doc, uid);
      if (err) return res.status(err.status).json({ error: { message: err.message } });
    }
    if (body.noteId) {
      const note = await studyRepository.getDocById('studyNotes', body.noteId);
      const err = assertOwner(note, uid);
      if (err) return res.status(err.status).json({ error: { message: err.message } });
    }
    const deck = await generateSmartFlashcards(uid, body);
    return res.status(201).json({ data: { deck } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to generate flashcards' } });
  }
});

router.patch('/flashcards/decks/:id', async (req, res) => {
  const uid = getUid(req);
  const deck = await studyRepository.getDocById('flashcardDecks', req.params.id);
  const err = assertOwner(deck, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const { title, favorite, retention, subject } = req.body || {};
  const nextRetention = retention !== undefined ? Math.min(0.97, Math.max(0.75, Number(retention) || 0.9)) : Number(deck.retention || 0.9);
  const now = new Date();
  const cards = (deck.cards || []).map((c) => ({
    ...c,
    intervalPreviews: previewFsrsIntervals(c, nextRetention, now),
  }));
  const updated = await studyRepository.saveDoc('flashcardDecks', deck.id, {
    ...deck,
    ...(title !== undefined ? { title: String(title).trim() || deck.title } : {}),
    ...(favorite !== undefined ? { favorite: Boolean(favorite) } : {}),
    ...(subject !== undefined ? { subject: String(subject).trim() || 'General' } : {}),
    retention: nextRetention,
    cards,
    updatedAt: now.toISOString(),
  });
  return res.json({ data: { deck: updated } });
});

router.post('/flashcards/decks/:id/duplicate', async (req, res) => {
  const uid = getUid(req);
  const deck = await studyRepository.getDocById('flashcardDecks', req.params.id);
  const err = assertOwner(deck, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const nowIso = new Date().toISOString();
  const copyId = `deck_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const copy = await studyRepository.saveDoc('flashcardDecks', copyId, {
    ...deck,
    id: copyId,
    title: `${deck.title} (Copy)`,
    favorite: false,
    reviewHistory: [],
    createdAt: nowIso,
    updatedAt: nowIso,
  });
  return res.status(201).json({ data: { deck: copy } });
});

router.patch('/flashcards/decks/:id/cards/:cardId', async (req, res) => {
  const uid = getUid(req);
  const deck = await studyRepository.getDocById('flashcardDecks', req.params.id);
  const err = assertOwner(deck, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const { front, back, hint, explanation, bookmarked } = req.body || {};
  const cards = (deck.cards || []).map((c) =>
    c.id === req.params.cardId
      ? {
        ...c,
        ...(front !== undefined ? { front: String(front).trim() } : {}),
        ...(back !== undefined ? { back: String(back).trim() } : {}),
        ...(hint !== undefined ? { hint: String(hint).trim() } : {}),
        ...(explanation !== undefined ? { explanation: String(explanation).trim() } : {}),
        ...(bookmarked !== undefined ? { bookmarked: Boolean(bookmarked) } : {}),
      }
      : c
  );
  const updated = await studyRepository.saveDoc('flashcardDecks', deck.id, { ...deck, cards, updatedAt: new Date().toISOString() });
  return res.json({ data: { deck: updated } });
});

router.post('/flashcards/decks/:id/cards/:cardId/regenerate', async (req, res) => {
  try {
    const uid = getUid(req);
    const deck = await studyRepository.getDocById('flashcardDecks', req.params.id);
    const err = assertOwner(deck, uid);
    if (err) return res.status(err.status).json({ error: { message: err.message } });
    const updated = await regenerateSingleCard(uid, deck, req.params.cardId);
    return res.json({ data: { deck: updated } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to regenerate card' } });
  }
});

router.delete('/flashcards/decks/:id/cards/:cardId', async (req, res) => {
  const uid = getUid(req);
  const deck = await studyRepository.getDocById('flashcardDecks', req.params.id);
  const err = assertOwner(deck, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const cards = (deck.cards || []).filter((c) => c.id !== req.params.cardId);
  const updated = await studyRepository.saveDoc('flashcardDecks', deck.id, { ...deck, cards, updatedAt: new Date().toISOString() });
  return res.json({ data: { deck: updated } });
});

router.post('/flashcards/decks/:id/review', async (req, res) => {
  try {
    const uid = getUid(req);
    const deck = await studyRepository.getDocById('flashcardDecks', req.params.id);
    const err = assertOwner(deck, uid);
    if (err) return res.status(err.status).json({ error: { message: err.message } });
    const { cardId, outcome = 'good', retention, reviewEventId } = req.body || {};
    const updated = await reviewCardWithFsrs(uid, deck, cardId, outcome, { retention, reviewEventId });
    syncPlannerActivityProgress(uid, { topic: deck.title || '', resourceType: 'flashcards', completed: true }).catch(() => { });
    return res.json({ data: { deck: updated } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Review failed' } });
  }
});

router.post('/flashcards/decks/:id/undo', async (req, res) => {
  try {
    const uid = getUid(req);
    const deck = await studyRepository.getDocById('flashcardDecks', req.params.id);
    const err = assertOwner(deck, uid);
    if (err) return res.status(err.status).json({ error: { message: err.message } });
    const updated = await undoLastFsrsReview(uid, deck);
    return res.json({ data: { deck: updated } });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ error: { message: err.message || 'Undo failed' } });
  }
});

router.post('/flashcards/from-quiz-mistakes', async (req, res) => {
  try {
    const uid = getUid(req);
    const deck = await createCardsFromQuizMistakes(uid, req.body || {});
    return res.status(201).json({ data: { deck } });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ error: { message: err.message || 'Failed to create revision deck' } });
  }
});

router.post('/flashcards/ai-assist', async (req, res) => {
  try {
    const uid = getUid(req);
    const result = await assistFlashcardWithAi(uid, req.body || {});
    return res.json({ data: result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'AI assist failed' } });
  }
});

router.post('/flashcards/tts', async (req, res) => {
  try {
    const { text = '', language = 'English', voiceId = 'gemini:Kore' } = req.body || {};
    const clean = String(text || '').trim().slice(0, 1200);
    if (!clean) return res.status(400).json({ error: { message: 'Text is required for speech synthesis' } });

    const outDir = path.join(os.tmpdir(), 'sv-fc-tts');
    fs.mkdirSync(outDir, { recursive: true });
    const wavPath = path.join(outDir, `fc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.wav`);
    const result = await synthesizeSceneAudio(clean, voiceId || 'gemini:Kore', wavPath, language);
    if (!fs.existsSync(wavPath)) {
      return res.status(502).json({ error: { message: 'Gemini TTS audio generation failed' } });
    }
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('X-TTS-Provider', String(result?.provider || voiceId));
    const stream = fs.createReadStream(wavPath);
    stream.on('close', () => {
      try { fs.unlinkSync(wavPath); } catch { }
    });
    return stream.pipe(res);
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Gemini TTS failed' } });
  }
});

router.post('/flashcards/decks/:id/to-quiz', async (req, res) => {
  try {
    const uid = getUid(req);
    const deck = await studyRepository.getDocById('flashcardDecks', req.params.id);
    const err = assertOwner(deck, uid);
    if (err) return res.status(err.status).json({ error: { message: err.message } });
    const quiz = await convertDeckToQuiz(uid, deck);
    return res.status(201).json({ data: { quiz: sanitizeQuizForActiveTest(quiz) } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to convert deck to quiz' } });
  }
});

router.delete('/flashcards/decks/:id', async (req, res) => {
  const uid = getUid(req);
  const deck = await studyRepository.getDocById('flashcardDecks', req.params.id);
  const err = assertOwner(deck, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  await studyRepository.deleteDocById('flashcardDecks', deck.id);
  return res.json({ data: { deleted: true, id: deck.id } });
});

// ─── PHASE 2: VIDEO LEARNING & YOUTUBE PLAYLISTS ──────────────────────────────
router.get('/playlists', async (req, res) => {
  const uid = getUid(req);
  const playlists = await studyRepository.listUserDocs('studyPlaylists', uid);
  return res.json({ data: { playlists } });
});

router.post('/playlists/ai/generate', async (req, res) => {
  try {
    const uid = getUid(req);
    const { courseId } = req.body || {};
    const course = await studyRepository.getDocById('studyCourses', courseId);
    const err = assertOwner(course, uid);
    if (err) return res.status(err.status).json({ error: { message: err.message } });
    const playlist = await generateAiVideoPlaylist(uid, course);
    return res.status(201).json({ data: { playlist } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to build AI playlist' } });
  }
});

router.get('/youtube/search', async (req, res) => {
  try {
    const {
      q = '',
      topic = '',
      chapterContext = '',
      keywords = '',
      level = '',
      language = 'English',
      duration = 'any',
      maxResults = '8',
    } = req.query || {};
    const videos = await searchYouTubeEducational({
      query: q,
      topic,
      chapterContext,
      keywords,
      level,
      language,
      durationFilter: duration,
      maxResults: Number(maxResults) || 8,
    });
    return res.json({ data: { videos } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'YouTube search failed' } });
  }
});

router.post('/youtube/unlock', async (req, res) => {
  try {
    const uid = getUid(req);
    const { videoId = '', topic = '' } = req.body || {};
    const result = await unlockVideoForStudent(uid, videoId, topic, { isAdmin: isAdminUser(req) });
    if (!result.allowed) {
      return res.status(429).json({
        error: {
          code: 'DAILY_UNLOCK_LIMIT_REACHED',
          message: `Daily limit of ${result.limit} unique video unlocks reached. Resets at midnight IST.`,
        },
        data: result,
      });
    }
    return res.json({ data: result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Unlock failed' } });
  }
});

router.get('/youtube/unlock-status', async (req, res) => {
  try {
    const uid = getUid(req);
    const status = await getStudentUnlockStatus(uid, { isAdmin: isAdminUser(req) });
    return res.json({ data: status });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to read unlock status' } });
  }
});

router.get('/youtube/analytics', async (req, res) => {
  try {
    return res.json({ data: getYouTubeAnalytics() });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to read analytics' } });
  }
});

router.patch('/youtube/config', async (req, res) => {
  try {
    const { dailyUnlockLimit } = req.body || {};
    const updated = setDailyUnlockLimit(dailyUnlockLimit);
    return res.json({ data: { dailyUnlockLimit: updated } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to update config' } });
  }
});

router.post('/playlists/youtube/save', async (req, res) => {
  const uid = getUid(req);
  const { courseId = '', topic = 'General', video } = req.body || {};
  if (!video || !video.videoId) {
    return res.status(400).json({ error: { message: 'video.videoId is required' } });
  }
  const playlistId = `pl_yt_${uid}_${courseId || 'general'}`;
  const existing = await studyRepository.getDocById('studyPlaylists', playlistId);
  const prevItems = Array.isArray(existing?.items) ? existing.items : [];
  const exists = prevItems.some((i) => i.videoId === video.videoId);
  const nextItems = exists
    ? prevItems
    : [
      ...prevItems,
      {
        id: `yt_${video.videoId}`,
        videoId: video.videoId,
        title: video.title,
        channelTitle: video.channelTitle || 'YouTube',
        thumbnail: video.thumbnail || '',
        durationFormatted: video.durationFormatted || 'Unknown',
        durationSeconds: Number(video.durationSeconds) || 0,
        embeddable: video.embeddable !== false,
        watchUrl: video.watchUrl || `https://www.youtube.com/watch?v=${video.videoId}`,
        description: video.description || '',
        topic,
        completed: false,
        completedBy: null,
        addedAt: new Date().toISOString(),
      },
    ];
  const saved = await studyRepository.saveDoc('studyPlaylists', playlistId, {
    userId: uid,
    type: 'youtube',
    courseId,
    title: existing?.title || (courseId ? 'Course YouTube Playlist' : 'Saved Study Videos'),
    items: nextItems,
    createdAt: existing?.createdAt || new Date().toISOString(),
  });
  return res.status(201).json({ data: { playlist: saved } });
});

router.patch('/playlists/:id/items/:itemId', async (req, res) => {
  const uid = getUid(req);
  const pl = await studyRepository.getDocById('studyPlaylists', req.params.id);
  const err = assertOwner(pl, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const { completed, completedBy = 'user_confirmed' } = req.body || {};
  const items = (pl.items || []).map((it) =>
    it.id === req.params.itemId
      ? {
        ...it,
        ...(completed !== undefined ? { completed: Boolean(completed), completedBy: completed ? completedBy : null } : {}),
      }
      : it
  );
  const updated = await studyRepository.saveDoc('studyPlaylists', pl.id, { ...pl, items });
  return res.json({ data: { playlist: updated } });
});

router.post('/videos/summary', async (req, res) => {
  try {
    const uid = getUid(req);
    const { title = '', description = '', documentId = '', courseId = '' } = req.body || {};
    if (documentId) {
      const doc = await studyRepository.getDocById('studyDocuments', documentId);
      const err = assertOwner(doc, uid);
      if (err) return res.status(err.status).json({ error: { message: err.message } });
    }
    const result = await summarizeVideoLesson(uid, { title, description, documentId, courseId });
    return res.json({ data: result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to summarize video' } });
  }
});

router.post('/videos/ask', async (req, res) => {
  try {
    const uid = getUid(req);
    const result = await askVideoTeacherAi(uid, req.body || {});
    return res.json({ data: result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to answer video question' } });
  }
});

// ─── PHASE 2: LEARNING TRACKER & ANALYTICS ────────────────────────────────────
router.get('/tracker', async (req, res) => {
  try {
    const uid = getUid(req);
    const summary = await getLearningTrackerSummary(uid);
    return res.json({ data: summary });
  } catch (err) {
    return res.status(500).json({ error: { message: 'Failed to load learning tracker' } });
  }
});

// ─── PHASE 3: AI WHITEBOARD TEACHER & VIDEO COURSE GENERATION ──────────────────
router.get('/whiteboard/voices', (_req, res) => {
  return res.json({ data: { voices: getAvailableVoices() } });
});

router.get('/videos', async (req, res) => {
  const uid = getUid(req);
  const [lessons, rawJobs] = await Promise.all([
    studyRepository.listUserDocs('studyVideoLessons', uid),
    studyRepository.listUserDocs('studyVideoJobs', uid),
  ]);
  const jobs = await reconcileStaleVideoJobs(uid, rawJobs);
  return res.json({
    data: {
      lessons: [...lessons]
        .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
        .map(sanitizeVideoLessonDto),
      jobs: [...jobs].sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      ),
    },
  });
});

router.post('/whiteboard/generate', async (req, res) => {
  try {
    const uid = getUid(req);
    const body = req.body || {};
    if (body.documentId) {
      const doc = await studyRepository.getDocById('studyDocuments', body.documentId);
      const err = assertOwner(doc, uid);
      if (err) return res.status(err.status).json({ error: { message: err.message } });
    }
    if (body.noteId) {
      const note = await studyRepository.getDocById('studyNotes', body.noteId);
      const err = assertOwner(note, uid);
      if (err) return res.status(err.status).json({ error: { message: err.message } });
    }
    const { mainJob, subJob, jobs, playlist, deduplicated } = await enqueueTopicWithSubVideo(uid, body);
    return res.status(202).json({ data: { job: mainJob, subJob, jobs, playlist, deduplicated: Boolean(deduplicated) } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to queue video' } });
  }
});

router.post('/whiteboard/generate-course', async (req, res) => {
  try {
    const uid = getUid(req);
    const body = req.body || {};
    if (body.documentId) {
      const doc = await studyRepository.getDocById('studyDocuments', body.documentId);
      const err = assertOwner(doc, uid);
      if (err) return res.status(err.status).json({ error: { message: err.message } });
    }
    if (body.noteId) {
      const note = await studyRepository.getDocById('studyNotes', body.noteId);
      const err = assertOwner(note, uid);
      if (err) return res.status(err.status).json({ error: { message: err.message } });
    }
    if (body.courseId) {
      const crs = await studyRepository.getDocById('studyCourses', body.courseId);
      const err = assertOwner(crs, uid);
      if (err) return res.status(err.status).json({ error: { message: err.message } });
    }
    const result = await generateVideoCourseBatch(uid, body);
    return res.status(202).json({ data: result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to queue video course' } });
  }
});

router.get('/whiteboard/jobs/:jobId', async (req, res) => {
  const uid = getUid(req);
  const job = await studyRepository.getDocById('studyVideoJobs', req.params.jobId);
  const err = assertOwner(job, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  return res.json({ data: { job } });
});

router.post('/whiteboard/jobs/:jobId/:action', async (req, res) => {
  try {
    const uid = getUid(req);
    const job = await controlVideoJob(uid, req.params.jobId, req.params.action);
    return res.json({ data: { job } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Job action failed' } });
  }
});

router.post('/whiteboard/lessons/:lessonId/chapters/:chapterIndex/regenerate', async (req, res) => {
  try {
    const uid = getUid(req);
    const lesson = await verifyStudyVideoOwnership(uid, req.params.lessonId);
    const regen = await regenerateSingleChapter({
      lesson,
      chapterIndex: Number(req.params.chapterIndex),
      renderPreset: req.body?.renderPreset || lesson.renderPreset,
    });
    const updated = await studyRepository.saveDoc('studyVideoLessons', lesson.id, {
      ...lesson,
      scenes: regen.timedScenes,
      durationSec: regen.media.durationSec,
      _internalMp4: regen.mp4Path,
      _internalVtt: regen.vttPath,
    });
    return res.json({ data: { lesson: sanitizeVideoLessonDto(updated) } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to regenerate chapter' } });
  }
});

router.get('/videos/:lessonId', async (req, res) => {
  try {
    const uid = getUid(req);
    const lesson = await verifyStudyVideoOwnership(uid, req.params.lessonId);
    return res.json({ data: { lesson: sanitizeVideoLessonDto(lesson) } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message } });
  }
});

router.patch('/videos/:lessonId/progress', async (req, res) => {
  try {
    const uid = getUid(req);
    const lesson = await verifyStudyVideoOwnership(uid, req.params.lessonId);
    const { lastPositionSec, completed, saved } = req.body || {};
    const updated = await studyRepository.saveDoc('studyVideoLessons', lesson.id, {
      ...lesson,
      ...(lastPositionSec !== undefined ? { lastPositionSec: Math.max(0, Number(lastPositionSec) || 0) } : {}),
      ...(completed !== undefined ? { completed: Boolean(completed) } : {}),
      ...(saved !== undefined ? { saved: Boolean(saved) } : {}),
    });
    if (completed === true) {
      syncPlannerActivityProgress(uid, { topic: lesson.topic || lesson.title || '', resourceType: 'videos', completed: true }).catch(() => { });
    }
    return res.json({ data: { lesson: sanitizeVideoLessonDto(updated) } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message } });
  }
});

router.delete('/videos/:lessonId', async (req, res) => {
  try {
    const uid = getUid(req);
    const lesson = await verifyStudyVideoOwnership(uid, req.params.lessonId);
    for (const filePath of [lesson._internalMp4, lesson._internalThumb, lesson._internalVtt]) {
      if (filePath && fs.existsSync(filePath)) {
        try { fs.unlinkSync(filePath); } catch (_) { }
      }
    }
    try {
      const lessonDir = getVideoLessonDir(uid, lesson.id);
      if (lessonDir && fs.existsSync(lessonDir)) {
        fs.rmSync(lessonDir, { recursive: true, force: true });
      }
    } catch (_) { }
    await studyRepository.deleteDocById('studyVideoLessons', lesson.id);
    const userJobs = await studyRepository.listUserDocs('studyVideoJobs', uid);
    for (const j of userJobs) {
      if (j.lessonId === lesson.id) {
        await studyRepository.deleteDocById('studyVideoJobs', j.id).catch(() => { });
      }
    }
    return res.json({ data: { deleted: true, lessonId: lesson.id } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message } });
  }
});

router.get('/videos/:lessonId/stream', async (req, res) => {
  try {
    const uid = getUid(req);
    const lesson = await verifyStudyVideoOwnership(uid, req.params.lessonId);
    const mp4 = lesson._internalMp4;
    if (!mp4 || !fs.existsSync(mp4)) {
      if (lesson.cloudinaryVideoUrl) return res.redirect(302, lesson.cloudinaryVideoUrl);
      return res.status(404).json({
        error: {
          code: 'VIDEO_ASSET_EXPIRED',
          message: 'Video file is no longer available on server storage (ephemeral restart). Please regenerate this lesson.',
        },
      });
    }
    const stat = fs.statSync(mp4);
    const range = req.headers.range;
    if (range) {
      const [sStr, eStr] = range.replace(/bytes=/, '').split('-');
      const start = parseInt(sStr, 10) || 0;
      const end = eStr ? Math.min(stat.size - 1, parseInt(eStr, 10)) : stat.size - 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': 'video/mp4',
      });
      return fs.createReadStream(mp4, { start, end }).pipe(res);
    }
    res.writeHead(200, {
      'Content-Length': stat.size,
      'Content-Type': 'video/mp4',
      'Accept-Ranges': 'bytes',
    });
    return fs.createReadStream(mp4).pipe(res);
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message } });
  }
});

router.get('/videos/:lessonId/download', async (req, res) => {
  try {
    const uid = getUid(req);
    const lesson = await verifyStudyVideoOwnership(uid, req.params.lessonId);
    if (!lesson._internalMp4 || !fs.existsSync(lesson._internalMp4)) {
      if (lesson.cloudinaryVideoUrl) return res.redirect(302, lesson.cloudinaryVideoUrl);
      return res.status(404).json({ error: { message: 'Video file not found' } });
    }
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Disposition', `attachment; filename="${(lesson.title || 'lesson').replace(/[^a-zA-Z0-9._-]/g, '_')}.mp4"`);
    return fs.createReadStream(lesson._internalMp4).pipe(res);
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message } });
  }
});

router.get('/videos/:lessonId/thumbnail', async (req, res) => {
  try {
    const uid = getUid(req);
    const lesson = await verifyStudyVideoOwnership(uid, req.params.lessonId);
    if (!lesson._internalThumb || !fs.existsSync(lesson._internalThumb)) {
      if (lesson.cloudinaryThumbUrl) return res.redirect(302, lesson.cloudinaryThumbUrl);
      return res.status(404).json({ error: { message: 'Thumbnail not found' } });
    }
    res.setHeader('Content-Type', 'image/png');
    return fs.createReadStream(lesson._internalThumb).pipe(res);
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message } });
  }
});

router.get('/videos/:lessonId/captions', async (req, res) => {
  try {
    const uid = getUid(req);
    const lesson = await verifyStudyVideoOwnership(uid, req.params.lessonId);
    if (!lesson._internalVtt || !fs.existsSync(lesson._internalVtt)) {
      if (lesson.cloudinaryVttUrl) return res.redirect(302, lesson.cloudinaryVttUrl);
      return res.status(404).json({
        error: {
          code: 'VIDEO_ASSET_EXPIRED',
          message: 'Captions file is no longer available on server storage. Please regenerate this lesson.',
        },
      });
    }
    res.setHeader('Content-Type', 'text/vtt; charset=utf-8');
    return fs.createReadStream(lesson._internalVtt).pipe(res);
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message } });
  }
});

// ─── PHASE 3: DEEP RESEARCH STUDIO (AUTONOMOUS + STREAMING) ─────────────────
router.get('/research/providers', (req, res) => {
  const uid = getUid(req);
  return res.json({ data: getProviderHealthReport(uid) });
});

router.get('/research/models', async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === '1';
    const catalog = await getDynamicModelCatalog({ forceRefresh });
    return res.json({ data: catalog });
  } catch (err) {
    return res.status(500).json({ error: { message: err.message || 'Failed to discover models' } });
  }
});

router.post('/research/images/search', async (req, res) => {
  try {
    const { query, limit = 6, license = 'any' } = req.body || {};
    if (!query || !String(query).trim()) {
      return res.status(400).json({ error: { message: 'Image search query is required' } });
    }
    const images = await searchImages(String(query).trim(), { limit: Math.min(12, Number(limit) || 6), license });
    return res.json({ data: { images } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Image search failed' } });
  }
});

router.post('/research/images/generate', async (req, res) => {
  try {
    const { prompt } = req.body || {};
    if (!req.firebaseVerified) return res.status(401).json({ error: { message: 'Sign in with a verified account to generate images.' } });
    if (!String(prompt || '').trim()) return res.status(400).json({ error: { message: 'Image prompt is required' } });
    const data = await withImageQuota({
      db: imageQuotaDb, uid: getUid(req), admin: isAdminUser(req),
    }, () => generateImageWithCloudflare(prompt));
    return res.status(201).json({ data });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Image generation failed' } });
  }
});

router.post('/research/attachments/parse', upload.single('file'), async (req, res) => {
  try {
    if (req.file) {
      const attachment = await parseUploadedAttachment(req.file);
      return res.status(201).json({ data: { attachment } });
    }
    const { url } = req.body || {};
    if (!url || !String(url).trim()) {
      return res.status(400).json({ error: { message: 'Provide a file or website URL' } });
    }
    const extracted = await extractUrlContent(String(url).trim(), { maxChars: 6000 });
    return res.status(201).json({
      data: {
        attachment: {
          id: `url_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          kind: 'url',
          url: String(url).trim(),
          name: extracted?.title || String(url).trim(),
          charCount: extracted?.text?.length || 0,
          excerpt: extracted?.text || '',
        },
      },
    });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to parse attachment' } });
  }
});

router.post('/research/chat', async (req, res) => {
  try {
    if (req.query.stream === '1') {
      const controller = new AbortController();
      res.on('close', () => controller.abort());
      res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' });
      res.flushHeaders();
      const send = event => {
        if (res.destroyed) return;
        res.write('data: ' + JSON.stringify(event) + '\n\n');
        res.flush?.();
      };
      try {
        const session = await answerStudyChat(getUid(req), req.body || {}, {
          signal: controller.signal,
          onActivity: activity => send({ type: 'activity', activity }),
          onChunk: (chunk, reset = false) => send({ type: 'delta', chunk, reset }),
        });
        send({ type: 'completed', session });
      } catch (err) {
        send({ type: 'error', message: err.statusCode ? err.message : 'Chat interrupted. Please retry.' });
      }
      return res.end();
    }
    const session = await answerStudyChat(getUid(req), req.body || {});
    return res.json({ data: { session } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.statusCode ? err.message : 'Could not answer this message.' } });
  }
});

router.post('/research/plan', async (req, res) => {
  try {
    const uid = getUid(req);
    const { question, mode = 'deep', language = 'auto', documentId = '', workspaceId = '', attachments = [], options = {} } = req.body || {};
    if (!question || !String(question).trim()) {
      return res.status(400).json({ error: { message: 'Research question is required' } });
    }
    if (documentId) {
      const doc = await studyRepository.getDocById('studyDocuments', documentId);
      const err = assertOwner(doc, uid);
      if (err) return res.status(err.status).json({ error: { message: err.message } });
    }
    const plan = await generateResearchPlan({ question, mode, language, attachments });
    const session = await createResearchDraft(uid, { question, mode, language, documentId, workspaceId, attachments, plan, options });
    return res.status(201).json({ data: { session, plan } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to generate plan' } });
  }
});

router.get('/research', async (req, res) => {
  const uid = getUid(req);
  const q = String(req.query.q || '').trim().toLowerCase();
  const sessions = await studyRepository.listUserDocs('studyResearchSessions', uid);
  const filtered = q
    ? sessions.filter((s) => `${s.title || ''} ${s.question || ''}`.toLowerCase().includes(q))
    : sessions;
  const sorted = [...filtered].sort(
    (a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime()
  );
  return res.json({ data: { sessions: sorted } });
});

router.get('/research/:id', async (req, res) => {
  const uid = getUid(req);
  const s = await studyRepository.getDocById('studyResearchSessions', req.params.id);
  const err = assertOwner(s, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  return res.json({ data: { session: s } });
});

router.patch('/research/:id', async (req, res) => {
  const uid = getUid(req);
  const s = await studyRepository.getDocById('studyResearchSessions', req.params.id);
  const err = assertOwner(s, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const { title, plan, language, mode } = req.body || {};
  const updated = await studyRepository.saveDoc('studyResearchSessions', s.id, {
    ...s,
    ...(title !== undefined && String(title).trim() ? { title: String(title).trim().slice(0, 120) } : {}),
    ...(plan !== undefined && typeof plan === 'object' ? { plan } : {}),
    ...(language !== undefined ? { language: String(language) } : {}),
    ...(mode !== undefined && ['quick', 'deep', 'academic'].includes(mode) ? { mode } : {}),
  });
  return res.json({ data: { session: updated } });
});

router.post('/research/:id/run', async (req, res) => {
  const uid = getUid(req);
  const s = await studyRepository.getDocById('studyResearchSessions', req.params.id);
  const err = assertOwner(s, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });

  const useStream = String(req.headers.accept || '').includes('text/event-stream') || req.query.stream === '1';
  const controller = registerActiveRun(s.id, uid);
  req.on('close', () => {
    if (!res.writableEnded) stopActiveRun(s.id, uid);
  });

  if (useStream) {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    const writeEvent = (evt) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(evt)}\n\n`);
      }
    };
    try {
      await executeAutonomousResearch({
        uid,
        sessionId: s.id,
        overridePlan: req.body?.plan || null,
        signal: controller.signal,
        onEvent: writeEvent,
      });
    } catch (runErr) {
      if (runErr?.name !== 'AbortError') {
        writeEvent({ type: 'error', message: runErr.message || 'Research failed' });
      }
    } finally {
      clearActiveRun(s.id, controller);
      if (!res.writableEnded) res.end();
    }
    return;
  }

  try {
    const session = await executeAutonomousResearch({
      uid,
      sessionId: s.id,
      overridePlan: req.body?.plan || null,
      signal: controller.signal,
    });
    return res.json({ data: { session } });
  } catch (runErr) {
    return res.status(runErr.statusCode || 500).json({ error: { message: runErr.message || 'Research failed' } });
  } finally {
    clearActiveRun(s.id, controller);
  }
});

router.post('/research/:id/stop', async (req, res) => {
  const uid = getUid(req);
  const s = await studyRepository.getDocById('studyResearchSessions', req.params.id);
  const err = assertOwner(s, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const stopped = stopActiveRun(s.id, uid);
  if (!stopped && s.status === 'running') {
    await studyRepository.saveDoc('studyResearchSessions', s.id, {
      ...s,
      status: 'cancelled',
      progress: { ...(s.progress || {}), stage: 'cancelled', message: 'Research stopped by user.' },
    });
  }
  return res.json({ data: { stopped: true, id: s.id } });
});

router.post('/research/:id/followup', async (req, res) => {
  try {
    const uid = getUid(req);
    const { prompt = '', action = 'followup' } = req.body || {};
    const result = await runFollowUpResearch({ uid, sessionId: req.params.id, prompt, action, mode: req.body.mode, sourceScopes: req.body.sourceScopes, selectedModel: typeof req.body.selectedModel === 'string' ? req.body.selectedModel : undefined });
    return res.json({ data: result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Follow-up failed' } });
  }
});

function exportContent(session) {
  if (session.report?.trim()) return session;
  const answer = session.conversation?.findLast(turn => turn.role === 'assistant' && turn.content?.trim());
  if (!answer) throw Object.assign(new Error('There is no answer to export yet.'), { statusCode: 422 });
  return { ...session, report: answer.content.replace('---ANSWERS---', '## Answers') };
}

router.get('/research/:id/pdf', async (req, res) => {
  try {
    const uid = getUid(req);
    const s = await studyRepository.getDocById('studyResearchSessions', req.params.id);
    const err = assertOwner(s, uid);
    if (err) return res.status(err.status).json({ error: { message: err.message } });
    const pdfBuf = await exportResearchPdfBuffer(exportContent(s));
    const safeName = String(s.title || 'research-report').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 60);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}.pdf"`);
    return res.send(pdfBuf);
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'PDF export failed' } });
  }
});

router.get('/research/:id/docx', async (req, res) => {
  try {
    const uid = getUid(req);
    const s = await studyRepository.getDocById('studyResearchSessions', req.params.id);
    const err = assertOwner(s, uid);
    if (err) return res.status(err.status).json({ error: { message: err.message } });
    const docxBuf = buildResearchDocxBuffer(s);
    const safeName = String(s.title || 'research-report').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 60);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}.docx"`);
    return res.send(docxBuf);
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'DOCX export failed' } });
  }
});

router.get('/research/:id/artifact/:format', async (req, res) => {
  try {
    const uid = getUid(req);
    const s = await studyRepository.getDocById('studyResearchSessions', req.params.id);
    const err = assertOwner(s, uid);
    if (err) return res.status(err.status).json({ error: { message: err.message } });
    const fmt = String(req.params.format || '').toLowerCase();
    const safeName = String(s.title || 'research-report').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 60);
    const map = {
      pdf: async () => ({ buf: await exportResearchPdfBuffer(exportContent(s)), mime: 'application/pdf', ext: 'pdf' }),
      docx: async () => ({ buf: buildResearchDocxBuffer(s), mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', ext: 'docx' }),
      xlsx: async () => ({ buf: buildResearchXlsxBuffer(s), mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ext: 'xlsx' }),
      pptx: async () => ({ buf: await buildResearchPptxBuffer(exportContent(s)), mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', ext: 'pptx' }),
      csv: async () => ({ buf: buildResearchCsvBuffer(s), mime: 'text/csv; charset=utf-8', ext: 'csv' }),
    };
    if (!map[fmt]) return res.status(400).json({ error: { message: 'Unsupported artifact format' } });
    const out = await map[fmt]();
    res.setHeader('Content-Type', out.mime);
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}.${out.ext}"`);
    return res.send(out.buf);
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Artifact generation failed' } });
  }
});

router.post('/research', async (req, res) => {
  try {
    const uid = getUid(req);
    const { question, documentId = '', workspaceId = '', includeExternal = true } = req.body || {};
    if (documentId) {
      const doc = await studyRepository.getDocById('studyDocuments', documentId);
      const err = assertOwner(doc, uid);
      if (err) return res.status(err.status).json({ error: { message: err.message } });
    }
    const session = await runDeepResearch(uid, { question, documentId, workspaceId, includeExternal });
    return res.status(201).json({ data: { session } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Research failed' } });
  }
});

router.delete('/research/:id', async (req, res) => {
  const uid = getUid(req);
  const s = await studyRepository.getDocById('studyResearchSessions', req.params.id);
  const err = assertOwner(s, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  stopActiveRun(s.id, uid);
  await studyRepository.deleteDocById('studyResearchSessions', s.id);
  return res.json({ data: { deleted: true, id: s.id } });
});

// ─── PHASE 3: INTELLIGENT STUDY PLANNER ───────────────────────────────────────
router.get('/plans', async (req, res) => {
  const uid = getUid(req);
  const plans = await studyRepository.listUserDocs('studyPlans', uid);
  const sorted = [...plans].sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
  return res.json({ data: { plans: sorted } });
});

router.get('/plans/stats', async (req, res) => {
  try {
    const uid = getUid(req);
    const stats = await getStudyPlannerStats(uid);
    return res.json({ data: stats });
  } catch (err) {
    return res.status(500).json({ error: { message: err.message || 'Failed to load planner stats' } });
  }
});

router.post('/plans/preview', async (req, res) => {
  try {
    const uid = getUid(req);
    const preview = await generateAiStudyPlanPreview(uid, req.body || {});
    return res.json({ data: { plan: preview } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to preview study plan' } });
  }
});

router.post('/plans', async (req, res) => {
  try {
    const uid = getUid(req);
    const plan = await saveStudyPlan(uid, req.body || {});
    return res.status(201).json({ data: { plan } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to save study plan' } });
  }
});

router.post('/plans/generate', async (req, res) => {
  try {
    const uid = getUid(req);
    const preview = await generateAiStudyPlanPreview(uid, req.body || {});
    const plan = await saveStudyPlan(uid, preview);
    return res.status(201).json({ data: { plan } });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Failed to create study plan' } });
  }
});

router.patch('/plans/:id', async (req, res) => {
  const uid = getUid(req);
  const plan = await studyRepository.getDocById('studyPlans', req.params.id);
  const err = assertOwner(plan, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const allowed = ['title', 'status', 'examDate', 'dailyHours', 'remindersEnabled', 'quietHoursStart', 'quietHoursEnd', 'autoReschedule'];
  const patch = {};
  for (const k of allowed) {
    if (req.body?.[k] !== undefined) patch[k] = req.body[k];
  }
  const updated = await studyRepository.saveDoc('studyPlans', plan.id, { ...plan, ...patch, updatedAt: new Date().toISOString() });
  return res.json({ data: { plan: updated } });
});

router.post('/plans/:id/tasks', async (req, res) => {
  const uid = getUid(req);
  const plan = await studyRepository.getDocById('studyPlans', req.params.id);
  const err = assertOwner(plan, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const body = req.body || {};
  const minutes = Math.max(10, Math.min(360, Number(body.minutes) || 45));
  const startTime = String(body.startTime || '17:00');
  const endTime = body.endTime || minutesToTimeStr(parseTimeToMinutes(startTime) + minutes);
  const newTask = {
    id: `tsk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    date: String(body.date || new Date().toISOString().slice(0, 10)),
    startTime,
    endTime,
    subject: String(body.subject || plan.subjects?.[0] || 'General'),
    color: body.color || pickSubjectColor(body.subject, (plan.tasks || []).length),
    topic: String(body.topic || body.title || 'Study Session'),
    title: String(body.title || 'Manual Study Task').trim(),
    type: String(body.type || 'study'),
    resourceType: body.resourceType || inferModuleResourceType(body.title || '', body.type || ''),
    resourceRef: String(body.resourceRef || ''),
    minutes,
    priority: String(body.priority || 'Medium'),
    subtasks: Array.isArray(body.subtasks) ? body.subtasks : [],
    locked: Boolean(body.locked),
    skipped: false,
    completed: false,
    progress: 0,
    notes: String(body.notes || ''),
  };
  const nextTasks = [...(plan.tasks || []), newTask];
  const conflicts = detectScheduleConflicts(nextTasks, plan.fixedCommitments || []);
  const updated = await studyRepository.saveDoc('studyPlans', plan.id, { ...plan, tasks: nextTasks, conflicts, updatedAt: new Date().toISOString() });
  return res.status(201).json({ data: { plan: updated, task: newTask, conflicts } });
});

router.patch('/plans/:id/tasks/:taskId', async (req, res) => {
  const uid = getUid(req);
  const plan = await studyRepository.getDocById('studyPlans', req.params.id);
  const err = assertOwner(plan, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const { completed, date, startTime, endTime, minutes, title, subject, priority, locked, skipped, progress, subtasks, notes, resourceType } = req.body || {};
  const tasks = (plan.tasks || []).map((t) => {
    if (t.id !== req.params.taskId) return t;
    const nextMin = minutes !== undefined ? Math.max(10, Math.min(360, Number(minutes) || 45)) : t.minutes;
    const nextStart = startTime !== undefined ? String(startTime) : t.startTime;
    const nextEnd = endTime !== undefined ? String(endTime) : (minutes !== undefined || startTime !== undefined ? minutesToTimeStr(parseTimeToMinutes(nextStart || '17:00') + (Number(nextMin) || 45)) : t.endTime);
    return {
      ...t,
      ...(completed !== undefined ? { completed: Boolean(completed), progress: completed ? 100 : (progress ?? 0) } : {}),
      ...(date !== undefined ? { date: String(date) } : {}),
      ...(startTime !== undefined ? { startTime: nextStart } : {}),
      ...(endTime !== undefined || minutes !== undefined || startTime !== undefined ? { endTime: nextEnd } : {}),
      ...(minutes !== undefined ? { minutes: nextMin } : {}),
      ...(title !== undefined ? { title: String(title).trim() } : {}),
      ...(subject !== undefined ? { subject: String(subject).trim() } : {}),
      ...(priority !== undefined ? { priority: String(priority) } : {}),
      ...(locked !== undefined ? { locked: Boolean(locked) } : {}),
      ...(skipped !== undefined ? { skipped: Boolean(skipped) } : {}),
      ...(progress !== undefined && completed === undefined ? { progress: Number(progress) } : {}),
      ...(subtasks !== undefined ? { subtasks } : {}),
      ...(notes !== undefined ? { notes: String(notes) } : {}),
      ...(resourceType !== undefined ? { resourceType: String(resourceType) } : {}),
    };
  });
  const conflicts = detectScheduleConflicts(tasks, plan.fixedCommitments || []);
  const updated = await studyRepository.saveDoc('studyPlans', plan.id, { ...plan, tasks, conflicts, updatedAt: new Date().toISOString() });
  return res.json({ data: { plan: updated, conflicts } });
});

router.delete('/plans/:id/tasks/:taskId', async (req, res) => {
  const uid = getUid(req);
  const plan = await studyRepository.getDocById('studyPlans', req.params.id);
  const err = assertOwner(plan, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const tasks = (plan.tasks || []).filter((t) => t.id !== req.params.taskId);
  const updated = await studyRepository.saveDoc('studyPlans', plan.id, { ...plan, tasks, updatedAt: new Date().toISOString() });
  return res.json({ data: { plan: updated } });
});

router.post('/plans/:id/reschedule', async (req, res) => {
  const uid = getUid(req);
  const plan = await studyRepository.getDocById('studyPlans', req.params.id);
  const err = assertOwner(plan, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  const { mode = 'balanced', apply = true } = req.body || {};
  const preview = computeIntelligentReschedule(plan, { mode });
  if (!apply || preview.changedCount === 0) {
    return res.json({ data: { preview, plan } });
  }
  const updated = await studyRepository.saveDoc('studyPlans', plan.id, {
    ...plan,
    lastScheduleSnapshot: plan.tasks || [],
    tasks: preview.afterTasks,
    conflicts: detectScheduleConflicts(preview.afterTasks, plan.fixedCommitments || []),
    updatedAt: new Date().toISOString(),
  });
  return res.json({ data: { preview, plan: updated } });
});

router.post('/plans/:id/undo-reschedule', async (req, res) => {
  const uid = getUid(req);
  const plan = await studyRepository.getDocById('studyPlans', req.params.id);
  const err = assertOwner(plan, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  if (!Array.isArray(plan.lastScheduleSnapshot)) {
    return res.status(400).json({ error: { message: 'No reschedule history available to undo' } });
  }
  const restored = await studyRepository.saveDoc('studyPlans', plan.id, {
    ...plan,
    tasks: plan.lastScheduleSnapshot,
    lastScheduleSnapshot: null,
    updatedAt: new Date().toISOString(),
  });
  return res.json({ data: { plan: restored } });
});

router.get('/planner/focus', async (req, res) => {
  const uid = getUid(req);
  const sessions = await studyRepository.listUserDocs('studyFocusSessions', uid);
  return res.json({ data: { sessions } });
});

router.post('/planner/focus', async (req, res) => {
  try {
    const uid = getUid(req);
    const { durationSec = 0, breakSec = 0, mode = 'pomodoro', planId = '', taskId = '', notes = '', startedAt = '' } = req.body || {};
    const id = `foc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const session = await studyRepository.saveDoc('studyFocusSessions', id, {
      id,
      userId: uid,
      durationSec: Math.max(0, Number(durationSec) || 0),
      breakSec: Math.max(0, Number(breakSec) || 0),
      mode: String(mode),
      planId: String(planId),
      taskId: String(taskId),
      notes: String(notes || '').slice(0, 1000),
      startedAt: startedAt || new Date().toISOString(),
      endedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    });
    if (Number(durationSec) >= 60) {
      await logStudyActivity(uid, {
        type: 'focus_session',
        sessionId: id,
        title: `Focus Session (${Math.round(Number(durationSec) / 60)}m • ${mode})`,
      }).catch(() => { });
    }
    return res.status(201).json({ data: { session } });
  } catch (err) {
    return res.status(500).json({ error: { message: err.message || 'Failed to log focus session' } });
  }
});

router.post('/plans/extract-syllabus-ocr', async (req, res) => {
  try {
    const out = await extractSyllabusOcrFromImage(req.body || {});
    return res.json({ data: out });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: { message: err.message || 'Syllabus OCR failed' } });
  }
});

router.post('/planner/sync-progress', async (req, res) => {
  try {
    const uid = getUid(req);
    const out = await syncPlannerActivityProgress(uid, req.body || {});
    return res.json({ data: out });
  } catch (err) {
    return res.status(500).json({ error: { message: err.message || 'Progress sync failed' } });
  }
});

router.post('/planner/mentor', async (req, res) => {
  try {
    const uid = getUid(req);
    const resData = await askStudyPlannerMentor(uid, req.body || {});
    return res.json({ data: resData });
  } catch (err) {
    return res.status(500).json({ error: { message: err.message || 'Study Mentor unavailable' } });
  }
});

router.delete('/plans/:id', async (req, res) => {
  const uid = getUid(req);
  const plan = await studyRepository.getDocById('studyPlans', req.params.id);
  const err = assertOwner(plan, uid);
  if (err) return res.status(err.status).json({ error: { message: err.message } });
  await studyRepository.deleteDocById('studyPlans', plan.id);
  return res.json({ data: { deleted: true, id: plan.id } });
});

export default router;
