import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';
import { db as adminDb } from '../config/firebase.js';
import { logger } from '../config/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '../data/study_studio');
const YT_CACHE_PATH = path.join(DATA_DIR, 'youtube_cache.json');
const YT_CATALOG_PATH = path.join(DATA_DIR, 'youtube_catalog.json');
const YT_UNLOCKS_PATH = path.join(DATA_DIR, 'youtube_unlocks.json');

const SEARCH_TTL_MS = 24 * 60 * 60 * 1000; // 24h policy-compliant search cache
const CATALOG_TTL_MS = 24 * 60 * 60 * 1000; // 24h video metadata refresh
const L1_MAX_ENTRIES = 500;
const MAX_CONCURRENT_YT_CALLS = 5;
const SEARCH_QUOTA_COST = 100;
const VIDEOS_QUOTA_COST = 1;

// ─── PHASE 1: CENTRALIZED KEY MANAGEMENT (COMPLIANT FAILOVER) ─────────────────
function maskKey(key = '') {
  const s = String(key || '').trim();
  if (s.length <= 8) return '****';
  return `****${s.slice(-4)}`;
}

function loadConfiguredKeys() {
  const raw = [env.YOUTUBE_API_KEY || '', ...(String(env.YOUTUBE_API_KEYS || '').split(','))]
    .map((k) => k.trim())
    .filter(Boolean);
  const unique = [...new Set(raw)];
  return unique.map((key, idx) => ({
    id: `key_${idx + 1}`,
    masked: maskKey(key),
    key,
    status: 'active', // 'active' | 'invalid' | 'disabled' | 'quota_exhausted'
    lastError: null,
    quotaExhaustedUntil: 0,
  }));
}

let keyRegistry = loadConfiguredKeys();

export function reloadYouTubeKeys() {
  keyRegistry = loadConfiguredKeys();
  return getMaskedKeyHealth();
}

export function getMaskedKeyHealth() {
  const now = Date.now();
  return keyRegistry.map((entry) => ({
    id: entry.id,
    masked: entry.masked,
    status: entry.status === 'quota_exhausted' && now >= entry.quotaExhaustedUntil ? 'active' : entry.status,
    lastError: entry.lastError,
  }));
}

function getNextCredential(excludeIds = new Set()) {
  const now = Date.now();
  // Policy: NEVER rotate to another key if a key is quota_exhausted to bypass project quota limits.
  // Only fail over when a credential is invalid/disabled/unavailable.
  const quotaBlocked = keyRegistry.some((k) => k.status === 'quota_exhausted' && now < k.quotaExhaustedUntil);
  if (quotaBlocked) return null;

  for (const entry of keyRegistry) {
    if (excludeIds.has(entry.id)) continue;
    if (entry.status === 'quota_exhausted' && now >= entry.quotaExhaustedUntil) {
      entry.status = 'active';
      entry.lastError = null;
    }
    if (entry.status === 'active') return entry;
  }
  return null;
}

// ─── PHASE 6: QUOTA TRACKING, ERROR CLASSIFICATION & CIRCUIT BREAKER ─────────
function getPacificDateKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(date);
}

export function getIstDateKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(date);
}

function getNextIstMidnightIso() {
  const istNow = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const next = new Date(istNow);
  next.setHours(24, 0, 0, 0);
  const diffMs = next.getTime() - istNow.getTime();
  return new Date(Date.now() + Math.max(60_000, diffMs)).toISOString();
}

function getNextPacificMidnightMs() {
  const ptNow = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
  const next = new Date(ptNow);
  next.setHours(24, 0, 0, 0);
  return Date.now() + Math.max(60_000, next.getTime() - ptNow.getTime());
}

let dailyUnlockLimit = Number(env.YOUTUBE_DAILY_UNLOCK_LIMIT || 10);
let dailyQuotaBudget = Number(env.YOUTUBE_DAILY_QUOTA_BUDGET || 10000);

const analytics = {
  quotaDateKey: getPacificDateKey(),
  quotaUnitsUsed: 0,
  searchListCalls: 0,
  videosListCalls: 0,
  l1CacheHits: 0,
  l2CacheHits: 0,
  coalescedHits: 0,
  catalogHits: 0,
  staleFallbackHits: 0,
  cacheMisses: 0,
  apiCallsSaved: 0,
  activeStudentsToday: new Set(),
  unlockDateKey: getIstDateKey(),
  totalUnlocksToday: 0,
  replayHitsToday: 0,
  unlockLimitBlocksToday: 0,
  firestoreReads: 0,
  firestoreWrites: 0,
  apiErrors: {
    QUOTA_EXCEEDED: 0,
    INVALID_KEY: 0,
    PERMISSION_DENIED: 0,
    TRANSIENT_UPSTREAM: 0,
    NETWORK: 0,
  },
  circuitBreaker: {
    state: 'closed', // 'closed' | 'open'
    reason: null,
    openUntil: 0,
    consecutiveFailures: 0,
  },
};

