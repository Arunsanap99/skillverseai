import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { logger } from '../../config/logger.js';
import { runSearchProviders } from '../deepResearchProviders.service.js';
import { detectAtsFromUrl } from './ats/index.js';
import { normalizeEmployerDomain, resolveCompanyBranding } from './branding.service.js';
import { discoverOfficialHrContacts } from './companyContactDiscovery.service.js';
import { enrichUnresolvedJobs } from './directUrlDiscovery.service.js';
import { evaluateJobEligibility } from './jobEligibility.service.js';
import { getDiscoveryCheckpoint, saveDiscoveryCheckpoint, upsertCompany, upsertJobsBatch } from './recruitmentDb.service.js';
import { isSafeExternalUrl, makeCompanyId } from './security.js';
import { env } from '../../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIRECTORY_PATH = path.resolve(__dirname, '../../data/indiaDistricts.json');
const CHECKPOINT_KEY = 'prn_pan_india_checkpoint';

const loadDirectory = () => {
  try {
    const raw = JSON.parse(fs.readFileSync(DIRECTORY_PATH, 'utf8').replace(/^\uFEFF/, ''));
    if (Array.isArray(raw?.states) && raw.states.length >= 30) {
      return raw;
    }
  } catch {
    // fallback empty safe structure
  }
  return { updatedAt: new Date().toISOString(), states: [] };
};

const TIER1_DISTRICTS = new Set([
  'Mumbai Suburban', 'Mumbai City', 'Pune', 'Thane', 'Bengaluru Urban', 'Bangalore Urban',
  'Hyderabad', 'Chennai', 'Kolkata', 'New Delhi', 'Central Delhi', 'South Delhi',
  'Gurugram', 'Gurgaon', 'Gautam Buddha Nagar', 'Gautam Buddha Nagar (Noida)', 'Ahmedabad',
]);

const TIER2_DISTRICTS = new Set([
  'Nashik', 'Chhatrapati Sambhajinagar', 'Nagpur', 'Mysuru', 'Mysore', 'Dakshina Kannada',
  'Dharwad', 'Warangal', 'Visakhapatnam', 'Vijayawada', 'Indore', 'Bhopal', 'Jaipur',
  'Jodhpur', 'Surat', 'Vadodara', 'Rajkot', 'Coimbatore', 'Madurai', 'Tiruchirappalli',
  'Ernakulam', 'Thiruvananthapuram', 'Kozhikode', 'Lucknow', 'Kanpur', 'Bhubaneswar',
  'Khordha', 'Patna', 'Ranchi', 'Raipur', 'Chandigarh', 'Dehradun', 'Guwahati',
  'Kamrup Metropolitan', 'North Goa', 'South Goa', 'Ludhiana', 'Mohali', 'SAS Nagar',
]);

const flattenDistricts = (dir) => {
  const out = [];
  for (const st of dir.states || []) {
    const state = String(st.state || '').replace(/\s*\(UT\)\s*/i, '').trim();
    for (const d of st.districts || []) {
      const district = String(d || '').trim();
      if (!state || !district) continue;
      const tier = TIER1_DISTRICTS.has(district) ? 1 : TIER2_DISTRICTS.has(district) ? 2 : 3;
      out.push({ state, district, tier });
    }
  }
  return out;
};

let DIRECTORY_CACHE = loadDirectory();

/**
 * Full official all-India directory (28 States + 8 UTs, 727 districts).
 * No 67-district cap.
 */
export let PAN_INDIA_DISTRICTS = flattenDistricts(DIRECTORY_CACHE);

export const getStatesAndDistricts = () => ({
  updatedAt: DIRECTORY_CACHE.updatedAt || '',
  source: DIRECTORY_CACHE.source || 'official-india-districts',
  totalStatesAndUTs: (DIRECTORY_CACHE.states || []).length,
  totalDistricts: PAN_INDIA_DISTRICTS.length,
  states: (DIRECTORY_CACHE.states || []).map((s) => ({
    state: String(s.state || '').replace(/\s*\(UT\)\s*/i, '').trim(),
    districts: Array.isArray(s.districts) ? s.districts : [],
  })),
});

export const refreshDistrictDirectory = () => {
  DIRECTORY_CACHE = loadDirectory();
  PAN_INDIA_DISTRICTS = flattenDistricts(DIRECTORY_CACHE);
  return getStatesAndDistricts();
};

