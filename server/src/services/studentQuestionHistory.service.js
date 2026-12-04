import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import admin from 'firebase-admin';
import { isFirebaseInitialized } from '../config/firebase.js';
import { logger } from '../config/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const HISTORY_FILE_PATH = path.resolve(__dirname, '../data/student_question_histories.json');

// Stopwords for semantic fingerprinting
const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'he',
  'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the', 'to', 'was', 'were',
  'will', 'with', 'what', 'how', 'why', 'explain', 'describe', 'difference',
  'between', 'can', 'you', 'give', 'example', 'does', 'do', 'would'
]);

class StudentQuestionHistoryService {
  constructor() {
    this.histories = new Map(); // studentId -> array of question records
    this.studentProfiles = new Map(); // studentId -> learning profile
    this._recordMetaCache = new WeakMap(); // record -> { normText, tokens } (never serialized to disk/Firestore)
    this.loadFromDisk();
  }

  loadFromDisk() {
    try {
      if (fs.existsSync(HISTORY_FILE_PATH)) {
        const raw = fs.readFileSync(HISTORY_FILE_PATH, 'utf-8');
        const data = JSON.parse(raw);
        for (const [studentId, records] of Object.entries(data)) {
          this.histories.set(studentId, records);
        }
        logger.info({ totalStudents: this.histories.size }, 'Student question histories loaded from disk.');
      }
    } catch (err) {
      logger.error({ err }, 'Error loading student question histories from disk.');
    }
  }

  saveToDisk() {
    try {
      const exportObj = {};
      for (const [studentId, records] of this.histories.entries()) {
        exportObj[studentId] = records;
      }
      fs.writeFileSync(HISTORY_FILE_PATH, JSON.stringify(exportObj, null, 2));
    } catch (err) {
      logger.error({ err }, 'Error saving student question histories to disk.');
    }
  }

  /**
   * Compute a robust semantic fingerprint for question text
   */
  computeSemanticFingerprint(text) {
    if (!text) return '';
    const cleaned = text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !STOPWORDS.has(w))
      .sort()
      .join(' ');