function rotateAnalyticsDatesIfNeeded() {
  const pt = getPacificDateKey();
  if (analytics.quotaDateKey !== pt) {
    analytics.quotaDateKey = pt;
    analytics.quotaUnitsUsed = 0;
    analytics.searchListCalls = 0;
    analytics.videosListCalls = 0;
    analytics.circuitBreaker = { state: 'closed', reason: null, openUntil: 0, consecutiveFailures: 0 };
  }
  const ist = getIstDateKey();
  if (analytics.unlockDateKey !== ist) {
    analytics.unlockDateKey = ist;
    analytics.activeStudentsToday = new Set();
    analytics.totalUnlocksToday = 0;
    analytics.replayHitsToday = 0;
    analytics.unlockLimitBlocksToday = 0;
  }
}

function classifyYouTubeError(status, errText = '') {
  const txt = String(errText || '').toLowerCase();
  if (status === 429 || txt.includes('quotaexceeded') || txt.includes('dailylimitexceeded')) {
    return 'QUOTA_EXCEEDED';
  }
  if (status === 400 && (txt.includes('api_key_invalid') || txt.includes('api key not valid'))) {
    return 'INVALID_KEY';
  }
  if (status === 403 && (txt.includes('accessnotconfigured') || txt.includes('referer') || txt.includes('forbidden') || txt.includes('keyexpired'))) {
    return 'PERMISSION_DENIED';
  }
  if (status >= 500 || status === 408) {
    return 'TRANSIENT_UPSTREAM';
  }
  return 'NETWORK';
}

function isCircuitOpen() {
  rotateAnalyticsDatesIfNeeded();
  if (analytics.circuitBreaker.state === 'open') {
    if (Date.now() >= analytics.circuitBreaker.openUntil) {
      analytics.circuitBreaker = { state: 'closed', reason: null, openUntil: 0, consecutiveFailures: 0 };
      return false;
    }
    return true;
  }
  if (dailyQuotaBudget > 0 && analytics.quotaUnitsUsed >= dailyQuotaBudget) {
    analytics.circuitBreaker = {
      state: 'open',
      reason: 'DAILY_QUOTA_BUDGET_REACHED',
      openUntil: getNextPacificMidnightMs(),
      consecutiveFailures: 0,
    };
    return true;
  }
  return false;
}

// ─── PHASE 2: MULTI-LAYER CACHE (L1 LRU + L2 FIRESTORE & DISK) ───────────────
class LRUCache {
  constructor(maxEntries = L1_MAX_ENTRIES) {
    this.maxEntries = maxEntries;
    this.map = new Map();
  }
  get(key) {
    if (!this.map.has(key)) return null;
    const val = this.map.get(key);
    this.map.delete(key);
    this.map.set(key, val);
    return val;
  }
  set(key, val) {
    if (this.map.has(key)) this.map.delete(key);
    else if (this.map.size >= this.maxEntries) {
      const oldest = this.map.keys().next().value;
      this.map.delete(oldest);
    }
    this.map.set(key, val);
  }
  clear() {
    this.map.clear();
  }
  size() {
    return this.map.size;
  }
}

const l1SearchCache = new LRUCache(L1_MAX_ENTRIES);
let diskCacheMem = null;
let diskCatalogMem = null;
let diskUnlocksMem = null;
let firestoreCooldownUntil = 0;

function safeReadJson(filePath, fallback = {}) {
  try {
    if (fs.existsSync(filePath)) return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {}
  return fallback;
}

function safeWriteJson(filePath, data) {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  } catch {}
}

function getDiskCache() {
  if (!diskCacheMem) diskCacheMem = safeReadJson(YT_CACHE_PATH, {});
  return diskCacheMem;
}

function getDiskCatalog() {
  if (!diskCatalogMem) diskCatalogMem = safeReadJson(YT_CATALOG_PATH, { byVideoId: {}, byTopicKey: {} });
  return diskCatalogMem;
}

function getDiskUnlocks() {
  if (!diskUnlocksMem) diskUnlocksMem = safeReadJson(YT_UNLOCKS_PATH, {});
  return diskUnlocksMem;
}

function canUseFirestore() {
  return Boolean(adminDb) && Date.now() >= firestoreCooldownUntil;
}

async function firestoreGet(col, docId) {
  if (!canUseFirestore()) return null;
  try {
    analytics.firestoreReads += 1;
    const snap = await Promise.race([
      adminDb.collection(col).doc(docId).get(),
      new Promise((_, rej) => setTimeout(() => rej(new Error('Firestore timeout')), 2000)),
    ]);
    return snap.exists ? snap.data() : null;
  } catch (err) {
    if (/timeout|unavailable/i.test(String(err?.message || ''))) {
      firestoreCooldownUntil = Date.now() + 30_000;
    }
    return null;
  }
}

async function firestoreSet(col, docId, payload) {
  if (!canUseFirestore()) return;
  try {
    analytics.firestoreWrites += 1;
    await Promise.race([
      adminDb.collection(col).doc(docId).set(payload, { merge: true }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('Firestore timeout')), 2000)),
    ]);
  } catch (err) {
    if (/timeout|unavailable/i.test(String(err?.message || ''))) {
      firestoreCooldownUntil = Date.now() + 30_000;
    }
  }
}

function safeDocKey(str = '') {
  return Buffer.from(String(str)).toString('base64url').slice(0, 120);
}

