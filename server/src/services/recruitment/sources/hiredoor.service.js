import { isPlaywrightBrowserAvailable, runWithBrowserContext } from '../browserManager.service.js';
import { verifyAndEnrichCompany } from '../companyVerification.service.js';
import { extractEmployerDomainFromUrl, normalizeEmployerDomain, sanitizeCompanyLogoUrl } from '../branding.service.js';
import { buildVerifiedVacancyIndex, isSpecificListingUrl, matchLeadToVerifiedVacancy, sanitizeListingUrl } from '../directApply.service.js';
import { isBrokenWorkdayUrl } from '../posting.js';
import { getRawScraperCredentials, listAllCompaniesRaw, listAllJobsRaw, upsertCompany, upsertJobsBatch } from '../recruitmentDb.service.js';
import { normalizeAtsJob } from '../ats/atsBase.js';
import { isSafeExternalUrl, makeCompanyId } from '../security.js';
import { logger } from '../../../config/logger.js';

export function resolveOfficialApplyUrlFromAtsJobs(hdJob, atsJobs = [], vacancyIndex = null) {
  if (!hdJob?.companyName && !hdJob?.companyId) return '';
  const idx = vacancyIndex || buildVerifiedVacancyIndex(atsJobs);
  const matched = matchLeadToVerifiedVacancy(hdJob, idx);
  return matched?.matched ? matched.directApplyUrl : '';
}

const CATEGORY_SLUGS = new Set([
  'remote',
  'freshers',
  'internships',
  'bangalore',
  'hyderabad',
  'delhi',
  'noida',
  'pune',
  'mumbai',
  'chennai',
  'work-from-home-for-freshers',
]);

function parseRelativePostedAt(text = '') {
  const m = String(text).match(/(\d+)\s*([mhdw])\s*ago/i);
  if (!m) return new Date().toISOString();
  const n = Number(m[1]) || 0;
  const unit = m[2].toLowerCase();
  const mult = unit === 'm' ? 60000 : unit === 'h' ? 3600000 : unit === 'd' ? 86400000 : 7 * 86400000;
  return new Date(Date.now() - n * mult).toISOString();
}

function parseHireDoorCard(href, rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && l.length > 1);

  if (lines.length < 3) return null;

  // HireDoor card structure:
  // Line 0: Company name (e.g., "Target")
  // Line 1: Posted time (e.g., "9h ago")
  // Line 2: Job title (e.g., "Apprentice – Technology")
  // Line 3+: Employment type, work mode, experience, premium tag, salary, location, "Apply now"
  
  const POSTED_RE = /\b(?:\d+\s*[mhdw]\s*ago|today|yesterday|just now)\b/i;
  const isTechLatestLayout = POSTED_RE.test(lines[1] || '');

  const companyName = isTechLatestLayout ? lines[0] : lines[1];
  const title = isTechLatestLayout ? lines[2] : lines[0];
  const postedLine = isTechLatestLayout
    ? lines[1]
    : lines.find((l) => POSTED_RE.test(l)) || '';

  if (!title || !companyName || /create your account|sign in|log in/i.test(title)) return null;

  const joined = lines.join(' · ');
  const lower = joined.toLowerCase();
  const employmentType = lower.includes('internship') ? 'internship' : lower.includes('contract') ? 'contract' : 'full-time';
  const workMode = lower.includes('remote') ? 'remote' : lower.includes('hybrid') ? 'hybrid' : 'onsite';
  const experienceLevel =
    lower.includes('internship') ? 'internship' : lower.includes('fresher') || lower.includes('0–1') || lower.includes('0-1') ? 'fresher' : lower.includes('1–3') || lower.includes('1-3') ? 'junior' : 'experienced';

  const salaryLine = lines.find((l) => /₹|\$|lpa|\/month|not disclosed/i.test(l)) || '';

  // Non-tech cards place location directly at lines[2]; latest-jobs cards place it near the end
  let location = 'India';
  if (!isTechLatestLayout && lines[2] && !POSTED_RE.test(lines[2]) && !/^(?:salary|internship|full[- ]?time|on[- ]?site|remote|hybrid)$/i.test(lines[2])) {
    location = lines[2];
  } else {
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i];
      if (!CATEGORY_SLUGS.has(line.toLowerCase()) &&
          !POSTED_RE.test(line) &&
          !/^salary$/i.test(line) &&
          !/free in/i.test(line) &&
          !/premium/i.test(line) &&
          !/\(expected\)/i.test(line) &&
          !/₹|\$|lpa|\/month|not disclosed/i.test(line) &&
          !/apply now/i.test(line) &&
          !/^(?:internship|full[- ]?time|contract|on[- ]?site|remote|hybrid)$/i.test(line) &&
          line !== title && line !== companyName && line !== postedLine) {
        location = line;
        break;
      }
    }
  }

  return {
    slug: href.replace(/^\/jobs\//, '').split(/[?#]/)[0].trim(),
    jobUrl: `https://hiredoor.in${href}`,
    title,
    companyName,
    employmentType,
    workMode,
    experienceLevel,
    location,
    salaryText: salaryLine || undefined,
    postedAt: parseRelativePostedAt(postedLine),
    description: lines.join('\n'),
  };
}

// Platform discovery only needs the public list. Never open gated details or
// reuse the authenticated importer's credentials, session or database writes.
export const discoverHireDoorJobs = (limit = 60) => runWithBrowserContext({
  sourceId: 'hiredoor-public',
  persistSession: false,
  maxRetries: 0,
  async fn(context) {
    const page = await context.newPage();
    const response = await page.goto('https://hiredoor.in/latest-jobs', {
      waitUntil: 'domcontentloaded', timeout: 25000,
    });
    if (!response?.ok() || new URL(page.url()).pathname.startsWith('/login')) {
      throw new Error('HireDoor public listings unavailable.');
    }
    const cards = page.locator('a[href^="/jobs/"]');
    await page.waitForFunction(() => Array.from(document.querySelectorAll('a[href^="/jobs/"]'))
      .some(a => a.innerText.includes('Apply now')), null, { timeout: 12000 });
    const rows = await cards.evaluateAll(nodes => nodes.map(a => ({
      href: a.getAttribute('href'),
      text: Array.from(a.querySelectorAll('*'))
        .filter(el => !el.childElementCount && el.textContent.trim())
        .map(el => el.textContent.trim()).join('\n'),
    })));
    const leads = new Map();
    for (const { href, text } of rows) {
      if (!/^\/jobs\/[\w-]{14,}$/i.test(href) || leads.has(href)) continue;
      const job = parseHireDoorCard(href, text);
      if (!job || !/\b(?:ago|today|yesterday|just now)\b/i.test(text.split('\n')[1] || '')) continue;
      leads.set(href, { title: job.title, companyName: job.companyName, location: job.location });
      if (leads.size >= limit) break;
    }
    if (!leads.size) throw new Error('No public job cards returned by HireDoor.');
    return Array.from(leads.values());
  },
});

