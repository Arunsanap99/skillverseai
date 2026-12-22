import pptxgen from 'pptxgenjs';
import zlib from 'zlib';
import { env } from '../config/env.js';
import { sanitizeText } from './deepResearchProviders.service.js';

const IMAGE_CACHE = new Map();
const IMAGE_CACHE_TTL_MS = 20 * 60 * 1000;

function xmlEsc(str = '') {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// ─── IMAGE SEARCH (OPENVERSE + WIKIMEDIA COMMONS + TAVILY) ────────────────────
export async function searchImages(query, { limit = 6, license = 'any', signal } = {}) {
  const q = String(query || '').trim();
  if (!q) return [];
  const cacheKey = `${q.toLowerCase()}::${license}::${limit}`;
  const cached = IMAGE_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.ts < IMAGE_CACHE_TTL_MS) return cached.data;

  const results = [];
  const seen = new Set();

  const pushUnique = (img) => {
    if (!img?.url || !/^https?:\/\//i.test(img.url)) return;
    if (seen.has(img.url)) return;
    seen.add(img.url);
    results.push({ ...img, kind: 'photo' });
  };

  // 1. Openverse (no auth required)
  const openverseTask = (async () => {
    try {
      const params = new URLSearchParams({ q, page_size: String(Math.min(limit, 8)) });
      if (license && license !== 'any') params.set('license_type', license);
      const res = await fetch(`https://api.openverse.org/v1/images/?${params.toString()}`, {
        headers: { 'User-Agent': 'SkillVerseAI-DeepResearch/2.0' },
        signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(8000)]) : AbortSignal.timeout(8000),
      });
      if (!res.ok) return;
      const data = await res.json();
      for (const r of data.results || []) {
        pushUnique({
          title: sanitizeText(r.title || q, 140),
          url: r.url || r.thumbnail,
          thumbnail: r.thumbnail || r.url,
          creator: r.creator || 'Unknown',
          source: 'Openverse',
          license: r.license ? `CC ${String(r.license).toUpperCase()}` : 'Open License',
          originalUrl: r.foreign_landing_url || r.url,
        });
      }
    } catch {}
  })();

  // 2. Wikimedia Commons (no auth required)
  const wikiTask = (async () => {
    try {
      const params = new URLSearchParams({
        action: 'query',
        generator: 'search',
        gsrnamespace: '6',
        gsrsearch: q,
        gsrlimit: String(Math.min(limit, 6)),
        prop: 'imageinfo',
        iiprop: 'url|extmetadata',
        iiurlwidth: '640',
        format: 'json',
        origin: '*',
      });
      const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
        headers: { 'User-Agent': 'SkillVerseAI-DeepResearch/2.0' },
        signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(8000)]) : AbortSignal.timeout(8000),
      });
      if (!res.ok) return;
      const data = await res.json();
      const pages = Object.values(data?.query?.pages || {});
      for (const p of pages) {
        const info = p.imageinfo?.[0];
        if (!info?.thumburl && !info?.url) continue;
        const meta = info.extmetadata || {};
        pushUnique({
          title: sanitizeText(String(p.title || '').replace(/^File:/i, ''), 140),
          url: info.url || info.thumburl,
          thumbnail: info.thumburl || info.url,
          creator: sanitizeText(meta.Artist?.value || 'Wikimedia Contributor', 80),
          source: 'Wikimedia Commons',
          license: sanitizeText(meta.LicenseShortName?.value || 'CC / Public Domain', 40),
          originalUrl: info.descriptionurl || info.url,
        });
      }
    } catch {}
  })();

  // 3. Tavily image search (if configured)
  const tavilyTask = (async () => {
    if (!env.TAVILY_API_KEY) return;
    try {
      const res = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: env.TAVILY_API_KEY,
          query: q,
          include_images: true,
          max_results: 3,
        }),
        signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(8000)]) : AbortSignal.timeout(8000),
      });
      if (!res.ok) return;
      const data = await res.json();
      for (const imgUrl of data.images || []) {
        if (typeof imgUrl === 'string') {
          pushUnique({
            title: q,
            url: imgUrl,
            thumbnail: imgUrl,
            creator: 'Web Source',
            source: 'Tavily Images',
            license: 'Verify source license',
            originalUrl: imgUrl,
          });
        }
      }
    } catch {}
  })();

  await Promise.allSettled([openverseTask, wikiTask, tavilyTask]);
  const final = results.slice(0, limit);
  IMAGE_CACHE.set(cacheKey, { ts: Date.now(), data: final });
  return final;
}

