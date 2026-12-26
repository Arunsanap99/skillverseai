import { chromium } from 'playwright';
import { PDFParse } from 'pdf-parse';
import {
  assertSafePublicUrl,
  extractUrlContent,
  runSearchProviders,
  sanitizeText,
  verifyDoi,
} from './deepResearchProviders.service.js';

export function getDomain(rawUrl = '') {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return '';
  }
}

export function getFaviconUrl(rawUrl = '') {
  const domain = getDomain(rawUrl);
  return domain ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=32` : '';
}

function makeActivity({ id, tool, status, label, query = '', url = '', title = '', detail = '', count = null }) {
  const domain = url ? getDomain(url) : '';
  return {
    id: id || `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    tool,
    status, // 'searching' | 'opening' | 'reading' | 'analyzing' | 'completed' | 'failed'
    label,
    query,
    url,
    domain,
    favicon: url ? getFaviconUrl(url) : '',
    title: title || domain || '',
    detail,
    count,
    timestamp: new Date().toISOString(),
  };
}

function extractLinksFromHtml(html = '', baseUrl = '') {
  const links = [];
  const seen = new Set();
  const re = /<a\s+[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html)) !== null && links.length < 25) {
    try {
      const resolved = new URL(m[1], baseUrl).toString();
      if (!/^https?:\/\//i.test(resolved)) continue;
      if (seen.has(resolved)) continue;
      if (/\.(png|jpg|jpeg|gif|svg|css|js|ico|woff|woff2|mp4|zip)$/i.test(resolved)) continue;
      if (/(login|signin|signup|auth|pricing|subscribe|checkout|privacy|terms|cookie)/i.test(resolved)) continue;
      const text = sanitizeText(m[2] || '', 100);
      if (text.length < 4) continue;
      seen.add(resolved);
      links.push({ url: resolved, text, domain: getDomain(resolved) });
    } catch {}
  }
  return links;
}

