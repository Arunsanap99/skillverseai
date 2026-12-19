import React, { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

function renderMathHtml(expr, displayMode = false) {
  try {
    return katex.renderToString(expr.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  } catch {
    return expr;
  }
}

function renderInline(text) {
  const parts = String(text || '').split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|`[^`]+`|\*\*[^*]+\*\*|\[Page\s+\d+\])/g);
  return parts.map((tok, i) => {
    if (!tok) return null;
    if (tok.startsWith('$$') && tok.endsWith('$$')) {
      return (
        <div
          key={i}
          className="my-2 overflow-x-auto py-1"
          dangerouslySetInnerHTML={{ __html: renderMathHtml(tok.slice(2, -2), true) }}
        />
      );
    }
    if (tok.startsWith('$') && tok.endsWith('$') && tok.length > 2) {
      return (
        <span
          key={i}
          className="inline-block align-middle px-0.5"
          dangerouslySetInnerHTML={{ __html: renderMathHtml(tok.slice(1, -1), false) }}
        />
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1E293B] text-indigo-600 dark:text-indigo-300 font-mono text-[12px]"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith('**') && tok.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-slate-900 dark:text-white">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (/^\[Page\s+\d+\]$/.test(tok)) {
      return (
        <span
          key={i}
          className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded bg-indigo-500/15 text-indigo-600 dark:text-[#93A3FF] font-mono text-[11px] font-semibold"
        >
          {tok}
        </span>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

export const StudyMarkdownRenderer = ({ content = '', className = '', compact = false }) => {
  const blocks = useMemo(() => {
    const raw = String(content || '');
    const segments = raw.split(/(```[\s\S]*?```)/g);
    return segments.filter(Boolean);
  }, [content]);

  const baseSize = compact ? 'text-[13px] leading-relaxed' : 'text-sm leading-relaxed';
  const h4Cls = compact ? 'text-xs font-bold text-slate-900 dark:text-white pt-1' : 'text-sm font-bold text-slate-900 dark:text-white pt-1';
  const h3Cls = compact ? 'text-[13px] font-bold text-slate-900 dark:text-white pt-1' : 'text-base font-bold text-slate-900 dark:text-white pt-1.5';
  const h2Cls = compact ? 'text-sm font-bold text-slate-900 dark:text-white pt-1' : 'text-lg font-bold text-slate-900 dark:text-white pt-1.5';

  return (
    <div className={`space-y-1.5 break-words ${baseSize} text-slate-700 dark:text-[#CBD5E1] ${className}`}>
      {blocks.map((seg, idx) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const inner = seg.slice(3, -3);
          const nl = inner.indexOf('\n');
          const lang = nl > -1 ? inner.slice(0, nl).trim() : '';
          const code = nl > -1 ? inner.slice(nl + 1) : inner;
          return (
            <div key={idx} className="rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-950 overflow-hidden my-2">
              {lang && (
                <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400 border-b border-slate-800">
                  {lang}
                </div>
              )}
              <pre className="p-3 overflow-x-auto text-xs font-mono text-slate-100">{code}</pre>
            </div>
          );
        }

        const lines = seg.split(/\r?\n/);
        return (
          <div key={idx} className="space-y-1.5">
            {lines.map((line, lIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return <div key={lIdx} className="h-1" />;
              if (trimmed.startsWith('### ')) {
                return (
                  <h4 key={lIdx} className={h4Cls}>
                    {renderInline(trimmed.slice(4))}
                  </h4>
                );
              }
              if (trimmed.startsWith('## ')) {
                return (
                  <h3 key={lIdx} className={h3Cls}>
                    {renderInline(trimmed.slice(3))}
                  </h3>
                );
              }
              if (trimmed.startsWith('# ')) {
                return (
                  <h2 key={lIdx} className={h2Cls}>
                    {renderInline(trimmed.slice(2))}
                  </h2>
                );
              }
              if (/^[-*]\s+/.test(trimmed)) {
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-2">
                    <span className="mt-2 w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
                    <div className="min-w-0 flex-1">{renderInline(trimmed.replace(/^[-*]\s+/, ''))}</div>
                  </div>
                );
              }
              return <div key={lIdx}>{renderInline(line)}</div>;
            })}
          </div>
        );
      })}
    </div>
  );
};

export default StudyMarkdownRenderer;
