import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from '../../../config/env.js';
import { logger } from '../../../config/logger.js';
import { buildVerifiedVacancyIndex } from '../directApply.service.js';
import { resolveDirectApplyUrl, resolveSafeRedirects } from '../directApplyResolver.service.js';
import { listAllJobsRaw, upsertJobsBatch } from '../recruitmentDb.service.js';
import { extractCanonicalLinkedInJobUrl } from './linkedin.service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PENDING_QUEUE_PATH = path.resolve(__dirname, '../../../data/pending_linkedin_jobs.json');
const QUARANTINE_QUEUE_PATH = path.resolve(__dirname, '../../../data/quarantined_linkedin_jobs.json');
const CHECKPOINT_PATH = path.resolve(__dirname, '../../../data/linkedin_discovery_checkpoint.json');
const MAX_PENDING_QUEUE = 1000;

export const DEFAULT_LINKEDIN_QUERY_MATRIX = [
  { keywords: 'Software Engineer Intern', location: 'India', experience: 'internship' },
  { keywords: 'Software Engineer Fresher', location: 'India', experience: 'fresher' },
  { keywords: 'Full Stack Developer', location: 'Bengaluru', experience: '' },
  { keywords: 'Backend Developer Python Node', location: 'India', experience: '' },
  { keywords: 'Frontend React Developer', location: 'India', experience: 'remote' },
  { keywords: 'AI ML Engineer', location: 'India', experience: '' },
  { keywords: 'Data Analyst Intern', location: 'India', experience: 'internship' },
  { keywords: 'DevOps Engineer', location: 'Hyderabad', experience: '' },
  { keywords: 'Java Spring Boot Developer', location: 'Pune', experience: '' },
  { keywords: 'QA Automation Engineer', location: 'Mumbai', experience: '' },
  { keywords: 'Mobile Developer Flutter React Native', location: 'India', experience: 'remote' },
  { keywords: 'Software Development Engineer', location: 'Delhi NCR', experience: '' },
  { keywords: 'Software Engineer Fresher', location: 'Chennai', experience: 'fresher' },
  { keywords: 'Web Developer Intern', location: 'Indore OR Jaipur OR Kochi', experience: 'internship' },
  { keywords: 'Python Developer Entry Level', location: 'Ahmedabad OR Chandigarh', experience: 'fresher' },
  { keywords: 'Cybersecurity Analyst', location: 'India', experience: '' },
  { keywords: 'Cloud Engineer AWS Azure', location: 'India', experience: '' },
  { keywords: 'UI UX Designer Intern', location: 'India', experience: 'internship' },
];

const DYNAMIC_ROLES = [
  'Software Engineer', 'Full Stack Developer', 'Frontend Developer', 'Backend Developer',
  'React Developer', 'Python Developer', 'Java Developer', 'AI ML Engineer',
  'Data Scientist', 'Data Analyst', 'DevOps Engineer', 'Cloud Engineer',
  'Flutter Developer', 'Android Developer', 'QA Automation Engineer', 'UI UX Designer',
];
const DYNAMIC_CITIES = [
  'Bengaluru', 'Hyderabad', 'Pune', 'Mumbai', 'Chennai', 'Delhi NCR', 'Noida', 'Gurugram',
  'Kolkata', 'Ahmedabad', 'Jaipur', 'Indore', 'Kochi', 'Chandigarh', 'Coimbatore', 'Nagpur',
  'Lucknow', 'Bhopal', 'Bhubaneswar', 'Surat', 'Visakhapatnam', 'Mysuru', 'India Remote',
];
const DYNAMIC_EXPERIENCES = ['internship', 'fresher', '0-2 years', ''];

/**
 * Dynamically generates 100+ unique India-first LinkedIn queries rotating across
 * roles × cities × experience levels (prioritizing internships & freshers).
 */
export const generateDynamicLinkedInQueries = (count = 120) => {
  const out = [...DEFAULT_LINKEDIN_QUERY_MATRIX];
  const seen = new Set(out.map((q) => `${q.keywords}|${q.location}|${q.experience}`.toLowerCase()));
  for (const experience of DYNAMIC_EXPERIENCES) {
    for (let i = 0; i < DYNAMIC_ROLES.length; i += 1) {
      const role = DYNAMIC_ROLES[i];
      const city = DYNAMIC_CITIES[(i + out.length) % DYNAMIC_CITIES.length];
      const keywords = experience === 'internship' ? `${role} Intern` : experience === 'fresher' ? `${role} Fresher` : role;
      const key = `${keywords}|${city}|${experience}`.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ keywords, location: city, experience });
      if (out.length >= count) return out;
    }
  }
  return out;
};