const NON_OFFICIAL_URL_RE =
  /hiredoor\.(?:in|io)|linkedin\.com|twitter\.com|x\.com|facebook\.com|instagram\.com|youtube\.com|wa\.me|whatsapp\.com|t\.me|telegram\.me/i;

function isOfficialExternalUrl(url) {
  if (!url) return false;
  const clean = sanitizeListingUrl(url);
  if (!clean || !isSafeExternalUrl(clean)) return false;
  if (NON_OFFICIAL_URL_RE.test(clean)) return false;
  if (isBrokenWorkdayUrl(clean)) return false;
  return isSpecificListingUrl(clean);
}

function resolveVerticalTargets(category = 'all') {
  const norm = String(category || 'all').trim().toLowerCase();
  if (norm === 'non-tech' || norm === 'nontech') {
    return [{ path: '/non-tech', vertical: 'non-tech', jobCategory: 'non-tech', label: 'Non-Tech' }];
  }
  if (norm === 'tech' || norm === 'engineering') {
    return [{ path: '/latest-jobs', vertical: 'tech', jobCategory: 'engineering', label: 'Tech' }, { path: '/jobs', vertical: 'tech', jobCategory: 'engineering', label: 'Tech' }];
  }
  return [
    { path: '/latest-jobs', vertical: 'tech', jobCategory: 'engineering', label: 'Tech' },
    { path: '/jobs', vertical: 'tech', jobCategory: 'engineering', label: 'Tech' },
    { path: '/non-tech', vertical: 'non-tech', jobCategory: 'non-tech', label: 'Non-Tech' },
  ];
}

