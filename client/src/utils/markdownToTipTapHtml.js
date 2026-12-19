function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInline(raw = '') {
  let s = escapeHtml(raw);
  // Inline code first
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  // Bold + italic
  s = s.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
  s = s.replace(/==([^=]+)==/g, '<mark>$1</mark>');
  return s;
}

function isTableRow(line = '') {
  const t = line.trim();
  return t.startsWith('|') && t.endsWith('|') && t.length > 2;
}

function isTableSeparator(line = '') {
  const t = line.trim();
  return isTableRow(t) && /^\|[\s:-]+(\|[\s:-]+)+\|$/.test(t);
}

function parseTableCells(line = '') {
  return line
    .trim()
    .slice(1, -1)
    .split('|')
    .map((c) => c.trim());
}

/**
 * Convert GitHub-Flavored Markdown into clean, TipTap-compatible HTML
 * preserving headings, lists, task checklists, tables, blockquotes,
 * syntax-highlighted code blocks, and LaTeX/Mermaid blocks.
 */
export function markdownToTipTapHtml(raw = '') {
  const txt = String(raw || '').replace(/\r\n/g, '\n').trim();
  if (!txt) return '<p></p>';
  if (/^<(h[1-6]|p|ul|ol|table|blockquote|pre|hr)\b/i.test(txt)) return txt;

  const lines = txt.split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code / mermaid block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim().toLowerCase();
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      const rawCode = codeLines.join('\n');
      if (lang === 'mermaid') {
        out.push(`<div data-mermaid-block="true" data-code="${escapeHtml(rawCode)}"></div>`);
      } else {
        const codeEsc = escapeHtml(rawCode);
        const cls = lang ? ` class="language-${escapeHtml(lang)}"` : '';
        out.push(`<pre><code${cls}>${codeEsc}</code></pre>`);
      }
      continue;
    }

    // Block LaTeX $$ ... $$
    if (trimmed.startsWith('$$')) {
      if (trimmed.length > 4 && trimmed.endsWith('$$')) {
        const innerLatex = trimmed.slice(2, -2).trim();
        out.push(`<div data-math-block="true" data-latex="${escapeHtml(innerLatex)}"></div>`);
        i += 1;
        continue;
      }
      const mathLines = [trimmed.slice(2)];
      i += 1;
      while (i < lines.length) {
        const cur = lines[i];
        if (cur.trim().endsWith('$$')) {
          mathLines.push(cur.trim().slice(0, -2));
          i += 1;
          break;
        }
        mathLines.push(cur);
        i += 1;
      }
      out.push(`<div data-math-block="true" data-latex="${escapeHtml(mathLines.join(' ').trim())}"></div>`);
      continue;
    }

    // Horizontal rule / page break
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      out.push('<hr />');
      i += 1;
      continue;
    }

    // Headings
    const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const lvl = Math.min(3, hMatch[1].length);
      out.push(`<h${lvl}>${formatInline(hMatch[2])}</h${lvl}>`);
      i += 1;
      continue;
    }

    // Markdown Table
    if (isTableRow(trimmed) && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = parseTableCells(trimmed);
      i += 2;
      const bodyRows = [];
      while (i < lines.length && isTableRow(lines[i])) {
        bodyRows.push(parseTableCells(lines[i]));
        i += 1;
      }
      const thead = `<thead><tr>${headers.map((h) => `<th><p>${formatInline(h)}</p></th>`).join('')}</tr></thead>`;
      const tbody = `<tbody>${bodyRows
        .map((row) => `<tr>${headers.map((_, idx) => `<td><p>${formatInline(row[idx] || '')}</p></td>`).join('')}</tr>`)
        .join('')}</tbody>`;
      out.push(`<table>${thead}${tbody}</table>`);
      continue;
    }

    // Blockquote / Callout
    if (trimmed.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      out.push(`<blockquote><p>${quoteLines.map(formatInline).join('<br />')}</p></blockquote>`);
      continue;
    }

    // Task list
    if (/^[-*]\s+\[( |x|X)\]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+\[( |x|X)\]\s+/.test(lines[i].trim())) {
        const m = lines[i].trim().match(/^[-*]\s+\[( |x|X)\]\s+(.*)$/);
        const checked = m[1].toLowerCase() === 'x';
        items.push(`<li data-type="taskItem" data-checked="${checked}"><p>${formatInline(m[2])}</p></li>`);
        i += 1;
      }
      out.push(`<ul data-type="taskList">${items.join('')}</ul>`);
      continue;
    }

    // Bullet list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim()) && !/^[-*]\s+\[( |x|X)\]\s+/.test(lines[i].trim())) {
        items.push(`<li><p>${formatInline(lines[i].trim().replace(/^[-*+]\s+/, ''))}</p></li>`);
        i += 1;
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Numbered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<li><p>${formatInline(lines[i].trim().replace(/^\d+\.\s+/, ''))}</p></li>`);
        i += 1;
      }
      out.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Paragraph (collect contiguous non-special lines)
    const pLines = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        cur.startsWith('```') ||
        cur.startsWith('$$') ||
        cur.startsWith('>') ||
        /^#{1,4}\s+/.test(cur) ||
        /^[-*+]\s+/.test(cur) ||
        /^\d+\.\s+/.test(cur) ||
        isTableRow(cur) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(cur)
      ) {
        break;
      }
      pLines.push(formatInline(cur));
      i += 1;
    }
    if (pLines.length > 0) {
      out.push(`<p>${pLines.join('<br />')}</p>`);
    }
  }

  return out.join('') || '<p></p>';
}
