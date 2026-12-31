import { logger } from '../../config/logger.js';
import { runSearchProviders } from '../deepResearchProviders.service.js';
import { ALL_INDIA_STATE_QUERIES } from './allIndiaQueryMatrix.js';
import { detectAtsFromUrl } from './ats/index.js';
import { normalizeEmployerDomain, resolveCompanyBranding } from './branding.service.js';
import { discoverOfficialHrContacts } from './companyContactDiscovery.service.js';
import { evaluateJobEligibility } from './jobEligibility.service.js';
import { getDiscoveryCheckpoint, saveDiscoveryCheckpoint, upsertCompany, upsertJobsBatch } from './recruitmentDb.service.js';
import { isSafeExternalUrl, makeCompanyId } from './security.js';
import { env } from '../../config/env.js';

const CHECKPOINT_KEY = 'prn_pan_india_checkpoint';

/**
 * Representative district directory across all 28 States and 8 UTs,
 * prioritizing Tier 1, Tier 2, Tier 3, and emerging software hubs.
 */
export const PAN_INDIA_DISTRICTS = [
  // Maharashtra (Tier 1, 2, 3 hubs)
  { state: 'Maharashtra', district: 'Nashik', tier: 2 },
  { state: 'Maharashtra', district: 'Chhatrapati Sambhajinagar', tier: 2 },
  { state: 'Maharashtra', district: 'Jalgaon', tier: 3 },
  { state: 'Maharashtra', district: 'Pune', tier: 1 },
  { state: 'Maharashtra', district: 'Mumbai Suburban', tier: 1 },
  { state: 'Maharashtra', district: 'Nagpur', tier: 2 },
  { state: 'Maharashtra', district: 'Thane', tier: 1 },
  { state: 'Maharashtra', district: 'Kolhapur', tier: 3 },
  // Karnataka
  { state: 'Karnataka', district: 'Bengaluru Urban', tier: 1 },
  { state: 'Karnataka', district: 'Mysuru', tier: 2 },
  { state: 'Karnataka', district: 'Dakshina Kannada (Mangaluru)', tier: 2 },
  { state: 'Karnataka', district: 'Dharwad (Hubli)', tier: 2 },
  { state: 'Karnataka', district: 'Belagavi', tier: 3 },
  // Telangana & Andhra Pradesh
  { state: 'Telangana', district: 'Hyderabad', tier: 1 },
  { state: 'Telangana', district: 'Warangal', tier: 2 },
  { state: 'Andhra Pradesh', district: 'Visakhapatnam', tier: 2 },
  { state: 'Andhra Pradesh', district: 'Vijayawada', tier: 2 },
  { state: 'Andhra Pradesh', district: 'Tirupati', tier: 3 },
  // Madhya Pradesh & Rajasthan & Gujarat
  { state: 'Madhya Pradesh', district: 'Indore', tier: 2 },
  { state: 'Madhya Pradesh', district: 'Bhopal', tier: 2 },
  { state: 'Madhya Pradesh', district: 'Gwalior', tier: 3 },
  { state: 'Rajasthan', district: 'Jaipur', tier: 2 },
  { state: 'Rajasthan', district: 'Udaipur', tier: 3 },
  { state: 'Rajasthan', district: 'Jodhpur', tier: 2 },
  { state: 'Gujarat', district: 'Ahmedabad', tier: 1 },
  { state: 'Gujarat', district: 'Surat', tier: 2 },
  { state: 'Gujarat', district: 'Vadodara', tier: 2 },
  { state: 'Gujarat', district: 'Rajkot', tier: 2 },
  // Tamil Nadu & Kerala
  { state: 'Tamil Nadu', district: 'Chennai', tier: 1 },
  { state: 'Tamil Nadu', district: 'Coimbatore', tier: 2 },
  { state: 'Tamil Nadu', district: 'Madurai', tier: 2 },
  { state: 'Tamil Nadu', district: 'Tiruchirappalli', tier: 2 },
  { state: 'Kerala', district: 'Ernakulam (Kochi)', tier: 2 },
  { state: 'Kerala', district: 'Thiruvananthapuram', tier: 2 },
  { state: 'Kerala', district: 'Kozhikode', tier: 2 },
  // North & East & NE India
  { state: 'Delhi (NCT)', district: 'New Delhi', tier: 1 },
  { state: 'Haryana', district: 'Gurugram', tier: 1 },
  { state: 'Uttar Pradesh', district: 'Gautam Buddha Nagar (Noida)', tier: 1 },
  { state: 'Uttar Pradesh', district: 'Lucknow', tier: 2 },
  { state: 'Uttar Pradesh', district: 'Kanpur', tier: 2 },
  { state: 'Uttar Pradesh', district: 'Varanasi', tier: 3 },
  { state: 'West Bengal', district: 'Kolkata', tier: 1 },
  { state: 'West Bengal', district: 'Darjeeling (Siliguri)', tier: 3 },
  { state: 'Odisha', district: 'Khordha (Bhubaneswar)', tier: 2 },
  { state: 'Bihar', district: 'Patna', tier: 2 },
  { state: 'Jharkhand', district: 'Ranchi', tier: 2 },
  { state: 'Chhattisgarh', district: 'Raipur', tier: 2 },
  { state: 'Punjab', district: 'SAS Nagar (Mohali)', tier: 2 },
  { state: 'Punjab', district: 'Ludhiana', tier: 2 },
  { state: 'Chandigarh', district: 'Chandigarh', tier: 2 },
  { state: 'Uttarakhand', district: 'Dehradun', tier: 2 },
  { state: 'Himachal Pradesh', district: 'Shimla', tier: 3 },
  { state: 'Assam', district: 'Kamrup Metro (Guwahati)', tier: 2 },
  { state: 'Goa', district: 'North Goa (Panaji)', tier: 2 },
  { state: 'Jammu & Kashmir', district: 'Srinagar', tier: 3 },
  { state: 'Ladakh', district: 'Leh', tier: 3 },
  { state: 'Puducherry', district: 'Puducherry', tier: 3 },
  { state: 'Tripura', district: 'West Tripura (Agartala)', tier: 3 },
  { state: 'Meghalaya', district: 'East Khasi Hills (Shillong)', tier: 3 },
  { state: 'Manipur', district: 'Imphal West', tier: 3 },
  { state: 'Nagaland', district: 'Dimapur', tier: 3 },
  { state: 'Mizoram', district: 'Aizawl', tier: 3 },
  { state: 'Arunachal Pradesh', district: 'Papum Pare (Itanagar)', tier: 3 },
  { state: 'Sikkim', district: 'Gangtok', tier: 3 },
  { state: 'Andaman & Nicobar Islands', district: 'South Andaman (Port Blair)', tier: 3 },
  { state: 'Dadra & Nagar Haveli and Daman & Diu', district: 'Silvassa', tier: 3 },
  { state: 'Lakshadweep', district: 'Kavaratti', tier: 3 },
];

