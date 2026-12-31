import dns from 'dns/promises';
import net from 'net';
import crypto from 'crypto';
import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

// ─── CONSTANTS & BUDGETS ──────────────────────────────────────────────────────
const SEARCH_CACHE_TTL_MS = 30 * 60 * 1000;
const EXTRACT_CACHE_TTL_MS = 60 * 60 * 1000;
const DEFAULT_TIMEOUT_MS = 9000;
const COOLDOWN_MS = 5 * 60 * 1000;

export const RESEARCH_MODE_BUDGETS = {
  quick: {
    maxIterations: 1,
    maxQueries: 3,
    maxSourcesPerProvider: 5,
    maxTotalSources: 12,
    maxExtracts: 4,
    maxTokens: 2200,
    dailyRuns: env.RESEARCH_DAILY_BUDGET_QUICK || 40,
  },
  deep: {
    maxIterations: 2,
    maxQueries: 5,
    maxSourcesPerProvider: 6,
    maxTotalSources: 24,
    maxExtracts: 10,
    maxTokens: 5500,
    dailyRuns: env.RESEARCH_DAILY_BUDGET_DEEP || 15,
  },
  academic: {
    maxIterations: 2,
    maxQueries: 5,
    maxSourcesPerProvider: 6,
    maxTotalSources: 28,
    maxExtracts: 10,
    maxTokens: 6000,
    dailyRuns: env.RESEARCH_DAILY_BUDGET_ACADEMIC || 15,
  },
};

const searchCache = new Map();
const extractCache = new Map();
const providerStats = new Map(); // id -> { calls, ok, failed, lastError, cooldownUntil, lastChecked }
const dailyUsage = new Map(); // `${day}:${uid}:${mode}` -> count

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function getStat(id) {
  if (!providerStats.has(id)) {
    providerStats.set(id, { calls: 0, ok: 0, failed: 0, lastError: '', cooldownUntil: 0, lastChecked: null });
  }
  return providerStats.get(id);
}

function recordProviderOutcome(id, ok, statusCode = 0, errorMsg = '') {
  const s = getStat(id);
  s.calls += 1;
  s.lastChecked = new Date().toISOString();
  if (ok) {
    s.ok += 1;
    s.lastError = '';
  } else {
    s.failed += 1;
    s.lastError = String(errorMsg || `HTTP ${statusCode}`).slice(0, 180);
    if ([402, 403, 413, 429, 432, 503].includes(Number(statusCode))) {
      s.cooldownUntil = Date.now() + COOLDOWN_MS;
    }
  }
}

export function checkAndConsumeBudget(uid, mode = 'quick') {
  const m = RESEARCH_MODE_BUDGETS[mode] ? mode : 'quick';
  const cfg = RESEARCH_MODE_BUDGETS[m];
  const key = `${getTodayKey()}:${uid}:${m}`;
  const used = dailyUsage.get(key) || 0;
  if (used >= cfg.dailyRuns) {
    return { allowed: false, used, limit: cfg.dailyRuns, mode: m };
  }
  dailyUsage.set(key, used + 1);
  return { allowed: true, used: used + 1, limit: cfg.dailyRuns, mode: m };
}

export function getUserBudgetStatus(uid) {
  const day = getTodayKey();
  const out = {};
  for (const mode of Object.keys(RESEARCH_MODE_BUDGETS)) {
    const used = dailyUsage.get(`${day}:${uid}:${mode}`) || 0;
    const limit = RESEARCH_MODE_BUDGETS[mode].dailyRuns;
    out[mode] = { used, limit, remaining: Math.max(0, limit - used) };
  }
  return out;
}

// ─── SSRF PROTECTION ──────────────────────────────────────────────────────────
const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\./,
  /^0\./,
  /\.local$/i,
  /\.internal$/i,
  /^metadata\.google\.internal$/i,
];

function isPrivateIp(ip = '') {
  if (!ip) return true;
  if (ip === '::1' || ip === '::') return true;
  if (/^f[cd][0-9a-f]{2}:/i.test(ip) || /^fe80:/i.test(ip)) return true;
  const v4 = ip.startsWith('::ffff:') ? ip.slice(7) : ip;
  if (net.isIPv4(v4)) {
    return PRIVATE_HOST_PATTERNS.some((re) => re.test(v4));
  }
  return false;
}

export async function assertSafePublicUrl(rawUrl, { skipDns = false } = {}) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    throw Object.assign(new Error('Invalid URL format'), { statusCode: 400 });
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw Object.assign(new Error('Only HTTP and HTTPS URLs are allowed'), { statusCode: 400 });
  }
  if (parsed.username || parsed.password) {
    throw Object.assign(new Error('URLs with embedded credentials are not allowed'), { statusCode: 400 });
  }
  const host = parsed.hostname.toLowerCase();
  if (PRIVATE_HOST_PATTERNS.some((re) => re.test(host)) || isPrivateIp(host) === true && net.isIP(host)) {
    throw Object.assign(new Error('Private or internal network URLs are blocked'), { statusCode: 400 });
  }
  if (!skipDns && !net.isIP(host)) {
    try {
      const addrs = await dns.lookup(host, { all: true });
      if (addrs.some((a) => isPrivateIp(a.address))) {
        throw Object.assign(new Error('URL resolves to a private network address'), { statusCode: 400 });
      }
    } catch (err) {
      if (err.statusCode === 400) throw err;
      // Allow DNS failures to surface as fetch errors instead of mislabeling SSRF
    }
  }
  return parsed.toString();
}

