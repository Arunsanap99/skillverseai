import { fetchJsonWithRetry, normalizeAtsJob } from './atsBase.js';
import { extractJobsFromXmlFeed } from '../jobExtractor.service.js';
import { isSafeExternalUrl } from '../security.js';

export const fetchRecruiteeJobs = async (company, options = {}) => {
  const slug = company?.atsIdentifier;
  if (!slug) return [];
  const data = await fetchJsonWithRetry(`https://${encodeURIComponent(slug)}.recruitee.com/api/offers/`, {}, { provider: 'recruitee', ...options });
  return (data?.offers || []).map((j) =>
    normalizeAtsJob({
      company,
      source: 'recruitee',
      sourceJobId: j.id || j.slug,
      title: j.title,
      description: j.description || j.requirements || '',
      location: j.location || [j.city, j.country].filter(Boolean).join(', ') || 'Remote',
      country: j.country || '',
      workMode: j.remote ? 'remote' : 'onsite',
      applyUrl: j.careers_apply_url || j.careers_url,
      postedAt: j.published_at || j.created_at,
      category: j.department,
    })
  );
};

export const fetchPersonioJobs = async (company, options = {}) => {
  const slug = company?.atsIdentifier;
  if (!slug) return [];
  const url = `https://${encodeURIComponent(slug)}.jobs.personio.de/xml`;
  if (!isSafeExternalUrl(url)) return [];
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), options.timeoutMs || 10000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'SkillVerseAI-RecruitmentBot/1.0' } });
    if (!res.ok) throw new Error(`HTTP ${res.status} from personio`);
    const xml = await res.text();
    const items = extractJobsFromXmlFeed(xml, company);
    return items.map((item) =>
      normalizeAtsJob({
        company,
        source: 'personio',
        sourceJobId: item.sourceJobId || item.applyUrl,
        title: item.title,
        description: item.description || '',
        location: item.location || company.country || 'Europe',
        applyUrl: item.applyUrl,
        postedAt: item.postedAt,
      })
    );
  } finally {
    clearTimeout(timer);
  }
};

export const fetchBreezyJobs = async (company, options = {}) => {
  const slug = company?.atsIdentifier;
  if (!slug) return [];
  const data = await fetchJsonWithRetry(`https://${encodeURIComponent(slug)}.breezy.hr/json`, {}, { provider: 'breezy', ...options });
  return (Array.isArray(data) ? data : []).map((j) =>
    normalizeAtsJob({
      company,
      source: 'breezy',
      sourceJobId: j.id || j.friendly_id,
      title: j.name,
      description: '',
      location: j.location?.name || 'Remote',
      country: j.location?.country?.name || '',
      workMode: j.location?.is_remote ? 'remote' : 'onsite',
      employmentType: j.type?.name || 'full-time',
      applyUrl: j.url,
      postedAt: j.published_date,
      category: j.department,
    })
  );
};

export const fetchPinpointJobs = async (company, options = {}) => {
  const slug = company?.atsIdentifier;
  if (!slug) return [];
  const data = await fetchJsonWithRetry(`https://${encodeURIComponent(slug)}.pinpointhq.com/postings.json`, {}, { provider: 'pinpoint', ...options });
  return (data?.data || []).map((j) =>
    normalizeAtsJob({
      company,
      source: 'pinpoint',
      sourceJobId: j.id,
      title: j.title,
      description: j.description || '',
      location: j.location?.name || 'Remote',
      workMode: j.workplace_type || 'onsite',
      employmentType: j.employment_type || 'full-time',
      applyUrl: j.url,
      postedAt: j.created_at,
      category: j.job?.department?.name || '',
    })
  );
};

