import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AcademicNotesRenderer, parseAcademicBlocks } from './AcademicNotesRenderer';

const A4_WIDTH_PX = 794; // 210mm @ 96dpi
const A4_HEIGHT_PX = 1123; // 297mm @ 96dpi

function estimateBlockHeightPx(b) {
  if (!b) return 24;
  if (b.type === 'h1') return 64;
  if (b.type === 'h2') return 48;
  if (b.type === 'h3') return 36;
  if (b.type === 'hr') return 20;
  if (b.type === 'mermaid') return 260;
  if (b.type === 'math') return 56;
  if (b.type === 'code') return Math.min(380, 32 + (b.code.split('\n').length * 18));
  if (b.type === 'callout') return 34 + (b.lines.length * 24);
  if (b.type === 'table') return 44 + (b.rows.length * 30);
  if (b.type === 'ul' || b.type === 'ol') return 16 + (b.items.length * 26);
  const chars = String(b.text || '').length;
  return Math.max(28, Math.ceil(chars / 82) * 23 + 10);
}

export const PaginatedA4NotesViewer = ({
  content = '',
  subject = 'General',
  noteStyle = 'printed',
  printedConfig = null,
  handwritingFont = "'Segoe UI', Georgia, Cambria, serif",
  handwritingInk = '#111827',
  formatLabel = '',
  citations = [],
  fitMode = 'width',
  zoomPct = 100,
  showThumbnails = false,
  currentPage = 1,
  onPageChange,
  onTotalPagesChange,
  scrollRequest,
}) => {
  const containerRef = useRef(null);
  const measureRef = useRef(null);
  const pageRefs = useRef([]);
  const [viewportSize, setViewportSize] = useState({ w: 900, h: 680 });
  const [measuredHeights, setMeasuredHeights] = useState({});

  const blocks = useMemo(() => parseAcademicBlocks(content), [content]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth && el.clientHeight) setViewportSize({ w: el.clientWidth, h: el.clientHeight });
    };
    update();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);

  // Measure actual rendered block heights in offscreen A4-width container (including Mermaid/KaTeX)
  useEffect(() => {
    setMeasuredHeights({});
    const measure = () => {
      const root = measureRef.current;
      if (!root) return;
      const next = {};
      root.querySelectorAll('[data-block-idx]').forEach((node) => {
        const idx = Number(node.getAttribute('data-block-idx'));
        const h = Math.ceil(node.getBoundingClientRect().height || node.offsetHeight || 0);
        // Match the renderer's space-y-2.5 gap between adjacent blocks.
        if (h > 0) next[idx] = h + 10;
      });
      if (Object.keys(next).length > 0) setMeasuredHeights(next);
    };
    const raf = requestAnimationFrame(measure);
    const t1 = setTimeout(measure, 300);
    const t2 = setTimeout(measure, 850);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [blocks, noteStyle, handwritingFont, printedConfig]);

  const pages = useMemo(() => {
    if (blocks.length === 0) return [[]];
    const MAX_BODY_H = 905; // Reserve space for margins, heading, format label and footer.
    const out = [];
    let cur = [];
    let curH = 0;

    blocks.forEach((b, i) => {
      const h = measuredHeights[i] || estimateBlockHeightPx(b);
      if (cur.length > 0 && curH + h > MAX_BODY_H && out.length < 49) {
        out.push(cur);
        cur = [b];
        curH = h;
      } else {
        cur.push(b);
        curH += h;
      }
    });
    if (cur.length > 0) out.push(cur);
    return out.slice(0, 50);
  }, [blocks, measuredHeights]);

  const totalPages = pages.length;

  useEffect(() => {
    onTotalPagesChange?.(totalPages);
  }, [totalPages, onTotalPagesChange]);

  // Scroll events update the counter without triggering another scroll.
  const scrollToPage = (page) => {
    const target = pageRefs.current[page - 1];
    if (target) containerRef.current?.scrollTo({ top: target.offsetTop - 8, left: 0 });
  };
  React.useLayoutEffect(() => {
    if (scrollRequest) scrollToPage(scrollRequest.page);
  }, [scrollRequest]);

  const handleScroll = () => {
    const sc = containerRef.current;
    if (!sc || totalPages <= 1) return;
    const center = sc.scrollTop + sc.clientHeight / 2;
    let bestIdx = 0;
    let bestDist = Infinity;
    pageRefs.current.slice(0, totalPages).forEach((el, idx) => {
      if (!el) return;
      const dist = Math.abs(el.offsetTop + el.offsetHeight / 2 - center);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });
    if (bestIdx + 1 !== currentPage) {
      onPageChange?.(bestIdx + 1);
    }
  };

  // Compute physical scale for Fit Page / Fit Width / Zoom
  const baseScale = useMemo(() => {
    const availW = Math.max(1, viewportSize.w - 16);
    const availH = Math.max(1, viewportSize.h - 16);
    if (fitMode === 'width') {
      return Math.min(1.5, availW / A4_WIDTH_PX);
    }
    // Fit Page: entire 210x297mm page visible in viewport
    return Math.min(availW / A4_WIDTH_PX, availH / A4_HEIGHT_PX);
  }, [viewportSize, fitMode]);

  const scale = baseScale * (zoomPct / 100);
  const scaledW = Math.round(A4_WIDTH_PX * scale);
  const scaledH = Math.round(A4_HEIGHT_PX * scale);
  const isHandwritten = noteStyle === 'handwritten';
  const activeBodyFont = isHandwritten
    ? handwritingFont
    : (printedConfig?.bodyFont || "'Noto Sans', 'Segoe UI', 'Nirmala UI', system-ui, sans-serif");
  const activeInk = isHandwritten
    ? handwritingInk
    : (printedConfig?.ink || '#1E293B');
  const activeAccent = printedConfig?.accent || '#6D4AFF';
  const activeHeadingBg = printedConfig?.headingBg || '#EDE9FE';

  return (
    <div className="flex-1 min-h-0 flex overflow-hidden bg-[#E2E8F0] dark:bg-[#0B1120]">
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .sv-a4-page {
            box-shadow: none !important;
            margin: 0 !important;
            page-break-after: always;
            break-after: page;
          }
        }
        .sv-printed-styled h1 {
          font-family: var(--sv-printed-h1-font, Georgia, Cambria, serif);
          border-bottom-color: var(--sv-printed-accent, #6D4AFF) !important;
        }
        .sv-printed-styled h2 {
          background-color: var(--sv-printed-h2-bg, #EDE9FE) !important;
        }
      `}</style>

      {/* Offscreen A4-width block height measurement container for accurate pagination */}
      <div
        ref={measureRef}
        className={isHandwritten ? '' : 'sv-printed-styled'}
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: '-99999px',
          top: 0,
          width: `${A4_WIDTH_PX - (isHandwritten ? 4 : 2)}px`,
          padding: '54px 58px',
          visibility: 'hidden',
          pointerEvents: 'none',
          fontFamily: activeBodyFont,
          '--sv-printed-h1-font': printedConfig?.headingFont || 'Georgia, Cambria, serif',
        }}
      >
        {blocks.map((b, bi) => (
          <div key={bi} data-block-idx={bi}>
            <AcademicNotesRenderer blocksOverride={[b]} styleMode={noteStyle} />
          </div>
        ))}
      </div>

      {/* Optional Collapsible Page Thumbnails Rail */}
      {showThumbnails && (
        <div className="no-print w-28 shrink-0 border-r border-[#CBD5E1] dark:border-[#24324E] bg-[#F8FAFC] dark:bg-[#0F172A] overflow-y-auto p-2 space-y-2">
          {pages.map((_, idx) => {
            const active = idx + 1 === currentPage;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  onPageChange?.(idx + 1);
                  scrollToPage(idx + 1);
                }}
                className={`w-full aspect-[210/297] bg-white border text-[10px] font-bold flex flex-col items-center justify-center cursor-pointer transition-all ${
                  active ? 'border-2 border-[#6D4AFF] text-[#6D4AFF] shadow-sm' : 'border-[#CBD5E1] text-[#64748B] hover:border-[#6D4AFF]/50'
                }`}
              >
                <span>Page</span>
                <span className="text-xs">{idx + 1}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Continuous Vertical Multi-Page A4 Scroller */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="relative flex-1 min-w-0 min-h-0 overflow-auto overscroll-contain p-2 flex flex-col gap-3"
      >
        {pages.map((pageBlocks, idx) => (
          <div
            key={idx}
            ref={(el) => { pageRefs.current[idx] = el; }}
            style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
            className="shrink-0 relative mx-auto overflow-clip"
          >
            <div
              className={`sv-a4-page ${isHandwritten ? '' : 'sv-printed-styled'} bg-white shadow-md border border-[#CBD5E1] dark:border-[#1E293B] relative overflow-hidden flex flex-col justify-between`}
              style={{
                width: `${A4_WIDTH_PX}px`,
                height: `${A4_HEIGHT_PX}px`,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
                padding: '54px 58px',
                borderRadius: '0px',
                fontFamily: activeBodyFont,
                color: activeInk,
                '--sv-printed-accent': activeAccent,
                '--sv-printed-h2-bg': activeHeadingBg,
                '--sv-printed-h1-font': printedConfig?.headingFont || 'Georgia, Cambria, serif',
                backgroundImage: isHandwritten
                  ? 'repeating-linear-gradient(transparent, transparent 25px, #E2E8F0 26px)'
                  : 'none',
                borderLeft: isHandwritten ? '3px solid #FCA5A5' : undefined,
              }}
            >
              {/* Large Centered Diagonal SkillVerse AI Watermark (-35deg, 13% opacity, brand purple) */}
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 flex items-center justify-center z-0 overflow-hidden"
              >
                <div
                  style={{
                    transform: 'rotate(-35deg)',
                    width: '76%',
                    textAlign: 'center',
                    fontFamily: "'Segoe UI', system-ui, sans-serif",
                    fontSize: '66px',
                    fontWeight: 900,
                    letterSpacing: '0.06em',
                    color: '#6D4AFF',
                    opacity: 0.13,
                    whiteSpace: 'nowrap',
                  }}
                >
                  SkillVerse AI
                </div>
              </div>

              {/* Minimal SkillVerse Header */}
              <div className="relative z-10 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#64748B] border-b border-[#E2E8F0] pb-2 mb-3 shrink-0">
                <span className="inline-flex items-center gap-1.5">
                  <svg viewBox="0 0 32 32" className="w-3.5 h-3.5 shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect width="32" height="32" rx="8" fill="#6D4AFF" />
                    <path d="M7.5 12.5C7.5 10.5 9.3 9.5 11.4 9.5C13.2 9.5 14.3 10.4 14.3 11.8C14.3 13.2 13 13.9 11 14.3C9 14.8 7.5 15.5 7.5 17.2C7.5 19.1 9.1 20.3 11.4 20.3C13.4 20.3 14.8 19.3 15 17.7" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
                    <path d="M17.5 10L21 20L24.5 10" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span>SKILLVERSE AI / {subject}</span>
                </span>
                <span>{isHandwritten ? 'HANDWRITTEN NOTES' : 'ACADEMIC NOTES'}</span>
              </div>

              {/* Physical A4 Page Body */}
              <div className="relative z-10 flex-1 min-h-0 overflow-hidden">
                {idx === 0 && formatLabel && (
                  <div className={`text-[10px] font-bold uppercase tracking-widest mb-1 ${isHandwritten ? 'text-[#4338CA]' : 'text-[#4C1D95]'}`}>
                    {formatLabel}
                  </div>
                )}
                <AcademicNotesRenderer blocksOverride={pageBlocks} styleMode={noteStyle} />

                {idx === totalPages - 1 && citations.length > 0 && (
                  <div className="mt-4 pt-2.5 border-t border-[#E2E8F0] text-[10.5px] text-[#475569]">
                    <div className="font-bold text-[#111827] mb-0.5">Verified Sources</div>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {citations.slice(0, 5).map((c, ci) => (
                        <li key={ci}>
                          {c.url ? (
                            <a href={c.url} target="_blank" rel="noreferrer" className="text-[#4F46E5] underline">
                              {c.title}
                            </a>
                          ) : (
                            <span>{c.title}{c.page ? ` (Page ${c.page})` : ''}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Numbered Footer (pinned to physical bottom of every A4 page) */}
              <div className="relative z-10 mt-auto pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-[10px] font-semibold text-[#64748B] shrink-0">
                <span>Generated by SkillVerse AI • {isHandwritten ? 'Handwritten style' : 'Printed style'}</span>
                <span>{idx + 1} / {totalPages}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PaginatedA4NotesViewer;