export function normalizeYouTubeSearchTopic(raw = '') {
  const spellingMap = [
    [/\bkadans?\b|\bkadanes?\b/gi, "Kadane's"],
    [/\balgoritm\b|\balgorithum\b|\balgorihm\b/gi, 'Algorithm'],
    [/\bbinry\b|\bbinery\b/gi, 'Binary'],
    [/\bserch\b|\bseach\b/gi, 'Search'],
    [/\bnormalizaton\b|\bnormalisation\b/gi, 'Normalization'],
    [/\bdifferentation\b|\bdiffrentiation\b/gi, 'Differentiation'],
    [/\bnewtons\b/gi, "Newton's"],
    [/\bdyanmic\b|\bdynamik\b/gi, 'Dynamic'],
    [/\bprograming\b/gi, 'Programming'],
    [/\bjavscript\b/gi, 'JavaScript'],
    [/\bpyhton\b/gi, 'Python'],
  ];
  let s = String(raw || '')
    .replace(/^(mastering|understanding|introduction to|complete guide to|learn)\s+/i, '')
    .split(/[:|—–]/)[0];
  for (const [rx, rep] of spellingMap) s = s.replace(rx, rep);
  const stop = new Set(['logic', 'optimization', 'complexity', 'analysis', 'intuition', 'deep', 'dive', 'overview', 'complete', 'guide', 'basics', 'for', 'the', 'and', 'with', 'from', 'to', 'in', 'of']);
  const words = s
    .replace(/[^\w\s'+#.-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !stop.has(w.toLowerCase()));
  const trimmed = words.slice(0, 4).join(' ').trim();
  if (/^kadane'?s$/i.test(trimmed)) return "Kadane's Algorithm";
  if (/^binary\s+search$/i.test(trimmed)) return 'Binary Search Algorithm';
  return trimmed || String(raw || '').trim().slice(0, 48);
}

function parseIsoDurationSeconds(iso = '') {
  const m = String(iso).match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  return Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
}

function formatDurationClock(sec = 0) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  return `${m}:${String(r).padStart(2, '0')}`;
}

// ─── PHASE 3: CONCURRENCY SEMAPHORE, COALESCING & BACKOFF ─────────────────────
let activeYtCalls = 0;
const waitQueue = [];

async function withConcurrencyLimit(fn) {
  if (activeYtCalls >= MAX_CONCURRENT_YT_CALLS) {
    await new Promise((resolve) => waitQueue.push(resolve));
  }
  activeYtCalls += 1;
  try {
    return await fn();
  } finally {
    activeYtCalls -= 1;
    const next = waitQueue.shift();
    if (next) next();
  }
}

async function fetchWithCompliantFailover(urlBuilder, quotaCost, fetchImpl = fetch) {
  if (isCircuitOpen()) {
    throw Object.assign(new Error('YouTube API quota circuit breaker is open'), {
      statusCode: 429,
      code: 'CIRCUIT_OPEN',
    });
  }

  const excluded = new Set();
  while (true) {
    const cred = getNextCredential(excluded);
    if (!cred) {
      throw Object.assign(new Error('No active YouTube API credential available'), {
        statusCode: 429,
        code: 'QUOTA_EXCEEDED',
      });
    }

    const maxAttempts = 3;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const res = await withConcurrencyLimit(() => fetchImpl(urlBuilder(cred.key)));
        if (res.ok) {
          rotateAnalyticsDatesIfNeeded();
          analytics.quotaUnitsUsed += quotaCost;
          if (quotaCost === SEARCH_QUOTA_COST) analytics.searchListCalls += 1;
          else analytics.videosListCalls += 1;
          analytics.circuitBreaker.consecutiveFailures = 0;
          return await res.json();
        }

        const errTxt = await res.text().catch(() => '');
        const kind = classifyYouTubeError(res.status, errTxt);
        analytics.apiErrors[kind] = (analytics.apiErrors[kind] || 0) + 1;

        if (kind === 'QUOTA_EXCEEDED') {
          cred.status = 'quota_exhausted';
          cred.lastError = 'QUOTA_EXCEEDED';
          cred.quotaExhaustedUntil = getNextPacificMidnightMs();
          analytics.circuitBreaker = {
            state: 'open',
            reason: 'QUOTA_EXCEEDED',
            openUntil: cred.quotaExhaustedUntil,
            consecutiveFailures: analytics.circuitBreaker.consecutiveFailures + 1,
          };
          // Policy: NEVER rotate to another key when quota is exceeded
          throw Object.assign(new Error('YouTube Data API daily quota exceeded'), {
            statusCode: 429,
            code: 'QUOTA_EXCEEDED',
          });
        }

        if (kind === 'INVALID_KEY' || kind === 'PERMISSION_DENIED') {
          cred.status = kind === 'INVALID_KEY' ? 'invalid' : 'disabled';
          cred.lastError = kind;
          excluded.add(cred.id);
          logger.warn({ keyId: cred.id, masked: cred.masked, kind }, 'YouTube credential unavailable; failing over');
          break; // break retry loop -> try next valid credential
        }

        // Transient 5xx -> exponential backoff with jitter
        if (attempt < maxAttempts - 1) {
          const delay = 250 * Math.pow(2, attempt) + Math.floor(Math.random() * 150);
          await new Promise((r) => setTimeout(r, delay));
          continue;
        }
        throw Object.assign(new Error(`YouTube upstream failed (HTTP ${res.status})`), {
          statusCode: 502,
          code: kind,
        });
      } catch (err) {
        if (err.code === 'QUOTA_EXCEEDED' || err.code === 'CIRCUIT_OPEN') throw err;
        analytics.apiErrors.NETWORK += 1;
        if (attempt < maxAttempts - 1) {
          const delay = 250 * Math.pow(2, attempt) + Math.floor(Math.random() * 150);
          await new Promise((r) => setTimeout(r, delay));
          continue;
        }
        throw Object.assign(new Error(err.message || 'YouTube network error'), {
          statusCode: 502,
          code: 'NETWORK',
        });
      }
    }
  }
}