const readCheckpoint = () => {
  try {
    if (!fs.existsSync(CHECKPOINT_PATH)) return { nextQueryIndex: 0, totalDiscovered: 0, totalUnique: 0, lastRunAt: '', stopReason: '' };
    return JSON.parse(fs.readFileSync(CHECKPOINT_PATH, 'utf8'));
  } catch {
    return { nextQueryIndex: 0, totalDiscovered: 0, totalUnique: 0, lastRunAt: '', stopReason: '' };
  }
};

const writeCheckpoint = (cp) => {
  fs.mkdirSync(path.dirname(CHECKPOINT_PATH), { recursive: true });
  fs.writeFileSync(CHECKPOINT_PATH, JSON.stringify({ ...cp, lastRunAt: new Date().toISOString() }, null, 2), 'utf8');
};

const CACHE_TTL_MS = 30 * 60 * 1000;
const JOBS_INDEX_CACHE_TTL_MS = 10 * 60 * 1000;
const COOLDOWN_429_MS = 10 * 60 * 1000;
const COOLDOWN_AUTH_MS = 30 * 60 * 1000;
const COOLDOWN_ERR_MS = 2 * 60 * 1000;

const OPENROUTER_FREE_MODEL = process.env.OPENROUTER_FREE_MODEL || 'google/gemma-4-26b-a4b-it:free';

const queryCache = new Map();
let cachedExistingJobs = { at: 0, jobs: [], index: new Map() };
let inFlightDiscovery = false;
let inFlightFlush = false;
let lastSuccessfulSyncAt = '';
let lastFlushResult = null;

const providerStats = {
  jina: { calls: 0, successes: 0, errors: 0, rateLimits: 0, discovered: 0, cooldownUntil: 0, lastError: '' },
  firecrawl: { calls: 0, successes: 0, errors: 0, rateLimits: 0, discovered: 0, cooldownUntil: 0, lastError: '' },
  exa: { calls: 0, successes: 0, errors: 0, rateLimits: 0, discovered: 0, cooldownUntil: 0, lastError: '' },
  tavily: { calls: 0, successes: 0, errors: 0, rateLimits: 0, discovered: 0, cooldownUntil: 0, lastError: '' },
  gemini_grounding: { calls: 0, successes: 0, errors: 0, rateLimits: 0, discovered: 0, cooldownUntil: 0, lastError: '' },
  serpapi: { calls: 0, successes: 0, errors: 0, rateLimits: 0, discovered: 0, cooldownUntil: 0, lastError: '' },
  searchapi: { calls: 0, successes: 0, errors: 0, rateLimits: 0, discovered: 0, cooldownUntil: 0, lastError: '' },
  groq_validator: { calls: 0, successes: 0, errors: 0, rateLimits: 0, validated: 0, cooldownUntil: 0, lastError: '' },
  openrouter_validator: { calls: 0, successes: 0, errors: 0, rateLimits: 0, validated: 0, cooldownUntil: 0, lastError: '' },
};

const isCoolingDown = (id) => (providerStats[id]?.cooldownUntil || 0) > Date.now();

const markOutcome = (id, ok, status = 0, errMsg = '') => {
  const s = providerStats[id];
  if (!s) return;
  if (ok) {
    s.successes += 1;
    s.lastError = '';
    return;
  }
  s.errors += 1;
  s.lastError = errMsg || `HTTP ${status || 'error'}`;
  if (status === 429) {
    s.rateLimits += 1;
    s.cooldownUntil = Date.now() + COOLDOWN_429_MS;
  } else if (status === 401 || status === 402 || status === 403 || status === 432) {
    s.cooldownUntil = Date.now() + COOLDOWN_AUTH_MS;
  } else {
    s.cooldownUntil = Date.now() + COOLDOWN_ERR_MS;
  }
};

