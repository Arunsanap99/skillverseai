import { fetchJsonWithRetry, normalizeAtsJob } from './atsBase.js';

export const fetchGreenhouseJobs = async (company, options = {}) => {
  const slug = company.atsIdentifier;
  if (!slug) throw new Error('Missing Greenhouse board slug');
  const url = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(slug)}/jobs?content=true`;
  const data = await fetchJsonWithRetry(url, {}, { provider: 'greenhouse', ...options });
  const list = Array.isArray(data?.jobs) ? data.jobs : [];

  return list.map((j) =>
    normalizeAtsJob({
      company,
      source: 'greenhouse',
      sourceJobId: j.id,
      title: j.title,
      description: j.content || '',
      location: j.location?.name || '',
      applyUrl: j.absolute_url || '',
      postedAt: j.updated_at || j.first_published || null,
      category: j.departments?.[0]?.name || 'engineering',
    })
  );
};
