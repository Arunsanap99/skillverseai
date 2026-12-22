import { fetchJsonWithRetry, normalizeAtsJob } from './atsBase.js';

export const fetchAshbyJobs = async (company, options = {}) => {
  const boardName = company.atsIdentifier;
  if (!boardName) throw new Error('Missing Ashby job board name');
  const url = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(boardName)}?includeCompensation=true`;
  const data = await fetchJsonWithRetry(url, {}, { provider: 'ashby', ...options });
  const list = Array.isArray(data?.jobs) ? data.jobs : [];

  return list.map((j) => {
    const comp = j.compensation?.compensationTierSummary || '';
    const desc = [j.descriptionPlain || j.descriptionHtml || '', comp ? `Compensation: ${comp}` : ''].filter(Boolean).join('\n\n');
    return normalizeAtsJob({
      company,
      source: 'ashby',
      sourceJobId: j.id || j.jobUrl,
      title: j.title,
      description: desc,
      salaryText: comp || j.compensation?.scrapeableCompensationSalarySummary || '',
      location: j.location || (j.isRemote ? 'Remote' : ''),
      workMode: j.workplaceType?.toLowerCase().replace('-', '') || (j.isRemote ? 'remote' : j.isRemote === false ? 'onsite' : null),
      employmentType: j.employmentType?.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase() || null,
      applyUrl: j.jobUrl || j.applyUrl || '',
      postedAt: j.publishedAt || null,
      category: j.department || j.team || 'engineering',
    });
  });
};