// ── Bounded Durable Pending Queue (survives Firestore RESOURCE_EXHAUSTED) ────
export const readPendingLinkedInJobs = () => {
  try {
    if (!fs.existsSync(PENDING_QUEUE_PATH)) return [];
    const data = JSON.parse(fs.readFileSync(PENDING_QUEUE_PATH, 'utf8'));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

export const enqueuePendingLinkedInJobs = (jobs = []) => {
  if (!Array.isArray(jobs) || jobs.length === 0) return { queued: 0, overflow: 0, total: readPendingLinkedInJobs().length };
  const current = readPendingLinkedInJobs();
  const seen = new Set(current.map((j) => j.canonicalLinkedInUrl || j.originalSourceUrl));
  let added = 0;
  let overflow = 0;
  for (const job of jobs) {
    const key = job.canonicalLinkedInUrl || job.originalSourceUrl;
    if (!key || seen.has(key)) continue;
    if (current.length >= MAX_PENDING_QUEUE) {
      // Never silently evict older unpersisted jobs on queue overflow
      overflow += 1;
      continue;
    }
    seen.add(key);
    current.push({ ...job, queuedAt: new Date().toISOString() });
    added += 1;
  }
  if (added > 0) {
    fs.mkdirSync(path.dirname(PENDING_QUEUE_PATH), { recursive: true });
    fs.writeFileSync(PENDING_QUEUE_PATH, JSON.stringify(current, null, 2), 'utf8');
  }
  return { queued: added, overflow, total: current.length };
};

const appendQuarantinedJobs = (items = []) => {
  if (!items.length) return;
  let existing = [];
  try {
    if (fs.existsSync(QUARANTINE_QUEUE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(QUARANTINE_QUEUE_PATH, 'utf8'));
      if (Array.isArray(parsed)) existing = parsed;
    }
  } catch {
    existing = [];
  }
  const next = [...existing, ...items].slice(-MAX_PENDING_QUEUE);
  fs.mkdirSync(path.dirname(QUARANTINE_QUEUE_PATH), { recursive: true });
  fs.writeFileSync(QUARANTINE_QUEUE_PATH, JSON.stringify(next, null, 2), 'utf8');
};

export const flushPendingLinkedInJobs = async () => {
  if (inFlightFlush) {
    return { skipped: true, reason: 'flush_in_progress', pending: readPendingLinkedInJobs().length };
  }
  const queued = readPendingLinkedInJobs();
  if (!queued.length) {
    return { flushed: 0, quarantined: 0, remaining: 0, inserted: 0, updated: 0, duplicates: 0, rejectedInvalid: 0 };
  }
  inFlightFlush = true;
  const remaining = [];
  const quarantined = [];
  let inserted = 0;
  let updated = 0;
  let duplicates = 0;
  let flushed = 0;
  try {
    // Confirm persistence per job so partial failures never drop unpersisted records.
    for (const job of queued) {
      try {
        const res = await upsertJobsBatch([job]);
        if ((res?.rejectedInvalid || 0) > 0) {
          quarantined.push({ ...job, quarantinedAt: new Date().toISOString(), reasons: res?.rejectedReasons?.[0]?.reasons || ['validation_failed'] });
        } else if ((res?.inserted || 0) + (res?.updated || 0) + (res?.duplicates || 0) >= 1) {
          inserted += res.inserted || 0;
          updated += res.updated || 0;
          duplicates += res.duplicates || 0;
          flushed += 1;
        } else {
          remaining.push(job);
        }
      } catch (err) {
        remaining.push(job);
        if (/RESOURCE_EXHAUSTED|Quota exceeded/i.test(err?.message || '')) {
          // Stop hammering Firestore on quota exhaustion; preserve rest of queue
          const idx = queued.indexOf(job);
          for (let k = idx + 1; k < queued.length; k += 1) remaining.push(queued[k]);
          lastFlushResult = { flushed, quarantined: quarantined.length, remaining: remaining.length, inserted, updated, duplicates, error: err.message, at: new Date().toISOString() };
          break;
        }
      }
    }

    if (quarantined.length) appendQuarantinedJobs(quarantined);
    fs.mkdirSync(path.dirname(PENDING_QUEUE_PATH), { recursive: true });
    fs.writeFileSync(PENDING_QUEUE_PATH, JSON.stringify(remaining, null, 2), 'utf8');

    if (flushed > 0) lastSuccessfulSyncAt = new Date().toISOString();
    lastFlushResult = { flushed, quarantined: quarantined.length, remaining: remaining.length, inserted, updated, duplicates, at: new Date().toISOString() };
    return lastFlushResult;
  } finally {
    inFlightFlush = false;
  }
};

export const getLinkedInProviderStats = () => ({
  providers: Object.fromEntries(
    Object.entries(providerStats).map(([id, s]) => [
      id,
      {
        ...s,
        configured:
          id === 'jina'
            ? Boolean(env.JINA_API_KEY || process.env.JINA_API_KEY)
            : id === 'firecrawl'
              ? Boolean(env.FIRECRAWL_API_KEY || process.env.FIRECRAWL_API_KEY)
              : id === 'exa'
                ? Boolean(env.EXA_API_KEY)
                : id === 'tavily'
                  ? Boolean(env.TAVILY_API_KEY)
                  : id === 'gemini_grounding'
                    ? Boolean(env.GEMINI_API_KEY)
                    : id === 'serpapi'
                      ? Boolean(process.env.SERPAPI_API_KEY)
                      : id === 'searchapi'
                        ? Boolean(process.env.SEARCHAPI_API_KEY)
                        : id === 'groq_validator'
                          ? Boolean(env.GROQ_API_KEY)
                          : Boolean(env.OPENROUTER_API_KEY || process.env.OPENROUTER_API_KEY),
        coolingDown: isCoolingDown(id),
      },
    ])
  ),
  cacheEntries: queryCache.size,
  pendingQueueCount: readPendingLinkedInJobs().length,
  inFlight: inFlightDiscovery,
  inFlightFlush,
  lastSuccessfulSyncAt,
  lastFlushResult,
});

// Cached read of existing jobs to prevent repeated full Firestore collection scans
async function getCachedJobsAndIndex() {
  if (Date.now() - cachedExistingJobs.at < JOBS_INDEX_CACHE_TTL_MS && cachedExistingJobs.index.size > 0) {
    return cachedExistingJobs;
  }
  const jobs = await listAllJobsRaw().catch(() => []);
  const index = buildVerifiedVacancyIndex(jobs);
  cachedExistingJobs = { at: Date.now(), jobs, index };
  return cachedExistingJobs;
}

const buildSearchQuery = ({ companyName = '', keywords = 'Software Engineer', location = 'India', experience = '' }) => {
  const parts = [];
  if (companyName) parts.push(companyName.trim());
  if (keywords) parts.push(keywords.trim());
  if (location && !/^(?:global|worldwide|any)$/i.test(location)) parts.push(location.trim());
  if (experience) parts.push(experience.trim());
  return parts.join(' ').trim() || 'Software Engineer India';
};

function parseLinkedInSearchTitle(rawTitle = '') {
  const cleaned = String(rawTitle || '')
    .replace(/\s*\|\s*LinkedIn(?:\s+Jobs)?\s*$/i, '')
    .trim();
  const m = cleaned.match(/^(.+?)\s+at\s+(.+?)(?:\s+[—–-]\s+(.+))?$/i);
  if (m) {
    return { title: m[1].trim(), companyName: m[2].trim(), location: (m[3] || '').trim() };
  }
  return { title: cleaned, companyName: '', location: '' };
}

function classifySeniority(title = '', requestedExp = '') {
  const t = `${title} ${requestedExp}`.toLowerCase();
  if (/\b(intern|internship|trainee|apprentice)\b/.test(t)) return 'internship';
  if (/\b(fresher|entry[- ]level|new grad|graduate|junior|associate|0[- ]1)\b/.test(t)) return 'fresher';
  if (/\b(staff|principal|lead|manager|director|architect|senior|sr\.?|ii|iii)\b/.test(t)) return 'experienced';
  return requestedExp ? requestedExp.toLowerCase() : 'mid-level';
}

// ── 1. Jina Search (verified live HTTP 200) ──────────────────────────────────
async function discoverViaJina(query, limit = 10) {
  const apiKey = env.JINA_API_KEY || process.env.JINA_API_KEY || '';
  if (!apiKey || isCoolingDown('jina')) return [];
  providerStats.jina.calls += 1;
  try {
    const searchUrl = `https://s.jina.ai/${encodeURIComponent(`site:linkedin.com/jobs/view ${query}`)}`;
    const res = await fetch(searchUrl, {
      headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      markOutcome('jina', false, res.status, `Jina HTTP ${res.status}`);
      return [];
    }
    const data = await res.json();
    const out = [];
    for (const item of data?.data || []) {
      const canonical = extractCanonicalLinkedInJobUrl(item?.url || '');
      const title = String(item?.title || '').trim();
      if (!canonical || /^(?:sign up|log in|join linkedin)\b/i.test(title)) continue;
      out.push({
        canonicalLinkedInUrl: canonical,
        rawTitle: title,
        snippet: String(item?.description || item?.content || '').slice(0, 400),
        provider: 'jina',
      });
      if (out.length >= limit) break;
    }
    providerStats.jina.discovered += out.length;
    markOutcome('jina', true);
    return out;
  } catch (err) {
    markOutcome('jina', false, 0, err.message);
    return [];
  }
}

// ── 2. Firecrawl v2 Search (verified live HTTP 200) ──────────────────────────
async function discoverViaFirecrawl(query, limit = 10) {
  const apiKey = env.FIRECRAWL_API_KEY || process.env.FIRECRAWL_API_KEY || '';
  if (!apiKey || isCoolingDown('firecrawl')) return [];
  providerStats.firecrawl.calls += 1;
  try {
    const res = await fetch('https://api.firecrawl.dev/v2/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey.trim()}` },
      signal: AbortSignal.timeout(14000),
      body: JSON.stringify({ query: `site:linkedin.com/jobs/view ${query}`, limit: Math.min(20, limit * 2) }),
    });
    if (!res.ok) {
      markOutcome('firecrawl', false, res.status, `Firecrawl HTTP ${res.status}`);
      return [];
    }
    const data = await res.json();
    const rows = data?.data?.web || (Array.isArray(data?.data) ? data.data : []);
    const out = [];
    for (const item of rows) {
      const canonical = extractCanonicalLinkedInJobUrl(item?.url || '');
      const title = String(item?.title || '').trim();
      if (!canonical || /^(?:sign up|log in|join linkedin)\b/i.test(title)) continue;
      out.push({
        canonicalLinkedInUrl: canonical,
        rawTitle: title,
        snippet: String(item?.description || '').slice(0, 400),
        provider: 'firecrawl',
      });
      if (out.length >= limit) break;
    }
    providerStats.firecrawl.discovered += out.length;
    markOutcome('firecrawl', true);
    return out;
  } catch (err) {
    markOutcome('firecrawl', false, 0, err.message);
    return [];
  }
}

// ── 3. Exa / Tavily / Gemini / Optional SerpAPI & SearchAPI ──────────────────
async function discoverViaExa(query, limit = 10) {
  if (!env.EXA_API_KEY || isCoolingDown('exa')) return [];
  providerStats.exa.calls += 1;
  try {
    const res = await fetch('https://api.exa.ai/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': env.EXA_API_KEY },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        query: `${query} linkedin jobs view`,
        numResults: Math.min(20, limit * 2),
        includeDomains: ['linkedin.com'],
        contents: { text: { maxCharacters: 400 } },
      }),
    });
    if (!res.ok) {
      markOutcome('exa', false, res.status, `Exa HTTP ${res.status}`);
      return [];
    }
    const data = await res.json();
    const out = [];
    for (const item of data?.results || []) {
      const canonical = extractCanonicalLinkedInJobUrl(item?.url || '');
      if (!canonical) continue;
      out.push({ canonicalLinkedInUrl: canonical, rawTitle: item?.title || '', snippet: String(item?.text || '').slice(0, 400), provider: 'exa' });
      if (out.length >= limit) break;
    }
    providerStats.exa.discovered += out.length;
    markOutcome('exa', true);
    return out;
  } catch (err) {
    markOutcome('exa', false, 0, err.message);
    return [];
  }
}

