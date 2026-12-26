import { runWithBrowserContext } from '../browserManager.service.js';

class HirectChromiumService {
  constructor() {
    this.sourceId = 'hirect';
    this.baseUrl = 'https://hirect.in';
    this.searchUrl = 'https://hirect.in/jobs';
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
          const url = `${this.searchUrl}?q=${encodeURIComponent(searchQuery)}&location=${encodeURIComponent(location || 'India')}`;
          
          await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
          await page.waitForSelector('.job-card, .job-item, [class*="job"]', { timeout: 15000 }).catch(() => {});
          
          const jobs = await page.evaluate(() => {
            const results = [];
            const cards = globalThis.document.querySelectorAll('.job-card, .job-item, [class*="job-card"]');
            
            cards.forEach(card => {
              try {
                const titleEl = card.querySelector('h3, .job-title, .title, .role');
                const companyEl = card.querySelector('.company-name, .company, .organization, .recruiter');
                const locationEl = card.querySelector('.location, .job-location, .city');
                const linkEl = card.querySelector('a[href*="/job/"]') || card.querySelector('a[href*="/jobs/"]') || card.querySelector('a');
                
                if (titleEl && companyEl && linkEl) {
                  const title = titleEl.textContent?.trim();
                  const company = companyEl.textContent?.trim();
                  const location = locationEl?.textContent?.trim() || 'India';
                  const jobUrl = linkEl.href;
                  
                  results.push({ title, company, location, jobUrl, source: 'hirect' });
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
      await page.waitForSelector('a[href*="apply"], .apply-btn, button[class*="apply"], a[href*="chat"]', { timeout: 10000 }).catch(() => {});
      
      const detail = await page.evaluate(() => {
        const applyBtn = globalThis.document.querySelector('a[href*="apply"]') || globalThis.document.querySelector('.apply-btn') || globalThis.document.querySelector('button[class*="apply"]') || globalThis.document.querySelector('a[href*="chat"]');
        const externalLink = applyBtn?.href || '';
        
        const descEl = globalThis.document.querySelector('.job-description, .description, .details, .job-details');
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
      const blockedDomains = ['hirect.in', 'linkedin.com', 'indeed.com', 'glassdoor.com', 'ziprecruiter.com', 'lever.co', 'greenhouse.io', 'workable.com'];
      if (blockedDomains.some(d => u.hostname.includes(d))) return null;
      return url;
    } catch {
      return null;
    }
  }
}

export const scrapeHirectJobs = async (options = {}) => {
  const service = new HirectChromiumService();
  return { jobs: await service.searchJobs(options.keywords || ['software'], options.location || '', options) };
};

export default new HirectChromiumService();