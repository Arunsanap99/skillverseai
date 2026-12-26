import { runWithBrowserContext } from '../browserManager.service.js';

class BuiltInChromiumService {
  constructor() {
    this.sourceId = 'builtin';
    this.baseUrl = 'https://builtin.com';
    this.searchUrl = 'https://builtin.com/jobs';
  }

  async searchJobs(keywords = [], location = '', options = {}) {
    return await runWithBrowserContext({
      sourceId: this.sourceId,
      headless: options.headless !== false,
      persistSession: false,
      fn: async (context) => {
        const page = await context.newPage();
        
        try {
          const searchQuery = keywords.join('%20');
          const url = `${this.searchUrl}?search=${searchQuery}&location=${encodeURIComponent(location)}`;
          
          await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
          await page.waitForSelector('[data-testid="job-card"]', { timeout: 15000 }).catch(() => {});
          
          const jobs = await page.evaluate(() => {
            const results = [];
            const cards = globalThis.document.querySelectorAll('[data-testid="job-card"]');
            
            cards.forEach(card => {
              try {
                const titleEl = card.querySelector('[data-testid="job-title"]');
                const companyEl = card.querySelector('[data-testid="company-name"]');
                const locationEl = card.querySelector('[data-testid="job-location"]');
                const linkEl = card.querySelector('a[href*="/job/"]');
                
                if (titleEl && companyEl && linkEl) {
                  const title = titleEl.textContent?.trim();
                  const company = companyEl.textContent?.trim();
                  const location = locationEl?.textContent?.trim() || '';
                  const jobUrl = linkEl.href;
                  
                  results.push({ title, company, location, jobUrl, source: 'builtin' });
                }
              } catch (e) {}
            });
            
            return results;
          });
          
          const detailedJobs = [];
          for (const job of jobs.slice(0, options.limit || 20)) {
            const detail = await this.getJobDetails(page, job.jobUrl, job);
            if (detail) detailedJobs.push(detail);
          }
          
          return detailedJobs;
        } finally {
          await page.close();
        }
      }
    });
  }

  async getJobDetails(page, jobUrl, baseJob) {
    try {
      await page.goto(jobUrl, { waitUntil: 'networkidle', timeout: 20000 });
      await page.waitForSelector('[data-testid="apply-button"]', { timeout: 10000 }).catch(() => {});
      
      const detail = await page.evaluate(() => {
        const applyBtn = globalThis.document.querySelector('[data-testid="apply-button"]');
        const externalLink = applyBtn?.href || '';
        
        const descEl = globalThis.document.querySelector('[data-testid="job-description"]');
        const description = descEl?.textContent?.trim() || '';
        
        return { externalLink, description };
      });
      
      const companyUrl = this.extractCompanyCareerUrl(detail.externalLink);
      
      return {
        ...baseJob,
        applyUrl: companyUrl || detail.externalLink,
        description: detail.description,
        sourceUrl: jobUrl,
        isDirectCompanyUrl: !!companyUrl
      };
    } catch (e) {
      return { ...baseJob, applyUrl: jobUrl, sourceUrl: jobUrl, isDirectCompanyUrl: false };
    }
  }

  extractCompanyCareerUrl(url) {
    if (!url) return null;
    try {
      const u = new URL(url);
      const blockedDomains = ['builtin.com', 'linkedin.com', 'indeed.com', 'glassdoor.com', 'ziprecruiter.com', 'lever.co', 'greenhouse.io'];
      if (blockedDomains.some(d => u.hostname.includes(d))) return null;
      return url;
    } catch {
      return null;
    }
  }
}

export const scrapeBuiltInJobs = async (options = {}) => {
  const service = new BuiltInChromiumService();
  return { jobs: await service.searchJobs(options.keywords || ['software'], options.location || '', options) };
};

export default new BuiltInChromiumService();