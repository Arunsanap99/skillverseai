import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { isBrokenWorkdayUrl, officialPosting } from './posting.js';
import { extractEmployerDomainFromUrl, normalizeEmployerDomain } from './branding.service.js';
import { isSafeExternalUrl } from './security.js';
import { isHiringExpired } from './deadline.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIRMED_BOARDS_PATH = path.resolve(__dirname, './ats/confirmedBoards.json');

let cachedBoards = null;

export const getConfirmedAtsBoards = () => {
  if (cachedBoards) return cachedBoards;
  try {
    const raw = JSON.parse(fs.readFileSync(CONFIRMED_BOARDS_PATH, 'utf8'));
    cachedBoards = Array.isArray(raw) ? raw : [];
  } catch {
    cachedBoards = [];
  }
  return cachedBoards;
};

const AGGREGATOR_LISTING_HOSTS = new Set([
  'himalayas.app', 'www.himalayas.app',
  'arbeitnow.com', 'www.arbeitnow.com', 'arbeitnow.co.uk', 'www.arbeitnow.co.uk',
  'arbeitnow.de', 'www.arbeitnow.de', 'arbeitnow.nl', 'www.arbeitnow.nl',
  'arbeitnow.fr', 'www.arbeitnow.fr', 'arbeitnow.ch', 'www.arbeitnow.ch',
  'devsunite.com', 'www.devsunite.com',
  'hiredoor.in', 'www.hiredoor.in', 'hiredoor.io', 'www.hiredoor.io',
  'jobicy.com', 'www.jobicy.com',
  'jobbank.gc.ca', 'www.jobbank.gc.ca',
  'remoteok.com', 'www.remoteok.com',
  'weworkremotely.com', 'www.weworkremotely.com',
  'workingnomads.com', 'www.workingnomads.com',
  'remotive.com', 'www.remotive.com',
  'jobspresso.co', 'www.jobspresso.co',
  'nodesk.co', 'www.nodesk.co',
  'arbetsformedlingen.se', 'www.arbetsformedlingen.se',
  'cutshort.io', 'www.cutshort.io',
  'linkedin.com', 'www.linkedin.com',
  'indeed.com', 'www.indeed.com', 'in.indeed.com',
  'naukri.com', 'www.naukri.com',
  'internshala.com', 'www.internshala.com',
  'unstop.com', 'www.unstop.com',
  'wellfound.com', 'www.wellfound.com',
  'foundit.in', 'www.foundit.in',
  'shine.com', 'www.shine.com',
  'glassdoor.com', 'www.glassdoor.com', 'glassdoor.co.in',
  'adzuna.com', 'www.adzuna.com', 'adzuna.in', 'www.adzuna.in',
  'jooble.org', 'www.jooble.org',
  'themuse.com', 'www.themuse.com',
  'news.ycombinator.com',
]);

const HARD_BLOCKED_HOSTS = /(?:^|\.)(?:localhost|local|internal|example\.(?:com|org|net|invalid))$/i;
const BARE_CAREER_PATH_RE = /^\/(?:en(?:-[a-z]{2})?\/?)?(?:careers?|jobs?|openings?|opportunities|positions|join-us|work-with-us|search)?\/?$/i;
const TRACKING_PARAMS = new Set([
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref', 'fbclid', 'gclid',
]);

const COMPANY_SUFFIX_RE = /\b(?:private|pvt|limited|ltd|incorporated|inc|llc|llp|corp|corporation|technologies|technology|tech|services|solutions|systems|software|labs|lab|group|global|india|holdings|enterprises|studio|studios|digital|analytics|consulting)\b/g;
const TITLE_STOPWORDS = new Set(['a', 'an', 'the', 'and', 'or', 'of', 'for', 'in', 'at', 'to', 'with', 'on', 'by']);

const COMPANY_ALIASES = {
  aws: 'amazon',
  amzn: 'amazon',
  alphabet: 'google',
  msft: 'microsoft',
  fb: 'meta',
  salesforcecom: 'salesforce',
  hpes: 'hewlettpackard',
  tcs: 'tataconsultancy',
  hcltech: 'hcl',
  freechargebiz: 'freecharge',
  gleanwork: 'glean',
  boschg: 'bosch',
};

const LOCATION_SYNONYMS = {
  bengaluru: ['bangalore', 'blr'],
  bangalore: ['bengaluru', 'blr'],
  gurugram: ['gurgaon'],
  gurgaon: ['gurugram'],
  mumbai: ['bombay', 'navi mumbai'],
  delhi: ['new delhi', 'ncr', 'noida', 'gurugram', 'gurgaon'],
};

