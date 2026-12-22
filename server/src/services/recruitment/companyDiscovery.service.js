import { validEmployer } from './posting.js';
import { detectAtsFromUrl } from './ats/index.js';
import { resolveCompanyBranding } from './branding.service.js';
import {
  chunkedBatchWrite,
  COLLECTIONS,
  getDiscoveryCheckpoint,
  listAllCompaniesRaw,
  saveDiscoveryCheckpoint,
  upsertCompany,
} from './recruitmentDb.service.js';
import { computeAlphabet, isSafeExternalUrl, makeCompanyId, normalizeDomain } from './security.js';

const fetchJson = async (url, timeoutMs = 12000) => {
  if (!isSafeExternalUrl(url)) throw new Error(`Blocked URL: ${url}`);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'SkillVerseAI-CompanyDiscovery/1.0',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Probe all supported public ATS endpoints for a company slug, returning ALL valid boards (multi-board support).
 */
export const probeAllAtsBoardsForCompany = async (nameOrDomain = '') => {
  const clean = normalizeDomain(nameOrDomain).split('.')[0] || String(nameOrDomain).toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!clean) return [];

  const probes = [
    { provider: 'greenhouse', url: `https://boards-api.greenhouse.io/v1/boards/${clean}/jobs`, careerUrl: `https://boards.greenhouse.io/${clean}` },
    { provider: 'lever', url: `https://api.lever.co/v0/postings/${clean}?mode=json`, careerUrl: `https://jobs.lever.co/${clean}` },
    { provider: 'lever', url: `https://api.eu.lever.co/v0/postings/${clean}?mode=json`, careerUrl: `https://jobs.eu.lever.co/${clean}` },
    { provider: 'ashby', url: `https://api.ashbyhq.com/posting-api/job-board/${clean}`, careerUrl: `https://jobs.ashbyhq.com/${clean}` },
    { provider: 'workable', url: `https://apply.workable.com/api/v1/widget/accounts/${clean}?details=false`, careerUrl: `https://apply.workable.com/${clean}` },
    { provider: 'smartrecruiters', url: `https://api.smartrecruiters.com/v1/companies/${clean}/postings?limit=1`, careerUrl: `https://jobs.smartrecruiters.com/${clean}` },
  ];

  const found = [];
  for (const p of probes) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3200);
      const res = await fetch(p.url, { signal: ctrl.signal });
      clearTimeout(timer);
      if (res.ok) {
        found.push({
          atsProvider: p.provider,
          atsIdentifier: clean,
          careerUrl: p.careerUrl,
          verified: true,
        });
      }
    } catch {
      // Try next ATS
    }
  }
  return found;
};

export const probeAtsProviderForCompany = async (nameOrDomain = '') => {
  const boards = await probeAllAtsBoardsForCompany(nameOrDomain);
  return boards[0] || null;
};

const inferCompanyType = (industry = '', source = '') => {
  const s = `${industry} ${source}`.toLowerCase();
  if (source === 'ycombinator' || /\bstartup\b|\bseed\b|\byc\b/.test(s)) return 'startup';
  if (/\bconsult|\bit services\b|\boutsource/.test(s)) return 'it_services';
  if (/\bsaas\b|\bsoftware\b|\bfintech\b|\bcloud\b|\bai\b/.test(s)) return 'product';
  return 'enterprise';
};

