import React, { useRef, useEffect } from 'react';
import {
  Plus,
  Minus,
  Maximize2,
  Printer,
  Download,
  Trash2,
  ChevronDown,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { ResumePreviewDocument } from './ResumePreviewDocument';
import { useResumeStore } from '../../stores/useResumeStore';
import { triggerPdfExport } from '../../utils/pdfExport';
import { cn } from '../../utils/cn';

export const ResumeLivePreview = () => {
  const { resume, updateDesignSettings, zoomLevel, setZoomLevel, zoomIn, zoomOut, mobileView, setMobileView } = useResumeStore();
  const [page, setPage] = React.useState(1);
  const canvasRef = useRef(null);

  const PAGE_DIMENSIONS = {
    a4: { id: 'a4', width: 794, height: 1123, label: 'A4', fullLabel: 'A4 (210 × 297 mm)', printSize: '210mm 297mm' },
    letter: { id: 'letter', width: 816, height: 1056, label: 'US Letter', fullLabel: 'US Letter (8.5 × 11 in)', printSize: '8.5in 11in' },
    legal: { id: 'legal', width: 816, height: 1344, label: 'US Legal', fullLabel: 'US Legal (8.5 × 14 in)', printSize: '8.5in 14in' },
    executive: { id: 'executive', width: 696, height: 1008, label: 'Executive', fullLabel: 'Executive (7.25 × 10.5 in)', printSize: '7.25in 10.5in' },
  };

  const pageSize = resume.design?.pageSize || 'a4';
  const pageMode = resume.design?.pageMode || 'single';
  const currentDim = PAGE_DIMENSIONS[pageSize] || PAGE_DIMENSIONS.a4;
  const isLetter = pageSize === 'letter';
  const baseWidth = currentDim.width;
  const baseHeight = currentDim.height;

  const [docHeight, setDocHeight] = React.useState(baseHeight);

  // Dynamically observe rendered document height for accurate multi-page zoom container scaling
  useEffect(() => {
    const el = canvasRef.current?.querySelector('#resume-preview-document');
    if (!el) return;
    const updateHeight = () => {
      if (el.offsetHeight > 0) {
        setDocHeight(el.offsetHeight);
      }
    };
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [baseHeight, pageSize, pageMode, resume]);

  const handlePrint = () => {
    triggerPdfExport(resume);
  };

  const totalDocPages = resume.design?.pageMode === 'multi'
    ? Math.max(1, resume.design?.manualPageCount || 1, Math.round(docHeight / baseHeight))
    : 1;

  const pageHeight = baseHeight * zoomLevel;
  const goToPage = (number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.scrollTop = (number - 1) * pageHeight;
  };

  const handleAddPage = () => {
    const currentPages = totalDocPages;
    const nextPages = Math.min(5, currentPages + 1);
    updateDesignSettings({
      pageMode: 'multi',
      manualPageCount: nextPages,
    });
  };

  const handleRemovePage = () => {
    const currentPages = totalDocPages;
    if (currentPages <= 2) {
      updateDesignSettings({
        pageMode: 'single',
        manualPageCount: 1,
      });
    } else {
      updateDesignSettings({
        pageMode: 'multi',
        manualPageCount: currentPages - 1,
      });
    }
  };

  const [fitPage, setFitPage] = React.useState(false);
  const [manualZoom, setManualZoom] = React.useState(false);
  const fitLabel = fitPage ? 'Fit Width' : 'Fit Page';

  useEffect(() => {
    if (manualZoom) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(([{ contentRect }]) => {
      const { width, height } = contentRect;
      if (!width || !height) return;
      const scale = Math.min(1, width / baseWidth, fitPage ? height / baseHeight : 1);
      setZoomLevel(Math.floor(scale * 100) / 100);
    });
    observer.observe(canvas);
    canvas.scrollTop = 0;
    setPage(1);
    return () => observer.disconnect();
  }, [fitPage, manualZoom, baseWidth, baseHeight, setZoomLevel, resume?.id, mobileView]);

  return (
    <div className="flex flex-col h-full bg-slate-100/80 dark:bg-app-bg overflow-hidden relative print:border-none print:bg-white print:h-auto print:shadow-none">
      {/* Top Preview Control Strip */}
      <div className="px-3 sm:px-4 py-2.5 bg-white dark:bg-app-card border-b border-slate-200 dark:border-app-border flex flex-wrap items-center justify-between gap-2 no-print print:hidden z-10 shrink-0">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Live preview</h2>
        <div className="flex items-center gap-1.5 flex-wrap max-w-full">

          <div className="relative flex items-center">
            <select
              aria-label="Select paper size"
              value={pageSize}
              onChange={(e) => updateDesignSettings({ pageSize: e.target.value })}
              className="h-8 pl-2 sm:pl-2.5 pr-6 rounded-[9px] bg-transparent dark:bg-transparent hover:bg-slate-100 dark:hover:bg-[#222E45] text-[#0F172A] dark:text-[#F8FAFC] border border-transparent text-xs font-semibold transition-all cursor-pointer focus:outline-none focus:border-[#5064F5] appearance-none"
            >
              <option value="a4">A4</option>
              <option value="letter">US Letter</option>
              <option value="legal">US Legal</option>
              <option value="executive">Executive</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A8B5CA] absolute right-2 pointer-events-none" />
          </div>

          <button
            type="button"
            onClick={handleAddPage}
            disabled={totalDocPages >= 5}
            title="Add extra page"
            className="h-8 px-2 sm:px-2.5 rounded-[9px] bg-transparent dark:bg-transparent hover:bg-slate-100 dark:hover:bg-[#222E45] hover:border-[#5064F5]/50 text-[#0F172A] dark:text-[#F8FAFC] border border-transparent text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1 active:scale-[0.98] whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Add Page</span>
          </button>

          {totalDocPages > 1 && (
            <button
              type="button"
              onClick={handleRemovePage}
              title="Remove extra page"
              aria-label="Remove extra page"
              className="w-8 h-8 rounded-[9px] bg-transparent dark:bg-transparent hover:bg-rose-500/10 hover:border-rose-500/40 text-[#64748B] hover:text-rose-500 border border-transparent transition-all cursor-pointer flex items-center justify-center"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Zoom Out / Percentage / Zoom In */}
          <div className="inline-flex items-center h-8 rounded-[9px] bg-[#F8FAFC] dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] overflow-hidden shrink-0">
            <button
              type="button"
              onClick={() => {
                setManualZoom(true);
                zoomOut();
              }}
              title="Zoom out"
              aria-label="Zoom out"
              className="w-7 h-full flex items-center justify-center text-[#64748B] dark:text-[#A8B5CA] hover:bg-slate-100 dark:hover:bg-[#222E45] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-[11px] font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC] min-w-[40px] text-center select-none">
              {Math.round((zoomLevel || 1) * 100)}%
            </span>
            <button
              type="button"
              onClick={() => {
                setManualZoom(true);
                zoomIn();
              }}
              title="Zoom in"
              aria-label="Zoom in"
              className="w-7 h-full flex items-center justify-center text-[#64748B] dark:text-[#A8B5CA] hover:bg-slate-100 dark:hover:bg-[#222E45] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setManualZoom(false);
              setFitPage((current) => !current);
            }}
            title={fitLabel} aria-label={fitLabel}
            className="h-8 px-2 sm:px-2.5 rounded-[9px] bg-transparent dark:bg-transparent hover:bg-slate-100 dark:hover:bg-[#222E45] hover:border-[#5064F5]/50 text-[#0F172A] dark:text-[#F8FAFC] border border-transparent text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1 active:scale-[0.98] whitespace-nowrap"
          >
            <Maximize2 className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A8B5CA]" />
            <span className="hidden sm:inline">{fitLabel}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            title="Print or Export Vector PDF (Ctrl+P)"
            className="h-8 px-2 sm:px-2.5 rounded-[9px] bg-transparent dark:bg-transparent hover:bg-slate-100 dark:hover:bg-[#222E45] hover:border-[#5064F5]/50 text-[#0F172A] dark:text-[#F8FAFC] border border-transparent text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1 active:scale-[0.98] whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A8B5CA]" />
            <span className="hidden sm:inline">Print</span>
          </button>

          {/* Close preview on mobile to return to editor */}
          {mobileView === 'preview' && (
            <button
              type="button"
              onClick={() => setMobileView('editor')}
              title="Close Preview (Back to Editor)"
              className="lg:hidden w-8 h-8 rounded-[9px] border border-transparent bg-transparent dark:bg-transparent text-[#64748B] hover:text-[#0F172A] dark:hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Centered A4 Document Canvas (Navy Backdrop Matching Dark #111A29 / Light #F1F5F9) */}
      <div
        ref={canvasRef}
        onScroll={({ currentTarget }) => {
          const center = currentTarget.scrollTop + Math.min(currentTarget.clientHeight, pageHeight) / 2;
          if (currentTarget.scrollTop > 0 && currentTarget.scrollTop + currentTarget.clientHeight >= currentTarget.scrollHeight - 1) return setPage(totalDocPages);
          setPage(Math.min(totalDocPages, Math.floor(center / pageHeight) + 1));
        }}
        className={cn(
          'min-h-0 flex-1 overflow-auto flex relative custom-scrollbar select-none bg-[#f6f8fc] dark:bg-app-bg resume-canvas-scroll print:p-0 print:m-0 print:overflow-visible print:bg-white print:block',
          'items-start px-4 pt-4 pb-20 sm:px-6'
        )}
      >
        <div
          className="mx-auto flex flex-col items-center overflow-clip print:overflow-visible resume-zoom-wrapper print:my-0 print:pb-0 print:w-full print:min-w-0 print:block shrink-0"
          style={{
            width: `${Math.round(baseWidth * zoomLevel)}px`,
            height: `${Math.round(Math.max(docHeight, totalDocPages * baseHeight) * zoomLevel)}px`,
          }}
        >
          <div
            style={{
              transform: `scale(${zoomLevel})`,
              transformOrigin: 'top center',
              width: `${baseWidth}px`,
              minHeight: `${baseHeight}px`,
            }}
            className="shadow-[0_18px_50px_rgba(15,23,42,0.18)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.75)] ring-1 ring-black/10 dark:ring-white/15 rounded-xs resume-zoom-container print:shadow-none print:ring-0 print:m-0 print:w-full"
          >
            <ResumePreviewDocument />
          </div>
        </div>
      </div>

      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center rounded-full bg-slate-950 px-1 py-0.5 text-[11px] font-medium tabular-nums text-white shadow-md ring-1 ring-white/15 print:hidden">
        <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => goToPage(page - 1)} className="grid size-8 sm:size-7 place-items-center rounded-full hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white disabled:opacity-35"><ChevronLeft size={16} /></button>
        <span className="min-w-8 text-center">{Math.min(page, totalDocPages)} / {totalDocPages}</span>
        <button type="button" aria-label="Next page" disabled={page >= totalDocPages} onClick={() => goToPage(page + 1)} className="grid size-8 sm:size-7 place-items-center rounded-full hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white disabled:opacity-35"><ChevronRight size={16} /></button>
        <span className="mx-0.5 h-3 w-px bg-white/25" />
        <button type="button" aria-label="Zoom out" disabled={zoomLevel <= 0.28} onClick={zoomOut} className="grid size-8 sm:size-7 place-items-center rounded-full hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white disabled:opacity-35"><Minus size={15} /></button>
        <span className="min-w-8 text-center">{Math.round(zoomLevel * 100)}%</span>
        <button type="button" aria-label="Zoom in" disabled={zoomLevel >= 1.5} onClick={zoomIn} className="grid size-8 sm:size-7 place-items-center rounded-full hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white disabled:opacity-35"><Plus size={15} /></button>
      </div>

      {/* Embedded Print Stylesheet for Pristine Vector PDF Output */}
      <style>{`
        @media print {
          @page {
            size: ${currentDim.printSize};
            margin: 0 !important;
          }
          *, *::before, *::after {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            box-sizing: border-box !important;
          }
          html, body {
            background: #ffffff !important;
            color: #000000 !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            ${pageMode === 'single'
          ? `height: 100% !important; max-height: 100% !important; overflow: hidden !important; page-break-after: avoid !important; break-after: avoid !important;`
          : `height: auto !important; max-height: none !important; overflow: visible !important;`
        }
          }
          /* Strictly hide all application chrome - NEVER hide resume content */
          nav,
          aside,
          footer,
          .no-print,
          .print\\:hidden,
          [role="dialog"],
          [role="tooltip"],
          .resume-editor-panel,
          .resume-utility-dock,
          .resume-zoom-controls,
          .resume-page-badge {
            display: none !important;
          }
          /* Ensure candidate personal header is strictly visible */
          .resume-candidate-header,
          #resume-preview-document .resume-candidate-header,
          #resume-preview-document [data-header] {
            display: block !important;
            visibility: visible !important;
            opacity: 1 !important;
          }
          #root,
          main,
          .resume-canvas-scroll {
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            ${pageMode === 'single'
          ? `height: 100% !important; max-height: 100% !important; overflow: hidden !important;`
          : `height: auto !important; max-height: none !important; overflow: visible !important;`
        }
            background: #ffffff !important;
            border: none !important;
            box-shadow: none !important;
            display: block !important;
          }
          .resume-zoom-wrapper {
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            ${pageMode === 'single'
          ? `height: 100% !important; max-height: 100% !important; overflow: hidden !important;`
          : `height: auto !important; max-height: none !important; overflow: visible !important;`
        }
            min-width: 0 !important;
            display: block !important;
          }
          .resume-zoom-container {
            transform: none !important;
            margin: 0 auto !important;
            width: 100% !important;
            ${pageMode === 'single'
          ? `height: 100% !important; max-height: 100% !important; overflow: hidden !important;`
          : `height: auto !important; max-height: none !important; overflow: visible !important;`
        }
            box-shadow: none !important;
            border: none !important;
          }
          #resume-preview-document {
            box-shadow: none !important;
            border: none !important;
            margin: 0 auto !important;
            width: ${currentDim.printSize.split(' ')[0]} !important;
            ${pageMode === 'single'
          ? `height: ${isLetter ? '10.98in' : '296.5mm'} !important; max-height: ${isLetter ? '10.98in' : '296.5mm'} !important; overflow: hidden !important; page-break-after: avoid !important; break-after: avoid !important;`
          : `min-height: ${isLetter ? '11in' : '297mm'} !important; height: auto !important; max-height: none !important; overflow: visible !important;`
        }
          }
          #resume-preview-content {
            transform: scale(var(--resume-scale, 1)) !important;
            transform-origin: top left !important;
            width: calc(100% / var(--resume-scale, 1)) !important;
          }
          section, .break-inside-avoid {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
        }
      `}</style>
    </div>
  );
};