export const sanitizeListingUrl = (raw = '') => {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const u = new URL(trimmed);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
    if (u.username || u.password || u.port) return '';
    if (!isSafeExternalUrl(u.href)) return '';
    const host = u.hostname.toLowerCase();
    if (!host.includes('.') || HARD_BLOCKED_HOSTS.test(host)) return '';
    if (isBrokenWorkdayUrl(u)) return '';
    if (/[?&](?:redirect|url|target|returnUrl)=/i.test(u.search)) return '';
    for (const k of Array.from(u.searchParams.keys())) {
      if (TRACKING_PARAMS.has(k.toLowerCase())) u.searchParams.delete(k);
    }
    u.hash = '';
    return u.href;
  } catch {
    return '';
  }
};

export const isAggregatorHost = (hostname = '') => {
  const h = String(hostname || '').toLowerCase();
  return AGGREGATOR_LISTING_HOSTS.has(h) || /(?:^|\.)arbeitnow\./i.test(h);
};

export const isSpecificListingUrl = (raw = '') => {
  const clean = sanitizeListingUrl(raw);
  if (!clean) return false;
  try {
    const u = new URL(clean);
    if (BARE_CAREER_PATH_RE.test(u.pathname) && !u.search) return false;
    const segments = u.pathname.split('/').filter(Boolean);
    const hasIdQuery = /[?&](?:gh_jid|jobId|ashby_jid|lever|requisitionId|id)=[^&]+/i.test(u.search);
    return hasIdQuery || segments.length >= 2 || (segments.length === 1 && segments[0].length >= 6);
  } catch {
    return false;
  }
};

const deriveCareersUrlFromPosting = (directUrl = '', company = {}) => {
  if (company?.careersUrl || company?.careerUrl) {
    const existing = sanitizeListingUrl(company.careersUrl || company.careerUrl);
    if (existing) return existing;
  }
  if (!directUrl) return '';
  try {
    const u = new URL(directUrl);
    const host = u.hostname.toLowerCase();
    if (isAggregatorHost(host)) return '';
    if (host.endsWith('greenhouse.io')) {
      const m = /^\/([^/]+)\/jobs\//i.exec(u.pathname);
      if (m) return `${u.origin}/${m[1]}`;
    }
    if (host === 'jobs.lever.co' || host === 'jobs.ashbyhq.com' || host === 'jobs.smartrecruiters.com') {
      const m = /^\/([^/]+)\//i.exec(u.pathname);
      if (m) return `${u.origin}/${m[1]}`;
    }
    if (/\.wd\d+\.myworkdayjobs\.com$/i.test(host)) {
      const m = /^(\/[a-z]{2}-[A-Z]{2})?\/([^/]+)\/job\//i.exec(u.pathname);
      if (m) return `${u.origin}${m[1] || ''}/${m[2]}`;
    }
    return '';
  } catch {
    return '';
  }
};

const VERIFIED_ATS_HOST_RE = /(?:^|\.)(?:boards\.greenhouse\.io|job-boards\.greenhouse\.io|jobs\.lever\.co|jobs\.ashbyhq\.com|myworkdayjobs\.com|jobs\.smartrecruiters\.com|apply\.workable\.com|oraclecloud\.com|successfactors\.com|successfactors\.eu|darwinbox\.in|darwinbox\.com|zohorecruit\.com|zohorecruit\.in|jobs\.recruitee\.com|jobs\.personio\.de|jobs\.personio\.com|breezy\.hr|pinpointhq\.com|applytojob\.com|bamboohr\.com|app\.dover\.com|ats\.rippling\.com|teamtailor\.com|jobvite\.com|icims\.com)$/i;

const verifiedAtsPosting = (raw = '') => {
  const clean = sanitizeListingUrl(raw);
  if (!clean || !isSpecificListingUrl(clean)) return '';
  try {
    const u = new URL(clean);
    if (u.protocol !== 'https:') return '';
    if (isAggregatorHost(u.hostname)) return '';
    if (VERIFIED_ATS_HOST_RE.test(u.hostname)) return clean;
    if (/[?&]gh_jid=\d{5,}/i.test(u.search)) return clean;
    return '';
  } catch {
    return '';
  }
};

/**
 * Normalize all application and employer URL fields while preserving SkillVerse's
 * strict `officialPosting` employer-only invariant on `directApplyUrl` (or an
 * independently validated deep ATS posting URL — never trusting flags alone).
 */
