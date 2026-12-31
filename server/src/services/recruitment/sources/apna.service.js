import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from '../../../config/env.js';
import { logger } from '../../../config/logger.js';
import { evaluateJobEligibility } from '../jobEligibility.service.js';
import { isSafeExternalUrl } from '../security.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CHECKPOINT_PATH = path.resolve(__dirname, '../../../data/apna_discovery_checkpoint.json');

export const APNA_QUERY_MATRIX = [
  { keywords: 'Software Developer Intern', location: 'India' },
  { keywords: 'Software Developer Fresher', location: 'Bengaluru' },
  { keywords: 'Full Stack Developer', location: 'India' },
  { keywords: 'Frontend React Developer', location: 'Pune' },
  { keywords: 'Backend Python Node Developer', location: 'Hyderabad' },
  { keywords: 'Data Analyst Intern', location: 'India' },
  { keywords: 'AI ML Engineer', location: 'India' },
  { keywords: 'QA Automation Testing', location: 'Chennai' },
  { keywords: 'Android Flutter Developer', location: 'Mumbai' },
  { keywords: 'DevOps Cloud Engineer', location: 'Delhi NCR' },
];

const CANONICAL_APNA_JOB_RE = /^https:\/\/(?:www\.)?apna\.co\/job\/([a-z0-9-]+)\/([a-z0-9-]+-\d{6,})\/?$/i;

