import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { normalizeEmployerDomain, resolveCompanyBranding, sanitizeCompanyLogoUrl } from './branding.service.js';
import { discoverOfficialHrContacts } from './companyContactDiscovery.service.js';
import { evaluateJobEligibility } from './jobEligibility.service.js';
import { detectAtsFromUrl } from './ats/index.js';
import { classifyApplicationUrl } from './directApplyResolver.service.js';
import { isSafeExternalUrl } from './security.js';
import { extractUrlContent, runSearchProviders } from '../deepResearchProviders.service.js';
import { runWithBrowserContext } from './browserManager.service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENRICH_CHECKPOINT_PATH = path.resolve(__dirname, '../../data/enrichment_checkpoint.json');

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'pvt', 'ltd', 'inc', 'llc', 'corp', 'india',
  'private', 'limited', 'technologies', 'technology', 'solutions', 'systems',
  'software', 'services', 'group', 'global', 'ai', 'labs',
]);

const NON_OFFICIAL_DOMAIN_RE = /(?:^|\.)(?:wikipedia\.org|crunchbase\.com|pitchbook\.com|bloomberg\.com|zoominfo\.com|apollo\.io|rocketreach\.co|signalhire\.com|bebee\.com|ambitionbox\.com|tracxn\.com|zaubacorp\.com|tofler\.in|instafinancials\.com|yourstory\.com|economictimes\.indiatimes\.com|youtube\.com|github\.com|reddit\.com|quora\.com|medium\.com|facebook\.com|twitter\.com|x\.com|instagram\.com|linkedin\.com|glassdoor\.com|indeed\.com|naukri\.com|devsunite\.com|hiredoor\.in|play\.google\.com|apps\.apple\.com)$/i;

const tokenize = (str = '') =>
  String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));

const hasCompanyMatch = (companyName, candidateUrl, candidateTitle) => {
  const tokens = tokenize(companyName);
  if (!tokens.length) return false;
  const hay = `${candidateUrl} ${candidateTitle}`.toLowerCase().replace(/[^a-z0-9]+/g, ' ');
  return tokens.every((t) => hay.includes(t)) || (tokens.length >= 2 && tokens.filter((t) => hay.includes(t)).length >= Math.ceil(tokens.length * 0.7));
};

const hasTitleMatch = (jobTitle, candidateTitle, candidateUrl) => {
  const titleTokens = tokenize(jobTitle).filter((t) => !['senior', 'junior', 'lead', 'staff', 'intern', 'fresher'].includes(t));
  if (!titleTokens.length) return false;
  const hay = `${candidateTitle} ${candidateUrl}`.toLowerCase();
  const hits = titleTokens.filter((t) => hay.includes(t)).length;
  return hits >= Math.min(2, titleTokens.length) && hits / titleTokens.length >= 0.5;
};

let firecrawlCooldownUntil = 0;
let jinaCooldownUntil = 0;
const domainCache = new Map();

export const readEnrichmentCheckpoint = () => {
  try {
    if (!fs.existsSync(ENRICH_CHECKPOINT_PATH)) return { processedJobIds: [], updatedAt: '' };
    const data = JSON.parse(fs.readFileSync(ENRICH_CHECKPOINT_PATH, 'utf8'));
    return { processedJobIds: Array.isArray(data?.processedJobIds) ? data.processedJobIds : [], updatedAt: data?.updatedAt || '' };
  } catch {
    return { processedJobIds: [], updatedAt: '' };
  }
};

const writeEnrichmentCheckpoint = (processedSet) => {
  fs.mkdirSync(path.dirname(ENRICH_CHECKPOINT_PATH), { recursive: true });
  fs.writeFileSync(
    ENRICH_CHECKPOINT_PATH,
    JSON.stringify({ processedJobIds: Array.from(processedSet).slice(-5000), updatedAt: new Date().toISOString() }, null, 2),
    'utf8'
  );
};

