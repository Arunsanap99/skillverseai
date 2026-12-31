import { env } from '../../../config/env.js';
import { logger } from '../../../config/logger.js';
import { evaluateJobEligibility } from '../jobEligibility.service.js';
import { isSafeExternalUrl } from '../security.js';

/**
 * Permitted search-provider discovery across major Indian tech job portals.
 * Strictly accepts ONLY deep individual job listing URLs (never search pages or homepages).
 */
export const INDIA_PORTAL_SPECS = [
  {
    source: 'internshala',
    label: 'Internshala',
    siteQuery: 'site:internshala.com/internship/detail OR site:internshala.com/job/detail',
    urlRe: /^https:\/\/(?:www\.)?internshala\.com\/(?:internship|job)\/detail\/[a-z0-9-]+/i,
  },
  {
    source: 'unstop',
    label: 'Unstop',
    siteQuery: 'site:unstop.com/internships OR site:unstop.com/jobs',
    urlRe: /^https:\/\/(?:www\.)?unstop\.com\/(?:internships|jobs)\/[a-z0-9-]+-\d{5,}/i,
  },
  {
    source: 'wellfound',
    label: 'Wellfound',
    siteQuery: 'site:wellfound.com/jobs/',
    urlRe: /^https:\/\/(?:www\.)?wellfound\.com\/jobs\/\d{5,}-[a-z0-9-]+/i,
  },
  {
    source: 'cutshort',
    label: 'Cutshort',
    siteQuery: 'site:cutshort.io/job/',
    urlRe: /^https:\/\/(?:www\.)?cutshort\.io\/job\/[a-z0-9-]+/i,
  },
  {
    source: 'naukri',
    label: 'Naukri',
    siteQuery: 'site:naukri.com/job-listings',
    urlRe: /^https:\/\/(?:www\.)?naukri\.com\/job-listings[a-z0-9-]+/i,
  },
  {
    source: 'freshersworld',
    label: 'Freshersworld',
    siteQuery: 'site:freshersworld.com/jobs/',
    urlRe: /^https:\/\/(?:www\.)?freshersworld\.com\/jobs\/[a-z0-9-]+/i,
  },
  {
    source: 'instahyre',
    label: 'Instahyre',
    siteQuery: 'site:instahyre.com/job-',
    urlRe: /^https:\/\/(?:www\.)?instahyre\.com\/job-\d{4,}-[a-z0-9-]+/i,
  },
  {
    source: 'hirist',
    label: 'Hirist',
    siteQuery: 'site:hirist.tech/j/',
    urlRe: /^https:\/\/(?:www\.)?hirist\.tech\/j\/[a-z0-9-]+-\d{4,}/i,
  },
  {
    source: 'foundit',
    label: 'Foundit',
    siteQuery: 'site:foundit.in/job/',
    urlRe: /^https:\/\/(?:www\.)?foundit\.in\/job\/[a-z0-9-]+-\d{4,}/i,
  },
  {
    source: 'shine',
    label: 'Shine',
    siteQuery: 'site:shine.com/jobs/',
    urlRe: /^https:\/\/(?:www\.)?shine\.com\/jobs\/[a-z0-9-]+\/[a-z0-9-]+\/\d{5,}/i,
  },
  {
    source: 'indeed',
    label: 'Indeed',
    siteQuery: 'site:in.indeed.com/viewjob',
    urlRe: /^https:\/\/in\.indeed\.com\/viewjob/i,
  },
  {
    source: 'glassdoor',
    label: 'Glassdoor',
    siteQuery: 'site:glassdoor.co.in/job-listing/',
    urlRe: /^https:\/\/(?:www\.)?glassdoor\.co\.in\/job-listing\/[a-z0-9-]+/i,
  },
  {
    source: 'aicte',
    label: 'AICTE',
    siteQuery: 'site:internship.aicte-india.org/internship-details',
    urlRe: /^https:\/\/internship\.aicte-india\.org\/internship-details/i,
  },
  {
    source: 'weekday',
    label: 'Weekday',
    siteQuery: 'site:jobs.weekday.works/',
    urlRe: /^https:\/\/jobs\.weekday\.works\/[a-z0-9-]+/i,
  },
];