const AGGREGATOR_OR_DIR_RE = /(?:^|\.)(?:linkedin\.com|naukri\.com|indeed\.com|glassdoor\.com|glassdoor\.co\.in|ambitionbox\.com|goodfirms\.co|clutch\.co|justdial\.com|indiamart\.com|sulekha\.com|wikipedia\.org|facebook\.com|instagram\.com|twitter\.com|x\.com|youtube\.com|crunchbase\.com|tracxn\.com|zaubacorp\.com|tofler\.in|signalhire\.com|rocketreach\.co|bebee\.com|internshala\.com|apna\.co|unstop\.com|wellfound\.com|cutshort\.io|devsunite\.com|hiredoor\.in|freshersworld\.com|shine\.com|foundit\.in|quikr\.com|olx\.in|workindia\.in|jobhai\.com|click\.in|locanto\.in|placementindia\.com|timesjobs\.com|monsterindia\.com)$/i;

const VACANCY_LINK_RE = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]{1,180}?)<\/a>/gi;
const JOB_HREF_RE = /(?:greenhouse\.io|lever\.co|ashbyhq\.com|smartrecruiters\.com|myworkdayjobs\.com|workable\.com|zohorecruit\.|darwinbox\.|bamboohr\.com|recruitee\.com|teamtailor\.com|freshteam\.com|icims\.com|breezy\.hr|applytojob\.com|rippling\.com|\/jobs?\/[^"'?#]+|\/careers?\/[^"'?#]+\/[^"'?#]+|\/openings?\/[^"'?#]+|\/position\/[^"'?#]+|\?gh_jid=\d+)/i;
const TECH_ROLE_TITLE_RE = /\b(software|developer|engineer|intern|internship|frontend|backend|full\s*stack|react|node|java|python|mern|data|ai|ml|devops|cloud|qa|sdet|test|android|ios|flutter|ui\/ux|cyber\s*security|info(?:rmation)?\s*security|security\s+(?:engineer|analyst|architect|developer|specialist|researcher|consultant|intern)|appsec|devsecops|soc\s+analyst|analyst|embedded|product|graduate|trainee)\b/i;
const NON_TECH_SLUG_RE = /(?:^|[\s/_-])(security[-_\s]?guard|physical[-_\s]?security|watchman|gunman|bouncer|housekeeping|business[-_\s]?development|bda|bde|sales|marketing|digital[-_\s]?marketing|seo|social[-_\s]?media|content[-_\s]?writ|copywrit|human[-_\s]?resource|hr[-_\s]?intern|recruiter|talent[-_\s]?acquisition|telecaller|bpo|customer[-_\s]?support|customer[-_\s]?service|accountant|accounting|finance|tally|receptionist|admin[-_\s]?executive|field[-_\s]?sales|insurance|delivery[-_\s]?(?:boy|executive|partner|driver|associate|staff)|driver|nurse|pharmac|medical|teacher|faculty|counsellor|counselor)(?:$|[\s/_-])/i;

export const generatePrnQueries = ({ state, district, mode = 'all' }) => {
  const cleanDist = String(district || '').replace(/\s*\([^)]*\)/g, '').trim();
  return mode === 'startups'
    ? [
        `software startups hiring in ${cleanDist} ${state}`,
        `AI SaaS startups in ${cleanDist} careers internship`,
      ]
    : [
        `software companies in ${cleanDist} ${state} careers`,
        `IT companies in ${cleanDist} hiring freshers interns`,
      ];
};

async function searchPrnWeb(query, limit = 6) {
  const fcKey = env.FIRECRAWL_API_KEY || process.env.FIRECRAWL_API_KEY || '';
  if (fcKey) {
    try {
      const res = await fetch('https://api.firecrawl.dev/v2/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${fcKey.trim()}` },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({ query, limit }),
      });
      if (res.ok) {
        const data = await res.json();
        const web = Array.isArray(data?.data?.web) ? data.data.web : [];
        if (web.length) {
          return web.map((w) => ({ url: w.url || '', title: w.title || '', snippet: w.description || '', provider: 'firecrawl' }));
        }
      }
    } catch {
      // fall through
    }
  }
  try {
    const deep = await runSearchProviders(query, { mode: 'quick', limit, maxProviders: 3 });
    if (Array.isArray(deep) && deep.length) {
      return deep.map((r) => ({ url: r.url || '', title: r.title || '', snippet: r.snippet || '', provider: r.provider || 'deep_research' }));
    }
  } catch {
    // non-fatal
  }
  return [];
}

/**
 * Search for an exact canonical LinkedIn job listing (/jobs/view/{id}) when direct employer apply is unavailable.
 * Never returns generic search pages or unrelated roles.
 */