export const fetchJazzHrJobs = async (company, options = {}) => {
  const slug = company?.atsIdentifier;
  if (!slug) return [];
  const url = `https://${encodeURIComponent(slug)}.applytojob.com/apply/jobs/rss`;
  if (!isSafeExternalUrl(url)) return [];
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), options.timeoutMs || 10000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'SkillVerseAI-RecruitmentBot/1.0' } });
    if (!res.ok) throw new Error(`HTTP ${res.status} from jazzhr`);
    const xml = await res.text();
    return extractJobsFromXmlFeed(xml, company).map((item) =>
      normalizeAtsJob({
        company,
        source: 'jazzhr',
        sourceJobId: item.applyUrl,
        title: item.title,
        description: item.description || '',
        location: item.location || 'Remote',
        applyUrl: item.applyUrl,
        postedAt: item.postedAt,
      })
    );
  } finally {
    clearTimeout(timer);
  }
};

export const fetchBambooHrJobs = async (company, options = {}) => {
  const slug = company?.atsIdentifier;
  if (!slug) return [];
  const data = await fetchJsonWithRetry(`https://${encodeURIComponent(slug)}.bamboohr.com/careers/list`, {}, { provider: 'bamboohr', ...options });
  return (data?.result || []).map((j) =>
    normalizeAtsJob({
      company,
      source: 'bamboohr',
      sourceJobId: j.id,
      title: j.jobOpeningName,
      description: '',
      location: [j.location?.city, j.location?.state, j.location?.country].filter(Boolean).join(', ') || 'Remote',
      country: j.location?.country || '',
      employmentType: j.employmentStatusLabel || 'full-time',
      applyUrl: `https://${encodeURIComponent(slug)}.bamboohr.com/careers/${encodeURIComponent(j.id)}`,
      category: j.departmentLabel || '',
    })
  );
};

export const fetchDoverJobs = async (company, options = {}) => {
  const slug = company?.atsIdentifier;
  if (!slug) return [];
  const data = await fetchJsonWithRetry(`https://app.dover.com/api/v1/jobs?company_id=${encodeURIComponent(slug)}`, {}, { provider: 'dover', ...options });
  return (data?.results || data?.jobs || []).map((j) =>
    normalizeAtsJob({
      company,
      source: 'dover',
      sourceJobId: j.id,
      title: j.title,
      description: j.description || '',
      location: j.location || 'Remote',
      applyUrl: j.apply_url || `https://app.dover.com/apply/${encodeURIComponent(slug)}/${encodeURIComponent(j.id)}`,
    })
  );
};

export const fetchRipplingJobs = async (company, options = {}) => {
  const slug = company?.atsIdentifier;
  if (!slug) return [];
  const data = await fetchJsonWithRetry(`https://api.rippling.com/platform/api/ats/v1/board/${encodeURIComponent(slug)}/jobs`, {}, { provider: 'rippling', ...options });
  return (Array.isArray(data) ? data : data?.jobs || []).map((j) =>
    normalizeAtsJob({
      company,
      source: 'rippling',
      sourceJobId: j.uuid || j.id,
      title: j.name || j.title,
      description: j.description || '',
      location: j.workLocation?.label || 'Remote',
      applyUrl: j.url || `https://ats.rippling.com/${encodeURIComponent(slug)}/jobs/${encodeURIComponent(j.uuid || j.id)}`,
      category: j.department?.label || '',
    })
  );
};

export const fetchTeamtailorJobs = async (company, options = {}) => {
  const slug = company?.atsIdentifier;
  if (!slug) return [];
  const url = slug.startsWith('http') ? `${slug.replace(/\/+$/, '')}/jobs.rss` : `https://${encodeURIComponent(slug)}.teamtailor.com/jobs.rss`;
  if (!isSafeExternalUrl(url)) return [];
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), options.timeoutMs || 10000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'SkillVerseAI-RecruitmentBot/1.0' } });
    if (!res.ok) throw new Error(`HTTP ${res.status} from teamtailor`);
    const xml = await res.text();
    return extractJobsFromXmlFeed(xml, company).map((item) =>
      normalizeAtsJob({
        company,
        source: 'teamtailor',
        sourceJobId: item.applyUrl,
        title: item.title,
        description: item.description || '',
        location: item.location || 'Global',
        applyUrl: item.applyUrl,
        postedAt: item.postedAt,
      })
    );
  } finally {
    clearTimeout(timer);
  }
};
