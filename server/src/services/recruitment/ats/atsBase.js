import { inspectUntrustedPosting, isSafeExternalUrl } from '../security.js';
import { sanitizeCompanyLogoUrl } from '../branding.service.js';
import { isAggregatorHost, resolveNormalizedApplicationUrls } from '../directApply.service.js';

const providerHealth = new Map();
const lastRequestAt = new Map();

export const recordProviderHealth = (provider, ok, latencyMs = 0, error = null) => {
  const prev = providerHealth.get(provider) || { provider, okCount: 0, errCount: 0, avgLatencyMs: 0, lastError: null };
  const total = prev.okCount + prev.errCount + 1;
  providerHealth.set(provider, {
    provider,
    okCount: prev.okCount + (ok ? 1 : 0),
    errCount: prev.errCount + (ok ? 0 : 1),
    avgLatencyMs: Math.round((prev.avgLatencyMs * (total - 1) + latencyMs) / total),
    lastError: ok ? null : error,
    lastCheckedAt: new Date().toISOString(),
  });
};

export const getProviderHealthStats = () => Array.from(providerHealth.values());

const parseRetryAfterMs = (headerVal) => {
  if (!headerVal) return 0;
  const secs = Number(headerVal);
  if (Number.isFinite(secs) && secs > 0) return Math.min(10000, Math.max(1500, Math.round(secs * 1000)));
  const dateMs = Date.parse(headerVal);
  if (Number.isFinite(dateMs)) {
    const delta = dateMs - Date.now();
    if (delta > 0) return Math.min(10000, Math.max(1500, delta));
  }
  return 0;
};

export const fetchJsonWithRetry = async (url, options = {}, { provider = 'ats', timeoutMs = 10000, maxRetries = 1, minIntervalMs = 40 } = {}) => {
  if (!isSafeExternalUrl(url)) {
    throw new Error(`Blocked unsafe external URL: ${url}`);
  }

  // Reserve the next request slot BEFORE awaiting so concurrent workers actually space requests
  const nowTs = Date.now();
  const prevAt = lastRequestAt.get(provider) || 0;
  const scheduledAt = Math.max(nowTs, prevAt + minIntervalMs);
  lastRequestAt.set(provider, scheduledAt);
  const waitMs = scheduledAt - nowTs;
  if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));

  let lastErr;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const t0 = Date.now();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        ...options,
        signal: ctrl.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'SkillVerseAI-RecruitmentBot/1.0',
          ...(options.headers || {}),
        },
      });
      clearTimeout(timer);
      if (!res.ok) {
        const err = new Error(`HTTP ${res.status} from ${provider}`);
        err.status = res.status;
        if (res.status === 429) {
          err.retryAfterMs = parseRetryAfterMs(res.headers.get('retry-after')) || 2500 * (attempt + 1);
          const ct = String(res.headers.get('content-type') || '');
          if (ct.includes('text/html')) {
            err.rateLimitBlock = true;
          }
        }
        throw err;
      }
      const json = await res.json();
      recordProviderHealth(provider, true, Date.now() - t0);
      return json;
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
      recordProviderHealth(provider, false, Date.now() - t0, err.message);
      if (err.status && [400, 401, 403, 404, 410].includes(err.status)) {
        throw err;
      }
      if (attempt < maxRetries) {
        const delayMs = err.retryAfterMs || 300 * (attempt + 1);
        await new Promise((r) => setTimeout(r, delayMs));
      }
    }
  }
  throw lastErr;
};

export const inferWorkMode = (text = '') => {
  const s = String(text).toLowerCase();
  if (/\bremote\b|\bwfh\b|\bdistributed\b/.test(s)) return 'remote';
  if (/\bhybrid\b/.test(s)) return 'hybrid';
  return 'onsite';
};

export const inferEmploymentType = (text = '') => {
  const s = String(text).toLowerCase();
  if (/\bintern\b|\binternship\b/.test(s)) return 'internship';
  if (/\bcontract\b|\bfreelance\b/.test(s)) return 'contract';
  if (/\bpart[- ]?time\b/.test(s)) return 'part-time';
  return 'full-time';
};

export const inferExperienceLevel = (title = '', description = '', employmentType = '') => {
  if (employmentType === 'internship') return 'internship';
  const s = `${title} ${description}`.toLowerCase();
  if (/\bfresher\b|\bgraduate\b|\bentry[- ]?level\b|\b0[-–]1\s*yr|\bnew grad\b/.test(s)) return 'fresher';
  if (/\bprincipal\b|\bstaff\b|\bsenior\b|\blead\b|\barchitect\b/.test(s)) return 'senior';
  if (/\bjunior\b|\bassociate\b|\bsde[- ]?1\b|\b1[-–]3\s*yr/.test(s)) return 'junior';
  return 'experienced';
};