const AGGREGATOR_OR_DIR_RE = /(?:^|\.)(?:linkedin\.com|naukri\.com|indeed\.com|glassdoor\.com|glassdoor\.co\.in|ambitionbox\.com|goodfirms\.co|clutch\.co|justdial\.com|indiamart\.com|sulekha\.com|wikipedia\.org|facebook\.com|instagram\.com|twitter\.com|x\.com|youtube\.com|crunchbase\.com|tracxn\.com|zaubacorp\.com|tofler\.in|signalhire\.com|rocketreach\.co|bebee\.com|internshala\.com|apna\.co|unstop\.com|wellfound\.com|cutshort\.io|devsunite\.com|hiredoor\.in|freshersworld\.com|shine\.com|foundit\.in)$/i;

export const generatePrnQueries = ({ state, district, mode = 'all' }) => {
  const cleanDist = String(district || '').replace(/\s*\([^)]*\)/g, '').trim();
  const base = mode === 'startups'
    ? [
        `software startups hiring in ${cleanDist} ${state}`,
        `AI SaaS startups in ${cleanDist} careers internship`,
      ]
    : [
        `software companies in ${cleanDist} ${state} careers`,
        `IT companies in ${cleanDist} hiring freshers interns`,
      ];
  return base;
};

async function searchPrnWeb(query, limit = 6) {
  // 1. Firecrawl v2 (existing key)
  const fcKey = env.FIRECRAWL_API_KEY || process.env.FIRECRAWL_API_KEY || '';
  if (fcKey) {
    try {
      const res = await fetch('https://api.firecrawl.dev/v2/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${fcKey.trim()}` },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({ query, limit }),
      });
      if (res.ok) {
        const data = await res.json();
        const web = Array.isArray(data?.data?.web) ? data.data.web : [];
        if (web.length) {
          return web.map((w) => ({ url: w.url || '', title: w.title || '', snippet: w.description || '', provider: 'firecrawl' }));
        }
      }
    } catch {
      // fall through
    }
  }
  // 2. Shared Deep Research search providers (Exa -> Tavily -> Gemini Google Search Grounding)
  try {
    const deep = await runSearchProviders(query, { mode: 'quick', limit, maxProviders: 3 });
    if (Array.isArray(deep) && deep.length) {
      return deep.map((r) => ({ url: r.url || '', title: r.title || '', snippet: r.snippet || '', provider: r.provider || 'deep_research' }));
    }
  } catch {
    // non-fatal
  }
  return [];
}