// ─── PHASE 4: SHARED EDUCATIONAL VIDEO CATALOG ────────────────────────────────
async function upsertCatalogVideos(videos = [], meta = {}) {
  if (!Array.isArray(videos) || videos.length === 0) return;
  const catalog = getDiskCatalog();
  const now = Date.now();
  const topicKey = `${String(meta.topic || '').toLowerCase()}|${String(meta.language || 'english').toLowerCase()}|${String(meta.difficulty || 'all').toLowerCase()}`;

  for (const v of videos) {
    if (!v?.videoId) continue;
    catalog.byVideoId[v.videoId] = {
      ...v,
      subject: meta.subject || v.subject || 'General',
      topic: meta.topic || v.topic || '',
      language: meta.language || 'English',
      difficulty: meta.difficulty || 'Intermediate',
      updatedAt: now,
    };
  }
  catalog.byTopicKey[topicKey] = {
    videoIds: videos.map((v) => v.videoId).filter(Boolean),
    subject: meta.subject || 'General',
    topic: meta.topic || '',
    language: meta.language || 'English',
    difficulty: meta.difficulty || 'Intermediate',
    updatedAt: now,
  };
  safeWriteJson(YT_CATALOG_PATH, catalog);
  await firestoreSet('youtubeEduCatalog', safeDocKey(topicKey), {
    topicKey,
    subject: meta.subject || 'General',
    topic: meta.topic || '',
    language: meta.language || 'English',
    difficulty: meta.difficulty || 'Intermediate',
    items: videos,
    updatedAt: now,
  });
}

async function getCatalogFallback(topic, language, difficulty) {
  const catalog = getDiskCatalog();
  const key = `${String(topic || '').toLowerCase()}|${String(language || 'english').toLowerCase()}|${String(difficulty || 'all').toLowerCase()}`;
  const entry = catalog.byTopicKey[key];
  if (entry && Array.isArray(entry.videoIds) && entry.videoIds.length > 0) {
    const fresh = Date.now() - Number(entry.updatedAt || 0) < CATALOG_TTL_MS;
    const items = entry.videoIds.map((id) => catalog.byVideoId[id]).filter(Boolean);
    if (items.length > 0) return { items, fresh };
  }
  const remote = await firestoreGet('youtubeEduCatalog', safeDocKey(key));
  if (remote && Array.isArray(remote.items) && remote.items.length > 0) {
    const fresh = Date.now() - Number(remote.updatedAt || 0) < CATALOG_TTL_MS;
    return { items: remote.items, fresh };
  }
  return { items: [], fresh: false };
}

export async function batchFetchVideoDetails(videoIds = [], fetchImpl = fetch) {
  const uniqueIds = [...new Set(videoIds.filter(Boolean))];
  if (uniqueIds.length === 0) return [];
  const catalog = getDiskCatalog();
  const now = Date.now();
  const freshResults = [];
  const staleOrMissing = [];

  for (const id of uniqueIds) {
    const cached = catalog.byVideoId[id];
    if (cached && now - Number(cached.updatedAt || 0) < CATALOG_TTL_MS) {
      freshResults.push(cached);
    } else {
      staleOrMissing.push(id);
    }
  }

  for (let i = 0; i < staleOrMissing.length; i += 50) {
    const batch = staleOrMissing.slice(i, i + 50);
    const json = await fetchWithCompliantFailover((key) => {
      const p = new URLSearchParams({ part: 'contentDetails,snippet,status', id: batch.join(','), key });
      return `https://www.googleapis.com/youtube/v3/videos?${p.toString()}`;
    }, VIDEOS_QUOTA_COST, fetchImpl);
    for (const det of json.items || []) {
      const sn = det.snippet || {};
      const durationSeconds = parseIsoDurationSeconds(det?.contentDetails?.duration || '');
      const formatted = {
        videoId: det.id,
        title: sn.title || 'YouTube Video',
        description: String(sn.description || '').slice(0, 400),
        channelTitle: sn.channelTitle || 'YouTube',
        publishedAt: sn.publishedAt || '',
        thumbnail: sn.thumbnails?.medium?.url || sn.thumbnails?.default?.url || '',
        durationSeconds,
        durationFormatted: durationSeconds > 0 ? formatDurationClock(durationSeconds) : 'Unknown',
        embeddable: det?.status?.embeddable !== false,
        watchUrl: `https://www.youtube.com/watch?v=${det.id}`,
        updatedAt: now,
      };
      catalog.byVideoId[det.id] = formatted;
      freshResults.push(formatted);
    }
  }
  if (staleOrMissing.length > 0) safeWriteJson(YT_CATALOG_PATH, catalog);
  return freshResults;
}

