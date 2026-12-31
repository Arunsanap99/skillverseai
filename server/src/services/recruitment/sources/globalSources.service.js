import { fetchJsonWithRetry, normalizeAtsJob } from '../ats/atsBase.js';
import { fetchJobsFromAts } from '../ats/index.js';
import { extractJobsFromXmlFeed } from '../jobExtractor.service.js';
import { makeCompanyId } from '../security.js';
import { scrapeVerifiedCareerPages } from './careerPageScraper.service.js';
import { scrapeLinkedInJobs } from './linkedin.service.js';
import { scrapeInternshalaJobs } from './internshala.service.js';
import { discoverHireDoorJobs } from './hiredoor.service.js';
import { scrapeWellfoundJobs } from './wellfound.service.js';
import { scrapeRemoteCoJobs } from './remoteCo.service.js';
import { scrapeBuiltInJobs } from './builtin.service.js';
import { scrapeUnstopJobs } from './unstop.service.js';
import { scrapeFounditJobs } from './foundit.service.js';
import { scrapeDare2CompeteJobs } from './dare2compete.service.js';
import { scrapeGeeksforGeeksJobs } from './geeksforgeeks.service.js';
import { scrapePrepInstaJobs } from './prepinsta.service.js';
import { scrapeTechGigJobs } from './techgig.service.js';
import { scrapeCodeChefJobs } from './codechef.service.js';
import { scrapeCodeforcesJobs } from './codeforces.service.js';
import { scrapeHirectJobs } from './hirect.service.js';
import { searchOttaJobs } from './otta.service.js';
import { searchYCombinatorJobs } from './ycombinator.service.js';
import { ACCESS_STATUS, UNIVERSAL_SOURCE_REGISTRY } from './sourceRegistry.js';

const DISCOVERY_SOURCES = new Set([
  'linkedin', 'internshala', 'hiredoor', 'wellfound', 'remote_co', 'builtin',
  'unstop', 'foundit', 'dare2compete', 'geeksforgeeks', 'prepinsta', 'techgig',
  'codechef', 'codeforces', 'hirect', 'otta', 'ycombinator',
  'remotive', 'arbeitnow', 'remoteok', 'himalayas', 'himalayas_search',
  'jobicy', 'themuse', 'weworkremotely', 'workingnomads', 'hackernews',
]);

export const isDiscoverySource = id => DISCOVERY_SOURCES.has(String(id || '').toLowerCase());

export const GLOBAL_PLATFORM_REGISTRY = UNIVERSAL_SOURCE_REGISTRY.filter(
  s => s.category === 'ATS Provider' || isDiscoverySource(s.id) || s.id === 'company_careers_chromium'
);

const runtimeSourceOverrides = new Map();

const isRealEnvVal = (k) => {
  const v = String(process.env[k] || '').trim();
  return Boolean(v && !/^your_/i.test(v) && !/^placeholder/i.test(v));
};

export const setSourceEnabled = (sourceId, enabled) => {
  const id = String(sourceId || '').toLowerCase();
  runtimeSourceOverrides.set(id, Boolean(enabled));
  return getSourcesCatalog().find((s) => s.id === id) || null;
};

export const validateConfiguredCredentials = () => {
  return GLOBAL_PLATFORM_REGISTRY.filter((s) => Array.isArray(s.envKeys) || s.optionalEnv).map((s) => {
    const keys = Array.isArray(s.envKeys) ? s.envKeys : [s.optionalEnv];
    const effectiveKeys = s.id === 'internshala' && !keys.some(isRealEnvVal)
      ? ['HIREDOOR_EMAIL', 'HIREDOOR_PASSWORD']
      : keys;
    const presentKeys = effectiveKeys.filter(isRealEnvVal);
    const missingKeys = effectiveKeys.filter((k) => !isRealEnvVal(k));
    const valid = s.authRequired
      ? (s.requireAllKeys ? missingKeys.length === 0 : presentKeys.length > 0)
      : true;
    return {
      sourceId: s.id,
      name: s.name,
      authRequired: Boolean(s.authRequired),
      configured: presentKeys.length > 0,
      valid,
      presentKeys,
      missingKeys,
      status: valid ? ACCESS_STATUS.WORKING : ACCESS_STATUS.CREDENTIALS_REQUIRED,
    };
  });
};