const KNOWN_SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js', 'Express', 'Python', 'Java', 'Spring Boot', 'Go', 'Rust',
  'C++', 'SQL', 'PostgreSQL', 'MongoDB', 'Redis', 'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure', 'Linux', 'Git',
  'GraphQL', 'REST', 'Tailwind CSS', 'Machine Learning', 'Deep Learning', 'Generative AI', 'LLM', 'PyTorch', 'TensorFlow',
  'Data Science', 'Data Analytics', 'Android', 'Kotlin', 'iOS', 'Swift', 'Flutter', 'React Native', 'Cybersecurity',
  'DevOps', 'CI/CD', 'Selenium', 'Playwright', 'QA', 'Figma', 'UI/UX',
];

export const extractDeterministicSkills = (text = '') => {
  const raw = String(text);
  const lower = raw.toLowerCase();
  return KNOWN_SKILLS.filter((skill) => {
    if (skill === 'Go') {
      return /\bgolang\b/i.test(raw) || /\bGo\b(?=\s*[,/)&|]|\s+(?:programming|developer|engineer|backend|services|SDK|API))/.test(raw);
    }
    const esc = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${esc}([^a-z0-9]|$)`, 'i').test(lower);
  });
};

const extractExperienceBounds = (title = '', desc = '', employmentType = '') => {
  if (employmentType === 'internship') return { minExperienceYears: 0, maxExperienceYears: 0 };
  const text = `${title} ${desc}`;
  const range = text.match(/\b(\d{1,2})\s*[-–to]+\s*(\d{1,2})\s*(?:\+?\s*)?(?:years?|yrs?)\b/i);
  if (range) return { minExperienceYears: Number(range[1]), maxExperienceYears: Number(range[2]) };
  const single = text.match(/\b(\d{1,2})\s*\+?\s*(?:years?|yrs?)\b/i);
  if (single) return { minExperienceYears: Number(single[1]), maxExperienceYears: undefined };
  if (/\bfresher\b|\bnew grad\b|\bgraduate\b|\bentry[- ]?level\b/i.test(text)) {
    return { minExperienceYears: 0, maxExperienceYears: 2 };
  }
  return { minExperienceYears: undefined, maxExperienceYears: undefined };
};

export const normalizeAtsJob = ({
  company = {},
  source,
  sourceJobId,
  title,
  description = '',
  location = '',
  country = '',
  applyUrl = '',
  sourceApplyUrl = '',
  directApplyUrl = '',
  applicationType = '',
  postedAt = null,
  workMode = null,
  employmentType = null,
  salaryText = '',
  salaryPeriod = '',
  salaryMin = undefined,
  salaryMax = undefined,
  currency = undefined,
  stipend = undefined,
  deadline = undefined,
  atsRequisitionId = '',
  category = 'engineering',
  department = '',
  skills: explicitSkills = [],
}) => {
  const integrity = inspectUntrustedPosting(description, { isHtml: true });
  const cleanDesc = integrity.cleanText;
  const resolvedEmployment = employmentType || inferEmploymentType(`${title} ${cleanDesc}`);
  const resolvedWorkMode = workMode || inferWorkMode(`${title} ${location} ${cleanDesc}`);
  const resolvedExp = inferExperienceLevel(title, cleanDesc, resolvedEmployment);
  const extractedSkills = extractDeterministicSkills(`${title} ${cleanDesc}`);
  const skills = Array.from(new Set([...(Array.isArray(explicitSkills) ? explicitSkills : []), ...extractedSkills]));
  const expBounds = extractExperienceBounds(title, cleanDesc, resolvedEmployment);
  const locStr = String(location || company.country || '').trim();
  const locParts = locStr.split(',').map((p) => p.trim()).filter(Boolean);
  const now = new Date().toISOString();

  const isAggregatorHost = (u = '') =>
    /(?:hiredoor\.in|hiredoor\.io|remotive\.com|arbeitnow\.com|remoteok\.com|himalayas\.app|weworkremotely\.com|jobicy\.com|adzuna\.|jooble\.)/i.test(
      String(u)
    );
  const rawSourceUrl = String(sourceApplyUrl || applyUrl || '').trim();
  const rawDirectUrl = String(directApplyUrl || '').trim();
  const resolvedUrls = resolveNormalizedApplicationUrls(
    {
      source,
      atsIdentifier: company.atsIdentifier || '',
      originalSourceUrl: rawSourceUrl,
      sourceApplyUrl: rawSourceUrl,
      directApplyUrl: rawDirectUrl || (rawSourceUrl && !isAggregatorHost(rawSourceUrl) ? rawSourceUrl : ''),
      applyUrl: rawDirectUrl || rawSourceUrl,
    },
    company
  );
  const resolvedSourceUrl = resolvedUrls.originalSourceUrl || (isSafeExternalUrl(rawSourceUrl) ? rawSourceUrl : '');
  const resolvedDirectUrl = resolvedUrls.directApplyUrl;
  const finalApplyUrl = resolvedUrls.applyUrl || resolvedDirectUrl || resolvedSourceUrl;
  const resolvedAppType = applicationType || (resolvedDirectUrl ? 'direct_employer' : 'aggregator_source');
  const isOfficialAts = new Set([
    'greenhouse', 'lever', 'ashby', 'workable', 'smartrecruiters', 'workday',
    'recruitee', 'personio', 'breezy', 'pinpoint', 'jazzhr', 'bamboohr', 'dover', 'rippling', 'teamtailor',
  ]).has(String(source || '').toLowerCase());
  const cleanLogoUrl = sanitizeCompanyLogoUrl(company.logoUrl || '');

  const degreeMatches = cleanDesc.match(/\b(?:B\.?Tech|B\.?E\.?|M\.?Tech|MCA|BCA|B\.?Sc|M\.?Sc|MBA|Bachelor(?:'s)?|Master(?:'s)?)\b/gi) || [];
  const batchMatches = cleanDesc.match(/\b202[4-8]\b/g) || [];
  const cgpaMatch = cleanDesc.match(/\b(\d\.\d{1,2})\s*(?:CGPA|GPA)\b/i);

  return {
    companyId: company.companyId,
    companyName: company.name,
    companyDomain: company.officialDomain || company.domain || '',
    officialWebsite: resolvedUrls.companyWebsiteUrl || company.officialWebsite || '',
    careersUrl: resolvedUrls.companyCareersUrl || company.careersUrl || '',
    companyWebsiteUrl: resolvedUrls.companyWebsiteUrl || company.officialWebsite || '',
    companyCareersUrl: resolvedUrls.companyCareersUrl || company.careersUrl || '',
    logoUrl: cleanLogoUrl,
    primaryColor: company.primaryColor || '',
    brandingSource: company.brandingSource || (cleanLogoUrl ? 'company_metadata' : 'deterministic-fallback'),
    companyVerified: Boolean(company.verified || company.verificationStatus === 'verified'),
    title: String(title || '').trim(),
    description: cleanDesc,
    category,
    department: department || category,
    skills,
    experienceLevel: resolvedExp,
    minExperienceYears: expBounds.minExperienceYears,
    maxExperienceYears: expBounds.maxExperienceYears,
    employmentType: resolvedEmployment,
    workMode: resolvedWorkMode,
    remoteEligible: resolvedWorkMode === 'remote',
    location: locStr,
    city: locParts[0] || '',
    state: locParts.length >= 3 ? locParts[1] : '',
    country: String(country || company.country || (locParts.length >= 2 ? locParts[locParts.length - 1] : '')).trim(),
    eligibleDegrees: Array.from(new Set(degreeMatches)),
    graduationBatches: Array.from(new Set(batchMatches)),
    cgpaRequirement: cgpaMatch ? Number(cgpaMatch[1]) : undefined,
    atsIdentifier: company.atsIdentifier || '',
    salaryText,
    salaryPeriod,
    salaryMin,
    salaryMax,
    currency,
    stipend,
    deadline,
    atsRequisitionId: String(atsRequisitionId || ''),
    applyUrl: finalApplyUrl,
    applicationUrl: finalApplyUrl,
    directApplyUrl: resolvedDirectUrl,
    originalApplyUrl: resolvedDirectUrl,
    originalSourceUrl: resolvedUrls.originalSourceUrl || resolvedSourceUrl,
    sourceApplyUrl: resolvedSourceUrl,
    applyUrlKind: resolvedUrls.applyUrlKind,
    applicationType: resolvedAppType,
    vacancyVerifiedAt: isOfficialAts && resolvedDirectUrl ? now : null,
    vacancyVerificationEvidence: isOfficialAts && resolvedDirectUrl
      ? { method: 'ats_api_feed', status: 'active', reason: `fetched_from_${source}_board`, checkedAt: now }
      : { method: 'ingestion', status: 'unverified', reason: resolvedDirectUrl ? 'non_ats_direct_url' : 'listing_fallback_only', checkedAt: now },
    availabilityStatus: 'active',
    postingIntegrity: { verdict: integrity.verdict, flagCount: integrity.flags.length },
    source,
    sourceJobId: String(sourceJobId || ''),
    sourceReferences: [{ source, sourceJobId: String(sourceJobId || ''), url: resolvedSourceUrl, seenAt: now }],
    valueProvenance: {
      skills: explicitSkills?.length ? 'source' : 'deterministic_rule',
      experienceLevel: 'deterministic_rule',
      salary: salaryText || salaryMin !== undefined || salaryMax !== undefined ? 'source' : 'unavailable',
    },
    postedAt: postedAt || null,
    firstDiscoveredAt: now,
    lastVerifiedAt: now,
    status: 'published',
  };
};
