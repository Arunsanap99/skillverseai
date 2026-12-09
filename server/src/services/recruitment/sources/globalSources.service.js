import { fetchJsonWithRetry, normalizeAtsJob } from '../ats/atsBase.js';
import { fetchJobsFromAts } from '../ats/index.js';
import { extractJobsFromXmlFeed } from '../jobExtractor.service.js';
import { makeCompanyId } from '../security.js';

export const GLOBAL_PLATFORM_REGISTRY = [
  // Core ATS Providers (public job board endpoints)
  { id: 'greenhouse', name: 'Greenhouse ATS', category: 'ATS Provider', authRequired: false, enabledByDefault: true, optionalEnv: 'GREENHOUSE_API_KEY' },
  { id: 'lever', name: 'Lever Global / EU ATS', category: 'ATS Provider', authRequired: false, enabledByDefault: true, optionalEnv: 'LEVER_API_KEY' },
  { id: 'ashby', name: 'Ashby ATS', category: 'ATS Provider', authRequired: false, enabledByDefault: true, optionalEnv: 'ASHBY_API_KEY' },
  { id: 'workable', name: 'Workable ATS', category: 'ATS Provider', authRequired: false, enabledByDefault: true, optionalEnv: 'WORKABLE_API_KEY' },
  { id: 'smartrecruiters', name: 'SmartRecruiters ATS', category: 'ATS Provider', authRequired: false, enabledByDefault: true, optionalEnv: 'SMARTRECRUITERS_API_KEY' },
  { id: 'workday', name: 'Workday CXS', category: 'ATS Provider', authRequired: false, enabledByDefault: true },

  // Public official JSON/RSS APIs (no API key required)
  { id: 'remotive', name: 'Remotive', category: 'Remote & Startup', authRequired: false, enabledByDefault: true },
  { id: 'remoteok', name: 'Remote OK', category: 'Remote & Startup', authRequired: false, enabledByDefault: true },
  { id: 'arbeitnow', name: 'Arbeitnow', category: 'Remote & Startup', authRequired: false, enabledByDefault: true },
  { id: 'himalayas', name: 'Himalayas', category: 'Remote & Startup', authRequired: false, enabledByDefault: true },
  { id: 'jobicy', name: 'Jobicy', category: 'Remote & Startup', authRequired: false, enabledByDefault: true },
  { id: 'weworkremotely', name: 'We Work Remotely', category: 'Remote & Startup', authRequired: false, enabledByDefault: true },
  { id: 'workingnomads', name: 'Working Nomads', category: 'Remote & Startup', authRequired: false, enabledByDefault: true },
  { id: 'hackernews', name: 'Hacker News Hiring', category: 'Remote & Startup', authRequired: false, enabledByDefault: true },
  { id: 'hiredoor', name: 'HireDoor (Chromium)', category: 'Indian Platform', authRequired: false, enabledByDefault: true },

  // Credential-gated Global Job APIs
  { id: 'adzuna', name: 'Adzuna', category: 'Global Job API', authRequired: true, envKeys: ['ADZUNA_APP_ID', 'ADZUNA_APP_KEY'] },
  { id: 'jooble', name: 'Jooble', category: 'Global Job API', authRequired: true, envKeys: ['JOOBLE_API_KEY'] },
  { id: 'jsearch', name: 'JSearch (RapidAPI)', category: 'Global Job API', authRequired: true, envKeys: ['JSEARCH_API_KEY', 'RAPIDAPI_KEY'] },
  { id: 'theirstack', name: 'TheirStack', category: 'Global Job API', authRequired: true, envKeys: ['THEIRSTACK_API_KEY'] },
  { id: 'serpapi', name: 'SerpApi Google Jobs', category: 'Global Job API', authRequired: true, envKeys: ['SERPAPI_API_KEY'] },
  { id: 'searchapi', name: 'SearchAPI', category: 'Global Job API', authRequired: true, envKeys: ['SEARCHAPI_API_KEY'] },
  { id: 'careerjet', name: 'Careerjet', category: 'Global Job API', authRequired: true, envKeys: ['CAREERJET_API_KEY'] },
  { id: 'usajobs', name: 'USAJobs', category: 'Global Job API', authRequired: true, envKeys: ['USAJOBS_API_KEY'] },
  { id: 'reed', name: 'Reed UK', category: 'Global Job API', authRequired: true, envKeys: ['REED_API_KEY'] },

  // Disabled until authorized/licensed API access is configured (never bypass anti-bot/CAPTCHA)
  { id: 'naukri', name: 'Naukri', category: 'Indian Platform', authRequired: true, disabledReason: 'Requires partner API license' },
  { id: 'internshala', name: 'Internshala', category: 'Indian Platform', authRequired: true, disabledReason: 'Requires partner feed authorization' },
  { id: 'unstop', name: 'Unstop', category: 'Indian Platform', authRequired: true, disabledReason: 'Requires partner API access' },
  { id: 'linkedin', name: 'LinkedIn Jobs', category: 'International Platform', authRequired: true, disabledReason: 'Requires authorized LinkedIn Talent API' },
  { id: 'indeed', name: 'Indeed', category: 'International Platform', authRequired: true, disabledReason: 'Requires Indeed Publisher/Partner API' },
  { id: 'glassdoor', name: 'Glassdoor', category: 'International Platform', authRequired: true, disabledReason: 'Requires Glassdoor partner access' },
];