function extractSlugFromHref(href = '') {
  return String(href || '').replace(/^\/jobs\//, '').split(/[?#]/)[0].trim();
}

const stripHtmlText = (raw = '') =>
  String(raw || '')
    .replace(/<\/(?:p|li|h\d|div|br)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const extractJsonLdBlocks = (html = '') => {
  const blocks = [];
  for (const m of String(html || '').matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      blocks.push(JSON.parse(m[1]));
    } catch {
      // ignore malformed JSON-LD block
    }
  }
  return blocks;
};

/**
 * Lightweight zero-Chromium HireDoor scraper using public SSR Schema.org JSON-LD.
 * Runs reliably on Render Free (512MB RAM) where Playwright Chromium is skipped.
 */
export const scrapeHireDoorViaHttp = async ({
  maxJobs = 0,
  category = 'all',
  scanMode = 'incremental',
  onLog = null,
  onProgress = null,
  shouldCancel = null,
} = {}) => {
  const log = (msg) => {
    logger.info({ source: 'hiredoor', mode: 'http_jsonld', category }, msg);
    if (typeof onLog === 'function') onLog(msg);
  };
  const reportProgress = (patch) => {
    if (typeof onProgress === 'function') onProgress(patch);
  };

  const maxPages = scanMode === 'full' ? 5 : 2;
  const maxItems = maxJobs > 0 ? Math.min(maxJobs, 80) : (scanMode === 'full' ? 60 : 25);
  const headers = {
    'User-Agent': 'Mozilla/5.0 (compatible; SkillVerseJobBot/1.0; +https://skillverse.web.app)',
    Accept: 'text/html,application/xhtml+xml',
  };

  log(`HireDoor HTTP JSON-LD mode active (scanMode=${scanMode}, maxPages=${maxPages})`);
  const listingUrls = new Set();
  for (let pageNum = 1; pageNum <= maxPages; pageNum += 1) {
    if (shouldCancel?.()) break;
    const url = pageNum === 1 ? 'https://hiredoor.in/jobs' : `https://hiredoor.in/jobs?page=${pageNum}`;
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
      if (!res.ok) break;
      const html = await res.text();
      const blocks = extractJsonLdBlocks(html);
      let addedOnPage = 0;
      for (const b of blocks) {
        const items = b?.mainEntity?.itemListElement;
        if (!Array.isArray(items)) continue;
        for (const it of items) {
          const itemUrl = String(it?.url || '').trim();
          if (itemUrl && /^https:\/\/hiredoor\.in\/jobs\/[a-z0-9-]+$/i.test(itemUrl) && !listingUrls.has(itemUrl)) {
            listingUrls.add(itemUrl);
            addedOnPage += 1;
          }
        }
      }
      if (addedOnPage === 0 || listingUrls.size >= maxItems) break;
    } catch (err) {
      log(`HireDoor listing page ${pageNum} failed: ${err.message}`);
      break;
    }
  }

  const urls = Array.from(listingUrls).slice(0, maxItems);
  reportProgress({ phase: 'scraping', total: urls.length, processed: 0, inserted: 0, updated: 0, duplicates: 0 });
  if (urls.length === 0) {
    log('HireDoor HTTP JSON-LD found 0 listing URLs.');
    return { fetched: 0, reusedCachedApply: 0, skippedUnverified: 0, inserted: 0, updated: 0, duplicates: 0, mode: 'http_jsonld', jobs: [] };
  }

  const existingAtsJobs = (await listAllJobsRaw(250).catch(() => [])).filter(
    (j) => j.directApplyUrl && !/hiredoor\.in/i.test(String(j.directApplyUrl || ''))
  );
  const vacancyIndex = buildVerifiedVacancyIndex(existingAtsJobs);

  const extracted = [];
  const concurrency = 4;
  for (let i = 0; i < urls.length; i += concurrency) {
    if (shouldCancel?.()) break;
    const slice = urls.slice(i, i + concurrency);
    const results = await Promise.all(
      slice.map(async (jobUrl) => {
        try {
          if (!isSafeExternalUrl(jobUrl)) return null;
          const res = await fetch(jobUrl, { headers, signal: AbortSignal.timeout(12000) });
          if (!res.ok) return null;
          const html = await res.text();
          const posting = extractJsonLdBlocks(html).find((b) => String(b?.['@type'] || '').toLowerCase() === 'jobposting');
          if (!posting?.title) return null;

          const companyName = String(posting.hiringOrganization?.name || '').trim() || 'Unknown';
          const companyId = makeCompanyId(companyName);
          const slug = jobUrl.replace(/^https:\/\/hiredoor\.in\/jobs\//i, '').split(/[?#]/)[0];
          const rawLoc = posting.jobLocation?.address;
          const locText = posting.jobLocationType === 'TELECOMMUTE'
            ? 'Remote, India'
            : [rawLoc?.addressLocality, rawLoc?.addressRegion, rawLoc?.addressCountry || 'India'].filter(Boolean).join(', ') || 'India';
          const empTypeRaw = Array.isArray(posting.employmentType) ? posting.employmentType.join(' ') : String(posting.employmentType || '');
          const employmentType = /intern/i.test(empTypeRaw) || /intern/i.test(posting.title) ? 'internship' : /contract/i.test(empTypeRaw) ? 'contract' : 'full-time';
          const workMode = posting.jobLocationType === 'TELECOMMUTE' || /remote/i.test(locText) ? 'remote' : /hybrid/i.test(posting.title) ? 'hybrid' : 'onsite';
          const experienceLevel = employmentType === 'internship' ? 'internship' : /fresher|graduate|0[–-]1/i.test(posting.title + ' ' + String(posting.description || '')) ? 'fresher' : 'experienced';

          const baseJob = normalizeAtsJob({
            company: { companyId, name: companyName, logoUrl: '' },
            source: 'hiredoor',
            sourceJobId: slug,
            title: String(posting.title).trim(),
            description: stripHtmlText(posting.description || ''),
            category: 'engineering',
            location: locText,
            country: 'India',
            workMode,
            employmentType,
            experienceLevel,
            applyUrl: jobUrl,
            postedAt: posting.datePosted || new Date().toISOString(),
            applicationDeadline: posting.validThrough || undefined,
          });

          const atsResolved = resolveOfficialApplyUrlFromAtsJobs(baseJob, existingAtsJobs, vacancyIndex);
          return {
            ...baseJob,
            sourceUrl: jobUrl,
            originalSourceUrl: jobUrl,
            originalApplyUrl: atsResolved || jobUrl,
            directApplyUrl: atsResolved || '',
            applyUrlKind: atsResolved ? 'direct' : 'listing',
            applicationType: atsResolved ? 'ats_board' : 'listing_fallback',
            discoveryProvider: 'hiredoor_http_jsonld',
            hasJsonLdJobPosting: true,
          };
        } catch {
          return null;
        }
      })
    );
    for (const item of results) {
      if (item) extracted.push(item);
    }
    reportProgress({ phase: 'scraping', total: urls.length, processed: Math.min(i + concurrency, urls.length) });
  }

  let batchRes = { inserted: 0, updated: 0, duplicates: 0 };
  if (extracted.length > 0) {
    batchRes = await upsertJobsBatch(extracted).catch((err) => {
      log(`HireDoor HTTP JSON-LD DB save skipped (${err.message})`);
      return { inserted: 0, updated: 0, duplicates: 0, saveError: err.message };
    });
  }
  reportProgress({
    phase: 'done',
    total: urls.length,
    processed: urls.length,
    inserted: batchRes.inserted,
    updated: batchRes.updated,
    duplicates: batchRes.duplicates,
  });
  log(`HireDoor HTTP JSON-LD complete: fetched ${extracted.length}/${urls.length}, inserted ${batchRes.inserted}, updated ${batchRes.updated}, duplicates ${batchRes.duplicates}`);
  return { fetched: extracted.length, reusedCachedApply: 0, skippedUnverified: urls.length - extracted.length, ...batchRes, mode: 'http_jsonld', jobs: extracted };
};

export const scrapeHireDoorJobs = async ({
  maxJobs = 0,
  category = 'all',
  scanMode = 'incremental',
  workerCount = 4,
  onLog = null,
  onProgress = null,
  shouldCancel = null,
  waitIfPaused = null,
  maxRetries = 2,
  headless = true,
} = {}) => {
  if (!isPlaywrightBrowserAvailable()) {
    if (typeof onLog === 'function') {
      onLog('Chromium unavailable on this runtime — switching to fast HireDoor HTTP JSON-LD scraper');
    }
    return scrapeHireDoorViaHttp({ maxJobs, category, scanMode, onLog, onProgress, shouldCancel });
  }
  const creds = await getRawScraperCredentials();
  const email = creds?.scraperEmail || process.env.HIREDOOR_EMAIL || '';
  const password = creds?.scraperPassword || process.env.HIREDOOR_PASSWORD || '';
  const mode = scanMode === 'full' ? 'full' : 'incremental';
  const maxSteps = mode === 'full' ? 40 : 15;
  const maxWorkers = Math.max(1, Math.min(4, Number(workerCount) || 4));
  const verticals = resolveVerticalTargets(category);

  const log = (msg) => {
    logger.info({ source: 'hiredoor', scanMode: mode, category }, msg);
    if (typeof onLog === 'function') onLog(msg);
  };

  const reportProgress = (patch) => {
    if (typeof onProgress === 'function') onProgress(patch);
  };

  const checkPausedOrCancelled = async () => {
    if (typeof waitIfPaused === 'function') {
      const cancelled = await waitIfPaused();
      if (cancelled) return true;
    }
    return Boolean(shouldCancel?.());
  };

  return runWithBrowserContext({
    sourceId: 'hiredoor',
    headless,
    maxRetries,
    fn: async (context) => {
      const page = await context.newPage();

      // Block heavy assets up front for faster startup & lower memory consumption
      await context.route('**/*', (route) => {
        const type = route.request().resourceType();
        if (type === 'image' || type === 'stylesheet' || type === 'font' || type === 'media') {
          return route.abort();
        }
        return route.continue();
      });

      const isSignedOutPage = async () =>
        page.evaluate(() => {
          const urlPath = location.pathname || '';
          if (urlPath.startsWith('/login')) return true;
          const hasLoginForm = Boolean(document.querySelector('input[type="password"]'));
          return hasLoginForm;
        }).catch(() => false);

      // Reuse existing encrypted Chromium session before attempting a fresh login
      let sessionActive = false;
      if (email && password) {
        await page.goto('https://hiredoor.in/latest-jobs', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
        const gated = await page.evaluate(() =>
          /captcha|turnstile|recaptcha|hcaptcha|verify you are human/i.test(document.body?.innerText || '')
        ).catch(() => false);
        if (gated) {
          throw new Error('HireDoor presented a CAPTCHA or anti-bot gate; automated scan aborted.');
        }
        const signedInIndicator = await page.evaluate(() => {
          if (location.pathname.startsWith('/login')) return false;
          const bodyText = document.body?.innerText || '';
          const hasSignOut = /\bsign out\b|\blog ?out\b/i.test(bodyText) ||
            Boolean(document.querySelector('a[href*="/logout"], button[aria-label*="logout" i]'));
          const hasSignInLink = Boolean(document.querySelector('a[href="/login"], a[href^="/login?"]'));
          return hasSignOut && !hasSignInLink;
        }).catch(() => false);
        if (signedInIndicator) {
          sessionActive = true;
          log('Reusing existing authenticated HireDoor session.');
        }
      }

      if (!sessionActive && email && password) {
        if (await checkPausedOrCancelled()) {
          log('HireDoor scrape cancelled before login.');
          return { fetched: 0, skippedUnverified: 0, inserted: 0, updated: 0, duplicates: 0, jobs: [] };
        }
        log('Attempting HireDoor sign-in in Chromium...');
        await page.goto('https://hiredoor.in/login', { waitUntil: 'domcontentloaded', timeout: 25000 });
        await page.waitForTimeout(1200);

        const hasGate = await page.evaluate(() =>
          /captcha|turnstile|recaptcha|hcaptcha|verify you are human/i.test(document.body?.innerText || '')
        );
        if (hasGate) {
          throw new Error('HireDoor presented a CAPTCHA or anti-bot gate; automated login aborted.');
        }

        const emailInput = page.locator('input[type="email"]').first();
        const passInput = page.locator('input[type="password"]').first();
        if ((await emailInput.count()) > 0 && (await passInput.count()) > 0) {
          // Wait briefly for client-side React hydration before submitting
          await page.waitForTimeout(1800);
          await emailInput.fill(email);
          await passInput.fill(password);
          await Promise.all([
            page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }).catch(() => {}),
            page.locator('form button[type="submit"], button:has-text("Sign in")').last().click(),
          ]);
          // Poll /api/auth/me up to 3 times to eliminate React hydration/redirect race conditions
          let meStatus = { ok: false, status: 0 };
          for (let attempt = 0; attempt < 3 && !meStatus.ok; attempt += 1) {
            await page.waitForTimeout(attempt === 0 ? 1200 : 1000);
            meStatus = await page.evaluate(async () => {
              try {
                const r = await fetch('/api/auth/me', { credentials: 'include' });
                if (!r.ok) return { ok: false, status: r.status };
                const d = await r.json().catch(() => null);
                return { ok: Boolean(d?.user), status: r.status, isPremium: Boolean(d?.user?.isPremium) };
              } catch {
                return { ok: false, status: 0 };
              }
            }).catch(() => ({ ok: false, status: 0 }));
          }

          const oauthNotice = await page.evaluate(() =>
            /uses google\/linkedin sign-in|set a password/i.test(document.body?.innerText || '')
          );
          if (meStatus.ok) {
            sessionActive = true;
            log(`Signed in to HireDoor (${meStatus.isPremium ? 'premium' : 'standard'} access verified via /api/auth/me).`);
          } else if (oauthNotice) {
            log('Note: HireDoor account uses Google/LinkedIn OAuth (no password set). Extracting permitted listings...');
          } else if (await isSignedOutPage()) {
            log('Warning: HireDoor login did not confirm an authenticated session; continuing with accessible listings only.');
          } else {
            sessionActive = true;
            log(`Signed in to HireDoor (current URL: ${page.url()})`);
          }
        }
      }

      // Preload existing DB records so incremental mode can stop early and skip redundant detail fetches
      const [existingAtsJobs, existingCompanies] = await Promise.all([
        listAllJobsRaw().catch(() => []),
        listAllCompaniesRaw().catch(() => []),
      ]);
      const vacancyIndex = buildVerifiedVacancyIndex(existingAtsJobs);
      const existingCompMap = new Map(existingCompanies.map((c) => [c.companyId, c]));
      const existingHireDoorMap = new Map();
      for (const j of existingAtsJobs) {
        if (j?.source === 'hiredoor' && j.sourceJobId) {
          existingHireDoorMap.set(String(j.sourceJobId).trim(), j);
        }
      }

      // Fast path: use HireDoor's own authenticated JSON API (/api/jobs) respecting server-side access gates
      const apiItems = [];
      let usedApi = false;
      try {
        if (!page.url().includes('hiredoor.in')) {
          await page.goto('https://hiredoor.in/latest-jobs', { waitUntil: 'domcontentloaded', timeout: 20000 });
        }
        const wantedVertical = category === 'non-tech' || category === 'nontech' ? 'non-tech' : category === 'tech' || category === 'engineering' ? 'tech' : 'all';
        const maxApiPages = maxJobs > 0 ? Math.max(1, Math.ceil(maxJobs / 50) + 1) : (mode === 'full' ? 40 : 3);
        const seenApiSlugs = new Set();
        let consecutiveKnown = 0;

        for (let pageIdx = 0; pageIdx < maxApiPages; pageIdx += 1) {
          if (await checkPausedOrCancelled()) break;
          const skip = pageIdx * 50;
          const res = await page.evaluate(async ({ lim, sk }) => {
            try {
              const r = await fetch(`/api/jobs?limit=${lim}&skip=${sk}`, { credentials: 'include' });
              if (!r.ok) return { ok: false, status: r.status, items: [] };
              const d = await r.json().catch(() => ({}));
              return { ok: true, status: r.status, total: d?.total || 0, items: Array.isArray(d?.items) ? d.items : [] };
            } catch {
              return { ok: false, status: 0, items: [] };
            }
          }, { lim: 50, sk: skip });

          if (!res.ok || !res.items.length) break;
          usedApi = true;

          let addedThisPage = 0;
          let hitIncrementalStop = false;
          for (const it of res.items) {
            const slug = String(it?.slug || '').trim();
            if (!slug || seenApiSlugs.has(slug)) continue;
            seenApiSlugs.add(slug);
            addedThisPage += 1;

            const v = String(it.vertical || '').toLowerCase();
            if (wantedVertical === 'tech' && v === 'non-tech') continue;
            if (wantedVertical === 'non-tech' && v !== 'non-tech') continue;

            apiItems.push(it);
            if (mode === 'incremental' && existingHireDoorMap.has(slug)) {
              consecutiveKnown += 1;
              if (consecutiveKnown >= 5) {
                log(`Incremental stop (API): reached 5 consecutive previously indexed jobs at skip ${skip}.`);
                hitIncrementalStop = true;
                break;
              }
            } else {
              consecutiveKnown = 0;
            }
            if (maxJobs > 0 && apiItems.length >= maxJobs) break;
          }
          // Stop if the API ignored offset (no new slugs returned) or reached end
          if (hitIncrementalStop || addedThisPage === 0 || (maxJobs > 0 && apiItems.length >= maxJobs) || res.items.length < 50) {
            break;
          }
        }
      } catch {
        usedApi = false;
      }

      if (usedApi && apiItems.length > 0) {
        log(`Fetched ${apiItems.length} HireDoor listings via /api/jobs feed (${sessionActive ? 'authenticated' : 'public accessible'}).`);
        const companyMap = new Map();
        const extracted = [];
        let skippedLockedOrUnverified = 0;
        let reusedCachedApply = 0;
        let verifiedThisRun = 0;

        for (const it of apiItems) {
          if (await checkPausedOrCancelled()) break;
          const slug = String(it.slug || '').trim();
          const title = String(it.title || '').trim();
          const companyName = String(it.company || '').trim();
          if (!slug || !title || !companyName) continue;

          const existingJob = existingHireDoorMap.get(slug);
          const apiLink = isOfficialExternalUrl(it.applicationLink) ? sanitizeListingUrl(it.applicationLink) : '';
          const cachedLink = existingJob && isOfficialExternalUrl(existingJob.directApplyUrl) ? sanitizeListingUrl(existingJob.directApplyUrl) : '';
          if (!apiLink && cachedLink) reusedCachedApply += 1;

          const companyId = makeCompanyId(companyName);
          const existingComp = existingCompMap.get(companyId);
          const rawLinkDomain = extractEmployerDomainFromUrl(apiLink || cachedLink);
          const apiWebsiteDomain = normalizeEmployerDomain(it.companyWebsite || '');
          const officialDomain = existingComp?.officialDomain || existingComp?.domain || apiWebsiteDomain || rawLinkDomain || '';

          let comp = companyMap.get(companyId);
          if (!comp) {
            comp = existingComp && existingComp.name?.toLowerCase().replace(/[^a-z0-9]/g, '') === companyId
              ? existingComp
              : {
                  companyId,
                  name: companyName,
                  domain: officialDomain,
                  officialDomain,
                  officialWebsite: officialDomain ? `https://${officialDomain}` : '',
                  logoUrl: sanitizeCompanyLogoUrl(it.companyLogo && /^https:\/\//i.test(it.companyLogo) ? it.companyLogo : ''),
                  country: it.companyCountry || 'India',
                };
          }
          if (!comp.lastVerifiedAt && !comp.officialWebsite && verifiedThisRun < 5 && officialDomain) {
            comp = await Promise.race([
              verifyAndEnrichCompany(comp).catch(() => comp),
              new Promise((resolve) => setTimeout(() => resolve(comp), 4000)),
            ]);
            verifiedThisRun += 1;
          }
          companyMap.set(companyId, comp);

          const isNonTech = String(it.vertical || '').toLowerCase() === 'non-tech';
          const workMode = /remote/i.test(String(it.workMode || '')) || it.remote ? 'remote' : /hybrid/i.test(String(it.workMode || '')) ? 'hybrid' : 'onsite';
          const empType = /intern/i.test(String(it.jobType || title)) ? 'internship' : /contract/i.test(String(it.jobType || '')) ? 'contract' : 'full-time';

          const baseJob = normalizeAtsJob({
            company: comp,
            source: 'hiredoor',
            sourceJobId: slug,
            title,
            description: String(it.description || `${title} at ${companyName} (${it.location || 'India'})`).trim(),
            category: isNonTech ? 'non-tech' : 'engineering',
            location: String(it.location || 'India').trim(),
            country: String(it.companyCountry || 'India').trim(),
            workMode,
            employmentType: empType,
            salaryText: String(it.salary || '').trim(),
            salaryMin: typeof it.payMin === 'number' ? it.payMin : undefined,
            salaryMax: typeof it.payMax === 'number' ? it.payMax : undefined,
            currency: it.payCurrency || undefined,
            salaryPeriod: it.payPeriod || '',
            skills: Array.isArray(it.skills) ? it.skills : [],
            applyUrl: `https://hiredoor.in/jobs/${slug}`,
            postedAt: it.postedAt || null,
          });

          // Prefer exact ATS vacancy match > permitted HireDoor applicationLink > cached verified direct URL (NEVER generic homepages!)
          const atsResolved = resolveOfficialApplyUrlFromAtsJobs(baseJob, existingAtsJobs, vacancyIndex);
          const resolvedDirectUrl = (isOfficialExternalUrl(atsResolved) ? sanitizeListingUrl(atsResolved) : '') || apiLink || cachedLink;

          if (!resolvedDirectUrl) {
            skippedLockedOrUnverified += 1;
            continue;
          }

          extracted.push({
            ...baseJob,
            category: isNonTech ? 'non-tech' : baseJob.category || 'engineering',
            sourceUrl: `https://hiredoor.in/jobs/${slug}`,
            originalSourceUrl: `https://hiredoor.in/jobs/${slug}`,
            originalApplyUrl: resolvedDirectUrl,
            directApplyUrl: resolvedDirectUrl,
            applyUrl: resolvedDirectUrl,
            careersUrl: comp.careersUrl || '',
            officialWebsite: comp.officialWebsite || '',
            companyEmails: it.applicationEmail ? [String(it.applicationEmail).toLowerCase()] : [],
            applicationType: atsResolved ? 'ats_board' : 'direct_employer',
            requiresSourceLogin: Boolean(it.premium && it.premiumFreeAt && Date.parse(it.premiumFreeAt) > Date.now()),
            applyUrlVerifiedAt: new Date().toISOString(),
          });
        }

        const activeCompanyIds = new Set(extracted.map((j) => j.companyId));
        const companiesToUpsert = Array.from(companyMap.values()).filter((c) => activeCompanyIds.has(c.companyId) && c.domain);
        for (let i = 0; i < companiesToUpsert.length; i += 10) {
          await Promise.all(companiesToUpsert.slice(i, i + 10).map((c) => upsertCompany(c)));
        }

        const batchRes = await upsertJobsBatch(extracted);
        reportProgress({
          phase: 'done',
          total: apiItems.length,
          processed: apiItems.length,
          inserted: batchRes.inserted,
          updated: batchRes.updated,
          duplicates: batchRes.duplicates,
        });
        log(`HireDoor ${mode} API scrape complete: fetched ${extracted.length}, reusedCache ${reusedCachedApply}, skippedUnverified ${skippedLockedOrUnverified}, inserted ${batchRes.inserted}, updated ${batchRes.updated}, duplicates ${batchRes.duplicates}`);
        return { fetched: extracted.length, reusedCachedApply, skippedUnverified: skippedLockedOrUnverified, ...batchRes, jobs: extracted };
      }

      const rawCards = [];
      const seenHrefs = new Set();
      const loadedByVertical = { tech: 0, 'non-tech': 0 };

      for (const target of verticals) {
        // Avoid double-scanning /jobs if /latest-jobs already supplied Tech cards in incremental mode
        if (target.path === '/jobs' && mode === 'incremental' && loadedByVertical.tech > 0) {
          continue;
        }
        if (await checkPausedOrCancelled()) {
          log('HireDoor scrape cancelled by admin.');
          break;
        }
        log(`Scanning ${target.label} listings (${mode} mode): https://hiredoor.in${target.path} ...`);

        let navigated = false;
        const alreadyOnTarget = (() => {
          try {
            return new URL(page.url()).pathname === target.path;
          } catch {
            return false;
          }
        })();
        if (alreadyOnTarget) {
          navigated = true;
          await page.evaluate((vertical) => {
            try {
              localStorage.setItem('hd-vertical', vertical);
              document.cookie = `hd-vertical=${vertical}; path=/`;
            } catch {
              // ignore storage issues
            }
          }, target.vertical).catch(() => {});
        }
        for (let attempt = 0; !navigated && attempt <= maxRetries; attempt += 1) {
          try {
            await page.goto(`https://hiredoor.in${target.path}`, { waitUntil: 'domcontentloaded', timeout: 25000 });
            await page.evaluate((vertical) => {
              try {
                localStorage.setItem('hd-vertical', vertical);
                document.cookie = `hd-vertical=${vertical}; path=/`;
              } catch {
                // ignore storage issues
              }
            }, target.vertical).catch(() => {});
            navigated = true;
            break;
          } catch (err) {
            if (attempt >= maxRetries) throw err;
            log(`Retrying https://hiredoor.in${target.path} (${attempt + 1}/${maxRetries}) after timeout...`);
            await page.waitForTimeout(1000 * (attempt + 1));
          }
        }
        if (!navigated) continue;

        const hasGate = await page.evaluate(() =>
          /captcha|turnstile|recaptcha|hcaptcha|verify you are human/i.test(document.body?.innerText || '')
        ).catch(() => false);
        if (hasGate) {
          log(`[Error] HireDoor ${target.label} listing gated by anti-bot check; skipping vertical.`);
          continue;
        }

        await page.waitForFunction(
          () => Array.from(document.querySelectorAll('a[href^="/jobs/"]')).some((a) => (a.innerText || '').includes('\n')),
          null,
          { timeout: 10000 }
        ).catch(() => {});

        let staleScrolls = 0;
        let consecutiveKnownSlugs = 0;
        for (let step = 0; step < maxSteps; step += 1) {
          if (await checkPausedOrCancelled()) break;
          const pageCards = await page.evaluate((catSlugs) => {
            const catSet = new Set(catSlugs);
            const out = [];
            for (const a of document.querySelectorAll('a[href^="/jobs/"]')) {
              const href = a.getAttribute('href') || '';
              const slug = href.replace(/^\/jobs\//, '').split(/[?#]/)[0].trim();
              if (!slug || slug.includes('/') || catSet.has(slug.toLowerCase()) || slug.length < 14) continue;
              const text = Array.from(a.querySelectorAll('*'))
                .filter((el) => !el.childElementCount && (el.textContent || '').trim())
                .map((el) => el.textContent.trim())
                .join('\n');
              if (text && text.includes('\n')) {
                out.push({ href, text });
              }
            }
            return out;
          }, Array.from(CATEGORY_SLUGS));

          let addedOnStep = 0;
          let stoppedIncremental = false;
          for (const c of pageCards) {
            if (seenHrefs.has(c.href)) continue;
            seenHrefs.add(c.href);
            const slug = extractSlugFromHref(c.href);
            rawCards.push({ ...c, jobCategory: target.jobCategory, verticalLabel: target.label });
            loadedByVertical[target.vertical] = (loadedByVertical[target.vertical] || 0) + 1;
            addedOnStep += 1;

            if (mode === 'incremental' && existingHireDoorMap.has(slug)) {
              consecutiveKnownSlugs += 1;
              if (consecutiveKnownSlugs >= 3 && step >= 0) {
                log(`Incremental stop (${target.label}): reached 3 consecutive previously indexed jobs at step ${step + 1}.`);
                stoppedIncremental = true;
                break;
              }
            } else {
              consecutiveKnownSlugs = 0;
            }
          }

          reportProgress({ phase: 'listing', total: rawCards.length, processed: 0 });
          if (stoppedIncremental) break;
          if (maxJobs > 0 && rawCards.length >= maxJobs) break;

          const loadMoreBtn = page.locator('button:has-text("Load more"), button:has-text("Show more"), a:has-text("Next")').first();
          if ((await loadMoreBtn.count()) > 0 && (await loadMoreBtn.isVisible().catch(() => false))) {
            await loadMoreBtn.click().catch(() => {});
            await page.waitForTimeout(750);
            staleScrolls = 0;
            continue;
          }

          await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
          await page.waitForTimeout(500);
          staleScrolls = addedOnStep === 0 ? staleScrolls + 1 : 0;
          if (staleScrolls >= (mode === 'full' ? 2 : 1)) break;
        }
        if (maxJobs > 0 && rawCards.length >= maxJobs) break;
      }

      const cardsToProcess = maxJobs > 0 ? rawCards.slice(0, maxJobs) : rawCards;
      log(`Found ${rawCards.length} unique HireDoor listings (Tech: ${loadedByVertical.tech}, Non-Tech: ${loadedByVertical['non-tech']}). Processing ${cardsToProcess.length}...`);

      const detailExternalLinks = new Map();
      const cardsNeedingDetail = [];
      let reusedCachedApply = 0;

      for (const card of cardsToProcess) {
        const parsed = parseHireDoorCard(card.href, card.text);
        if (!parsed) continue;
        const existingJob = existingHireDoorMap.get(parsed.slug);
        if (existingJob && isOfficialExternalUrl(existingJob.directApplyUrl)) {
          detailExternalLinks.set(parsed.slug, {
            externalUrl: existingJob.directApplyUrl,
            email: existingJob.companyEmails?.[0] || '',
            phone: existingJob.companyPhones?.[0] || '',
            description: existingJob.description || '',
            reused: true,
          });
          reusedCachedApply += 1;
          continue;
        }
        const compCandidate = {
          companyId: makeCompanyId(parsed.companyName),
          name: parsed.companyName,
        };
        const atsPreMatch = resolveOfficialApplyUrlFromAtsJobs(
          { companyId: compCandidate.companyId, companyName: compCandidate.name, title: parsed.title },
          existingAtsJobs,
          vacancyIndex
        );
        if (isOfficialExternalUrl(atsPreMatch)) {
          detailExternalLinks.set(parsed.slug, { externalUrl: atsPreMatch, fromAts: true });
          reusedCachedApply += 1;
          continue;
        }
        cardsNeedingDetail.push(card);
      }

      if (reusedCachedApply > 0) {
        log(`Skipped ${reusedCachedApply} redundant detail navigations (verified official apply URL already cached).`);
      }

      const queue = [...cardsNeedingDetail];
      const concurrency = Math.min(maxWorkers, Math.max(1, queue.length));
      let detailIdx = 0;
      const totalToProcess = Math.max(1, cardsToProcess.length);
      reportProgress({ phase: 'details', total: cardsToProcess.length, processed: reusedCachedApply });

      const runDetailWorker = async (workerPage) => {
        while (queue.length > 0) {
          if (await checkPausedOrCancelled()) return;
          const card = queue.shift();
          if (!card) return;
          const current = (detailIdx += 1);
          const overallDone = reusedCachedApply + current;
          if (current === 1 || current % 10 === 0 || current === cardsNeedingDetail.length) {
            log(`Checking job details (${current}/${cardsNeedingDetail.length})...`);
            reportProgress({ phase: 'details', total: totalToProcess, processed: Math.min(totalToProcess, overallDone) });
          }
          const slug = extractSlugFromHref(card.href);
          try {
            await workerPage.goto(`https://hiredoor.in${card.href}`, { waitUntil: 'domcontentloaded', timeout: 7500 });
            await workerPage.waitForTimeout(120);
            const ext = await workerPage.evaluate(() => {
              const badRe = /hiredoor\.in|linkedin\.com|twitter\.com|facebook\.com|instagram\.com|youtube\.com|wa\.me|whatsapp\.com|t\.me/i;
              const links = Array.from(document.querySelectorAll('a[href^="http"]'))
                .map((a) => ({ href: a.href, text: (a.innerText || '').trim().toLowerCase() }))
                .filter((l) => !badRe.test(l.href));

              const applyLink = links.find((l) => /apply|career|website|visit|company\s*site|official\s*site/i.test(l.text)) || links[0];

              let scriptUrl = '';
              if (!applyLink) {
                for (const s of document.querySelectorAll('script')) {
                  const body = s.textContent || '';
                  if (!body || body.length > 200000) continue;
                  const m = body.match(/"(?:applyUrl|externalApplyUrl|directApplyUrl|externalUrl)"\s*:\s*"(https?:[^"]+)"/i);
                  if (m?.[1]) {
                    const candidate = m[1].replace(/\\u002F/gi, '/').replace(/\\\//g, '/');
                    if (!badRe.test(candidate)) {
                      scriptUrl = candidate;
                      break;
                    }
                  }
                }
              }

              const buttons = Array.from(document.querySelectorAll('button, a.btn, a.button'))
                .map((b) => ({ text: (b.innerText || '').trim().toLowerCase(), href: b.href || '' }))
                .filter((b) => b.href && b.href.startsWith('http') && !badRe.test(b.href));
              const buttonLink = buttons.find((b) => /apply|career|website|visit|company/i.test(b.text)) || buttons[0];

              const text = document.body?.innerText || '';
              const hasLoginOrPremiumGate = Array.from(document.querySelectorAll('a[href], button')).some((el) =>
                /\/login|mode=signup|#pricing|upgrade to apply|unlock apply|sign in to apply/i.test(
                  `${el.getAttribute('href') || ''} ${el.innerText || ''}`
                )
              );
              const mainEl = document.querySelector('main, article');
              const description = (mainEl?.innerText || '').trim().slice(0, 4000);
              const emailMatch = text.match(/\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/);
              const phoneMatch = text.match(/(?:\+91[\s-]?\d{5}[\s-]?\d{5}|\+91[\s-]?\d{2,4}[\s-]?\d{6,8})/);

              return {
                externalUrl: applyLink?.href || buttonLink?.href || scriptUrl || '',
                hasLoginOrPremiumGate,
                description: description.length >= 120 ? description : '',
                email: emailMatch ? emailMatch[0] : '',
                phone: phoneMatch ? phoneMatch[0] : '',
              };
            });
            if (ext.externalUrl || ext.email || ext.phone || ext.description) {
              detailExternalLinks.set(slug, ext);
            }
          } catch {
            // continue gracefully on individual card timeout
          }
        }
      };

      const extraPages = [];
      try {
        const workerPages = [page];
        for (let i = 1; i < concurrency; i += 1) {
          const wp = await context.newPage();
          extraPages.push(wp);
          workerPages.push(wp);
        }
        if (cardsNeedingDetail.length > 0) {
          await Promise.all(workerPages.map((wp) => runDetailWorker(wp)));
        }
      } finally {
        await Promise.all(extraPages.map((wp) => wp.close().catch(() => {})));
      }

      if (shouldCancel?.()) log('HireDoor scrape cancelled by admin.');

      const companyMap = new Map();
      let verifiedThisRun = 0;
      let skippedUnverified = 0;
      const extracted = [];

      for (const card of cardsToProcess) {
        const parsed = parseHireDoorCard(card.href, card.text);
        if (!parsed) continue;
        const companyId = makeCompanyId(parsed.companyName);
        const detailExt = detailExternalLinks.get(parsed.slug) || {};

        let comp = companyMap.get(companyId);
        const existingComp = existingCompMap.get(companyId);

        let sameOrigin = false;
        if (existingComp?.officialWebsite && detailExt.externalUrl) {
          try {
            sameOrigin = new URL(existingComp.officialWebsite).origin === new URL(detailExt.externalUrl).origin;
          } catch {
            sameOrigin = false;
          }
        }
        const existingMatches = existingComp && (
          sameOrigin ||
          existingComp.name.toLowerCase().replace(/[^a-z0-9]/g, '') === companyId
        );

        const derivedDomain = extractEmployerDomainFromUrl(detailExt.externalUrl);
        if (!comp) {
          comp = existingMatches ? existingComp : {
            companyId,
            name: parsed.companyName,
            domain: derivedDomain || '',
            officialDomain: derivedDomain || '',
            officialWebsite: derivedDomain ? `https://${derivedDomain}` : '',
            country: 'India',
          };
        }

        if (!comp.lastVerifiedAt && !comp.officialWebsite && derivedDomain && verifiedThisRun < 5 && !existingMatches) {
          comp = await Promise.race([
            verifyAndEnrichCompany(comp).catch(() => comp),
            new Promise((resolve) => setTimeout(() => resolve(comp), 4000)),
          ]);
          verifiedThisRun += 1;
        }
        companyMap.set(companyId, comp);

        const baseJob = normalizeAtsJob({
          company: comp,
          source: 'hiredoor',
          sourceJobId: parsed.slug,
          title: parsed.title,
          description: detailExt.description && detailExt.description.length > parsed.description.length
            ? detailExt.description
            : parsed.description,
          category: card.jobCategory || 'engineering',
          location: parsed.location,
          country: 'India',
          workMode: parsed.workMode,
          employmentType: parsed.employmentType,
          experienceLevel: parsed.experienceLevel,
          applyUrl: parsed.jobUrl,
          postedAt: parsed.postedAt,
        });

        const atsResolved = detailExt.fromAts ? detailExt.externalUrl : resolveOfficialApplyUrlFromAtsJobs(baseJob, existingAtsJobs, vacancyIndex);
        const detailUrl = isOfficialExternalUrl(detailExt.externalUrl) ? sanitizeListingUrl(detailExt.externalUrl) : '';
        const resolvedOriginalUrl = (isOfficialExternalUrl(atsResolved) ? sanitizeListingUrl(atsResolved) : '') || detailUrl;

        if (!isOfficialExternalUrl(resolvedOriginalUrl)) {
          skippedUnverified += 1;
          continue;
        }

        const companyEmails = Array.from(new Set([
          ...(comp.recruitmentEmails || []).map((e) => e.email),
          ...(comp.publicEmails || []).map((e) => e.email),
          ...(detailExt.email ? [detailExt.email.toLowerCase()] : []),
        ]));
        const companyPhones = Array.from(new Set([
          ...(comp.publicPhoneNumbers || []).map((p) => p.display || p.phone),
          ...(detailExt.phone ? [detailExt.phone] : []),
        ]));

        extracted.push({
          ...baseJob,
          category: card.jobCategory || baseJob.category || 'engineering',
          sourceUrl: parsed.jobUrl,
          originalApplyUrl: resolvedOriginalUrl,
          directApplyUrl: resolvedOriginalUrl,
          careersUrl: comp.careersUrl || '',
          officialWebsite: comp.officialWebsite || '',
          companyEmails,
          companyPhones,
          officeAddresses: comp.officeAddresses || [],
          linkedinCompanyUrl: comp.linkedinCompanyUrl || '',
          applicationType: atsResolved ? 'ats_board' : 'direct_employer',
          requiresSourceLogin: Boolean(detailExt.hasLoginOrPremiumGate),
          applyUrlVerifiedAt: new Date().toISOString(),
        });
      }

      const activeCompanyIds = new Set(extracted.map((j) => j.companyId));
      const companiesToUpsert = Array.from(companyMap.values()).filter((c) => activeCompanyIds.has(c.companyId));
      for (let i = 0; i < companiesToUpsert.length; i += 10) {
        await Promise.all(companiesToUpsert.slice(i, i + 10).map((c) => upsertCompany(c)));
      }

      const batchRes = await upsertJobsBatch(extracted);
      reportProgress({
        phase: 'done',
        total: cardsToProcess.length,
        processed: cardsToProcess.length,
        inserted: batchRes.inserted,
        updated: batchRes.updated,
        duplicates: batchRes.duplicates,
      });
      log(`HireDoor ${mode} scrape complete: fetched ${extracted.length}, reusedCache ${reusedCachedApply}, skippedUnverified ${skippedUnverified}, inserted ${batchRes.inserted}, updated ${batchRes.updated}, duplicates ${batchRes.duplicates}`);
      return { fetched: extracted.length, reusedCachedApply, skippedUnverified, ...batchRes, jobs: extracted };
    },
  });
};