export const extractCanonicalApnaJobUrl = (rawUrl = '') => {
  if (!rawUrl || !isSafeExternalUrl(rawUrl)) return '';
  try {
    const u = new URL(rawUrl.trim());
    u.hash = '';
    u.search = '';
    const href = u.href.replace(/^http:\/\//i, 'https://');
    return CANONICAL_APNA_JOB_RE.test(href) ? href : '';
  } catch {
    return '';
  }
};

const readCheckpoint = () => {
  try {
    if (!fs.existsSync(CHECKPOINT_PATH)) return { nextQueryIndex: 0, totalDiscovered: 0, lastRunAt: '', stopReason: '' };
    return JSON.parse(fs.readFileSync(CHECKPOINT_PATH, 'utf8'));
  } catch {
    return { nextQueryIndex: 0, totalDiscovered: 0, lastRunAt: '', stopReason: '' };
  }
};

const writeCheckpoint = (cp) => {
  fs.mkdirSync(path.dirname(CHECKPOINT_PATH), { recursive: true });
  fs.writeFileSync(CHECKPOINT_PATH, JSON.stringify({ ...cp, lastRunAt: new Date().toISOString() }, null, 2), 'utf8');
};

const parseApnaTitle = (rawTitle = '', url = '') => {
  // Typical: "Software Developer Intern in 21K School | apna.co" or "Software Developer in SDMNC Software, Kharadi, Pune | apna.co"
  const clean = String(rawTitle || '').replace(/\s*\|\s*apna\.co.*$/i, '').trim();
  let title = clean;
  let companyName = '';
  let location = '';
  const m = /^(.+?)\s+in\s+(.+)$/i.exec(clean);
  if (m) {
    title = m[1].trim();
    const rest = m[2].split(',').map((s) => s.trim()).filter(Boolean);
    companyName = rest[0] || '';
    if (rest.length > 1) location = rest.slice(1).join(', ');
  }
  if (!location && url) {
    const locMatch = CANONICAL_APNA_JOB_RE.exec(url);
    if (locMatch) location = locMatch[1].replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return { title, companyName, location };
};

async function searchApna(query, limit = 10) {
  const fcKey = env.FIRECRAWL_API_KEY || process.env.FIRECRAWL_API_KEY || '';
  if (fcKey) {
    try {
      const res = await fetch('https://api.firecrawl.dev/v2/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${fcKey.trim()}` },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({ query: `site:apna.co/job ${query}`, limit }),
      });
      if (res.ok) {
        const data = await res.json();
        const web = Array.isArray(data?.data?.web) ? data.data.web : [];
        return web.map((w) => ({ url: w.url || '', title: w.title || '', snippet: w.description || '', provider: 'firecrawl' }));
      }
    } catch {
      // fall through to Jina
    }
  }

  const jinaKey = env.JINA_API_KEY || process.env.JINA_API_KEY || '';
  if (jinaKey) {
    try {
      const res = await fetch(`https://s.jina.ai/?q=${encodeURIComponent(`site:apna.co/job ${query}`)}`, {
        headers: { Authorization: `Bearer ${jinaKey.trim()}`, Accept: 'application/json', 'X-Respond-With': 'no-content' },
        signal: AbortSignal.timeout(15000),
      });
      if (res.ok) {
        const data = await res.json();
        const items = Array.isArray(data?.data) ? data.data : [];
        return items.slice(0, limit).map((i) => ({ url: i.url || '', title: i.title || '', snippet: i.description || '', provider: 'jina' }));
      }
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Continuous permitted Apna.co Indian tech/fresher job discovery.
 * Preserves canonical apna.co/job/{city}/{slug}-{id} URLs and tags source: 'apna'.
 */
export const discoverApnaJobsContinuous = async ({
  maxJobs = 60,
  maxQueries = 4,
  perQueryLimit = 10,
  resumeFromCheckpoint = true,
  onLog = null,
} = {}) => {
  const log = (msg) => { if (typeof onLog === 'function') onLog(msg); };
  const cp = resumeFromCheckpoint ? readCheckpoint() : { nextQueryIndex: 0, totalDiscovered: 0 };
  const startIdx = cp.nextQueryIndex % APNA_QUERY_MATRIX.length;
  const targets = Array.from({ length: Math.min(maxQueries, APNA_QUERY_MATRIX.length) }, (_, i) => ({
    idx: (startIdx + i) % APNA_QUERY_MATRIX.length,
    ...APNA_QUERY_MATRIX[(startIdx + i) % APNA_QUERY_MATRIX.length],
  }));

  const seen = new Set();
  const jobs = [];
  let rawCount = 0;
  let rejected = 0;
  let lastIdx = startIdx;

  for (const t of targets) {
    if (jobs.length >= maxJobs) break;
    const q = `${t.keywords} ${t.location}`;
    log(`Apna query [${t.idx + 1}/${APNA_QUERY_MATRIX.length}]: ${q}`);
    const results = await searchApna(q, perQueryLimit);
    rawCount += results.length;

    for (const item of results) {
      const canonical = extractCanonicalApnaJobUrl(item.url);
      if (!canonical || seen.has(canonical)) continue;
      seen.add(canonical);
      const parsed = parseApnaTitle(item.title, canonical);
      if (!parsed.title || !parsed.companyName) {
        rejected += 1;
        continue;
      }
      const elig = evaluateJobEligibility({
        title: parsed.title,
        location: parsed.location,
        description: item.snippet || '',
      });
      jobs.push({
        companyName: parsed.companyName,
        title: parsed.title,
        location: parsed.location,
        description: item.snippet || '',
        originalSourceUrl: canonical,
        sourceUrl: canonical,
        applyUrl: canonical,
        applyUrlKind: 'listing',
        source: 'apna',
        discoveryProvider: item.provider,
        indiaEligible: elig.indiaEligible,
        indiaPriority: elig.indiaPriority,
        indiaRank: elig.indiaRank,
        isTechJob: elig.isTechJob,
        locationReason: elig.locationReason,
        techReason: elig.techReason,
      });
      if (jobs.length >= maxJobs) break;
    }
    lastIdx = (t.idx + 1) % APNA_QUERY_MATRIX.length;
  }

  writeCheckpoint({ nextQueryIndex: lastIdx, totalDiscovered: (cp.totalDiscovered || 0) + jobs.length, stopReason: 'completed' });
  logger.info({ rawCount, unique: jobs.length, rejected, nextQueryIndex: lastIdx }, '[ApnaDiscovery] Completed');
  return {
    jobs,
    stats: {
      discovered: rawCount,
      unique: jobs.length,
      rejected,
      queriesScanned: targets.length,
      nextQueryIndex: lastIdx,
      stopReason: 'completed',
    },
  };
};