export function sanitizeText(raw = '', maxLen = 8000) {
  return String(raw || '')
    .replace(/<(script|style|noscript|svg|nav|footer|form)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/(skip to (main )?content|accept (all )?cookies|enable javascript|javascript is required|sign in to continue|log in to continue|create an account to continue)/gi, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

// ─── SAFE HTTP WITH BOUNDED RETRY & BACKOFF ───────────────────────────────────
async function fetchWithRetry(url, options = {}, { retries = 1, timeoutMs = DEFAULT_TIMEOUT_MS, signal } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    if (signal?.aborted) throw Object.assign(new Error('Research cancelled'), { name: 'AbortError' });
    const timeoutSig = AbortSignal.timeout(timeoutMs);
    const combinedSig = signal ? AbortSignal.any([signal, timeoutSig]) : timeoutSig;
    try {
      const res = await fetch(url, {
        ...options,
        signal: combinedSig,
        headers: {
          'User-Agent': 'SkillVerseAI-DeepResearch/2.0 (Educational Research Assistant)',
          ...options.headers,
        },
      });
      if ([429, 503].includes(res.status) && attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (err?.name === 'AbortError' && signal?.aborted) throw err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
      }
    }
  }
  throw lastErr || new Error('Network request failed');
}

function getCache(map, key, ttlMs) {
  const entry = map.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > ttlMs) {
    map.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(map, key, data, maxEntries = 200) {
  if (map.size >= maxEntries) {
    const firstKey = map.keys().next().value;
    if (firstKey) map.delete(firstKey);
  }
  map.set(key, { ts: Date.now(), data });
}

function decodeOpenAlexAbstract(invertedIndex) {
  if (!invertedIndex || typeof invertedIndex !== 'object') return '';
  const words = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) words[pos] = word;
  }
  return words.filter(Boolean).join(' ').slice(0, 1400);
}

// ─── PROVIDER ADAPTERS (NORMALIZED SOURCE FORMAT) ─────────────────────────────
function makeSource({
  title,
  url,
  snippet = '',
  content = '',
  provider,
  sourceType = 'web',
  authors = [],
  year = '',
  publishedAt = '',
  doi = '',
  citationCount = null,
}) {
  const cleanUrl = String(url || '').trim();
  const cleanTitle = sanitizeText(title || 'Untitled Source', 260);
  if (!cleanTitle || !/^https?:\/\//i.test(cleanUrl)) return null;
  return {
    title: cleanTitle,
    url: cleanUrl,
    snippet: sanitizeText(snippet || content, 900),
    content: sanitizeText(content || snippet, 6000),
    provider,
    sourceType,
    authors: Array.isArray(authors) ? authors.filter(Boolean).slice(0, 6) : [],
    year: year ? String(year).slice(0, 4) : '',
    publishedAt: publishedAt ? String(publishedAt).slice(0, 20) : '',
    doi: doi ? String(doi).replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').trim() : '',
    citationCount: typeof citationCount === 'number' ? citationCount : null,
  };
}

async function searchExa(query, limit, signal) {
  if (!env.EXA_API_KEY) return [];
  const res = await fetchWithRetry(
    'https://api.exa.ai/search',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': env.EXA_API_KEY,
      },
      body: JSON.stringify({
        query,
        numResults: limit,
        contents: { text: { maxCharacters: 1200 }, highlights: { numSentences: 3 } },
      }),
    },
    { signal }
  );
  if (!res.ok) {
    recordProviderOutcome('exa', false, res.status);
    return [];
  }
  const data = await res.json();
  recordProviderOutcome('exa', true);
  return (data.results || [])
    .map((r) =>
      makeSource({
        title: r.title,
        url: r.url,
        snippet: (r.highlights || []).join(' ') || r.text || '',
        content: r.text || '',
        provider: 'Exa',
        sourceType: /arxiv|doi|scholar|pubmed|ieee|acm|nature|science/i.test(r.url || '') ? 'academic' : 'web',
        authors: r.author ? [r.author] : [],
        publishedAt: r.publishedDate || '',
        year: r.publishedDate ? String(r.publishedDate).slice(0, 4) : '',
      })
    )
    .filter(Boolean);
}

async function searchTavily(query, limit, signal) {
  if (!env.TAVILY_API_KEY) return [];
  const res = await fetchWithRetry(
    'https://api.tavily.com/search',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: env.TAVILY_API_KEY,
        query,
        max_results: limit,
        search_depth: 'basic',
        include_raw_content: false,
      }),
    },
    { signal }
  );
  if (!res.ok) {
    recordProviderOutcome('tavily', false, res.status);
    return [];
  }
  const data = await res.json();
  recordProviderOutcome('tavily', true);
  return (data.results || [])
    .map((r) =>
      makeSource({
        title: r.title,
        url: r.url,
        snippet: r.content || '',
        content: r.content || '',
        provider: 'Tavily',
        sourceType: 'web',
        publishedAt: r.published_date || '',
        year: r.published_date ? String(r.published_date).slice(0, 4) : '',
      })
    )
    .filter(Boolean);
}

