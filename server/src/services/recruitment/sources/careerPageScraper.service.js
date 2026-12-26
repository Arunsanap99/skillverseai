import { basePay, officialPosting, validEmployer } from '../posting.js';
import { normalizeAtsJob } from '../ats/atsBase.js';
import { runWithBrowserContext } from '../browserManager.service.js';
import { CURATED_VERIFIED_EMPLOYERS } from '../curatedEmployers.js';
import { isSafeExternalUrl, makeCompanyId } from '../security.js';
import { validateJobRecord } from '../jobValidator.service.js';
import { logger } from '../../../config/logger.js';

const extractJobPostingJsonLd = (blocks = [], company = {}) => {
  const jobs = [];
  for (const raw of blocks) {
    try {
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed) ? parsed : parsed['@graph'] ? parsed['@graph'] : [parsed];
      for (const item of list) {
        if (!item || !/JobPosting/i.test(String(item['@type'] || ''))) continue;
        const loc = item.jobLocation?.address?.addressLocality ||
          item.jobLocation?.[0]?.address?.addressLocality ||
          item.jobLocationType ||
          company.country ||
          'India';
        jobs.push(
          normalizeAtsJob({
            company: {
              companyId: makeCompanyId(company.domain || company.name),
              name: item.hiringOrganization?.name || company.name,
              officialDomain: company.domain || '',
              officialWebsite: company.officialWebsite || '',
              careersUrl: company.careersUrl || '',
              verified: true,
            },
            source: 'company_careers_chromium',
            sourceJobId: item.identifier?.value || item.url || `${company.domain}_${item.title}`,
            title: item.title,
            description: item.description || '',
            location: String(loc || ''),
            employmentType: Array.isArray(item.employmentType) ? item.employmentType[0] : item.employmentType,
            ...basePay(item.baseSalary),
            applyUrl: item.url ? new URL(item.url, company.careersUrl).href : '',
            applicationType: 'direct_employer',
            hasJsonLdJobPosting: true,
            requisitionId: item.identifier?.value || undefined,
            postedAt: item.datePosted || undefined,
            deadline: item.validThrough || undefined,
          })
        );
      }
    } catch {
      // ignore malformed JSON-LD
    }
  }
  return jobs;
};

/**
 * Scrape public official employer career pages (non-ATS HTML / JobPosting JSON-LD)
 * using the centralized Chromium Browser Manager. Immediately skips any page with a CAPTCHA/login gate.
 */
export const scrapeVerifiedCareerPages = async ({ employers = null, limit = 8, maxJobsPerCompany = 15 } = {}) => {
  const targets = (Array.isArray(employers) && employers.length > 0
    ? employers
    : CURATED_VERIFIED_EMPLOYERS.filter((e) => !e.atsProvider && e.careersUrl && isSafeExternalUrl(e.careersUrl))
  ).slice(0, limit);

  const collected = [];
  const summary = [];

  await runWithBrowserContext({
    sourceId: 'company_careers_chromium',
    headless: true,
    persistSession: false,
    fn: async (context) => {
      const page = await context.newPage();
      for (const emp of targets) {
        if (!isSafeExternalUrl(emp.careersUrl) || /hiredoor/i.test(emp.careersUrl)) continue;
        try {
          await page.goto(emp.careersUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });
          await page.waitForTimeout(1500);

          const pageData = await page.evaluate(() => {
            const bodyText = globalThis.document.body?.innerText || '';
            const hasGate = /captcha|turnstile|recaptcha|hcaptcha|verify you are human|access denied/i.test(bodyText);
            const ldBlocks = Array.from(globalThis.document.querySelectorAll('script[type="application/ld+json"]')).map((el) => el.textContent || '');
            const jobAnchors = Array.from(globalThis.document.querySelectorAll('a[href]'))
              .map((a) => ({ href: a.href, text: (a.innerText || '').trim().replace(/\s+/g, ' ') }))
              .filter((a) => {
                if (!a.href || a.text.length < 8 || a.text.length > 100) return false;
                if (/^(skip to|log\s?in|sign\s?(in|up)|register|access |home|mission|about|contact|culture|benefits|life at|teams?|locations?|faq|blog|privacy|terms)/i.test(a.text)) return false;
                if (/login|sign-?in|register|privacy|terms|#content|#main/i.test(a.href)) return false;
                return /(?:boards\.greenhouse\.io|jobs\.(?:eu\.)?lever\.co|jobs\.ashbyhq\.com|apply\.workable\.com|jobs\.smartrecruiters\.com|myworkdayjobs\.com)\/.+\/.+|[?&](?:gh_jid|jobId)=/i.test(a.href);
              });
            return { hasGate, ldBlocks, jobAnchors };
          });

          if (pageData.hasGate) {
            summary.push({ company: emp.name, status: 'skipped_gate', count: 0 });
            continue;
          }

          let empJobs = extractJobPostingJsonLd(pageData.ldBlocks, emp).slice(0, maxJobsPerCompany);
          if (empJobs.length === 0) {
            const seenUrls = new Set();
            for (const a of pageData.jobAnchors) {
              if (!isSafeExternalUrl(a.href) || seenUrls.has(a.href)) continue;
              seenUrls.add(a.href);
              if (/^(careers?|jobs?|view all|see all|explore|join us|apply now)$/i.test(a.text)) continue;
              const candidate = normalizeAtsJob({
                company: {
                  companyId: makeCompanyId(emp.domain || emp.name),
                  name: emp.name,
                  officialDomain: emp.domain || '',
                  officialWebsite: emp.officialWebsite || '',
                  careersUrl: emp.careersUrl,
                  verified: true,
                },
                source: 'company_careers_chromium',
                sourceJobId: a.href,
                title: a.text,
                description: '',
                location: emp.country || '',
                applyUrl: a.href,
                directApplyUrl: a.href,
                applicationType: 'direct_employer',
              });
              if (!validateJobRecord(candidate).valid) continue;
              empJobs.push(candidate);
              if (empJobs.length >= maxJobsPerCompany) break;
            }
          }

          collected.push(...empJobs);
          summary.push({ company: emp.name, status: 'ok', count: empJobs.length });
        } catch (err) {
          logger.warn({ company: emp.name, err: err.message }, '[CareerPageChromium] Skip failed page');
          summary.push({ company: emp.name, status: 'error', count: 0, error: err.message });
        }
      }
    },
  });

  const jobs = collected.filter(j => validEmployer(j.companyName) && officialPosting(j));
  return { fetched: jobs.length, summary, jobs };
};
