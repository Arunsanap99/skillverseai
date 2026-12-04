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

  const handleFitToPage = () => {
    if (!canvasRef.current) return;
    const containerWidth = canvasRef.current.clientWidth;
    const containerHeight = canvasRef.current.clientHeight;
    const isMobile = containerWidth < 640;
    const padX = isMobile ? 24 : 48;
    const padY = isMobile ? 24 : 40;
    const availableW = Math.max(220, containerWidth - padX);
    const availableH = Math.max(260, containerHeight - padY);
    const ratioW = availableW / baseWidth;
    const ratioH = availableH / baseHeight;
    const fitted = Math.min(1.05, Math.max(0.28, Math.floor(Math.min(ratioW, ratioH) * 100) / 100));
    setZoomLevel(fitted);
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

  // Default to 100% zoom on desktop (>= 1024px) and clean width-fit zoom on mobile/tablet
  useEffect(() => {
    const syncZoomForViewport = () => {
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        const containerWidth = canvasRef.current?.clientWidth || window.innerWidth;
        const availableW = Math.max(260, containerWidth - 24);
        const fittedW = Math.min(0.95, Math.max(0.34, Math.floor((availableW / baseWidth) * 100) / 100));
        setZoomLevel(fittedW);
      } else {
        setZoomLevel(1.0);
      }
      if (canvasRef.current) {
        canvasRef.current.scrollTop = 0;
      }
    };

    const rafId = requestAnimationFrame(syncZoomForViewport);
    return () => cancelAnimationFrame(rafId);
  }, [resume?.id, mobileView, baseWidth, setZoomLevel]);

  return (
    <div className="flex flex-col h-full bg-[#F1F5F9] dark:bg-[#111A29] overflow-hidden relative print:border-none print:bg-white print:h-auto print:shadow-none">
      {/* Top Preview Control Strip Matching Reference (Single Compact Row on Desktop, Clean Wrap on Mobile) */}
      <div className="px-3 sm:px-4 py-2.5 bg-white dark:bg-[#161D2E] border-b border-[#DCE3EE] dark:border-[#303C50] flex flex-wrap items-center justify-between gap-2 no-print print:hidden z-10 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-[9px] bg-[#5064F5]/12 border border-[#5064F5]/25 text-[#5064F5] dark:text-[#7B8CFF] flex items-center justify-center shrink-0">
            <Eye className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight block leading-tight">
              Live Preview
            </span>
            <p className="text-[11px] text-[#64748B] dark:text-[#A8B5CA] font-medium truncate hidden xl:block">
              Real-time preview of your resume as you edit.
            </p>
          </div>
        </div>

        {/* Studio Controls: Page 1 of 1, A4, + Add Page, Fit Page, Print */}
        <div className="flex items-center gap-1.5 flex-wrap shrink-0">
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

          <button
            type="button"
            onClick={handleFitToPage}
            title="Fit complete A4 page inside viewport"
            className="h-8 px-2 sm:px-2.5 rounded-[9px] bg-[#F8FAFC] dark:bg-[#1B2436] hover:bg-slate-100 dark:hover:bg-[#222E45] hover:border-[#5064F5]/50 text-[#0F172A] dark:text-[#F8FAFC] border border-[#DCE3EE] dark:border-[#303C50] text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1 active:scale-[0.98] whitespace-nowrap"
          >
            <Maximize2 className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A8B5CA]" />
            <span className="hidden sm:inline">Fit Page</span>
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
          zoomLevel < 0.72 && pageMode === 'single' ? 'items-center p-4 sm:p-5' : 'items-start p-4 sm:p-6'
        )}
      >
        <div
          className="flex flex-col items-center resume-zoom-wrapper print:my-0 print:pb-0 print:w-full print:min-w-0 print:block shrink-0"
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
            className="shadow-[0_18px_50px_rgba(15,23,42,0.18)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.75)] ring-1 ring-black/10 dark:ring-white/15 rounded-xs transition-transform duration-150 ease-out resume-zoom-container print:shadow-none print:ring-0 print:m-0 print:w-full"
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