async function searchGeminiGrounding(query, limit, signal) {
  if (!env.GEMINI_API_KEY) return [];
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
  const res = await fetchWithRetry(
    endpoint,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `Search for authoritative, factual web sources about: ${query}. Provide a concise summary grounded in real sources.` }],
          },
        ],
        tools: [{ google_search: {} }],
        generationConfig: { maxOutputTokens: 700, temperature: 0.2 },
      }),
    },
    { signal, timeoutMs: 14000, retries: 0 }
  );
  if (!res.ok) {
    recordProviderOutcome('gemini_grounding', false, res.status);
    return [];
  }
  const data = await res.json();
  const candidate = data?.candidates?.[0];
  const grounding = candidate?.groundingMetadata;
  const chunks = Array.isArray(grounding?.groundingChunks) ? grounding.groundingChunks : [];
  const supports = Array.isArray(grounding?.groundingSupports) ? grounding.groundingSupports : [];
  const summaryText = (candidate?.content?.parts || []).map((p) => p.text || '').join(' ').trim();

  const sources = [];
  chunks.slice(0, limit).forEach((ch, idx) => {
    const web = ch?.web;
    if (!web?.uri) return;
    const relatedSnippets = supports
      .filter((sup) => Array.isArray(sup.groundingChunkIndices) && sup.groundingChunkIndices.includes(idx))
      .map((sup) => sup.segment?.text || '')
      .filter(Boolean)
      .join(' ');
    const src = makeSource({
      title: web.title || web.uri,
      url: web.uri,
      snippet: relatedSnippets || summaryText.slice(0, 450),
      content: relatedSnippets || summaryText,
      provider: 'Gemini Grounding',
      sourceType: /\.gov|\.edu|wikipedia|github|arxiv|nature|docs/i.test(web.uri) ? 'official' : 'web',
    });
    if (src) sources.push(src);
  });
  recordProviderOutcome('gemini_grounding', true);
  return sources;
}

async function searchWikipedia(query, limit, signal) {
  const base = env.WIKIPEDIA_API_URL || 'https://en.wikipedia.org/w/api.php';
  const url = `${base}?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&srlimit=${limit}&origin=*`;
  const res = await fetchWithRetry(url, { headers: { Accept: 'application/json' } }, { signal });
  if (!res.ok) {
    recordProviderOutcome('wikipedia', false, res.status);
    return [];
  }
  const data = await res.json();
  recordProviderOutcome('wikipedia', true);
  const hits = data?.query?.search || [];
  return hits
    .map((h) =>
      makeSource({
        title: h.title,
        url: `https://en.wikipedia.org/wiki/${encodeURIComponent(String(h.title || '').replace(/\s+/g, '_'))}`,
        snippet: sanitizeText(h.snippet || '', 700),
        content: sanitizeText(h.snippet || '', 1200),
        provider: 'Wikipedia',
        sourceType: 'encyclopedia',
        publishedAt: h.timestamp ? String(h.timestamp).slice(0, 10) : '',
        year: h.timestamp ? String(h.timestamp).slice(0, 4) : '',
      })
    )
    .filter(Boolean);
}

async function searchOpenAlex(query, limit, signal) {
  const params = new URLSearchParams({
    search: query,
    'per-page': String(limit),
    select: 'id,title,doi,publication_year,authorships,cited_by_count,abstract_inverted_index,primary_location',
  });
  if (env.OPENALEX_API_KEY) params.set('api_key', env.OPENALEX_API_KEY);
  const res = await fetchWithRetry(`https://api.openalex.org/works?${params.toString()}`, { headers: { Accept: 'application/json' } }, { signal });
  if (!res.ok) {
    recordProviderOutcome('openalex', false, res.status);
    return [];
  }
  const data = await res.json();
  recordProviderOutcome('openalex', true);
  return (data.results || [])
    .map((w) =>
      makeSource({
        title: w.title,
        url: w.doi || w.primary_location?.landing_page_url || w.id || '',
        snippet: decodeOpenAlexAbstract(w.abstract_inverted_index),
        content: decodeOpenAlexAbstract(w.abstract_inverted_index),
        provider: 'OpenAlex',
        sourceType: 'academic',
        authors: (w.authorships || []).map((a) => a.author?.display_name).filter(Boolean),
        year: w.publication_year || '',
        doi: w.doi || '',
        citationCount: typeof w.cited_by_count === 'number' ? w.cited_by_count : null,
      })
    )
    .filter(Boolean);
}

async function searchArxiv(query, limit, signal) {
  const base = env.ARXIV_API_URL || 'https://export.arxiv.org/api/query';
  const url = `${base}?search_query=all:${encodeURIComponent(query)}&start=0&max_results=${limit}&sortBy=relevance`;
  const res = await fetchWithRetry(url, {}, { signal });
  if (!res.ok) {
    recordProviderOutcome('arxiv', false, res.status);
    return [];
  }
  const xml = await res.text();
  recordProviderOutcome('arxiv', true);
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)];
  return entries
    .map((m) => {
      const block = m[1];
      const title = (block.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '').replace(/\s+/g, ' ').trim();
      const id = (block.match(/<id>([\s\S]*?)<\/id>/)?.[1] || '').trim();
      const summary = (block.match(/<summary>([\s\S]*?)<\/summary>/)?.[1] || '').replace(/\s+/g, ' ').trim();
      const published = (block.match(/<published>([\s\S]*?)<\/published>/)?.[1] || '').slice(0, 10);
      const authors = [...block.matchAll(/<author>\s*<name>([\s\S]*?)<\/name>/g)].map((a) => a[1].trim());
      const doi = (block.match(/<arxiv:doi[^>]*>([\s\S]*?)<\/arxiv:doi>/)?.[1] || '').trim();
      return makeSource({
        title,
        url: id,
        snippet: summary.slice(0, 800),
        content: summary,
        provider: 'arXiv',
        sourceType: 'academic',
        authors,
        publishedAt: published,
        year: published.slice(0, 4),
        doi,
      });
    })
    .filter(Boolean);
}

