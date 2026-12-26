import { runWithBrowserContext } from '../browserManager.service.js';

class PrepInstaChromiumService {
  constructor() {
    this.sourceId = 'prepinsta';
    this.baseUrl = 'https://prepinsta.com';
    this.searchUrl = 'https://prepinsta.com/placements/';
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
          const url = `${this.searchUrl}?search=${encodeURIComponent(searchQuery)}`;
          
          await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
          await page.waitForSelector('.company-card, .placement-card, [class*="company"]', { timeout: 15000 }).catch(() => {});
          
          const jobs = await page.evaluate(() => {
            const results = [];
            const cards = globalThis.document.querySelectorAll('.company-card, .placement-card, [class*="company-card"]');
            
            cards.forEach(card => {
              try {
                const titleEl = card.querySelector('h3, .title, .company-name, .role');
                const companyEl = card.querySelector('.company, .organization, .company-name');
                const locationEl = card.querySelector('.location, .city');
                const linkEl = card.querySelector('a[href*="/company/"]') || card.querySelector('a[href*="/placement/"]') || card.querySelector('a');
                
                if (titleEl && companyEl && linkEl) {
                  const title = titleEl.textContent?.trim();
                  const company = companyEl.textContent?.trim();
                  const location = locationEl?.textContent?.trim() || 'India';
                  const jobUrl = linkEl.href;
                  
                  results.push({ title, company, location, jobUrl, source: 'prepinsta' });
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
      await page.waitForSelector('a[href*="apply"], .apply-btn, .career-link', { timeout: 10000 }).catch(() => {});
      
      const detail = await page.evaluate(() => {
        const applyBtn = globalThis.document.querySelector('a[href*="apply"]') || globalThis.document.querySelector('.apply-btn') || globalThis.document.querySelector('.career-link') || globalThis.document.querySelector('a[href*="career"]');
        const externalLink = applyBtn?.href || '';
        
        const descEl = globalThis.document.querySelector('.description, .details, .company-details, .placement-details');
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
      const blockedDomains = ['prepinsta.com', 'linkedin.com', 'indeed.com', 'glassdoor.com', 'ziprecruiter.com', 'lever.co', 'greenhouse.io', 'workable.com'];
      if (blockedDomains.some(d => u.hostname.includes(d))) return null;
      return url;
    } catch {
      return null;
    }
  }
}

export const scrapePrepInstaJobs = async (options = {}) => {
  const service = new PrepInstaChromiumService();
  return { jobs: await service.searchJobs(options.keywords || ['software'], options.location || '', options) };
};

export default new PrepInstaChromiumService();