// ─── IMAGE GENERATION (CLOUDFLARE WORKERS AI) ─────────────────────────────────
export async function generateImageWithCloudflare(prompt, { signal } = {}) {
  const cleanPrompt = String(prompt || '').trim();
  if (!cleanPrompt) throw Object.assign(new Error('Image prompt is required'), { statusCode: 400 });
  if (!env.CLOUDFLARE_ACCOUNT_ID || !env.CLOUDFLARE_API_TOKEN) {
    throw Object.assign(new Error('Cloudflare Workers AI image credentials are not configured'), { statusCode: 503 });
  }

  const model = env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-1-schnell';
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(env.CLOUDFLARE_ACCOUNT_ID)}/ai/run/${model}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prompt: cleanPrompt }),
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(30000)]) : AbortSignal.timeout(30000),
  });

  if (!res.ok) {
    throw Object.assign(new Error(`Cloudflare image generation failed (HTTP ${res.status})`), { statusCode: res.status === 429 ? 429 : 502 });
  }

  const contentType = String(res.headers.get('content-type') || '').toLowerCase();
  const bytes = contentType.includes('application/json')
    ? Buffer.from(String((await res.json())?.result?.image || ''), 'base64')
    : Buffer.from(await res.arrayBuffer());
  const png = bytes.length > 32 && bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' &&
    bytes.subarray(-8, -4).toString() === 'IEND';
  const jpeg = bytes.length > 32 && bytes.readUInt16BE(0) === 0xffd8 && bytes.readUInt16BE(bytes.length - 2) === 0xffd9;
  if (!png && !jpeg) throw Object.assign(new Error('Image provider returned an invalid or incomplete image. Please retry.'), { statusCode: 502 });
  const dataUrl = `data:image/${png ? 'png' : 'jpeg'};base64,${bytes.toString('base64')}`;

  return {
    id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind: 'ai_generated',
    prompt: cleanPrompt,
    model,
    provider: 'Cloudflare Workers AI',
    dataUrl,
    createdAt: new Date().toISOString(),
  };
}

// ─── ZERO-DEP ZIP HELPER FOR XLSX & PPTX ──────────────────────────────────────
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i += 1) {
  let c = i;
  for (let j = 0; j < 8; j += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[i] = c >>> 0;
}
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i += 1) c = (c >>> 8) ^ CRC_TABLE[(c ^ buf[i]) & 0xff];
  return (c ^ -1) >>> 0;
}
function buildZip(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const file of files) {
    const nameBuf = Buffer.from(file.name, 'utf-8');
    const dataBuf = Buffer.isBuffer(file.data) ? file.data : Buffer.from(file.data, 'utf-8');
    const compressed = zlib.deflateRawSync(dataBuf);
    const crc = crc32(dataBuf);
    const lh = Buffer.alloc(30 + nameBuf.length);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(compressed.length, 18); lh.writeUInt32LE(dataBuf.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26); nameBuf.copy(lh, 30);
    locals.push(lh, compressed);
    const ch = Buffer.alloc(46 + nameBuf.length);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(8, 10);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(compressed.length, 20); ch.writeUInt32LE(dataBuf.length, 24);
    ch.writeUInt16LE(nameBuf.length, 28); ch.writeUInt32LE(offset, 42); nameBuf.copy(ch, 46);
    centrals.push(ch);
    offset += lh.length + compressed.length;
  }
  const cBuf = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(files.length, 8); eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(cBuf.length, 12); eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cBuf, eocd]);
}

