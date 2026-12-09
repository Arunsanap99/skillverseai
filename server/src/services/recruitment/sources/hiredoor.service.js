import { chromium } from 'playwright';
import { getRawScraperCredentials, listAllJobsRaw, upsertCompany, upsertJobsBatch } from '../recruitmentDb.service.js';
import { normalizeAtsJob } from '../ats/atsBase.js';
import { makeCompanyId } from '../security.js';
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

export async function backfillHireDoorOriginalUrls() {
  const allJobs = await listAllJobsRaw();
  const hdJobs = allJobs.filter((j) => j.source === 'hiredoor' && !j.originalApplyUrl);
  const atsJobs = allJobs.filter((j) => j.source !== 'hiredoor' && j.applyUrl && !/hiredoor\.in/i.test(j.applyUrl));
  const updates = [];
  for (const j of hdJobs) {
    const resolved = resolveOfficialApplyUrlFromAtsJobs(j, atsJobs);
    if (resolved) {
      updates.push({
        ...j,
        originalApplyUrl: resolved,
        applyUrlVerifiedAt: new Date().toISOString(),
      });
    }
  }
  if (updates.length > 0) {
    await upsertJobsBatch(updates);
  }
  return { totalHireDoor: allJobs.filter((j) => j.source === 'hiredoor').length, missingBefore: hdJobs.length, resolved: updates.length, unresolved: hdJobs.length - updates.length };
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
    .filter((l) => l && l.length > 2 && l !== 'View' && !/^\d+$/.test(l) && !/^Free in /i.test(l) && !/^🌍/.test(l));

  if (lines.length < 2) return null;
  const title = lines[0];
  const companyName = lines[1];
  if (!title || /create your account|sign in|log in/i.test(title)) return null;

  const joined = lines.join(' · ');
  const lower = joined.toLowerCase();
  const employmentType = lower.includes('internship') ? 'internship' : lower.includes('contract') ? 'contract' : 'full-time';
  const workMode = lower.includes('remote') ? 'remote' : lower.includes('hybrid') ? 'hybrid' : 'onsite';
  const experienceLevel =
    lower.includes('internship') ? 'internship' : lower.includes('fresher') || lower.includes('0–1') || lower.includes('0-1') ? 'fresher' : lower.includes('1–3') || lower.includes('1-3') ? 'junior' : 'experienced';

  const postedLine = lines.find((l) => /\d+\s*[mhdw]\s*ago/i.test(l)) || '';
  const salaryLine = lines.find((l) => /₹|\$|lpa|\/month/i.test(l)) || '';
  const locationLine = lines[lines.length - 1] && !/not disclosed/i.test(lines[lines.length - 1]) ? lines[lines.length - 1] : 'India';

  return {
    slug: href.replace(/^\/jobs\//, '').split(/[?#]/)[0].trim(),
    jobUrl: `https://hiredoor.in${href}`,
    title,
    companyName,
    employmentType,
    workMode,
    experienceLevel,
    location: locationLine,
    salaryText: salaryLine || undefined,
    postedAt: parseRelativePostedAt(postedLine),
    description: lines.join('\n'),
  };
}

export const scrapeHireDoorJobs = async ({ maxJobs = 0, onLog = null, shouldCancel = null, maxRetries = 2 } = {}) => {
  const creds = await getRawScraperCredentials();
  const email = creds?.scraperEmail || process.env.HIREDOOR_EMAIL || '';
  const password = creds?.scraperPassword || process.env.HIREDOOR_PASSWORD || '';

  const log = (msg) => {
    logger.info({ source: 'hiredoor' }, msg);
    if (typeof onLog === 'function') onLog(msg);
  };

  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    });
    const page = await context.newPage();

    if (email && password) {
      log('Attempting HireDoor sign-in in Chromium...');
      await page.goto('https://hiredoor.in/login', { waitUntil: 'domcontentloaded', timeout: 25000 });
      await page.waitForTimeout(1500);

      const hasGate = await page.evaluate(() =>
        /captcha|turnstile|recaptcha|hcaptcha|verify you are human/i.test(document.body?.innerText || '')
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
          /uses google\/linkedin sign-in|set a password/i.test(document.body?.innerText || '')
        );
        if (oauthNotice) {
          log('Note: HireDoor account uses Google/LinkedIn OAuth (no password set). Extracting public listings from latest-jobs & jobs...');
        } else {
          log(`Signed in to HireDoor (current URL: ${page.url()})`);
        }
      }
    }

    const rawCards = [];
    const seenHrefs = new Set();

    for (const path of ['/latest-jobs', '/jobs']) {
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
      await page.waitForTimeout(2000);

      // Handle dynamic content, infinite scroll, or "Load More" pagination
      let staleScrolls = 0;
      for (let step = 0; step < 12; step += 1) {
        if (shouldCancel?.()) break;
        const pageCards = await page.evaluate((catSlugs) => {
          const catSet = new Set(catSlugs);
          const out = [];
          for (const a of document.querySelectorAll('a[href^="/jobs/"]')) {
            const href = a.getAttribute('href') || '';
            const slug = href.replace(/^\/jobs\//, '').split(/[?#]/)[0].trim();
            if (!slug || slug.includes('/') || catSet.has(slug.toLowerCase()) || slug.length < 14) continue;
            const text = (a.innerText || '').trim();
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
          await page.waitForTimeout(1500);
          staleScrolls = 0;
          continue;
        }

        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.waitForTimeout(1000);
        if (addedOnStep === 0) staleScrolls += 1;
        else staleScrolls = 0;
        if (staleScrolls >= 2) break;
      }
    }

    const existingAtsJobs = await listAllJobsRaw().catch(() => []);
    const extracted = [];
    const cardsToProcess = maxJobs > 0 ? rawCards.slice(0, maxJobs) : rawCards;
    for (const card of cardsToProcess) {
      const parsed = parseHireDoorCard(card.href, card.text);
      if (!parsed) continue;
      const companyId = makeCompanyId(parsed.companyName);
      const baseJob = normalizeAtsJob({
        company: { companyId, name: parsed.companyName, domain: `${companyId}.com` },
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
      const resolvedOriginalUrl = resolveOfficialApplyUrlFromAtsJobs(baseJob, existingAtsJobs);
      extracted.push({
        ...baseJob,
        sourceUrl: parsed.jobUrl,
        originalApplyUrl: resolvedOriginalUrl,
        applyUrlVerifiedAt: resolvedOriginalUrl ? new Date().toISOString() : undefined,
      });
    }

    const companyMap = new Map();
    for (const j of extracted) {
      if (!companyMap.has(j.companyId)) {
        companyMap.set(j.companyId, {
          companyId: j.companyId,
          name: j.companyName,
          domain: `${j.companyId}.com`,
          country: 'India',
          atsProvider: 'custom',
          atsIdentifier: j.companyId,
          verified: false,
        });
      }
    }
    for (const c of companyMap.values()) {
      await upsertCompany(c);
    }

    const batchRes = await upsertJobsBatch(extracted);
    log(`HireDoor scrape complete: fetched ${extracted.length}, inserted ${batchRes.inserted}, updated ${batchRes.updated}, duplicates ${batchRes.duplicates}`);
    return { fetched: extracted.length, ...batchRes };
  } finally {
    await browser.close();
  }
};