// ─── COALESCED SEARCH ENTRYPOINT (PHASES 2, 3, 4, 6) ──────────────────────────
const inFlightSearches = new Map();

export async function searchYouTubeOptimized({
  query,
  topic = '',
  subject = 'General',
  chapterContext = '',
  keywords = [],
  level = '',
  language = 'English',
  durationFilter = 'any',
  maxResults = 8,
  fetchImpl = fetch,
}) {
  rotateAnalyticsDatesIfNeeded();
  const cleanTopic = normalizeYouTubeSearchTopic(topic || query || '');
  const cleanQ = normalizeYouTubeSearchTopic(query || topic || '');
  if (!cleanQ) {
    throw Object.assign(new Error('Search query is required'), { statusCode: 400 });
  }

  const limit = Math.min(15, Math.max(1, Number(maxResults) || 8));
  const langKey = String(language || 'English').toLowerCase();
  const levelKey = String(level || 'all').toLowerCase();
  const cacheKey = `${cleanQ.toLowerCase()}|${langKey}|${durationFilter}|${levelKey}`;

  // Layer 1: In-Memory LRU
  const l1 = l1SearchCache.get(cacheKey);
  if (l1 && Date.now() - Number(l1.updatedAt || 0) < SEARCH_TTL_MS && l1.items.length >= 1) {
    analytics.l1CacheHits += 1;
    analytics.apiCallsSaved += 1;
    return l1.items.slice(0, limit);
  }

  // Request Coalescing: 100/1000 concurrent requests share 1 promise
  if (inFlightSearches.has(cacheKey)) {
    analytics.coalescedHits += 1;
    analytics.apiCallsSaved += 1;
    const shared = await inFlightSearches.get(cacheKey);
    return shared.slice(0, limit);
  }

  const workPromise = (async () => {
    // Layer 2: Disk + Firestore persistent cache
    const diskCache = getDiskCache();
    let l2Entry = diskCache[cacheKey];
    if (!l2Entry || Date.now() - Number(l2Entry.updatedAt || 0) >= SEARCH_TTL_MS) {
      const fsEntry = await firestoreGet('youtubeSearchCache', safeDocKey(cacheKey));
      if (fsEntry && Array.isArray(fsEntry.items) && Date.now() - Number(fsEntry.updatedAt || 0) < SEARCH_TTL_MS) {
        l2Entry = fsEntry;
        diskCache[cacheKey] = fsEntry;
        safeWriteJson(YT_CACHE_PATH, diskCache);
      }
    }

    if (l2Entry && Array.isArray(l2Entry.items) && l2Entry.items.length >= 4 && Date.now() - Number(l2Entry.updatedAt || 0) < SEARCH_TTL_MS) {
      analytics.l2CacheHits += 1;
      analytics.apiCallsSaved += 1;
      l1SearchCache.set(cacheKey, l2Entry);
      return l2Entry.items;
    }

    // Shared Catalog check before hitting YouTube API
    const cat = await getCatalogFallback(cleanQ, langKey, levelKey);
    if (cat.fresh && cat.items.length >= 4) {
      analytics.catalogHits += 1;
      analytics.apiCallsSaved += 1;
      const entry = { items: cat.items, updatedAt: Date.now() };
      l1SearchCache.set(cacheKey, entry);
      return cat.items;
    }

    analytics.cacheMisses += 1;

    // Live YouTube Data API call (guarded by quota circuit breaker + key failover)
    const kwList = Array.isArray(keywords)
      ? keywords.map((k) => String(k).trim()).filter(Boolean)
      : String(keywords || '').split(',').map((k) => k.trim()).filter(Boolean);
    const langHint = langKey === 'hinglish' || langKey === 'hindi' ? ' Hindi' : '';
    const levelHint = level && /beginner/i.test(level) ? ' basics' : '';
    const ctxHint = chapterContext && !cleanQ.toLowerCase().includes(chapterContext.toLowerCase()) ? ` ${chapterContext}` : '';
    const primaryQuery = `${cleanQ}${ctxHint}${langHint}${levelHint}`.trim();

    let items = [];
    try {
      const searchJson = await fetchWithCompliantFailover((key) => {
        const sp = new URLSearchParams({
          part: 'snippet',
          type: 'video',
          q: primaryQuery,
          maxResults: String(Math.min(20, Math.max(8, limit * 2))),
          safeSearch: 'strict',
          videoEmbeddable: 'true',
          relevanceLanguage: langKey.startsWith('hi') ? 'hi' : 'en',
          key,
        });
        if (['short', 'medium', 'long'].includes(durationFilter)) sp.set('videoDuration', durationFilter);
        return `https://www.googleapis.com/youtube/v3/search?${sp.toString()}`;
      }, SEARCH_QUOTA_COST, fetchImpl);

      items = Array.isArray(searchJson.items) ? searchJson.items : [];
      const ids = [...new Set(items.map((it) => it?.id?.videoId).filter(Boolean))];
      if (ids.length === 0) return [];

      const detailsJson = await fetchWithCompliantFailover((key) => {
        const dp = new URLSearchParams({ part: 'contentDetails,snippet,status', id: ids.join(','), key });
        return `https://www.googleapis.com/youtube/v3/videos?${dp.toString()}`;
      }, VIDEOS_QUOTA_COST, fetchImpl);

      const byId = new Map((detailsJson.items || []).map((v) => [v.id, v]));
      const topicLower = cleanTopic.toLowerCase();
      const stopWords = new Set(['and', 'the', 'for', 'with', 'into', 'from', 'using', 'part', 'unit', 'chapter', 'lesson']);
      const topicWords = [...new Set(`${cleanTopic} ${kwList.join(' ')}`.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !stopWords.has(w)))];
      const eduSignals = ['tutorial', 'lecture', 'explained', 'explanation', 'course', 'algorithm', 'example', 'gate', 'neso', 'abdul bari', 'freecodecamp', 'mit'];

      const scored = ids.map((vid) => {
        const det = byId.get(vid);
        const sn = det?.snippet || items.find((i) => i?.id?.videoId === vid)?.snippet || {};
        const durationSeconds = parseIsoDurationSeconds(det?.contentDetails?.duration || '');
        const title = sn.title || 'YouTube Video';
        const desc = String(sn.description || '');
        const titleLower = title.toLowerCase();
        const descLower = desc.toLowerCase();
        const combined = `${titleLower} ${descLower}`;

        let relevanceScore = 0;
        if (topicLower.length > 3 && titleLower.includes(topicLower)) relevanceScore += 8;
        else if (topicLower.length > 3 && descLower.includes(topicLower)) relevanceScore += 4;
        let topicHits = 0;
        for (const w of topicWords) {
          if (titleLower.includes(w)) { relevanceScore += 3; topicHits += 1; }
          else if (descLower.includes(w)) { relevanceScore += 1; topicHits += 1; }
        }
        if (eduSignals.some((sig) => combined.includes(sig) || String(sn.channelTitle || '').toLowerCase().includes(sig))) relevanceScore += 2;
        if (durationSeconds > 0 && durationSeconds < 60) relevanceScore -= 4;

        return {
          videoId: vid,
          title,
          description: desc.slice(0, 400),
          channelTitle: sn.channelTitle || 'YouTube',
          publishedAt: sn.publishedAt || '',
          thumbnail: sn.thumbnails?.medium?.url || sn.thumbnails?.default?.url || '',
          durationSeconds,
          durationFormatted: durationSeconds > 0 ? formatDurationClock(durationSeconds) : 'Unknown',
          embeddable: det?.status?.embeddable !== false,
          watchUrl: `https://www.youtube.com/watch?v=${vid}`,
          relevanceScore,
          topicMatched: topicWords.length === 0 || topicHits > 0,
        };
      })
        .filter((v) => {
          if (durationFilter === 'short' && v.durationSeconds > 0 && v.durationSeconds >= 300) return false;
          if (durationFilter === 'medium' && v.durationSeconds > 0 && (v.durationSeconds < 300 || v.durationSeconds > 1200)) return false;
          if (durationFilter === 'long' && v.durationSeconds > 0 && v.durationSeconds <= 1200) return false;
          return true;
        })
        .sort((a, b) => b.relevanceScore - a.relevanceScore);

      const matchedOnly = scored.filter((v) => v.embeddable !== false && v.topicMatched && v.relevanceScore >= 2);
      const embeddableOnly = scored.filter((v) => v.embeddable !== false);
      const finalResults = (matchedOnly.length >= 4 ? matchedOnly : embeddableOnly).slice(0, 15);

      if (finalResults.length > 0) {
        const entry = { items: finalResults, updatedAt: Date.now(), cacheKey };
        l1SearchCache.set(cacheKey, entry);
        diskCache[cacheKey] = entry;
        safeWriteJson(YT_CACHE_PATH, diskCache);
        await firestoreSet('youtubeSearchCache', safeDocKey(cacheKey), entry);
        await upsertCatalogVideos(finalResults, { subject, topic: cleanQ, language, difficulty: level || 'Intermediate' });
      }
      return finalResults;
    } catch (err) {
      // Graceful fallback to stale L2 cache or shared catalog when quota exhausted
      if (l2Entry && Array.isArray(l2Entry.items) && l2Entry.items.length > 0) {
        analytics.staleFallbackHits += 1;
        return l2Entry.items;
      }
      if (cat.items.length > 0) {
        analytics.staleFallbackHits += 1;
        return cat.items;
      }
      // Keyword-fuzzy fallback across shared catalog & disk cache when quota is exhausted
      const qWords = cleanQ.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
      if (qWords.length > 0) {
        const allCatalog = Object.values(getDiskCatalog().byVideoId || {});
        const fuzzy = allCatalog
          .filter((v) => {
            const hay = `${v.title || ''} ${v.topic || ''} ${v.description || ''}`.toLowerCase();
            return qWords.some((w) => hay.includes(w));
          })
          .slice(0, limit);
        if (fuzzy.length > 0) {
          analytics.staleFallbackHits += 1;
          return fuzzy;
        }
      }
      throw err;
    }
  })();

  inFlightSearches.set(cacheKey, workPromise);
  try {
    const result = await workPromise;
    return result.slice(0, limit);
  } finally {
    inFlightSearches.delete(cacheKey);
  }
}

