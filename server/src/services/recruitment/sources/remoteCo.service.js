import { runWithBrowserContext } from '../browserManager.service.js';

class RemoteCoChromiumService {
  constructor() {
    this.sourceId = 'remote_co';
    this.baseUrl = 'https://remote.co';
    this.searchUrl = 'https://remote.co/remote-jobs/';
  }

  async searchJobs(keywords = [], location = '', options = {}) {
    return await runWithBrowserContext({
      sourceId: this.sourceId,
      headless: options.headless !== false,
      persistSession: false,
      fn: async (context) => {
        const page = await context.newPage();
        
        try {
          const searchQuery = keywords.join('-');
          const url = `${this.searchUrl}search/${encodeURIComponent(searchQuery)}/`;
          
          await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
          await page.waitForSelector('.job_listing', { timeout: 15000 }).catch(() => {});
          
          const jobs = await page.evaluate(() => {
            const results = [];
            const cards = globalThis.document.querySelectorAll('.job_listing');
            
            cards.forEach(card => {
              try {
                const titleEl = card.querySelector('.job_title a') || card.querySelector('h3 a');
                const companyEl = card.querySelector('.company_name') || card.querySelector('.job_company');
                const locationEl = card.querySelector('.job_location') || card.querySelector('.location');
                const linkEl = card.querySelector('a[href*="/job/"]') || card.querySelector('.job_title a');
                
                if (titleEl && companyEl && linkEl) {
                  const title = titleEl.textContent?.trim();
                  const company = companyEl.textContent?.trim();
                  const location = locationEl?.textContent?.trim() || 'Remote';
                  const jobUrl = linkEl.href;
                  
                  results.push({ title, company, location, jobUrl, source: 'remote_co' });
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
      await page.waitForSelector('.apply_button, a[href*="apply"]', { timeout: 10000 }).catch(() => {});
      
      const detail = await page.evaluate(() => {
        const applyBtn = globalThis.document.querySelector('.apply_button') || globalThis.document.querySelector('a[href*="apply"]');
        const externalLink = applyBtn?.href || '';
        
        const descEl = globalThis.document.querySelector('.job_description') || globalThis.document.querySelector('.description');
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
      const blockedDomains = ['remote.co', 'linkedin.com', 'indeed.com', 'glassdoor.com', 'ziprecruiter.com', 'lever.co', 'greenhouse.io'];
      if (blockedDomains.some(d => u.hostname.includes(d))) return null;
      return url;
    } catch {
      return null;
    }
  }
}

export const scrapeRemoteCoJobs = async (options = {}) => {
  const service = new RemoteCoChromiumService();
  return { jobs: await service.searchJobs(options.keywords || ['software'], options.location || '', options) };
};

export default new RemoteCoChromiumService();