async function findCanonicalLinkedInFallback({ companyName, title, location }) {
  const q = `site:linkedin.com/jobs/view "${companyName}" "${title}" ${location ? location.split(',')[0] : 'India'}`;
  const hits = await searchPrnWeb(q, 3);
  const compToken = String(companyName || '').toLowerCase().split(/\s+/)[0] || '';
  const titleWords = String(title || '').toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
  for (const h of hits) {
    if (!h.url || !/linkedin\.com\/jobs\/view\/\d+/i.test(h.url)) continue;
    const text = `${h.title} ${h.snippet}`.toLowerCase();
    if (compToken && compToken.length >= 3 && !text.includes(compToken)) continue;
    const matched = titleWords.filter((w) => text.includes(w)).length;
    if (titleWords.length > 0 && matched / titleWords.length < 0.5) continue;
    const m = h.url.match(/(https:\/\/(?:[a-z]{2}\.)?linkedin\.com\/jobs\/view\/\d+)/i);
    if (m) return m[1];
  }
  return '';
}

const deriveCompanyNameFromDomain = (domain = '', title = '') => {
  const fromTitle = String(title || '').split(/[|\-–:]/)[0].trim();
  if (fromTitle && fromTitle.length >= 2 && fromTitle.length <= 45 && !/top\s+\d+|best\s+|companies\s+in|jobs\s+in|careers/i.test(fromTitle)) {
    return fromTitle;
  }
  const label = domain.split('.')[0] || '';
  return label.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
};

const defaultState = () => ({
  nextDistrictIndex: 0,
  scannedDistricts: [],
  failedDistricts: [],
  savedCareersPages: [],
  registeredAtsBoards: [],
  companiesDiscovered: 0,
  startupsDiscovered: 0,
  domainsVerified: 0,
  careersFound: 0,
  careersPagesScanned: 0,
  newAtsBoards: 0,
  jobsCollected: 0,
  jobsCollectedToday: 0,
  internshipsCount: 0,
  fresherCount: 0,
  directUrlCount: 0,
  linkedinFallbackCount: 0,
  logosResolved: 0,
  autoEnabled: true,
  paused: false,
  stopRequested: false,
  todayDate: '',
  lastRunAt: '',
  nextRunAt: '',
  directoryUpdatedAt: DIRECTORY_CACHE.updatedAt || '',
  status: 'idle',
  logs: [],
});

const computeStateProgress = (scannedDistricts = [], failedDistricts = []) => {
  const scannedSet = new Set(scannedDistricts);
  const failedSet = new Set(failedDistricts);
  const progress = {};
  for (const d of PAN_INDIA_DISTRICTS) {
    const key = `${d.state}::${d.district}`;
    if (!progress[d.state]) {
      progress[d.state] = { state: d.state, total: 0, completed: 0, failed: 0, pending: 0 };
    }
    progress[d.state].total += 1;
    if (scannedSet.has(key)) progress[d.state].completed += 1;
    else if (failedSet.has(key)) progress[d.state].failed += 1;
    else progress[d.state].pending += 1;
  }
  return Object.values(progress).sort((a, b) => b.completed - a.completed || a.state.localeCompare(b.state));
};

let prnMetricsCache = { ts: 0, data: null };
const PRN_METRICS_CACHE_TTL_MS = 10 * 60 * 1000; // 10 min cache to avoid repeated Firestore scans

export const reconcilePrnJobMetrics = async (st = {}, { forceRefresh = false } = {}) => {
  if (!forceRefresh && prnMetricsCache.data && Date.now() - prnMetricsCache.ts < PRN_METRICS_CACHE_TTL_MS) {
    return prnMetricsCache.data;
  }
  const { listAllJobsRaw } = await import('./recruitmentDb.service.js');
  // Reuse warm collection cache instead of issuing a fresh 10,000-doc scan
  const all = await listAllJobsRaw(1500).catch(() => []);
  const prnJobs = all.filter((j) => j.source === 'prn' || (Array.isArray(j.sourceReferences) && j.sourceReferences.some((r) => String(r).startsWith('prn:'))));
  const uniqueDirect = new Set(prnJobs.map((j) => j.directApplyUrl).filter(Boolean));
  const uniqueLinkedin = new Set(prnJobs.map((j) => j.originalSourceUrl).filter((u) => /linkedin\.com\/jobs\/view\/\d+/i.test(u || '')));
  const data = {
    persistedPrnJobs: prnJobs.length,
    uniqueDirectUrls: uniqueDirect.size,
    linkedinFallbackCount: uniqueLinkedin.size,
    internshipsCount: prnJobs.filter((j) => j.isInternship || /\bintern(ship)?\b/i.test(j.title || '')).length,
    fresherCount: prnJobs.filter((j) => j.isFresher || /\b(fresher|graduate|trainee|entry[- ]?level|junior|2026|2027)\b/i.test(j.title || '')).length,
    sampleDirectUrls: Array.from(uniqueDirect).slice(0, 5),
    totalJobsInDb: all.length,
  };
  prnMetricsCache = { ts: Date.now(), data };
  return data;
};