async function searchCrossref(query, limit, signal) {
  const base = env.CROSSREF_API_URL || 'https://api.crossref.org/works';
  const url = `${base}?query=${encodeURIComponent(query)}&rows=${limit}&select=DOI,title,author,published,URL,abstract,is-referenced-by-count`;
  const res = await fetchWithRetry(url, { headers: { Accept: 'application/json' } }, { signal });
  if (!res.ok) {
    recordProviderOutcome('crossref', false, res.status);
    return [];
  }
  const data = await res.json();
  recordProviderOutcome('crossref', true);
  return (data?.message?.items || [])
    .map((item) => {
      const year = item?.published?.['date-parts']?.[0]?.[0] || '';
      const authors = (item.author || []).map((a) => `${a.given || ''} ${a.family || ''}`.trim()).filter(Boolean);
      const doi = item.DOI || '';
      return makeSource({
        title: Array.isArray(item.title) ? item.title[0] : item.title,
        url: item.URL || (doi ? `https://doi.org/${doi}` : ''),
        snippet: sanitizeText(item.abstract || `${(item.title || [])[0] || ''} (${year})`, 700),
        content: sanitizeText(item.abstract || '', 1500),
        provider: 'Crossref',
        sourceType: 'academic',
        authors,
        year,
        doi,
        citationCount: typeof item['is-referenced-by-count'] === 'number' ? item['is-referenced-by-count'] : null,
      });
    })
    .filter(Boolean);
}

async function searchEuropePmc(query, limit, signal) {
  const base = env.EUROPE_PMC_API_URL || 'https://www.ebi.ac.uk/europepmc/webservices/rest/search';
  const url = `${base}?query=${encodeURIComponent(query)}&format=json&pageSize=${limit}`;
  const res = await fetchWithRetry(url, { headers: { Accept: 'application/json' } }, { signal });
  if (!res.ok) {
    recordProviderOutcome('europe_pmc', false, res.status);
    return [];
  }
  const data = await res.json();
  recordProviderOutcome('europe_pmc', true);
  return (data?.resultList?.result || [])
    .map((r) =>
      makeSource({
        title: r.title,
        url: r.doi ? `https://doi.org/${r.doi}` : `https://europepmc.org/article/${r.source || 'MED'}/${r.id}`,
        snippet: r.abstractText || '',
        content: r.abstractText || '',
        provider: 'Europe PMC',
        sourceType: 'academic',
        authors: r.authorString ? r.authorString.split(',').map((s) => s.trim()) : [],
        year: r.pubYear || '',
        doi: r.doi || '',
        citationCount: typeof r.citedByCount === 'number' ? r.citedByCount : null,
      })
    )
    .filter(Boolean);
}

async function searchPubMed(query, limit, signal) {
  const base = env.PUBMED_API_URL || 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/';
  const searchRes = await fetchWithRetry(`${base}esearch.fcgi?db=pubmed&term=${encodeURIComponent(query)}&retmode=json&retmax=${limit}`, {}, { signal });
  if (!searchRes.ok) {
    recordProviderOutcome('pubmed', false, searchRes.status);
    return [];
  }
  const searchJson = await searchRes.json();
  const ids = searchJson?.esearchresult?.idlist || [];
  if (!ids.length) {
    recordProviderOutcome('pubmed', true);
    return [];
  }
  const sumRes = await fetchWithRetry(`${base}esummary.fcgi?db=pubmed&id=${ids.join(',')}&retmode=json`, {}, { signal });
  if (!sumRes.ok) {
    recordProviderOutcome('pubmed', false, sumRes.status);
    return [];
  }
  const sumJson = await sumRes.json();
  recordProviderOutcome('pubmed', true);
  return ids
    .map((id) => {
      const r = sumJson?.result?.[id];
      if (!r) return null;
      return makeSource({
        title: r.title,
        url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`,
        snippet: `${r.fulljournalname || r.source || 'PubMed'} (${r.pubdate || ''})`,
        provider: 'PubMed',
        sourceType: 'academic',
        authors: (r.authors || []).map((a) => a.name).filter(Boolean),
        year: String(r.pubdate || '').slice(0, 4),
      });
    })
    .filter(Boolean);
}

async function searchDblp(query, limit, signal) {
  const base = env.DBLP_API_URL || 'https://dblp.org/search/publ/api';
  const url = `${base}?q=${encodeURIComponent(query)}&format=json&h=${limit}`;
  const res = await fetchWithRetry(url, { headers: { Accept: 'application/json' } }, { signal });
  if (!res.ok) {
    recordProviderOutcome('dblp', false, res.status);
    return [];
  }
  const data = await res.json();
  recordProviderOutcome('dblp', true);
  const hits = data?.result?.hits?.hit || [];
  return hits
    .map((h) => {
      const info = h.info || {};
      const authorsRaw = info.authors?.author;
      const authors = Array.isArray(authorsRaw)
        ? authorsRaw.map((a) => a.text || a)
        : authorsRaw
          ? [authorsRaw.text || authorsRaw]
          : [];
      return makeSource({
        title: info.title,
        url: info.ee || info.url || '',
        snippet: `${info.venue || 'DBLP Publication'} (${info.year || ''})`,
        provider: 'DBLP',
        sourceType: 'academic',
        authors,
        year: info.year || '',
        doi: info.doi || '',
      });
    })
    .filter(Boolean);
}

async function searchDataCite(query, limit, signal) {
  const base = env.DATACITE_API_URL || 'https://api.datacite.org/dois';
  const url = `${base}?query=${encodeURIComponent(query)}&page[size]=${limit}`;
  const res = await fetchWithRetry(url, { headers: { Accept: 'application/json' } }, { signal });
  if (!res.ok) {
    recordProviderOutcome('datacite', false, res.status);
    return [];
  }
  const data = await res.json();
  recordProviderOutcome('datacite', true);
  return (data?.data || [])
    .map((item) => {
      const attrs = item.attributes || {};
      const desc = (attrs.descriptions || [])[0]?.description || '';
      return makeSource({
        title: (attrs.titles || [])[0]?.title || attrs.doi,
        url: attrs.url || (attrs.doi ? `https://doi.org/${attrs.doi}` : ''),
        snippet: desc.slice(0, 700),
        content: desc,
        provider: 'DataCite',
        sourceType: 'academic',
        authors: (attrs.creators || []).map((c) => c.name).filter(Boolean),
        year: attrs.publicationYear || '',
        doi: attrs.doi || '',
      });
    })
    .filter(Boolean);
}

