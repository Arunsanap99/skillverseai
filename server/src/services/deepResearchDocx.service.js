import zlib from 'zlib';

function xmlEscape(str = '') {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i += 1) {
    c = (c >>> 8) ^ CRC_TABLE[(c ^ buf[i]) & 0xff];
  }
  return (c ^ -1) >>> 0;
}

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i += 1) {
  let c = i;
  for (let j = 0; j < 8; j += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function buildZip(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.name, 'utf-8');
    const dataBuf = Buffer.isBuffer(file.data) ? file.data : Buffer.from(file.data, 'utf-8');
    const compressed = zlib.deflateRawSync(dataBuf);
    const crc = crc32(dataBuf);

    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(dataBuf.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    nameBuf.copy(local, 30);

    localParts.push(local, compressed);

    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(dataBuf.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    nameBuf.copy(central, 46);
    centralParts.push(central);

    offset += local.length + compressed.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, end]);
}

function paragraphXml(text, { bold = false, sizeHalfPt = 21, color = '111827', spaceAfter = 100, indent = 0 } = {}) {
  const clean = xmlEscape(String(text || '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1'));
  return `<w:p><w:pPr><w:spacing w:after="${spaceAfter}"/>${indent ? `<w:ind w:left="${indent}"/>` : ''}</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Segoe UI" w:hAnsi="Segoe UI" w:cs="Nirmala UI"/>${bold ? '<w:b/>' : ''}<w:color w:val="${color}"/><w:sz w:val="${sizeHalfPt}"/><w:szCs w:val="${sizeHalfPt}"/></w:rPr><w:t xml:space="preserve">${clean}</w:t></w:r></w:p>`;
}

/**
 * Generates a valid A4 OOXML .docx buffer with SkillVerse branding,
 * headings, bullet points, Unicode font metadata, and references (zero external deps).
 */
export function buildResearchDocxBuffer(session) {
  const title = session.title || session.question || 'Deep Research Report';
  const sources = Array.isArray(session.sources) && session.sources.length ? session.sources : session.externalCitations || [];
  const paragraphs = [];

  paragraphs.push(paragraphXml('SkillVerse AI • Deep Research Studio', { bold: true, sizeHalfPt: 18, color: '6D4AFF', spaceAfter: 60 }));
  paragraphs.push(paragraphXml(title, { bold: true, sizeHalfPt: 34, color: '0F172A', spaceAfter: 80 }));
  paragraphs.push(paragraphXml(`Mode: ${String(session.mode || 'deep').toUpperCase()}  •  Language: ${session.language || 'english'}  •  Sources: ${sources.length}  •  Generated: ${new Date(session.completedAt || session.createdAt || Date.now()).toLocaleDateString()}`, { sizeHalfPt: 17, color: '64748B', spaceAfter: 200 }));

  const lines = String(session.report || '').replace(/\r\n/g, '\n').split('\n');
  for (const raw of lines) {
    const t = raw.trim();
    if (!t) continue;
    const h = t.match(/^(#{1,4})\s+(.+)$/);
    if (h) {
      const lvl = h[1].length;
      paragraphs.push(paragraphXml(h[2], { bold: true, sizeHalfPt: lvl === 1 ? 28 : lvl === 2 ? 24 : 21, color: lvl <= 2 ? '312E81' : '1E293B', spaceAfter: 90 }));
      continue;
    }
    if (/^[-*+]\s+/.test(t)) {
      paragraphs.push(paragraphXml(`• ${t.replace(/^[-*+]\s+/, '')}`, { sizeHalfPt: 20, indent: 280, spaceAfter: 60 }));
      continue;
    }
    if (/^\|[\s:-]+(\|[\s:-]+)+\|$/.test(t)) continue;
    paragraphs.push(paragraphXml(t.replace(/^>\s?/, ''), { sizeHalfPt: 20, spaceAfter: 90 }));
  }

  if (sources.length) {
    paragraphs.push(paragraphXml('Verified References', { bold: true, sizeHalfPt: 24, color: '312E81', spaceAfter: 90 }));
    sources.forEach((s) => {
      paragraphs.push(paragraphXml(`[${s.citationNumber}] ${s.title} — ${s.provider || s.domain || ''}${s.year ? ` (${s.year})` : ''}${s.doi ? ` • DOI: ${s.doi}` : ''} — ${s.url}`, { sizeHalfPt: 17, color: '334155', indent: 200, spaceAfter: 50 }));
    });
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paragraphs.join('\n    ')}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1008" w:right="936" w:bottom="1008" w:left="936"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  return buildZip([
    { name: '[Content_Types].xml', data: contentTypes },
    { name: '_rels/.rels', data: rels },
    { name: 'word/document.xml', data: documentXml },
  ]);
}
