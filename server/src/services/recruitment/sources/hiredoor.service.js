import { runWithBrowserContext } from '../browserManager.service.js';
import { verifyAndEnrichCompany } from '../companyVerification.service.js';
import { getRawScraperCredentials, listAllCompaniesRaw, listAllJobsRaw, upsertCompany, upsertJobsBatch } from '../recruitmentDb.service.js';
import { normalizeAtsJob } from '../ats/atsBase.js';
import { isSafeExternalUrl, makeCompanyId } from '../security.js';
import { logger } from '../../../config/logger.js';

export function resolveOfficialApplyUrlFromAtsJobs(hdJob, atsJobs = []) {
  const hdComp = String(hdJob.companyName || hdJob.companyId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const hdTitle = String(hdJob.title || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!hdComp || !hdTitle) return '';

  for (const j of atsJobs) {
    if (!j || j.source === 'hiredoor' || !j.applyUrl || /hiredoor\.in/i.test(j.applyUrl)) continue;
    const jComp = String(j.companyName || j.companyId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!jComp || (jComp !== hdComp && !jComp.includes(hdComp) && !hdComp.includes(jComp))) continue;
    const jTitle = String(j.title || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (jTitle === hdTitle || jTitle.includes(hdTitle) || hdTitle.includes(jTitle)) {
      return j.applyUrl;
    }
  }
  return '';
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
  
  const companyName = lines[0];
  const postedLine = lines[1];
  const title = lines[2];

  if (!title || /create your account|sign in|log in/i.test(title)) return null;

  const joined = lines.join(' · ');
  const lower = joined.toLowerCase();
  const employmentType = lower.includes('internship') ? 'internship' : lower.includes('contract') ? 'contract' : 'full-time';
  const workMode = lower.includes('remote') ? 'remote' : lower.includes('hybrid') ? 'hybrid' : 'onsite';
  const experienceLevel =
    lower.includes('internship') ? 'internship' : lower.includes('fresher') || lower.includes('0–1') || lower.includes('0-1') ? 'fresher' : lower.includes('1–3') || lower.includes('1-3') ? 'junior' : 'experienced';

  const salaryLine = lines.find((l) => /₹|\$|lpa|\/month|not disclosed/i.test(l)) || '';
  
  // Location is typically the last non-metadata line before "Apply now"
  let location = 'India';
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i];
    if (!CATEGORY_SLUGS.has(line.toLowerCase()) && 
        !/\d+\s*[mhdw]\s*ago/i.test(line) && 
        !/free in/i.test(line) &&
        !/premium/i.test(line) &&
        !/\(expected\)/i.test(line) &&
        !/₹|\$|lpa|\/month|not disclosed/i.test(line) &&
        !/apply now/i.test(line) &&
        line !== title && line !== companyName && line !== postedLine) {
      location = line;
      break;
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
  fn: async (context) => {
    const page = await context.newPage();
    const response = await page.goto('https://hiredoor.in/latest-jobs', {
      waitUntil: 'domcontentloaded', timeout: 25000,
    });
    if (!response?.ok() || new URL(page.url()).pathname.startsWith('/login')) {
      throw new Error('HireDoor public listings unavailable.');
    }
    const cards = page.locator('a[href^="/jobs/"]');
    await page.waitForFunction(() => Array.from(globalThis.document.querySelectorAll('a[href^="/jobs/"]'))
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

export const scrapeHireDoorJobs = async ({ maxJobs = 0, onLog = null, shouldCancel = null, maxRetries = 2, headless = true } = {}) => {
  const creds = await getRawScraperCredentials();
  const email = creds?.scraperEmail || process.env.HIREDOOR_EMAIL || '';
  const password = creds?.scraperPassword || process.env.HIREDOOR_PASSWORD || '';

  const log = (msg) => {
    logger.info({ source: 'hiredoor' }, msg);
    if (typeof onLog === 'function') onLog(msg);
  };

  return runWithBrowserContext({
    sourceId: 'hiredoor',
    headless,
    maxRetries,
    fn: async (context) => {
    const page = await context.newPage();

    if (email && password) {
      log('Attempting HireDoor sign-in in Chromium...');
      await page.goto('https://hiredoor.in/login', { waitUntil: 'domcontentloaded', timeout: 25000 });
      await page.waitForTimeout(1500);

      const hasGate = await page.evaluate(() =>
        /captcha|turnstile|recaptcha|hcaptcha|verify you are human/i.test(globalThis.document.body?.innerText || '')
      );
      if (hasGate) {
        throw new Error('HireDoor presented a CAPTCHA or anti-bot gate; automated login aborted.');
      }

      const emailInput = page.locator('input[type="email"]').first();
      const passInput = page.locator('input[type="password"]').first();
      if ((await emailInput.count()) > 0 && (await passInput.count()) > 0) {
        await emailInput.fill(email);
        await passInput.fill(password);
        await page.locator('form button[type="submit"], button:has-text("Sign in")').last().click();
        await page.waitForTimeout(3000);
        const oauthNotice = await page.evaluate(() =>
          /uses google\/linkedin sign-in|set a password/i.test(globalThis.document.body?.innerText || '')
        );
        if (oauthNotice) {
          log('Note: HireDoor account uses Google/LinkedIn OAuth (no password set). Extracting public listings from latest-jobs & jobs...');
        } else {
          log(`Signed in to HireDoor (current URL: ${page.url()})`);
        }
      }
    }

    await context.route('**/*', (route) => {
      const type = route.request().resourceType();
      if (type === 'image' || type === 'stylesheet' || type === 'font' || type === 'media') {
        return route.abort();
      }
      return route.continue();
    });

    const rawCards = [];
    const seenHrefs = new Set();

    for (const path of ['/latest-jobs', '/jobs']) {
      if (path === '/jobs' && rawCards.length > 0) break;
      if (shouldCancel?.()) {
        log('HireDoor scrape cancelled by admin.');
        break;
      }
      log(`Scanning https://hiredoor.in${path} ...`);
      let navigated = false;
      for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
        try {
          await page.goto(`https://hiredoor.in${path}`, { waitUntil: 'domcontentloaded', timeout: 25000 });
          navigated = true;
          break;
        } catch (err) {
          if (attempt >= maxRetries) throw err;
          log(`Retrying https://hiredoor.in${path} (${attempt + 1}/${maxRetries}) after timeout...`);
          await page.waitForTimeout(1200 * (attempt + 1));
        }
      }
      if (!navigated) continue;
      await page.waitForFunction(() => Array.from(globalThis.document.querySelectorAll('a[href^="/jobs/"]')).some((a) => (a.innerText || '').includes('\n')), null, { timeout: 10000 }).catch(() => {});

      let staleScrolls = 0;
      for (let step = 0; step < 12; step += 1) {
        if (shouldCancel?.()) break;
        const pageCards = await page.evaluate((catSlugs) => {
          const catSet = new Set(catSlugs);
          const out = [];
          for (const a of globalThis.document.querySelectorAll('a[href^="/jobs/"]')) {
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
        for (const c of pageCards) {
          if (!seenHrefs.has(c.href)) {
            seenHrefs.add(c.href);
            rawCards.push(c);
            addedOnStep += 1;
          }
        }

        const loadMoreBtn = page.locator('button:has-text("Load more"), button:has-text("Show more"), a:has-text("Next")').first();
        if ((await loadMoreBtn.count()) > 0 && (await loadMoreBtn.isVisible().catch(() => false))) {
          await loadMoreBtn.click().catch(() => {});
          await page.waitForTimeout(800);
          staleScrolls = 0;
          continue;
        }

        await page.evaluate(() => globalThis.window.scrollTo(0, globalThis.document.body.scrollHeight));
        await page.waitForTimeout(500);
        if (addedOnStep === 0) staleScrolls += 1;
        else staleScrolls = 0;
        if (staleScrolls >= 1) break;
      }
    }
    log(`Found ${rawCards.length} unique HireDoor listings.`);

    const [existingAtsJobs, existingCompanies] = await Promise.all([
      listAllJobsRaw().catch(() => []),
      listAllCompaniesRaw().catch(() => []),
    ]);
    const existingCompMap = new Map(existingCompanies.map((c) => [c.companyId, c]));
    const extracted = [];
    const cardsToProcess = maxJobs > 0 ? rawCards.slice(0, maxJobs) : rawCards;

    const detailExternalLinks = new Map();
    const queue = [...cardsToProcess];
    const concurrency = Math.min(6, Math.max(1, queue.length));
    let detailIdx = 0;

    const runDetailWorker = async (workerPage) => {
      while (queue.length > 0) {
        if (shouldCancel?.()) return;
        const card = queue.shift();
        if (!card) return;
        const current = (detailIdx += 1);
        if (current === 1 || current % 20 === 0 || current === cardsToProcess.length) {
          log(`Checking job details (${current}/${cardsToProcess.length})...`);
        }
        const slug = card.href.replace(/^\/jobs\//, '').split(/[?#]/)[0].trim();
        try {
          await workerPage.goto(`https://hiredoor.in${card.href}`, { waitUntil: 'domcontentloaded', timeout: 5000 });
          await workerPage.waitForTimeout(100);
          const ext = await workerPage.evaluate(() => {
            const links = Array.from(globalThis.document.querySelectorAll('a[href^="http"]'))
              .map((a) => ({ href: a.href, text: (a.innerText || '').trim().toLowerCase() }))
              .filter((l) => !/hiredoor\.in|linkedin\.com|twitter\.com|facebook\.com|instagram\.com|youtube\.com|wa\.me|whatsapp\.com|t\.me/i.test(l.href));

            const applyLink = links.find((l) => /apply|career|website|visit|company\s*site|official\s*site/i.test(l.text)) || links[0];

            const buttons = Array.from(globalThis.document.querySelectorAll('button, a.btn, a.button'))
              .map((b) => ({ text: (b.innerText || '').trim().toLowerCase(), onclick: b.getAttribute('onclick') || '', href: b.href || '' }))
              .filter((b) => b.href && b.href.startsWith('http') && !/hiredoor\.in|linkedin\.com|whatsapp\.com|wa\.me|t\.me/i.test(b.href));

            const buttonLink = buttons.find((b) => /apply|career|website|visit|company/i.test(b.text)) || buttons[0];

            const text = globalThis.document.body?.innerText || '';
            const hasLoginOrPremiumGate = Array.from(globalThis.document.querySelectorAll('a[href], button')).some((el) =>
              /\/login|mode=signup|#pricing|upgrade to apply|unlock apply|sign in to apply/i.test(
                `${el.getAttribute('href') || ''} ${el.innerText || ''}`
              )
            );
            const emailMatch = text.match(/\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/);
            const phoneMatch = text.match(/(?:\+91[\s-]?\d{5}[\s-]?\d{5}|\+91[\s-]?\d{2,4}[\s-]?\d{6,8})/);

            return {
              externalUrl: applyLink?.href || buttonLink?.href || '',
              hasLoginOrPremiumGate,
              email: emailMatch ? emailMatch[0] : '',
              phone: phoneMatch ? phoneMatch[0] : '',
            };
          });
          if (ext.externalUrl || ext.email || ext.phone) {
            detailExternalLinks.set(slug, ext);
          }
        } catch {
          // continue gracefully
        }
      }
    };

    const workerPages = [page];
    for (let i = 1; i < concurrency; i += 1) {
      workerPages.push(await context.newPage());
    }
    await Promise.all(workerPages.map((wp) => runDetailWorker(wp)));
    if (shouldCancel?.()) log('HireDoor scrape cancelled by admin.');

    const companyMap = new Map();
    let verifiedThisRun = 0;
    let skippedUnverified = 0;
    for (const card of cardsToProcess) {
      const parsed = parseHireDoorCard(card.href, card.text);
      if (!parsed) continue;
      const companyId = makeCompanyId(parsed.companyName);
      const detailExt = detailExternalLinks.get(parsed.slug) || {};

      // Only use existing company data if it actually matches this company
      let comp = companyMap.get(companyId);
      const existingComp = existingCompMap.get(companyId);
      
      // Verify the existing company actually matches (check domain/website)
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
        (existingComp.name.toLowerCase().replace(/[^a-z0-9]/g, '') === companyId)
      );
      
      if (!comp) {
        comp = existingMatches ? existingComp : {
          companyId,
          name: parsed.companyName,
          domain: `${companyId}.com`,
          officialWebsite: detailExt.externalUrl && isSafeExternalUrl(detailExt.externalUrl) ? new URL(detailExt.externalUrl).origin : '',
          country: 'India',
        };
      }
      
      // Only run slow enrichment for companies without an official URL yet
      if (!comp.lastVerifiedAt && !comp.officialWebsite && verifiedThisRun < 5 && !existingMatches) {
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
        description: parsed.description,
        location: parsed.location,
        country: 'India',
        workMode: parsed.workMode,
        employmentType: parsed.employmentType,
        experienceLevel: parsed.experienceLevel,
        applyUrl: parsed.jobUrl,
        postedAt: parsed.postedAt,
      });

      const atsResolved = resolveOfficialApplyUrlFromAtsJobs(baseJob, existingAtsJobs);
      const detailUrl = detailExt.externalUrl && isSafeExternalUrl(detailExt.externalUrl) ? detailExt.externalUrl : '';
      const officialFallback = comp.careersUrl || comp.officialWebsite || '';
      const resolvedOriginalUrl = atsResolved || detailUrl || officialFallback;

      // STRICT: Never save if the resolved URL is still an aggregator
      if (!resolvedOriginalUrl || /hiredoor\.in|linkedin\.com|whatsapp\.com|wa\.me|t\.me/i.test(resolvedOriginalUrl)) {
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
    log(`HireDoor scrape complete: fetched ${extracted.length}, skippedUnverified ${skippedUnverified}, inserted ${batchRes.inserted}, updated ${batchRes.updated}, duplicates ${batchRes.duplicates}`);
    return { fetched: extracted.length, skippedUnverified, ...batchRes, jobs: extracted };
    },
  });
};