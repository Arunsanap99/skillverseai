import { fetchJsonWithRetry, normalizeAtsJob } from './atsBase.js';

// The public portals return a search page, never a complete snapshot.
export function discoveryBoard(company) {
  if (company.domain === 'amazon.com' && company.name === 'Amazon') return 'amazon';
  if (company.domain === 'microsoft.com' && company.name === 'Microsoft') return 'microsoft';
  return '';
}

export async function fetchEmployerSearch(company, options = {}) {
  const provider = discoveryBoard(company);
  if (!provider) return [];
  const amazon = provider === 'amazon';
  const url = amazon
    ? 'https://www.amazon.jobs/en/search.json?base_query=Software%20Development%20Engineer&country=IND&result_limit=30'
    : 'https://apply.careers.microsoft.com/api/pcsx/search?domain=microsoft.com&query=Software%20Engineer&location=India&start=0';
  const data = await fetchJsonWithRetry(url, {}, { ...options, provider, maxRetries: 0 });
  const rows = amazon ? data.jobs : data.data?.positions;
  if (!Array.isArray(rows)) throw new Error('Employer search did not return a job list.');
  const jobs = [];
  for (const row of rows) {
    const path = amazon ? row.job_path : row.positionUrl || row.jobUrl || row.canonicalUrl;
    if (!path) continue;
    const base = amazon ? 'https://www.amazon.jobs' : 'https://apply.careers.microsoft.com';
    const link = new URL(path, base);
    if (link.origin !== base || !/\/jobs?\/\d+(?:\/|$)/.test(link.pathname)) continue;
    const posted = amazon ? Date.parse(row.posted_date) : Number(row.postedTs) * 1000;
    jobs.push(normalizeAtsJob({
      company, source: provider, sourceJobId: amazon ? row.id_icims || row.id : row.displayJobId || row.id,
      title: amazon ? row.title : row.name,
      description: [row.description, row.basic_qualifications, row.preferred_qualifications].filter(Boolean).join('\n'),
      location: amazon ? row.location : row.locations?.join(' · '),
      country: amazon ? row.country_code : undefined,
      postedAt: posted > 0 ? new Date(posted).toISOString() : null,
      workMode: row.workLocationOption,
      employmentType: row.job_schedule_type,
      applyUrl: link.href,
    }));
  }
  if (rows.length && !jobs.length) throw new Error('Employer search supplied no usable posting URLs.');
  return jobs;
}