async function discoverViaTavily(query, limit = 10) {
  if (!env.TAVILY_API_KEY || isCoolingDown('tavily')) return [];
  providerStats.tavily.calls += 1;
  try {
    const res = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        api_key: env.TAVILY_API_KEY,
        query: `site:linkedin.com/jobs/view ${query}`,
        search_depth: 'basic',
        max_results: Math.min(20, limit * 2),
        include_domains: ['linkedin.com'],
      }),
    });
    if (!res.ok) {
      markOutcome('tavily', false, res.status, `Tavily HTTP ${res.status}`);
      return [];
    }
    const data = await res.json();
    const out = [];
    for (const item of data?.results || []) {
      const canonical = extractCanonicalLinkedInJobUrl(item?.url || '');
      if (!canonical) continue;
      out.push({ canonicalLinkedInUrl: canonical, rawTitle: item?.title || '', snippet: String(item?.content || '').slice(0, 400), provider: 'tavily' });
      if (out.length >= limit) break;
    }
    providerStats.tavily.discovered += out.length;
    markOutcome('tavily', true);
    return out;
  } catch (err) {
    markOutcome('tavily', false, 0, err.message);
    return [];
  }
}

async function discoverViaGeminiGrounding(query, limit = 10) {
  if (!env.GEMINI_API_KEY || isCoolingDown('gemini_grounding')) return [];
  providerStats.gemini_grounding.calls += 1;
  const model = env.GEMINI_GROUNDING_MODEL || 'gemini-3.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(16000),
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: `Find active public LinkedIn job postings matching: site:linkedin.com/jobs/view ${query}.` }] }],
        tools: [{ google_search: {} }],
        generationConfig: { maxOutputTokens: 600, temperature: 0.1 },
      }),
    });
    if (!res.ok) {
      markOutcome('gemini_grounding', false, res.status, `Gemini HTTP ${res.status}`);
      return [];
    }
    const data = await res.json();
    const chunks = data?.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const results = [];
    for (const ch of chunks) {
      let candidateUrl = ch?.web?.uri || '';
      if (!candidateUrl) continue;
      if (/vertexaisearch\.cloud\.google\.com/i.test(candidateUrl)) {
        const redir = await resolveSafeRedirects(candidateUrl, 5000);
        if (redir.finalUrl) candidateUrl = redir.finalUrl;
      }
      const canonical = extractCanonicalLinkedInJobUrl(candidateUrl);
      if (!canonical) continue;
      results.push({ canonicalLinkedInUrl: canonical, rawTitle: ch?.web?.title || '', snippet: '', provider: 'gemini_grounding' });
      if (results.length >= limit) break;
    }
    providerStats.gemini_grounding.discovered += results.length;
    markOutcome('gemini_grounding', true);
    return results;
  } catch (err) {
    markOutcome('gemini_grounding', false, 0, err.message);
    return [];
  }
}

