import { detectAtsFromUrl } from './ats/index.js';
import { isSafeExternalUrl, normalizeDomain } from './security.js';

const AGGREGATOR_DOMAINS = new Set([
  'hiredoor.in', 'hiredoor.io', 'naukri.com', 'linkedin.com', 'indeed.com', 'in.indeed.com',
  'internshala.com', 'unstop.com', 'foundit.in', 'shine.com', 'timesjobs.com', 'glassdoor.com',
  'remotive.com', 'remoteok.com', 'arbeitnow.com', 'himalayas.app', 'jobicy.com', 'weworkremotely.com',
  'adzuna.in', 'adzuna.com', 'jooble.org', 'careerjet.co.in', 'simplyhired.com', 'talent.com',
]);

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
  if (!AGGREGATOR_DOMAINS.has(host)) {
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
        reachable: res.ok || res.status === 405, // some career sites reject HEAD with 405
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
 * Resolve verified direct employer / ATS application URL for a job without fabricating URLs.
 */
export const resolveDirectApplyUrl = async (job = {}, verifiedCompanyJobs = [], { checkLiveRedirect = false } = {}) => {
  const sourceApplyUrl = String(job.sourceApplyUrl || job.applyUrl || '').trim();
  const officialDomain = job.officialDomain || job.companyDomain || '';
  const jobComp = String(job.companyName || job.companyId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const jobTitle = String(job.title || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

  // 1. Match against verified official employer / ATS listings
  let matchedDirectUrl = '';
  for (const candidate of verifiedCompanyJobs) {
    const cUrl = String(candidate?.directApplyUrl || candidate?.applyUrl || '').trim();
    if (!cUrl || !isSafeExternalUrl(cUrl)) continue;
    const cType = classifyApplicationUrl(cUrl, officialDomain);
    if (cType === 'aggregator_source') continue;

    const cComp = String(candidate.companyName || candidate.companyId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!cComp || (cComp !== jobComp && !cComp.includes(jobComp) && !jobComp.includes(cComp))) continue;

    const sameReq = job.atsRequisitionId && candidate.atsRequisitionId && String(job.atsRequisitionId) === String(candidate.atsRequisitionId);
    const cTitle = String(candidate.title || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (sameReq || (cTitle && (cTitle === jobTitle || cTitle.includes(jobTitle) || jobTitle.includes(cTitle)))) {
      matchedDirectUrl = cUrl;
      break;
    }
  }

  let finalDirectUrl = matchedDirectUrl || (classifyApplicationUrl(sourceApplyUrl, officialDomain) !== 'aggregator_source' ? sourceApplyUrl : '');
  let verifiedLive = false;

  if (checkLiveRedirect && (finalDirectUrl || sourceApplyUrl)) {
    const target = finalDirectUrl || sourceApplyUrl;
    const redir = await resolveSafeRedirects(target);
    if (redir.reachable && redir.finalUrl && classifyApplicationUrl(redir.finalUrl, officialDomain) !== 'aggregator_source') {
      finalDirectUrl = redir.finalUrl;
      verifiedLive = true;
    }
  }

  const applicationType = finalDirectUrl
    ? classifyApplicationUrl(finalDirectUrl, officialDomain)
    : 'aggregator_source';

  return {
    directApplyUrl: finalDirectUrl || '',
    sourceApplyUrl,
    applyUrl: finalDirectUrl || sourceApplyUrl,
    originalApplyUrl: finalDirectUrl || job.originalApplyUrl || '',
    applicationType,
    applyUrlVerifiedAt: verifiedLive || matchedDirectUrl ? new Date().toISOString() : job.applyUrlVerifiedAt || '',
  };
};