export const getSourcesCatalog = () => {
  return GLOBAL_PLATFORM_REGISTRY.map((s) => {
    const hasKeys = Array.isArray(s.envKeys)
      ? (s.requireAllKeys ? s.envKeys.every(isRealEnvVal) : s.envKeys.some(isRealEnvVal))
      : false;
    const configured = !s.authRequired ? true : hasKeys;
    const defaultEnabled = s.authRequired ? configured : Boolean(s.enabledByDefault);
    const override = runtimeSourceOverrides.has(s.id) ? runtimeSourceOverrides.get(s.id) : defaultEnabled;
    const accessStatus = s.accessStatus || (configured ? ACCESS_STATUS.WORKING : ACCESS_STATUS.CREDENTIALS_REQUIRED);
    return {
      ...s,
      configured,
      accessStatus,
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
    recruitee: { companyId: 'bunq', name: 'bunq', atsProvider: 'recruitee', atsIdentifier: 'bunq' },
  };
  try {
    if (atsSamples[id]) {
      const jobs = await fetchJobsFromAts(atsSamples[id], { timeoutMs: 10000, maxRetries: 1 });
      return { ok: true, sourceId: id, status: ACCESS_STATUS.WORKING, fetchedCount: jobs.length, latencyMs: Date.now() - t0 };
    }
    const jobs = await fetchJobsFromPlatform(platformId);
    return { ok: true, sourceId: platformId, status: ACCESS_STATUS.WORKING, fetchedCount: jobs.length, latencyMs: Date.now() - t0 };
  } catch (err) {
    const meta = getSourcesCatalog().find((s) => s.id === id);
    return {
      ok: false,
      sourceId: platformId,
      status: meta?.accessStatus || ACCESS_STATUS.FAILED,
      error: err.message,
      latencyMs: Date.now() - t0,
    };
  }
};

export const fetchJobsFromPlatform = async (platformId, options = {}) => {
  const id = String(platformId || '').toLowerCase();
  const meta = getSourcesCatalog().find((s) => s.id === id);
  if (!meta) throw new Error(`Unknown platform: ${platformId}`);
  if (!meta.enabled) {
    throw new Error(meta.disabledReason || `Platform ${meta.name} (${meta.accessStatus}) requires credentials or authorization before enabling.`);
  }

  if (id === 'company_careers_chromium') {
    const res = await scrapeVerifiedCareerPages({ limit: options.limit || 8 });
    return res?.jobs || [];
  }

  if (id === 'linkedin') {
    const res = await scrapeLinkedInJobs({ maxJobs: options.limit || 30, headless: true });
    return res?.jobs || [];
  }

  if (id === 'internshala') {
    const res = await scrapeInternshalaJobs({ maxJobs: options.limit || 30, headless: true });
    return res?.jobs || [];
  }

  if (id === 'hiredoor') {
    return discoverHireDoorJobs(options.limit || 30);
  }

  if (id === 'wellfound') {
    const res = await scrapeWellfoundJobs({ maxJobs: options.limit || 20, headless: true });
    return res?.jobs || [];
  }

  if (id === 'remote_co') {
    const res = await scrapeRemoteCoJobs({ maxJobs: options.limit || 20, headless: true });
    return res?.jobs || [];
  }

  if (id === 'builtin') {
    const res = await scrapeBuiltInJobs({ maxJobs: options.limit || 20, headless: true });
    return res?.jobs || [];
  }

  if (id === 'unstop') {
    const res = await scrapeUnstopJobs({ maxJobs: options.limit || 20, headless: true });
    return res?.jobs || [];
  }

  if (id === 'foundit') {
    const res = await scrapeFounditJobs({ maxJobs: options.limit || 20, headless: true });
    return res?.jobs || [];
  }

  if (id === 'dare2compete') {
    const res = await scrapeDare2CompeteJobs({ maxJobs: options.limit || 20, headless: true });
    return res?.jobs || [];
  }

  if (id === 'geeksforgeeks') {
    const res = await scrapeGeeksforGeeksJobs({ maxJobs: options.limit || 20, headless: true });
    return res?.jobs || [];
  }

  if (id === 'prepinsta') {
    const res = await scrapePrepInstaJobs({ maxJobs: options.limit || 20, headless: true });
    return res?.jobs || [];
  }

  if (id === 'techgig') {
    const res = await scrapeTechGigJobs({ maxJobs: options.limit || 20, headless: true });
    return res?.jobs || [];
  }

  if (id === 'codechef') {
    const res = await scrapeCodeChefJobs({ maxJobs: options.limit || 20, headless: true });
    return res?.jobs || [];
  }

  if (id === 'codeforces') {
    const res = await scrapeCodeforcesJobs({ maxJobs: options.limit || 20, headless: true });
    return res?.jobs || [];
  }

  if (id === 'hirect') {
    const res = await scrapeHirectJobs({ maxJobs: options.limit || 20, headless: true });
    return res?.jobs || [];
  }

  if (id === 'otta') {
    const res = await searchOttaJobs({ query: options.query || 'software', location: options.location || 'Remote', limit: options.limit || 20 });
    return res || [];
  }

  if (id === 'ycombinator') {
    const res = await searchYCombinatorJobs({ query: options.query || 'software', location: options.location || 'Remote', limit: options.limit || 20 });
    return res || [];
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
        applyUrl: j.apply_url || j.url,
        sourceApplyUrl: j.url,
        postedAt: j.date,
        salaryMin: j.salary_min,
        salaryMax: j.salary_max,
      })
    );
  }

  if (id === 'himalayas' || id === 'himalayas_search') {
    const headers = isRealEnvVal('HIMALAYAS_API_KEY')
      ? { Authorization: `Bearer ${process.env.HIMALAYAS_API_KEY}` }
      : {};
    const url = id === 'himalayas_search'
      ? `https://himalayas.app/jobs/api/search?q=${encodeURIComponent(options.query || 'software')}`
      : 'https://himalayas.app/jobs/api?limit=25';
    const data = await fetchJsonWithRetry(url, { headers }, { provider: id });
    return (data.jobs || []).map((j) =>
      normalizeAtsJob({
        company: { companyId: makeCompanyId(j.companyName), name: j.companyName, logoUrl: j.companyLogo || '', country: 'Remote' },
        source: id,
        sourceJobId: j.guid || j.applicationLink,
        title: j.title,
        description: j.description || j.excerpt || '',
        location: (j.locationRestrictions || []).join(', ') || 'Remote',
        workMode: 'remote',
        applyUrl: j.applicationLink,
        postedAt: j.pubDate ? new Date(j.pubDate * 1000).toISOString() : null,
        salaryMin: j.minSalary,
        salaryMax: j.maxSalary,
        currency: j.currency,
      })
    );
  }

  if (id === 'jobicy') {
    const headers = isRealEnvVal('JOBICY_API_KEY')
      ? { 'X-Api-Key': process.env.JOBICY_API_KEY }
      : {};
    const data = await fetchJsonWithRetry('https://jobicy.com/api/v2/remote-jobs?count=25', { headers }, { provider: 'jobicy' });
    return (data.jobs || []).map((j) =>
      normalizeAtsJob({
        company: { companyId: makeCompanyId(j.companyName), name: j.companyName, logoUrl: j.companyLogo || '', country: j.jobGeo || 'Remote' },
        source: 'jobicy',
        sourceJobId: j.id,
        title: j.jobTitle,
        description: j.jobDescription || j.jobExcerpt || '',
        location: j.jobGeo || 'Remote',
        workMode: 'remote',
        employmentType: Array.isArray(j.jobType) ? j.jobType[0] : j.jobType,
        applyUrl: j.url,
        postedAt: j.pubDate,
        salaryMin: j.annualSalaryMin,
        salaryMax: j.annualSalaryMax,
        currency: j.salaryCurrency,
      })
    );
  }

  if (id === 'themuse') {
    const apiKeyParam = isRealEnvVal('THE_MUSE_API_KEY') ? `&api_key=${encodeURIComponent(process.env.THE_MUSE_API_KEY)}` : '';
    const data = await fetchJsonWithRetry(
      `https://www.themuse.com/api/public/jobs?page=1${apiKeyParam}`,
      {},
      { provider: 'themuse' }
    );
    return (data.results || []).map((j) =>
      normalizeAtsJob({
        company: { companyId: makeCompanyId(j.company?.name || 'themuse'), name: j.company?.name || 'Employer' },
        source: 'themuse',
        sourceJobId: j.id,
        title: j.name,
        description: j.contents || '',
        location: (j.locations || []).map((l) => l.name).join(', ') || 'Global',
        applyUrl: j.refs?.landing_page || '',
        postedAt: j.publication_date,
        category: (j.categories || []).map((c) => c.name).join(', '),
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
    const kids = (thread?.kids || []).slice(0, 60);
    const items = await Promise.all(
      kids.map((kid) =>
        fetchJsonWithRetry(`https://hacker-news.firebaseio.com/v0/item/${kid}.json`, {}, { provider: 'hackernews', maxRetries: 0, minIntervalMs: 10 }).catch(() => null)
      )
    );
    return items
      .filter((it) => it && !it.deleted && !it.dead && it.text)
      .map((it) => {
        const plain = String(it.text)
          .replace(/<[^>]+>/g, ' ')
          .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
          .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
          .replace(/&quot;/g, '"')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&amp;/g, '&')
          .replace(/\s+/g, ' ')
          .trim();
        const segs = plain.split('|').map((s) => s.trim()).filter(Boolean);
        const nonUrlSegs = segs.filter((s) => !/^https?:\/\//i.test(s) && !/^www\./i.test(s));
        const companyName = (nonUrlSegs[0] || segs[0] || 'YC / HN Startup').slice(0, 60);
        const title = (nonUrlSegs[1] || 'Software Engineer').slice(0, 120);
        const location = (nonUrlSegs[2] || 'Remote').slice(0, 80);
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

  // ── Credential-Gated Global Job APIs ────────────────────────────────────────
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

  if (id === 'jooble') {
    const data = await fetchJsonWithRetry(
      `https://jooble.org/api/${encodeURIComponent(process.env.JOOBLE_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keywords: options.query || 'software developer', location: options.location || 'India' }),
      },
      { provider: 'jooble' }
    );
    return (data.jobs || []).map((j) =>
      normalizeAtsJob({
        company: { companyId: makeCompanyId(j.company || 'jooble'), name: j.company || 'Employer', country: 'India' },
        source: 'jooble',
        sourceJobId: j.id || j.link,
        title: j.title,
        description: j.snippet || '',
        location: j.location || 'India',
        applyUrl: j.link,
        postedAt: j.updated,
      })
    );
  }

  if (id === 'jsearch') {
    const key = process.env.JSEARCH_API_KEY || process.env.RAPIDAPI_KEY;
    const data = await fetchJsonWithRetry(
      `https://jsearch.p.rapidapi.com/search?query=${encodeURIComponent(options.query || 'software developer in india')}&num_pages=1`,
      { headers: { 'X-RapidAPI-Key': key, 'X-RapidAPI-Host': 'jsearch.p.rapidapi.com' } },
      { provider: 'jsearch' }
    );
    return (data.data || []).map((j) =>
      normalizeAtsJob({
        company: { companyId: makeCompanyId(j.employer_name || 'jsearch'), name: j.employer_name || 'Employer', logoUrl: j.employer_logo || '', officialWebsite: j.employer_website || '' },
        source: 'jsearch',
        sourceJobId: j.job_id,
        title: j.job_title,
        description: j.job_description || '',
        location: [j.job_city, j.job_state, j.job_country].filter(Boolean).join(', ') || 'India',
        country: j.job_country || 'India',
        workMode: j.job_is_remote ? 'remote' : 'onsite',
        employmentType: j.job_employment_type,
        applyUrl: j.job_apply_link,
        postedAt: j.job_posted_at_datetime_utc,
        salaryMin: j.job_min_salary,
        salaryMax: j.job_max_salary,
        currency: j.job_salary_currency,
      })
    );
  }

  if (id === 'serpapi') {
    const data = await fetchJsonWithRetry(
      `https://serpapi.com/search.json?engine=google_jobs&q=${encodeURIComponent(options.query || 'software engineer india')}&api_key=${encodeURIComponent(process.env.SERPAPI_API_KEY)}`,
      {},
      { provider: 'serpapi' }
    );
    return (data.jobs_results || []).map((j) =>
      normalizeAtsJob({
        company: { companyId: makeCompanyId(j.company_name || 'serpapi'), name: j.company_name || 'Employer' },
        source: 'serpapi',
        sourceJobId: j.job_id,
        title: j.title,
        description: j.description || '',
        location: j.location || 'India',
        applyUrl: j.apply_options?.[0]?.link || j.related_links?.[0]?.link || '',
      })
    );
  }

  if (id === 'searchapi') {
    const data = await fetchJsonWithRetry(
      `https://www.searchapi.io/api/v1/search?engine=google_jobs&q=${encodeURIComponent(options.query || 'software engineer india')}&api_key=${encodeURIComponent(process.env.SEARCHAPI_API_KEY)}`,
      {},
      { provider: 'searchapi' }
    );
    return (data.jobs || []).map((j) =>
      normalizeAtsJob({
        company: { companyId: makeCompanyId(j.company_name || 'searchapi'), name: j.company_name || 'Employer' },
        source: 'searchapi',
        sourceJobId: j.job_id,
        title: j.title,
        description: j.description || '',
        location: j.location || 'India',
        applyUrl: j.apply_link || '',
      })
    );
  }

  if (id === 'theirstack') {
    const data = await fetchJsonWithRetry(
      'https://api.theirstack.com/v1/jobs/search',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.THEIRSTACK_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ page: 0, limit: 25, job_country_code_or: ['IN'], posted_at_max_age_days: 7 }),
      },
      { provider: 'theirstack' }
    );
    return (data.data || []).map((j) =>
      normalizeAtsJob({
        company: { companyId: makeCompanyId(j.company || 'theirstack'), name: j.company || 'Employer', domain: j.company_domain || '' },
        source: 'theirstack',
        sourceJobId: j.id,
        title: j.job_title,
        description: j.description || '',
        location: j.location || 'India',
        workMode: j.remote ? 'remote' : 'onsite',
        applyUrl: j.final_url || j.url,
        postedAt: j.date_posted,
      })
    );
  }

  if (id === 'reed') {
    const basic = Buffer.from(`${process.env.REED_API_KEY}:`).toString('base64');
    const data = await fetchJsonWithRetry(
      'https://www.reed.co.uk/api/1.0/search?keywords=software&resultsToTake=25',
      { headers: { Authorization: `Basic ${basic}` } },
      { provider: 'reed' }
    );
    return (data.results || []).map((j) =>
      normalizeAtsJob({
        company: { companyId: makeCompanyId(j.employerName || 'reed'), name: j.employerName || 'Employer', country: 'UK' },
        source: 'reed',
        sourceJobId: j.jobId,
        title: j.jobTitle,
        description: j.jobDescription || '',
        location: j.locationName || 'UK',
        country: 'UK',
        salaryMin: j.minimumSalary,
        salaryMax: j.maximumSalary,
        currency: 'GBP',
        applyUrl: j.jobUrl,
        postedAt: j.date,
      })
    );
  }

  if (id === 'careerjet') {
    const data = await fetchJsonWithRetry(
      `http://public.api.careerjet.net/search?locale_code=en_IN&keywords=${encodeURIComponent(options.query || 'software')}&affid=${encodeURIComponent(process.env.CAREERJET_API_KEY)}&user_ip=127.0.0.1&user_agent=${encodeURIComponent('SkillVerseAI/1.0')}`,
      {},
      { provider: 'careerjet' }
    );
    return (data.jobs || []).map((j) =>
      normalizeAtsJob({
        company: { companyId: makeCompanyId(j.company || 'careerjet'), name: j.company || 'Employer', country: 'India' },
        source: 'careerjet',
        sourceJobId: j.url,
        title: j.title,
        description: j.description || '',
        location: j.locations || 'India',
        applyUrl: j.url,
        postedAt: j.date,
      })
    );
  }

  if (id === 'findwork') {
    const data = await fetchJsonWithRetry(
      'https://findwork.dev/api/jobs/?search=software',
      { headers: { Authorization: `Token ${process.env.FINDWORK_API_KEY}` } },
      { provider: 'findwork' }
    );
    return (data.results || []).map((j) =>
      normalizeAtsJob({
        company: { companyId: makeCompanyId(j.company_name || 'findwork'), name: j.company_name || 'Employer', logoUrl: j.logo || '' },
        source: 'findwork',
        sourceJobId: j.id,
        title: j.role,
        description: j.text || '',
        location: j.location || 'Remote',
        workMode: j.remote ? 'remote' : 'onsite',
        employmentType: j.employment_type,
        applyUrl: j.url,
        postedAt: j.date_posted,
        skills: j.keywords || [],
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

  throw new Error(meta.disabledReason || `Adapter for ${id} (${meta.accessStatus}) requires authorized API integration.`);
};