async function searchZenodo(query, limit, signal) {
  const base = env.ZENODO_API_URL || 'https://zenodo.org/api/records';
  const url = `${base}?q=${encodeURIComponent(query)}&size=${limit}`;
  const res = await fetchWithRetry(url, { headers: { Accept: 'application/json' } }, { signal });
  if (!res.ok) {
    recordProviderOutcome('zenodo', false, res.status);
    return [];
  }
  const data = await res.json();
  recordProviderOutcome('zenodo', true);
  return (data?.hits?.hits || [])
    .map((hit) => {
      const meta = hit.metadata || {};
      return makeSource({
        title: meta.title,
        url: hit.links?.html || (meta.doi ? `https://doi.org/${meta.doi}` : ''),
        snippet: sanitizeText(meta.description || '', 700),
        content: sanitizeText(meta.description || '', 1200),
        provider: 'Zenodo',
        sourceType: 'academic',
        authors: (meta.creators || []).map((c) => c.name).filter(Boolean),
        publishedAt: meta.publication_date || '',
        year: String(meta.publication_date || '').slice(0, 4),
        doi: meta.doi || '',
      });
    })
    .filter(Boolean);
}

async function searchOpenLibrary(query, limit, signal) {
  const base = env.OPEN_LIBRARY_API_URL || 'https://openlibrary.org/search.json';
  const url = `${base}?q=${encodeURIComponent(query)}&limit=${limit}`;
  const res = await fetchWithRetry(url, { headers: { Accept: 'application/json' } }, { signal });
  if (!res.ok) {
    recordProviderOutcome('open_library', false, res.status);
    return [];
  }
  const data = await res.json();
  recordProviderOutcome('open_library', true);
  return (data?.docs || [])
    .map((d) =>
      makeSource({
        title: d.title,
        url: d.key ? `https://openlibrary.org${d.key}` : '',
        snippet: `Book by ${(d.author_name || []).slice(0, 3).join(', ') || 'Unknown'} (${d.first_publish_year || 'N/A'})`,
        provider: 'Open Library',
        sourceType: 'book',
        authors: d.author_name || [],
        year: d.first_publish_year || '',
      })
    )
    .filter(Boolean);
}

async function searchSemanticScholar(query, limit, signal) {
  if (!env.SEMANTIC_SCHOLAR_API_KEY) return [];
  const url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(query)}&limit=${limit}&fields=title,abstract,url,year,authors,externalIds,citationCount`;
  const res = await fetchWithRetry(url, { headers: { 'x-api-key': env.SEMANTIC_SCHOLAR_API_KEY } }, { signal });
  if (!res.ok) {
    recordProviderOutcome('semantic_scholar', false, res.status);
    return [];
  }
  const data = await res.json();
  recordProviderOutcome('semantic_scholar', true);
  return (data.data || [])
    .map((p) =>
      makeSource({
        title: p.title,
        url: p.url || (p.externalIds?.DOI ? `https://doi.org/${p.externalIds.DOI}` : ''),
        snippet: p.abstract || '',
        content: p.abstract || '',
        provider: 'Semantic Scholar',
        sourceType: 'academic',
        authors: (p.authors || []).map((a) => a.name).filter(Boolean),
        year: p.year || '',
        doi: p.externalIds?.DOI || '',
        citationCount: typeof p.citationCount === 'number' ? p.citationCount : null,
      })
    )
    .filter(Boolean);
}

async function searchCore(query, limit, signal) {
  if (!env.CORE_API_KEY) return [];
  const url = `https://api.core.ac.uk/v3/search/works/?q=${encodeURIComponent(query)}&limit=${limit}`;
  const res = await fetchWithRetry(url, { headers: { Authorization: `Bearer ${env.CORE_API_KEY}` } }, { signal });
  if (!res.ok) {
    recordProviderOutcome('core', false, res.status);
    return [];
  }
  const data = await res.json();
  recordProviderOutcome('core', true);
  return (data.results || [])
    .map((r) =>
      makeSource({
        title: r.title,
        url: r.downloadUrl || (r.doi ? `https://doi.org/${r.doi}` : ''),
        snippet: r.abstract || '',
        content: r.abstract || '',
        provider: 'CORE',
        sourceType: 'academic',
        authors: (r.authors || []).map((a) => a.name).filter(Boolean),
        year: r.yearPublished || '',
        doi: r.doi || '',
      })
    )
    .filter(Boolean);
}

