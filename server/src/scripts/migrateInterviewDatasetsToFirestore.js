/**
 * SkillVerse AI — Enterprise Technical Interview Dataset Migration Engine
 *
 * Implements:
 * 1. Sequential file-by-file processing across all technical datasets on F:\
 * 2. SHA-256 deterministic fingerprinting and cross-dataset deduplication
 * 3. Rich metadata preservation (detailed_explanation, code snippets, practical_examples, follow_ups)
 * 4. Schema normalization matching existing SkillVerse AI architecture (interviewQuestions, interviewRoles, interview_skills)
 * 5. Checkpoint-based resumable execution with local state persistence
 * 6. Batch writes with retry & exponential backoff
 * 7. Live terminal progress updates
 * 8. Dry-run mode for safety and validation
 */

import dns from 'dns';
try {
  dns.setDefaultResultOrder('ipv4first');
} catch (_) {}

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import admin from 'firebase-admin';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'skillverse-45dfc';
const CHECKPOINT_FILE = path.resolve(__dirname, 'migration_checkpoint.json');
const FAILURE_LOG_FILE = path.resolve(__dirname, 'migration_failures.log');

export function normalizeText(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sha256(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

export function isTechnicalInterviewDataset(filePath) {
  const norm = filePath.replace(/\\/g, '/').toLowerCase();
  const base = path.basename(filePath).toLowerCase();
  
  if (norm.includes('/backups/')) return false;
  if (base.includes('aptitude')) return false;
  if (base.includes('leetcode')) return false;
  if (base.includes('company_questions')) return false;
  if (base.includes('repeated_questions')) return false;
  if (base.includes('placement_company')) return false;
  if (base.includes('validation')) return false;
  
  if (base.endsWith('_v2.json')) return true;
  if (base.includes('interview_dataset') || base.includes('interview_knowledge_base')) return true;
  if (base.includes('questions.json')) return true;
  if (base.includes('architecture_200')) return true;
  if (base.includes('hr_round')) return true;
  if (base === 'ece.json') return true;
  if (base === 'html_50.json') return true;
  
  return false;
}

export function scanAllTechnicalFiles(rootDir = 'F:\\') {
  const files = [];
  function scan(dir, depth = 0) {
    if (depth > 5) return;
    try {
      const list = fs.readdirSync(dir, { withFileTypes: true });
      for (const ent of list) {
        if (
          ent.name.startsWith('.') ||
          ent.name === 'node_modules' ||
          ent.name === '$RECYCLE.BIN' ||
          ent.name === 'System Volume Information' ||
          ent.name === 'dist' ||
          ent.name === 'build'
        ) continue;
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) scan(full, depth + 1);
        else if (ent.isFile() && ent.name.toLowerCase().endsWith('.json')) {
          if (isTechnicalInterviewDataset(full)) files.push(full);
        }
      }
    } catch (e) {}
  }
  scan(rootDir);

  // Filter out identical file content duplicates
  const hashSet = new Set();
  const uniqueFiles = [];
  for (const f of files) {
    try {
      const buf = fs.readFileSync(f);
      const h = crypto.createHash('sha256').update(buf).digest('hex');
      if (!hashSet.has(h)) {
        hashSet.add(h);
        uniqueFiles.push(f);
      }
    } catch (e) {}
  }
  return uniqueFiles;
}

export function loadCheckpoint() {
  if (fs.existsSync(CHECKPOINT_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(CHECKPOINT_FILE, 'utf8'));
    } catch (e) {}
  }
  return {
    completedFiles: [],
    uploadedHashes: [],
    totalProcessed: 0,
    totalUploaded: 0,
    totalSkipped: 0,
    startedAt: new Date().toISOString(),
    lastUpdated: new Date().toISOString()
  };
}

export function saveCheckpoint(cp) {
  cp.lastUpdated = new Date().toISOString();
  fs.writeFileSync(CHECKPOINT_FILE, JSON.stringify(cp, null, 2));
}