// ─── TOOL 1: search_web ───────────────────────────────────────────────────────
export async function toolSearchWeb({ query, mode = 'deep', limit = 4, maxProviders = 4, signal, onActivity }) {
  const actId = `act_search_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  onActivity?.(makeActivity({
    id: actId,
    tool: 'search_web',
    status: 'searching',
    label: `Searching: "${query}"`,
    query,
  }));

  try {
    const results = await runSearchProviders(query, { mode, limit, maxProviders, signal });
    const enriched = results.map((s) => ({
      ...s,
      domain: getDomain(s.url),
      favicon: getFaviconUrl(s.url),
    }));
    onActivity?.(makeActivity({
      id: actId,
      tool: 'search_web',
      status: 'completed',
      label: `Searched: "${query}"`,
      query,
      count: enriched.length,
      detail: `Found ${enriched.length} source${enriched.length === 1 ? '' : 's'}`,
    }));
    return enriched;
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    onActivity?.(makeActivity({
      id: actId,
      tool: 'search_web',
      status: 'failed',
      label: `Search failed: "${query}"`,
      query,
      detail: err.message,
    }));
    return [];
  }
}

// ─── TOOL 2: open_url (Firecrawl v2 → Jina → Direct HTTP → Playwright) ────────
export async function toolOpenUrl({ url, title = '', signal, onActivity, allowPlaywright = false, maxChars = 6000 }) {
  const actId = `act_open_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  let safeUrl;
  try {
    safeUrl = await assertSafePublicUrl(url);
  } catch (err) {
    onActivity?.(makeActivity({
      id: actId,
      tool: 'open_url',
      status: 'failed',
      label: 'Blocked unsafe URL',
      url,
      title,
      detail: err.message,
    }));
    return null;
  }

  onActivity?.(makeActivity({
    id: actId,
    tool: 'open_url',
    status: 'opening',
    label: `Opening ${getDomain(safeUrl)}`,
    url: safeUrl,
    title: title || getDomain(safeUrl),
  }));

  let pageData = null;
  let links = [];

  try {
    const extracted = await extractUrlContent(safeUrl, { signal, maxChars });
    if (extracted?.text && extracted.text.length >= 120) {
      pageData = {
        url: safeUrl,
        domain: getDomain(safeUrl),
        favicon: getFaviconUrl(safeUrl),
        title: extracted.title || title || getDomain(safeUrl),
        text: extracted.text,
        extractor: extracted.extractor,
        links: [],
      };
    }

    // Grab outbound links safely when we haven't exceeded budget
    if (pageData && !safeUrl.toLowerCase().endsWith('.pdf')) {
      try {
        const htmlRes = await fetch(safeUrl, {
          headers: { 'User-Agent': 'SkillVerseAI-DeepResearch/2.0' },
          signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(4500)]) : AbortSignal.timeout(4500),
          redirect: 'follow',
        });
        if (htmlRes.ok && String(htmlRes.headers.get('content-type') || '').includes('text/html')) {
          const html = await htmlRes.text();
          links = extractLinksFromHtml(html, safeUrl);
          pageData.links = links;
          if (!pageData.title || pageData.title === pageData.domain) {
            const t = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
            if (t) pageData.title = sanitizeText(t, 160);
          }
        }
      } catch {}
    }

    // Playwright fallback strictly for JS-rendered pages that returned sparse content
    if (!pageData && allowPlaywright && !signal?.aborted) {
      let browser;
      try {
        browser = await chromium.launch({ headless: true });
        const page = await browser.newPage();
        await page.route('**/*', (route) => {
          const type = route.request().resourceType();
          if (['image', 'media', 'font', 'stylesheet'].includes(type)) return route.abort();
          return route.continue();
        });
        await page.goto(safeUrl, { waitUntil: 'domcontentloaded', timeout: 10000 });
        const res = await page.evaluate(() => ({
          title: globalThis.document.title || '',
          text: (globalThis.document.body?.innerText || '').slice(0, 6000),
          links: Array.from(globalThis.document.querySelectorAll('a[href]'))
            .slice(0, 20)
            .map((a) => ({ url: a.href, text: (a.innerText || '').trim().slice(0, 80) }))
            .filter((l) => /^https?:\/\//i.test(l.url) && l.text.length >= 4),
        }));
        if (res.text && res.text.length >= 120) {
          pageData = {
            url: safeUrl,
            domain: getDomain(safeUrl),
            favicon: getFaviconUrl(safeUrl),
            title: sanitizeText(res.title || title || getDomain(safeUrl), 160),
            text: sanitizeText(res.text, maxChars),
            extractor: 'Playwright',
            links: res.links.map((l) => ({ ...l, domain: getDomain(l.url) })),
          };
        }
      } catch {} finally {
        await browser?.close?.().catch(() => {});
      }
    }

    if (pageData) {
      onActivity?.(makeActivity({
        id: actId,
        tool: 'open_url',
        status: 'completed',
        label: `Read ${pageData.domain}`,
        url: safeUrl,
        title: pageData.title,
        detail: `${pageData.text.length.toLocaleString()} chars via ${pageData.extractor}${pageData.links.length ? ` • ${pageData.links.length} links` : ''}`,
      }));
      return pageData;
    }

    onActivity?.(makeActivity({
      id: actId,
      tool: 'open_url',
      status: 'failed',
      label: `Could not read ${getDomain(safeUrl)}`,
      url: safeUrl,
      title: title || getDomain(safeUrl),
      detail: 'Insufficient readable content or site blocked automated reading',
    }));
    return null;
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    onActivity?.(makeActivity({
      id: actId,
      tool: 'open_url',
      status: 'failed',
      label: `Failed ${getDomain(safeUrl)}`,
      url: safeUrl,
      title: title || getDomain(safeUrl),
      detail: err.message,
    }));
    return null;
  }
}