const runtimeSourceOverrides = new Map();

export const setSourceEnabled = (sourceId, enabled) => {
  const id = String(sourceId || '').toLowerCase();
  runtimeSourceOverrides.set(id, Boolean(enabled));
  return getSourcesCatalog().find((s) => s.id === id) || null;
};

export const getSourcesCatalog = () => {
  return GLOBAL_PLATFORM_REGISTRY.map((s) => {
    const configured = !s.authRequired
      ? true
      : Array.isArray(s.envKeys) && s.envKeys.some((k) => Boolean(process.env[k]));
    const defaultEnabled = s.authRequired ? configured : Boolean(s.enabledByDefault);
    const override = runtimeSourceOverrides.has(s.id) ? runtimeSourceOverrides.get(s.id) : defaultEnabled;
    return {
      ...s,
      configured,
      enabled: s.authRequired && !configured ? false : Boolean(override),
    };
  });
};

export const testPlatformSource = async (platformId) => {
  const t0 = Date.now();
  const id = String(platformId || '').toLowerCase();
  const atsSamples = {
    greenhouse: { companyId: 'stripe', name: 'Stripe', atsProvider: 'greenhouse', atsIdentifier: 'stripe' },
    ashby: { companyId: 'linear', name: 'Linear', atsProvider: 'ashby', atsIdentifier: 'linear' },
    workable: { companyId: 'postman', name: 'Postman', atsProvider: 'workable', atsIdentifier: 'postman' },
    smartrecruiters: { companyId: 'bosch', name: 'Bosch', atsProvider: 'smartrecruiters', atsIdentifier: 'Bosch' },
    lever: { companyId: 'welocalize', name: 'Welocalize', atsProvider: 'lever', atsIdentifier: 'welocalize' },
    workday: { companyId: 'nvidia', name: 'NVIDIA', atsProvider: 'workday', atsIdentifier: 'nvidia|wd5|NVIDIAExternalCareerSite' },
  };
  try {
    if (atsSamples[id]) {
      const jobs = await fetchJobsFromAts(atsSamples[id], { timeoutMs: 10000, maxRetries: 1 });
      return { ok: true, sourceId: id, fetchedCount: jobs.length, latencyMs: Date.now() - t0 };
    }
    const jobs = await fetchJobsFromPlatform(platformId);
    return { ok: true, sourceId: platformId, fetchedCount: jobs.length, latencyMs: Date.now() - t0 };
  } catch (err) {
    return { ok: false, sourceId: platformId, error: err.message, latencyMs: Date.now() - t0 };
  }
};

