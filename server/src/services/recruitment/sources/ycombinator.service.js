import fetch from 'node-fetch';

class YCombinatorService {
  constructor() {
    this.sourceId = 'ycombinator';
    this.baseUrl = 'https://www.workatastartup.com/api';
  }

  async searchJobs(keywords = [], location = '', options = {}) {
    try {
      const searchQuery = keywords.join(' ');
      const url = `${this.baseUrl}/jobs/search?query=${encodeURIComponent(searchQuery)}&location=${encodeURIComponent(location)}&limit=${options.limit || 20}`;
      
      const response = await fetch(url, {
        headers: { 'Accept': 'application/json' }
      });
      
      if (!response.ok) {
        throw new Error(`YC API error: ${response.status}`);
      }
      
      const data = await response.json();
      
      return (data.jobs || []).map(job => ({
        title: job.title,
        company: job.company?.name,
        location: job.location || 'Remote',
        description: job.description,
        salary: job.salary_range || '',
        applyUrl: job.apply_url,
        sourceUrl: job.url,
        source: 'ycombinator',
        isDirectCompanyUrl: this.isDirectCompanyUrl(job.apply_url),
        postedDate: job.posted_at,
        tags: job.tags || []
      }));
    } catch (error) {
      console.error('YCombinator search error:', error.message);
      return [];
    }
  }

  isDirectCompanyUrl(url) {
    if (!url) return false;
    try {
      const u = new URL(url);
      const blockedDomains = ['workatastartup.com', 'ycombinator.com', 'linkedin.com', 'indeed.com', 'glassdoor.com', 'ziprecruiter.com', 'lever.co', 'greenhouse.io', 'workable.com'];
      return !blockedDomains.some(d => u.hostname.includes(d));
    } catch {
      return false;
    }
  }
}

const ycombinatorService = new YCombinatorService();
export const searchYCombinatorJobs = (options) => ycombinatorService.searchJobs(options.keywords || ['software'], options.location || 'Remote', options);
export default ycombinatorService;