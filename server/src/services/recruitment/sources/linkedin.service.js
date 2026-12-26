import { runWithBrowserContext } from '../browserManager.service.js';

// Public search only. Never sign in or use a saved browser session.
export const scrapeLinkedInJobs = async ({ maxJobs = 30 } = {}) =>
  runWithBrowserContext({
    sourceId: 'linkedin',
    persistSession: false,
    maxRetries: 0,
    fn: async (context) => {
      const page = await context.newPage();
      const response = await page.goto('https://www.linkedin.com/jobs/search/?keywords=Software%20Engineer&location=India', {
        waitUntil: 'domcontentloaded', timeout: 25000,
      });
      if (!response?.ok() || /authwall|checkpoint|login|challenge/i.test(page.url())) {
        throw new Error('LinkedIn public listings unavailable. Scan stopped.');
      }
      const jobs = await page.locator('.base-search-card').evaluateAll((cards, limit) =>
        cards.slice(0, limit).map(card => ({
          companyName: card.querySelector('.base-search-card__subtitle')?.textContent.trim(),
          title: card.querySelector('.base-search-card__title')?.textContent.trim(),
          location: card.querySelector('.job-search-card__location')?.textContent.trim(),
        })).filter(job => job.companyName && job.title), maxJobs);
      if (!jobs.length) throw new Error('No public job cards returned by LinkedIn.');
      return { jobs };
    },
  });