export const fetchJobsFromPlatform = async (platformId) => {
  const id = String(platformId || '').toLowerCase();
  const meta = getSourcesCatalog().find((s) => s.id === id);
  if (!meta) throw new Error(`Unknown platform: ${platformId}`);
  if (!meta.enabled) {
    throw new Error(meta.disabledReason || `Platform ${meta.name} requires API credentials before enabling.`);
  }

  if (id === 'remotive') {
    const data = await fetchJsonWithRetry('https://remotive.com/api/remote-jobs', {}, { provider: 'remotive' });
    return (data.jobs || []).map((j) =>
      normalizeAtsJob({
        company: { companyId: makeCompanyId(j.company_name), name: j.company_name, logoUrl: j.company_logo || '', country: j.candidate_required_location || 'Remote' },
        source: 'remotive',
        sourceJobId: j.id,
        title: j.title,
        description: j.description,
        location: j.candidate_required_location || 'Remote',
        workMode: 'remote',
        employmentType: j.job_type,
        applyUrl: j.url,
        postedAt: j.publication_date,
        category: j.category,
      })
    );
  }

  if (id === 'arbeitnow') {
    const data = await fetchJsonWithRetry('https://www.arbeitnow.com/api/job-board-api', {}, { provider: 'arbeitnow' });
    return (data.data || []).map((j) =>
      normalizeAtsJob({
        company: { companyId: makeCompanyId(j.company_name), name: j.company_name, country: j.location || 'Europe' },
        source: 'arbeitnow',
        sourceJobId: j.slug,
        title: j.title,
        description: j.description,
        location: j.location || 'Remote',
        workMode: j.remote ? 'remote' : 'onsite',
        applyUrl: j.url,
        postedAt: j.created_at ? new Date(j.created_at * 1000).toISOString() : null,
      })
    );
  }

  if (id === 'remoteok') {
    const data = await fetchJsonWithRetry('https://remoteok.com/api', {}, { provider: 'remoteok' });
    const list = Array.isArray(data) ? data.filter((x) => x && x.id && x.position) : [];
    return list.map((j) =>
      normalizeAtsJob({
        company: { companyId: makeCompanyId(j.company), name: j.company, logoUrl: j.company_logo || '', country: 'Remote' },
        source: 'remoteok',
        sourceJobId: j.id,
        title: j.position,
        description: j.description || '',
        location: j.location || 'Worldwide',
        workMode: 'remote',
        applyUrl: j.url,
        postedAt: j.date,
      })
    );
  }

  if (id === 'himalayas') {
    const data = await fetchJsonWithRetry('https://himalayas.app/jobs/api', {}, { provider: 'himalayas' });
    return (data.jobs || []).map((j) =>
      normalizeAtsJob({
        company: { companyId: makeCompanyId(j.companyName), name: j.companyName, logoUrl: j.companyLogo || '', country: 'Remote' },
        source: 'himalayas',
        sourceJobId: j.guid || j.applicationLink,
        title: j.title,
        description: j.description || j.excerpt || '',
        location: (j.locationRestrictions || []).join(', ') || 'Remote',
        workMode: 'remote',
        applyUrl: j.applicationLink,
        postedAt: j.pubDate ? new Date(j.pubDate * 1000).toISOString() : null,
      })
    );
  }

  if (id === 'jobicy') {
    const data = await fetchJsonWithRetry('https://jobicy.com/api/v2/remote-jobs?count=25', {}, { provider: 'jobicy' });
    return (data.jobs || []).map((j) =>
      normalizeAtsJob({
        company: { companyId: makeCompanyId(j.companyName), name: j.companyName, logoUrl: j.companyLogo || '', country: j.jobGeo || 'Remote' },
        source: 'jobicy',
        sourceJobId: j.id,
        title: j.jobTitle,
        description: j.jobDescription || j.jobExcerpt || '',
        location: j.jobGeo || 'Remote',
        workMode: 'remote',
        applyUrl: j.url,
        postedAt: j.pubDate,
      })
    );
  }

  if (id === 'adzuna') {
    const appId = process.env.ADZUNA_APP_ID;
    const appKey = process.env.ADZUNA_APP_KEY;
    const data = await fetchJsonWithRetry(
      `https://api.adzuna.com/v1/api/jobs/in/search/1?app_id=${encodeURIComponent(appId)}&app_key=${encodeURIComponent(appKey)}&results_per_page=25&what=software`,
      {},
      { provider: 'adzuna' }
    );
    return (data.results || []).map((j) =>
      normalizeAtsJob({
        company: { companyId: makeCompanyId(j.company?.display_name || 'adzuna'), name: j.company?.display_name || 'Employer', country: 'India' },
        source: 'adzuna',
        sourceJobId: j.id,
        title: j.title,
        description: j.description || '',
        location: j.location?.display_name || 'India',
        country: 'India',
        salaryMin: j.salary_min,
        salaryMax: j.salary_max,
        applyUrl: j.redirect_url,
        postedAt: j.created,
      })
    );
  }

  if (id === 'usajobs') {
    const data = await fetchJsonWithRetry(
      'https://data.usajobs.gov/api/search?Keyword=Software&ResultsPerPage=25',
      { headers: { 'Authorization-Key': process.env.USAJOBS_API_KEY } },
      { provider: 'usajobs' }
    );
    return (data?.SearchResult?.SearchResultItems || []).map(({ MatchedObjectDescriptor: m }) =>
      normalizeAtsJob({
        company: { companyId: makeCompanyId(m.OrganizationName || 'usajobs'), name: m.OrganizationName || 'US Gov', country: 'US' },
        source: 'usajobs',
        sourceJobId: m.PositionID,
        title: m.PositionTitle,
        description: m.UserArea?.Details?.JobSummary || '',
        location: m.PositionLocationDisplay || 'United States',
        country: 'US',
        applyUrl: m.PositionURI,
        postedAt: m.PublicationStartDate,
      })
    );
  }

  if (id === 'weworkremotely') {
    const res = await fetch('https://weworkremotely.com/categories/remote-programming-jobs.rss', {
      headers: { 'User-Agent': 'SkillVerseAI-RecruitmentBot/1.0' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} from weworkremotely`);
    const xml = await res.text();
    const items = extractJobsFromXmlFeed(xml, { name: 'WeWorkRemotely', companyId: 'weworkremotely' });
    return items.map((item) => {
      const parts = String(item.title || '').split(':');
      const companyName = parts.length > 1 ? parts[0].trim() : 'WeWorkRemotely';
      const title = parts.length > 1 ? parts.slice(1).join(':').trim() : item.title;
      return normalizeAtsJob({
        company: { companyId: makeCompanyId(companyName), name: companyName, country: 'Remote' },
        source: 'weworkremotely',
        sourceJobId: item.applyUrl,
        title,
        description: item.description || '',
        location: item.location || 'Remote',
        workMode: 'remote',
        applyUrl: item.applyUrl,
        postedAt: item.postedAt,
      });
    });
  }

  if (id === 'workingnomads') {
    const data = await fetchJsonWithRetry('https://www.workingnomads.com/api/exposed_jobs/', {}, { provider: 'workingnomads' });
    return (Array.isArray(data) ? data : []).map((j) =>
      normalizeAtsJob({
        company: { companyId: makeCompanyId(j.company_name || 'workingnomads'), name: j.company_name || 'Working Nomads', country: 'Remote' },
        source: 'workingnomads',
        sourceJobId: j.url || `${j.company_name}_${j.title}`,
        title: j.title,
        description: j.description || '',
        location: j.location || 'Remote',
        workMode: 'remote',
        applyUrl: j.url,
        postedAt: j.pub_date,
        skills: j.tags ? String(j.tags).split(',').map((s) => s.trim()).filter(Boolean) : [],
      })
    );
  }

  if (id === 'hackernews') {
    const user = await fetchJsonWithRetry('https://hacker-news.firebaseio.com/v0/user/whoishiring.json', {}, { provider: 'hackernews' });
    const latestId = Array.isArray(user?.submitted) ? user.submitted[0] : null;
    if (!latestId) return [];
    const thread = await fetchJsonWithRetry(`https://hacker-news.firebaseio.com/v0/item/${latestId}.json`, {}, { provider: 'hackernews' });
    const kids = thread?.kids || [];
    const items = await Promise.all(
      kids.map((kid) =>
        fetchJsonWithRetry(`https://hacker-news.firebaseio.com/v0/item/${kid}.json`, {}, { provider: 'hackernews', maxRetries: 0, minIntervalMs: 10 }).catch(() => null)
      )
    );
    return items
      .filter((it) => it && !it.deleted && !it.dead && it.text)
      .map((it) => {
        const plain = String(it.text).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
        const segs = plain.split('|').map((s) => s.trim()).filter(Boolean);
        const companyName = (segs[0] || 'YC / HN Startup').slice(0, 60);
        const title = (segs[1] || 'Software Engineer').slice(0, 120);
        const location = (segs[2] || 'Remote').slice(0, 80);
        const urlMatch = String(it.text).match(/https?:\/\/[^\s"'<>]+/);
        return normalizeAtsJob({
          company: { companyId: makeCompanyId(companyName), name: companyName, country: 'Global' },
          source: 'hackernews',
          sourceJobId: String(it.id),
          title,
          description: plain.slice(0, 3000),
          location,
          workMode: /remote/i.test(plain) ? 'remote' : 'onsite',
          applyUrl: urlMatch ? urlMatch[0] : `https://news.ycombinator.com/item?id=${it.id}`,
          postedAt: it.time ? new Date(it.time * 1000).toISOString() : new Date().toISOString(),
        });
      });
  }

  throw new Error(`Adapter for ${id} requires licensed API integration.`);
};
