import { isSafeExternalUrl, sanitizeJobHtml } from '../security.js';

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

export const fetchJsonWithRetry = async (url, options = {}, { provider = 'ats', timeoutMs = 10000, maxRetries = 1, minIntervalMs = 40 } = {}) => {
  if (!isSafeExternalUrl(url)) {
    throw new Error(`Blocked unsafe external URL: ${url}`);
  }

  const prevAt = lastRequestAt.get(provider) || 0;
  const waitMs = Math.max(0, minIntervalMs - (Date.now() - prevAt));
  if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));
  lastRequestAt.set(provider, Date.now());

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
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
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
  'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js', 'Python', 'Java', 'Go', 'Rust',
  'C++', 'SQL', 'PostgreSQL', 'MongoDB', 'Redis', 'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure',
  'GraphQL', 'REST', 'Tailwind CSS', 'Machine Learning', 'PyTorch', 'TensorFlow', 'Linux', 'Git',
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

export const normalizeAtsJob = ({
  company,
  source,
  sourceJobId,
  title,
  description = '',
  location = '',
  country = '',
  applyUrl = '',
  postedAt = null,
  workMode = null,
  employmentType = null,
  salaryMin = undefined,
  salaryMax = undefined,
  currency = undefined,
  category = 'engineering',
}) => {
  const cleanDesc = sanitizeJobHtml(description);
  const resolvedEmployment = employmentType || inferEmploymentType(`${title} ${cleanDesc}`);
  const resolvedWorkMode = workMode || inferWorkMode(`${title} ${location} ${cleanDesc}`);
  const resolvedExp = inferExperienceLevel(title, cleanDesc, resolvedEmployment);
  const skills = extractDeterministicSkills(`${title} ${cleanDesc}`);

  return {
    companyId: company.companyId,
    companyName: company.name,
    logoUrl: company.logoUrl || '',
    primaryColor: company.primaryColor || '',
    companyVerified: Boolean(company.verified),
    title: String(title || '').trim(),
    description: cleanDesc,
    category,
    skills,
    experienceLevel: resolvedExp,
    employmentType: resolvedEmployment,
    workMode: resolvedWorkMode,
    location: String(location || company.country || '').trim(),
    country: String(country || company.country || '').trim(),
    salaryMin,
    salaryMax,
    currency,
    applyUrl,
    source,
    sourceJobId: String(sourceJobId || ''),
    postedAt: postedAt || new Date().toISOString(),
    status: 'published',
  };
};
