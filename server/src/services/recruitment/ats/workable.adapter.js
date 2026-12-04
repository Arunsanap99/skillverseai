import { fetchJsonWithRetry, normalizeAtsJob } from './atsBase.js';

export const fetchWorkableJobs = async (company, options = {}) => {
  const subdomain = company.atsIdentifier;
  if (!subdomain) throw new Error('Missing Workable subdomain');

  let data;
  try {
    data = await fetchJsonWithRetry(
      `https://apply.workable.com/api/v1/widget/accounts/${encodeURIComponent(subdomain)}?details=true`,
      {},
      { provider: 'workable', ...options }
    );
  } catch {
    data = await fetchJsonWithRetry(
      `https://www.workable.com/api/accounts/${encodeURIComponent(subdomain)}?details=true`,
      {},
      { provider: 'workable', ...options }
    );
  }

  const list = Array.isArray(data?.jobs) ? data.jobs : [];
  return list.map((j) =>
    normalizeAtsJob({
      company,
      source: 'workable',
      sourceJobId: j.shortcode || j.id || j.url,
      title: j.title,
      description: j.description || j.full_description || '',
      location: j.location?.city || j.location?.country || j.country || '',
      country: j.location?.country || j.country || '',
      workMode: j.telecommuting ? 'remote' : null,
      employmentType: j.employment_type || null,
      applyUrl: j.url || j.application_url || `https://apply.workable.com/${subdomain}/j/${j.shortcode}/`,
      postedAt: j.published_on || j.created_at || null,
      category: j.department || 'engineering',
    })
  );
};