// ─── PROVIDER REGISTRY ────────────────────────────────────────────────────────
export const PROVIDER_REGISTRY = [
  { id: 'exa', label: 'Exa Search', kind: 'web', requiresKey: true, isConfigured: () => Boolean(env.EXA_API_KEY), fn: searchExa },
  { id: 'tavily', label: 'Tavily Search', kind: 'web', requiresKey: true, isConfigured: () => Boolean(env.TAVILY_API_KEY), fn: searchTavily },
  { id: 'gemini_grounding', label: 'Gemini Grounding', kind: 'web', requiresKey: true, isConfigured: () => Boolean(env.GEMINI_API_KEY), fn: searchGeminiGrounding },
  { id: 'wikipedia', label: 'Wikipedia', kind: 'reference', requiresKey: false, isConfigured: () => true, fn: searchWikipedia },
  { id: 'openalex', label: 'OpenAlex', kind: 'academic', requiresKey: false, isConfigured: () => true, fn: searchOpenAlex },
  { id: 'arxiv', label: 'arXiv', kind: 'academic', requiresKey: false, isConfigured: () => true, fn: searchArxiv },
  { id: 'crossref', label: 'Crossref', kind: 'academic', requiresKey: false, isConfigured: () => true, fn: searchCrossref },
  { id: 'europe_pmc', label: 'Europe PMC', kind: 'academic', requiresKey: false, isConfigured: () => true, fn: searchEuropePmc },
  { id: 'pubmed', label: 'PubMed', kind: 'academic', requiresKey: false, isConfigured: () => true, fn: searchPubMed },
  { id: 'dblp', label: 'DBLP', kind: 'academic', requiresKey: false, isConfigured: () => true, fn: searchDblp },
  { id: 'datacite', label: 'DataCite', kind: 'academic', requiresKey: false, isConfigured: () => true, fn: searchDataCite },
  { id: 'zenodo', label: 'Zenodo', kind: 'academic', requiresKey: false, isConfigured: () => true, fn: searchZenodo },
  { id: 'open_library', label: 'Open Library', kind: 'book', requiresKey: false, isConfigured: () => true, fn: searchOpenLibrary },
  { id: 'semantic_scholar', label: 'Semantic Scholar', kind: 'academic', requiresKey: true, isConfigured: () => Boolean(env.SEMANTIC_SCHOLAR_API_KEY), fn: searchSemanticScholar },
  { id: 'core', label: 'CORE', kind: 'academic', requiresKey: true, isConfigured: () => Boolean(env.CORE_API_KEY), fn: searchCore },
];

export function selectProvidersForQuery(query = '', mode = 'deep') {
  const q = String(query || '').toLowerCase();
  const isBioMed = /\b(medical|clinical|drug|disease|cancer|biology|gene|protein|health|vaccine|patient|pubmed|therapy|neuro|bio)\b/i.test(q);
  const isCS = /\b(algorithm|tree|graph|neural|transformer|llm|ai|ml|database|sql|distributed|compiler|os|cpu|kernel|tcp|http|react|python|rust|javascript|software|github|api|cloud|docker|kubernetes)\b/i.test(q);

  let candidates;
  if (mode === 'quick') {
    candidates = ['exa', 'tavily', 'gemini_grounding', 'wikipedia', 'openalex'];
  } else if (mode === 'academic') {
    candidates = ['openalex', 'arxiv', 'crossref', 'semantic_scholar', 'core', 'datacite', 'zenodo'];
    if (isBioMed) candidates.push('europe_pmc', 'pubmed');
    if (isCS) candidates.push('dblp');
    candidates.push('open_library', 'gemini_grounding');
  } else {
    // deep
    candidates = ['exa', 'tavily', 'gemini_grounding', 'wikipedia', 'openalex', 'arxiv', 'crossref'];
    if (isBioMed) candidates.push('europe_pmc', 'pubmed');
    if (isCS) candidates.push('dblp');
  }

  return PROVIDER_REGISTRY.filter((p) => {
    if (!candidates.includes(p.id)) return false;
    if (!p.isConfigured()) return false;
    const s = getStat(p.id);
    return Date.now() >= s.cooldownUntil;
  });
}

export function getProviderHealthReport(uid = '') {
  const providers = PROVIDER_REGISTRY.map((p) => {
    const s = getStat(p.id);
    const configured = p.isConfigured();
    const coolingDown = Date.now() < s.cooldownUntil;
    return {
      id: p.id,
      label: p.label,
      kind: p.kind,
      optional: p.requiresKey,
      configured,
      available: configured && !coolingDown,
      status: !configured ? 'unconfigured' : coolingDown ? 'cooldown' : 'ready',
      calls: s.calls,
      ok: s.ok,
      failed: s.failed,
      lastError: s.lastError || null,
    };
  });

  const extractors = [
    { id: 'firecrawl', label: 'Firecrawl', configured: Boolean(env.FIRECRAWL_API_KEY) },
    { id: 'jina', label: 'Jina Reader', configured: Boolean(env.JINA_API_KEY), note: env.JINA_API_KEY ? 'API key active' : 'Public tier available' },
    { id: 'gemini_url_context', label: 'Gemini URL Context', configured: Boolean(env.GEMINI_API_KEY) },
    { id: 'direct_html', label: 'Safe Direct HTTP', configured: true },
    { id: 'pdf_parse', label: 'PDF Extractor', configured: true },
  ];

  const models = [
    { id: 'gemini', label: 'Gemini 3.5 Flash', configured: Boolean(env.GEMINI_API_KEY), role: 'Grounding & Synthesis' },
    { id: 'groq', label: 'Groq GPT-OSS / Qwen', configured: Boolean(env.GROQ_API_KEY), role: 'Fast Planning & Fallback' },
  ];

  return {
    providers,
    extractors,
    models,
    budgets: uid ? getUserBudgetStatus(uid) : null,
  };
}