    return crypto.createHash('sha256').update(cleaned).digest('hex').substring(0, 16);
  }

  _extractTokens(text) {
    if (!text) return new Set();
    const normalize = (w) => {
      let s = w.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (s === 'js') s = 'javascript';
      if (s.endsWith('ing')) s = s.slice(0, -3);
      else if (s.endsWith('ies')) s = s.slice(0, -3) + 'y';
      else if (s.endsWith('es')) s = s.slice(0, -2);
      else if (s.endsWith('s') && !s.endsWith('ss')) s = s.slice(0, -1);
      return s;
    };
    return new Set(
      text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .map(normalize)
        .filter((w) => w.length > 2 && !STOPWORDS.has(w))
    );
  }

  _similarityFromSets(tokensA, tokensB) {
    if (!tokensA?.size || !tokensB?.size) return 0;
    let intersectionCount = 0;
    const [smaller, larger] = tokensA.size <= tokensB.size ? [tokensA, tokensB] : [tokensB, tokensA];
    for (const token of smaller) {
      if (larger.has(token)) intersectionCount += 1;
    }
    if (intersectionCount === 0) return 0;
    const unionCount = tokensA.size + tokensB.size - intersectionCount;
    const jaccard = intersectionCount / unionCount;
    const overlapCoeff = intersectionCount / smaller.size;
    return Math.max(jaccard, overlapCoeff * 0.75);
  }

  /**
   * Token overlap similarity between two question strings with technical token normalization
   */
  computeSemanticSimilarity(textA, textB) {
    if (!textA || !textB) return 0;
    return this._similarityFromSets(this._extractTokens(textA), this._extractTokens(textB));
  }

  /**
   * Record a question asked to a student
   */
  recordQuestionAsked({
    studentId,
    sessionId,
    questionId,
    questionText,
    technology = 'General',
    jobRole = 'Software Engineer',
    topic = 'Core Technical',
    difficulty = 'Medium',
    category = 'Technical',
    answerStatus = 'unanswered',
    score = null
  }) {
    if (!studentId || !questionText) return;

    if (!this.histories.has(studentId)) {
      this.histories.set(studentId, []);
    }

    const fingerprint = this.computeSemanticFingerprint(questionText);
    const record = {
      recordId: `rec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      studentId,
      sessionId,
      questionId: questionId || `q_${Date.now()}`,
      questionText,
      semanticFingerprint: fingerprint,
      technology,
      jobRole,
      topic,
      difficulty,
      category,
      timestamp: new Date().toISOString(),
      answerStatus,
      score
    };

    this.histories.get(studentId).push(record);
    this.saveToDisk();

    if (isFirebaseInitialized) {
      admin
        .firestore()
        .collection('interview_user_history')
        .doc(String(studentId))
        .set(
          {
            studentId: String(studentId),
            records: this.histories.get(studentId).slice(-250),
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        )
        .catch((err) => logger.warn({ err: err.message }, 'Failed to sync question history to Firestore'));
    }

    logger.info(
      { studentId, questionId: record.questionId, fingerprint },
      'Permanently recorded question for student history'
    );

    return record;
  }

  async hydrateFromFirestore(studentId) {
    if (!studentId || !isFirebaseInitialized) return;
    try {
      const snap = await admin.firestore().collection('interview_user_history').doc(String(studentId)).get();
      if (!snap.exists) return;
      const remoteRecords = Array.isArray(snap.data()?.records) ? snap.data().records : [];
      if (remoteRecords.length === 0) return;

      const local = this.histories.get(studentId) || [];
      const seenIds = new Set(local.map((r) => `${r.questionId}:${r.semanticFingerprint}`));
      let added = false;
      for (const rec of remoteRecords) {
        const key = `${rec.questionId}:${rec.semanticFingerprint}`;
        if (!seenIds.has(key)) {
          local.push(rec);
          seenIds.add(key);
          added = true;
        }
      }
      if (added || !this.histories.has(studentId)) {
        this.histories.set(studentId, local);
      }
    } catch (err) {
      logger.warn({ err: err.message, studentId }, 'Firestore history hydration skipped');
    }
  }

  /**
   * Check if a question is an exact or semantic duplicate for a specific student
   */
  isQuestionDuplicateOrSimilar(studentId, questionText, topic = '') {
    if (!studentId || !questionText) return { isDuplicate: false };
    const history = this.histories.get(studentId) || [];
    if (history.length === 0) return { isDuplicate: false };

    const normNew = questionText.trim().toLowerCase();
    const newFingerprint = this.computeSemanticFingerprint(questionText);
    const newTokens = this._extractTokens(questionText);

    for (const past of history) {
      let meta = this._recordMetaCache.get(past);
      if (!meta) {
        meta = {
          normText: (past.questionText || '').trim().toLowerCase(),
          tokens: this._extractTokens(past.questionText),
        };
        this._recordMetaCache.set(past, meta);
      }

      // 1. Exact text match
      if (meta.normText === normNew) {
        return { isDuplicate: true, reason: 'Exact text match', pastRecord: past };
      }

      // 2. Exact semantic fingerprint match
      if (past.semanticFingerprint === newFingerprint) {
        return { isDuplicate: true, reason: 'Identical semantic concept fingerprint', pastRecord: past };
      }

      // 3. High Jaccard / Overlap similarity (>= 0.40 threshold indicates semantic duplication in technical interviews)
      const similarity = this._similarityFromSets(meta.tokens, newTokens);
      if (similarity >= 0.40) {
        return { isDuplicate: true, reason: `High semantic similarity (${Math.round(similarity * 100)}%)`, pastRecord: past };
      }
    }

    return { isDuplicate: false };
  }

  /**
   * Filter an array of candidate questions to return ONLY unseen, fresh questions for this student
   */
  filterUnseenQuestions(studentId, candidateQuestions, maxResults = 0) {
    if (!studentId || !Array.isArray(candidateQuestions)) return candidateQuestions;

    const results = [];
    for (const q of candidateQuestions) {
      const text = q.question || q.questionText || '';
      const dupCheck = this.isQuestionDuplicateOrSimilar(studentId, text, q.topic);
      if (!dupCheck.isDuplicate) {
        results.push(q);
        if (maxResults > 0 && results.length >= maxResults) break;
      }
    }
    return results;
  }

  /**
   * Generate comprehensive personalized student learning profile
   */
  getStudentLearningProfile(studentId) {
    const history = this.histories.get(studentId) || [];

    const totalQuestions = history.length;
    const uniqueFingerprints = new Set(history.map(h => h.semanticFingerprint)).size;
    const sessionIds = new Set(history.map(h => h.sessionId)).size;

    const technologiesCount = {};
    const topicScores = {}; // topic -> { total: 0, count: 0 }

    history.forEach(h => {
      technologiesCount[h.technology] = (technologiesCount[h.technology] || 0) + 1;
      
      const t = h.topic || 'General';
      if (!topicScores[t]) topicScores[t] = { total: 0, count: 0 };
      if (h.score !== null && h.score !== undefined) {
        topicScores[t].total += Number(h.score);
        topicScores[t].count += 1;
      }
    });

    const strongTopics = [];
    const weakTopics = [];

    for (const [topic, data] of Object.entries(topicScores)) {
      if (data.count > 0) {
        const avg = data.total / data.count;
        if (avg >= 80) strongTopics.push({ topic, averageScore: Math.round(avg) });
        else if (avg < 70) weakTopics.push({ topic, averageScore: Math.round(avg) });
      }
    }

    return {
      studentId,
      totalInterviewsCompleted: sessionIds,
      totalQuestionsAttempted: totalQuestions,
      uniqueQuestionsAttempted: uniqueFingerprints,
      technologiesPracticed: technologiesCount,
      strongTopics,
      weakTopics,
      recentQuestions: history.slice(-10).reverse()
    };
  }
}

export const studentQuestionHistoryService = new StudentQuestionHistoryService();