async function searchWebCandidates(query, limit = 5) {
  // 1. Firecrawl v2 search (existing key)
  const fcKey = env.FIRECRAWL_API_KEY || process.env.FIRECRAWL_API_KEY || '';
  if (fcKey && Date.now() >= firecrawlCooldownUntil) {
    try {
      const res = await fetch('https://api.firecrawl.dev/v2/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${fcKey.trim()}`,
        },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({ query, limit }),
      });
      if (res.status === 429) firecrawlCooldownUntil = Date.now() + 10 * 60 * 1000;
      else if (res.status === 401 || res.status === 402 || res.status === 403) firecrawlCooldownUntil = Date.now() + 30 * 60 * 1000;
      if (res.ok) {
        const data = await res.json();
        const web = Array.isArray(data?.data?.web) ? data.data.web : [];
        return web.map((w) => ({ url: w.url || '', title: w.title || '' })).filter((x) => x.url);
      }
    } catch {
      firecrawlCooldownUntil = Date.now() + 2 * 60 * 1000;
    }
  }

  // 2. Jina search fallback (existing key)
  const jinaKey = env.JINA_API_KEY || process.env.JINA_API_KEY || '';
  if (jinaKey && Date.now() >= jinaCooldownUntil) {
    try {
      const res = await fetch(`https://s.jina.ai/?q=${encodeURIComponent(query)}`, {
        headers: {
          Authorization: `Bearer ${jinaKey.trim()}`,
          Accept: 'application/json',
          'X-Respond-With': 'no-content',
        },
        signal: AbortSignal.timeout(15000),
      });
      if (res.status === 429) jinaCooldownUntil = Date.now() + 10 * 60 * 1000;
      else if (res.status === 401 || res.status === 402 || res.status === 403) jinaCooldownUntil = Date.now() + 30 * 60 * 1000;
      if (res.ok) {
        const data = await res.json();
        const items = Array.isArray(data?.data) ? data.data : [];
        return items.slice(0, limit).map((i) => ({ url: i.url || '', title: i.title || '' })).filter((x) => x.url);
      }
    } catch {
      jinaCooldownUntil = Date.now() + 2 * 60 * 1000;
    }
  }

  // 3. Shared Deep Research search fallback (Exa -> Tavily -> Gemini Grounding)
  try {
    const deepResults = await runSearchProviders(query, { mode: 'quick', limit, maxProviders: 3 });
    if (Array.isArray(deepResults) && deepResults.length > 0) {
      return deepResults
        .map((r) => ({ url: r.url || '', title: r.title || '' }))
        .filter((x) => x.url)
        .slice(0, limit);
    }
  } catch {
    // non-fatal
  }

  return [];
}

/**
 * Reuse Deep Research extraction pipeline (Firecrawl v2 /scrape -> Jina Reader r.jina.ai
 * -> Direct safe HTTP -> Gemini URL Context) with Playwright Browser Manager as the
 * JS-rendered fallback for permitted public pages. Never bypasses 429/login/CAPTCHA.
 */
export const verifyVacancyViaDeepExtract = async (url = '', { useBrowserFallback = false } = {}) => {
  if (!url || !isSafeExternalUrl(url)) return { reachable: false, active: false, extractor: '', title: '', text: '' };

  let extracted = await extractUrlContent(url, { maxChars: 4000 }).catch(() => null);

  if (!extracted && useBrowserFallback) {
    try {
      extracted = await runWithBrowserContext({
        sourceId: 'direct_url_verify',
        persistSession: false,
        maxRetries: 0,
        fn: async (context) => {
          const page = await context.newPage();
          const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => null);
          const status = resp?.status() || 0;
          if (!resp || status === 429 || status === 401 || status === 403 || !resp.ok()) {
            return null;
          }
          await page.waitForTimeout(1500);
          const bodyText = await page.evaluate(() => (document.body?.innerText || '').slice(0, 4000)).catch(() => '');
          if (/captcha|turnstile|recaptcha|hcaptcha|verify you are human|sign in to continue/i.test(bodyText)) {
            return null;
          }
          const title = await page.title().catch(() => '');
          return bodyText.length > 80 ? { url: page.url(), title, text: bodyText, extractor: 'Playwright BrowserManager' } : null;
        },
      });
    } catch {
      extracted = null;
    }
  }

  if (!extracted || !extracted.text) {
    return { reachable: false, active: false, extractor: '', title: '', text: '' };
  }

  const looksExpired = /\b(no longer available|job (?:has )?expired|position (?:has been )?filled|closed|no longer accepting applications|page not found|404)\b/i.test(
    extracted.text
  );
  const hasApplySignal = /\b(apply\s+now|submit\s+application|easy\s+apply|apply\s+for\s+this\s+(?:job|role|position)|application\s+form)\b/i.test(
    extracted.text
  );

  return {
    reachable: true,
    active: !looksExpired && hasApplySignal,
    looksExpired,
    hasApplySignal,
    extractor: extracted.extractor || 'deep_research',
    title: extracted.title || '',
    text: extracted.text.slice(0, 1200),
  };
};