const discoverFromWikidata = async ({ alphabet = '', country = '', industry = '', limit = 20, offset = 0 }) => {
  const letterFilter = alphabet && /^[A-Z]$/i.test(alphabet)
    ? `FILTER(STRSTARTS(UCASE(?label), "${alphabet.toUpperCase()}"))`
    : '';
  const sparql = `
    SELECT ?item ?label ?website WHERE {
      ?item wdt:P31/wdt:P279* wd:Q4830453 .
      ?item wdt:P856 ?website .
      ?item rdfs:label ?label .
      FILTER(LANG(?label) = "en")
      ${letterFilter}
    } OFFSET ${Math.max(0, Number(offset) || 0)} LIMIT ${Math.min(50, limit)}
  `;
  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
  const data = await fetchJson(url, 15000);
  return (data?.results?.bindings || []).map((r) => ({
    name: r.label?.value || '',
    domain: normalizeDomain(r.website?.value || ''),
    country: country || 'Global',
    industry: industry || 'Enterprise',
    companyType: inferCompanyType(industry, 'wikidata'),
    source: 'wikidata',
  }));
};

const discoverFromGleif = async ({ alphabet = '', limit = 20, offset = 0 }) => {
  const q = alphabet && /^[A-Z]$/i.test(alphabet) ? alphabet : 'Tech';
  const pageNum = Math.floor((Number(offset) || 0) / Math.max(1, limit)) + 1;
  const url = `https://api.gleif.org/api/v1/lei-records?filter[entity.legalName]=${encodeURIComponent(q)}&page[size]=${Math.min(30, limit)}&page[number]=${pageNum}`;
  const data = await fetchJson(url, 12000);
  return (data?.data || []).map((r) => {
    const name = r.attributes?.entity?.legalName?.name || '';
    const country = r.attributes?.entity?.legalAddress?.country || 'Global';
    return {
      name,
      domain: normalizeDomain(r.attributes?.entity?.website || ''),
      country,
      industry: 'Registered Entity',
      companyType: 'enterprise',
      source: 'gleif',
    };
  });
};