const deriveCompanyNameFromDomain = (domain = '', title = '') => {
  const fromTitle = String(title || '').split(/[|\-–:]/)[0].trim();
  if (fromTitle && fromTitle.length >= 2 && fromTitle.length <= 45 && !/top\s+\d+|best\s+|companies\s+in|jobs\s+in|careers/i.test(fromTitle)) {
    return fromTitle;
  }
  const label = domain.split('.')[0] || '';
  return label.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
};

const defaultState = () => ({
  nextDistrictIndex: 0,
  scannedDistricts: [],
  failedDistricts: [],
  companiesDiscovered: 0,
  startupsDiscovered: 0,
  domainsVerified: 0,
  careersFound: 0,
  newAtsBoards: 0,
  jobsCollected: 0,
  jobsCollectedToday: 0,
  todayDate: '',
  lastRunAt: '',
  status: 'idle',
  logs: [],
});

export const getPrnStatus = async () => {
  const saved = await getDiscoveryCheckpoint(CHECKPOINT_KEY).catch(() => null);
  const st = { ...defaultState(), ...(saved || {}) };
  return {
    engine: 'PRN — PAN India Discovery Engine',
    statesTotal: ALL_INDIA_STATE_QUERIES.length,
    districtsTotal: PAN_INDIA_DISTRICTS.length,
    districtsScanned: Array.isArray(st.scannedDistricts) ? st.scannedDistricts.length : 0,
    pendingDistricts: Math.max(0, PAN_INDIA_DISTRICTS.length - (Array.isArray(st.scannedDistricts) ? st.scannedDistricts.length : 0)),
    ...st,
  };
};

/**
 * Execute one fair-rotation PAN India Discovery batch across Indian districts:
 *   State -> District -> City -> Company/Startup Discovery -> Official Domain ->
 *   Careers Page -> ATS Identification -> Branding/HR -> Database Persistence.
 */