export async function runSearchProviders(query, { mode = 'deep', limit = 4, maxProviders = 4, signal, onProviderDone } = {}) {
  const cacheKey = `${mode}:${limit}:${crypto.createHash('sha1').update(String(query).toLowerCase()).digest('hex')}`;
  const cached = getCache(searchCache, cacheKey, SEARCH_CACHE_TTL_MS);
  if (cached) return cached;

  const selected = selectProvidersForQuery(query, mode);
  if (!selected.length) return [];

  const results = [];
  for (let i = 0; i < selected.length && !results.length; i += Math.max(1, maxProviders)) {
    if (signal?.aborted) break;
    const batch = selected.slice(i, i + Math.max(1, maxProviders));
    await Promise.allSettled(
      batch.map(async (provider) => {
        if (signal?.aborted) return;
        try {
          const items = await provider.fn(query, limit, signal);
          if (Array.isArray(items) && items.length) results.push(...items);
          onProviderDone?.({ provider: provider.label, count: items.length, status: 'ok' });
        } catch (err) {
          if (err?.name !== 'AbortError') {
            recordProviderOutcome(provider.id, false, 0, err.message);
            onProviderDone?.({ provider: provider.label, count: 0, status: 'error', error: err.message });
          }
        }
      })
    );
  }

  if (results.length > 0) setCache(searchCache, cacheKey, results);
  return results;
}

// ─── CONTENT EXTRACTION (SSRF-SAFE) ───────────────────────────────────────────
export async function extractUrlContent(rawUrl, { signal, maxChars = 6000 } = {}) {
  const safeUrl = await assertSafePublicUrl(rawUrl);
  const cached = getCache(extractCache, safeUrl, EXTRACT_CACHE_TTL_MS);
  if (cached) return cached;

  let extracted = null;

  // 1. Firecrawl (if configured)
  if (!extracted && env.FIRECRAWL_API_KEY && Date.now() >= getStat('firecrawl').cooldownUntil) {
    try {
      const res = await fetchWithRetry(
        'https://api.firecrawl.dev/v2/scrape',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${env.FIRECRAWL_API_KEY}`,
          },
          body: JSON.stringify({ url: safeUrl, formats: ['markdown'] }),
        },
        { signal, retries: 0, timeoutMs: 10000 }
      );
      if (res.ok) {
        const data = await res.json();
        const md = data?.data?.markdown || '';
        if (md.length > 100) {
          extracted = { url: safeUrl, title: data?.data?.metadata?.title || '', text: sanitizeText(md, maxChars), extractor: 'Firecrawl' };
          recordProviderOutcome('firecrawl', true);
        }
      } else {
        recordProviderOutcome('firecrawl', false, res.status);
      }
    } catch (err) {
      recordProviderOutcome('firecrawl', false, 0, err.message);
    }
  }

  // 2. Jina Reader (API key or public free tier)
  if (!extracted && Date.now() >= getStat('jina').cooldownUntil) {
    try {
      const headers = { Accept: 'text/plain' };
      if (env.JINA_API_KEY) headers.Authorization = `Bearer ${env.JINA_API_KEY}`;
      const res = await fetchWithRetry(`https://r.jina.ai/${safeUrl}`, { headers }, { signal, retries: 0, timeoutMs: 9000 });
      if (res.ok) {
        const text = await res.text();
        if (text && text.length > 120) {
          extracted = { url: safeUrl, title: '', text: sanitizeText(text, maxChars), extractor: 'Jina Reader' };
          recordProviderOutcome('jina', true);
        }
      } else {
        recordProviderOutcome('jina', false, res.status);
      }
    } catch (err) {
      recordProviderOutcome('jina', false, 0, err.message);
    }
  }

  // 3. Direct safe HTTP fallback (supports HTML & PDF)
  if (!extracted) {
    try {
      const res = await fetchWithRetry(safeUrl, { redirect: 'follow' }, { signal, retries: 0, timeoutMs: 8000 });
      if (res.ok) {
        const contentType = String(res.headers.get('content-type') || '').toLowerCase();
        if (contentType.includes('application/pdf') || safeUrl.toLowerCase().endsWith('.pdf')) {
          const buf = Buffer.from(await res.arrayBuffer());
          const parser = new PDFParse({ data: buf });
          const parsed = await parser.getText();
          const text = sanitizeText(parsed?.text || '', maxChars);
          if (text.length > 60) {
            extracted = { url: safeUrl, title: '', text, extractor: 'PDF Extractor' };
          }
        } else if (contentType.includes('text/') || contentType.includes('html') || contentType.includes('json')) {
          const html = await res.text();
          const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
          const text = sanitizeText(html, maxChars);
          if (text.length > 80) {
            extracted = { url: safeUrl, title: sanitizeText(titleMatch?.[1] || '', 180), text, extractor: 'Direct HTTP' };
          }
        }
      }
    } catch (err) {
      logger.warn({ url: safeUrl, err: err.message }, 'Direct extraction failed');
    }
  }

  // 4. Gemini URL Context fallback (model-independent webpage reading via Gemini tools)
  if (!extracted && env.GEMINI_API_KEY && Date.now() >= getStat('gemini_url_context').cooldownUntil) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
      const res = await fetchWithRetry(
        endpoint,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: `Read and extract the key factual content, main points, dates, and specifications from this public URL without inventing anything: ${safeUrl}` }],
              },
            ],
            tools: [{ url_context: {} }],
            generationConfig: { maxOutputTokens: 1200, temperature: 0.1 },
          }),
        },
        { signal, retries: 0, timeoutMs: 14000 }
      );
      if (res.ok) {
        const data = await res.json();
        const text = (data?.candidates?.[0]?.content?.parts || [])
          .filter((p) => !p.thought)
          .map((p) => p.text || '')
          .join(' ')
          .trim();
        if (text.length > 100) {
          extracted = { url: safeUrl, title: '', text: sanitizeText(text, maxChars), extractor: 'Gemini URL Context' };
          recordProviderOutcome('gemini_url_context', true);
        }
      } else {
        recordProviderOutcome('gemini_url_context', false, res.status);
      }
    } catch (err) {
      recordProviderOutcome('gemini_url_context', false, 0, err.message);
    }
  }

  if (extracted) setCache(extractCache, safeUrl, extracted);
  return extracted;
}

