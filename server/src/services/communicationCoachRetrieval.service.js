import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { logger } from '../config/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATASET_PATH = path.resolve(__dirname, '../data/communicationCoach/dataset_10k.json');

let cachedRecords = null;
let indexByDifficulty = null;

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

function loadDataset() {
  if (cachedRecords) return cachedRecords;
  try {
    if (!fs.existsSync(DATASET_PATH)) {
      cachedRecords = [];
      indexByDifficulty = new Map();
      return cachedRecords;
    }
    const raw = fs.readFileSync(DATASET_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    cachedRecords = Array.isArray(parsed) ? parsed : [];
    indexByDifficulty = new Map();
    for (const rec of cachedRecords) {
      if (!indexByDifficulty.has(rec.difficulty)) indexByDifficulty.set(rec.difficulty, []);
      indexByDifficulty.get(rec.difficulty).push(rec);
    }
    return cachedRecords;
  } catch (err) {
    logger.warn({ err: err.message }, '[CommunicationCoachRetrieval] Failed to load 10k dataset');
    cachedRecords = [];
    indexByDifficulty = new Map();
    return cachedRecords;
  }
}

/**
 * Retrieve diverse, relevant few-shot examples from the 10k dataset for Gemini/Groq prompting.
 */
export function retrieveCoachExamples({ message = '', proficiencyLevel = 'Beginner', topic = '', limit = 3 } = {}) {
  const all = loadDataset();
  if (all.length === 0) return [];

  const pool = indexByDifficulty.get(proficiencyLevel) || all;
  const queryTokens = new Set(tokenize(`${message} ${topic}`));
  const topicLower = String(topic || '').toLowerCase();

  // Sample evenly across the difficulty pool (2000 items) for sub-2ms retrieval
  const step = Math.max(1, Math.floor(pool.length / 250));
  const scored = [];
  for (let i = 0; i < pool.length; i += step) {
    const rec = pool[i];
    let score = 0;
    if (topicLower && rec.topic?.toLowerCase().includes(topicLower)) score += 4;
    if (rec.grammar?.hasMistakes) score += 1;
    const recTokens = tokenize(`${rec.userMessage} ${rec.scenario} ${rec.category}`);
    for (const tok of recTokens) {
      if (queryTokens.has(tok)) score += 2;
    }
    scored.push({ rec, score });
  }

  scored.sort((a, b) => b.score - a.score);
  const picked = [];
  const usedCats = new Set();
  for (const item of scored) {
    if (picked.length >= limit) break;
    if (!usedCats.has(item.rec.category) || picked.length >= scored.length - 1) {
      picked.push(item.rec);
      usedCats.add(item.rec.category);
    }
  }
  return picked;
}

/**
 * Return pronunciation/shadowing or roleplay practice scripts from the dataset.
 */
export function getPracticeScripts({ difficulty = 'Beginner', category = 'pronunciation_shadowing', limit = 6 } = {}) {
  const all = loadDataset();
  const filtered = all.filter(
    (r) =>
      (!difficulty || r.difficulty === difficulty) &&
      (!category || r.category === category)
  );
  const uniqueScripts = [];
  const seen = new Set();
  for (const r of filtered) {
    const key = r.shadowing?.script || r.userMessage;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueScripts.push({
        id: r.id,
        difficulty: r.difficulty,
        cefr: r.cefr,
        topic: r.topic,
        scenario: r.scenario,
        script: r.shadowing?.script || r.userMessage,
        focusPhonemes: r.shadowing?.focusPhonemes || [],
        stressPattern: r.shadowing?.stressPattern || '',
        tip: r.shadowing?.tip || '',
      });
    }
    if (uniqueScripts.length >= limit) break;
  }
  return uniqueScripts;
}

/**
 * Optional speaking assessment: compares spoken transcript against a target shadowing script.
 */
export function evaluateSpeakingAttempt({ targetScript = '', spokenTranscript = '' } = {}) {
  const targetTokens = tokenize(targetScript);
  const spokenTokens = tokenize(spokenTranscript);
  if (targetTokens.length === 0) {
    return { accuracyPct: 0, matchedWords: 0, totalWords: 0, missedWords: [], feedback: 'Provide a target script.' };
  }
  const spokenSet = new Set(spokenTokens);
  const missedWords = targetTokens.filter((w) => !spokenSet.has(w));
  const matchedWords = targetTokens.length - missedWords.length;
  const accuracyPct = Math.round((matchedWords / targetTokens.length) * 100);

  let feedback = 'Great clarity and pacing!';
  if (accuracyPct < 60) {
    feedback = 'Try speaking a bit more slowly and clearly, focusing on each missed word.';
  } else if (accuracyPct < 85) {
    feedback = 'Good flow! Repeat once more while stressing the missed words clearly.';
  }

  return {
    accuracyPct,
    matchedWords,
    totalWords: targetTokens.length,
    missedWords,
    feedback,
  };
}

export function getDatasetStats() {
  const all = loadDataset();
  return { totalRecords: all.length };
}
