/**
 * Ingestion script for SkillVerse Additional Skills Batches
 * Usage: node ingestAdditionalSkillsBatch.js [FILE_PATH]
 */

import dns from 'dns';
try {
  dns.setDefaultResultOrder('ipv4first');
} catch (_) {}

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { initFirebaseAdmin, loadCheckpoint, saveCheckpoint, normalizeText, sha256 } from './migrateInterviewDatasetsToFirestore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TARGET_FILE = process.argv[2] || 'F:\\SkillVerse_Additional_Skills_Batch2_500.json';
const FILE_NAME = path.basename(TARGET_FILE);

async function run() {
  console.log(`[Ingestion] Starting ingestion of ${TARGET_FILE}...`);
  if (!fs.existsSync(TARGET_FILE)) {
    throw new Error(`File not found: ${TARGET_FILE}`);
  }

  const rawList = JSON.parse(fs.readFileSync(TARGET_FILE, 'utf8'));
  console.log(`[Ingestion] Loaded ${rawList.length} questions from ${FILE_NAME}`);

  const db = initFirebaseAdmin();
  const checkpoint = loadCheckpoint();
  const seenHashes = new Set(checkpoint.uploadedHashes || []);

  const itemsToUpload = [];
  const newHashes = [];
  let dupes = 0;

  for (const q of rawList) {
    const qText = q.question || q.title;
    if (!qText || typeof qText !== 'string' || qText.trim().length < 5) continue;

    const normalized = normalizeText(qText);
    const hash = sha256(normalized);

    if (seenHashes.has(hash)) {
      dupes++;
      continue;
    }

    seenHashes.add(hash);
    newHashes.push(hash);

    const skill = (q.primary_skill || q.skill || q.topic || 'General').trim();
    const skillSlug = normalizeText(skill).replace(/\s+/g, '-');
    const category = (q.category || 'Technical').trim();
    const difficulty = (q.difficulty || 'Medium').trim();

    let roles = [];
    if (Array.isArray(q.roles)) roles = q.roles;
    else if (typeof q.roles === 'string') roles = [q.roles];
    if (roles.length === 0) roles = ['Software Engineer'];

    const questionDocId = `q_${hash.slice(0, 20)}`;
    const docPayload = {
      id: questionDocId,
      questionId: questionDocId,
      question: qText.trim(),
      title: qText.trim(),
      category,
      question_type: q.question_type || 'Conceptual',
      topic: q.topic || skill,
      subtopic: q.subtopic || '',
      primary_skill: skill,
      skill: skillSlug,
      related_skills: Array.isArray(q.related_skills) ? q.related_skills : [],
      roles,
      difficulty,
      priority: q.priority || 'P1',
      estimated_minutes: q.estimated_minutes || 5,
      answer: q.answer || q.sample_answer || '',
      detailed_explanation: q.detailed_explanation || '',
      detailedAnswer: (q.answer && q.detailed_explanation)
        ? `${q.answer}\n\n${q.detailed_explanation}`
        : (q.detailed_explanation || q.answer || ''),
      practical_examples: q.practical_example || q.practical_examples || [],
      follow_ups: q.follow_ups || [],
      star_guidance: q.star_guidance || null,
      evaluation_rubric: q.evaluation_rubric || null,
      reference_url: q.reference_url || null,
      questionHash: hash,
      sourceFile: FILE_NAME,
      importedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      schemaVersion: '2.0.0',
    };

    itemsToUpload.push({ docId: questionDocId, payload: docPayload });
  }

  console.log(`[Ingestion] Unique questions to upload: ${itemsToUpload.length} (Duplicates skipped: ${dupes})`);

  const CONCURRENCY = 20;
  const startTime = Date.now();
  let uploaded = 0;

  for (let i = 0; i < itemsToUpload.length; i += CONCURRENCY) {
    const chunk = itemsToUpload.slice(i, i + CONCURRENCY);
    let retries = 3;
    let delay = 1000;
    let success = false;

    while (retries > 0 && !success) {
      try {
        await Promise.all(chunk.map(item => {
          const docRef = db.collection('interviewQuestions').doc(item.docId);
          return docRef.set(item.payload, { merge: true });
        }));
        success = true;
        uploaded += chunk.length;
        process.stdout.write(`\r[Firestore Progress] Uploaded ${uploaded} / ${itemsToUpload.length} questions...`);
      } catch (err) {
        retries--;
        console.warn(`\nChunk write failed (${err.message}). Retrying in ${delay}ms...`);
        await new Promise(r => setTimeout(r, delay));
        delay *= 2;
        if (retries === 0) {
          throw new Error(`Failed to upload chunk starting at index ${i}: ${err.message}`);
        }
      }
    }
  }

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n✓ Ingestion complete in ${elapsed}s! All ${uploaded} questions written to interviewQuestions.`);

  // Update checkpoint
  checkpoint.completedFiles.push(TARGET_FILE);
  checkpoint.uploadedHashes = (checkpoint.uploadedHashes || []).concat(newHashes);
  checkpoint.totalProcessed = (checkpoint.totalProcessed || 0) + rawList.length;
  checkpoint.totalUploaded = (checkpoint.totalUploaded || 0) + uploaded;
  saveCheckpoint(checkpoint);
  console.log(`✓ Checkpoint updated successfully (${checkpoint.completedFiles.length} total files tracked).`);

  // Verify in Firestore
  const countSnap = await db.collection('interviewQuestions')
    .where('sourceFile', '==', FILE_NAME)
    .count()
    .get();
  console.log(`✓ Firestore live verification: ${countSnap.data().count} questions confirmed for ${FILE_NAME}.`);

  const totalSnap = await db.collection('interviewQuestions').count().get();
  console.log(`✓ Grand Total interviewQuestions in Firestore: ${totalSnap.data().count}.`);
}

run().then(() => process.exit(0)).catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
