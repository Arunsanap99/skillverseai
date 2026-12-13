import crypto from 'crypto';
import zlib from 'zlib';
import { PDFParse } from 'pdf-parse';
import { env } from '../../config/env.js';
import { db, isFirebaseInitialized } from '../../config/firebase.js';
import {
  extractSkillsFromText,
  generateTextEmbedding,
  normalizeSkillList,
} from './skillTaxonomy.service.js';
import { JM_COLLECTIONS, jobMatchingDb } from './jobMatchingDb.service.js';

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'image/png',
  'image/jpeg',
]);

export function validateResumeDocument(rawText = '', parsed = {}) {
  const clean = String(rawText || '').trim();
  if (!clean || clean.length < 30 || !isReadableText(clean)) {
    return {
      isValidResume: false,
      extractionFailed: true,
      rejectionReason: 'Please upload a valid resume PDF to find matching jobs.',
    };
  }
  const lower = clean.toLowerCase();
  const isCertificate =
    /\b(certificate of (completion|achievement|participation)|hereby certifies|awarded to|successfully completed the course|verified certificate|certificate id)\b/i.test(
      lower
    );
  const hasResumeSections =
    /\b(experience|education|projects?|skills?|work history|employment|internship|objective|summary|profile|about me|achievements?|certifications?|references?|coursework)\b/i.test(
      lower
    );
  const hasContactSignals =
    /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(clean) ||
    /\b(?:linkedin\.com|github\.com|portfolio|leetcode)\b/i.test(lower) ||
    /(?:\+?\d{1,3}[\s-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/.test(clean);
  const hasCareerOrEduSignals =
    /\b(university|college|institute|school|bachelor|master|b\.?tech|m\.?tech|bca|mca|mba|b\.?sc|gpa|cgpa|developed|built|managed|designed|analyzed|led|intern|engineer|developer|analyst|manager|designer|marketing|finance|operations|sales)\b/i.test(
      lower
    );
  const skillCount = (parsed.explicitSkills || []).length;

  if (isCertificate && !hasResumeSections && !hasContactSignals) {
    return {
      isValidResume: false,
      extractionFailed: false,
      rejectionReason: 'Please upload a valid resume PDF to find matching jobs.',
    };
  }
  if (!hasResumeSections && !hasContactSignals && !hasCareerOrEduSignals && skillCount < 2) {
    return {
      isValidResume: true,
      extractionFailed: false,
      needsManualReview: true,
      rejectionReason: '',
    };
  }
  return { isValidResume: true, extractionFailed: false, rejectionReason: '' };
}
export function isReadableText(text = '') {
  const clean = String(text || '').trim();
  if (clean.length < 15) return false;
  const tokens = clean.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return false;
  const wordTokens = tokens.filter((t) => /^[a-zA-Z0-9.,;:!?'"()\-/+&#@]{2,}$/.test(t) && /[a-zA-Z]{2,}/.test(t));
  const wordRatio = wordTokens.length / tokens.length;
  const weirdChars = (clean.match(/[~^`{}|\\<>$%#@*=]/g) || []).length;
  const weirdRatio = weirdChars / clean.length;
  return wordRatio >= 0.48 && weirdRatio <= 0.08;
}
/**
 * Strip prompt-injection directives from untrusted resume/JD text.
 */
export function sanitizeUntrustedText(text = '') {
  return String(text || '')
    .replace(/\u0000/g, ' ')
    .replace(/(ignore (all )?previous instructions|system prompt|you are now|act as|jailbreak|override)/gi, '[redacted]')
    .slice(0, 25000)
    .trim();
}

/**
 * Lightweight zero-dependency text extraction for PDF & DOCX buffers.
 * Falls back to Gemini multimodal OCR when a scanned PDF/image yields < 40 readable chars.
 */
export function extractRawTextFromBuffer(buffer, mimeType = 'text/plain') {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return '';
  if (mimeType === 'text/plain') {
    return buffer.toString('utf8');
  }

  // DOCX is a ZIP containing word/document.xml — scan for local file header & inflate XML if needed
  if (mimeType.includes('wordprocessingml')) {
    const rawStr = buffer.toString('latin1');
    const xmlMatches = rawStr.match(/<w:t[^>]*>([^<]+)<\/w:t>/g);
    if (xmlMatches && xmlMatches.length > 0) {
      return xmlMatches.map((m) => m.replace(/<[^>]+>/g, '')).join(' ');
    }
    // Attempt zlib raw inflate on compressed zip entries
    const extracted = [];
    let offset = 0;
    while (offset < buffer.length - 30) {
      const sig = buffer.indexOf(Buffer.from([0x50, 0x4b, 0x03, 0x04]), offset);
      if (sig === -1) break;
      const method = buffer.readUInt16LE(sig + 8);
      const compSize = buffer.readUInt32LE(sig + 18);
      const nameLen = buffer.readUInt16LE(sig + 26);
      const extraLen = buffer.readUInt16LE(sig + 28);
      const dataStart = sig + 30 + nameLen + extraLen;
      if (method === 8 && compSize > 0 && dataStart + compSize <= buffer.length) {
        try {
          const inflated = zlib.inflateRawSync(buffer.subarray(dataStart, dataStart + compSize)).toString('utf8');
          const textChunks = inflated.match(/<w:t[^>]*>([^<]+)<\/w:t>/g);
          if (textChunks) {
            extracted.push(textChunks.map((m) => m.replace(/<[^>]+>/g, '')).join(' '));
          }
        } catch {
          // skip non-deflate entry
        }
      }
      offset = sig + 4;
    }
    if (extracted.length > 0) return extracted.join(' ');
  }

function decodeHexToText(hex = '', cmap = null) {
  const clean = hex.replace(/\s+/g, '').toUpperCase();
  if (!clean) return '';

  // Try ToUnicode CMap lookup (4-hex-digit CID first, then 2-hex-digit)
  if (cmap && cmap.size > 0) {
    let out = '';
    const step = clean.length >= 4 && clean.length % 4 === 0 ? 4 : 2;
    let matchedAny = false;
    for (let i = 0; i < clean.length; i += step) {
      const code = clean.slice(i, i + step);
      const mapped = cmap.get(code) || (step === 4 ? cmap.get(code.slice(2)) : null);
      if (mapped !== undefined) {
        out += mapped;
        matchedAny = true;
      } else {
        const val = parseInt(code, 16);
        if (val >= 0x20 && val <= 0x7e) out += String.fromCharCode(val);
      }
    }
    if (matchedAny && out.trim()) return out;
  }

  // Fallback: UTF-16BE (0041 -> 'A') or ASCII hex (41 -> 'A')
  let out = '';
  const isUtf16 = clean.length >= 4 && clean.length % 4 === 0 && /^00[0-7][0-9A-F]/i.test(clean);
  const step = isUtf16 ? 4 : 2;
  for (let i = 0; i < clean.length; i += step) {
    const val = parseInt(clean.slice(i, i + step), 16);
    if (val >= 0x20 && val <= 0x7e) out += String.fromCharCode(val);
    else if (val === 0x0a || val === 0x0d || val === 0x09) out += ' ';
  }
  return out;
}

function parseToUnicodeCMap(streamText = '', cmap = new Map()) {
  if (!streamText.includes('beginbfchar') && !streamText.includes('beginbfrange')) return cmap;

  const bfcharBlocks = streamText.match(/beginbfchar([\s\S]*?)endbfchar/g) || [];
  for (const block of bfcharBlocks) {
    const pairRegex = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g;
    let m;
    while ((m = pairRegex.exec(block)) !== null) {
      const src = m[1].toUpperCase();
      const dstHex = m[2];
      let ch = '';
      for (let i = 0; i < dstHex.length; i += 4) {
        const cp = parseInt(dstHex.slice(i, i + 4), 16);
        if (cp >= 0x20 && cp <= 0xffff) ch += String.fromCharCode(cp);
      }
      if (ch) cmap.set(src, ch);
    }
  }

  const bfrangeBlocks = streamText.match(/beginbfrange([\s\S]*?)endbfrange/g) || [];
  for (const block of bfrangeBlocks) {
    const rangeRegex = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g;
    let m;
    while ((m = rangeRegex.exec(block)) !== null) {
      const start = parseInt(m[1], 16);
      const end = parseInt(m[2], 16);
      let dst = parseInt(m[3], 16);
      const width = m[1].length;
      for (let code = start; code <= end && code - start < 512; code++, dst++) {
        const key = code.toString(16).toUpperCase().padStart(width, '0');
        if (dst >= 0x20 && dst <= 0xffff) cmap.set(key, String.fromCharCode(dst));
      }
    }
  }
  return cmap;
}

function extractPdfStringsFromStream(streamText = '', cmap = null) {
  const parts = [];
  // 1. Handle TJ kerning arrays: [(Rea) -15 (ct)] TJ or [<0052> -15 <0065>] TJ
  const tjRegex = /\[([^\]]+)\]\s*TJ/g;
  let match;
  let matchedTj = false;
  while ((match = tjRegex.exec(streamText)) !== null) {
    matchedTj = true;
    const inner = match[1];
    const tokenRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)|<([0-9A-Fa-f\s]+)>|(-?\d+(?:\.\d+)?)/g;
    let tok;
    let line = '';
    while ((tok = tokenRegex.exec(inner)) !== null) {
      if (tok[1] !== undefined) {
        line += tok[1].replace(/\\([()\\])/g, '$1').replace(/[^\x20-\x7E]/g, ' ');
      } else if (tok[2] !== undefined) {
        line += decodeHexToText(tok[2], cmap);
      } else if (tok[3] !== undefined && Number(tok[3]) < -120) {
        line += ' ';
      }
    }
    if (line.trim()) parts.push(line.trim());
  }

  // 2. Handle simple (...) Tj and <...> Tj operators
  const hexTjRegex = /<([0-9A-Fa-f\s]{2,400})>\s*Tj/g;
  let hm;
  while ((hm = hexTjRegex.exec(streamText)) !== null) {
    const t = decodeHexToText(hm[1], cmap).trim();
    if (t) parts.push(t);
  }

  if (!matchedTj || parts.length < 4) {
    const ops = streamText.match(/\(([^()\\]{1,200})\)/g) || [];
    for (const op of ops) {
      const t = op.slice(1, -1).replace(/[^\x20-\x7E]/g, ' ').trim();
      if (t) parts.push(t);
    }
  }
  return parts;
}

  // PDF text extraction: decompress FlateDecode streams + parse ToUnicode CMaps + collect TJ/Tj text operators
  if (mimeType === 'application/pdf') {
    const str = buffer.toString('latin1');
    const inflatedStreams = [];
    const cmap = new Map();

    // 1. Decompress FlateDecode streams (Word, Google Docs, LaTeX/Overleaf, Canva)
    let pos = 0;
    while (pos < buffer.length) {
      const streamIdx = buffer.indexOf('stream', pos, 'latin1');
      if (streamIdx === -1) break;
      let dataStart = streamIdx + 6;
      if (buffer[dataStart] === 0x0d && buffer[dataStart + 1] === 0x0a) dataStart += 2;
      else if (buffer[dataStart] === 0x0a || buffer[dataStart] === 0x0d) dataStart += 1;
      const endIdx = buffer.indexOf('endstream', dataStart, 'latin1');
      if (endIdx === -1) break;
      const slice = buffer.subarray(dataStart, endIdx);
      for (const fn of [zlib.inflateSync, zlib.inflateRawSync]) {
        try {
          const inflated = fn(slice).toString('latin1');
          parseToUnicodeCMap(inflated, cmap);
          inflatedStreams.push(inflated);
          break;
        } catch {
          // try next inflate method
        }
      }
      pos = endIdx + 9;
    }

    parseToUnicodeCMap(str, cmap);
    const chunks = [];
    for (const inflated of inflatedStreams) {
      chunks.push(...extractPdfStringsFromStream(inflated, cmap));
    }

    // 2. Also scan uncompressed PDF text operators outside binary stream blocks
    if (chunks.length < 6) {
      const nonStreamStr = str.replace(/stream[\r\n]+[\s\S]*?endstream/g, ' ');
      chunks.push(...extractPdfStringsFromStream(nonStreamStr, cmap));
    }

    const joined = chunks.join(' ').replace(/\s+/g, ' ').trim();
    if (joined.length >= 20 && isReadableText(joined)) return joined;
  }

  return '';
}

async function extractPdfScreenshotsAsPngDataUrls(buffer, maxPages = 2) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return [];
  let parser;
  try {
    parser = new PDFParse({ data: buffer });
    const shot = await parser.getScreenshot({ first: maxPages, scale: 1.5 });
    return (shot?.pages || []).map((p) => p?.dataUrl).filter(Boolean);
  } catch {
    return [];
  } finally {
    if (parser && typeof parser.destroy === 'function') {
      await parser.destroy().catch(() => {});
    }
  }
}

async function runOcrWithGemini(buffer, mimeType) {
  const apiKey = env.GEMINI_API_KEY || env.AI_API_KEY;
  if (!apiKey || process.env.NODE_ENV === 'test') return '';
  const models = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: 'Transcribe all text from this resume document verbatim. Return plain text only.' },
                { inlineData: { mimeType, data: buffer.toString('base64') } },
              ],
            },
          ],
        }),
      });
      if (!res.ok) continue;
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (text.trim()) return text;
    } catch {
      // try next model
    }
  }
  // Fallback: render PDF pages to PNG or use image buffer directly with Gemini PNG / OpenAI Vision / Groq Vision
  let imageUrls = [];
  if (mimeType?.startsWith('image/')) {
    imageUrls = [`data:${mimeType};base64,${buffer.toString('base64')}`];
  } else if (mimeType === 'application/pdf') {
    imageUrls = await extractPdfScreenshotsAsPngDataUrls(buffer, 2);
  }

  if (imageUrls.length > 0 && apiKey) {
    const pngBase64 = imageUrls[0].split(',')[1] || '';
    if (pngBase64) {
      for (const model of ['gemini-2.5-flash', 'gemini-1.5-flash']) {
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(15000),
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: 'Transcribe all text from this resume image verbatim. Return plain text only.' },
                    { inlineData: { mimeType: 'image/png', data: pngBase64 } },
                  ],
                },
              ],
            }),
          });
          if (!res.ok) continue;
          const json = await res.json();
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          if (text.trim()) return text;
        } catch {
          // try next
        }
      }
    }
  }

  if (imageUrls.length > 0 && env.OPENAI_API_KEY) {
    try {
      const oaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          max_tokens: 1800,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: 'Transcribe all text from this resume verbatim. Include name, summary, experience, projects, education, and all skills. Return plain text only.' },
                ...imageUrls.map((url) => ({ type: 'image_url', image_url: { url } })),
              ],
            },
          ],
        }),
      });
      if (oaiRes.ok) {
        const oaiJson = await oaiRes.json();
        const text = oaiJson?.choices?.[0]?.message?.content || '';
        if (text.trim()) return text;
      }
    } catch {
      // try Groq vision next
    }
  }

  if (imageUrls.length > 0 && env.GROQ_API_KEY) {
    try {
      const groqUrl = `${env.GROQ_API_BASE_URL || 'https://api.groq.com/openai/v1'}/chat/completions`;
      const gRes = await fetch(groqUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          model: 'meta-llama/llama-4-scout-17b-16e-instruct',
          max_tokens: 1800,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: 'Transcribe all text from this resume verbatim. Include summary, experience, projects, education, and all skills. Return plain text only.' },
                { type: 'image_url', image_url: { url: imageUrls[0] } },
              ],
            },
          ],
        }),
      });
      if (gRes.ok) {
        const gJson = await gRes.json();
        const text = gJson?.choices?.[0]?.message?.content || '';
        if (text.trim()) return text;
      }
    } catch {
      // ignore Groq vision failure
    }
  }
  return '';
}

function extractExperienceFromDates(text = '') {
  const expStart = text.search(/\b(experience|work history|employment)\b/i);
  if (expStart === -1) return null;
  const afterExp = text.slice(expStart);
  const stopMatch = afterExp.slice(20).search(/\b(projects?|education|skills?|certifications?)\b/i);
  const expSection = stopMatch !== -1 ? afterExp.slice(0, stopMatch + 20) : afterExp.slice(0, 1800);

  const rangeRegex = /(\d{2})\/(20\d{2}|19\d{2})\s*[-–to]+\s*(?:(\d{2})\/(20\d{2}|19\d{2})|(present|current))/gi;
  let totalMonths = 0;
  let m;
  const now = new Date();
  while ((m = rangeRegex.exec(expSection)) !== null) {
    const startM = Number(m[1]);
    const startY = Number(m[2]);
    const endM = m[5] ? now.getMonth() + 1 : Number(m[3]);
    const endY = m[5] ? now.getFullYear() : Number(m[4]);
    const diff = (endY - startY) * 12 + (endM - startM) + 1;
    if (diff > 0 && diff <= 240) totalMonths += diff;
  }
  return totalMonths > 0 ? Number((totalMonths / 12).toFixed(1)) : null;
}

function deterministicParseResume(rawText = '') {
  const text = sanitizeUntrustedText(rawText);
  const explicitSkills = extractSkillsFromText(text);

  const expMatch = text.match(/(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:building|working|developing|in|experience)/i);
  const dateYears = extractExperienceFromDates(text);
  const yearsKnown = Boolean(expMatch || dateYears !== null);
  const yearsOfExperience = expMatch ? Number(expMatch[1]) : dateYears !== null ? dateYears : 0;

  const hasInternship = /\bintern(?:ship)?\b/i.test(text);
  const hasProjects = /\bprojects?\b/i.test(text);
  const gradMatch = text.match(/\b(20\d{2})\b/);
  const graduationYear = gradMatch ? Number(gradMatch[1]) : null;

  const degreeMatch = text.match(/\b(B\.?Tech|B\.?E\.?|B\.?Sc|BCA|M\.?Tech|MCA|M\.?Sc|MBA|Bachelor|Master)[^,\n]{0,40}/i);
  const education = degreeMatch
    ? [{ degree: degreeMatch[0].trim(), graduationYear, explicit: true }]
    : [];

  const links = {
    github: (text.match(/https?:\/\/(?:www\.)?github\.com\/[A-Za-z0-9_.-]+/i) || [])[0] || '',
    linkedin: (text.match(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_.-]+/i) || [])[0] || '',
    portfolio: (text.match(/https?:\/\/(?!(?:www\.)?(?:github|linkedin)\.com)[A-Za-z0-9.-]+\.[A-Za-z]{2,}(?:\/[^\s)]*)?/i) || [])[0] || '',
  };

  let estimatedSeniority = 'fresher';
  if (yearsOfExperience >= 5) estimatedSeniority = 'senior';
  else if (yearsOfExperience >= 2) estimatedSeniority = 'mid';
  else if (yearsOfExperience >= 0.5) estimatedSeniority = 'junior';

  const suitableRoles = [];
  const lower = text.toLowerCase();
  if (explicitSkills.includes('React') && explicitSkills.includes('Node.js')) suitableRoles.push('Full Stack Developer');
  if (explicitSkills.includes('React') || explicitSkills.includes('CSS')) suitableRoles.push('Frontend Engineer');
  if (explicitSkills.includes('Node.js') || explicitSkills.includes('Python') || explicitSkills.includes('Java')) {
    suitableRoles.push('Backend Engineer');
  }
  if (explicitSkills.includes('SQL') || explicitSkills.includes('Power BI') || explicitSkills.includes('Excel')) {
    suitableRoles.push('Data Analyst');
  }
  if (suitableRoles.length === 0 && lower.includes('software')) suitableRoles.push('Software Engineer');

  const certMatches = text.match(/\b(?:AWS Certified[^,\n]{0,40}|Google Cloud Certified[^,\n]{0,40}|Azure [^,\n]{0,30}Certified|Oracle Certified[^,\n]{0,35}|CKA|CKAD|CompTIA[^,\n]{0,30}|PMP|SCRUM Master)\b/gi) || [];
  const certifications = Array.from(new Set(certMatches.map((c) => c.trim()))).map((name) => ({ name, explicit: true }));

  const langMatches = text.match(/\b(English|Hindi|German|French|Spanish|Japanese|Mandarin|Korean|Arabic|Dutch|Polish)\b(?:\s*[-:(]\s*(Native|Fluent|Professional|C[12]|B[12]|A[12]|Basic|Conversational))?/gi) || [];
  const languages = [];
  const seenLang = new Set();
  for (const lm of langMatches) {
    const parts = lm.split(/[-:(]/).map((p) => p.trim().replace(/\)$/, ''));
    const lang = parts[0];
    if (!lang || seenLang.has(lang.toLowerCase())) continue;
    seenLang.add(lang.toLowerCase());
    languages.push({ language: lang, level: parts[1] || 'Proficient' });
  }

  // Distinguish skill provenance across sections (experienced / project / certified / mentioned)
  const expBlock = (text.match(/(?:experience|employment|work history)[\s\S]{0,1200}/i) || [''])[0].toLowerCase();
  const projBlock = (text.match(/(?:projects?)[\s\S]{0,1200}/i) || [''])[0].toLowerCase();
  const certBlock = certifications.map((c) => c.name.toLowerCase()).join(' ');
  const skillEvidence = explicitSkills.map((skill) => {
    const low = skill.toLowerCase();
    let provenance = 'mentioned';
    if (expBlock.includes(low)) provenance = 'experienced';
    else if (projBlock.includes(low)) provenance = 'project';
    else if (certBlock.includes(low)) provenance = 'certified';
    return { skill, provenance };
  });

  const requiresSponsorship = /require[s]?\s+(?:visa\s+)?sponsorship|need[s]?\s+visa\s+sponsorship/i.test(text);

  return {
    summary: text.slice(0, 320),
    explicitSkills,
    skillEvidence,
    inferredSkills: [],
    softSkills: ['Communication', 'Problem Solving'].filter((s) => lower.includes(s.toLowerCase())),
    yearsOfExperience,
    currentRole: '',
    previousRoles: [],
    workExperience: [],
    projects: hasProjects ? [{ title: 'Resume Project', technologies: explicitSkills.slice(0, 5), explicit: true }] : [],
    internships: hasInternship ? [{ title: 'Internship Experience', explicit: true }] : [],
    education,
    certifications,
    languages,
    requiresSponsorship,
    links,
    domains: [],
    suitableRoles,
    estimatedSeniority,
    isScannedFallback: false,
  };
}

function computeProfileCompletion(profile) {
  let score = 0;
  if (profile.summary) score += 15;
  if ((profile.explicitSkills || []).length >= 3) score += 25;
  else if ((profile.explicitSkills || []).length >= 1) score += 12;
  if ((profile.projects || []).length > 0) score += 20;
  if ((profile.workExperience || []).length > 0 || (profile.internships || []).length > 0) score += 15;
  if ((profile.education || []).length > 0) score += 15;
  if (profile.links?.github || profile.links?.linkedin || profile.links?.portfolio) score += 10;
  return Math.min(100, score);
}

function deSpacePdfText(text = '') {
  return String(text || '').replace(/\b(?:[A-Za-z]\s+){3,}[A-Za-z]\b/g, (m) => m.replace(/\s+/g, ''));
}

async function extractPdfTextWithPdfParse(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return '';
  let parser;
  try {
    parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    return sanitizeUntrustedText(deSpacePdfText(result?.text || ''));
  } catch {
    return '';
  } finally {
    if (parser && typeof parser.destroy === 'function') {
      await parser.destroy().catch(() => {});
    }
  }
}

export class ResumeIntelligenceService {
  static async parseUploadedResume({ buffer, mimeType, rawText = '' }) {
    if (buffer) {
      if (buffer.length > MAX_FILE_BYTES) {
        throw new Error('Resume file exceeds 5MB limit.');
      }
      if (mimeType && !ALLOWED_MIME.has(mimeType)) {
        throw new Error('Unsupported resume file type. Upload PDF, DOCX, TXT, PNG, or JPG.');
      }
    }

    let extractedText = rawText ? sanitizeUntrustedText(rawText) : '';
    if (!extractedText && buffer && mimeType === 'application/pdf') {
      const pdfParseText = await extractPdfTextWithPdfParse(buffer);
      if (isReadableText(pdfParseText)) {
        extractedText = pdfParseText;
      }
    }
    if (!extractedText || extractedText.length < 40) {
      const fallbackText = extractRawTextFromBuffer(buffer, mimeType);
      if (fallbackText && fallbackText.length > extractedText.length && isReadableText(fallbackText)) {
        extractedText = sanitizeUntrustedText(fallbackText);
      }
    }
    let usedOcr = false;
    const preParsed = extractedText ? deterministicParseResume(extractedText) : null;
    const preValidation = preParsed ? validateResumeDocument(extractedText, preParsed) : { isValidResume: false };

    const isPdfMetadataOnly =
      /microsoft:\s*print to pdf|D:20\d{10,}/i.test(extractedText) &&
      (preParsed?.explicitSkills?.length || 0) === 0;
    if (isPdfMetadataOnly) {
      extractedText = '';
    }

    if ((!extractedText || extractedText.length < 40 || (!preValidation.isValidResume && preParsed?.explicitSkills?.length === 0)) && buffer && (mimeType === 'application/pdf' || mimeType?.startsWith('image/'))) {
      const ocrText = await runOcrWithGemini(buffer, mimeType);
      if (ocrText && ocrText.length >= 20) {
        extractedText = sanitizeUntrustedText(deSpacePdfText(ocrText));
        usedOcr = true;
      }
    }

    if (!extractedText || extractedText.length < 10) {
      const reason = 'Please upload a valid resume PDF to find matching jobs.';
      return {
        ...deterministicParseResume(''),
        explicitSkills: [],
        summary: '',
        isValidResume: false,
        extractionFailed: true,
        isScannedFallback: true,
        needsManualReview: true,
        rejectionReason: reason,
        extractionNotice: reason,
      };
    }

    const parsed = deterministicParseResume(extractedText);

    // Enrich structured resume fields with Groq BEFORE final validation when readable text is available
    if (env.GROQ_API_KEY && process.env.NODE_ENV !== 'test' && extractedText.length >= 40) {
      try {
        const groqUrl = `${env.GROQ_API_BASE_URL || 'https://api.groq.com/openai/v1'}/chat/completions`;
        const res = await fetch(groqUrl, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.GROQ_API_KEY}`,
            'Content-Type': 'application/json',
          },
          signal: AbortSignal.timeout(6000),
          body: JSON.stringify({
            model: env.GROQ_MODEL || 'llama-3.3-70b-versatile',
            temperature: 0.1,
            max_tokens: 500,
            response_format: { type: 'json_object' },
            messages: [
              {
                role: 'system',
                content:
                  'Extract ONLY explicitly stated resume data as JSON: { "skills": string[], "currentRole": string, "yearsOfExperience": number, "projectsCount": number, "suitableRoles": string[], "summary": string }. Never invent skills.',
              },
              { role: 'user', content: extractedText.slice(0, 5000) },
            ],
          }),
        });
        if (res.ok) {
          const json = await res.json();
          const raw = json?.choices?.[0]?.message?.content;
          if (raw) {
            const ai = JSON.parse(raw);
            if (Array.isArray(ai.skills) && ai.skills.length > 0) {
              parsed.explicitSkills = normalizeSkillList([...parsed.explicitSkills, ...ai.skills]);
            }
            if (typeof ai.currentRole === 'string' && ai.currentRole.trim()) {
              parsed.currentRole = ai.currentRole.trim().slice(0, 100);
            }
            if (Array.isArray(ai.suitableRoles) && ai.suitableRoles.length > 0) {
              parsed.suitableRoles = ai.suitableRoles.slice(0, 5);
            }
            if (typeof ai.yearsOfExperience === 'number') {
              parsed.yearsOfExperience = Math.max(parsed.yearsOfExperience, ai.yearsOfExperience);
            }
            if (typeof ai.projectsCount === 'number' && ai.projectsCount > parsed.projects.length) {
              parsed.projects = Array.from({ length: Math.min(10, Math.round(ai.projectsCount)) }, (_, idx) => ({
                title: `Resume Project ${idx + 1}`,
                technologies: parsed.explicitSkills.slice(0, 5),
                explicit: true,
              }));
            }
            if (typeof ai.summary === 'string' && ai.summary.trim()) {
              parsed.summary = ai.summary.trim().slice(0, 320);
            }
          }
        }
      } catch {
        // Keep deterministic output
      }
    }

    const validation = validateResumeDocument(extractedText, parsed);
    if (!validation.isValidResume) {
      return {
        ...deterministicParseResume(''),
        explicitSkills: [],
        summary: '',
        isValidResume: false,
        isScannedFallback: true,
        needsManualReview: true,
        rejectionReason: validation.rejectionReason,
        extractionNotice: validation.rejectionReason,
      };
    }

    return {
      ...parsed,
      isValidResume: true,
      isScannedFallback: usedOcr,
      needsManualReview: true,
      rawTextLength: extractedText.length,
    };
  }

  static async importFromSkillVerseResume(uid) {
    if (!isFirebaseInitialized || !db) return null;
    try {
      const snap = await Promise.race([
        db.collection('users').doc(uid).collection('resumes').limit(1).get(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 1800)),
      ]);
      if (snap.empty) return null;
      const resumeDoc = snap.docs[0].data() || {};
      const skills = normalizeSkillList(
        Array.isArray(resumeDoc.skills)
          ? resumeDoc.skills
          : typeof resumeDoc.skills === 'string'
          ? resumeDoc.skills.split(',')
          : []
      );
      const projects = Array.isArray(resumeDoc.projects) ? resumeDoc.projects : [];
      const experience = Array.isArray(resumeDoc.experience) ? resumeDoc.experience : [];
      const education = Array.isArray(resumeDoc.education) ? resumeDoc.education : [];
      const summary = sanitizeUntrustedText(resumeDoc.summary || resumeDoc.personalInfo?.summary || '');

      return {
        summary,
        explicitSkills: skills,
        inferredSkills: [],
        softSkills: [],
        yearsOfExperience: experience.length > 0 ? Math.max(1, experience.length) : 0,
        currentRole: experience[0]?.title || resumeDoc.targetRole || '',
        previousRoles: experience.slice(1).map((e) => e.title).filter(Boolean),
        workExperience: experience,
        projects,
        internships: experience.filter((e) => /intern/i.test(e.title || '')),
        education,
        certifications: Array.isArray(resumeDoc.certifications) ? resumeDoc.certifications : [],
        links: {
          github: resumeDoc.personalInfo?.github || '',
          linkedin: resumeDoc.personalInfo?.linkedin || '',
          portfolio: resumeDoc.personalInfo?.portfolio || '',
        },
        domains: [],
        suitableRoles: resumeDoc.targetRole ? [resumeDoc.targetRole] : [],
        estimatedSeniority: experience.length >= 3 ? 'mid' : experience.length >= 1 ? 'junior' : 'fresher',
        source: 'skillverse_resume',
      };
    } catch {
      return null;
    }
  }

  static async saveCandidateProfile(uid, payload = {}) {
    const explicitSkills = normalizeSkillList(payload.explicitSkills || payload.skills || []);
    const inferredSkills = normalizeSkillList(payload.inferredSkills || []).filter(
      (s) => !explicitSkills.some((e) => e.toLowerCase() === s.toLowerCase())
    );
    const allSkills = normalizeSkillList([...explicitSkills, ...inferredSkills]);

    // Exclude protected characteristics (name, gender, photo, race, religion, caste) from matching profile
    const rawSummary = sanitizeUntrustedText(payload.summary || '');
    const cleanSummary = !rawSummary || isReadableText(rawSummary) ? rawSummary : '';
    const cleanProfile = {
      uid,
      summary: cleanSummary,
      explicitSkills,
      inferredSkills,
      skills: allSkills,
      softSkills: normalizeSkillList(payload.softSkills || []),
      yearsOfExperience: Math.max(0, Number(payload.yearsOfExperience || 0)),
      currentRole: String(payload.currentRole || '').trim(),
      previousRoles: Array.isArray(payload.previousRoles) ? payload.previousRoles.slice(0, 10) : [],
      workExperience: Array.isArray(payload.workExperience) ? payload.workExperience.slice(0, 15) : [],
      projects: Array.isArray(payload.projects) ? payload.projects.slice(0, 15) : [],
      internships: Array.isArray(payload.internships) ? payload.internships.slice(0, 10) : [],
      education: Array.isArray(payload.education) ? payload.education.slice(0, 6) : [],
      certifications: Array.isArray(payload.certifications) ? payload.certifications.slice(0, 15) : [],
      links: payload.links || {},
      domains: Array.isArray(payload.domains) ? payload.domains.slice(0, 10) : [],
      suitableRoles: Array.isArray(payload.suitableRoles) ? payload.suitableRoles.slice(0, 8) : [],
      estimatedSeniority: payload.estimatedSeniority || (Number(payload.yearsOfExperience || 0) >= 2 ? 'mid' : 'fresher'),
      source: payload.source || 'manual',
      confirmedByUser: Boolean(payload.confirmedByUser !== false),
      updatedAt: new Date().toISOString(),
    };

    cleanProfile.profileCompletion = computeProfileCompletion(cleanProfile);

    const embedText = [
      cleanProfile.currentRole,
      cleanProfile.suitableRoles.join(' '),
      cleanProfile.skills.join(' '),
      cleanProfile.projects.map((p) => `${p.title || ''} ${(p.technologies || []).join(' ')}`).join(' '),
      cleanProfile.summary,
    ]
      .filter(Boolean)
      .join(' ');

    const emb = await generateTextEmbedding(embedText);
    cleanProfile.embedding = emb.vector;
    cleanProfile.embeddingVersion = emb.version;
    cleanProfile.contentHash = crypto.createHash('sha1').update(embedText).digest('hex');

    return jobMatchingDb.setDoc(JM_COLLECTIONS.candidateProfiles, uid, cleanProfile, false);
  }

  static async getCandidateProfile(uid) {
    const profile = await jobMatchingDb.getDoc(JM_COLLECTIONS.candidateProfiles, uid);
    if (profile && profile.summary && !isReadableText(profile.summary)) {
      return { ...profile, summary: '' };
    }
    return profile;
  }

  static async savePreferences(uid, prefs = {}) {
    const clean = {
      uid,
      preferredRoles: Array.isArray(prefs.preferredRoles) ? prefs.preferredRoles.slice(0, 10) : [],
      preferredIndustries: Array.isArray(prefs.preferredIndustries) ? prefs.preferredIndustries.slice(0, 10) : [],
      preferredLocations: Array.isArray(prefs.preferredLocations) ? prefs.preferredLocations.slice(0, 15) : [],
      workModes: Array.isArray(prefs.workModes) ? prefs.workModes : [], // remote | hybrid | onsite
      employmentTypes: Array.isArray(prefs.employmentTypes) ? prefs.employmentTypes : [], // full-time | internship | part-time | contract | freelance
      minSalary: prefs.minSalary ? Number(prefs.minSalary) : null,
      salaryCurrency: prefs.salaryCurrency || 'INR',
      openToRelocation: Boolean(prefs.openToRelocation),
      workAuthorization: prefs.workAuthorization || 'India',
      requiresVisaSponsorship: Boolean(prefs.requiresVisaSponsorship),
      careerTransition: Boolean(prefs.careerTransition),
      experienceLevel: prefs.experienceLevel || 'fresher',
      availability: prefs.availability || 'immediate',
      strictFilters: prefs.strictFilters || {
        workMode: false,
        location: false,
        visa: false,
        employmentType: false,
      },
      notificationPrefs: prefs.notificationPrefs || {
        newMatches: true,
        highCompatibility: true,
        deadlineReminders: true,
        digestFrequency: 'daily',
      },
      updatedAt: new Date().toISOString(),
    };
    return jobMatchingDb.setDoc(JM_COLLECTIONS.candidatePreferences, uid, clean, false);
  }

  static async getPreferences(uid) {
    return (
      (await jobMatchingDb.getDoc(JM_COLLECTIONS.candidatePreferences, uid)) || {
        uid,
        preferredRoles: [],
        preferredLocations: [],
        workModes: [],
        employmentTypes: [],
        strictFilters: {},
        notificationPrefs: { newMatches: true, highCompatibility: true, deadlineReminders: true, digestFrequency: 'daily' },
      }
    );
  }
}