const discoverFromYCombinator = async ({ alphabet = '', country = '', industry = '', limit = 20, offset = 0 }) => {
  const list = await fetchJson('https://yc-oss.github.io/api/companies/hiring.json', 12000);
  const arr = Array.isArray(list) ? list : [];
  return arr
    .filter((c) => {
      if (!c.name || !c.website) return false;
      if (alphabet && /^[A-Z#]$/.test(alphabet) && computeAlphabet(c.name) !== alphabet) return false;
      if (country && !String(c.all_locations || '').toLowerCase().includes(country.toLowerCase())) return false;
      if (industry && !String(c.industry || '').toLowerCase().includes(industry.toLowerCase())) return false;
      return true;
    })
    .slice(offset, offset + limit)
    .map((c) => ({
      name: c.name,
      domain: normalizeDomain(c.website),
      country: c.all_locations || 'Global',
      industry: c.industry || 'Technology',
      companyType: 'startup',
      careerUrl: c.website,
      source: 'ycombinator',
    }));
};

export const runCompanyDiscovery = async ({
  source = 'wikidata',
  alphabet = '',
  country = '',
  industry = '',
  limit = 20,
  probeAts = true,
  resumeFromCheckpoint = true,
} = {}) => {
  const checkpointKey = `${source}_${alphabet || 'ALL'}_${country || 'ALL'}`;
  const prevCheckpoint = resumeFromCheckpoint ? await getDiscoveryCheckpoint(checkpointKey) : null;
  const offset = Number(prevCheckpoint?.nextOffset || 0);

  const existing = await listAllCompaniesRaw();
  const existingDomains = new Set(existing.map((c) => normalizeDomain(c.domain || c.name)).filter(Boolean));

  let candidates = [];
  if (source === 'wikidata') candidates = await discoverFromWikidata({ alphabet, country, industry, limit, offset });
  else if (source === 'gleif') candidates = await discoverFromGleif({ alphabet, limit, offset });
  else if (source === 'ycombinator') candidates = await discoverFromYCombinator({ alphabet, country, industry, limit, offset });
  else if (source === 'companies_house') {
    if (!process.env.COMPANIES_HOUSE_API_KEY) throw new Error('COMPANIES_HOUSE_API_KEY not configured');
    const q = alphabet || 'Technology';
    const res = await fetch(
      `https://api.company-information.service.gov.uk/search/companies?q=${encodeURIComponent(q)}&items_per_page=${Math.min(30, limit)}&start_index=${offset}`,
      { headers: { Authorization: `Basic ${Buffer.from(`${process.env.COMPANIES_HOUSE_API_KEY}:`).toString('base64')}` } }
    );
    if (!res.ok) throw new Error(`Companies House HTTP ${res.status}`);
    const data = await res.json();
    candidates = (data.items || []).map((it) => ({
      name: it.title,
      domain: normalizeDomain(it.website || ''),
      country: 'UK',
      industry: industry || 'Registered UK Company',
      companyType: 'enterprise',
      source: 'companies_house',
    }));
  } else if (source === 'opencorporates') {
    if (!process.env.OPENCORPORATES_API_KEY) throw new Error('OPENCORPORATES_API_KEY not configured');
    const q = alphabet || 'Tech';
    const pageNum = Math.floor(offset / Math.max(1, limit)) + 1;
    const data = await fetchJson(
      `https://api.opencorporates.com/v0.4/companies/search?q=${encodeURIComponent(q)}&page=${pageNum}&api_token=${encodeURIComponent(process.env.OPENCORPORATES_API_KEY)}`
    );
    candidates = (data?.results?.companies || []).slice(0, limit).map(({ company }) => ({
      name: company.name,
      domain: normalizeDomain(company.website || ''),
      country: company.jurisdiction_code || 'Global',
      industry: industry || 'Corporate',
      companyType: 'enterprise',
      source: 'opencorporates',
    }));
  }

  const discovered = [];
  for (const cand of candidates) {
    if (!validEmployer(cand.name) || !cand.domain?.includes('.') || /hiredoor/i.test(cand.domain)) continue;
    if (existingDomains.has(cand.domain)) continue;
    existingDomains.add(cand.domain);

    const detected = cand.careerUrl ? detectAtsFromUrl(cand.careerUrl) : null;
    const boards = detected
      ? [{ ...detected, careerUrl: cand.careerUrl, verified: true }]
      : probeAts
        ? await probeAllAtsBoardsForCompany(cand.domain)
        : [];
    const primaryBoard = boards[0] || null;

    const branding = await resolveCompanyBranding({ name: cand.name, domain: cand.domain });
    const companyDoc = await upsertCompany({
      name: cand.name,
      domain: cand.domain,
      country: cand.country,
      industry: cand.industry,
      companyType: cand.companyType || inferCompanyType(cand.industry, source),
      officialWebsite: `https://${cand.domain}`,
      careerUrl: primaryBoard?.careerUrl || cand.careerUrl || '',
      atsProvider: primaryBoard?.atsProvider || 'custom',
      atsIdentifier: primaryBoard?.atsIdentifier || makeCompanyId(cand.domain),
      careerBoards: boards,
      logoUrl: branding.logoUrl,
      primaryColor: branding.primaryColor,
      secondaryColor: branding.secondaryColor,
      brandingSource: branding.brandingSource,
      verified: Boolean(primaryBoard),
      verificationStatus: primaryBoard ? 'verified' : 'pending',
      status: 'active',
    });

    await chunkedBatchWrite([
      {
        collection: COLLECTIONS.companySources,
        id: `${companyDoc.companyId}_${source}`,
        data: { companyId: companyDoc.companyId, source, discoveredAt: new Date().toISOString() },
      },
    ]);
    discovered.push(companyDoc);
  }

  const checkpoint = await saveDiscoveryCheckpoint(checkpointKey, {
    source,
    alphabet: alphabet || 'ALL',
    country: country || 'ALL',
    nextOffset: candidates.length >= limit ? offset + limit : 0,
    lastDiscoveredCount: discovered.length,
  });

  return {
    source,
    alphabet: alphabet || 'ALL',
    discoveredCount: discovered.length,
    companies: discovered,
    checkpoint,
  };
};