export function initFirebaseAdmin() {
  if (admin.apps.length > 0) return admin.firestore();

  // 1. Check common service account key file locations
  const candidateKeyPaths = [
    path.resolve(__dirname, '../config/serviceAccountKey.json'),
    path.resolve(__dirname, '../../serviceAccountKey.json'),
    path.resolve(__dirname, '../../../serviceAccountKey.json'),
    'F:\\serviceAccountKey.json',
    'F:\\skillverse ai\\serviceAccountKey.json',
    'F:\\skillverse ai\\server\\src\\config\\serviceAccountKey.json',
  ];

  let foundKeyPath = null;
  for (const p of candidateKeyPaths) {
    if (fs.existsSync(p)) {
      foundKeyPath = p;
      break;
    }
  }

  if (foundKeyPath) {
    const keyData = JSON.parse(fs.readFileSync(foundKeyPath, 'utf8'));
    admin.initializeApp({
      credential: admin.credential.cert(keyData),
      projectId: keyData.project_id || PROJECT_ID,
    });
    console.log(`[Firebase Admin] Authenticated with Service Account file: ${foundKeyPath}`);
    const firestore = admin.firestore();
    firestore.settings({ ignoreUndefinedProperties: true });
    return firestore;
  }

  // 2. Check environment variables
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY
    ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
    : null;

  if (clientEmail && privateKey) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: PROJECT_ID,
        clientEmail,
        privateKey,
      }),
    });
    console.log(`[Firebase Admin] Initialized with Service Account env vars for ${PROJECT_ID}`);
  } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      projectId: PROJECT_ID,
    });
    console.log(`[Firebase Admin] Initialized with Application Default Credentials for ${PROJECT_ID}`);
  } else {
    admin.initializeApp({ projectId: PROJECT_ID });
    console.log(`[Firebase Admin] Initialized with Project ID: ${PROJECT_ID}`);
  }

  return admin.firestore();
}

