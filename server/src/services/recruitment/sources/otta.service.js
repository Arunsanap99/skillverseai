import fetch from 'node-fetch';

class OttaService {
  constructor() {
    this.sourceId = 'otta';
    this.baseUrl = 'https://api.otta.com/v1';
  }

  async searchJobs(keywords = [], location = '', options = {}) {
    try {
      const searchQuery = keywords.join(' ');
      const url = `${this.baseUrl}/jobs/search?q=${encodeURIComponent(searchQuery)}&location=${encodeURIComponent(location)}&limit=${options.limit || 20}`;
      
      const response = await fetch(url, {
        headers: { 'Accept': 'application/json' }
      });
      
      if (!response.ok) {
        throw new Error(`Otta API error: ${response.status}`);
      }
      
      const data = await response.json();
      
      return (data.jobs || []).map(job => ({
        title: job.title,
        company: job.company?.name,
        location: job.location?.name || 'Remote',
        description: job.description,
        salary: job.salary_min && job.salary_max ? `${job.salary_min}-${job.salary_max} ${job.salary_currency || 'USD'}` : '',
        applyUrl: job.apply_url,
        sourceUrl: job.url,
        source: 'otta',
        isDirectCompanyUrl: this.isDirectCompanyUrl(job.apply_url),
        postedDate: job.created_at
      }));
    } catch (error) {
      console.error('Otta search error:', error.message);
      return [];
    }
  }

  isDirectCompanyUrl(url) {
    if (!url) return false;
    try {
      const u = new URL(url);
      const blockedDomains = ['otta.com', 'linkedin.com', 'indeed.com', 'glassdoor.com', 'ziprecruiter.com', 'lever.co', 'greenhouse.io', 'workable.com'];
      return !blockedDomains.some(d => u.hostname.includes(d));
    } catch {
      return false;
    }
  }
}

const ottaService = new OttaService();
export const searchOttaJobs = (options) => ottaService.searchJobs(options.keywords || ['software'], options.location || 'Remote', options);
export default ottaService;