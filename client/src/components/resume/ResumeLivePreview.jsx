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

  const handleFitToWidth = () => {
    if (!canvasRef.current) return;
    const containerWidth = canvasRef.current.clientWidth;
    const isMobile = containerWidth < 640;
    // Adapt padding buffer for mobile screens so preview does not overflow horizontally
    const padding = isMobile ? 24 : 64;
    const available = containerWidth - padding;
    const fitted = Math.min(1.15, Math.max(0.25, Math.round((available / baseWidth) * 100) / 100));
    setZoomLevel(fitted);
  };

  const totalDocPages = resume.design?.pageMode === 'multi'
    ? Math.max(1, resume.design?.manualPageCount || Math.round(docHeight / baseHeight))
    : 1;

  const handleCyclePageSize = () => {
    const order = ['a4', 'letter', 'legal', 'executive'];
    const currentIndex = order.indexOf(pageSize);
    const nextSize = order[(currentIndex + 1) % order.length];
    updateDesignSettings({ pageSize: nextSize });
  };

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

  // Auto-fit on initial render and window resize, and scroll to top
  useEffect(() => {
    if (canvasRef.current) {
      handleFitToWidth();
      canvasRef.current.scrollTop = 0;
    }
    const handleResize = () => {
      if (canvasRef.current) {
        handleFitToWidth();
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [baseWidth, resume.design?.template]);

  return (
    <div className="flex flex-col h-full bg-[#F8FAFC] dark:bg-[#070A11] overflow-hidden relative print:border-none print:bg-white print:h-auto print:shadow-none">
      {/* Top Preview Control Strip (Clean Studio Header) */}
      <div className="px-4 py-2.5 bg-white/95 dark:bg-[#0C101A]/95 border-b border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between gap-3 no-print print:hidden z-10 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 tracking-tight">
            Live Preview
          </span>
          <button
            type="button"
            onClick={handleCyclePageSize}
            title={`Current: ${currentDim.label} (${totalDocPages > 1 ? `${totalDocPages} Pages` : '1-Page'}). Click to cycle paper size.`}
            className="hidden sm:inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-mono font-bold bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100/90 dark:hover:bg-emerald-500/25 px-2.5 py-0.5 rounded-full border border-emerald-200/70 dark:border-emerald-500/30 transition-all cursor-pointer hover:scale-105 active:scale-95 shadow-2xs select-none"
          >
            {currentDim.label} • {totalDocPages > 1 ? `${totalDocPages} Pages` : '1-Page'}
          </button>
        </div>

        {/* Studio Zoom & Canvas Controls */}
        <div className="flex items-center gap-2">
          {/* Quick Page Standard & Add Page Option */}
          <div className="hidden md:flex items-center gap-2">
            {/* Page Size Selector */}
            <div className="relative flex items-center">
              <select
                value={pageSize}
                onChange={(e) => updateDesignSettings({ pageSize: e.target.value })}
                title="Select Page Size"
                className="px-2.5 py-1 pr-6 rounded-xl bg-slate-100/90 dark:bg-white/[0.06] hover:bg-slate-200/60 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-white/[0.08] text-[11px] font-bold transition-all cursor-pointer focus:outline-none appearance-none"
              >
                <option value="a4" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Size: A4</option>
                <option value="letter" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Size: US Letter</option>
                <option value="legal" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Size: US Legal</option>
                <option value="executive" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Size: Executive</option>
              </select>
              <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2 pointer-events-none" />
            </div>

            {/* Add Page Option */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleAddPage}
                title="Add Page to resume"
                className="px-2.5 py-1 rounded-xl bg-slate-100/90 dark:bg-white/[0.06] hover:bg-indigo-50 dark:hover:bg-indigo-500/10 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 border border-slate-200/80 dark:border-white/[0.08] hover:border-indigo-300 dark:hover:border-indigo-500/30 text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs hover:shadow-xs active:scale-95"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Add Page</span>
              </button>

              {totalDocPages > 1 && (
                <button
                  type="button"
                  onClick={handleRemovePage}
                  title="Remove extra page"
                  className="p-1 rounded-xl bg-slate-100/90 dark:bg-white/[0.06] hover:bg-rose-50 dark:hover:bg-rose-500/10 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 border border-slate-200/80 dark:border-white/[0.08] text-[11px] font-bold transition-all cursor-pointer shadow-2xs"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 bg-slate-100/90 dark:bg-white/[0.05] p-1 rounded-xl border border-slate-200/80 dark:border-white/[0.08] text-xs shadow-2xs">
            <button
              type="button"
              onClick={zoomOut}
              title="Zoom Out"
              className="w-6 h-6 flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            <select
              value={Math.round(zoomLevel * 100)}
              onChange={(e) => {
                const val = parseInt(e.target.value);
                if (val) setZoomLevel(val / 100);
              }}
              title="Select View Zoom Size"
              className="text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200 bg-transparent cursor-pointer focus:outline-none px-1 appearance-none [&::-ms-expand]:hidden text-center w-11"
            >
              <option value={50} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">50%</option>
              <option value={60} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">60%</option>
              <option value={70} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">70%</option>
              <option value={80} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">80%</option>
              <option value={90} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">90%</option>
              <option value={100} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">100%</option>
              <option value={110} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">110%</option>
              <option value={125} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">125%</option>
              <option value={150} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">150%</option>
            </select>

            <button
              type="button"
              onClick={zoomIn}
              title="Zoom In"
              className="w-6 h-6 flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>

            <div className="w-[1px] h-3.5 bg-slate-300 dark:bg-white/20 mx-0.5" />

            <button
              type="button"
              onClick={handleFitToWidth}
              title="Fit to Width"
              className="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-white dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              Fit
            </button>

            <div className="w-[1px] h-3.5 bg-slate-300 dark:bg-white/20 mx-0.5" />

            <button
              type="button"
              onClick={handlePrint}
              title="Print or Export Vector PDF (Ctrl+P)"
              className="w-6 h-6 flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-white dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Close preview on mobile to return to editor */}
          {mobileView === 'preview' && (
            <button
              type="button"
              onClick={() => setMobileView('editor')}
              title="Close Preview (Back to Editor)"
              className="lg:hidden p-1.5 rounded-lg border border-slate-200/80 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 1. Scaled Live Preview Canvas with Studio Dot Grid */}
      <div
        ref={canvasRef}
        className="flex-1 overflow-auto flex justify-center items-start p-2 sm:p-6 lg:p-8 relative custom-scrollbar select-none bg-[#F8FAFC] dark:bg-[#070A11] bg-[radial-gradient(#E2E8F0_1px,transparent_1px)] dark:bg-[radial-gradient(#1E293B_1px,transparent_1px)] [background-size:16px_16px] resume-canvas-scroll print:p-0 print:m-0 print:overflow-visible print:bg-white print:block"
      >
        <div
          className="flex flex-col items-center my-2 pb-12 resume-zoom-wrapper print:my-0 print:pb-0 print:w-full print:min-w-0 print:block"
          style={{
            width: `${Math.round(baseWidth * zoomLevel)}px`,
            minWidth: `${Math.round(baseWidth * zoomLevel)}px`,
          }}
        >

          {/* Scaled Document Container with Realistic Drop Shadow */}
          <div
            style={{
              transform: `scale(${zoomLevel})`,
              transformOrigin: 'top center',
              width: `${baseWidth}px`,
              minHeight: `${baseHeight}px`,
              marginBottom: `${Math.round(docHeight * (zoomLevel - 1))}px`,
            }}
            className="shadow-[0_20px_60px_-15px_rgba(0,0,0,0.12)] dark:shadow-[0_25px_80px_rgba(0,0,0,0.85)] ring-1 ring-slate-900/8 dark:ring-white/10 rounded-sm transition-transform duration-150 ease-out resume-zoom-container print:shadow-none print:ring-0 print:m-0 print:w-full"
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
