import { ArrowUpRight, Youtube } from 'lucide-react';
import { StudyCopyButton } from './StudyCopyButton';
import { MermaidRenderer } from '../career/MermaidRenderer';
import React, { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

function renderMathHtml(expr, displayMode = false) {
  try {
    return katex.renderToString(String(expr || '').trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  } catch {
    return String(expr || '');
  }
}

function isSafeUrl(url = '') {
  const s = String(url || '').trim();
  if (!s) return false;
  if (s.startsWith('#') || s.startsWith('/')) return true;
  try {
    const parsed = new URL(s);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

function unescapeCitationLabel(raw = '') {
  return String(raw || '').replace(/\\([\[\]])/g, '$1');
}

function slugifyHeading(text = '') {
  return String(text || '')
    .replace(/[`*_~]/g, '')
    .replace(/<[^>]+>/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

// Safely strips raw HTML tags while preserving line breaks (<br>) and inner readable text
function normalizeRawHtml(raw = '') {
  return String(raw || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?(sup|sub|span|div|p|section|article|small|font|mark|u)[^>]*>/gi, '')
    .replace(/<\/?(b|strong)[^>]*>/gi, '**')
    .replace(/<\/?(i|em)[^>]*>/gi, '*')
    .replace(/<\/?code[^>]*>/gi, '`')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"');
}

function splitTableCells(line = '') {
  let s = String(line || '').trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) s = s.slice(0, -1);
  // Split on unescaped pipes
  const cells = [];
  let cur = '';
  for (let i = 0; i < s.length; i += 1) {
    if (s[i] === '\\' && s[i + 1] === '|') {
      cur += '|';
      i += 1;
    } else if (s[i] === '|') {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += s[i];
    }
  }
  cells.push(cur.trim());
  return cells;
}

function isTableSeparatorLine(line = '') {
  const trimmed = String(line || '').trim();
  if (!trimmed.includes('|') && !trimmed.includes('-')) return false;
  const cells = splitTableCells(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c.trim()));
}

function getTableAlignments(sepLine = '') {
  return splitTableCells(sepLine).map((c) => {
    const t = c.trim();
    if (t.startsWith(':') && t.endsWith(':')) return 'text-center';
    if (t.endsWith(':')) return 'text-right';
    return 'text-left';
  });
}

// Ordered inline tokenizer covering LaTeX, code, images, links, bare URLs, bold/italic/strike, citations, and page tags
const INLINE_RE =
  /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+?\$|`[^`\n]+`|!\[[^\]]*\]\([^)\s]+(?:\s+"[^"]*")?\)|\[(?:\\.|[^\]])+\]\([^)\s]+(?:\s+"[^"]*")?\)|https?:\/\/[^\s<>()]+|\*\*\*[^*\n]+?\*\*\*|\*\*[^*\n]+?\*\*|~~[^~\n]+?~~|\*[^*\n]+?\*|(?<!\w)_[^_\n]+?_(?!\w)|\[Page\s+\d+\]|\[DOC\s+[^\]]+\])/g;

function renderInline(text, keyPrefix = '') {
  const str = normalizeRawHtml(text);
  if (!str) return null;
  if (str.includes('\n')) {
    const segs = str.split('\n');
    return segs.map((seg, sIdx) => (
      <React.Fragment key={`${keyPrefix}_nl_${sIdx}`}>
        {sIdx > 0 && <br />}
        {renderInline(seg, `${keyPrefix}_ln_${sIdx}`)}
      </React.Fragment>
    ));
  }
  const parts = str.split(INLINE_RE);
  return parts.map((tok, i) => {
    if (!tok) return null;
    const key = `${keyPrefix}_${i}`;

    // Display math: $$...$$ or \[...\]
    if (
      (tok.startsWith('$$') && tok.endsWith('$$') && tok.length > 4) ||
      (tok.startsWith('\\[') && tok.endsWith('\\]') && tok.length > 4)
    ) {
      return (
        <div
          key={key}
          className="my-2.5 overflow-x-auto py-1 text-center"
          dangerouslySetInnerHTML={{ __html: renderMathHtml(tok.slice(2, -2), true) }}
        />
      );
    }

    // Inline math: $...$ or \(...\)
    if (
      (tok.startsWith('\\(') && tok.endsWith('\\)') && tok.length > 4) ||
      (tok.startsWith('$') && tok.endsWith('$') && tok.length > 2)
    ) {
      const expr = tok.startsWith('\\(') ? tok.slice(2, -2) : tok.slice(1, -1);
      return (
        <span
          key={key}
          className="inline-block align-middle px-0.5 max-w-full overflow-x-auto"
          dangerouslySetInnerHTML={{ __html: renderMathHtml(expr, false) }}
        />
      );
    }

    // Inline code
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length >= 2) {
      return (
        <code
          key={key}
          className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1E293B] text-indigo-600 dark:text-indigo-300 font-mono text-[12px] break-words"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }

    // Image: ![alt](url)
    const imgMatch = tok.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/);
    if (imgMatch) {
      const [, alt, url, title] = imgMatch;
      if (!isSafeUrl(url) || url.startsWith('#')) return null;
      return (
        <figure key={key} className="my-3 block">
          <img
            src={url}
            alt={alt || title || 'Research image'}
            title={title || alt || undefined}
            loading="lazy"
            className="max-w-full max-h-[380px] rounded-xl border border-slate-200 dark:border-[#303C50] object-contain bg-slate-50 dark:bg-[#0F172A]"
          />
          {alt && <figcaption className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{alt}</figcaption>}
        </figure>
      );
    }

    // Link / Citation anchor: [label](url)
    const linkMatch = tok.match(/^\[((?:\\.|[^\]])+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)$/);
    if (linkMatch) {
      const rawLabel = unescapeCitationLabel(linkMatch[1]);
      const url = linkMatch[2];
      if (!isSafeUrl(url)) return <React.Fragment key={key}>{rawLabel}</React.Fragment>;
      const isCite = /^#cite-\d+$/.test(url) || /^\[\d{1,3}\]$/.test(rawLabel.trim());
      if (isCite) {
        return (
          <a
            key={key}
            href={url}
            className="inline-flex items-center px-1 py-0 mx-0.5 rounded bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-600 dark:text-[#A5B4FC] font-mono text-[10.5px] font-semibold align-baseline no-underline transition-colors"
          >
            {rawLabel}
          </a>
        );
      }
      const isExternal = /^https?:\/\//i.test(url);
      const isInternalHash = url.startsWith('#') && !/^#cite-\d+$/.test(url);
      return (
        <a
          key={key}
          href={url}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
          onClick={
            isInternalHash
              ? (e) => {
                  const id = decodeURIComponent(url.slice(1));
                  const el = document.getElementById(id) || document.getElementById(slugifyHeading(id));
                  if (el) {
                    e.preventDefault();
                    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }
              : undefined
          }
          className="text-indigo-600 dark:text-[#93A3FF] underline decoration-indigo-500/40 hover:decoration-indigo-500 underline-offset-2 break-words"
        >
          {renderInline(rawLabel, `${key}_lbl`)}
        </a>
      );
    }

    // Bare URL autolink: https://example.com/...
    if (/^https?:\/\//i.test(tok)) {
      const m = tok.match(/^(https?:\/\/[^\s<>()]*?)([.,;:!?]+)?$/);
      const cleanUrl = m ? m[1] : tok;
      const trailing = m && m[2] ? m[2] : '';
      if (!isSafeUrl(cleanUrl)) return <React.Fragment key={key}>{tok}</React.Fragment>;
      return (
        <React.Fragment key={key}>
          <a
            data-raw-url
            title={cleanUrl}
            href={cleanUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-600 dark:text-[#93A3FF] underline decoration-indigo-500/40 hover:decoration-indigo-500 underline-offset-2 break-all"
          >
            {cleanUrl}
          </a>
          {trailing}
        </React.Fragment>
      );
    }

    // Bold italic: ***text***
    if (tok.startsWith('***') && tok.endsWith('***') && tok.length > 6) {
      return (
        <strong key={key} className="font-semibold italic text-slate-900 dark:text-white">
          {renderInline(tok.slice(3, -3), `${key}_bi`)}
        </strong>
      );
    }

    // Bold: **text**
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return (
        <strong key={key} className="font-semibold text-slate-900 dark:text-white">
          {renderInline(tok.slice(2, -2), `${key}_b`)}
        </strong>
      );
    }

    // Strikethrough: ~~text~~
    if (tok.startsWith('~~') && tok.endsWith('~~') && tok.length > 4) {
      return (
        <del key={key} className="line-through opacity-75">
          {renderInline(tok.slice(2, -2), `${key}_s`)}
        </del>
      );
    }

    // Italic: *text* or _text_
    if (
      (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) ||
      (tok.startsWith('_') && tok.endsWith('_') && tok.length > 2)
    ) {
      return (
        <em key={key} className="italic">
          {renderInline(tok.slice(1, -1), `${key}_i`)}
        </em>
      );
    }

    // [Page N] / [DOC id] badges
    if (/^\[Page\s+\d+\]$/.test(tok) || /^\[DOC\s+[^\]]+\]$/.test(tok)) {
      return (
        <span
          key={key}
          className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded bg-indigo-500/15 text-indigo-600 dark:text-[#93A3FF] font-mono text-[11px] font-semibold"
        >
          {tok}
        </span>
      );
    }

    return <React.Fragment key={key}>{tok}</React.Fragment>;
  });
}

function parseBlocks(markdown = '') {
  const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    // Strip raw HTML anchor tags like <a name="references"></a> before block matching
    const rawLine = lines[i].replace(/<a\s+(?:name|id)=["'][^"']*["'][^>]*>\s*<\/a>/gi, '');
    const line = rawLine;
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block (handles unclosed fence smoothly during streaming)
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines = [];
      i += 1;
      let closed = false;
      while (i < lines.length) {
        if (lines[i].trim().startsWith('```')) {
          closed = true;
          i += 1;
          break;
        }
        codeLines.push(lines[i]);
        i += 1;
      }
      blocks.push({ type: 'code', lang, code: codeLines.join('\n'), closed });
      continue;
    }

    // Multi-line display math: $$ ... $$ or \[ ... \]
    if (trimmed === '$$' || trimmed === '\\[') {
      const closeDelim = trimmed === '$$' ? '$$' : '\\]';
      const mathLines = [];
      i += 1;
      while (i < lines.length && lines[i].trim() !== closeDelim) {
        mathLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ type: 'math', expr: mathLines.join('\n') });
      continue;
    }
    if ((trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4) || (trimmed.startsWith('\\[') && trimmed.endsWith('\\]') && trimmed.length > 4)) {
      blocks.push({ type: 'math', expr: trimmed.slice(2, -2) });
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    // Heading (# through ######)
    const hMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (hMatch) {
      blocks.push({ type: 'heading', level: hMatch[1].length, text: hMatch[2].replace(/\s+#+$/, '') });
      i += 1;
      continue;
    }

    // GFM Table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
      const headers = splitTableCells(line);
      const alignments = getTableAlignments(lines[i + 1]);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].trim().includes('|')) {
        rows.push(splitTableCells(lines[i]));
        i += 1;
      }
      blocks.push({ type: 'table', headers, alignments, rows });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const qLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'blockquote', lines: qLines });
      continue;
    }

    // Unordered list (with nesting support via indent)
    if (/^(\s*)[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^(\s*)[-*+]\s+/.test(lines[i])) {
        const m = lines[i].match(/^(\s*)[-*+]\s+(.*)$/);
        const indent = Math.min(3, Math.floor((m[1] || '').replace(/\t/g, '  ').length / 2));
        items.push({ indent, text: m[2] });
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^(\s*)\d+[.)]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^(\s*)\d+[.)]\s+/.test(lines[i])) {
        const m = lines[i].match(/^(\s*)(\d+)[.)]\s+(.*)$/);
        const indent = Math.min(3, Math.floor((m[1] || '').replace(/\t/g, '  ').length / 2));
        items.push({ indent, num: m[2], text: m[3] });
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph (group consecutive plain lines until next block token or [n] reference line)
    const pLines = [];
    const isRefLine = (l) => /^\s*(?:\[\d{1,3}\]|\[\\\[\d{1,3}\\\]\]\(#cite-\d+\))\s+/.test(l);
    if (isRefLine(trimmed)) {
      blocks.push({ type: 'paragraph', text: trimmed });
      i += 1;
      continue;
    }
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('>') &&
      !/^#{1,6}\s+/.test(lines[i].replace(/<a\s+(?:name|id)=["'][^"']*["'][^>]*>\s*<\/a>/gi, '').trim()) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim()) &&
      !/^(\s*)[-*+]\s+/.test(lines[i]) &&
      !/^(\s*)\d+[.)]\s+/.test(lines[i]) &&
      !isRefLine(lines[i].trim()) &&
      !(lines[i].trim().includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) &&
      lines[i].trim() !== '$$' &&
      lines[i].trim() !== '\\['
    ) {
      pLines.push(lines[i].replace(/<a\s+(?:name|id)=["'][^"']*["'][^>]*>\s*<\/a>/gi, '').trim());
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: pLines.join(' ') });
  }

  return blocks;
}