export const getPrnStatus = async () => {
  const saved = await getDiscoveryCheckpoint(CHECKPOINT_KEY).catch(() => null);
  const st = { ...defaultState(), ...(saved || {}) };
  const total = PAN_INDIA_DISTRICTS.length;
  const scanned = Array.isArray(st.scannedDistricts) ? st.scannedDistricts.length : 0;
  const failed = Array.isArray(st.failedDistricts) ? st.failedDistricts.length : 0;
  const pending = Math.max(0, total - scanned - failed);
  const reconciled = await reconcilePrnJobMetrics(st).catch(() => null);
  return {
    engine: 'PRN — PAN India Discovery Engine',
    statesTotal: (DIRECTORY_CACHE.states || []).length,
    districtsTotal: total,
    districtsScanned: scanned,
    districtsFailed: failed,
    pendingDistricts: pending,
    progressPct: total > 0 ? Math.round((scanned / total) * 1000) / 10 : 0,
    stateProgress: computeStateProgress(st.scannedDistricts, st.failedDistricts),
    ...st,
    ...(reconciled
      ? {
          jobsCollected: reconciled.persistedPrnJobs,
          directUrlCount: reconciled.uniqueDirectUrls,
          linkedinFallbackCount: reconciled.linkedinFallbackCount,
          internshipsCount: reconciled.internshipsCount,
          fresherCount: reconciled.fresherCount,
          totalJobsInDb: reconciled.totalJobsInDb,
        }
      : {}),
    savedCareersCount: Array.isArray(st.savedCareersPages) ? st.savedCareersPages.length : 0,
  };
};

export const controlPrnEngine = async ({ action = '', autoEnabled = null } = {}) => {
  const saved = await getDiscoveryCheckpoint(CHECKPOINT_KEY).catch(() => null);
  const st = { ...defaultState(), ...(saved || {}) };
  const nowLine = (msg) => `[${new Date().toTimeString().slice(0, 8)}] ${msg}`;

  switch (String(action).toLowerCase()) {
    case 'pause':
      st.paused = true;
      st.status = 'paused';
      st.logs = [nowLine('PRN paused by admin'), ...(st.logs || [])].slice(0, 80);
      break;
    case 'resume':
      st.paused = false;
      st.stopRequested = false;
      st.status = 'idle';
      st.logs = [nowLine('PRN resumed by admin'), ...(st.logs || [])].slice(0, 80);
      break;
    case 'stop':
      st.stopRequested = true;
      st.paused = false;
      st.status = 'stopped';
      st.logs = [nowLine('PRN stop requested by admin'), ...(st.logs || [])].slice(0, 80);
      break;
    case 'toggle_auto':
      st.autoEnabled = typeof autoEnabled === 'boolean' ? autoEnabled : !st.autoEnabled;
      st.logs = [nowLine(`PRN auto-discovery ${st.autoEnabled ? 'enabled' : 'disabled'}`), ...(st.logs || [])].slice(0, 80);
      break;
    case 'retry_failed': {
      const failed = Array.isArray(st.failedDistricts) ? st.failedDistricts : [];
      st.failedDistricts = [];
      st.logs = [nowLine(`Cleared ${failed.length} failed districts for immediate retry`), ...(st.logs || [])].slice(0, 80);
      await saveDiscoveryCheckpoint(CHECKPOINT_KEY, st).catch(() => null);
      if (failed.length > 0) {
        const first = failed[0].split('::');
        return runPanIndiaDiscoveryBatch({ maxDistricts: Math.min(4, failed.length), stateFilter: first[0] || '', districtFilter: first[1] || '' });
      }
      return { ok: true, message: 'No failed districts to retry', status: await getPrnStatus() };
    }
    case 'refresh_directory': {
      const info = refreshDistrictDirectory();
      st.directoryUpdatedAt = info.updatedAt || new Date().toISOString();
      st.logs = [nowLine(`Directory refreshed: ${info.totalStatesAndUTs} states/UTs, ${info.totalDistricts} districts`), ...(st.logs || [])].slice(0, 80);
      break;
    }
    case 'crawl_careers':
      return crawlExistingCareersPages({ maxPages: 30 });
    case 'resolve_urls': {
      const res = await enrichUnresolvedJobs({ maxJobs: 15 }).catch((e) => ({ error: e.message }));
      st.logs = [nowLine(`Resolved missing URLs batch: ${res?.resolved || 0} resolved`), ...(st.logs || [])].slice(0, 80);
      await saveDiscoveryCheckpoint(CHECKPOINT_KEY, st).catch(() => null);
      return { ok: true, result: res, status: await getPrnStatus() };
    }
    default:
      return { ok: false, reason: 'unknown_action', status: await getPrnStatus() };
  }

  await saveDiscoveryCheckpoint(CHECKPOINT_KEY, st).catch(() => null);
  return { ok: true, status: await getPrnStatus() };
};