/**
 * Discover an official employer domain via permitted search providers (never aggregator/social sites).
 */
export const discoverOfficialCompanyDomain = async (companyName = '') => {
  const cleanName = String(companyName || '').trim();
  const cacheKey = cleanName.toLowerCase();
  if (!cleanName || cleanName.length < 2) return '';
  if (domainCache.has(cacheKey)) return domainCache.get(cacheKey);

  const candidates = await searchWebCandidates(`"${cleanName}" official website`, 5);
  for (const c of candidates) {
    if (!isSafeExternalUrl(c.url)) continue;
    let host = '';
    try {
      host = new URL(c.url).hostname.toLowerCase().replace(/^www\./, '');
    } catch {
      continue;
    }
    if (!host || NON_OFFICIAL_DOMAIN_RE.test(host)) continue;
    const normalized = normalizeEmployerDomain(host);
    if (!normalized || NON_OFFICIAL_DOMAIN_RE.test(normalized)) continue;
    const tokens = tokenize(cleanName);
    const label = normalized.split('.')[0].replace(/[^a-z0-9]/g, '');
    const match =
      tokens.some((t) => label.includes(t) || t.includes(label)) ||
      hasCompanyMatch(cleanName, c.url, c.title);
    if (!match) continue;
    domainCache.set(cacheKey, normalized);
    return normalized;
  }

  domainCache.set(cacheKey, '');
  return '';
};

const INTERN_RE = /\b(intern|internship|apprentice|trainee|co[\s-]?op)\b/i;
const SENIOR_RE = /\b(senior|sr\.?|staff|principal|lead|manager|director|architect|head|vp|ii|iii|iv|l[4-7])\b/i;
const JUNIOR_ENTRY_RE = /\b(junior|jr\.?|fresher|entry[\s-]?level|graduate|new\s+grad|intern|internship|trainee)\b/i;
const SDET_QA_RE = /\b(sdet|in\s+test|qa|quality\s+assurance|test\s+engineer|testing|automation\s+test)\b/i;
const FRONTEND_RE = /\b(front[\s-]?end|ui\s+developer|react\s+developer|angular\s+developer|vue\s+developer)\b/i;
const BACKEND_RE = /\b(back[\s-]?end|server[\s-]?side|api\s+developer|node\.?js\s+backend)\b/i;
const FULLSTACK_RE = /\b(full[\s-]?stack)\b/i;

/**
 * Strict exact-vacancy title matching gate.
 * Rejects Intern vs Experienced, SDE vs SDET/QA, Frontend vs Backend, and low-overlap titles.
 */
export const isExactVacancyMatch = (requestedTitle = '', authoritativeTitle = '') => {
  const req = String(requestedTitle || '').trim();
  const auth = String(authoritativeTitle || '').trim();
  if (!req || !auth) return { match: false, reason: 'missing_title' };

  const reqIntern = INTERN_RE.test(req);
  const authIntern = INTERN_RE.test(auth);
  if (reqIntern !== authIntern) {
    return { match: false, reason: 'seniority_mismatch_intern_vs_non_intern' };
  }

  const reqSenior = SENIOR_RE.test(req);
  const authSenior = SENIOR_RE.test(auth);
  const reqJunior = JUNIOR_ENTRY_RE.test(req);
  const authJunior = JUNIOR_ENTRY_RE.test(auth);
  if ((reqJunior && authSenior) || (reqSenior && authJunior)) {
    return { match: false, reason: 'seniority_mismatch' };
  }

  const reqSdet = SDET_QA_RE.test(req);
  const authSdet = SDET_QA_RE.test(auth);
  if (reqSdet !== authSdet) {
    return { match: false, reason: 'role_mismatch_sde_vs_sdet' };
  }

  if (!FULLSTACK_RE.test(req) && !FULLSTACK_RE.test(auth)) {
    const reqFe = FRONTEND_RE.test(req);
    const authFe = FRONTEND_RE.test(auth);
    const reqBe = BACKEND_RE.test(req);
    const authBe = BACKEND_RE.test(auth);
    if ((reqFe && authBe && !authFe) || (reqBe && authFe && !authBe)) {
      return { match: false, reason: 'role_mismatch_frontend_vs_backend' };
    }
  }

  const reqTokens = new Set(tokenize(req));
  const authTokens = new Set(tokenize(auth));
  if (!reqTokens.size || !authTokens.size) return { match: false, reason: 'insufficient_title_tokens' };
  let hits = 0;
  for (const t of reqTokens) {
    if (authTokens.has(t)) hits += 1;
  }
  const recall = hits / reqTokens.size;
  if (recall < 0.65) {
    return { match: false, reason: `low_title_overlap_${recall.toFixed(2)}` };
  }
  return { match: true, reason: 'exact_vacancy_match' };
};

