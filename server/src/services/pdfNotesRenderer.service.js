import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';
import { PDFDocument } from 'pdf-lib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '../../..');

function escapeHtml(str = '') {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sanitizeMermaid(raw = '') {
  return String(raw || '')
    .replace(/\r\n/g, '\n')
    .trim()
    .replace(/([A-Za-z0-9_]+)\[([^\]"\n]+)\]/g, (_, id, label) =>
      /[():/<>=,+*&]/.test(label) ? `${id}["${label.replace(/"/g, "'")}"]` : `${id}[${label}]`
    )
    .replace(/([A-Za-z0-9_]+)\{([^}"\n]+)\}/g, (_, id, label) =>
      /[():/<>=,+*&]/.test(label) ? `${id}{"${label.replace(/"/g, "'")}"}` : `${id}{${label}}`
    );
}

function formatInline(raw = '') {
  const mathTokens = [];
  let pre = String(raw || '').replace(/\$([^$\n]+)\$/g, (_, tex) => {
    const idx = mathTokens.length;
    mathTokens.push(tex);
    return `@@MATH_${idx}@@`;
  });
  let s = escapeHtml(pre);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
  s = s.replace(/==([^=]+)==/g, '<mark>$1</mark>');
  s = s.replace(/@@MATH_(\d+)@@/g, (_, idx) => {
    const tex = mathTokens[Number(idx)] || '';
    return `<span class="katex-inline" data-tex="${escapeHtml(tex)}">${escapeHtml(tex)}</span>`;
  });
  return s;
}

function markdownToPdfHtml(raw = '', fallbackTitle = 'Study Notes') {
  const txt = String(raw || '').replace(/\r\n/g, '\n').trim();
  if (!txt) return `<h1>${escapeHtml(fallbackTitle)}</h1><p>No content.</p>`;

  const lines = txt.split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) { i += 1; continue; }

    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim().toLowerCase();
      const buf = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        buf.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      const code = buf.join('\n');
      if (lang === 'mermaid') {
        out.push(`<div class="mermaid-wrap"><div class="mermaid">${escapeHtml(sanitizeMermaid(code))}</div></div>`);
      } else {
        out.push(`<pre class="code-block"><code>${escapeHtml(code)}</code></pre>`);
      }
      continue;
    }

    if (trimmed.startsWith('$$')) {
      if (trimmed.length > 4 && trimmed.endsWith('$$')) {
        const tex = trimmed.slice(2, -2).trim();
        out.push(`<div class="katex-block" data-tex="${escapeHtml(tex)}">${escapeHtml(tex)}</div>`);
        i += 1;
        continue;
      }
      const buf = [trimmed.slice(2)];
      i += 1;
      while (i < lines.length && !lines[i].trim().endsWith('$$')) {
        buf.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) {
        buf.push(lines[i].trim().slice(0, -2));
        i += 1;
      }
      const tex = buf.join(' ').trim();
      out.push(`<div class="katex-block" data-tex="${escapeHtml(tex)}">${escapeHtml(tex)}</div>`);
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      out.push('<hr style="border:none;border-top:1px solid #CBD5E1;margin:10px 0;" />');
      i += 1;
      continue;
    }

    const hMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (hMatch) {
      const lvl = Math.min(4, hMatch[1].length);
      out.push(`<h${lvl}>${formatInline(hMatch[2])}</h${lvl}>`);
      i += 1;
      continue;
    }

    // Table
    if (trimmed.startsWith('|') && trimmed.endsWith('|') && i + 1 < lines.length && /^\|[\s:-]+(\|[\s:-]+)+\|$/.test(lines[i + 1].trim())) {
      const headers = trimmed.slice(1, -1).split('|').map((c) => c.trim());
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        rows.push(lines[i].trim().slice(1, -1).split('|').map((c) => c.trim()));
        i += 1;
      }
      out.push(`<table><thead><tr>${headers.map((h) => `<th>${formatInline(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${formatInline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
      continue;
    }

    // Callout blockquote
    if (trimmed.startsWith('>')) {
      const bq = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        bq.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      out.push(`<div class="callout">${bq.map((l) => `<p>${formatInline(l)}</p>`).join('')}</div>`);
      continue;
    }

    // Bullet / task list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        const item = lines[i].trim().replace(/^[-*+]\s+/, '').replace(/^\[[ xX]\]\s+/, '');
        items.push(`<li>${formatInline(item)}</li>`);
        i += 1;
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Numbered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<li>${formatInline(lines[i].trim().replace(/^\d+\.\s+/, ''))}</li>`);
        i += 1;
      }
      out.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Paragraph
    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,6}\s|```|\$\$|>|[-*+]\s|\d+\.\s|\|)/.test(lines[i].trim())
    ) {
      pLines.push(lines[i].trim());
      i += 1;
    }
    out.push(`<p>${formatInline(pLines.join(' '))}</p>`);
  }

  return out.join('\n');
}

export const PRINTED_STYLES = {
  'Classic Academic': { bodyFont: "'Noto Sans', 'Segoe UI', 'Nirmala UI', system-ui, sans-serif", headingFont: 'Georgia, Cambria, serif', ink: '#1E293B', accent: '#6D4AFF', headingBg: '#EDE9FE' },
  'Modern Textbook': { bodyFont: "'Inter', 'Segoe UI', 'Nirmala UI', system-ui, sans-serif", headingFont: "'Inter', 'Segoe UI', sans-serif", ink: '#0F172A', accent: '#4F46E5', headingBg: '#EEF2FF' },
  'Editorial Serif': { bodyFont: "Georgia, 'Times New Roman', 'Nirmala UI', serif", headingFont: 'Georgia, Cambria, serif', ink: '#111827', accent: '#312E81', headingBg: '#F3F4F6' },
  'Technical Mono': { bodyFont: "'Segoe UI', 'Nirmala UI', system-ui, sans-serif", headingFont: "'Consolas', 'Segoe UI', monospace", ink: '#0F172A', accent: '#0284C7', headingBg: '#E0F2FE' },
  'Minimalist Slate': { bodyFont: "'Noto Sans', 'Nirmala UI', system-ui, sans-serif", headingFont: "'Noto Sans', system-ui, sans-serif", ink: '#1E293B', accent: '#334155', headingBg: '#F1F5F9' },
};

export const HANDWRITING_STYLES = {
  'Neat Student Pen': { font: "'Segoe Print', 'Caveat', 'Nirmala UI', cursive, sans-serif", ink: '#1E3A8A', accent: '#1E40AF' },
  'Classic Cursive': { font: "'Caveat', 'Brush Script MT', 'Segoe Print', cursive", ink: '#1E3A8A', accent: '#312E81' },
  'Clean Notebook Print': { font: "'Patrick Hand', 'Comic Sans MS', 'Nirmala UI', sans-serif", ink: '#1E293B', accent: '#1D4ED8' },
  'Exam Revision Script': { font: "'Kalam', 'Segoe Print', 'Nirmala UI', cursive", ink: '#1E3A8A', accent: '#4338CA' },
  'Architectural Felt': { font: "'Architects Daughter', 'Segoe Print', sans-serif", ink: '#0F172A', accent: '#334155' },
  'Indigo Gel Pen': { font: "'Indie Flower', 'Segoe Print', cursive", ink: '#1D4ED8', accent: '#1E40AF' },
  'Fine Liner Ink': { font: "'Shadows Into Light', 'Segoe Print', cursive", ink: '#0F172A', accent: '#1E293B' },
  'Lecture Hall Note': { font: "'Gloria Hallelujah', 'Comic Sans MS', cursive", ink: '#1E3A8A', accent: '#2563EB' },
  'Compact Margin Ink': { font: "'Nanum Pen Script', 'Segoe Print', cursive", ink: '#1E293B', accent: '#1E3A8A' },
  'Devanagari Notebook': { font: "'Kalam', 'Nirmala UI', 'Segoe Print', sans-serif", ink: '#1E3A8A', accent: '#1E40AF' },
};

export async function renderNotesPdfWithPlaywright({
  title = 'Study Notes',
  content = '',
  style = 'printed',
  printedStyle = 'Classic Academic',
  handwritingStyle = 'Neat Student Pen',
  formatLabel = '',
  subject = 'General',
}) {
  const isHandwritten = /^handwritten$/i.test(String(style || ''));
  const hw = HANDWRITING_STYLES[handwritingStyle] || HANDWRITING_STYLES['Neat Student Pen'];
  const pr = PRINTED_STYLES[printedStyle] || PRINTED_STYLES['Classic Academic'];
  const formatBadgeHtml = formatLabel
    ? `<div style="font-size:8.5pt;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${isHandwritten ? '#4338CA' : '#4C1D95'};margin-bottom:2px;">${escapeHtml(formatLabel)}</div>`
    : '';
  const bodyHtml = formatBadgeHtml + markdownToPdfHtml(content, title);

  const mermaidJsPath = path.join(REPO_ROOT, 'client/node_modules/mermaid/dist/mermaid.min.js');
  const katexCssPath = path.join(REPO_ROOT, 'client/node_modules/katex/dist/katex.min.css');
  const katexJsPath = path.join(REPO_ROOT, 'client/node_modules/katex/dist/katex.min.js');

  const printedCss = `
    @page { size: A4; margin: 16mm; }
    body { font-family: ${pr.bodyFont}; color: ${pr.ink}; font-size: 11pt; line-height: 1.48; margin: 0; }
    h1 { font-family: ${pr.headingFont}; font-size: 21pt; color: #0F172A; margin: 0 0 10px 0; padding-bottom: 6px; border-bottom: 2.5px solid ${pr.accent}; }
    h2 { font-size: 14.5pt; color: #1E1B4B; background: ${pr.headingBg}; padding: 5px 10px; border-radius: 4px; margin: 14px 0 6px 0; page-break-after: avoid; }
    h3 { font-size: 12pt; color: #312E81; margin: 10px 0 4px 0; page-break-after: avoid; }
    h4 { font-size: 11pt; color: #312E81; margin: 8px 0 3px 0; page-break-after: avoid; }
    p { margin: 5px 0; }
    ul, ol { margin: 5px 0 8px 18px; padding: 0; }
    li { margin: 2.5px 0; }
    mark { background: #FEF08A; color: #111827; padding: 0 3px; border-radius: 2px; }
    code { background: #F1F5F9; padding: 1px 4px; border-radius: 3px; font-family: Consolas, monospace; font-size: 9pt; }
    .code-block { background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 6px; padding: 8px 10px; font-family: Consolas, monospace; font-size: 8.5pt; white-space: pre-wrap; margin: 8px 0; page-break-inside: avoid; }
    .callout { background: #F0F6FA; border-left: 3.5px solid #2563EB; padding: 8px 12px; border-radius: 0 6px 6px 0; margin: 8px 0; page-break-inside: avoid; }
    .callout p { margin: 2px 0; }
    table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 9.5pt; page-break-inside: avoid; }
    th { background: #EBF3FA; color: #0F172A; font-weight: 700; text-align: left; padding: 6px 8px; border: 1px solid #CBD5E1; }
    td { padding: 5.5px 8px; border: 1px solid #CBD5E1; vertical-align: top; }
    tr:nth-child(even) td { background: #F8FAFC; }
    .mermaid-wrap { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 6px; padding: 8px; margin: 8px 0; text-align: center; page-break-inside: avoid; break-inside: avoid; }
    .mermaid-wrap svg { max-width: 100%; max-height: 440px; width: auto; height: auto; }
    .katex-block { margin: 8px 0; text-align: center; page-break-inside: avoid; }
  `;

  const handwrittenCss = `
    @page { size: A4; margin: 16mm; }
    body {
      font-family: ${hw.font};
      color: ${hw.ink};
      font-size: 11pt;
      line-height: 24px;
      margin: 0;
      padding-left: 14px;
      background-image: repeating-linear-gradient(transparent, transparent 23px, #E2E8F0 24px);
      border-left: 2px solid #FCA5A5;
    }
    h1 { font-size: 21pt; color: ${hw.ink}; margin: 0 0 10px 0; padding-bottom: 4px; border-bottom: 2px solid ${hw.ink}; }
    h2 { font-size: 14.5pt; color: ${hw.accent}; margin: 12px 0 4px 0; border-bottom: 1.5px solid #93C5FD; padding-bottom: 2px; page-break-after: avoid; }
    h3 { font-size: 12pt; color: #1D4ED8; margin: 8px 0 2px 0; page-break-after: avoid; }
    h4 { font-size: 11pt; color: #1D4ED8; margin: 6px 0 2px 0; page-break-after: avoid; }
    p { margin: 4px 0; }
    ul, ol { margin: 4px 0 6px 18px; padding: 0; }
    li { margin: 2px 0; }
    mark { background: #FEF08A; color: #1E3A8A; padding: 0 3px; border-radius: 2px; }
    code { background: #EFF6FF; padding: 1px 4px; border-radius: 3px; font-family: Consolas, monospace; font-size: 9pt; color: #0F172A; }
    .code-block { background: #F8FAFC; border: 1.5px solid #93C5FD; border-radius: 6px; padding: 8px 10px; font-family: Consolas, monospace; font-size: 8.5pt; color: #0F172A; white-space: pre-wrap; line-height: 1.4; margin: 8px 0; page-break-inside: avoid; }
    .callout { background: #FEF3C7; border-left: 3.5px solid #2563EB; padding: 8px 12px; border-radius: 0 6px 6px 0; margin: 8px 0; color: #1E3A8A; page-break-inside: avoid; }
    .callout p { margin: 2px 0; }
    table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 9.5pt; background: #FFFFFF; page-break-inside: avoid; }
    th { background: #FEF3C7; color: #1E3A8A; font-weight: 700; text-align: left; padding: 5px 8px; border: 1px solid #94A3B8; }
    td { padding: 5px 8px; border: 1px solid #94A3B8; vertical-align: top; }
    .mermaid-wrap { background: #FFFFFF; border: 1.5px solid #93C5FD; border-radius: 6px; padding: 8px; margin: 8px 0; text-align: center; page-break-inside: avoid; break-inside: avoid; }
    .mermaid-wrap svg { max-width: 100%; max-height: 440px; width: auto; height: auto; }
    .katex-block { margin: 8px 0; text-align: center; page-break-inside: avoid; }
  `;

  const watermarkHtml = `
    <div aria-hidden="true" style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;user-select:none;-webkit-user-select:none;z-index:0;overflow:hidden;">
      <div style="transform:rotate(-35deg);width:76%;text-align:center;font-family:'Segoe UI',system-ui,sans-serif;font-size:66px;font-weight:900;letter-spacing:0.06em;color:#6D4AFF;opacity:0.13;white-space:nowrap;">SkillVerse AI</div>
    </div>
  `;

  const htmlDoc = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>${isHandwritten ? handwrittenCss : printedCss} .pdf-content { position: relative; z-index: 1; }</style>
</head>
<body>${watermarkHtml}<div class="pdf-content">${bodyHtml}</div></body>
</html>`;

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent(htmlDoc, { waitUntil: 'domcontentloaded' });

    if (fs.existsSync(katexCssPath)) {
      await page.addStyleTag({ path: katexCssPath });
    }
    if (fs.existsSync(katexJsPath)) {
      await page.addScriptTag({ path: katexJsPath });
      await page.evaluate(() => {
        if (!globalThis.window.katex) return;
        globalThis.document.querySelectorAll('.katex-inline, .katex-block').forEach((el) => {
          const tex = el.getAttribute('data-tex') || el.textContent || '';
          try {
            el.innerHTML = globalThis.window.katex.renderToString(tex, {
              displayMode: el.classList.contains('katex-block'),
              throwOnError: false,
            });
          } catch {}
        });
      });
    }

    if (fs.existsSync(mermaidJsPath)) {
      await page.addScriptTag({ path: mermaidJsPath });
      await page.evaluate(async () => {
        if (!globalThis.window.mermaid) return;
        globalThis.window.mermaid.initialize({ startOnLoad: false, theme: 'default', securityLevel: 'loose' });
        const nodes = Array.from(globalThis.document.querySelectorAll('.mermaid'));
        for (let idx = 0; idx < nodes.length; idx++) {
          const el = nodes[idx];
          const code = el.textContent || '';
          try {
            const res = await globalThis.window.mermaid.render(`pdf_mmd_${idx}_${Date.now()}`, code);
            el.innerHTML = res.svg || '';
          } catch {}
        }
      });
    }

    const safeSubj = escapeHtml(String(subject || 'GENERAL').toUpperCase());
    const safeTopic = escapeHtml(String(title || 'STUDY NOTES').toUpperCase().slice(0, 48));

    const svHeaderLogo = `<svg viewBox="0 0 32 32" width="13" height="13" fill="none" xmlns="http://www.w3.org/2000/svg" style="vertical-align:middle;margin-right:5px;"><rect width="32" height="32" rx="8" fill="#6D4AFF"/><path d="M7.5 12.5C7.5 10.5 9.3 9.5 11.4 9.5C13.2 9.5 14.3 10.4 14.3 11.8C14.3 13.2 13 13.9 11 14.3C9 14.8 7.5 15.5 7.5 17.2C7.5 19.1 9.1 20.3 11.4 20.3C13.4 20.3 14.8 19.3 15 17.7" stroke="white" stroke-width="2.2" stroke-linecap="round"/><path d="M17.5 10L21 20L24.5 10" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

    const headerTemplate = `<div style="width:100%;font-size:8px;color:#64748B;padding:0 14mm;display:flex;justify-content:space-between;align-items:center;border-bottom:0.5px solid #E2E8F0;padding-bottom:3px;"><span style="display:inline-flex;align-items:center;">${svHeaderLogo}<span>SKILLVERSE AI / ${safeSubj}</span></span><span>${isHandwritten ? 'HANDWRITTEN NOTES' : 'ACADEMIC NOTES'}</span></div>`;
    const footerTemplate = `<div style="width:100%;font-size:8px;color:#64748B;padding:0 14mm;display:flex;justify-content:space-between;align-items:center;border-top:0.5px solid #E2E8F0;padding-top:3px;"><span>Generated by SkillVerse AI &bull; ${isHandwritten ? 'Handwritten style' : 'Printed style'}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`;

    const pdfBuf = await page.pdf({
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate,
      footerTemplate,
      margin: { top: '16mm', bottom: '16mm', left: '15mm', right: '15mm' },
    });

    const pdfDoc = await PDFDocument.load(pdfBuf);
    const pageCount = pdfDoc.getPageCount();
    if (pageCount > 50) {
      throw new Error(`Exported PDF has ${pageCount} pages, exceeding the 50-page limit. Condense or split the note.`);
    }
    return pdfBuf;
  } finally {
    await browser.close();
  }
}