export const runPanIndiaDiscoveryBatch = async ({
  maxDistricts = 4,
  stateFilter = '',
  districtFilter = '',
  mode = 'all',
  onLog = null,
} = {}) => {
  const log = (msg) => {
    logger.info({ engine: 'prn' }, msg);
    if (typeof onLog === 'function') onLog(msg);
  };

  const saved = await getDiscoveryCheckpoint(CHECKPOINT_KEY).catch(() => null);
  const st = { ...defaultState(), ...(saved || {}) };
  const todayIst = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  if (st.todayDate !== todayIst) {
    st.todayDate = todayIst;
    st.jobsCollectedToday = 0;
  }

  let pool = PAN_INDIA_DISTRICTS;
  if (stateFilter) {
    pool = pool.filter((d) => d.state.toLowerCase() === String(stateFilter).toLowerCase());
  }
  if (districtFilter) {
    pool = pool.filter((d) => d.district.toLowerCase().includes(String(districtFilter).toLowerCase()));
  }
  if (!pool.length) {
    return { ok: false, reason: 'no_matching_districts', status: await getPrnStatus() };
  }

  const startIdx = stateFilter || districtFilter ? 0 : st.nextDistrictIndex % pool.length;
  const targets = Array.from({ length: Math.min(maxDistricts, pool.length) }, (_, i) => pool[(startIdx + i) % pool.length]);

  const scannedSet = new Set(Array.isArray(st.scannedDistricts) ? st.scannedDistricts : []);
  const failedSet = new Set(Array.isArray(st.failedDistricts) ? st.failedDistricts : []);
  const discoveredDomains = new Set();
  const discoveredCompanies = [];
  const discoveredJobs = [];
  const batchLogs = [];
  const recordLog = (m) => { batchLogs.push(`[${new Date().toTimeString().slice(0, 8)}] ${m}`); log(m); };

  let batchCompanies = 0;
  let batchStartups = 0;
  let batchCareers = 0;
  let batchAts = 0;

  for (const target of targets) {
    const key = `${target.state}::${target.district}`;
    const queries = generatePrnQueries({ state: target.state, district: target.district, mode });
    recordLog(`PRN scanning ${target.district}, ${target.state} (Tier ${target.tier})`);
    let foundAny = false;

    for (const q of queries) {
      const hits = await searchPrnWeb(q, 5);
      for (const h of hits) {
        if (!h.url || !isSafeExternalUrl(h.url)) continue;
        const cleanUrl = h.url.replace(/^http:\/\//i, 'https://');
        let host = '';
        try {
          host = new URL(cleanUrl).hostname.toLowerCase().replace(/^www\./, '');
        } catch {
          continue;
        }
        if (!host || AGGREGATOR_OR_DIR_RE.test(host)) continue;

        const domain = normalizeEmployerDomain(host);
        if (!domain || AGGREGATOR_OR_DIR_RE.test(domain) || discoveredDomains.has(domain)) continue;
        discoveredDomains.add(domain);
        foundAny = true;

        const companyName = deriveCompanyNameFromDomain(domain, h.title);
        const isStartup = /\b(startup|saas|ai|labs|technologies|tech)\b/i.test(`${companyName} ${h.snippet}`);
        const ats = detectAtsFromUrl(cleanUrl);
        const isCareerUrl = /career|jobs|hiring|openings|apply/i.test(cleanUrl);

        if (isCareerUrl) {
          batchCareers += 1;
          const extracted = await crawlCareersPageForJobs({
            companyName,
            companyId,
            domain,
            careersUrl: cleanUrl,
            state: target.state,
            district: target.district,
            logoUrl: brand?.logoUrl || '',
            contacts,
          }).catch(() => []);
          for (const ej of extracted) discoveredJobs.push(ej);
        }
        if (ats) batchAts += 1;
        if (isStartup) batchStartups += 1;
        batchCompanies += 1;

        const brand = await resolveCompanyBranding({ name: companyName, domain, officialWebsite: `https://${domain}` }).catch(() => null);
        const contacts = await discoverOfficialHrContacts({ domain, officialWebsite: `https://${domain}`, careersUrl: isCareerUrl ? cleanUrl : '' }).catch(() => null);

        const companyId = makeCompanyId(domain);
        discoveredCompanies.push({
          companyId,
          name: companyName,
          domain,
          officialDomain: domain,
          officialWebsite: `https://${domain}`,
          careersUrl: isCareerUrl ? cleanUrl : '',
          country: 'India',
          headquarters: `${target.district}, ${target.state}`,
          logoUrl: brand?.logoUrl || '',
          primaryColor: brand?.primaryColor || '',
          atsProvider: ats || 'custom',
          atsIdentifier: ats ? companyId : '',
          sourceReferences: [`prn:${target.state}:${target.district}`],
          verified: true,
        });

        // Only create a job record when the URL is a verified deep ATS posting
        if (ats && /\/jobs?\/|\/postings?\/|\?gh_jid=/i.test(cleanUrl)) {
          const elig = evaluateJobEligibility({ title: h.title, location: `${target.district}, ${target.state}, India`, description: h.snippet });
          if (elig.indiaEligible && elig.isTechJob) {
            discoveredJobs.push({
              companyId,
              companyName,
              companyDomain: domain,
              title: String(h.title || '').slice(0, 120),
              location: `${target.district}, ${target.state}, India`,
              indiaState: target.state,
              description: h.snippet || '',
              logoUrl: brand?.logoUrl || '',
              directApplyUrl: cleanUrl,
              originalSourceUrl: cleanUrl,
              applyUrl: cleanUrl,
              applyUrlKind: 'direct',
              source: 'prn',
              hrEmail: contacts?.hrEmail || '',
              hrPhone: contacts?.hrPhone || '',
              contactSourceUrl: contacts?.contactSourceUrl || '',
              contactEvidence: contacts?.contactEvidence || '',
              indiaEligible: true,
              isTechJob: true,
              indiaPriority: elig.indiaPriority,
              indiaRank: elig.indiaRank,
            });
          }
        }
      }
    }

    if (foundAny) {
      scannedSet.add(key);
      failedSet.delete(key);
    } else {
      failedSet.add(key);
    }
  }

  // Persist verified employers and any deep ATS jobs
  for (const comp of discoveredCompanies) {
    await upsertCompany(comp).catch(() => null);
  }
  const jobSave = discoveredJobs.length > 0 ? await upsertJobsBatch(discoveredJobs) : { inserted: 0, duplicates: 0 };

  const nextIdx = stateFilter || districtFilter ? st.nextDistrictIndex : (startIdx + targets.length) % pool.length;
  const updatedState = {
    nextDistrictIndex: nextIdx,
    scannedDistricts: Array.from(scannedSet),
    failedDistricts: Array.from(failedSet),
    companiesDiscovered: (st.companiesDiscovered || 0) + batchCompanies,
    startupsDiscovered: (st.startupsDiscovered || 0) + batchStartups,
    domainsVerified: (st.domainsVerified || 0) + discoveredDomains.size,
    careersFound: (st.careersFound || 0) + batchCareers,
    newAtsBoards: (st.newAtsBoards || 0) + batchAts,
    jobsCollected: (st.jobsCollected || 0) + (jobSave.inserted || 0),
    jobsCollectedToday: (st.jobsCollectedToday || 0) + (jobSave.inserted || 0),
    todayDate: todayIst,
    lastRunAt: new Date().toISOString(),
    status: 'completed',
    logs: [...batchLogs, ...(st.logs || [])].slice(0, 60),
  };

  await saveDiscoveryCheckpoint(CHECKPOINT_KEY, updatedState).catch(() => null);

  return {
    ok: true,
    districtsAttempted: targets.map((t) => `${t.district}, ${t.state}`),
    batch: {
      companies: batchCompanies,
      startups: batchStartups,
      domainsVerified: discoveredDomains.size,
      careersFound: batchCareers,
      newAtsBoards: batchAts,
      jobsInserted: jobSave.inserted || 0,
    },
    status: await getPrnStatus(),
  };
};

const VACANCY_LINK_RE = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]{1,180}?)<\/a>/gi;
const JOB_HREF_RE = /(?:greenhouse\.io|lever\.co|ashbyhq\.com|smartrecruiters\.com|myworkdayjobs\.com|workable\.com|zohorecruit\.|darwinbox\.|bamboohr\.com|recruitee\.com|teamtailor\.com|freshteam\.com|icims\.com|breezy\.hr|applytojob\.com|rippling\.com|\/jobs?\/[^"'?#]+|\/careers?\/[^"'?#]+\/[^"'?#]+|\/openings?\/[^"'?#]+|\/position\/[^"'?#]+|\?gh_jid=\d+)/i;
const TECH_ROLE_TITLE_RE = /\b(software|developer|engineer|intern|internship|frontend|backend|full\s*stack|react|node|java|python|mern|data|ai|ml|devops|cloud|qa|sdet|test|android|ios|flutter|ui\/ux|cyber|security|analyst|embedded|product|graduate|trainee)\b/i;

/**
 * Crawl a verified company careers page for actual technical vacancy links (direct HTML -> Jina Reader fallback).
 * Strictly validates URL safety, employer/ATS ownership, and India-first tech eligibility.
 */
export async function crawlCareersPageForJobs({
  companyName,
  companyId,
  domain,
  careersUrl,
  state = '',
  district = '',
  logoUrl = '',
  contacts = null,
  maxPerCompany = 10,
}) {
  if (!careersUrl || !isSafeExternalUrl(careersUrl)) return [];
  let html = '';
  try {
    const res = await fetch(careersUrl, {
      headers: { 'User-Agent': 'SkillVerseAI-Bot/1.0 (+https://skillverse.web.app)' },
      signal: AbortSignal.timeout(9000),
      redirect: 'follow',
    });
    if (res.ok && /html|text/i.test(res.headers.get('content-type') || '')) {
      html = (await res.text()).slice(0, 250000);
    }
  } catch {
    // non-fatal, fallback below
  }
  if (!html) {
    try {
      const jr = await fetch(`https://r.jina.ai/${careersUrl}`, { signal: AbortSignal.timeout(10000) });
      if (jr.ok) html = (await jr.text()).slice(0, 120000);
    } catch {
      return [];
    }
  }
  if (!html) return [];

  const found = [];
  const seen = new Set();
  const candidates = [];

  for (const m of html.matchAll(VACANCY_LINK_RE)) {
    candidates.push({ rawHref: m[1], rawText: m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() });
  }
  // Markdown links from Jina Reader fallback
  for (const m of html.matchAll(/\[([^\]]{4,120})\]\((https?:\/\/[^\s)]+)\)/g)) {
    candidates.push({ rawHref: m[2], rawText: m[1].trim() });
  }

  for (const c of candidates) {
    if (found.length >= maxPerCompany) break;
    if (!c.rawHref || /^#|mailto:|tel:|javascript:/i.test(c.rawHref)) continue;
    let abs = '';
    try {
      abs = new URL(c.rawHref, careersUrl).href;
    } catch {
      continue;
    }
    if (!isSafeExternalUrl(abs) || seen.has(abs)) continue;
    if (!JOB_HREF_RE.test(abs)) continue;
    const title = c.rawText.slice(0, 120);
    if (!title || title.length < 4 || /^(apply|view|read more|details|learn more|careers?|jobs?)$/i.test(title)) continue;
    if (!TECH_ROLE_TITLE_RE.test(title)) continue;

    let absHost = '';
    try {
      absHost = new URL(abs).hostname.toLowerCase().replace(/^www\./, '');
    } catch {
      continue;
    }
    const ats = detectAtsFromUrl(abs);
    if (!ats && !absHost.endsWith(domain)) continue; // keep strictly on employer domain or verified ATS

    const location = [district, state, 'India'].filter(Boolean).join(', ');
    const elig = evaluateJobEligibility({ title, location, description: `${title} at ${companyName} in ${location}` });
    if (!elig.indiaEligible || !elig.isTechJob) continue;

    seen.add(abs);
    found.push({
      companyId,
      companyName,
      companyDomain: domain,
      title,
      location,
      indiaState: state || '',
      description: `Discovered directly from ${companyName} official careers page (${careersUrl}).`,
      logoUrl,
      directApplyUrl: abs,
      originalSourceUrl: abs,
      applyUrl: abs,
      applyUrlKind: 'direct',
      source: 'prn',
      hrEmail: contacts?.hrEmail || '',
      hrPhone: contacts?.hrPhone || '',
      contactSourceUrl: contacts?.contactSourceUrl || '',
      contactEvidence: contacts?.contactEvidence || '',
      indiaEligible: true,
      isTechJob: true,
      indiaPriority: elig.indiaPriority,
      indiaRank: elig.indiaRank,
    });
  }
  return found;
}
