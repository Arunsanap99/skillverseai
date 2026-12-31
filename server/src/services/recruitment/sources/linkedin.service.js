import { runWithBrowserContext } from '../browserManager.service.js';
import { sanitizeListingUrl } from '../directApply.service.js';

/**
 * Build a safe public LinkedIn Jobs search link for a role or employer.
 * Never fabricates a LinkedIn job ID and never bypasses authwalls/rate limits.
 */
export const buildLinkedInJobSearchUrl = ({ title = '', companyName = '', location = '' } = {}) => {
  const kw = [companyName, title].map((v) => String(v || '').trim()).filter(Boolean).join(' ').trim();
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
} = {}) =>
  runWithBrowserContext({
    sourceId: 'linkedin',
    persistSession: false,
    maxRetries: 0,
    fn: async (context) => {
      const page = await context.newPage();
      const params = new URLSearchParams({ keywords, location });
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

      const jobs = rawJobs.map((j) => {
        let cleanUrl = sanitizeListingUrl(j.rawUrl);
        if (cleanUrl) {
          try {
            const u = new URL(cleanUrl);
            ['position', 'pageNum', 'refId', 'trackingId', 'trk', 'trkInfo'].forEach((k) => u.searchParams.delete(k));
            cleanUrl = u.href;
          } catch {
            // keep sanitized url
          }
        }
        return {
          companyName: j.companyName,
          title: j.title,
          location: j.location,
          originalSourceUrl: cleanUrl,
          sourceUrl: cleanUrl,
          postedAt: j.postedAt || null,
          source: 'linkedin',
        };
      });
      return { jobs };
    },
  });