// ─── TOOL 3: read_pdf ─────────────────────────────────────────────────────────
export async function toolReadPdf({ url, title = '', signal, onActivity, maxChars = 7000 }) {
  const actId = `act_pdf_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  let safeUrl;
  try {
    safeUrl = await assertSafePublicUrl(url);
  } catch (err) {
    onActivity?.(makeActivity({ id: actId, tool: 'read_pdf', status: 'failed', label: 'Blocked PDF URL', url, detail: err.message }));
    return null;
  }

  onActivity?.(makeActivity({
    id: actId,
    tool: 'read_pdf',
    status: 'reading',
    label: `Reading PDF from ${getDomain(safeUrl)}`,
    url: safeUrl,
    title: title || getDomain(safeUrl),
  }));

  try {
    const res = await fetch(safeUrl, {
      headers: { 'User-Agent': 'SkillVerseAI-DeepResearch/2.0' },
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(12000)]) : AbortSignal.timeout(12000),
      redirect: 'follow',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const contentLength = Number(res.headers.get('content-length') || 0);
    if (contentLength > 12 * 1024 * 1024) throw new Error('PDF exceeds 12MB limit');
    const buf = Buffer.from(await res.arrayBuffer());
    const parser = new PDFParse({ data: buf });
    const parsed = await parser.getText();
    const text = sanitizeText(parsed?.text || '', maxChars);
    if (text.length < 80) throw new Error('PDF had no extractable text');

    onActivity?.(makeActivity({
      id: actId,
      tool: 'read_pdf',
      status: 'completed',
      label: `Extracted PDF (${getDomain(safeUrl)})`,
      url: safeUrl,
      title: title || getDomain(safeUrl),
      detail: `${text.length.toLocaleString()} chars extracted`,
    }));
    return {
      url: safeUrl,
      domain: getDomain(safeUrl),
      favicon: getFaviconUrl(safeUrl),
      title: title || getDomain(safeUrl),
      text,
      extractor: 'PDF Extractor',
      links: [],
    };
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    onActivity?.(makeActivity({
      id: actId,
      tool: 'read_pdf',
      status: 'failed',
      label: `PDF read failed (${getDomain(safeUrl)})`,
      url: safeUrl,
      detail: err.message,
    }));
    return null;
  }
}

// ─── TOOL 4: find_in_page ─────────────────────────────────────────────────────
export function toolFindInPage({ text = '', url = '', title = '', keywords = [], maxMatches = 4, onActivity }) {
  const cleanText = String(text || '');
  const terms = [...new Set(keywords.map((k) => String(k || '').toLowerCase().trim()).filter((k) => k.length >= 3))];
  if (!cleanText || !terms.length) return [];

  const sentences = cleanText.split(/(?<=[.!?])\s+/);
  const scored = sentences
    .map((sent) => {
      const low = sent.toLowerCase();
      const hits = terms.filter((t) => low.includes(t)).length;
      return { sent: sent.trim(), hits };
    })
    .filter((s) => s.hits > 0 && s.sent.length >= 25 && s.sent.length <= 500)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, maxMatches)
    .map((s) => s.sent);

  if (scored.length > 0) {
    onActivity?.(makeActivity({
      tool: 'find_in_page',
      status: 'completed',
      label: `Found ${scored.length} relevant passage${scored.length === 1 ? '' : 's'}`,
      url,
      title: title || getDomain(url),
      detail: terms.slice(0, 4).join(', '),
      count: scored.length,
    }));
  }
  return scored;
}

// ─── TOOL 5: extract_content ──────────────────────────────────────────────────
export function toolExtractContent({ pageData, query = '', maxChars = 2400, onActivity }) {
  if (!pageData?.text) return '';
  const terms = String(query || '').toLowerCase().split(/[^\u0900-\u097Fa-z0-9]+/).filter((t) => t.length > 2);
  const matches = toolFindInPage({
    text: pageData.text,
    url: pageData.url,
    title: pageData.title,
    keywords: terms,
    maxMatches: 6,
  });
  const combined = matches.length ? matches.join(' ') : pageData.text.slice(0, maxChars);
  const out = combined.slice(0, maxChars);
  onActivity?.(makeActivity({
    tool: 'extract_content',
    status: 'completed',
    label: `Extracted evidence from ${pageData.domain || getDomain(pageData.url)}`,
    url: pageData.url,
    title: pageData.title,
    detail: `${out.length.toLocaleString()} relevant chars`,
  }));
  return out;
}

// ─── TOOL 6: follow_link ──────────────────────────────────────────────────────
export async function toolFollowLink({ parentPage, query = '', visitedUrls = new Set(), signal, onActivity }) {
  const candidates = (parentPage?.links || []).filter((l) => {
    if (!l?.url || visitedUrls.has(l.url)) return false;
    const d = getDomain(l.url);
    return (
      d === parentPage.domain ||
      /\.(gov|edu|ac\.in|org)$/.test(d) ||
      /arxiv\.org|doi\.org|github\.com|developer\.mozilla\.org|wikipedia\.org/.test(d)
    );
  });

  if (!candidates.length) return null;
  const qTerms = String(query || '').toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 3);
  const best = candidates
    .map((l) => {
      const hay = `${l.text} ${l.url}`.toLowerCase();
      const score = qTerms.filter((t) => hay.includes(t)).length;
      return { ...l, score };
    })
    .sort((a, b) => b.score - a.score)[0];

  if (!best || best.score === 0) return null;
  visitedUrls.add(best.url);

  const actId = `act_follow_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  onActivity?.(makeActivity({
    id: actId,
    tool: 'follow_link',
    status: 'opening',
    label: `Following link to ${best.domain}`,
    url: best.url,
    title: best.text,
    detail: `From ${parentPage.domain}`,
  }));

  const opened = await toolOpenUrl({ url: best.url, title: best.text, signal, onActivity: null, maxChars: 4200 });
  if (opened) {
    onActivity?.(makeActivity({
      id: actId,
      tool: 'follow_link',
      status: 'completed',
      label: `Followed link: ${best.domain}`,
      url: best.url,
      title: opened.title || best.text,
      detail: `${opened.text.length.toLocaleString()} chars read`,
    }));
  } else {
    onActivity?.(makeActivity({
      id: actId,
      tool: 'follow_link',
      status: 'failed',
      label: `Link unavailable: ${best.domain}`,
      url: best.url,
      title: best.text,
    }));
  }
  return opened;
}