// ─── PHASE 5: DAILY VIDEO UNLOCKS PER STUDENT (IST MIDNIGHT RESET) ────────────
const unlockLocks = new Map();

export function setDailyUnlockLimit(limit) {
  const n = Number(limit);
  if (!Number.isFinite(n) || n < 1 || n > 50) {
    throw Object.assign(new Error('dailyUnlockLimit must be between 1 and 50'), { statusCode: 400 });
  }
  dailyUnlockLimit = Math.floor(n);
  return dailyUnlockLimit;
}

export async function getStudentUnlockStatus(uid, opts = {}) {
  rotateAnalyticsDatesIfNeeded();
  if (opts.isAdmin) {
    return {
      dateKey: getIstDateKey(),
      isAdmin: true,
      unlimited: true,
      limit: null,
      used: 0,
      remaining: null,
      unlockedVideoIds: [],
      resetAt: getNextIstMidnightIso(),
    };
  }
  const dateKey = getIstDateKey();
  const docId = `${uid}_${dateKey}`;
  let record = canUseFirestore() ? await firestoreGet('studyYoutubeUnlocks', docId) : null;
  if (!record) {
    const disk = getDiskUnlocks();
    record = disk[docId] || { userId: uid, dateKey, unlockedVideoIds: [], count: 0 };
  }
  const unlockedVideoIds = Array.isArray(record.unlockedVideoIds) ? record.unlockedVideoIds : [];
  return {
    dateKey,
    limit: dailyUnlockLimit,
    used: unlockedVideoIds.length,
    remaining: Math.max(0, dailyUnlockLimit - unlockedVideoIds.length),
    unlockedVideoIds,
    resetAt: getNextIstMidnightIso(),
  };
}