/**
 * Crawl a verified company careers page for actual technical vacancy links (direct HTML -> Jina Reader fallback).
 * Strictly validates URL safety, employer/ATS ownership, and India-first tech eligibility.
 */
export async function crawlCareersPageForJobs({
  companyName,
  companyId,
  domain,
  careersUrl,
  state = '',
  district = '',
  logoUrl = '',
  contacts = null,
  maxPerCompany = 10,
  tryLinkedInFallback = true,
}) {
  if (!careersUrl || !isSafeExternalUrl(careersUrl)) return [];
  let html = '';
  try {
    const res = await fetch(careersUrl, {
      headers: { 'User-Agent': 'SkillVerseAI-Bot/1.0 (+https://skillverse.web.app)' },
      signal: AbortSignal.timeout(9000),
      redirect: 'follow',
    });
    if (res.ok && /html|text/i.test(res.headers.get('content-type') || '')) {
      html = (await res.text()).slice(0, 250000);
    }
  } catch {
    // non-fatal, fallback below
  }
  if (!html) {
    try {
      const jr = await fetch(`https://r.jina.ai/${careersUrl}`, { signal: AbortSignal.timeout(10000) });
      if (jr.ok) html = (await jr.text()).slice(0, 120000);
    } catch {
      return [];
    }
  }
  if (!html) return [];

  const found = [];
  const seen = new Set();
  const candidates = [];

  for (const m of html.matchAll(VACANCY_LINK_RE)) {
    candidates.push({ rawHref: m[1], rawText: m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() });
  }
  for (const m of html.matchAll(/\[([^\]]{4,120})\]\((https?:\/\/[^\s)]+)\)/g)) {
    candidates.push({ rawHref: m[2], rawText: m[1].trim() });
  }

  for (const c of candidates) {
    if (found.length >= maxPerCompany) break;
    if (!c.rawHref || /^#|mailto:|tel:|javascript:/i.test(c.rawHref)) continue;
    let abs = '';
    try {
      abs = new URL(c.rawHref, careersUrl).href;
    } catch {
      continue;
    }
    if (!isSafeExternalUrl(abs) || seen.has(abs)) continue;
    if (!JOB_HREF_RE.test(abs)) continue;
    const title = c.rawText.slice(0, 120);
    if (!title || title.length < 4 || /^(apply|view|read more|details|learn more|careers?|jobs?)$/i.test(title)) continue;
    if (!TECH_ROLE_TITLE_RE.test(title)) continue;
    if (NON_TECH_SLUG_RE.test(`${title} ${abs}`)) continue;

    let absHost = '';
    try {
      absHost = new URL(abs).hostname.toLowerCase().replace(/^www\./, '');
    } catch {
      continue;
    }
    const ats = detectAtsFromUrl(abs);
    if (!ats && domain && !absHost.endsWith(domain)) continue;

    const location = [district, state, 'India'].filter(Boolean).join(', ');
    const elig = evaluateJobEligibility({
      title,
      location,
      directApplyUrl: abs,
      originalSourceUrl: abs,
      description: `${title} at ${companyName} in ${location}`,
    });
    if (!elig.indiaEligible || !elig.isTechJob) continue;

    let directApplyUrl = abs;
    let originalSourceUrl = abs;
    let applyUrlKind = 'direct';
    if (!ats && tryLinkedInFallback && !/\/(apply|submit|form)/i.test(abs)) {
      const li = await findCanonicalLinkedInFallback({ companyName, title, location }).catch(() => '');
      if (li) {
        originalSourceUrl = li;
      }
    }

    seen.add(abs);
    found.push({
      companyId,
      companyName,
      companyDomain: domain,
      title,
      location,
      indiaState: state || '',
      description: `Discovered directly from ${companyName} official careers page (${careersUrl}).`,
      logoUrl,
      directApplyUrl,
      originalSourceUrl,
      applyUrl: directApplyUrl,
      applyUrlKind,
      source: 'prn',
      isInternship: /\bintern(ship)?\b/i.test(title),
      isFresher: /\b(fresher|graduate|trainee|entry[- ]?level|junior|0[- ]?1\s*yr|2026|2027)\b/i.test(title),
      hrEmail: contacts?.hrEmail || '',
      hrPhone: contacts?.hrPhone || '',
      contactSourceUrl: contacts?.contactSourceUrl || '',
      contactEvidence: contacts?.contactEvidence || '',
      indiaEligible: true,
      isTechJob: true,
      indiaPriority: elig.indiaPriority,
      indiaRank: elig.indiaRank,
    });
  }
  return found;
}

