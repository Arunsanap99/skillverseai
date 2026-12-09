import { fetchJsonWithRetry, normalizeAtsJob } from './atsBase.js';

/**
 * Workday CXS adapter.
 * Expects company.atsIdentifier as "tenant|cluster|site" (e.g. "nvidia|wd5|NVIDIAExternalCareerSite")
 * or parsed from company.careerUrl.
 */
export const parseWorkdayParams = (company) => {
  const parts = String(company.atsIdentifier || '').split('|');
  if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
    return { tenant: parts[0], cluster: parts[1], site: parts[2] };
  }
  const urlMatch = String(company.careerUrl || '').match(/https?:\/\/([^.]+)\.(wd\d+)\.myworkdayjobs\.com\/(?:[a-z]{2}-[A-Z]{2}\/)?([^/?#]+)/i);
  if (urlMatch) {
    return { tenant: urlMatch[1], cluster: urlMatch[2], site: urlMatch[3] };
  }
  return null;
};

export const fetchWorkdayJobs = async (company, options = {}) => {
  const wd = parseWorkdayParams(company);
  if (!wd) throw new Error('Invalid Workday identifier (expected tenant|wdX|site or myworkdayjobs URL)');

  const baseHost = `https://${wd.tenant}.${wd.cluster}.myworkdayjobs.com`;
  const endpoint = `${baseHost}/wday/cxs/${encodeURIComponent(wd.tenant)}/${encodeURIComponent(wd.site)}/jobs`;

  const all = [];
  let offset = 0;
  const limit = 20;

  for (let page = 0; page < 200; page += 1) {
    const data = await fetchJsonWithRetry(
      endpoint,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: baseHost,
          Referer: `${baseHost}/${encodeURIComponent(wd.site)}`,
        },
        body: JSON.stringify({
          appliedFacets: {},
          limit,
          offset,
          searchText: '',
        }),
      },
      { provider: 'workday', minIntervalMs: 1200, maxRetries: 1, ...options }
    );

    const postings = Array.isArray(data?.jobPostings) ? data.jobPostings : [];
    if (postings.length === 0) break;

    for (const j of postings) {
      const extPath = j.externalPath || '';
      all.push(
        normalizeAtsJob({
          company,
          source: 'workday',
          sourceJobId: extPath || j.bulletFields?.[0] || j.title,
          title: j.title,
          description: (j.bulletFields || []).join(' • '),
          location: j.locationsText || '',
          applyUrl: extPath.startsWith('http') ? extPath : `${baseHost}${extPath}`,
          postedAt: j.postedOn || null,
        })
      );
    }

    if (postings.length < limit) break;
    offset += limit;
  }

  return all;
};