export async function unlockVideoForStudent(uid, videoId, topic = '', opts = {}) {
  rotateAnalyticsDatesIfNeeded();
  const vid = String(videoId || '').trim();
  if (!uid) throw Object.assign(new Error('Authenticated UID required'), { statusCode: 401 });
  if (!vid) throw Object.assign(new Error('videoId is required'), { statusCode: 400 });

  if (opts.isAdmin) {
    analytics.activeStudentsToday.add(uid);
    analytics.totalUnlocksToday += 1;
    return {
      allowed: true,
      replay: false,
      isAdmin: true,
      unlimited: true,
      dateKey: getIstDateKey(),
      limit: null,
      used: 0,
      remaining: null,
      resetAt: getNextIstMidnightIso(),
    };
  }

  const dateKey = getIstDateKey();
  const docId = `${uid}_${dateKey}`;
  analytics.activeStudentsToday.add(uid);

  // Serialize per-user concurrent unlock requests in-process
  const prevLock = unlockLocks.get(docId) || Promise.resolve();
  const run = prevLock.then(async () => {
    if (canUseFirestore()) {
      try {
        analytics.firestoreReads += 1;
        const result = await Promise.race([
          adminDb.runTransaction(async (tx) => {
            const ref = adminDb.collection('studyYoutubeUnlocks').doc(docId);
            const snap = await tx.get(ref);
            const data = snap.exists ? snap.data() : { userId: uid, dateKey, unlockedVideoIds: [], count: 0 };
            const ids = Array.isArray(data.unlockedVideoIds) ? [...data.unlockedVideoIds] : [];

            if (ids.includes(vid)) {
              return { allowed: true, replay: true, unlockedVideoIds: ids };
            }
            if (ids.length >= dailyUnlockLimit) {
              return { allowed: false, replay: false, unlockedVideoIds: ids };
            }
            ids.push(vid);
            analytics.firestoreWrites += 1;
            tx.set(ref, {
              userId: uid,
              dateKey,
              unlockedVideoIds: ids,
              count: ids.length,
              lastTopic: topic,
              updatedAt: new Date().toISOString(),
            }, { merge: true });
            return { allowed: true, replay: false, unlockedVideoIds: ids };
          }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('Firestore timeout')), 2500)),
        ]);

        // Mirror to disk cache
        const disk = getDiskUnlocks();
        disk[docId] = { userId: uid, dateKey, unlockedVideoIds: result.unlockedVideoIds, count: result.unlockedVideoIds.length };
        safeWriteJson(YT_UNLOCKS_PATH, disk);

        if (result.replay) analytics.replayHitsToday += 1;
        else if (result.allowed) analytics.totalUnlocksToday += 1;
        else analytics.unlockLimitBlocksToday += 1;

        return {
          allowed: result.allowed,
          replay: result.replay,
          dateKey,
          limit: dailyUnlockLimit,
          used: result.unlockedVideoIds.length,
          remaining: Math.max(0, dailyUnlockLimit - result.unlockedVideoIds.length),
          resetAt: getNextIstMidnightIso(),
        };
      } catch (err) {
        if (/timeout|unavailable/i.test(String(err?.message || ''))) {
          firestoreCooldownUntil = Date.now() + 30_000;
        }
      }
    }

    // Atomic in-memory + disk fallback
    const disk = getDiskUnlocks();
    const rec = disk[docId] || { userId: uid, dateKey, unlockedVideoIds: [], count: 0 };
    const ids = Array.isArray(rec.unlockedVideoIds) ? [...rec.unlockedVideoIds] : [];
    if (ids.includes(vid)) {
      analytics.replayHitsToday += 1;
      return {
        allowed: true,
        replay: true,
        dateKey,
        limit: dailyUnlockLimit,
        used: ids.length,
        remaining: Math.max(0, dailyUnlockLimit - ids.length),
        resetAt: getNextIstMidnightIso(),
      };
    }
    if (ids.length >= dailyUnlockLimit) {
      analytics.unlockLimitBlocksToday += 1;
      return {
        allowed: false,
        replay: false,
        dateKey,
        limit: dailyUnlockLimit,
        used: ids.length,
        remaining: 0,
        resetAt: getNextIstMidnightIso(),
      };
    }
    ids.push(vid);
    disk[docId] = { userId: uid, dateKey, unlockedVideoIds: ids, count: ids.length, updatedAt: new Date().toISOString() };
    safeWriteJson(YT_UNLOCKS_PATH, disk);
    analytics.totalUnlocksToday += 1;
    return {
      allowed: true,
      replay: false,
      dateKey,
      limit: dailyUnlockLimit,
      used: ids.length,
      remaining: Math.max(0, dailyUnlockLimit - ids.length),
      resetAt: getNextIstMidnightIso(),
    };
  });

  unlockLocks.set(docId, run.catch(() => {}));
  return run;
}

