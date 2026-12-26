import { runWithBrowserContext } from '../browserManager.service.js';
import { verifyAndEnrichCompany } from '../companyVerification.service.js';
import { getRawScraperCredentials, listAllCompaniesRaw, listAllJobsRaw, upsertCompany, upsertJobsBatch } from '../recruitmentDb.service.js';
import { normalizeAtsJob } from '../ats/atsBase.js';
import { isSafeExternalUrl, makeCompanyId } from '../security.js';
import { logger } from '../../../config/logger.js';

export function resolveOfficialApplyUrlFromAtsJobs(intJob, atsJobs = []) {
  const intComp = String(intJob.companyName || intJob.companyId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const intTitle = String(intJob.title || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!intComp || !intTitle) return '';

  for (const j of atsJobs) {
    if (!j || j.source === 'internshala' || !j.applyUrl || /internshala\.com/i.test(j.applyUrl)) continue;
    const jComp = String(j.companyName || j.companyId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!jComp || (jComp !== intComp && !jComp.includes(intComp) && !intComp.includes(jComp))) continue;
    const jTitle = String(j.title || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (jTitle === intTitle || jTitle.includes(intTitle) || intTitle.includes(jTitle)) {
      return j.applyUrl;
    }
  }
  return '';
}

function parseRelativePostedAt(text = '') {
  const m = String(text).match(/(\d+)\s*([mhdw])\s*ago/i);
  if (!m) return new Date().toISOString();
  const n = Number(m[1]) || 0;
  const unit = m[2].toLowerCase();
  const mult = unit === 'm' ? 60000 : unit === 'h' ? 3600000 : unit === 'd' ? 86400000 : 7 * 86400000;
  return new Date(Date.now() - n * mult).toISOString();
}

function parseInternshalaCard(cardEl) {
  try {
    const titleEl = cardEl.querySelector('.profile_on_detail_page, .job-title, .view_detail_button, h3, h4');
    const companyEl = cardEl.querySelector('.company_name, .company_name a, .job_company_name');
    const locationEl = cardEl.querySelector('.locations, .location_link, .job_location');
    const linkEl = cardEl.querySelector('a[href*="/internship/detail/"], a[href*="/job/detail/"]');

    const title = (titleEl?.innerText || '').trim();
    const companyName = (companyEl?.innerText || '').trim();
    const location = (locationEl?.innerText || '').trim();
    const jobUrl = linkEl?.href || '';

    if (!title || !companyName || !jobUrl) return null;

    const fullText = cardEl.innerText || '';
    const lower = fullText.toLowerCase();
    const employmentType = lower.includes('internship') ? 'internship' : 'full-time';
    const workMode = lower.includes('work from home') || lower.includes('remote') ? 'remote' : 'onsite';
    const experienceLevel = lower.includes('internship') ? 'internship' : 'fresher';

    const postedMatch = fullText.match(/(\d+)\s*(day|week|month)\s*ago/i);
    const postedAt = postedMatch ? parseRelativePostedAt(postedMatch[0]) : new Date().toISOString();

    const slugMatch = jobUrl.match(/\/(internship|job)\/detail\/([^/?#]+)/);
    const slug = slugMatch ? slugMatch[2] : jobUrl.split('/').pop() || '';

    return {
      slug,
      jobUrl,
      title,
      companyName,
      employmentType,
      workMode,
      experienceLevel,
      location: location || 'India',
      salaryText: undefined,
      postedAt,
      description: fullText,
    };
  } catch {
    return null;
  }
}

export const scrapeInternshalaJobs = async ({ maxJobs = 0, onLog = null, shouldCancel = null, maxRetries = 2, headless = true } = {}) => {
  const creds = await getRawScraperCredentials();
  const email = creds?.internshalaEmail || process.env.INTERNSHALA_EMAIL || creds?.scraperEmail || process.env.HIREDOOR_EMAIL || '';
  const password = creds?.internshalaPassword || process.env.INTERNSHALA_PASSWORD || creds?.scraperPassword || process.env.HIREDOOR_PASSWORD || '';

  const log = (msg) => {
    logger.info({ source: 'internshala' }, msg);
    if (typeof onLog === 'function') onLog(msg);
  };

  return runWithBrowserContext({
    sourceId: 'internshala',
    headless,
    maxRetries,
    fn: async (context) => {
      const page = await context.newPage();

      if (email && password) {
        log('Attempting Internshala sign-in in Chromium...');
        await page.goto('https://internshala.com/login/user', { waitUntil: 'domcontentloaded', timeout: 25000 });
        await page.waitForTimeout(1500);

        const emailInput = page.locator('#email, input[type="email"]').first();
        const passInput = page.locator('#password, input[type="password"]').first();
        if ((await emailInput.count()) > 0 && (await passInput.count()) > 0) {
          await emailInput.fill(email);
          await passInput.fill(password);
          await page.locator('button[type="submit"], .btn-primary').click();
          await page.waitForTimeout(4000);
          log(`Signed in to Internshala (current URL: ${page.url()})`);
        }
      }

      const rawCards = [];
      const seenHrefs = new Set();

      const searchUrls = [
        'https://internshala.com/internships/computer-science',
        'https://internshala.com/internships/software-development',
        'https://internshala.com/jobs/software-development',
        'https://internshala.com/internships/work-from-home',
      ];

      for (const searchUrl of searchUrls) {
        if (shouldCancel?.()) {
          log('Internshala scrape cancelled by admin.');
          break;
        }
        log(`Scanning ${searchUrl} ...`);
        let navigated = false;
        for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
          try {
            await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
            navigated = true;
            break;
          } catch (err) {
            if (attempt >= maxRetries) throw err;
            log(`Retrying ${searchUrl} (${attempt + 1}/${maxRetries}) after timeout...`);
            await page.waitForTimeout(2000 * (attempt + 1));
          }
        }
        if (!navigated) continue;
        await page.waitForTimeout(3000);

        let staleScrolls = 0;
        for (let step = 0; step < 10; step += 1) {
          if (shouldCancel?.()) break;
          const pageCards = await page.evaluate(() => {
            const out = [];
            for (const card of globalThis.document.querySelectorAll('.individual_internship, .internship_meta, .job_card, .view_detail_button')) {
              const linkEl = card.querySelector('a[href*="/internship/detail/"], a[href*="/job/detail/"]');
              if (!linkEl) continue;
              const href = linkEl.href;
              if (!href || seenHrefs.has(href)) continue;
              const text = (card.innerText || '').trim();
              if (text && text.length > 30) {
                out.push({ href, text });
              }
            }
            return out;
          });

          let addedOnStep = 0;
          for (const c of pageCards) {
            if (!seenHrefs.has(c.href)) {
              seenHrefs.add(c.href);
              rawCards.push(c);
              addedOnStep += 1;
            }
          }

          const loadMoreBtn = page.locator('button:has-text("Load more"), button:has-text("Show more"), .pagination_next').first();
          if ((await loadMoreBtn.count()) > 0 && (await loadMoreBtn.isVisible().catch(() => false))) {
            await loadMoreBtn.click().catch(() => {});
            await page.waitForTimeout(1500);
            staleScrolls = 0;
            continue;
          }

          await page.evaluate(() => globalThis.window.scrollTo(0, globalThis.document.body.scrollHeight));
          await page.waitForTimeout(1500);
          if (addedOnStep === 0) staleScrolls += 1;
          else staleScrolls = 0;
          if (staleScrolls >= 3) break;
        }
      }

      const [existingAtsJobs, existingCompanies] = await Promise.all([
        listAllJobsRaw().catch(() => []),
        listAllCompaniesRaw().catch(() => []),
      ]);
      const existingCompMap = new Map(existingCompanies.map((c) => [c.companyId, c]));
      const extracted = [];
      const cardsToProcess = maxJobs > 0 ? rawCards.slice(0, maxJobs) : rawCards;

      const detailExternalLinks = new Map();
      for (const card of cardsToProcess.slice(0, 10)) {
        try {
          await page.goto(card.href, { waitUntil: 'domcontentloaded', timeout: 15000 });
          await page.waitForTimeout(1000);
          const ext = await page.evaluate(() => {
            const links = Array.from(globalThis.document.querySelectorAll('a[href^="http"]'))
              .map((a) => ({ href: a.href, text: (a.innerText || '').trim().toLowerCase() }))
              .filter((l) => !/internshala\.com|linkedin\.com|twitter\.com|facebook\.com|instagram\.com|youtube\.com|wa\.me/i.test(l.href));
            const applyLink = links.find((l) => /apply|career|website|visit|company/i.test(l.text)) || links[0];
            const text = globalThis.document.body?.innerText || '';
            const hasLoginOrPremiumGate = Array.from(globalThis.document.querySelectorAll('a[href], button')).some((el) =>
              /login to apply|register to apply|unlock apply/i.test(
                `${el.getAttribute('href') || ''} ${el.innerText || ''}`
              )
            );
            const emailMatch = text.match(/\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/);
            const phoneMatch = text.match(/(?:\+91[\s-]?\d{5}[\s-]?\d{5}|\+91[\s-]?\d{2,4}[\s-]?\d{6,8})/);
            return {
              externalUrl: applyLink?.href || '',
              hasLoginOrPremiumGate,
              email: emailMatch ? emailMatch[0] : '',
              phone: phoneMatch ? phoneMatch[0] : '',
            };
          });
          if (ext.externalUrl || ext.email || ext.phone) {
            detailExternalLinks.set(card.slug || card.href, ext);
          }
        } catch {
          // continue gracefully
        }
      }

      const companyMap = new Map();
      let verifiedThisRun = 0;
      let skippedUnverified = 0;
      for (const card of cardsToProcess) {
        const parsed = parseInternshalaCard(card);
        if (!parsed) continue;
        const companyId = makeCompanyId(parsed.companyName);
        const detailExt = detailExternalLinks.get(parsed.slug || parsed.jobUrl) || {};

        let comp = companyMap.get(companyId) || existingCompMap.get(companyId) || {
          companyId,
          name: parsed.companyName,
          domain: `${companyId}.com`,
          officialWebsite: detailExt.externalUrl && isSafeExternalUrl(detailExt.externalUrl) ? new URL(detailExt.externalUrl).origin : '',
          country: 'India',
        };
        if (!comp.lastVerifiedAt && verifiedThisRun < 10) {
          comp = await verifyAndEnrichCompany(comp).catch(() => comp);
          verifiedThisRun += 1;
        }
        companyMap.set(companyId, comp);

        const baseJob = normalizeAtsJob({
          company: comp,
          source: 'internshala',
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

        if (!resolvedOriginalUrl || /internshala\.com/i.test(resolvedOriginalUrl)) {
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
      for (const c of companyMap.values()) {
        await upsertCompany(c);
      }

      const batchRes = await upsertJobsBatch(extracted);
      log(`Internshala scrape complete: fetched ${extracted.length}, skippedUnverified ${skippedUnverified}, inserted ${batchRes.inserted}, updated ${batchRes.updated}, duplicates ${batchRes.duplicates}`);
      return { fetched: extracted.length, skippedUnverified, ...batchRes, jobs: extracted };
    },
  });
};