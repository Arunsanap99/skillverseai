import { fetchJsonWithRetry, normalizeAtsJob } from './atsBase.js';

export const fetchGreenhouseJobs = async (company, options = {}) => {
  const slug = company.atsIdentifier;
  if (!slug) throw new Error('Missing Greenhouse board slug');
  const url = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(slug)}/jobs?content=true&pay_transparency=true`;
  const data = await fetchJsonWithRetry(url, {}, { provider: 'greenhouse', ...options });
  const list = Array.isArray(data?.jobs) ? data.jobs : [];

  return list.map((j) =>
    normalizeAtsJob({
      company,
      source: 'greenhouse',
      sourceJobId: j.id,
      title: j.title,
      salaryText: j.pay_input_ranges?.filter(r => r.min_cents != null && r.max_cents != null)
        .map(r => [r.title, r.currency_type, (r.min_cents / 100) + '–' + (r.max_cents / 100)].filter(Boolean).join(' ')).join(' · '),
      description: j.content || '',
      location: j.location?.name || '',
      applyUrl: j.absolute_url || '',
      postedAt: j.first_published || null,
      category: j.departments?.[0]?.name || 'engineering',
    })
  );
};
