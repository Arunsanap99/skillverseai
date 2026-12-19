/**
 * Smart Notes Multi-Source Research & Verification Service
 * Performs real-time educational grounding via Wikipedia, OpenAlex, and MDN (for technical topics),
 * with honest source verification that never claims research succeeded when sources are unavailable.
 */

const RESEARCH_CACHE = new Map();
const CACHE_TTL_MS = 30 * 60 * 1000;
const FETCH_TIMEOUT_MS = 4500;

const TECH_DOMAIN_RE = /\b(computer|programming|software|dsa|algorithm|data structure|dbms|database|sql|operating system|network|web|javascript|typescript|react|node|html|css|http|api|java|python)\b/i;

function decodeAbstractInvertedIndex(invertedIndex) {
  if (!invertedIndex || typeof invertedIndex !== 'object') return '';
  const words = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      words[pos] = word;
    }
  }
  return words.filter(Boolean).join(' ').slice(0, 900);
}

async function fetchJsonSafe(url, headers = {}) {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'SkillVerseAI-SmartNotes/1.0',
        Accept: 'application/json',
        ...headers,
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchWikipediaSources(cleanTopic) {
  const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleanTopic)}&format=json&srlimit=2&origin=*`;
  const searchData = await fetchJsonSafe(searchUrl);
  const hits = Array.isArray(searchData?.query?.search) ? searchData.query.search : [];
  if (!hits.length) return [];

  const summaries = await Promise.all(
    hits.slice(0, 2).map(async (hit) => {
      const title = String(hit.title || '').trim();
      if (!title) return null;
      const sumUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
      const sumData = await fetchJsonSafe(sumUrl);
      const extract = String(sumData?.extract || '').trim();
      const url = sumData?.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/\s+/g, '_'))}`;
      if (extract.length < 40) return null;
      return {
        provider: 'Wikipedia',
        title,
        url,
        extract: extract.slice(0, 900),
      };
    }),
  );

  return summaries.filter(Boolean);
}

async function fetchOpenAlexSources(cleanTopic) {
  const url = `https://api.openalex.org/works?search=${encodeURIComponent(cleanTopic)}&per-page=2&select=title,doi,publication_year,abstract_inverted_index`;
  const data = await fetchJsonSafe(url);
  const results = Array.isArray(data?.results) ? data.results : [];
  return results
    .map((work) => {
      const title = String(work?.title || '').trim();
      const abstract = decodeAbstractInvertedIndex(work?.abstract_inverted_index);
      const doiUrl = work?.doi ? String(work.doi) : '';
      if (!title || abstract.length < 40 || !doiUrl.startsWith('http')) return null;
      const year = work.publication_year ? ` (${work.publication_year})` : '';
      return {
        provider: 'OpenAlex',
        title: `${title}${year}`,
        url: doiUrl,
        extract: abstract,
      };
    })
    .filter(Boolean);
}

async function fetchMdnSources(cleanTopic) {
  const url = `https://developer.mozilla.org/api/v1/search?q=${encodeURIComponent(cleanTopic)}&locale=en-US`;
  const data = await fetchJsonSafe(url);
  const docs = Array.isArray(data?.documents) ? data.documents : [];
  return docs
    .slice(0, 2)
    .map((doc) => {
      const title = String(doc?.title || '').trim();
      const summary = String(doc?.summary || '').trim();
      const mdnUrl = doc?.mdn_url ? `https://developer.mozilla.org${doc.mdn_url}` : '';
      if (!title || summary.length < 40 || !mdnUrl) return null;
      return {
        provider: 'MDN Web Docs',
        title,
        url: mdnUrl,
        extract: summary.slice(0, 700),
      };
    })
    .filter(Boolean);
}

/**
 * Verifies collected web and uploaded-document sources without fabricating availability.
 */
export function verifyResearchSources(sources = [], groundedContext = '') {
  const seenUrls = new Set();
  const verifiedSources = [];

  for (const src of Array.isArray(sources) ? sources : []) {
    const url = String(src?.url || '').trim();
    const title = String(src?.title || '').trim();
    const extract = String(src?.extract || '').trim();
    if (!title || !/^https?:\/\//i.test(url) || extract.length < 40) continue;
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);
    verifiedSources.push({
      provider: src.provider || 'Web Reference',
      title,
      url,
      extract,
    });
  }

  const webVerifiedCount = verifiedSources.length;
  const hasUserDoc = typeof groundedContext === 'string' && groundedContext.trim().length >= 40;
  const verifiedCount = webVerifiedCount + (hasUserDoc ? 1 : 0);

  let status = 'unavailable';
  let summary = 'External web sources were unavailable or returned no verified matches; relying strictly on model academic knowledge without fabricated citations.';

  if (webVerifiedCount >= 2 || (webVerifiedCount >= 1 && hasUserDoc)) {
    status = 'verified';
    summary = `Cross-checked ${webVerifiedCount} external source(s)${hasUserDoc ? ' plus uploaded reference material' : ''}.`;
  } else if (webVerifiedCount === 1 || hasUserDoc) {
    status = 'partial';
    summary = hasUserDoc && webVerifiedCount === 0
      ? 'Grounded in uploaded user reference material; external web sources were unavailable.'
      : `Partially verified with 1 external source (${verifiedSources[0].provider}).`;
  }

  return {
    status,
    verifiedCount,
    webVerifiedCount,
    hasUserDoc,
    summary,
    verifiedSources,
  };
}

/**
 * Queries real educational sources (Wikipedia, OpenAlex, and MDN for CS/web topics)
 * and returns verified extracts + honest status.
 */
export async function researchTopicWeb(topic = '', domainLabel = '') {
  const cleanTopic = String(topic || '').trim();
  if (!cleanTopic) {
    return {
      sources: [],
      context: '',
      researchStatus: 'unavailable',
      verification: verifyResearchSources([], ''),
    };
  }

  const cacheKey = `${cleanTopic.toLowerCase()}::${String(domainLabel || '').toLowerCase()}`;
  const cached = RESEARCH_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }

  const shouldQueryMdn = TECH_DOMAIN_RE.test(`${cleanTopic} ${domainLabel}`);

  const [wikiResult, openAlexResult, mdnResult] = await Promise.all([
    fetchWikipediaSources(cleanTopic),
    fetchOpenAlexSources(cleanTopic),
    shouldQueryMdn ? fetchMdnSources(cleanTopic) : Promise.resolve([]),
  ]);

  const rawSources = [...wikiResult, ...mdnResult, ...openAlexResult];
  const verification = verifyResearchSources(rawSources, '');
  const sources = verification.verifiedSources;

  const context = sources
    .map((s) => `[${s.provider}: ${s.title}] (${s.url})\n${s.extract}`)
    .join('\n\n');

  const data = {
    sources,
    context,
    researchStatus: verification.status,
    verification,
  };

  RESEARCH_CACHE.set(cacheKey, { ts: Date.now(), data });
  return data;
}