const cleanTitleAndCompany = (rawTitle = '', source = '') => {
  const cleaned = String(rawTitle || '')
    .replace(/\s*[|\-–]\s*(?:internshala|unstop|wellfound|cutshort|naukri\.com|freshersworld|instahyre|hirist|foundit|shine|indeed|glassdoor|aicte|weekday).*$/i, '')
    .trim();
  const atMatch = /^(.+?)\s+(?:at|in|@)\s+(.+)$/i.exec(cleaned);
  if (atMatch) {
    return {
      title: atMatch[1].trim(),
      companyName: atMatch[2].split(/[|\-–,]/)[0].trim(),
    };
  }
  const dashParts = cleaned.split(/\s+[-–]\s+/);
  if (dashParts.length >= 2) {
    return { title: dashParts[0].trim(), companyName: dashParts[1].trim() };
  }
  return { title: cleaned, companyName: source };
};

async function searchPortal(siteQuery, keywords, limit = 8) {
  const fcKey = env.FIRECRAWL_API_KEY || process.env.FIRECRAWL_API_KEY || '';
  if (fcKey) {
    try {
      const res = await fetch('https://api.firecrawl.dev/v2/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${fcKey.trim()}` },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({ query: `(${siteQuery}) ${keywords}`, limit }),
      });
      if (res.ok) {
        const data = await res.json();
        const web = Array.isArray(data?.data?.web) ? data.data.web : [];
        return web.map((w) => ({ url: w.url || '', title: w.title || '', snippet: w.description || '', provider: 'firecrawl' }));
      }
    } catch {
      // fall through
    }
  }
  const jinaKey = env.JINA_API_KEY || process.env.JINA_API_KEY || '';
  if (jinaKey) {
    try {
      const res = await fetch(`https://s.jina.ai/?q=${encodeURIComponent(`(${siteQuery}) ${keywords}`)}`, {
        headers: { Authorization: `Bearer ${jinaKey.trim()}`, Accept: 'application/json', 'X-Respond-With': 'no-content' },
        signal: AbortSignal.timeout(15000),
      });
      if (res.ok) {
        const data = await res.json();
        const items = Array.isArray(data?.data) ? data.data : [];
        return items.slice(0, limit).map((i) => ({ url: i.url || '', title: i.title || '', snippet: i.description || '', provider: 'jina' }));
      }
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Discover deep Indian tech listings across permitted Indian portals using existing search keys.
 */
export const discoverIndiaPortalJobs = async ({
  sources = INDIA_PORTAL_SPECS.map((s) => s.source),
  keywords = 'Software Engineer Developer Intern Fresher India',
  limitPerSource = 8,
} = {}) => {
  const selected = INDIA_PORTAL_SPECS.filter((s) => sources.includes(s.source));
  const seen = new Set();
  const jobs = [];
  const sourceStats = {};

  for (const spec of selected) {
    const raw = await searchPortal(spec.siteQuery, keywords, limitPerSource);
    let kept = 0;
    for (const item of raw) {
      if (!item.url || !isSafeExternalUrl(item.url)) continue;
      // Preserve query params only for Indeed viewjob (?jk=...) / AICTE details
      const preserveQuery = spec.source === 'indeed' || spec.source === 'aicte';
      const cleanUrl = (preserveQuery ? item.url.split('#')[0] : item.url.split('#')[0].split('?')[0]).replace(/^http:\/\//i, 'https://');
      if (!spec.urlRe.test(cleanUrl) || seen.has(cleanUrl)) continue;
      seen.add(cleanUrl);
      const { title, companyName } = cleanTitleAndCompany(item.title, spec.label);
      if (!title || !companyName || companyName.toLowerCase() === spec.label.toLowerCase()) continue;
      const elig = evaluateJobEligibility({ title, location: 'India', description: item.snippet || '' });
      jobs.push({
        companyName,
        title,
        location: 'India',
        description: item.snippet || '',
        originalSourceUrl: cleanUrl,
        sourceUrl: cleanUrl,
        applyUrl: cleanUrl,
        applyUrlKind: 'listing',
        source: spec.source,
        discoveryProvider: item.provider,
        indiaEligible: elig.indiaEligible,
        indiaPriority: elig.indiaPriority,
        indiaRank: elig.indiaRank,
        isTechJob: elig.isTechJob,
        locationReason: elig.locationReason,
        techReason: elig.techReason,
      });
      kept += 1;
    }
    sourceStats[spec.source] = { raw: raw.length, kept };
  }

  logger.info({ totalKept: jobs.length, sourceStats }, '[IndiaPortalsDiscovery] Completed');
  return { jobs, sourceStats };
};