export const fetchAuthoritativeAtsPosting = async (atsUrl = '') => {
  if (!atsUrl || !isSafeExternalUrl(atsUrl)) return null;
  try {
    const u = new URL(atsUrl);
    if (/(?:^|\.)(?:boards|job-boards)\.greenhouse\.io$/i.test(u.hostname)) {
      const m = /^\/([^/]+)\/jobs\/(\d+)/i.exec(u.pathname);
      if (m) {
        const apiRes = await fetch(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(m[1])}/jobs/${encodeURIComponent(m[2])}`, {
          signal: AbortSignal.timeout(8000),
          headers: { 'User-Agent': 'SkillVerseAI-LocationVerifier/1.0' },
        });
        if (apiRes.ok) {
          const data = await apiRes.json().catch(() => null);
          return {
            title: String(data?.title || '').trim(),
            location: String(data?.location?.name || '').trim(),
            requisitionId: String(data?.requisition_id || data?.id || m[2]).trim(),
            source: 'greenhouse_api',
          };
        }
      }
    }
    if (/(?:^|\.)jobs\.lever\.co$/i.test(u.hostname)) {
      const m = /^\/([^/]+)\/([a-f0-9-]{20,})/i.exec(u.pathname);
      if (m) {
        const apiRes = await fetch(`https://api.lever.co/v0/postings/${encodeURIComponent(m[1])}/${encodeURIComponent(m[2])}`, {
          signal: AbortSignal.timeout(8000),
          headers: { 'User-Agent': 'SkillVerseAI-LocationVerifier/1.0' },
        });
        if (apiRes.ok) {
          const data = await apiRes.json().catch(() => null);
          return {
            title: String(data?.text || '').trim(),
            location: String(data?.categories?.location || '').trim(),
            requisitionId: String(data?.id || m[2]).trim(),
            source: 'lever_api',
          };
        }
      }
    }
    return null;
  } catch {
    return null;
  }
};

export const fetchAuthoritativeAtsLocation = async (atsUrl = '') => {
  const posting = await fetchAuthoritativeAtsPosting(atsUrl);
  return posting?.location || '';
};

/**
 * Attempt to find a verified direct ATS / employer job posting URL for an unresolved job.
 * Strictly validates company, title, ATS/employer host, and SSRF safety.
 * Never fabricates URLs.
 */