export const resolveNormalizedApplicationUrls = (job = {}, company = {}) => {
  const jobId = String(job.jobId || job.id || '').trim();
  const jobDetailsUrl = jobId ? `/app/recruitment/jobs/${encodeURIComponent(jobId)}` : '';

  const rawSourceCandidates = [job.originalSourceUrl, job.sourceApplyUrl, job.sourceUrl, job.applyUrl];
  let originalSourceUrl = '';
  for (const cand of rawSourceCandidates) {
    const clean = sanitizeListingUrl(cand);
    if (clean && isSpecificListingUrl(clean)) {
      originalSourceUrl = clean;
      break;
    }
  }

  const directApplyUrl = officialPosting(job, company) || verifiedAtsPosting(job.directApplyUrl) || '';
  const companyWebsiteCandidate =
    normalizeEmployerDomain(company?.officialWebsite || company?.officialDomain || company?.domain || job.companyWebsiteUrl || job.officialWebsite || job.companyDomain || '') ||
    extractEmployerDomainFromUrl(directApplyUrl);
  const companyWebsiteUrl = companyWebsiteCandidate ? `https://${companyWebsiteCandidate}` : '';
  const companyCareersUrl = deriveCareersUrlFromPosting(directApplyUrl, company);

  let applyUrl = '';
  let applyUrlKind = 'unavailable';
  if (directApplyUrl) {
    applyUrl = directApplyUrl;
    applyUrlKind = 'direct';
  } else if (originalSourceUrl) {
    applyUrl = originalSourceUrl;
    applyUrlKind = 'listing';
  }

  return {
    originalSourceUrl,
    directApplyUrl,
    companyWebsiteUrl,
    companyCareersUrl,
    jobDetailsUrl,
    applyUrl,
    applyUrlKind,
  };
};

export const normalizeCompanyKey = (value = '') => {
  const base = String(value || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const stripped = base.replace(COMPANY_SUFFIX_RE, ' ').replace(/[^a-z0-9]/g, '');
  const compact = base.replace(/[^a-z0-9]/g, '');
  const key = stripped.length >= 2 ? stripped : compact;
  return COMPANY_ALIASES[key] || key;
};

const tokenizeTitle = (title = '') =>
  String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !TITLE_STOPWORDS.has(w));

const locationsCompatible = (a = '', b = '') => {
  const la = String(a || '').toLowerCase().trim();
  const lb = String(b || '').toLowerCase().trim();
  if (!la || !lb || /remote|global|worldwide|anywhere/i.test(la) || /remote|global|worldwide|anywhere/i.test(lb)) {
    return true;
  }
  if (la.includes(lb) || lb.includes(la)) return true;
  for (const [key, syns] of Object.entries(LOCATION_SYNONYMS)) {
    const aHas = la.includes(key) || syns.some((s) => la.includes(s));
    const bHas = lb.includes(key) || syns.some((s) => lb.includes(s));
    if (aHas && bHas) return true;
  }
  return false;
};

/**
 * Index verified direct employer/ATS jobs by normalized company key for O(1) lookup.
 */
export const buildVerifiedVacancyIndex = (verifiedJobs = []) => {
  const index = new Map();
  for (const job of verifiedJobs) {
    const directUrl = officialPosting(job);
    if (!directUrl) continue;
    const key = normalizeCompanyKey(job.companyName || job.companyId);
    if (!key) continue;
    if (!index.has(key)) index.set(key, []);
    const tokens = tokenizeTitle(job.title);
    index.get(key).push({
      ...job,
      _directUrl: directUrl,
      _titleLower: String(job.title || '').trim().toLowerCase(),
      _tokens: tokens,
      _tokenSet: new Set(tokens),
      _locLower: String(job.location || '').toLowerCase().trim(),
    });
  }
  return index;
};

/**
 * Match an aggregator/discovery lead against verified official ATS vacancies strictly by
 * normalized employer key (exact match — never ambiguous substring!), requisition ID or title overlap, and location compatibility.
 */
export const matchLeadToVerifiedVacancy = (lead = {}, vacancyIndex = new Map()) => {
  const companyKey = normalizeCompanyKey(lead.companyName || lead.companyId);
  if (!companyKey || companyKey.length < 2) return null;
  const bucket = vacancyIndex.get(companyKey);
  if (!bucket || bucket.length === 0) return null;

  const leadReq = String(lead.atsRequisitionId || '').trim();
  const leadTitleLower = String(lead.title || '').trim().toLowerCase();
  const leadTokens = tokenizeTitle(lead.title);
  if (leadTokens.length === 0 && !leadReq) return null;

  let best = null;
  for (const cand of bucket) {
    if (leadReq && cand.atsRequisitionId && String(cand.atsRequisitionId).trim() === leadReq) {
      return {
        matched: true,
        directApplyUrl: cand._directUrl,
        confidence: 1.0,
        reason: 'exact_company_and_requisition_id',
        matchedJobId: cand.jobId || cand.id || '',
      };
    }
    const exactTitle = leadTitleLower && cand._titleLower === leadTitleLower;
    if (exactTitle && locationsCompatible(lead.location, cand._locLower ?? cand.location)) {
      return {
        matched: true,
        directApplyUrl: cand._directUrl,
        confidence: 0.96,
        reason: 'exact_company_title_location',
        matchedJobId: cand.jobId || cand.id || '',
      };
    }
    const cTokenSet = cand._tokenSet || new Set(cand._tokens || tokenizeTitle(cand.title));
    if (cTokenSet.size === 0) continue;
    let overlap = 0;
    for (const t of leadTokens) if (cTokenSet.has(t)) overlap += 1;
    if (overlap === 0) continue;
    const union = leadTokens.length + cTokenSet.size - overlap;
    const jaccard = union > 0 ? overlap / union : 0;
    const coverage = overlap / Math.max(leadTokens.length, 1);
    const score = Math.max(jaccard, coverage * 0.85);
    if (score < 0.78 || (best && score <= best.confidence)) continue;
    if (!locationsCompatible(lead.location, cand._locLower ?? cand.location)) continue;
    best = {
      matched: true,
      directApplyUrl: cand._directUrl,
      confidence: Number(score.toFixed(3)),
      reason: 'high_confidence_title_location',
      matchedJobId: cand.jobId || cand.id || '',
    };
  }
  return best;
};