function extractRowsFromSession(session) {
  const sources = session.sources?.length ? session.sources : session.externalCitations || [];
  const rows = [['Citation', 'Title', 'Domain / Provider', 'Year', 'Credibility', 'DOI', 'URL']];
  for (const s of sources) {
    rows.push([
      `[${s.citationNumber || ''}]`,
      String(s.title || ''),
      String(s.domain || s.provider || ''),
      String(s.year || ''),
      String(s.credibilityScore || ''),
      String(s.doi || ''),
      String(s.url || ''),
    ]);
  }
  return rows;
}

export function buildResearchCsvBuffer(session) {
  const rows = extractRowsFromSession(session);
  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell || '').replace(/"/g, '""')}"`).join(','))
    .join('\r\n');
  return Buffer.from(`\uFEFF${csv}`, 'utf-8');
}

export function buildResearchXlsxBuffer(session) {
  const rows = extractRowsFromSession(session);
  const sheetRows = rows
    .map((r, rIdx) => {
      const cells = r
        .map((val, cIdx) => {
          const col = String.fromCharCode(65 + cIdx);
          return `<c r="${col}${rIdx + 1}" t="inlineStr"><is><t>${xmlEsc(val)}</t></is></c>`;
        })
        .join('');
      return `<row r="${rIdx + 1}">${cells}</row>`;
    })
    .join('');

  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetRows}</sheetData></worksheet>`;
  const wbXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Sources" sheetId="1" r:id="rId1"/></sheets></workbook>`;
  const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  const types = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`;

  return buildZip([
    { name: '[Content_Types].xml', data: types },
    { name: '_rels/.rels', data: rels },
    { name: 'xl/workbook.xml', data: wbXml },
    { name: 'xl/_rels/workbook.xml.rels', data: wbRels },
    { name: 'xl/worksheets/sheet1.xml', data: sheetXml },
  ]);
}

// Keep headings, paragraphs and table rows, including content before the first heading.
function presentationSections(session) {
  const sections = [];
  let heading = session.title || 'Overview';
  let points = [];
  let lines = 0;
  const flush = () => {
    if (points.length) sections.push({ heading, points });
    points = [];
    lines = 0;
  };
  const add = (raw, url) => {
    let rest = raw.trim();
    while (rest) {
      let end = 220;
      if (rest.length > end) {
        const space = rest.lastIndexOf(' ', end);
        if (space > 90) end = space;
        if (/[\uD800-\uDBFF]/.test(rest[end - 1])) end--;
      }
      const text = rest.slice(0, end);
      const rows = Math.ceil(text.length / 62);
      if (points.length >= 5 || lines + rows > 10) flush();
      points.push({ text, url, rows });
      lines += rows;
      rest = rest.slice(end).trimStart();
    }
  };
  let code = false;
  for (const raw of session.report.split(/\r?\n/)) {
    if (/^\s*\x60{3}/.test(raw)) { code = !code; continue; }
    const text = code ? raw : raw.trim().replace(/\*\*/g, '');
    if (!code && /^(?:---+|___+|\*\*\*+)$/.test(raw.trim())) continue;
    if (!code && /^Notes:\s+/.test(text) && points.length) {
      flush();
      sections.at(-1).notes = text.slice(7).trim();
      continue;
    }
    if (!code && /^#{1,6}\s/.test(text)) {
      flush();
      heading = text.replace(/^#+\s+/, '');
    } else if (code || !/^\|[|:\s-]+\|$/.test(text)) {
      if (code) { add(text); continue; }
      const item = text.replace(/^(?:[-*+]|\d+\.)\s+/, '');
      const link = item.match(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/i);
      add(link ? item.replace(link[0], link[1]) : item, link?.[2]);
    }
  }
  flush();
  heading = 'References';
  const sources = session.sources?.length ? session.sources : session.externalCitations || [];
  sources.forEach((source, i) => {
    if (/^https?:\/\//i.test(source.url)) add('[' + (source.citationNumber || i + 1) + '] ' + (source.title || source.url), source.url);
  });
  for (const d of session.documentCitations || []) add('[DOC ' + d.id + '] ' + d.title + ' · p. ' + d.page);
  flush();
  return sections;
}

export async function buildResearchPptxBuffer(session) {
  const deck = new pptxgen();
  deck.layout = 'LAYOUT_WIDE';
  deck.author = 'SkillVerse AI';
  deck.title = session.title || session.question || 'Deep Research';
  const sections = presentationSections(session);
  const base = { fontFace: 'Aptos', margin: 0, fit: 'shrink', color: '182347', valign: 'middle' };
  const page = (number, cover = false) => {
    const slide = deck.addSlide();
    slide.background = { color: cover ? '101936' : 'F8FAFF' };
    slide.addShape(deck.ShapeType.rect, { x: 0, y: 0, w: 0.12, h: 7.5, fill: { color: '7766EB' }, line: { transparency: 100 } });
    slide.addText('SKILLVERSE AI     /     DEEP RESEARCH', { ...base, x: .7, y: .36, w: 10, h: .32, color: cover ? 'BBB8FF' : '5446BD', bold: true, fontSize: 12 });
    slide.addText(number + ' / ' + (sections.length + 1), { ...base, x: 11.2, y: 6.95, w: 1.4, h: .3, align: 'right', fontSize: 11, color: cover ? 'BBB8FF' : '586785' });
    return slide;
  };
  page(1, true).addText(deck.title, { ...base, x: .78, y: 1.65, w: 11.7, h: 3.8, fontSize: 42, color: 'FFFFFF', bold: true });
  sections.forEach(({ heading, points, notes }, index) => {
    const slide = page(index + 2);
    slide.addText(heading, { ...base, x: .7, y: .78, w: 11.9, h: 1.05, fontSize: heading.length > 60 ? 23 : 30, bold: true });
    if (notes) slide.addNotes(notes);
    if (heading !== 'References' && points.length <= 3 && points.every(p => p.text.length <= 125)) {
      const width = 12 / points.length;
      points.forEach(({ text, url }, i) => {
        const x = .7 + i * width;
        const accent = ['5446BD', '09766E', 'A14424'][i];
        slide.addShape(deck.ShapeType.roundRect, {
          x, y: 2.25, w: width - .18, h: 3.92, fill: { color: 'FFFFFF' }, line: { color: 'DBE2F3' },
        });
        slide.addText(String(i + 1).padStart(2, '0'), {
          ...base, x: x + .26, y: 2.55, w: 1, h: .5, fontSize: 21, bold: true, color: accent,
        });
        slide.addText(text, {
          ...base, x: x + .26, y: 3.22, w: width - .7, h: 2.62, valign: 'top',
          fontSize: points.length === 1 ? 30 : text.length > 80 ? 17 : 21,
          ...(url ? { hyperlink: { url } } : {}),
        });
      });
      return;
    }
    const space = 4.75 / points.reduce((n, p) => n + p.rows, 0);
    let y = 2;
    for (const { text, rows, url } of points) {
      const h = Math.min(space, .86) * rows;
      slide.addShape(deck.ShapeType.ellipse, { x: .76, y: y + h / 2 - .06, w: .12, h: .12, fill: { color: '7163DE' }, line: { transparency: 100 } });
      slide.addText(text, { ...base, x: 1.1, y, w: 11.45, h, fontSize: rows > 2 ? 16 : 19, ...(url ? { hyperlink: { url } } : {}) });
      y += h;
    }
  });
  return Buffer.from(await deck.write({ outputType: 'nodebuffer' }));
}
