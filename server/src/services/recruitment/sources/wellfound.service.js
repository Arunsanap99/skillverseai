import { runWithBrowserContext } from '../browserManager.service.js';

class WellfoundChromiumService {
  constructor() {
    this.sourceId = 'wellfound';
    this.baseUrl = 'https://wellfound.com';
    this.searchUrl = 'https://wellfound.com/jobs';
  }

  async searchJobs(keywords = [], location = '', options = {}) {
    return await runWithBrowserContext({
      sourceId: this.sourceId,
      headless: options.headless !== false,
      persistSession: false,
      fn: async (context) => {
        const page = await context.newPage();
        
        try {
          const searchQuery = keywords.join(' ');
          const url = `${this.searchUrl}?search=${encodeURIComponent(searchQuery)}&location=${encodeURIComponent(location)}`;
          
          await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
          await page.waitForSelector('[data-test="JobSearchResult"]', { timeout: 15000 }).catch(() => {});
          
          const jobs = await page.evaluate(() => {
            const results = [];
            const cards = globalThis.document.querySelectorAll('[data-test="JobSearchResult"]');
            
            cards.forEach(card => {
              try {
                const titleEl = card.querySelector('[data-test="JobTitle"]');
                const companyEl = card.querySelector('[data-test="CompanyName"]');
                const locationEl = card.querySelector('[data-test="JobLocation"]');
                const linkEl = card.querySelector('a[href*="/jobs/"]');
                
                if (titleEl && companyEl && linkEl) {
                  const title = titleEl.textContent?.trim();
                  const company = companyEl.textContent?.trim();
                  const location = locationEl?.textContent?.trim() || '';
                  const jobUrl = linkEl.href;
                  
                  results.push({ title, company, location, jobUrl, source: 'wellfound' });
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
      await page.waitForSelector('[data-test="JobApplyButton"]', { timeout: 10000 }).catch(() => {});
      
      const detail = await page.evaluate(() => {
        const applyBtn = globalThis.document.querySelector('[data-test="JobApplyButton"]');
        const externalLink = applyBtn?.href || '';
        
        const descEl = globalThis.document.querySelector('[data-test="JobDescription"]');
        const description = descEl?.textContent?.trim() || '';
        
        const salaryEl = globalThis.document.querySelector('[data-test="JobCompensation"]');
        const salary = salaryEl?.textContent?.trim() || '';
        
        return { externalLink, description, salary };
      });
      
      const companyUrl = this.extractCompanyCareerUrl(detail.externalLink);
      
      return {
        ...baseJob,
        applyUrl: companyUrl || detail.externalLink,
        description: detail.description,
        salary: detail.salary,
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
      const blockedDomains = ['wellfound.com', 'angel.co', 'linkedin.com', 'indeed.com', 'glassdoor.com', 'ziprecruiter.com'];
      if (blockedDomains.some(d => u.hostname.includes(d))) return null;
      return url;
    } catch {
      return null;
    }
  }
}

export const scrapeWellfoundJobs = async (options = {}) => {
  const service = new WellfoundChromiumService();
  return { jobs: await service.searchJobs(options.keywords || ['software'], options.location || '', options) };
};

export default new WellfoundChromiumService();