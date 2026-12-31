import { detectAtsFromUrl } from './ats/index.js';
import {
  buildVerifiedVacancyIndex,
  isAggregatorHost,
  matchLeadToVerifiedVacancy,
  resolveNormalizedApplicationUrls,
  sanitizeListingUrl,
} from './directApply.service.js';
import { buildLinkedInJobSearchUrl } from './sources/linkedin.service.js';
import { isSafeExternalUrl, normalizeDomain } from './security.js';

const NON_APPLY_SOCIAL_HOSTS = new Set([
  'whatsapp.com', 'www.whatsapp.com', 'chat.whatsapp.com', 'wa.me',
  't.me', 'telegram.me', 'telegram.org', 'discord.gg', 'discord.com',
  'instagram.com', 'youtube.com', 'youtu.be', 'facebook.com', 'twitter.com', 'x.com',
]);

export const classifyApplicationUrl = (url = '', officialDomain = '') => {
  if (!url || !isSafeExternalUrl(url)) return 'aggregator_source';
  const host = normalizeDomain(url);
  if (NON_APPLY_SOCIAL_HOSTS.has(host) || /(whatsapp|telegram|discord)/i.test(host)) {
    return 'aggregator_source';
  }
  if (detectAtsFromUrl(url)) return 'ats_board';
  const cleanOfficial = normalizeDomain(officialDomain);
  if (cleanOfficial && (host === cleanOfficial || host.endsWith(`.${cleanOfficial}`))) {
    return 'direct_employer';
  }
  if (!isAggregatorHost(host) && !/(?:^|\.)hiredoor\./i.test(host)) {
    return 'direct_employer';
  }
  return 'aggregator_source';
};

/**
 * Safely resolve up to 5 HTTP redirects (with SSRF validation on every hop) without bypassing auth/paywalls.
 */
export const resolveSafeRedirects = async (rawUrl, timeoutMs = 6000) => {
  if (!isSafeExternalUrl(rawUrl)) return { finalUrl: '', reachable: false, status: 0 };
  let currentUrl = rawUrl;
  for (let hop = 0; hop < 5; hop += 1) {
    if (!isSafeExternalUrl(currentUrl)) return { finalUrl: '', reachable: false, status: 0 };
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(currentUrl, {
        method: 'HEAD',
        redirect: 'manual',
        signal: ctrl.signal,
        headers: { 'User-Agent': 'SkillVerseAI-LinkVerifier/1.0' },
      });
      clearTimeout(timer);
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        if (!loc) break;
        currentUrl = new URL(loc, currentUrl).toString();
        continue;
      }
      return {
        finalUrl: currentUrl,
        reachable: res.ok || res.status === 405,
        status: res.status,
      };
    } catch {
      clearTimeout(timer);
      return { finalUrl: currentUrl, reachable: false, status: 0 };
    }
  }
  return { finalUrl: currentUrl, reachable: false, status: 0 };
};

/**
 * Resolve verified direct employer / ATS application URL for a job without guessing URLs
 * or assigning another company's vacancy via ambiguous substring matches.
 */
export const resolveDirectApplyUrl = async (
  job = {},
  verifiedCompanyJobs = [],
  { checkLiveRedirect = false, vacancyIndex = null } = {}
) => {
  const rawSourceCandidate = String(job.originalSourceUrl || job.sourceApplyUrl || job.sourceUrl || job.applyUrl || '').trim();
  const sanitizedSource = sanitizeListingUrl(rawSourceCandidate);
  const sourceApplyUrl = sanitizedSource || (isSafeExternalUrl(rawSourceCandidate) ? rawSourceCandidate : '');
  const officialDomain = job.officialDomain || job.companyDomain || '';
  const idx = vacancyIndex || buildVerifiedVacancyIndex(verifiedCompanyJobs);

  // 1. Exact employer + requisition ID or high-confidence title/location match
  const matched = matchLeadToVerifiedVacancy(job, idx);
  let matchedDirectUrl = matched?.matched ? matched.directApplyUrl : '';

  const seedDirect = classifyApplicationUrl(sourceApplyUrl, officialDomain) !== 'aggregator_source' ? sourceApplyUrl : '';
  let finalDirectUrl = matchedDirectUrl || seedDirect;
  let verifiedLive = false;

  if (checkLiveRedirect && (finalDirectUrl || sourceApplyUrl)) {
    const target = finalDirectUrl || sourceApplyUrl;
    const redir = await resolveSafeRedirects(target);
    if (redir.reachable && redir.finalUrl && classifyApplicationUrl(redir.finalUrl, officialDomain) !== 'aggregator_source') {
      finalDirectUrl = redir.finalUrl;
      verifiedLive = true;
    }
  }

  const normalized = resolveNormalizedApplicationUrls(
    {
      ...job,
      originalSourceUrl: sourceApplyUrl,
      directApplyUrl: finalDirectUrl,
      applyUrl: finalDirectUrl || sourceApplyUrl,
    },
    { officialDomain, officialWebsite: job.officialWebsite, careersUrl: job.careersUrl }
  );

  const applicationType = normalized.directApplyUrl
    ? classifyApplicationUrl(normalized.directApplyUrl, officialDomain)
    : 'aggregator_source';

  const nowIso = new Date().toISOString();
  const linkedInSearchUrl = normalized.directApplyUrl
    ? job.linkedInSearchUrl || ''
    : buildLinkedInJobSearchUrl({
        title: job.title,
        companyName: job.companyName,
        location: job.location,
      });

  return {
    ...normalized,
    sourceApplyUrl,
    originalApplyUrl: normalized.directApplyUrl || job.originalApplyUrl || '',
    linkedInSearchUrl,
    applicationType,
    applyUrlVerifiedAt: verifiedLive || matchedDirectUrl ? nowIso : job.applyUrlVerifiedAt || '',
    ...(matchedDirectUrl
      ? {
          vacancyVerifiedAt: nowIso,
          vacancyVerificationEvidence: {
            method: 'ats_lead_match',
            status: 'active',
            reason: matched.reason,
            confidence: matched.confidence,
            matchedJobId: matched.matchedJobId,
            checkedAt: nowIso,
          },
        }
      : {}),
  };
};