export const discoverDirectAtsUrl = async (job = {}) => {
  const company = String(job.companyName || '').trim();
  const title = String(job.title || '').trim();
  if (!company || !title || company.length < 2 || title.length < 3) return null;

  const atsQuery = `"${company}" "${title}" (site:boards.greenhouse.io OR site:job-boards.greenhouse.io OR site:jobs.lever.co OR site:jobs.ashbyhq.com OR site:myworkdayjobs.com OR site:apply.workable.com OR site:oraclecloud.com OR site:successfactors.com OR site:jobs.smartrecruiters.com OR site:darwinbox.in OR site:zohorecruit.in OR site:icims.com OR site:bamboohr.com)`;
  const candidates = await searchWebCandidates(atsQuery, 6);

  for (const c of candidates) {
    const upgradedUrl = c.url.replace(/^http:\/\//i, 'https://');
    if (!isSafeExternalUrl(upgradedUrl)) continue;
    const ats = detectAtsFromUrl(upgradedUrl);
    const kind = classifyApplicationUrl(upgradedUrl, job.companyDomain || job.officialDomain || '');
    if (!ats && kind !== 'direct_employer') continue;
    if (kind === 'aggregator_source') continue;
    if (!hasCompanyMatch(company, upgradedUrl, c.title)) continue;
    if (!hasTitleMatch(title, c.title, upgradedUrl)) continue;

    // Fetch authoritative ATS posting whenever supported and verify EXACT title/seniority/role match
    const auth = await fetchAuthoritativeAtsPosting(upgradedUrl);
    const titleToVerify = auth?.title || c.title;
    const exactCheck = isExactVacancyMatch(title, titleToVerify);
    if (!exactCheck.match) {
      logger.info({ company, requestedTitle: title, authoritativeTitle: titleToVerify, reason: exactCheck.reason, url: upgradedUrl }, '[DirectUrlDiscovery] Rejected mismatched ATS vacancy');
      continue;
    }
    // For Workday/Zoho URLs without a JSON API, reject clear overseas city/region slugs
    if (!auth && /\/job\/(?:praha|prague|london|berlin|munich|paris|toronto|austin|houston|new[-_ ]york|san[-_ ]francisco|seattle|boston|chicago|dallas|ca---remote)\//i.test(upgradedUrl)) {
      logger.info({ company, requestedTitle: title, reason: 'overseas_url_slug', url: upgradedUrl }, '[DirectUrlDiscovery] Rejected overseas ATS URL slug');
      continue;
    }
    // For URLs with a readable slug after /job/, verify exact seniority & role match against the slug too
    const slugMatch = /\/job\/(?:[^/]+\/)?([^/?]+)/i.exec(upgradedUrl);
    if (!auth && slugMatch) {
      const slugTitle = decodeURIComponent(slugMatch[1]).replace(/[-_]+/g, ' ').replace(/\b(?:r|jr|req)?\d{4,}\b/gi, '').trim();
      const slugCheck = isExactVacancyMatch(title, slugTitle);
      if (!slugCheck.match && slugCheck.reason.startsWith('seniority_mismatch')) {
        logger.info({ company, requestedTitle: title, slugTitle, reason: slugCheck.reason, url: upgradedUrl }, '[DirectUrlDiscovery] Rejected mismatched ATS URL slug seniority');
        continue;
      }
    }

    return {
      directApplyUrl: upgradedUrl,
      applyUrl: upgradedUrl,
      originalApplyUrl: upgradedUrl,
      applyUrlKind: 'direct',
      applicationType: ats ? 'ats_board' : 'direct_employer',
      applyUrlVerifiedAt: new Date().toISOString(),
      directResolutionMethod: 'search_ats_match',
      authoritativeTitle: auth?.title || '',
      authoritativeLocation: auth?.location || '',
      requisitionId: auth?.requisitionId || '',
    };
  }
  return null;
};

/**
 * Batch-enrich unresolved jobs with verified direct ATS URLs, official company domains,
 * and verified company logos. Deduplicates domain & logo lookups per company and
 * records processed job IDs in a persistent checkpoint to avoid repeating completed work.
 */
export const enrichUnresolvedJobs = async (
  jobs = [],
  { maxDirectLookups = 25, maxLogoLookups = 40, useCheckpoint = false, onLog = null } = {}
) => {
  const log = (msg) => {
    if (typeof onLog === 'function') onLog(msg);
  };
  const cp = useCheckpoint ? readEnrichmentCheckpoint() : { processedJobIds: [] };
  const processedSet = new Set(cp.processedJobIds);

  let directResolved = 0;
  let directAttempted = 0;
  let logosResolved = 0;
  let logosAttempted = 0;
  let domainsDiscovered = 0;
  let hrEmailsResolved = 0;
  let hrPhonesResolved = 0;
  let nonTechRejected = 0;
  let locationExcluded = 0;
  const failures = [];
  const brandCache = new Map();
  const contactDomainCache = new Map();

  const updated = [];
  for (const raw of jobs) {
    let job = { ...raw };
    const elig = evaluateJobEligibility(job);
    job = {
      ...job,
      indiaEligible: elig.indiaEligible,
      indiaPriority: elig.indiaPriority,
      indiaRank: elig.indiaRank,
      locationReason: elig.locationReason,
      isTechJob: elig.isTechJob,
      techReason: elig.techReason,
    };
    if (!elig.isTechJob) nonTechRejected += 1;
    if (!elig.indiaEligible) locationExcluded += 1;

    const id = job.jobId || job.id || job.originalSourceUrl || '';
    if (useCheckpoint && id && processedSet.has(id) && job.logoUrl && job.directApplyUrl) {
      updated.push(job);
      continue;
    }

    // 1. Direct ATS URL lookup for unresolved postings
    if (!job.directApplyUrl && directAttempted < maxDirectLookups) {
      directAttempted += 1;
      const found = await discoverDirectAtsUrl(job).catch(() => null);
      if (found) {
        job = { ...job, ...found };
        directResolved += 1;
        log(`[DirectURL] Resolved ${job.companyName} — ${job.title} -> ${found.directApplyUrl}`);
      }
    }

    // 2. Company domain discovery + logo backfill (deduplicated by company)
    const cleanExistingLogo = sanitizeCompanyLogoUrl(job.logoUrl || '');
    const companyKey = String(job.companyName || '').trim().toLowerCase();
    if (!cleanExistingLogo && companyKey && logosAttempted < maxLogoLookups) {
      let brand = brandCache.get(companyKey);
      if (!brand) {
        logosAttempted += 1;
        let domain = job.companyDomain || job.officialDomain || '';
        if (!domain) {
          domain = await discoverOfficialCompanyDomain(job.companyName).catch(() => '');
          if (domain) domainsDiscovered += 1;
        }
        if (!domain) {
          brand = { logoUrl: '', domain: '', failureReason: 'official_domain_not_found' };
        } else {
          const resolved = await resolveCompanyBranding({
            name: job.companyName,
            domain,
            officialWebsite: job.officialWebsite || `https://${domain}`,
            careersUrl: job.careersUrl || '',
            applyUrl: job.directApplyUrl || '',
          }).catch(() => null);
          brand = resolved?.logoUrl
            ? resolved
            : { logoUrl: '', domain, failureReason: 'no_verified_logo_for_domain' };
        }
        brandCache.set(companyKey, brand);
        if (!brand.logoUrl) {
          failures.push({ company: job.companyName, domain: brand.domain || '', reason: brand.failureReason });
        }
      }
      if (brand?.logoUrl) {
        job.logoUrl = sanitizeCompanyLogoUrl(brand.logoUrl);
        if (job.logoUrl) {
          logosResolved += 1;
          job.companyDomain = job.companyDomain || brand.domain || '';
          job.officialWebsite = job.officialWebsite || (brand.domain ? `https://${brand.domain}` : '');
          job.primaryColor = job.primaryColor || brand.primaryColor || '';
          job.brandingSource = brand.brandingSource || '';
        }
      } else if (brand?.domain && !job.companyDomain) {
        job.companyDomain = brand.domain;
      }
    }

    // 3. Official HR contact discovery (deduplicated per verified employer domain)
    const verifiedDomain = job.companyDomain || job.officialDomain || '';
    if (verifiedDomain) {
      let contacts = contactDomainCache.get(verifiedDomain);
      if (!contacts) {
        contacts = await discoverOfficialHrContacts({
          domain: verifiedDomain,
          officialWebsite: job.officialWebsite || `https://${verifiedDomain}`,
          careersUrl: job.careersUrl || '',
        }).catch(() => ({ hrEmail: '', hrPhone: '', generalEmail: '', generalPhone: '', contactSourceUrl: '', contactVerifiedAt: '', contactType: '', contactEvidence: '' }));
        contactDomainCache.set(verifiedDomain, contacts);
      }
      // Always replace stale/unverified HR fields with strictly evidence-backed results
      job.hrEmail = contacts.hrEmail || '';
      job.hrPhone = contacts.hrPhone || '';
      job.generalEmail = contacts.generalEmail || '';
      job.generalPhone = contacts.generalPhone || '';
      job.contactSourceUrl = contacts.contactSourceUrl || '';
      job.contactVerifiedAt = contacts.contactVerifiedAt || '';
      job.contactType = contacts.contactType || '';
      job.contactEvidence = contacts.contactEvidence || '';
      if (contacts.hrEmail) hrEmailsResolved += 1;
      if (contacts.hrPhone) hrPhonesResolved += 1;
    }

    // 4. Re-verify authoritative ATS location when a direct ATS posting URL exists
    if (job.directApplyUrl) {
      const authLoc = await fetchAuthoritativeAtsLocation(job.directApplyUrl);
      if (authLoc) {
        job.authoritativeLocation = authLoc;
        const reElig = evaluateJobEligibility(job);
        job.indiaEligible = reElig.indiaEligible;
        job.indiaPriority = reElig.indiaPriority;
        job.indiaRank = reElig.indiaRank;
        job.locationReason = reElig.locationReason;
      }
    }

    if (useCheckpoint && id) processedSet.add(id);
    updated.push(job);
  }

  if (useCheckpoint) writeEnrichmentCheckpoint(processedSet);

  logger.info(
    { total: jobs.length, directAttempted, directResolved, logosAttempted, domainsDiscovered, logosResolved },
    '[DirectUrlDiscovery] Enrichment batch completed'
  );
  return {
    jobs: updated,
    stats: {
      directAttempted,
      directResolved,
      logosAttempted,
      domainsDiscovered,
      logosResolved,
      hrEmailsResolved,
      hrPhonesResolved,
      nonTechRejected,
      locationExcluded,
      failedLogos: failures.slice(0, 20),
    },
  };
};