async function discoverViaSerpApi(query, limit = 10) {
  const apiKey = process.env.SERPAPI_API_KEY || '';
  if (!apiKey || isCoolingDown('serpapi')) return [];
  providerStats.serpapi.calls += 1;
  try {
    const params = new URLSearchParams({ engine: 'google', q: `site:linkedin.com/jobs/view ${query}`, num: String(Math.min(20, limit)), api_key: apiKey });
    const res = await fetch(`https://serpapi.com/search.json?${params.toString()}`, { signal: AbortSignal.timeout(12000) });
    if (!res.ok) {
      markOutcome('serpapi', false, res.status, `SerpAPI HTTP ${res.status}`);
      return [];
    }
    const data = await res.json();
    const out = (data?.organic_results || [])
      .map((item) => ({ canonicalLinkedInUrl: extractCanonicalLinkedInJobUrl(item?.link || ''), rawTitle: item?.title || '', snippet: item?.snippet || '', provider: 'serpapi' }))
      .filter((x) => x.canonicalLinkedInUrl)
      .slice(0, limit);
    providerStats.serpapi.discovered += out.length;
    markOutcome('serpapi', true);
    return out;
  } catch (err) {
    markOutcome('serpapi', false, 0, err.message);
    return [];
  }
}

async function discoverViaSearchApi(query, limit = 10) {
  const apiKey = process.env.SEARCHAPI_API_KEY || '';
  if (!apiKey || isCoolingDown('searchapi')) return [];
  providerStats.searchapi.calls += 1;
  try {
    const params = new URLSearchParams({ engine: 'google', q: `site:linkedin.com/jobs/view ${query}`, num: String(Math.min(20, limit)), api_key: apiKey });
    const res = await fetch(`https://www.searchapi.io/api/v1/search?${params.toString()}`, { signal: AbortSignal.timeout(12000) });
    if (!res.ok) {
      markOutcome('searchapi', false, res.status, `SearchAPI HTTP ${res.status}`);
      return [];
    }
    const data = await res.json();
    const out = (data?.organic_results || [])
      .map((item) => ({ canonicalLinkedInUrl: extractCanonicalLinkedInJobUrl(item?.link || ''), rawTitle: item?.title || '', snippet: item?.snippet || '', provider: 'searchapi' }))
      .filter((x) => x.canonicalLinkedInUrl)
      .slice(0, limit);
    providerStats.searchapi.discovered += out.length;
    markOutcome('searchapi', true);
    return out;
  } catch (err) {
    markOutcome('searchapi', false, 0, err.message);
    return [];
  }
}

