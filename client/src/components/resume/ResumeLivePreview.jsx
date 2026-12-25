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
  Eye,
} from 'lucide-react';
import { ResumePreviewDocument } from './ResumePreviewDocument';
import { useResumeStore } from '../../stores/useResumeStore';
import { triggerPdfExport } from '../../utils/pdfExport';
import { cn } from '../../utils/cn';

export const ResumeLivePreview = () => {
  const { resume, updateDesignSettings, zoomLevel, setZoomLevel, zoomIn, zoomOut, mobileView, setMobileView } = useResumeStore();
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
    ? Math.max(1, resume.design?.manualPageCount || Math.round(docHeight / baseHeight))
    : 1;

  const handleAddPage = () => {
    const currentPages = resume.design?.manualPageCount || (pageMode === 'multi' ? Math.max(1, Math.round(docHeight / baseHeight)) : 1);
    const nextPages = Math.min(5, currentPages + 1);
    updateDesignSettings({
      pageMode: 'multi',
      manualPageCount: nextPages,
    });
  };

  const handleRemovePage = () => {
    const currentPages = resume.design?.manualPageCount || (pageMode === 'multi' ? Math.max(1, Math.round(docHeight / baseHeight)) : 1);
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
    return () => observer.disconnect();
  }, [fitPage, manualZoom, baseWidth, baseHeight, setZoomLevel, resume?.id, mobileView]);

  return (
    <div className="flex flex-col h-full bg-slate-100/80 dark:bg-[#0C101C] overflow-hidden relative print:border-none print:bg-white print:h-auto print:shadow-none">
      {/* Top Preview Control Strip */}
      <div className="px-3 sm:px-4 py-2.5 bg-white dark:bg-[#111524] border-b border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2 no-print print:hidden z-10 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-violet-50 dark:bg-violet-500/15 border border-violet-200/70 dark:border-violet-400/25 text-violet-600 dark:text-violet-300 flex items-center justify-center shrink-0">
            <Eye className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-sm font-bold text-slate-900 dark:text-white tracking-tight block leading-tight">
              Live Preview
            </span>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate hidden xl:block">
              Real-time preview of your resume as you edit.
            </p>
          </div>
        </div>

        {/* Studio Controls: Page 1 of 1, A4, + Add Page, Fit Page, Print */}
        <div className="flex items-center gap-1.5 flex-wrap max-w-full">
          <span className="h-8 px-2.5 rounded-[9px] bg-[#F8FAFC] dark:bg-[#111A29] border border-[#DCE3EE] dark:border-[#303C50] text-[11px] font-medium text-[#64748B] dark:text-[#A8B5CA] hidden sm:inline-flex items-center whitespace-nowrap">
            Page 1 of {totalDocPages}
          </span>

          <div className="relative flex items-center">
            <select
              aria-label="Select paper size"
              value={pageSize}
              onChange={(e) => updateDesignSettings({ pageSize: e.target.value })}
              className="h-8 pl-2 sm:pl-2.5 pr-6 rounded-[9px] bg-[#F8FAFC] dark:bg-[#1B2436] hover:bg-slate-100 dark:hover:bg-[#222E45] text-[#0F172A] dark:text-[#F8FAFC] border border-[#DCE3EE] dark:border-[#303C50] text-xs font-semibold transition-all cursor-pointer focus:outline-none focus:border-[#5064F5] appearance-none"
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
            title="Add extra page"
            className="h-8 px-2 sm:px-2.5 rounded-[9px] bg-[#F8FAFC] dark:bg-[#1B2436] hover:bg-slate-100 dark:hover:bg-[#222E45] hover:border-[#5064F5]/50 text-[#0F172A] dark:text-[#F8FAFC] border border-[#DCE3EE] dark:border-[#303C50] text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1 active:scale-[0.98] whitespace-nowrap"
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
              className="w-8 h-8 rounded-[9px] bg-[#F8FAFC] dark:bg-[#1B2436] hover:bg-rose-500/10 hover:border-rose-500/40 text-[#64748B] hover:text-rose-500 border border-[#DCE3EE] dark:border-[#303C50] transition-all cursor-pointer flex items-center justify-center"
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
            className="h-8 px-2 sm:px-2.5 rounded-[9px] bg-[#F8FAFC] dark:bg-[#1B2436] hover:bg-slate-100 dark:hover:bg-[#222E45] hover:border-[#5064F5]/50 text-[#0F172A] dark:text-[#F8FAFC] border border-[#DCE3EE] dark:border-[#303C50] text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1 active:scale-[0.98] whitespace-nowrap"
          >
            <Maximize2 className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A8B5CA]" />
            <span className="hidden sm:inline">{fitLabel}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            title="Print or Export Vector PDF (Ctrl+P)"
            className="h-8 px-2 sm:px-2.5 rounded-[9px] bg-[#F8FAFC] dark:bg-[#1B2436] hover:bg-slate-100 dark:hover:bg-[#222E45] hover:border-[#5064F5]/50 text-[#0F172A] dark:text-[#F8FAFC] border border-[#DCE3EE] dark:border-[#303C50] text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1 active:scale-[0.98] whitespace-nowrap"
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
              className="lg:hidden w-8 h-8 rounded-[9px] border border-[#DCE3EE] dark:border-[#303C50] bg-[#F8FAFC] dark:bg-[#1B2436] text-[#64748B] hover:text-[#0F172A] dark:hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Centered A4 Document Canvas (Navy Backdrop Matching Dark #111A29 / Light #F1F5F9) */}
      <div
        ref={canvasRef}
        className={cn(
          'flex-1 overflow-auto flex justify-center relative custom-scrollbar select-none bg-[#F1F5F9] dark:bg-[#111A29] resume-canvas-scroll print:p-0 print:m-0 print:overflow-visible print:bg-white print:block',
          'items-start p-4 sm:p-6'
        )}
      >
        <div
          className="flex flex-col items-center overflow-clip print:overflow-visible resume-zoom-wrapper print:my-0 print:pb-0 print:w-full print:min-w-0 print:block shrink-0"
          style={{
            width: `${Math.round(baseWidth * zoomLevel)}px`,
            height: `${Math.round(docHeight * zoomLevel)}px`,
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
