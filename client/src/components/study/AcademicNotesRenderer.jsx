import React, { useEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import mermaid from 'mermaid';

let mermaidInitDone = false;
function ensureMermaidInit() {
  if (mermaidInitDone) return;
  try {
    mermaid.initialize({ startOnLoad: false, theme: 'default', securityLevel: 'loose' });
    mermaidInitDone = true;
  } catch {}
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

const InlineMermaidDiagram = ({ code, handwritten }) => {
  const [svg, setSvg] = useState('');
  const [err, setErr] = useState('');
  const idRef = useRef(`ac_mmd_${Math.random().toString(36).slice(2, 9)}`);

  useEffect(() => {
    let active = true;
    ensureMermaidInit();
    (async () => {
      try {
        const res = await mermaid.render(`${idRef.current}_${Date.now()}`, sanitizeMermaid(code));
        if (active) { setSvg(res.svg || ''); setErr(''); }
      } catch (e) {
        if (active) setErr(e?.message || 'Diagram syntax error');
      }
    })();
    return () => { active = false; };
  }, [code]);

  return (
    <div className={`my-3 rounded-lg border p-3 bg-white flex justify-center overflow-x-auto ${handwritten ? 'border-[#93C5FD]' : 'border-[#CBD5E1]'}`}>
      {err ? (
        <pre className="text-xs text-slate-700 font-mono whitespace-pre-wrap">{code}</pre>
      ) : (
        <div dangerouslySetInnerHTML={{ __html: svg }} />
      )}
    </div>
  );
};

function renderMathHtml(expr, displayMode = false) {
  try {
    return katex.renderToString(expr.trim(), { displayMode, throwOnError: false, strict: false });
  } catch {
    return expr;
  }
}

function renderInline(text, handwritten = false) {
  const parts = String(text || '').split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|==[^=]+==|`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
  return parts.map((tok, i) => {
    if (!tok) return null;
    if (tok.startsWith('$$') && tok.endsWith('$$')) {
      return <div key={i} className="my-2 overflow-x-auto text-center" dangerouslySetInnerHTML={{ __html: renderMathHtml(tok.slice(2, -2), true) }} />;
    }
    if (tok.startsWith('$') && tok.endsWith('$') && tok.length > 2) {
      return <span key={i} className="inline-block align-middle px-0.5" dangerouslySetInnerHTML={{ __html: renderMathHtml(tok.slice(1, -1), false) }} />;
    }
    if (tok.startsWith('==') && tok.endsWith('==') && tok.length > 4) {
      return <mark key={i} className="bg-[#FEF08A] text-[#111827] px-1 rounded-sm">{tok.slice(2, -2).replace(/\*\*/g, '')}</mark>;
    }
    if (tok.startsWith('`') && tok.endsWith('`')) {
      return <code key={i} className="px-1.5 py-0.5 rounded bg-[#F1F5F9] text-[#4338CA] font-mono text-[12px]">{tok.slice(1, -1)}</code>;
    }
    if (tok.startsWith('**') && tok.endsWith('**')) {
      const inner = tok.slice(2, -2);
      return <strong key={i} className={`font-bold ${handwritten ? 'text-[#1E3A8A]' : 'text-[#0F172A]'}`}>{inner.includes('==') ? renderInline(inner, handwritten) : inner}</strong>;
    }
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
      return <em key={i}>{tok.slice(1, -1)}</em>;
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

export function parseAcademicBlocks(content = '') {
  const lines = String(content || '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) { i += 1; continue; }

    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim().toLowerCase();
      const buf = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) { buf.push(lines[i]); i += 1; }
      if (i < lines.length) i += 1;
      out.push({ type: lang === 'mermaid' ? 'mermaid' : 'code', lang, code: buf.join('\n') });
      continue;
    }

    if (trimmed.startsWith('$$')) {
      if (trimmed.length > 4 && trimmed.endsWith('$$')) {
        out.push({ type: 'math', tex: trimmed.slice(2, -2).trim() });
        i += 1;
        continue;
      }
      const buf = [trimmed.slice(2)];
      i += 1;
      while (i < lines.length && !lines[i].trim().endsWith('$$')) { buf.push(lines[i]); i += 1; }
      if (i < lines.length) { buf.push(lines[i].trim().slice(0, -2)); i += 1; }
      out.push({ type: 'math', tex: buf.join(' ').trim() });
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      out.push({ type: 'hr' });
      i += 1;
      continue;
    }

    const hm = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (hm) {
      out.push({ type: `h${Math.min(3, hm[1].length)}`, text: hm[2] });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('|') && trimmed.endsWith('|') && i + 1 < lines.length && /^\|[\s:-]+(\|[\s:-]+)+\|$/.test(lines[i + 1].trim())) {
      const headers = trimmed.slice(1, -1).split('|').map((c) => c.trim());
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        rows.push(lines[i].trim().slice(1, -1).split('|').map((c) => c.trim()));
        i += 1;
      }
      out.push({ type: 'table', headers, rows });
      continue;
    }

    if (trimmed.startsWith('>')) {
      const bq = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        bq.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      out.push({ type: 'callout', lines: bq });
      continue;
    }

    if (/^[-*+]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, '').replace(/^\[[ xX]\]\s+/, ''));
        i += 1;
      }
      out.push({ type: 'ul', items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      out.push({ type: 'ol', items });
      continue;
    }

    const pLines = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|```|\$\$|>|[-*+]\s|\d+\.\s|\|)/.test(lines[i].trim())) {
      pLines.push(lines[i].trim());
      i += 1;
    }
    out.push({ type: 'p', text: pLines.join(' ') });
  }
  return out;
}

