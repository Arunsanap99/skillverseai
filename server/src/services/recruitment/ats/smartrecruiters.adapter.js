import { fetchJsonWithRetry, normalizeAtsJob } from './atsBase.js';

export const fetchSmartRecruitersJobs = async (company, options = {}) => {
  const identifier = company.atsIdentifier;
  if (!identifier) throw new Error('Missing SmartRecruiters companyIdentifier');

  const all = [];
  let offset = 0;
  const limit = 100;

  for (let page = 0; page < (options.maxPages ?? 200); page += 1) {
    const url = `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(identifier)}/postings?limit=${limit}&offset=${offset}`;
    const data = await fetchJsonWithRetry(url, {}, { provider: 'smartrecruiters', ...options });
    const content = Array.isArray(data?.content) ? data.content : [];
    if (content.length === 0) break;

    for (const j of content) {
      let description = '';
      if (options.fetchDetails && j.id) {
        try {
          const detailUrl = `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(identifier)}/postings/${encodeURIComponent(j.id)}`;
          const detail = await fetchJsonWithRetry(detailUrl, {}, { provider: 'smartrecruiters', ...options });
          const sections = detail?.jobAd?.sections || {};
          description = [sections.jobDescription?.text, sections.qualifications?.text].filter(Boolean).join('\n\n');
        } catch {
          // Keep summary if detail endpoint rate-limits
        }
      }
      const loc = [j.location?.city, j.location?.region, j.location?.country].filter(Boolean).join(', ');
      all.push(
        normalizeAtsJob({
          company,
          source: 'smartrecruiters',
          sourceJobId: j.id || j.uuid,
          title: j.name,
          description,
          location: loc,
          country: j.location?.country || '',
          workMode: j.location?.remote ? 'remote' : null,
          employmentType: j.typeOfEmployment?.label || null,
          applyUrl: `https://jobs.smartrecruiters.com/${identifier}/${j.id}`,
          postedAt: j.releasedDate || null,
          category: j.department?.label || 'engineering',
        })
      );
    }

    if (content.length < limit) break;
    offset += limit;
  }

  return all;
};