/**
 * Shadow-mode vacancy classifier. Never relies on HTTP 200 or hostname alone as proof of an active vacancy.
 */
export const classifyVacancyShadow = (job = {}, company = {}, { atsUrlSet = null, atsFeedSources = null } = {}) => {
  const nowIso = new Date().toISOString();
  const status = String(job.status || '').toLowerCase();
  if (status === 'closed' || status === 'archived' || status === 'deleted') {
    return {
      shadowVacancyStatus: 'closed',
      vacancyVerifiedAt: job.vacancyVerifiedAt || null,
      vacancyVerificationEvidence: { method: 'catalog_status', status: 'closed', reason: `status_${status}`, checkedAt: nowIso },
    };
  }
  if (status === 'expired' || isHiringExpired(job)) {
    return {
      shadowVacancyStatus: 'expired',
      vacancyVerifiedAt: job.vacancyVerifiedAt || null,
      vacancyVerificationEvidence: { method: 'deadline_check', status: 'expired', reason: 'deadline_passed', checkedAt: nowIso },
    };
  }

  const urls = resolveNormalizedApplicationUrls(job, company);
  if (urls.applyUrlKind === 'unavailable') {
    return {
      shadowVacancyStatus: 'invalid',
      vacancyVerifiedAt: null,
      vacancyVerificationEvidence: { method: 'url_validation', status: 'invalid', reason: 'no_safe_specific_posting_url', checkedAt: nowIso },
    };
  }

  if (atsUrlSet && urls.directApplyUrl) {
    if (atsUrlSet.has(urls.directApplyUrl.toLowerCase())) {
      return {
        shadowVacancyStatus: 'active',
        vacancyVerifiedAt: nowIso,
        vacancyVerificationEvidence: { method: 'ats_api_feed', status: 'active', reason: 'present_in_live_ats_feed', checkedAt: nowIso },
      };
    }
    if (atsFeedSources && atsFeedSources.has(String(job.companyId || '').toLowerCase())) {
      return {
        shadowVacancyStatus: 'closed',
        vacancyVerifiedAt: nowIso,
        vacancyVerificationEvidence: { method: 'ats_api_feed', status: 'closed', reason: 'absent_from_live_ats_feed', checkedAt: nowIso },
      };
    }
  }

  // Only treat authoritative ATS ingestion metadata (with verified recent timestamp) as active evidence
  const src = String(job.source || '').toLowerCase();
  const isAtsSource = new Set(['greenhouse', 'lever', 'ashby', 'workable', 'smartrecruiters', 'workday', 'recruitee', 'personio', 'breezy', 'pinpoint', 'jazzhr', 'bamboohr', 'dover', 'rippling', 'teamtailor']).has(src);
  const lastSeenMs = job.lastSeenAt ? Date.parse(job.lastSeenAt) : NaN;
  const freshDays = Number.isNaN(lastSeenMs) ? Infinity : (Date.now() - lastSeenMs) / 86400000;

  if (isAtsSource && urls.directApplyUrl && freshDays <= 3) {
    return {
      shadowVacancyStatus: 'active',
      vacancyVerifiedAt: job.vacancyVerifiedAt || job.lastSeenAt || nowIso,
      vacancyVerificationEvidence: { method: 'recent_ats_sync', status: 'active', reason: `seen_${freshDays.toFixed(1)}d_ago_on_${src}`, checkedAt: nowIso },
    };
  }

  return {
    shadowVacancyStatus: 'unverified',
    vacancyVerifiedAt: null,
    vacancyVerificationEvidence: {
      method: 'shadow_audit',
      status: 'unverified',
      reason: urls.directApplyUrl ? (freshDays > 3 ? 'stale_ats_sync_needs_rescan' : 'missing_live_feed_confirmation') : 'listing_fallback_only',
      checkedAt: nowIso,
    },
  };
};