// ─── PHASE 7: ADMIN ANALYTICS & TEST HELPERS ─────────────────────────────────
export function getYouTubeAnalytics() {
  rotateAnalyticsDatesIfNeeded();
  const totalHits = analytics.l1CacheHits + analytics.l2CacheHits + analytics.coalescedHits + analytics.catalogHits;
  const totalLookups = totalHits + analytics.cacheMisses;
  const cacheHitRate = totalLookups > 0 ? Number(((totalHits / totalLookups) * 100).toFixed(2)) : 0;
  const quotaRemaining = Math.max(0, dailyQuotaBudget - analytics.quotaUnitsUsed);
  return {
    quotaDateKey: analytics.quotaDateKey,
    unlockDateKey: analytics.unlockDateKey,
    cache: {
      l1Entries: l1SearchCache.size(),
      l1Hits: analytics.l1CacheHits,
      l2Hits: analytics.l2CacheHits,
      coalescedHits: analytics.coalescedHits,
      catalogHits: analytics.catalogHits,
      staleFallbackHits: analytics.staleFallbackHits,
      misses: analytics.cacheMisses,
      hitRatePercent: cacheHitRate,
    },
    api: {
      searchListCalls: analytics.searchListCalls,
      videosListCalls: analytics.videosListCalls,
      apiCallsSaved: analytics.apiCallsSaved,
      quotaUnitsUsed: analytics.quotaUnitsUsed,
      quotaBudget: dailyQuotaBudget,
      quotaRemaining,
      estimatedRemainingSearches: Math.floor(quotaRemaining / SEARCH_QUOTA_COST),
      errors: { ...analytics.apiErrors },
    },
    students: {
      activeStudentsToday: analytics.activeStudentsToday.size,
      totalUnlocksToday: analytics.totalUnlocksToday,
      replayHitsToday: analytics.replayHitsToday,
      unlockLimitBlocksToday: analytics.unlockLimitBlocksToday,
      dailyUnlockLimit,
    },
    firestore: {
      reads: analytics.firestoreReads,
      writes: analytics.firestoreWrites,
    },
    circuitBreaker: { ...analytics.circuitBreaker },
    keys: getMaskedKeyHealth(),
  };
}

export function __resetGatewayForTests() {
  l1SearchCache.clear();
  diskCacheMem = {};
  diskCatalogMem = { byVideoId: {}, byTopicKey: {} };
  diskUnlocksMem = {};
  inFlightSearches.clear();
  keyRegistry = loadConfiguredKeys();
  analytics.quotaUnitsUsed = 0;
  analytics.searchListCalls = 0;
  analytics.videosListCalls = 0;
  analytics.l1CacheHits = 0;
  analytics.l2CacheHits = 0;
  analytics.coalescedHits = 0;
  analytics.catalogHits = 0;
  analytics.staleFallbackHits = 0;
  analytics.cacheMisses = 0;
  analytics.apiCallsSaved = 0;
  analytics.activeStudentsToday = new Set();
  analytics.totalUnlocksToday = 0;
  analytics.replayHitsToday = 0;
  analytics.unlockLimitBlocksToday = 0;
  analytics.firestoreReads = 0;
  analytics.firestoreWrites = 0;
  analytics.apiErrors = { QUOTA_EXCEEDED: 0, INVALID_KEY: 0, PERMISSION_DENIED: 0, TRANSIENT_UPSTREAM: 0, NETWORK: 0 };
  analytics.circuitBreaker = { state: 'closed', reason: null, openUntil: 0, consecutiveFailures: 0 };
}
