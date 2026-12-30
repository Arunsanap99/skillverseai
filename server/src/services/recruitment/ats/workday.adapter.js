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

export const buildWorkdayJobUrl = (baseHost, site, externalPath = '') => {
  const raw = String(externalPath || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  const normalized = raw.startsWith('/') ? raw : `/${raw}`;
  const siteSlug = String(site || '').trim();
  if (!siteSlug) return '';
  const escapedSite = siteSlug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (new RegExp(`^/(?:[a-z]{2}-[A-Z]{2}/)?${escapedSite}(?:/|$)`, 'i').test(normalized)) {
    return `${baseHost}${normalized}`;
  }
  const localeMatch = normalized.match(/^(\/[a-z]{2}-[A-Z]{2})(\/.*)$/i);
  if (localeMatch) {
    return `${baseHost}${localeMatch[1]}/${encodeURIComponent(siteSlug)}${localeMatch[2]}`;
  }
  return `${baseHost}/${encodeURIComponent(siteSlug)}${normalized}`;
};

export const parseWorkdayPostedAt = (raw = '', nowMs = Date.now()) => {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (/\b(?:today|just posted|just now)\b/i.test(s)) return new Date(nowMs).toISOString();
  if (/\byesterday\b/i.test(s)) return new Date(nowMs - 86400000).toISOString();
  const plusMatch = s.match(/(\d+)\+\s*days?\s*ago/i);
  if (plusMatch) return new Date(nowMs - (Number(plusMatch[1]) + 1) * 86400000).toISOString();
  const daysMatch = s.match(/(\d+)\s*days?\s*ago/i);
  if (daysMatch) return new Date(nowMs - Number(daysMatch[1]) * 86400000).toISOString();
  const parsed = Date.parse(s);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
};

export const fetchWorkdayJobs = async (company, options = {}) => {
  const wd = parseWorkdayParams(company);
  if (!wd) throw new Error('Invalid Workday identifier (expected tenant|wdX|site or myworkdayjobs URL)');

  const baseHost = `https://${wd.tenant}.${wd.cluster}.myworkdayjobs.com`;
  const endpoint = `${baseHost}/wday/cxs/${encodeURIComponent(wd.tenant)}/${encodeURIComponent(wd.site)}/jobs`;

  const all = [];
  let offset = 0;
  const limit = 20;

  const maxPages = Math.max(1, Number(options.maxPages) || 200);
  for (let page = 0; page < maxPages; page += 1) {
    let data;
    try {
      data = await fetchJsonWithRetry(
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
        { provider: 'workday', minIntervalMs: 1800, maxRetries: 2, ...options }
      );
    } catch (err) {
      if (err?.status === 429 && err?.rateLimitBlock) {
        err.message = `HTTP 429 from workday (rate-limit/WAF block on ${wd.tenant}.${wd.cluster})`;
      }
      throw err;
    }

    const postings = Array.isArray(data?.jobPostings) ? data.jobPostings : [];
    if (postings.length === 0) break;

    for (const j of postings) {
      const extPath = j.externalPath || '';
      const applyUrl = buildWorkdayJobUrl(baseHost, wd.site, extPath);
      if (!applyUrl) continue;
      all.push(
        normalizeAtsJob({
          company,
          source: 'workday',
          sourceJobId: extPath || j.bulletFields?.[0] || j.title,
          title: j.title,
          description: (j.bulletFields || []).join(' • '),
          location: j.locationsText || '',
          applyUrl,
          postedAt: parseWorkdayPostedAt(j.postedOn),
        })
      );
    }

    if (postings.length < limit) break;
    offset += limit;
  }

  return all;
};