export const AcademicNotesRenderer = ({ content = '', styleMode = 'printed', blocksOverride = null }) => {
  const handwritten = styleMode === 'handwritten';
  const blocks = useMemo(() => (Array.isArray(blocksOverride) ? blocksOverride : parseAcademicBlocks(content)), [content, blocksOverride]);

  return (
    <div className={`space-y-2.5 text-[14px] leading-relaxed ${handwritten ? 'text-[#1E3A8A]' : 'text-[#1E293B]'}`}>
      {blocks.map((b, idx) => {
        if (b.type === 'hr') return <hr key={idx} className="my-3 border-[#E2E8F0]" />;
        if (b.type === 'h1') {
          return (
            <h1 key={idx} className={`text-2xl font-extrabold text-center pb-2 mb-3 border-b-[3px] ${handwritten ? 'text-[#1E3A8A] border-[#1E3A8A]' : 'text-[#0F172A] border-[#6D4AFF]'}`}>
              {renderInline(b.text, handwritten)}
            </h1>
          );
        }
        if (b.type === 'h2') {
          return (
            <h2
              key={idx}
              className={`text-base font-bold mt-4 mb-1.5 ${
                handwritten
                  ? 'text-[#1E40AF] border-b border-[#93C5FD] pb-0.5'
                  : 'text-[#1E1B4B] bg-[#EDE9FE] px-3 py-1.5 rounded-md'
              }`}
            >
              {renderInline(b.text, handwritten)}
            </h2>
          );
        }
        if (b.type === 'h3') {
          return (
            <h3 key={idx} className={`text-[15px] font-bold mt-3 ${handwritten ? 'text-[#1D4ED8]' : 'text-[#312E81]'}`}>
              {renderInline(b.text, handwritten)}
            </h3>
          );
        }
        if (b.type === 'mermaid') return <InlineMermaidDiagram key={idx} code={b.code} handwritten={handwritten} />;
        if (b.type === 'math') return <div key={idx} className="my-2 overflow-x-auto text-center" dangerouslySetInnerHTML={{ __html: renderMathHtml(b.tex, true) }} />;
        if (b.type === 'code') {
          return (
            <pre key={idx} className="my-2.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-3 text-[12px] font-mono text-[#0F172A] overflow-x-auto whitespace-pre-wrap">
              <code>{b.code}</code>
            </pre>
          );
        }
        if (b.type === 'callout') {
          return (
            <div key={idx} className={`my-2.5 rounded-r-lg border-l-4 border-[#2563EB] px-3.5 py-2.5 text-[13.5px] ${handwritten ? 'bg-[#FEF3C7] text-[#1E3A8A]' : 'bg-[#F0F6FA] text-[#1E293B]'}`}>
              {b.lines.map((l, li) => <p key={li} className="my-0.5">{renderInline(l, handwritten)}</p>)}
            </div>
          );
        }
        if (b.type === 'table') {
          return (
            <div key={idx} className="my-2.5 overflow-x-auto">
              <table className="w-full border-collapse text-[13px] bg-white">
                <thead>
                  <tr>
                    {b.headers.map((h, hi) => (
                      <th key={hi} className={`border border-[#CBD5E1] px-2.5 py-1.5 text-left font-bold ${handwritten ? 'bg-[#FEF3C7] text-[#1E3A8A]' : 'bg-[#EBF3FA] text-[#0F172A]'}`}>
                        {renderInline(h, handwritten)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {b.rows.map((r, ri) => (
                    <tr key={ri} className={ri % 2 === 1 && !handwritten ? 'bg-[#F8FAFC]' : ''}>
                      {r.map((c, ci) => (
                        <td key={ci} className="border border-[#CBD5E1] px-2.5 py-1.5 align-top">{renderInline(c, handwritten)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        if (b.type === 'ul') {
          return (
            <ul key={idx} className="list-disc pl-5 space-y-1 my-1.5">
              {b.items.map((it, ii) => <li key={ii}>{renderInline(it, handwritten)}</li>)}
            </ul>
          );
        }
        if (b.type === 'ol') {
          return (
            <ol key={idx} className="list-decimal pl-5 space-y-1 my-1.5">
              {b.items.map((it, ii) => <li key={ii}>{renderInline(it, handwritten)}</li>)}
            </ol>
          );
        }
        return <p key={idx} className="my-1.5">{renderInline(b.text, handwritten)}</p>;
      })}
    </div>
  );
};
export default AcademicNotesRenderer;
