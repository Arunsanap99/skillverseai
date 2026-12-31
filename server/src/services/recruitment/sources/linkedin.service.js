import { runWithBrowserContext } from '../browserManager.service.js';
import { buildVerifiedVacancyIndex, sanitizeListingUrl } from '../directApply.service.js';
import { resolveDirectApplyUrl } from '../directApplyResolver.service.js';
import { listAllJobsRaw } from '../recruitmentDb.service.js';

/**
 * Extract and normalize an exact canonical LinkedIn job URL:
 *   https://www.linkedin.com/jobs/view/{jobId}/
 * Strictly rejects search pages, authwalls, company pages, and non-numeric/fake IDs.
 */
export const extractCanonicalLinkedInJobUrl = (rawUrl = '') => {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const clean = sanitizeListingUrl(rawUrl);
  if (!clean) return '';
  try {
    const u = new URL(clean);
    const host = u.hostname.toLowerCase();
    if (!/(?:^|\.)linkedin\.com$/i.test(host)) return '';
    if (/\/jobs\/search/i.test(u.pathname) || /\/(?:login|authwall|checkpoint|signup|challenge)/i.test(u.pathname)) {
      return '';
    }
    const directId = u.pathname.match(/\/jobs\/view\/(?:[^/]*-)?(\d{6,})(?:\/|$)/i);
    const currentJobId = u.searchParams.get('currentJobId');
    const jobId = directId?.[1] || (currentJobId && /^\d{6,}$/.test(currentJobId) ? currentJobId : '');
    if (!jobId) return '';
    return `https://www.linkedin.com/jobs/view/${jobId}/`;
  } catch {
    return '';
  }
};

/**
 * Build a safe public LinkedIn Jobs search link for a role or employer.
 * Never fabricates a LinkedIn job ID and never bypasses authwalls/rate limits.
 */
export const buildLinkedInJobSearchUrl = ({ title = '', companyName = '', location = '', experience = '' } = {}) => {
  const kw = [companyName, title, experience].map((v) => String(v || '').trim()).filter(Boolean).join(' ').trim();
  if (!kw) return '';
  const params = new URLSearchParams({ keywords: kw });
  const loc = String(location || '').trim();
  if (loc && !/^(?:global|worldwide|not specified|n\/a)$/i.test(loc)) {
    params.set('location', loc);
  }
  return `https://www.linkedin.com/jobs/search/?${params.toString()}`;
};

// Public search only. Never sign in, use saved cookies, or bypass 429/authwall/challenges.
export const scrapeLinkedInJobs = async ({
  maxJobs = 30,
  keywords = 'Software Engineer',
  location = 'India',
  experience = '',
  companyName = '',
} = {}) =>
  runWithBrowserContext({
    sourceId: 'linkedin',
    persistSession: false,
    maxRetries: 0,
    fn: async (context) => {
      const page = await context.newPage();
      const kw = [companyName, keywords, experience].map((v) => String(v || '').trim()).filter(Boolean).join(' ');
      const params = new URLSearchParams({ keywords: kw || 'Software Engineer', location });
      const searchUrl = `https://www.linkedin.com/jobs/search/?${params.toString()}`;
      const response = await page.goto(searchUrl, {
        waitUntil: 'domcontentloaded',
        timeout: 25000,
      });
      const status = response?.status() || 0;
      const finalUrl = page.url();
      if (status === 429) {
        throw new Error('LinkedIn rate limited public search (HTTP 429). Scan stopped without retry.');
      }
      if (!response?.ok()) {
        throw new Error(`LinkedIn public listings unavailable (HTTP ${status || 'error'}). Scan stopped.`);
      }
      if (/authwall|checkpoint|login|challenge|signup/i.test(finalUrl)) {
        throw new Error('LinkedIn redirected to login/authwall challenge. Scan stopped.');
      }

      const rawJobs = await page.locator('.base-search-card').evaluateAll(
        (cards, limit) =>
          cards.slice(0, limit).map((card) => {
            const linkEl = card.querySelector('a.base-card__full-link, a[href*="/jobs/view/"]');
            const timeEl = card.querySelector('time');
            return {
              companyName: card.querySelector('.base-search-card__subtitle')?.textContent?.trim() || '',
              title: card.querySelector('.base-search-card__title')?.textContent?.trim() || '',
              location: card.querySelector('.job-search-card__location')?.textContent?.trim() || '',
              rawUrl: linkEl?.getAttribute('href') || '',
              postedAt: timeEl?.getAttribute('datetime') || '',
            };
          }).filter((job) => job.companyName && job.title),
        maxJobs
      );

      if (!rawJobs.length) {
        throw new Error('No public job cards returned by LinkedIn.');
      }

      const existingJobs = await listAllJobsRaw().catch(() => []);
      const vacancyIndex = buildVerifiedVacancyIndex(existingJobs);
      const seen = new Set();
      const jobs = [];
      let rejected = 0;
      let verified = 0;
      let unresolved = 0;

      for (const j of rawJobs) {
        const canonicalUrl = extractCanonicalLinkedInJobUrl(j.rawUrl);
        if (!canonicalUrl || seen.has(canonicalUrl)) {
          rejected += 1;
          continue;
        }
        seen.add(canonicalUrl);

        const resolved = await resolveDirectApplyUrl(
          {
            companyName: j.companyName,
            title: j.title,
            location: j.location,
            originalSourceUrl: canonicalUrl,
            sourceUrl: canonicalUrl,
            source: 'linkedin',
          },
          existingJobs,
          { vacancyIndex }
        );

        const isDirect = Boolean(resolved.directApplyUrl);
        if (isDirect) verified += 1;
        else unresolved += 1;

        jobs.push({
          ...resolved,
          companyName: j.companyName,
          title: j.title,
          location: j.location,
          canonicalLinkedInUrl: canonicalUrl,
          originalSourceUrl: canonicalUrl,
          sourceUrl: canonicalUrl,
          postedAt: j.postedAt || null,
          source: 'linkedin',
        });
      }

      return {
        jobs,
        stats: {
          discovered: rawJobs.length,
          verified,
          rejected,
          unresolved,
        },
      };
    },
  });
