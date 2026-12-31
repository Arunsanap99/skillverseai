import { isSafeExternalUrl, normalizeDomain } from './security.js';

export const validEmployer = (name = '') => typeof name === 'string' && Boolean(name.trim()) &&
  !/^(?:\d+\s*(?:s|m|h|d|w|mo|yr|seconds?|minutes?|hours?|days?|weeks?|months?|years?)\s*ago|today|yesterday|just now|unknown|n\/a|(?:dummy|demo|sample|test)(?: company)?|hiredoor)$/i.test(name.trim());

const blocked = /(^|\.)(hiredoor|devsunite|linkedin|indeed|naukri|glassdoor|unstop|internshala|remotive|remoteok|foundit|googleforms|jobicy|arbeitnow|himalayas|weworkremotely|jooble|skillverse)\./i;
const ats = /^(?:(?:job-)?boards(?:\.eu)?\.greenhouse\.io|jobs\.(?:eu\.)?lever\.co|jobs\.ashbyhq\.com|apply\.workable\.com|jobs\.smartrecruiters\.com|ats\.rippling\.com)$/i;

export function placeholderDomain(value) {
  return /(?:^|\.)(?:example\.(?:com|org|net)|example|test|invalid|localhost)$/i.test(normalizeDomain(value));
}

export function isBrokenWorkdayUrl(value = '') {
  try {
    const u = value instanceof URL ? value : new URL(value);
    if (/^community\.workday\.com$/i.test(u.hostname) && /\/invalid-url/i.test(u.pathname)) return true;
    return /\.wd\d+\.myworkdayjobs\.com$/i.test(u.hostname) && /^\/(?:[a-z]{2}-[A-Z]{2}\/)?job\//i.test(u.pathname);
  } catch {
    return true;
  }
}

function normalizeWorkdayUrl(url, rawIdentifiers = []) {
  if (/^community\.workday\.com$/i.test(url.hostname) && /\/invalid-url/i.test(url.pathname)) return null;
  const hostMatch = url.hostname.match(/^([^.]+)\.(wd\d+)\.myworkdayjobs\.com$/i);
  const pathMatch = url.pathname.match(/^(\/[a-z]{2}-[A-Z]{2})?(\/job\/.+)$/i);
  if (!hostMatch || !pathMatch) return url;
  const parsedIds = rawIdentifiers
    .map(v => String(v || '').split('|').map(s => s.trim()))
    .filter(p => p.length >= 3 && p[0].toLowerCase() === hostMatch[1].toLowerCase() && p[2]);
  const match = parsedIds.find(p => p[1].toLowerCase() === hostMatch[2].toLowerCase()) || parsedIds[0];
  if (!match) return null;
  return new URL(`${url.origin}${pathMatch[1] || ''}/${encodeURIComponent(match[2])}${pathMatch[2]}${url.search}`);
}

export function officialPosting(job, company = {}) {
  const domain = normalizeDomain(company.officialDomain || company.domain || company.officialWebsite || job.companyDomain || job.officialWebsite || '');
  const rawIdentifiers = [company.atsIdentifier, ...(company.careerBoards || []).map(b => b.atsIdentifier), job.atsIdentifier].filter(Boolean);
  const tenants = rawIdentifiers.map(v => String(v).split('|')[0].toLowerCase());
  for (const link of [job.directApplyUrl, job.originalApplyUrl, job.applyUrl, job.applicationUrl]) {
    if (!isSafeExternalUrl(link)) continue;
    const url = normalizeWorkdayUrl(new URL(link), rawIdentifiers);
    if (!url) continue;
    const host = url.hostname;
    if (url.protocol !== 'https:' || url.username || url.password || blocked.test(host) ||
        /hiredoor\.|[?&](redirect|url|target|returnUrl)=/i.test(url.href)) continue;
    const parts = url.pathname.toLowerCase().split('/').filter(Boolean);
    const hasId = /[?&](gh_jid|jobId|ashby_jid|lever|requisitionId)=[^&]+/i.test(url.search);
    if (!hasId && (!parts.length || /^(careers?|jobs?|join-us|openings?|apply|search|positions)$/.test(parts.at(-1)))) continue;
    if (domain === 'amazon.com' && host === 'www.amazon.jobs' && /^\/en\/jobs\/\d+\//.test(url.pathname)) return url.href;
    if (ats.test(host)) {
      const fallback = String(company.name || job.companyName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const slugMatchesLegalEntity = fallback.length >= 4 && parts[0].startsWith(fallback) &&
        /^(?:software|tech|technologies|labs|inc|corp|private|limited|ltd|india|group|global|solutions|services)/.test(parts[0].slice(fallback.length));
      const tenantMatches = tenants.length ? tenants.includes(parts[0]) : (parts[0] === fallback || slugMatchesLegalEntity);
      if (tenantMatches && parts.length >= 2) return url.href;
    } else if (domain.includes('.') && (host === domain || host.endsWith('.' + domain))) {
      if (hasId || /(?:careers?|openings?|positions?|vacanc(?:y|ies)|jobs?|requisition|roles?|apply|opportunities)/i.test(url.pathname + ' ' + host.split('.')[0])) return url.href;
    } else if (/\.(myworkdayjobs\.com|recruitee\.com|bamboohr\.com|breezy\.hr|personio\.(de|com)|pinpointhq\.com|teamtailor\.com|applytojob\.com)$/.test(host) &&
      tenants.includes(host.split('.')[0]) && parts.length >= 2) return url.href;
  }
  return '';
}

export function salaryFields(job, description = '') {
  const salaryMin = job.salaryMin ?? null;
  const salaryMax = job.salaryMax ?? null;
  let salaryText = String(job.salaryText || '').trim();
  if (!salaryText && salaryMin == null && salaryMax == null) {
    // Preserve the published wording. A dollar sign alone does not identify a currency.
    const pay = String(description || '').match(/(?:base pay|salary|compensation|stipend|pay range|ctc)(?: range)?(?: for this (?:role|position))?\s*(?:is|of|:|-)?\s*((?:(?:USD|INR|CAD|EUR|GBP|AUD|[$€£₹])\s*)?\d[\d,.]*(?:\s?[kK])?(?:\s*(?:-|–|—|to)\s*(?:(?:USD|INR|CAD|EUR|GBP|AUD|[$€£₹])\s*)?\d[\d,.]*(?:\s?[kK])?)?(?:\s*(?:LPA|lakhs?|per (?:annum|year|month|hour|week)|\/(?:yr|mo|hr|year|month|hour)|annually))?)/i)?.[1];
    if (pay && /[$€£₹]|USD|INR|CAD|EUR|GBP|AUD|LPA|lakhs?/i.test(pay)) salaryText = pay.replace(/[.,]$/, '');
  }
  return { salaryMin, salaryMax, salaryText, currency: job.currency || null, salaryPeriod: job.salaryPeriod || '' };
}

export function basePay(salary) {
  const value = salary?.value;
  const fixed = typeof value === 'number' ? value : value?.value;
  return {
    salaryMin: value?.minValue ?? fixed,
    salaryMax: value?.maxValue ?? fixed,
    currency: salary?.currency,
    salaryPeriod: value?.unitText,
  };
}