// ─── TOOL 7: verify_source ────────────────────────────────────────────────────
export async function toolVerifySource({ source, signal, onActivity }) {
  const actId = `act_verify_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  onActivity?.(makeActivity({
    id: actId,
    tool: 'verify_source',
    status: 'analyzing',
    label: `Verifying ${source.domain || getDomain(source.url)}`,
    url: source.url,
    title: source.title,
  }));

  let doiVerified = Boolean(source.doiVerified);
  if (source.doi && !doiVerified) {
    const check = await verifyDoi(source.doi, signal);
    doiVerified = Boolean(check?.verified);
  }

  let domainBadge = 'web';
  const d = getDomain(source.url);
  if (/\.(gov|edu|ac\.in|ac\.uk)$/.test(d)) domainBadge = 'official';
  else if (/arxiv|doi|pubmed|europepmc|ieee|acm|nature|science|springer|crossref|zenodo|datacite|dblp/.test(d)) domainBadge = 'academic';
  else if (/wikipedia|britannica|mdn|developer\.mozilla|github\.com/.test(d)) domainBadge = 'reference';

  onActivity?.(makeActivity({
    id: actId,
    tool: 'verify_source',
    status: 'completed',
    label: `Verified ${d || 'source'}`,
    url: source.url,
    title: source.title,
    detail: `${domainBadge}${doiVerified ? ' • DOI verified' : ''}`,
  }));

  return { doiVerified, domainBadge };
}