/**
 * Reprocess saved company career pages (e.g., previously discovered Maharashtra careers pages).
 */
export const crawlExistingCareersPages = async ({ maxPages = 30 } = {}) => {
  const saved = await getDiscoveryCheckpoint(CHECKPOINT_KEY).catch(() => null);
  const st = { ...defaultState(), ...(saved || {}) };
  const pages = Array.isArray(st.savedCareersPages) ? st.savedCareersPages.slice(0, maxPages) : [];
  if (!pages.length) {
    return { ok: true, pagesCrawled: 0, jobsInserted: 0, message: 'No saved careers pages yet', status: await getPrnStatus() };
  }

  const jobs = [];
  const logs = [];
  for (const p of pages) {
    if (st.stopRequested) break;
    logs.push(`[${new Date().toTimeString().slice(0, 8)}] Crawling ${p.companyName} (${p.careersUrl})`);
    const extracted = await crawlCareersPageForJobs({
      companyName: p.companyName,
      companyId: p.companyId || makeCompanyId(p.domain),
      domain: p.domain,
      careersUrl: p.careersUrl,
      state: p.state || '',
      district: p.district || '',
      logoUrl: p.logoUrl || '',
      maxPerCompany: 8,
      tryLinkedInFallback: false,
    }).catch(() => []);
    for (const ej of extracted) jobs.push(ej);
  }

  const jobSave = jobs.length > 0 ? await upsertJobsBatch(jobs) : { inserted: 0, duplicates: 0 };
  const internships = jobs.filter((j) => j.isInternship).length;
  const freshers = jobs.filter((j) => j.isFresher).length;
  const updated = {
    ...st,
    careersPagesScanned: (st.careersPagesScanned || 0) + pages.length,
    jobsCollected: (st.jobsCollected || 0) + (jobSave.inserted || 0),
    jobsCollectedToday: (st.jobsCollectedToday || 0) + (jobSave.inserted || 0),
    internshipsCount: (st.internshipsCount || 0) + internships,
    fresherCount: (st.fresherCount || 0) + freshers,
    directUrlCount: (st.directUrlCount || 0) + jobs.filter((j) => Boolean(j.directApplyUrl)).length,
    lastRunAt: new Date().toISOString(),
    status: 'completed',
    logs: [...logs, ...(st.logs || [])].slice(0, 80),
  };
  await saveDiscoveryCheckpoint(CHECKPOINT_KEY, updated).catch(() => null);
  return {
    ok: true,
    pagesCrawled: pages.length,
    jobsFound: jobs.length,
    jobsInserted: jobSave.inserted || 0,
    internships,
    freshers,
    status: await getPrnStatus(),
  };
};

/**
 * Execute one fair-rotation PAN India Discovery batch across all 727 Indian districts.
 */
