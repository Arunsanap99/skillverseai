import { fetchJsonWithRetry, normalizeAtsJob } from './atsBase.js';

export const fetchLeverJobs = async (company, options = {}) => {
  const slug = company.atsIdentifier;
  if (!slug) throw new Error('Missing Lever company slug');
  const isEu = String(company.careerUrl || '').includes('eu.lever.co') || options.region === 'eu';
  let usedEu = isEu;
  let data;
  try {
    const host = isEu ? 'api.eu.lever.co' : 'api.lever.co';
    data = await fetchJsonWithRetry(`https://${host}/v0/postings/${encodeURIComponent(slug)}?mode=json`, {}, { provider: 'lever', ...options });
  } catch (err) {
    if (!isEu && /404/.test(err?.message || '')) {
      usedEu = true;
      data = await fetchJsonWithRetry(`https://api.eu.lever.co/v0/postings/${encodeURIComponent(slug)}?mode=json`, {}, { provider: 'lever', ...options });
    } else {
      throw err;
    }
  }
  const list = Array.isArray(data) ? data : [];

  return list.map((j) => {
    const desc = [j.descriptionPlain || j.description || '', ...(j.lists || []).map((l) => `${l.text}: ${l.content}`)].join('\n\n');
    return normalizeAtsJob({
      company,
      source: usedEu ? 'lever_eu' : 'lever',
      sourceJobId: j.id,
      title: j.text,
      description: desc,
      salaryMin: j.salaryRange?.min,
      salaryMax: j.salaryRange?.max,
      currency: j.salaryRange?.currency,
      salaryPeriod: j.salaryRange?.interval,
      salaryText: j.salaryRange ? '' : j.salaryDescriptionPlain,
      location: j.categories?.location || '',
      workMode: j.workplaceType || null,
      employmentType: j.categories?.commitment || null,
      applyUrl: j.hostedUrl || j.applyUrl || '',
      postedAt: j.createdAt ? new Date(j.createdAt).toISOString() : null,
      category: j.categories?.department || j.categories?.team || 'engineering',
    });
  });
};