function videoBlocks(blocks) {
  const result = [];
  for (const block of blocks) {
    const previous = result.at(-1);
    const item = previous?.type === 'ol' && previous.items.length === 1 ? previous.items[0] : null;
    const text = block.type === 'paragraph' ? block.text : '';
    const link = text.match(/^(?:\[([^\]]+)\]\()?(https:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?|shorts\/|live\/)|youtu\.be\/)[^\s()]+)\)?$/i);
    if (!link) {
      result.push(block);
      continue;
    }
    const url = new URL(link[2]);
    const id = url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.split('/').pop();
    if (!/^[\w-]{11}$/.test(id || '')) {
      result.push(block);
      continue;
    }
    const title = item?.text.match(/^\*\*(.+?)\*\*(?:\s*[-–—·]\s*(.+))?$/);
    if (title) result.pop();
    result.push({
      type: 'video', href: url.href, duration: title?.[2],
      title: (title?.[1] || link[1] || 'Watch on YouTube').replace(/^["“]|["”]$/g, ''),
    });
  }
  return result;
}

// Keep a recommendation and its separate explanation in the same list item.
function groupResearchResults(blocks) {
  const result = [];
  for (const block of blocks) {
    const list = result.at(-1);
    const item = list?.type === 'ol' && list.items.at(-1);
    if (item && /^(?:\*\*)?\[[^\]]+\]\(https?:\/\/|^\*\*[\w.-]+\/[\w.-]+\b/i.test(item.text)) {
      if (block.type === 'paragraph' && !/<br\s*\/?>/i.test(item.text) &&
          block.text.length <= 360 && !/^\[\d+\]/.test(block.text)) {
        item.text += '<br>' + block.text;
        continue;
      }
      if (block.type === 'ol' && Number(block.items[0].num) === Number(item.num) + 1 &&
          /^(?:\*\*)?\[|^\*\*[\w.-]+\//.test(block.items[0].text)) {
        list.items.push(...block.items);
        continue;
      }
    }
    result.push(block);
  }
  return result;
}

export const StudyMarkdownRenderer = ({ content = '', className = '', compact = false, renderList }) => {
  const blocks = useMemo(() => {
    const parsed = parseBlocks(content);
    return className.includes('research-markdown') ? groupResearchResults(videoBlocks(parsed)) : parsed;
  }, [content, className]);

  const baseSize = compact ? 'text-[13px] leading-relaxed font-normal' : 'text-[14.5px] leading-[1.72] font-normal';
  const headingCls = (level) => {
    if (level === 1) return compact ? 'text-base font-semibold text-slate-900 dark:text-white pt-2 pb-1 scroll-mt-4' : 'text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white pt-4 pb-1.5 border-b border-slate-200/70 dark:border-[#24324E] scroll-mt-4';
    if (level === 2) return compact ? 'text-sm font-semibold text-slate-900 dark:text-white pt-2 scroll-mt-4' : 'text-lg sm:text-[19px] font-semibold text-slate-900 dark:text-white pt-3.5 pb-0.5 scroll-mt-4';
    if (level === 3) return compact ? 'text-[13px] font-semibold text-slate-900 dark:text-white pt-1.5 scroll-mt-4' : 'text-[15.5px] font-semibold text-slate-900 dark:text-white pt-2.5 scroll-mt-4';
    return compact ? 'text-xs font-semibold text-slate-900 dark:text-white pt-1 scroll-mt-4' : 'text-sm font-semibold text-slate-900 dark:text-white pt-2 scroll-mt-4';
  };

  return (
    <div className={`min-w-0 max-w-full space-y-2.5 break-words ${baseSize} text-slate-700 dark:text-[#CBD5E1] ${className}`}>
      {blocks.map((block, idx) => {
        if (block.type === 'video') {
          return (
            <a key={idx} data-video href={block.href} target="_blank" rel="noopener noreferrer"
              className="group flex items-center gap-3 rounded-xl border border-app-border bg-app-card px-3 py-3 text-app-text no-underline transition-colors hover:border-indigo-400 sm:px-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-red-500/10 text-red-600 dark:text-red-400">
                <Youtube className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold leading-snug sm:text-base">{block.title}</span>
                <span className="mt-1 block text-xs text-app-muted">YouTube{block.duration && ' · ' + block.duration}</span>
              </span>
              <ArrowUpRight className="size-4 shrink-0 text-app-muted group-hover:text-indigo-500" aria-hidden="true" />
            </a>
          );
        }
        if (block.type === 'code') {
          const langLow = String(block.lang || '').toLowerCase();
          if (langLow === 'mermaid') {
            if (!block.closed) {
              return (
                <div key={idx} className="my-3 rounded-xl border border-indigo-500/30 bg-indigo-500/5 px-4 py-3 text-xs text-indigo-600 dark:text-[#A5B4FC] flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                  <span>Generating diagram…</span>
                </div>
              );
            }
            return (
              <div key={idx} className="my-3 max-w-full">
                <MermaidRenderer chartCode={block.code} title="Diagram" minimal />
              </div>
            );
          }
          return (
            <div key={idx} className="rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-950 overflow-hidden my-3 max-w-full">
              <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
                <span>{block.lang || 'text'}</span>
                {block.closed && <StudyCopyButton text={block.code} label="Copy code" />}
              </div>
              <pre className="p-3.5 overflow-x-auto text-[12.5px] leading-relaxed font-mono text-slate-100 max-w-full">
                <code>{block.code}</code>
              </pre>
            </div>
          );
        }

        if (block.type === 'math') {
          return (
            <div
              key={idx}
              className="my-3 overflow-x-auto py-2 px-3 rounded-xl bg-slate-50 dark:bg-[#0F172A]/70 border border-slate-200/70 dark:border-[#24324E] text-center"
              dangerouslySetInnerHTML={{ __html: renderMathHtml(block.expr, true) }}
            />
          );
        }

        if (block.type === 'hr') {
          return <hr key={idx} className="my-4 border-slate-200 dark:border-[#24324E]" />;
        }

        if (block.type === 'heading') {
          const Tag = block.level <= 1 ? 'h2' : block.level === 2 ? 'h3' : block.level === 3 ? 'h4' : 'h5';
          const headingId = slugifyHeading(block.text) || undefined;
          return (
            <Tag key={idx} id={headingId} className={headingCls(block.level)}>
              {renderInline(block.text, `h_${idx}`)}
            </Tag>
          );
        }

        if (block.type === 'table') {
          return (
            <div key={idx} className="my-3 w-full max-w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-[#2A354D]">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead className="bg-slate-100 dark:bg-[#161F38] text-slate-900 dark:text-white">
                  <tr>
                    {block.headers.map((h, hIdx) => (
                      <th
                        key={hIdx}
                        className={`px-3.5 py-2.5 font-semibold border-b border-slate-200 dark:border-[#2A354D] whitespace-nowrap ${block.alignments[hIdx] || 'text-left'}`}
                      >
                        {renderInline(h, `th_${idx}_${hIdx}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-[#24324E]">
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-slate-50/80 dark:hover:bg-[#131B30]/70 transition-colors">
                      {block.headers.map((_, cIdx) => (
                        <td
                          key={cIdx}
                          className={`px-3.5 py-2.5 align-top text-slate-700 dark:text-[#CBD5E1] ${block.alignments[cIdx] || 'text-left'}`}
                        >
                          {renderInline(row[cIdx] ?? '', `td_${idx}_${rIdx}_${cIdx}`)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={idx}
              className="my-2.5 border-l-[3px] border-indigo-500 bg-indigo-500/5 dark:bg-indigo-500/10 rounded-r-xl px-4 py-2.5 text-slate-700 dark:text-[#CBD5E1] space-y-1"
            >
              {block.lines.map((ql, qIdx) => (
                <p key={qIdx} className="m-0">
                  {renderInline(ql, `bq_${idx}_${qIdx}`)}
                </p>
              ))}
            </blockquote>
          );
        }

        if (renderList && (block.type === 'ul' || block.type === 'ol')) {
          const custom = renderList({ block, previous: blocks[idx - 1], last: idx === blocks.length - 1, renderInline });
          if (custom) return <React.Fragment key={idx}>{custom}</React.Fragment>;
        }

        if (block.type === 'ul') {
          return (
            <ul key={idx} className="space-y-1.5 my-2">
              {block.items.map((item, liIdx) => (
                <li
                  key={liIdx}
                  style={{ paddingLeft: `${item.indent * 1.1}rem` }}
                  className="flex items-start gap-2.5"
                >
                  <span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
                  <span className="min-w-0 flex-1">{renderInline(item.text, `ul_${idx}_${liIdx}`)}</span>
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol key={idx} className="space-y-1.5 my-2">
              {block.items.map((item, liIdx) => (
                <li
                  key={liIdx}
                  style={{ paddingLeft: `${item.indent * 1.1}rem` }}
                  className="flex items-start gap-2.5"
                >
                  <span className="font-semibold text-indigo-600 dark:text-[#93A3FF] shrink-0 min-w-[1.25rem]">
                    {item.num}.
                  </span>
                  <span className="min-w-0 flex-1">{renderInline(item.text, `ol_${idx}_${liIdx}`)}</span>
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={idx} className="m-0">
            {renderInline(block.text, `p_${idx}`)}
          </p>
        );
      })}
    </div>
  );
};

export default StudyMarkdownRenderer;
