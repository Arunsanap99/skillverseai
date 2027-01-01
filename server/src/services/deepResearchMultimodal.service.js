import pptxgen from 'pptxgenjs';
import zlib from 'zlib';
import { env } from '../config/env.js';
import { sanitizeText } from './deepResearchProviders.service.js';

const IMAGE_CACHE = new Map();
const IMAGE_CACHE_TTL_MS = 20 * 60 * 1000;
const GENERATED_IMAGE_CACHE = new Map();
const GENERATED_IMAGE_CACHE_TTL_MS = 10 * 60 * 1000;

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
        signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(5000)]) : AbortSignal.timeout(5000),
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
        signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(5000)]) : AbortSignal.timeout(5000),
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
        signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(5000)]) : AbortSignal.timeout(5000),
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

  const cacheKey = cleanPrompt.toLowerCase().slice(0, 240);
  const cached = GENERATED_IMAGE_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.ts < GENERATED_IMAGE_CACHE_TTL_MS) {
    return { ...cached.data, cached: true };
  }

  const model = env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-1-schnell';
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(env.CLOUDFLARE_ACCOUNT_ID)}/ai/run/${model}`;
  let res;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt: cleanPrompt }),
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(25000)]) : AbortSignal.timeout(25000),
    });
  } catch (err) {
    const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    throw Object.assign(
      new Error(isTimeout ? 'Image generation timed out. Please retry with a shorter prompt.' : (err?.message || 'Image provider unreachable')),
      { statusCode: isTimeout ? 504 : 502 }
    );
  }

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

  const result = {
    id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind: 'ai_generated',
    prompt: cleanPrompt,
    model,
    provider: 'Cloudflare Workers AI',
    dataUrl,
    createdAt: new Date().toISOString(),
  };
  if (GENERATED_IMAGE_CACHE.size >= 40) {
    const oldest = GENERATED_IMAGE_CACHE.keys().next().value;
    if (oldest) GENERATED_IMAGE_CACHE.delete(oldest);
  }
  GENERATED_IMAGE_CACHE.set(cacheKey, { ts: Date.now(), data: result });
  return result;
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
const cleanInlineMarkdown = (raw = '') => {
  let url = '';
  let text = String(raw || '').trim();
  text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gi, (_, label, href) => {
    if (!url) url = href;
    return label.trim();
  });
  text = text
    .replace(/^>\s*/, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/\*(?!\s)(.+?)(?<!\s)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return { text, url };
};

const parseTableRow = (line = '') =>
  String(line || '')
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cleanInlineMarkdown(cell).text);

function presentationSections(session = {}) {
  const report = String(session.report || session.markdown || session.summary || '').trim();
  const sections = [];
  let heading = session.title || session.question || 'Overview';
  let blocks = [];
  let weight = 0;
  let notes = '';

  const flush = () => {
    if (blocks.length) {
      sections.push({ heading: cleanInlineMarkdown(heading).text || 'Overview', blocks, notes });
    }
    blocks = [];
    weight = 0;
    notes = '';
  };

  const addBullet = (raw) => {
    const { text, url } = cleanInlineMarkdown(raw.replace(/^(?:[-*+•]|\d+\.)\s+/, ''));
    if (!text) return;
    let remaining = text;
    while (remaining) {
      let chunk = remaining;
      if (remaining.length > 340) {
        const sentenceCut = remaining.slice(0, 340).lastIndexOf('. ');
        const spaceCut = remaining.slice(0, 340).lastIndexOf(' ');
        const cut = sentenceCut > 120 ? sentenceCut + 1 : spaceCut > 120 ? spaceCut : 340;
        chunk = remaining.slice(0, cut).trim();
        remaining = remaining.slice(cut).trim();
      } else {
        remaining = '';
      }
      const rows = Math.max(1, Math.ceil(chunk.length / 82));
      if (blocks.length >= 6 || weight + rows > 12) flush();
      blocks.push({ kind: 'bullet', text: chunk, url, rows });
      weight += rows;
    }
  };

  const lines = report.split(/\r?\n/);
  let i = 0;
  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (/^`{3,}/.test(trimmed)) {
      const codeLines = [];
      i += 1;
      while (i < lines.length && !/^`{3,}/.test(lines[i].trim())) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      const codeText = codeLines.join('\n').trim();
      if (codeText) {
        const clipped = codeLines.slice(0, 14).join('\n');
        const rows = Math.max(3, Math.min(8, codeLines.length));
        if (blocks.length > 0 && weight + rows > 12) flush();
        blocks.push({ kind: 'code', text: clipped, rows });
        weight += rows;
      }
      continue;
    }

    if (!trimmed || /^(?:---+|___+|\*\*\*+)$/.test(trimmed)) {
      i += 1;
      continue;
    }

    if (/^Notes:\s+/i.test(trimmed)) {
      const noteText = cleanInlineMarkdown(trimmed.replace(/^Notes:\s+/i, '')).text;
      notes = notes ? `${notes}\n${noteText}` : noteText;
      i += 1;
      continue;
    }

    if (/^#{1,6}\s+/.test(trimmed)) {
      flush();
      heading = trimmed.replace(/^#+\s+/, '').trim();
      i += 1;
      continue;
    }

    if (trimmed.includes('|') && i + 1 < lines.length && /^\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1].trim())) {
      const headers = parseTableRow(trimmed);
      i += 2;
      const dataRows = [];
      while (i < lines.length && lines[i].trim().includes('|') && !/^#{1,6}\s+/.test(lines[i].trim())) {
        const row = parseTableRow(lines[i]);
        if (row.some(Boolean)) {
          while (row.length < headers.length) row.push('');
          dataRows.push(row.slice(0, headers.length));
        }
        i += 1;
      }
      if (headers.some(Boolean) && dataRows.length > 0) {
        if (blocks.length > 0) flush();
        for (let r = 0; r < dataRows.length; r += 7) {
          blocks.push({ kind: 'table', headers, rows: dataRows.slice(r, r + 7) });
          weight = 12;
          if (r + 7 < dataRows.length) flush();
        }
      }
      continue;
    }

    addBullet(trimmed);
    i += 1;
  }
  flush();

  const sources = session.sources?.length ? session.sources : session.externalCitations || [];
  const docCites = session.documentCitations || [];
  if (sources.length > 0 || docCites.length > 0) {
    heading = 'References';
    blocks = [];
    weight = 0;
    notes = '';
    sources.forEach((source, idx) => {
      if (/^https?:\/\//i.test(source.url || '')) {
        const label = `[${source.citationNumber || idx + 1}] ${cleanInlineMarkdown(source.title || source.url).text}`;
        if (blocks.length >= 8) flush();
        blocks.push({ kind: 'ref', text: label, url: source.url, rows: 1 });
        weight += 1;
      }
    });
    for (const d of docCites) {
      if (blocks.length >= 8) flush();
      blocks.push({ kind: 'ref', text: `[DOC ${d.id}] ${d.title} · p. ${d.page}`, url: '', rows: 1 });
      weight += 1;
    }
    flush();
  }

  return sections;
}

export async function buildResearchPptxBuffer(session = {}) {
  const deck = new pptxgen();
  deck.layout = 'LAYOUT_WIDE';
  deck.author = 'SkillVerse AI';
  deck.subject = 'Deep Research Presentation';
  deck.title = cleanInlineMarkdown(session.title || session.question || 'Deep Research').text;

  const FONT = 'Calibri';
  const MONO = 'Consolas';
  const W = 13.333;
  const H = 7.5;
  const MARGIN_X = 0.7;
  const CONTENT_W = W - MARGIN_X * 2;

  const COLORS = {
    darkBg: '0F172A',
    lightBg: 'F8FAFC',
    cardBg: 'FFFFFF',
    cardBorder: 'E2E8F0',
    primary: '5B46F6',
    teal: '0F766E',
    amber: 'B45309',
    ink: '0F172A',
    subtle: '64748B',
    lavender: 'C4B5FD',
    codeBg: '0F172A',
    codeText: 'E2E8F0',
    tableStripe: 'F1F5F9',
  };

  const sections = presentationSections(session);
  const uniqueHeadings = [];
  for (const s of sections) {
    if (s.heading && s.heading !== 'References' && !uniqueHeadings.includes(s.heading)) {
      uniqueHeadings.push(s.heading);
    }
  }
  const hasAgenda = uniqueHeadings.length >= 3;
  const totalSlides = 1 + (hasAgenda ? 1 : 0) + sections.length + 1;

  const baseText = { fontFace: FONT, margin: 0, color: COLORS.ink, valign: 'top' };

  const addChrome = (slide, number, dark = false) => {
    slide.background = { color: dark ? COLORS.darkBg : COLORS.lightBg };
    slide.addShape(deck.ShapeType.rect, {
      x: 0, y: 0, w: 0.14, h: H,
      fill: { color: COLORS.primary },
      line: { transparency: 100 },
    });
    slide.addText('SKILLVERSE AI  ·  DEEP RESEARCH', {
      ...baseText,
      x: MARGIN_X, y: 0.34, w: 8.5, h: 0.28,
      fontSize: 10, bold: true, charSpacing: 1.4,
      color: dark ? COLORS.lavender : COLORS.primary,
    });
    if (!dark) {
      slide.addShape(deck.ShapeType.rect, {
        x: MARGIN_X, y: 6.92, w: CONTENT_W, h: 0.015,
        fill: { color: COLORS.cardBorder },
        line: { transparency: 100 },
      });
    }
    slide.addText(cleanInlineMarkdown(deck.title).text.slice(0, 80), {
      ...baseText,
      x: MARGIN_X, y: 6.99, w: 9.5, h: 0.28,
      fontSize: 9,
      color: dark ? '94A3B8' : COLORS.subtle,
    });
    slide.addText(`${number} / ${totalSlides}`, {
      ...baseText,
      x: W - MARGIN_X - 1.4, y: 6.99, w: 1.4, h: 0.28,
      align: 'right', fontSize: 9.5, bold: true,
      color: dark ? COLORS.lavender : COLORS.subtle,
    });
  };

  let slideNum = 1;

  // Slide 1: Cover Slide
  const cover = deck.addSlide();
  addChrome(cover, slideNum++, true);
  cover.addShape(deck.ShapeType.rect, {
    x: 10.6, y: 0, w: 2.733, h: H,
    fill: { color: '1E1B4B' },
    line: { transparency: 100 },
  });
  cover.addShape(deck.ShapeType.roundRect, {
    x: 11.15, y: 2.4, w: 1.6, h: 1.6, rectRadius: 0.2,
    fill: { color: COLORS.primary, transparency: 15 },
    line: { color: COLORS.lavender, width: 1.5, transparency: 40 },
  });
  cover.addText('AI', {
    ...baseText,
    x: 11.15, y: 2.4, w: 1.6, h: 1.6,
    align: 'center', valign: 'middle',
    fontSize: 38, bold: true, color: 'FFFFFF',
  });
  cover.addShape(deck.ShapeType.rect, {
    x: MARGIN_X, y: 2.05, w: 1.1, h: 0.08,
    fill: { color: COLORS.primary },
    line: { transparency: 100 },
  });
  const titleSize = deck.title.length > 75 ? 30 : deck.title.length > 48 ? 36 : 42;
  cover.addText(deck.title, {
    ...baseText,
    x: MARGIN_X, y: 2.35, w: 9.3, h: 2.4,
    fontSize: titleSize, bold: true, color: 'FFFFFF',
    valign: 'top', fit: 'shrink', lineSpacingMultiple: 1.12,
  });
  const subtitle = cleanInlineMarkdown(
    session.question && session.question !== deck.title ? session.question : 'Structured Research Brief & Key Insights'
  ).text;
  cover.addText(subtitle, {
    ...baseText,
    x: MARGIN_X, y: 4.85, w: 9.1, h: 0.85,
    fontSize: 15, color: 'CBD5E1', fit: 'shrink',
  });
  const dateLabel = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  cover.addText(`Generated by SkillVerse AI  ·  ${dateLabel}`, {
    ...baseText,
    x: MARGIN_X, y: 5.95, w: 8, h: 0.35,
    fontSize: 11, color: COLORS.lavender,
  });

  // Slide 2: Agenda / Table of Contents
  if (hasAgenda) {
    const agenda = deck.addSlide();
    addChrome(agenda, slideNum++);
    agenda.addText('Agenda', {
      ...baseText,
      x: MARGIN_X, y: 0.78, w: CONTENT_W, h: 0.65,
      fontSize: 28, bold: true, color: COLORS.ink,
    });
    agenda.addShape(deck.ShapeType.rect, {
      x: MARGIN_X, y: 1.5, w: 1.0, h: 0.06,
      fill: { color: COLORS.primary },
      line: { transparency: 100 },
    });
    const shown = uniqueHeadings.slice(0, 8);
    const cols = shown.length > 4 ? 2 : 1;
    const colGap = 0.5;
    const cardW = (CONTENT_W - (cols - 1) * colGap) / cols;
    const rowsPerCol = Math.ceil(shown.length / cols);
    const rowH = Math.min(0.95, 4.5 / rowsPerCol);
    shown.forEach((hText, idx) => {
      const col = Math.floor(idx / rowsPerCol);
      const row = idx % rowsPerCol;
      const x = MARGIN_X + col * (cardW + colGap);
      const y = 1.9 + row * (rowH + 0.18);
      agenda.addShape(deck.ShapeType.roundRect, {
        x, y, w: cardW, h: rowH, rectRadius: 0.08,
        fill: { color: COLORS.cardBg },
        line: { color: COLORS.cardBorder, width: 1 },
      });
      agenda.addText(String(idx + 1).padStart(2, '0'), {
        ...baseText,
        x: x + 0.22, y, w: 0.55, h: rowH,
        valign: 'middle', fontSize: 16, bold: true, color: COLORS.primary,
      });
      agenda.addText(hText, {
        ...baseText,
        x: x + 0.78, y: y + 0.08, w: cardW - 0.96, h: rowH - 0.16,
        valign: 'middle', fontSize: 13.5, bold: true, color: COLORS.ink, fit: 'shrink',
      });
    });
  }

  // Content Slides
  for (const { heading, blocks, notes } of sections) {
    const slide = deck.addSlide();
    addChrome(slide, slideNum++);
    if (notes) slide.addNotes(notes);

    slide.addText(heading, {
      ...baseText,
      x: MARGIN_X, y: 0.74, w: CONTENT_W, h: 0.72,
      fontSize: heading.length > 58 ? 22 : 26,
      bold: true, color: COLORS.ink, valign: 'middle', fit: 'shrink',
    });
    slide.addShape(deck.ShapeType.rect, {
      x: MARGIN_X, y: 1.5, w: 0.95, h: 0.055,
      fill: { color: COLORS.primary },
      line: { transparency: 100 },
    });

    const isRefSlide = heading === 'References';
    const bulletBlocks = blocks.filter((b) => b.kind === 'bullet');
    const allShortBullets =
      !isRefSlide &&
      blocks.length === bulletBlocks.length &&
      bulletBlocks.length >= 2 &&
      bulletBlocks.length <= 3 &&
      bulletBlocks.every((b) => b.text.length <= 160);

    if (allShortBullets) {
      const gap = 0.34;
      const cardW = (CONTENT_W - gap * (bulletBlocks.length - 1)) / bulletBlocks.length;
      const accents = [COLORS.primary, COLORS.teal, COLORS.amber];
      bulletBlocks.forEach((b, idx) => {
        const x = MARGIN_X + idx * (cardW + gap);
        const accent = accents[idx % accents.length];
        slide.addShape(deck.ShapeType.roundRect, {
          x, y: 2.05, w: cardW, h: 4.2, rectRadius: 0.1,
          fill: { color: COLORS.cardBg },
          line: { color: COLORS.cardBorder, width: 1 },
        });
        slide.addShape(deck.ShapeType.rect, {
          x: x + 0.02, y: 2.05, w: cardW - 0.04, h: 0.09,
          fill: { color: accent },
          line: { transparency: 100 },
        });
        slide.addText(String(idx + 1).padStart(2, '0'), {
          ...baseText,
          x: x + 0.3, y: 2.38, w: 0.9, h: 0.5,
          fontSize: 22, bold: true, color: accent,
        });
        slide.addText(b.text, {
          ...baseText,
          x: x + 0.3, y: 3.05, w: cardW - 0.6, h: 2.85,
          fontSize: bulletBlocks.length === 2 ? 17 : 15,
          color: COLORS.ink, lineSpacingMultiple: 1.28, fit: 'shrink',
          ...(b.url ? { hyperlink: { url: b.url } } : {}),
        });
      });
      continue;
    }

    let cursorY = 1.88;
    const maxBottomY = 6.7;

    for (const block of blocks) {
      if (cursorY >= maxBottomY - 0.3) break;
      const remainingH = maxBottomY - cursorY;

      if (block.kind === 'table') {
        const tableRows = [
          block.headers.map((h) => ({
            text: h,
            options: { bold: true, color: 'FFFFFF', fill: { color: COLORS.primary }, fontFace: FONT, fontSize: 12, margin: [6, 8, 6, 8], valign: 'middle' },
          })),
          ...block.rows.map((r, rIdx) =>
            r.map((cell) => ({
              text: cell,
              options: {
                color: COLORS.ink,
                fill: { color: rIdx % 2 === 1 ? COLORS.tableStripe : 'FFFFFF' },
                fontFace: FONT, fontSize: 11, margin: [5, 8, 5, 8], valign: 'middle',
              },
            }))
          ),
        ];
        slide.addTable(tableRows, {
          x: MARGIN_X, y: cursorY, w: CONTENT_W,
          border: { pt: 0.75, color: COLORS.cardBorder },
          autoPage: false,
        });
        cursorY += Math.min(remainingH, 0.52 * tableRows.length + 0.25);
        continue;
      }

      if (block.kind === 'code') {
        const boxH = Math.min(remainingH, Math.max(1.2, 0.29 * block.text.split('\n').length + 0.45));
        slide.addShape(deck.ShapeType.roundRect, {
          x: MARGIN_X, y: cursorY, w: CONTENT_W, h: boxH, rectRadius: 0.08,
          fill: { color: COLORS.codeBg },
          line: { color: '334155', width: 1 },
        });
        slide.addText(block.text, {
          x: MARGIN_X + 0.26, y: cursorY + 0.2, w: CONTENT_W - 0.52, h: boxH - 0.4,
          fontFace: MONO, fontSize: 11, color: COLORS.codeText,
          valign: 'top', fit: 'shrink', lineSpacingMultiple: 1.18, margin: 0,
        });
        cursorY += boxH + 0.22;
        continue;
      }

      const isRef = block.kind === 'ref';
      const fontSize = isRef ? 11.5 : 14.5;
      const estLines = Math.max(1, Math.ceil(block.text.length / (isRef ? 110 : 88)));
      const itemH = Math.min(remainingH, Math.max(0.46, estLines * (isRef ? 0.34 : 0.38) + 0.14));

      slide.addText(block.text, {
        ...baseText,
        x: MARGIN_X, y: cursorY, w: CONTENT_W, h: itemH,
        fontSize,
        color: isRef && block.url ? COLORS.primary : COLORS.ink,
        lineSpacingMultiple: 1.22,
        fit: 'shrink',
        valign: 'top',
        bullet: isRef ? false : { type: 'bullet', code: '2022', color: COLORS.primary, indent: 18 },
        ...(block.url ? { hyperlink: { url: block.url } } : {}),
      });
      cursorY += itemH + (isRef ? 0.06 : 0.1);
    }
  }

  // Closing Slide
  const closing = deck.addSlide();
  addChrome(closing, slideNum++, true);
  closing.addShape(deck.ShapeType.rect, {
    x: MARGIN_X, y: 2.85, w: 1.1, h: 0.08,
    fill: { color: COLORS.primary },
    line: { transparency: 100 },
  });
  closing.addText('Thank You', {
    ...baseText,
    x: MARGIN_X, y: 3.15, w: 10, h: 1.0,
    fontSize: 44, bold: true, color: 'FFFFFF',
  });
  closing.addText('Generated with SkillVerse AI Deep Research Studio  ·  Exported as editable 16:9 PPTX', {
    ...baseText,
    x: MARGIN_X, y: 4.25, w: 10, h: 0.45,
    fontSize: 14, color: COLORS.lavender,
  });

  return Buffer.from(await deck.write({ outputType: 'nodebuffer' }));
}