const VALIDATOR_SYSTEM_PROMPT =
  'Extract LinkedIn job metadata strictly from the provided title and snippet. Never invent missing fields. Return JSON only: {"valid":boolean,"companyName":string,"title":string,"location":string,"seniority":string}.';

async function validateWithOpenAiCompatible({ id, url, apiKey, model, item }) {
  if (!apiKey || isCoolingDown(id)) return null;
  providerStats[id].calls += 1;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey.trim()}` },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        model,
        temperature: 0,
        messages: [
          { role: 'system', content: VALIDATOR_SYSTEM_PROMPT },
          { role: 'user', content: `Title: ${item.rawTitle}\nSnippet: ${item.snippet || '(none)'}\nURL: ${item.canonicalLinkedInUrl}` },
        ],
      }),
    });
    if (!res.ok) {
      markOutcome(id, false, res.status, `${id} HTTP ${res.status}`);
      return null;
    }
    const data = await res.json();
    const text = String(data?.choices?.[0]?.message?.content || '');
    const match = text.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match ? match[0] : '{}');
    providerStats[id].validated += 1;
    markOutcome(id, true);
    return parsed;
  } catch (err) {
    markOutcome(id, false, 0, err.message);
    return null;
  }
}

async function validateCandidate(item) {
  const groqBase = (process.env.GROQ_API_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/+$/, '');
  const groqRes = await validateWithOpenAiCompatible({
    id: 'groq_validator',
    url: `${groqBase}/chat/completions`,
    apiKey: env.GROQ_API_KEY,
    model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
    item,
  });
  if (groqRes && typeof groqRes.valid === 'boolean') return groqRes;

  const orKey = env.OPENROUTER_API_KEY || process.env.OPENROUTER_API_KEY || '';
  return validateWithOpenAiCompatible({
    id: 'openrouter_validator',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    apiKey: orKey,
    model: OPENROUTER_FREE_MODEL,
    item,
  });
}

/**
 * Permitted search-provider LinkedIn Job Discovery:
 *   Jina -> Firecrawl v2 -> Exa -> Tavily -> Gemini Grounding -> SerpAPI -> SearchAPI
 *   + Groq -> OpenRouter (free model) -> deterministic title parser
 *   + cached existing jobs index + direct employer/ATS resolution + durable pending queue.
 */
export const discoverLinkedInJobsViaSearchProviders = async ({
  companyName = '',
  keywords = 'Software Engineer',
  location = 'India',
  experience = '',
  limit = 10,
  persistToQueue = true,
} = {}) => {
  const query = buildSearchQuery({ companyName, keywords, location, experience });
  const cacheKey = `${query}|${limit}`;
  const cached = queryCache.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return { ...cached.payload, cached: true };
  }
  if (inFlightDiscovery) {
    return { query, jobs: [], stats: { discovered: 0, deduplicated: 0, verifiedDirect: 0, rejected: 0, unresolved: 0, skippedOverlap: true }, providerStats: getLinkedInProviderStats() };
  }

  inFlightDiscovery = true;
  try {
    let raw = await discoverViaJina(query, limit);
    if (!raw.length) raw = await discoverViaFirecrawl(query, limit);
    if (!raw.length) raw = await discoverViaExa(query, limit);
    if (!raw.length) raw = await discoverViaTavily(query, limit);
    if (!raw.length) raw = await discoverViaGeminiGrounding(query, limit);
    if (!raw.length) raw = await discoverViaSerpApi(query, limit);
    if (!raw.length) raw = await discoverViaSearchApi(query, limit);

    const seen = new Set();
    const deduped = raw.filter((item) => {
      if (seen.has(item.canonicalLinkedInUrl)) return false;
      seen.add(item.canonicalLinkedInUrl);
      return true;
    });

    const { jobs: existingJobs, index: vacancyIndex } = await getCachedJobsAndIndex();

    const jobs = [];
    let verifiedDirect = 0;
    let rejected = 0;

    for (const item of deduped) {
      const parsedFromTitle = parseLinkedInSearchTitle(item.rawTitle);
      const validated = await validateCandidate(item);
      if (validated && validated.valid === false) {
        rejected += 1;
        continue;
      }
      const finalTitle = validated?.title || parsedFromTitle.title || item.rawTitle || '';
      const finalCompany = validated?.companyName || parsedFromTitle.companyName || companyName || '';
      const finalLocation = validated?.location || parsedFromTitle.location || location || '';

      if (!finalTitle || !finalCompany) {
        rejected += 1;
        continue;
      }

      const resolved = await resolveDirectApplyUrl(
        {
          companyName: finalCompany,
          title: finalTitle,
          location: finalLocation,
          originalSourceUrl: item.canonicalLinkedInUrl,
          sourceUrl: item.canonicalLinkedInUrl,
          source: 'linkedin',
        },
        existingJobs,
        { vacancyIndex }
      );
      if (resolved.directApplyUrl) verifiedDirect += 1;
      jobs.push({
        ...resolved,
        title: finalTitle,
        companyName: finalCompany,
        location: finalLocation,
        canonicalLinkedInUrl: item.canonicalLinkedInUrl,
        seniority: validated?.seniority || classifySeniority(finalTitle, experience),
        discoveryProvider: item.provider,
        validationProvider: validated ? 'llm' : 'title_parser',
        source: 'linkedin',
      });
    }

    const queueInfo = persistToQueue && jobs.length > 0
      ? enqueuePendingLinkedInJobs(jobs)
      : { queued: 0, total: readPendingLinkedInJobs().length };

    const payload = {
      query,
      jobs,
      stats: {
        discovered: raw.length,
        deduplicated: deduped.length,
        verifiedDirect,
        rejected,
        unresolved: Math.max(0, jobs.length - verifiedDirect),
        queued: queueInfo.queued,
        pendingQueueTotal: queueInfo.total,
      },
      providerStats: getLinkedInProviderStats(),
    };

    queryCache.set(cacheKey, { at: Date.now(), payload });
    logger.info({ query, stats: payload.stats }, '[LinkedInSearchDiscovery] Completed');
    return payload;
  } finally {
    inFlightDiscovery = false;
  }
};

export const getLinkedInDiscoveryCheckpoint = () => readCheckpoint();

/**
 * Continuous multi-query LinkedIn Job Discovery with persistent checkpointing.
 * Walks DEFAULT_LINKEDIN_QUERY_MATRIX across permitted search providers:
 *   Jina -> Firecrawl v2 -> Exa -> Tavily -> Gemini Grounding -> SerpAPI -> SearchAPI
 * Stops only when maxJobs is reached, maxQueries completed, cancelled,
 * or all search providers are currently cooling down.
 */
export const discoverLinkedInJobsContinuous = async ({
  maxJobs = 150,
  maxQueries = 6,
  perQueryLimit = 25,
  queries = DEFAULT_LINKEDIN_QUERY_MATRIX,
  resumeFromCheckpoint = true,
  persistToQueue = true,
  shouldCancel = null,
  onLog = null,
} = {}) => {
  const log = (msg) => {
    if (typeof onLog === 'function') onLog(msg);
  };

  const matrix = Array.isArray(queries) && queries.length > 0 ? queries : DEFAULT_LINKEDIN_QUERY_MATRIX;
  const checkpoint = resumeFromCheckpoint ? readCheckpoint() : { nextQueryIndex: 0, totalDiscovered: 0, totalUnique: 0 };
  const startIdx = checkpoint.nextQueryIndex % matrix.length;
  const targets = Array.from({ length: Math.min(maxQueries, matrix.length) }, (_, i) => ({
    idx: (startIdx + i) % matrix.length,
    ...matrix[(startIdx + i) % matrix.length],
  }));

  const searchProviderIds = ['jina', 'firecrawl', 'exa', 'tavily', 'gemini_grounding', 'serpapi', 'searchapi'];
  const allCoolingDown = () => searchProviderIds.every((id) => isCoolingDown(id));

  const seenUrls = new Set();
  const collectedJobs = [];
  let totalRawDiscovered = 0;
  let totalVerifiedDirect = 0;
  let totalRejected = 0;
  let totalQueued = 0;
  let queriesScanned = 0;
  let lastCompletedIdx = startIdx;
  let stopReason = 'completed';

  for (const target of targets) {
    if (shouldCancel?.()) {
      stopReason = 'cancelled';
      log('LinkedIn continuous discovery cancelled by user.');
      break;
    }
    if (collectedJobs.length >= maxJobs) {
      stopReason = 'max_jobs_reached';
      log(`LinkedIn continuous discovery reached maxJobs (${maxJobs}).`);
      break;
    }
    if (allCoolingDown()) {
      stopReason = 'all_providers_cooling_down';
      log('All LinkedIn search providers are currently in cooldown; stopping cleanly.');
      break;
    }

    const remaining = maxJobs - collectedJobs.length;
    const reqLimit = Math.min(perQueryLimit, Math.max(10, remaining));
    log(`LinkedIn query [${target.idx + 1}/${matrix.length}]: "${target.keywords}" in ${target.location}${target.experience ? ` (${target.experience})` : ''}`);

    const res = await discoverLinkedInJobsViaSearchProviders({
      keywords: target.keywords,
      location: target.location,
      experience: target.experience,
      limit: reqLimit,
      persistToQueue,
    });

    queriesScanned += 1;
    totalRawDiscovered += res?.stats?.discovered || 0;
    totalRejected += res?.stats?.rejected || 0;
    totalQueued += res?.stats?.queued || 0;

    let added = 0;
    for (const job of res?.jobs || []) {
      const key = job.canonicalLinkedInUrl || job.originalSourceUrl;
      if (!key || seenUrls.has(key)) continue;
      seenUrls.add(key);
      collectedJobs.push(job);
      if (job.directApplyUrl) totalVerifiedDirect += 1;
      added += 1;
      if (collectedJobs.length >= maxJobs) break;
    }

    log(`LinkedIn query [${target.idx + 1}/${matrix.length}]: ${res?.stats?.discovered || 0} raw, +${added} unique (running total: ${collectedJobs.length})`);
    lastCompletedIdx = (target.idx + 1) % matrix.length;
  }

  writeCheckpoint({
    nextQueryIndex: lastCompletedIdx,
    totalDiscovered: (checkpoint.totalDiscovered || 0) + totalRawDiscovered,
    totalUnique: (checkpoint.totalUnique || 0) + collectedJobs.length,
    stopReason,
  });

  return {
    jobs: collectedJobs,
    stats: {
      discovered: totalRawDiscovered,
      unique: collectedJobs.length,
      duplicates: Math.max(0, totalRawDiscovered - collectedJobs.length - totalRejected),
      verifiedDirect: totalVerifiedDirect,
      rejected: totalRejected,
      unresolved: Math.max(0, collectedJobs.length - totalVerifiedDirect),
      queued: totalQueued,
      pendingQueueTotal: readPendingLinkedInJobs().length,
      queriesScanned,
      nextQueryIndex: lastCompletedIdx,
      stopReason,
    },
    providerStats: getLinkedInProviderStats(),
  };
};