export const runPanIndiaDiscoveryBatch = async ({
  maxDistricts = 4,
  stateFilter = '',
  districtFilter = '',
  mode = 'all',
  onLog = null,
} = {}) => {
  const log = (msg) => {
    logger.info({ engine: 'prn' }, msg);
    if (typeof onLog === 'function') onLog(msg);
  };

  const saved = await getDiscoveryCheckpoint(CHECKPOINT_KEY).catch(() => null);
  const st = { ...defaultState(), ...(saved || {}) };
  if (st.paused && !stateFilter && !districtFilter) {
    return { ok: false, reason: 'paused', status: await getPrnStatus() };
  }

  const todayIst = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  if (st.todayDate !== todayIst) {
    st.todayDate = todayIst;
    st.jobsCollectedToday = 0;
  }

  let pool = PAN_INDIA_DISTRICTS;
  if (stateFilter) {
    pool = pool.filter((d) => d.state.toLowerCase() === String(stateFilter).toLowerCase());
  }
  if (districtFilter) {
    pool = pool.filter((d) => d.district.toLowerCase().includes(String(districtFilter).toLowerCase()));
  }
  if (!pool.length) {
    return { ok: false, reason: 'no_matching_districts', status: await getPrnStatus() };
  }

  const startIdx = stateFilter || districtFilter ? 0 : st.nextDistrictIndex % pool.length;
  const targets = Array.from({ length: Math.min(maxDistricts, pool.length) }, (_, i) => pool[(startIdx + i) % pool.length]);

  const scannedSet = new Set(Array.isArray(st.scannedDistricts) ? st.scannedDistricts : []);
  const failedSet = new Set(Array.isArray(st.failedDistricts) ? st.failedDistricts : []);
  const savedCareersMap = new Map(
    (Array.isArray(st.savedCareersPages) ? st.savedCareersPages : []).map((c) => [c.careersUrl, c])
  );
  const atsSet = new Set(Array.isArray(st.registeredAtsBoards) ? st.registeredAtsBoards : []);
  const discoveredDomains = new Set();
  const discoveredCompanies = [];
  const discoveredJobs = [];
  const batchLogs = [];
  const recordLog = (m) => { batchLogs.push(`[${new Date().toTimeString().slice(0, 8)}] ${m}`); log(m); };

  let batchCompanies = 0;
  let batchStartups = 0;
  let batchCareers = 0;
  let batchAts = 0;
  let batchLogos = 0;

  for (const target of targets) {
    if (st.stopRequested) {
      recordLog('PRN stopped early by admin request');
      break;
    }
    const key = `${target.state}::${target.district}`;
    const queries = generatePrnQueries({ state: target.state, district: target.district, mode });
    recordLog(`PRN scanning ${target.district}, ${target.state} (Tier ${target.tier})`);
    let foundAny = false;

    for (const q of queries) {
      const hits = await searchPrnWeb(q, 5);
      for (const h of hits) {
        if (!h.url || !isSafeExternalUrl(h.url)) continue;
        const cleanUrl = h.url.replace(/^http:\/\//i, 'https://');
        let host = '';
        try {
          host = new URL(cleanUrl).hostname.toLowerCase().replace(/^www\./, '');
        } catch {
          continue;
        }
        if (!host || AGGREGATOR_OR_DIR_RE.test(host)) continue;

        const domain = normalizeEmployerDomain(host);
        if (!domain || AGGREGATOR_OR_DIR_RE.test(domain) || discoveredDomains.has(domain)) continue;
        discoveredDomains.add(domain);
        foundAny = true;

        const companyName = deriveCompanyNameFromDomain(domain, h.title);
        const isStartup = /\b(startup|saas|ai|labs|technologies|tech)\b/i.test(`${companyName} ${h.snippet}`);
        const ats = detectAtsFromUrl(cleanUrl);
        const isCareerUrl = /career|jobs|hiring|openings|apply/i.test(cleanUrl);

        if (ats) {
          batchAts += 1;
          atsSet.add(cleanUrl);
        }
        if (isStartup) batchStartups += 1;
        batchCompanies += 1;

        const brand = await resolveCompanyBranding({ name: companyName, domain, officialWebsite: `https://${domain}` }).catch(() => null);
        if (brand?.logoUrl) batchLogos += 1;
        const contacts = await discoverOfficialHrContacts({ domain, officialWebsite: `https://${domain}`, careersUrl: isCareerUrl ? cleanUrl : '' }).catch(() => null);
        const companyId = makeCompanyId(domain);

        if (isCareerUrl) {
          batchCareers += 1;
          savedCareersMap.set(cleanUrl, {
            companyName,
            companyId,
            domain,
            careersUrl: cleanUrl,
            state: target.state,
            district: target.district,
            logoUrl: brand?.logoUrl || '',
            discoveredAt: new Date().toISOString(),
          });
          const extracted = await crawlCareersPageForJobs({
            companyName,
            companyId,
            domain,
            careersUrl: cleanUrl,
            state: target.state,
            district: target.district,
            logoUrl: brand?.logoUrl || '',
            contacts,
            tryLinkedInFallback: false,
          }).catch(() => []);
          for (const ej of extracted) discoveredJobs.push(ej);
        }

        discoveredCompanies.push({
          companyId,
          name: companyName,
          domain,
          officialDomain: domain,
          officialWebsite: `https://${domain}`,
          careersUrl: isCareerUrl ? cleanUrl : '',
          country: 'India',
          headquarters: `${target.district}, ${target.state}`,
          logoUrl: brand?.logoUrl || '',
          primaryColor: brand?.primaryColor || '',
          atsProvider: ats || 'custom',
          atsIdentifier: ats ? companyId : '',
          sourceReferences: [`prn:${target.state}:${target.district}`],
          verified: true,
        });

        if (ats && /\/jobs?\/|\/postings?\/|\?gh_jid=/i.test(cleanUrl)) {
          const elig = evaluateJobEligibility({ title: h.title, location: `${target.district}, ${target.state}, India`, description: h.snippet });
          if (elig.indiaEligible && elig.isTechJob) {
            discoveredJobs.push({
              companyId,
              companyName,
              companyDomain: domain,
              title: String(h.title || '').slice(0, 120),
              location: `${target.district}, ${target.state}, India`,
              indiaState: target.state,
              description: h.snippet || '',
              logoUrl: brand?.logoUrl || '',
              directApplyUrl: cleanUrl,
              originalSourceUrl: cleanUrl,
              applyUrl: cleanUrl,
              applyUrlKind: 'direct',
              source: 'prn',
              isInternship: /\bintern(ship)?\b/i.test(h.title || ''),
              isFresher: /\b(fresher|graduate|trainee|entry[- ]?level|junior|2026|2027)\b/i.test(h.title || ''),
              hrEmail: contacts?.hrEmail || '',
              hrPhone: contacts?.hrPhone || '',
              contactSourceUrl: contacts?.contactSourceUrl || '',
              contactEvidence: contacts?.contactEvidence || '',
              indiaEligible: true,
              isTechJob: true,
              indiaPriority: elig.indiaPriority,
              indiaRank: elig.indiaRank,
            });
          }
        }
      }
    }

    if (foundAny) {
      scannedSet.add(key);
      failedSet.delete(key);
    } else {
      failedSet.add(key);
    }
  }

  for (const comp of discoveredCompanies) {
    await upsertCompany(comp).catch(() => null);
  }
  const jobSave = discoveredJobs.length > 0 ? await upsertJobsBatch(discoveredJobs) : { inserted: 0, duplicates: 0 };
  const internships = discoveredJobs.filter((j) => j.isInternship).length;
  const freshers = discoveredJobs.filter((j) => j.isFresher).length;
  const nextIdx = stateFilter || districtFilter ? st.nextDistrictIndex : (startIdx + targets.length) % pool.length;

  const updatedState = {
    ...st,
    nextDistrictIndex: nextIdx,
    scannedDistricts: Array.from(scannedSet),
    failedDistricts: Array.from(failedSet),
    savedCareersPages: Array.from(savedCareersMap.values()).slice(-500),
    registeredAtsBoards: Array.from(atsSet).slice(-500),
    companiesDiscovered: (st.companiesDiscovered || 0) + batchCompanies,
    startupsDiscovered: (st.startupsDiscovered || 0) + batchStartups,
    domainsVerified: (st.domainsVerified || 0) + discoveredDomains.size,
    careersFound: (st.careersFound || 0) + batchCareers,
    careersPagesScanned: (st.careersPagesScanned || 0) + batchCareers,
    newAtsBoards: atsSet.size,
    jobsCollected: (st.jobsCollected || 0) + (jobSave.inserted || 0),
    jobsCollectedToday: (st.jobsCollectedToday || 0) + (jobSave.inserted || 0),
    internshipsCount: (st.internshipsCount || 0) + internships,
    fresherCount: (st.fresherCount || 0) + freshers,
    directUrlCount: (st.directUrlCount || 0) + discoveredJobs.filter((j) => Boolean(j.directApplyUrl)).length,
    linkedinFallbackCount: (st.linkedinFallbackCount || 0) + discoveredJobs.filter((j) => /linkedin\.com\/jobs\/view/i.test(j.originalSourceUrl || '')).length,
    logosResolved: (st.logosResolved || 0) + batchLogos,
    stopRequested: false,
    todayDate: todayIst,
    lastRunAt: new Date().toISOString(),
    nextRunAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    status: 'completed',
    logs: [...batchLogs, ...(st.logs || [])].slice(0, 80),
  };

  await saveDiscoveryCheckpoint(CHECKPOINT_KEY, updatedState).catch(() => null);

  return {
    ok: true,
    districtsAttempted: targets.map((t) => `${t.district}, ${t.state}`),
    batch: {
      companies: batchCompanies,
      startups: batchStartups,
      domainsVerified: discoveredDomains.size,
      careersFound: batchCareers,
      newAtsBoards: batchAts,
      logosResolved: batchLogos,
      jobsFound: discoveredJobs.length,
      jobsInserted: jobSave.inserted || 0,
      internships,
      freshers,
    },
    status: await getPrnStatus(),
  };
};