export async function parseUploadedAttachment(file) {
  if (!file || !file.buffer) {
    throw Object.assign(new Error('No file uploaded'), { statusCode: 400 });
  }
  const originalName = String(file.originalname || 'attachment').slice(0, 140);
  const ext = originalName.toLowerCase().slice(originalName.lastIndexOf('.'));
  let text = '';

  if (ext === '.pdf' || file.mimetype === 'application/pdf') {
    const parser = new PDFParse({ data: file.buffer });
    const parsed = await parser.getText();
    text = String(parsed?.text || '').trim();
  } else if (ext === '.docx' || file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    text = String(result?.value || '').trim();
  } else if (['.txt', '.md', '.csv'].includes(ext) || String(file.mimetype || '').startsWith('text/')) {
    text = file.buffer.toString('utf-8').trim();
  } else {
    throw Object.assign(new Error('Supported formats: PDF, DOCX, TXT, MD'), { statusCode: 400 });
  }

  if (!text) {
    throw Object.assign(new Error('Could not extract readable text from file'), { statusCode: 400 });
  }

  return {
    id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind: 'file',
    name: originalName,
    ext,
    charCount: text.length,
    excerpt: text.slice(0, 12000),
  };
}

// ─── DOI VERIFICATION ─────────────────────────────────────────────────────────
export async function verifyDoi(doi = '', signal) {
  const cleanDoi = String(doi || '').replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').trim();
  if (!cleanDoi || !/^10\.\d{4,9}\//.test(cleanDoi)) return { verified: false, doi: cleanDoi };
  const cacheKey = `doi:${cleanDoi.toLowerCase()}`;
  const cached = getCache(extractCache, cacheKey, EXTRACT_CACHE_TTL_MS);
  if (cached) return cached;
  try {
    const base = env.CROSSREF_API_URL || 'https://api.crossref.org/works';
    const res = await fetchWithRetry(`${base}/${encodeURIComponent(cleanDoi)}`, { headers: { Accept: 'application/json' } }, { signal, retries: 0, timeoutMs: 5000 });
    const result = { verified: res.ok, doi: cleanDoi };
    setCache(extractCache, cacheKey, result);
    return result;
  } catch {
    return { verified: false, doi: cleanDoi };
  }
}

// ─── LLM ROUTING (FREE-TIER FIRST: FAST vs SYNTHESIS) ─────────────────────────
export async function callResearchLLM({ systemPrompt, userPrompt, tier = 'synthesis', maxTokens = 3200, temperature = 0.25, json = false, signal }) {
  if (signal?.aborted) throw Object.assign(new Error('Research cancelled'), { name: 'AbortError' });

  const tryGemini = async () => {
    if (!env.GEMINI_API_KEY) return null;
    const model = tier === 'fast' ? 'gemini-3.5-flash-lite' : 'gemini-3.5-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
    const body = {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature,
        maxOutputTokens: maxTokens,
        ...(json ? { responseMimeType: 'application/json' } : {}),
      },
    };
    const res = await fetchWithRetry(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, { signal, timeoutMs: 45000, retries: 1 });
    if (!res.ok) {
      recordProviderOutcome('gemini_llm', false, res.status);
      return null;
    }
    const data = await res.json();
    const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
    if (text) {
      recordProviderOutcome('gemini_llm', true);
      return text;
    }
    return null;
  };

  const tryGroq = async () => {
    if (!env.GROQ_API_KEY) return null;
    const base = env.GROQ_API_BASE_URL || 'https://api.groq.com/openai/v1';
    const model = tier === 'fast' ? 'openai/gpt-oss-20b' : 'openai/gpt-oss-120b';
    const body = {
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature,
      max_tokens: Math.min(maxTokens, 6000),
      ...(json ? { response_format: { type: 'json_object' } } : {}),
    };
    const res = await fetchWithRetry(
      `${base}/chat/completions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.GROQ_API_KEY}`,
        },
        body: JSON.stringify(body),
      },
      { signal, timeoutMs: 40000, retries: 1 }
    );
    if (!res.ok) {
      recordProviderOutcome('groq_llm', false, res.status);
      return null;
    }
    const data = await res.json();
    const text = String(data?.choices?.[0]?.message?.content || '').trim();
    if (text) {
      recordProviderOutcome('groq_llm', true);
      return text;
    }
    return null;
  };

  // Fast tier prefers Groq for speed & cost; synthesis prefers Gemini then Groq fallback
  const order = tier === 'fast' ? [tryGroq, tryGemini] : [tryGemini, tryGroq];
  for (const fn of order) {
    try {
      const out = await fn();
      if (out) return out;
    } catch (err) {
      if (err?.name === 'AbortError' && signal?.aborted) throw err;
    }
  }
  return '';
}