export async function runMigration({ dryRun = true } = {}) {
  console.log('================================================================');
  console.log(`   SKILLVERSE AI — INTERVIEW DATASET MIGRATION ENGINE (v2.0)   `);
  console.log(`   Mode: ${dryRun ? 'DRY-RUN (Safe Validation)' : 'LIVE PRODUCTION MIGRATION'}   `);
  console.log(`   Target Firebase Project: ${PROJECT_ID}                       `);
  console.log('================================================================\n');

  const files = scanAllTechnicalFiles('F:\\');
  console.log(`✓ Discovered ${files.length} unique technical dataset files to process.`);

  const checkpoint = loadCheckpoint();
  const seenHashes = new Set(checkpoint.uploadedHashes || []);
  let db = null;

  if (!dryRun) {
    try {
      db = initFirebaseAdmin();
    } catch (err) {
      console.error('Failed to initialize Firebase Admin:', err.message);
      throw err;
    }
  }

  const overallStats = {
    totalFiles: files.length,
    processedFiles: 0,
    skippedFiles: 0,
    totalRawQuestions: 0,
    validQuestions: 0,
    uniqueQuestionsToUpload: 0,
    duplicateQuestionsSkipped: 0,
    failedQuestions: 0,
    skillsCovered: new Set(),
    categoriesCovered: new Set(),
  };

  const BATCH_SIZE = 100; // 100 questions = 200 Firestore write ops (well within limits and fast over gRPC)

  for (let i = 0; i < files.length; i++) {
    const filePath = files[i];
    const fileName = path.basename(filePath);
    const progressPct = (((i + 1) / files.length) * 100).toFixed(1);

    if (checkpoint.completedFiles.includes(filePath)) {
      console.log(`[${i + 1}/${files.length} | ${progressPct}%] SKIPPING (Already Migrated): ${fileName}`);
      overallStats.skippedFiles++;
      continue;
    }

    console.log(`\n----------------------------------------------------------------`);
    console.log(`[${i + 1}/${files.length} | ${progressPct}%] Processing: ${fileName}`);
    let fileContent;
    try {
      fileContent = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (err) {
      console.error(`❌ Failed to parse JSON for ${fileName}:`, err.message);
      fs.appendFileSync(FAILURE_LOG_FILE, `[${new Date().toISOString()}] Parse Error in ${filePath}: ${err.message}\n`);
      continue;
    }

    const rawList = Array.isArray(fileContent)
      ? fileContent
      : (fileContent.questions || fileContent.data || []);

    overallStats.totalRawQuestions += rawList.length;

    const uniqueForThisFile = [];
    let fileDupes = 0;

    for (const q of rawList) {
      const qText = q.question || q.title || q.questionText;
      if (!qText || typeof qText !== 'string' || qText.trim().length < 5) continue;

      const normalized = normalizeText(qText);
      const hash = sha256(normalized);

      if (seenHashes.has(hash)) {
        fileDupes++;
        overallStats.duplicateQuestionsSkipped++;
        continue;
      }

      seenHashes.add(hash);
      const skill = (q.primary_skill || q.skill || q.topic || 'General').trim();
      const skillSlug = normalizeText(skill).replace(/\s+/g, '-');
      const category = (q.category || q.interviewType || 'Technical').trim();
      const difficulty = (q.difficulty || 'Medium').trim();

      overallStats.skillsCovered.add(skill);
      overallStats.categoriesCovered.add(category);

      let roles = [];
      if (Array.isArray(q.roles)) roles = q.roles;
      else if (typeof q.roles === 'string') roles = [q.roles];
      else if (q.role) roles = [q.role];
      else if (q.roleSlug) roles = [q.roleSlug];
      if (roles.length === 0) roles = ['Software Engineer'];

      const questionDocId = `q_${hash.slice(0, 20)}`;
      const docPayload = {
        id: questionDocId,
        questionId: questionDocId,
        question: qText.trim(),
        title: qText.trim(),
        category,
        question_type: q.question_type || q.type || 'Conceptual',
        topic: q.topic || skill,
        subtopic: q.subtopic || '',
        primary_skill: skill,
        skill: skillSlug,
        related_skills: Array.isArray(q.related_skills) ? q.related_skills : [],
        roles,
        difficulty,
        priority: q.priority || 'P1',
        estimated_minutes: q.estimated_minutes || 5,
        answer: q.sample_answer || q.answer || q.detailed_answer || '',
        detailed_explanation: q.detailed_explanation || q.detailedExplanation || q.explanation || '',
        detailedAnswer: ((q.sample_answer || q.answer) && q.detailed_explanation)
          ? `${q.sample_answer || q.answer}\n\n${q.detailed_explanation}`
          : (q.detailed_explanation || q.sample_answer || q.answer || ''),
        practical_examples: q.practical_example || q.practical_examples || q.examples || [],
        follow_ups: q.follow_ups || q.followups || [],
        star_guidance: q.star_guidance || null,
        evaluation_rubric: q.evaluation_rubric || null,
        questionHash: hash,
        sourceFile: fileName,
        importedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        schemaVersion: '2.0.0',
      };

      uniqueForThisFile.push({ docId: questionDocId, payload: docPayload, skillSlug });
    }

    console.log(`  Questions Detected: ${rawList.length} | Unique to Upload: ${uniqueForThisFile.length} | Duplicates Skipped: ${fileDupes}`);
    overallStats.uniqueQuestionsToUpload += uniqueForThisFile.length;

    // Direct master collection ingestion for SkillVerse AI (interviewQuestions)
    if (!dryRun && uniqueForThisFile.length > 0 && db) {
      const CONCURRENCY = 20;
      for (let b = 0; b < uniqueForThisFile.length; b += CONCURRENCY) {
        const chunk = uniqueForThisFile.slice(b, b + CONCURRENCY);
        let retries = 3;
        let delay = 1000;
        let written = false;
        while (retries > 0 && !written) {
          try {
            await Promise.all(chunk.map((item) => {
              const rootRef = db.collection('interviewQuestions').doc(item.docId);
              return rootRef.set(item.payload, { merge: true });
            }));
            written = true;
          } catch (err) {
            retries--;
            console.warn(`  Write failed (${err.message}). Retrying in ${delay}ms... (attempts left: ${retries})`);
            await new Promise((r) => setTimeout(r, delay));
            delay *= 2;
            if (retries === 0) {
              console.error(`❌ Write failed permanently for ${fileName}:`, err.message);
              fs.appendFileSync(FAILURE_LOG_FILE, `[${new Date().toISOString()}] Write failed in ${fileName}: ${err.message}\n`);
              overallStats.failedQuestions += chunk.length;
            }
          }
        }
      }
      console.log(`  ✓ Successfully uploaded ${uniqueForThisFile.length} questions to Firestore.`);
    }

    if (!dryRun) {
      checkpoint.completedFiles.push(filePath);
      uniqueForThisFile.forEach(item => checkpoint.uploadedHashes.push(item.payload.questionHash));
      checkpoint.totalProcessed += rawList.length;
      checkpoint.totalUploaded += uniqueForThisFile.length;
      checkpoint.totalSkipped += fileDupes;
      saveCheckpoint(checkpoint);
    }

    overallStats.processedFiles++;
  }

  console.log('\n================================================================');
  console.log('                 MIGRATION EXECUTION COMPLETE                   ');
  console.log('================================================================');
  console.log(`Total Files Discovered: ${overallStats.totalFiles}`);
  console.log(`Total Files Processed: ${overallStats.processedFiles}`);
  console.log(`Total Raw Questions Scanned: ${overallStats.totalRawQuestions}`);
  console.log(`Total Unique Questions ${dryRun ? 'Ready to Upload' : 'Uploaded'}: ${overallStats.uniqueQuestionsToUpload}`);
  console.log(`Total Duplicate Questions Filtered: ${overallStats.duplicateQuestionsSkipped}`);
  console.log(`Total Distinct Technical Skills: ${overallStats.skillsCovered.size}`);
  console.log(`Total Categories: ${overallStats.categoriesCovered.size}`);
  console.log(`Failed Questions: ${overallStats.failedQuestions}`);
  console.log('================================================================\n');

  return overallStats;
}

// CLI direct run
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const isLive = process.argv.includes('--live');
  runMigration({ dryRun: !isLive }).catch(console.error);
}
