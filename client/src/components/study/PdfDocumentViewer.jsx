import React, { useEffect, useRef, useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import 'pdfjs-dist/web/pdf_viewer.css';
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Download,
  Search,
  Hand,
  MousePointer2,
  Highlighter,
  Underline,
  Pen,
  Eraser,
  MessageSquarePlus,
  Undo2,
  Redo2,
  Eye,
  EyeOff,
  Sparkles,
  BookOpen,
  FileText,
  Lightbulb,
  BookmarkPlus,
  X,
  Loader2,
  AlertCircle,
  ScanLine,
  Trash2,
} from 'lucide-react';
import { studyStudioApi } from '../../services/studyAssistantService';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export const HIGHLIGHT_COLORS = {
  yellow: { label: 'Yellow', fill: 'rgba(250, 204, 21, 0.36)', stroke: '#EAB308', dot: 'bg-yellow-400' },
  green: { label: 'Green', fill: 'rgba(74, 222, 128, 0.34)', stroke: '#22C55E', dot: 'bg-emerald-400' },
  blue: { label: 'Blue', fill: 'rgba(96, 165, 250, 0.34)', stroke: '#3B82F6', dot: 'bg-blue-400' },
  pink: { label: 'Pink', fill: 'rgba(244, 114, 182, 0.34)', stroke: '#EC4899', dot: 'bg-pink-400' },
  orange: { label: 'Orange', fill: 'rgba(251, 146, 60, 0.36)', stroke: '#F97316', dot: 'bg-orange-400' },
};

function pointsToSvgPath(points = [], width, height) {
  if (!points.length) return '';
  const cmds = points.map(([nx, ny], idx) => {
    const x = (nx * width).toFixed(1);
    const y = (ny * height).toFixed(1);
    return `${idx === 0 ? 'M' : 'L'}${x} ${y}`;
  });
  return cmds.join(' ');
}

const PdfPageCanvas = ({
  pdfDoc,
  pageNumber,
  zoom,
  fitWidthPx,
  activeTool,
  activeColor,
  annotations,
  showAnnotations,
  searchQuery,
  isCurrent,
  onCreateAnnotation,
  onDeleteAnnotation,
  onUpdateAnnotation,
  onSelectionPopup,
  canvasMapRef,
}) => {
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);
  const textLayerRef = useRef(null);
  const renderTaskRef = useRef(null);
  const textLayerInstanceRef = useRef(null);

  const [inView, setInView] = useState(pageNumber <= 2);
  const [dims, setDims] = useState({ width: 640, height: 840 });
  const [rendering, setRendering] = useState(false);
  const [drawingPoints, setDrawingPoints] = useState([]);
  const [activeCommentId, setActiveCommentId] = useState(null);
  const [commentDraft, setCommentDraft] = useState('');

  // Observe visibility for lazy PDF virtualization (handles 100+ page PDFs cleanly)
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
          }
        }
      },
      { threshold: [0.05, 0.35, 0.7], rootMargin: '500px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [pageNumber]);

  // Render PDF.js page + TextLayer when in view or zoom changes
  useEffect(() => {
    if (!pdfDoc || !inView) return;
    let cancelled = false;

    const renderPage = async () => {
      try {
        setRendering(true);
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const baseVp = page.getViewport({ scale: 1 });
        const effectiveScale = fitWidthPx
          ? Math.max(0.32, (fitWidthPx - 28) / baseVp.width)
          : Math.max(0.5, zoom / 100);

        const viewport = page.getViewport({ scale: effectiveScale });
        setDims({ width: Math.round(viewport.width), height: Math.round(viewport.height) });

        const canvas = canvasRef.current;
        if (!canvas) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        canvasMapRef.current.set(pageNumber, canvas);

        const ctx = canvas.getContext('2d', { alpha: false });
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch (_) {}
        }

        const task = page.render({ canvasContext: ctx, viewport });
        renderTaskRef.current = task;
        await task.promise;
        if (cancelled) return;

        // Render PDF.js TextLayer for accurate text selection
        const tlContainer = textLayerRef.current;
        if (tlContainer) {
          tlContainer.innerHTML = '';
          tlContainer.style.setProperty('--scale-factor', String(viewport.scale));
          if (textLayerInstanceRef.current) {
            try {
              textLayerInstanceRef.current.cancel();
            } catch (_) {}
          }
          const tl = new pdfjsLib.TextLayer({
            textContentSource: page.streamTextContent(),
            container: tlContainer,
            viewport,
          });
          textLayerInstanceRef.current = tl;
          await tl.render();
          if (cancelled) return;
          // Keep the last completed text while zoom or resize rebuilds this layer.
          tlContainer.dataset.pageText = tlContainer.innerText.trim().slice(0, 6000);

          // Highlight in-PDF search matches
          if (searchQuery && searchQuery.trim().length >= 2) {
            const qLower = searchQuery.trim().toLowerCase();
            const spans = tlContainer.querySelectorAll('span');
            spans.forEach((sp) => {
              if ((sp.textContent || '').toLowerCase().includes(qLower)) {
                sp.style.backgroundColor = 'rgba(250, 204, 21, 0.45)';
                sp.style.borderRadius = '2px';
              }
            });
          }
        }
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException') {
          // Ignore cancelled renders on rapid zoom/scroll
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    };

    renderPage();
    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch (_) {}
      }
    };
  }, [pdfDoc, pageNumber, inView, zoom, fitWidthPx, searchQuery, canvasMapRef]);

  // Capture text selection inside this page's TextLayer
  const handleMouseUp = () => {
    if (activeTool === 'pen' && drawingPoints.length > 2) {
      onCreateAnnotation?.({
        page: pageNumber,
        type: 'pen',
        color: activeColor,
        text: `Freehand drawing (Page ${pageNumber})`,
        strokes: [drawingPoints],
      });
      setDrawingPoints([]);
      return;
    }

    if (!['select', 'highlight', 'underline'].includes(activeTool)) return;

    const sel = window.getSelection();
    const selectedText = sel ? sel.toString().trim() : '';
    if (!selectedText || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);
    const tl = textLayerRef.current;
    if (!tl || !tl.contains(range.commonAncestorContainer)) return;

    const pageBox = wrapperRef.current.getBoundingClientRect();
    const clientRects = Array.from(range.getClientRects()).filter((r) => r.width > 2 && r.height > 2);
    if (clientRects.length === 0) return;

    const normRects = clientRects.map((r) => ({
      x: Math.max(0, (r.left - pageBox.left) / pageBox.width),
      y: Math.max(0, (r.top - pageBox.top) / pageBox.height),
      w: Math.min(1, r.width / pageBox.width),
      h: Math.min(1, r.height / pageBox.height),
    }));

    if (activeTool === 'highlight' || activeTool === 'underline') {
      onCreateAnnotation?.({
        page: pageNumber,
        type: activeTool,
        color: activeColor,
        text: selectedText,
        rects: normRects,
      });
      sel.removeAllRanges();
      return;
    }

    const lastRect = clientRects[clientRects.length - 1];
    onSelectionPopup?.({
      page: pageNumber,
      text: selectedText,
      rects: normRects,
      anchorClient: {
        x: Math.min(window.innerWidth - 360, Math.max(16, lastRect.left)),
        y: Math.max(60, lastRect.bottom + 8),
      },
    });
  };

  const getNormPoint = (e) => {
    const box = wrapperRef.current.getBoundingClientRect();
    return [
      Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)),
      Math.max(0, Math.min(1, (e.clientY - box.top) / box.height)),
    ];
  };

  const handlePointerDown = (e) => {
    if (activeTool === 'pen') {
      e.preventDefault();
      setDrawingPoints([getNormPoint(e)]);
    } else if (activeTool === 'comment') {
      const [x, y] = getNormPoint(e);
      const noteText = window.prompt(`Add comment on Page ${pageNumber}:`, '');
      if (noteText && noteText.trim()) {
        onCreateAnnotation?.({
          page: pageNumber,
          type: 'comment',
          color: activeColor,
          text: noteText.trim(),
          note: noteText.trim(),
          point: { x, y },
        });
      }
    }
  };

  const handlePointerMove = (e) => {
    if (activeTool === 'pen' && drawingPoints.length > 0) {
      setDrawingPoints((prev) => [...prev, getNormPoint(e)]);
    }
  };

  const pageAnns = annotations.filter((a) => Number(a.page) === pageNumber);

  return (
    <div
      ref={wrapperRef}
      data-pdf-page={pageNumber}
      style={{ width: dims.width, height: dims.height, maxWidth: fitWidthPx ? '100%' : undefined }}
      onMouseUp={handleMouseUp}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      className={`relative mx-auto bg-white shadow-[0_6px_28px_-8px_rgba(15,23,42,0.28)] rounded-sm select-text transition-shadow ${
        isCurrent ? 'ring-2 ring-[#6D4AFF]/50' : 'ring-1 ring-black/10 dark:ring-white/10'
      } ${activeTool === 'pen' ? 'cursor-crosshair' : activeTool === 'pan' ? 'cursor-grab' : ''}`}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* Selectable PDF.js TextLayer */}
      <div
        ref={textLayerRef}
        data-current-pdf-page={isCurrent ? pageNumber : undefined}
        className={`textLayer absolute inset-0 overflow-hidden ${
          activeTool === 'pen' || activeTool === 'pan' || activeTool === 'comment'
            ? 'pointer-events-none'
            : 'pointer-events-auto'
        }`}
      />

      {/* Persistent Page-Relative Annotations Layer */}
      {showAnnotations && (
        <div className="absolute inset-0 pointer-events-none">
          {/* Rect Highlights & Underlines */}
          {pageAnns
            .filter((a) => Array.isArray(a.rects) && a.rects.length > 0)
            .map((ann) => {
              const palette = HIGHLIGHT_COLORS[ann.color] || HIGHLIGHT_COLORS.yellow;
              return ann.rects.map((r, idx) => (
                <div
                  key={`${ann.id}_${idx}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (activeTool === 'eraser') onDeleteAnnotation?.(ann.id);
                    else {
                      setActiveCommentId(ann.id);
                      setCommentDraft(ann.note || '');
                    }
                  }}
                  style={{
                    left: `${r.x * 100}%`,
                    top: `${r.y * 100}%`,
                    width: `${r.w * 100}%`,
                    height: `${r.h * 100}%`,
                    backgroundColor: ann.type === 'underline' ? 'transparent' : palette.fill,
                    borderBottom: ann.type === 'underline' ? `2.5px solid ${palette.stroke}` : 'none',
                  }}
                  className={`absolute rounded-[2px] ${
                    activeTool === 'eraser' ? 'pointer-events-auto cursor-pointer hover:ring-2 hover:ring-rose-500' : 'pointer-events-auto cursor-pointer'
                  }`}
                  title={ann.note || ann.text}
                />
              ));
            })}

          {/* Freehand Pencil Strokes */}
          <svg
            width={dims.width}
            height={dims.height}
            viewBox={`0 0 ${dims.width} ${dims.height}`}
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            {pageAnns
              .filter((a) => a.type === 'pen' && Array.isArray(a.strokes))
              .map((ann) => {
                const palette = HIGHLIGHT_COLORS[ann.color] || HIGHLIGHT_COLORS.yellow;
                return ann.strokes.map((pts, sIdx) => (
                  <path
                    key={`${ann.id}_s_${sIdx}`}
                    d={pointsToSvgPath(pts, dims.width, dims.height)}
                    fill="none"
                    stroke={palette.stroke}
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={activeTool === 'eraser' ? 'pointer-events-auto cursor-pointer' : ''}
                    onClick={(e) => {
                      if (activeTool === 'eraser') {
                        e.stopPropagation();
                        onDeleteAnnotation?.(ann.id);
                      }
                    }}
                  />
                ));
              })}
            {drawingPoints.length > 1 && (
              <path
                d={pointsToSvgPath(drawingPoints, dims.width, dims.height)}
                fill="none"
                stroke={(HIGHLIGHT_COLORS[activeColor] || HIGHLIGHT_COLORS.yellow).stroke}
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>

          {/* Comment Pins */}
          {pageAnns
            .filter((a) => a.type === 'comment' && a.point)
            .map((ann) => (
              <div
                key={ann.id}
                style={{ left: `${ann.point.x * 100}%`, top: `${ann.point.y * 100}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto z-10"
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (activeTool === 'eraser') {
                      onDeleteAnnotation?.(ann.id);
                    } else {
                      setActiveCommentId(activeCommentId === ann.id ? null : ann.id);
                      setCommentDraft(ann.note || ann.text || '');
                    }
                  }}
                  className="w-6 h-6 rounded-full bg-[#6D4AFF] text-white shadow-md flex items-center justify-center text-[10px] font-bold hover:scale-110 transition-transform cursor-pointer"
                  title={ann.note || ann.text}
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                </button>
                {activeCommentId === ann.id && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute left-7 top-0 w-56 rounded-xl bg-white dark:bg-[#161E32] border border-[#DCE0F2] dark:border-[#303C50] shadow-xl p-2.5 z-30 space-y-2"
                  >
                    <textarea
                      value={commentDraft}
                      onChange={(e) => setCommentDraft(e.target.value)}
                      rows={2}
                      className="w-full text-xs rounded-lg border border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#0B1020] text-[#111827] dark:text-white p-1.5 outline-none"
                    />
                    <div className="flex items-center justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteAnnotation?.(ann.id);
                          setActiveCommentId(null);
                        }}
                        className="text-[10px] font-semibold text-rose-500 hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setActiveCommentId(null)}
                          className="px-2 py-0.5 rounded text-[10px] text-[#6B7280] cursor-pointer"
                        >
                          Close
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateAnnotation?.(ann.id, { note: commentDraft, text: commentDraft });
                            setActiveCommentId(null);
                          }}
                          className="px-2 py-0.5 rounded bg-[#6D4AFF] text-white text-[10px] font-semibold cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
        </div>
      )}

      {rendering && (
        <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] flex items-center gap-1">
          <Loader2 className="w-3 h-3 animate-spin" /> Page {pageNumber}
        </div>
      )}
    </div>
  );
};

export const PdfDocumentViewer = forwardRef(function PdfDocumentViewer(
  {
    doc,
    currentPage,
    onPageChange,
    onContextualAction,
    onSaveSelectionToNotes,
    onDownload,
    onUpload,
    onDeleteDocument,
  },
  ref
) {
  const scrollContainerRef = useRef(null);
  const viewerShellRef = useRef(null);
  const canvasMapRef = useRef(new Map());

  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(doc?.pageCount || 1);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');

  const [zoom, setZoom] = useState(100);
  const [fitWidth, setFitWidth] = useState(true);
  const [containerWidth, setContainerWidth] = useState(680);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Annotation state
  const [activeTool, setActiveTool] = useState('select');
  const [activeColor, setActiveColor] = useState('yellow');
  const [annotations, setAnnotations] = useState([]);
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [showAnnotations, setShowAnnotations] = useState(true);
  const [showColorMenu, setShowColorMenu] = useState(false);
  const [showZoomMenu, setShowZoomMenu] = useState(false);

  // Search state
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchMatches, setSearchMatches] = useState([]);
  const [searchIdx, setSearchIdx] = useState(0);

  // Bookmark state (persisted per document in localStorage)
  const [bookmarkedPages, setBookmarkedPages] = useState([]);
  const isCurrentBookmarked = bookmarkedPages.includes(Number(currentPage));

  useEffect(() => {
    if (!doc?.id) {
      setBookmarkedPages([]);
      return;
    }
    try {
      const saved = JSON.parse(localStorage.getItem(`study_bookmarks_${doc.id}`) || '[]');
      setBookmarkedPages(Array.isArray(saved) ? saved : []);
    } catch {
      setBookmarkedPages([]);
    }
  }, [doc?.id]);

  const handleToggleBookmark = useCallback(() => {
    if (!doc?.id) return;
    const pageNum = Number(currentPage);
    setBookmarkedPages((prev) => {
      const next = prev.includes(pageNum)
        ? prev.filter((p) => p !== pageNum)
        : [...prev, pageNum].sort((a, b) => a - b);
      try {
        localStorage.setItem(`study_bookmarks_${doc.id}`, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, [doc?.id, currentPage]);

  // Contextual selection toolbar
  const [selectionPopup, setSelectionPopup] = useState(null);

  const isPdfCapable =
    doc && (doc.fileType === 'PDF' || doc.hasPreviewPdf || /\.pdf$/i.test(doc.fileName || ''));

  useImperativeHandle(ref, () => ({
    capturePageSnapshot: (pageNum = currentPage) => {
      const canvas = canvasMapRef.current.get(Number(pageNum));
      if (!canvas) return '';
      try {
        return canvas.toDataURL('image/jpeg', 0.72);
      } catch (_) {
        return '';
      }
    },
    getPageText: async (pageNum = currentPage) => {
      if (!pdfDoc) return '';
      try {
        const p = await pdfDoc.getPage(Number(pageNum) || 1);
        const tc = await p.getTextContent();
        return (tc?.items || []).map((it) => it.str || '').join(' ').trim();
      } catch (_) {
        return '';
      }
    },
    jumpToPage: (p) => scrollToPage(p),
  }));

  // Track container width for Fit-Width scaling
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const updateWidth = () => setContainerWidth(el.clientWidth || 680);
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Load PDF binary via PDF.js whenever doc changes
  useEffect(() => {
    let cancelled = false;
    let loadingTask = null;
    canvasMapRef.current.clear();
    setSelectionPopup(null);

    if (!doc?.id || !isPdfCapable) {
      setPdfDoc(null);
      setNumPages(doc?.pageCount || (doc?.pages?.length || 1));
      setPdfError('');
      return;
    }

    const loadPdf = async () => {
      try {
        setLoadingPdf(true);
        setPdfError('');
        const bytes = await studyStudioApi.fetchFileBytes(doc.id, Boolean(doc.hasPreviewPdf && doc.fileType !== 'PDF'));
        if (cancelled) return;
        loadingTask = pdfjsLib.getDocument({ data: bytes });
        const loaded = await loadingTask.promise;
        if (cancelled) {
          loaded.destroy();
          return;
        }
        setPdfDoc(loaded);
        setNumPages(loaded.numPages || doc.pageCount || 1);
      } catch (err) {
        if (!cancelled) {
          setPdfDoc(null);
          setPdfError(err?.message || 'Unable to load original PDF file.');
        }
      } finally {
        if (!cancelled) setLoadingPdf(false);
      }
    };

    loadPdf();
    return () => {
      cancelled = true;
      if (loadingTask) {
        try {
          loadingTask.destroy();
        } catch (_) {}
      }
    };
  }, [doc?.id, doc?.status, doc?.hasPreviewPdf, doc?.fileType, isPdfCapable]);

  // Load persisted annotations for active document
  useEffect(() => {
    if (!doc?.id) {
      setAnnotations([]);
      return;
    }
    let cancelled = false;
    studyStudioApi
      .getHighlights(doc.id)
      .then((list) => {
        if (!cancelled) {
          setAnnotations(Array.isArray(list) ? list : []);
          setUndoStack([]);
          setRedoStack([]);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [doc?.id]);

  // Prefetched pages can be far outside the reader. Track only the center band.
  useEffect(() => {
    const root = scrollContainerRef.current;
    if (!root || !pdfDoc) return;
    let tracker;
    const resize = new ResizeObserver(() => {
      tracker?.disconnect();
      if (!root.clientHeight) return;
      const inset = Math.floor(root.clientHeight * 0.48);
      tracker = new IntersectionObserver(entries => {
        const visible = entries.find(entry => entry.isIntersecting);
        if (visible) onPageChange?.(Number(visible.target.dataset.pdfPage));
      }, { root, rootMargin: `-${inset}px 0px` });
      root.querySelectorAll('[data-pdf-page]').forEach(page => tracker.observe(page));
    });
    resize.observe(root);
    return () => {
      resize.disconnect();
      tracker?.disconnect();
    };
  }, [pdfDoc, numPages, onPageChange]);

  const scrollToPage = useCallback(
    (target) => {
      const clamped = Math.max(1, Math.min(numPages, Number(target) || 1));
      onPageChange?.(clamped);
      const container = scrollContainerRef.current;
      const el = container?.querySelector(`[data-pdf-page="${clamped}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [numPages, onPageChange]
  );

  // In-PDF search across pages
  useEffect(() => {
    if (!pdfDoc || !searchQuery || searchQuery.trim().length < 2) {
      setSearchMatches([]);
      setSearchIdx(0);
      return;
    }
    let cancelled = false;
    const q = searchQuery.trim().toLowerCase();
    const pages = Array.isArray(doc?.pages) ? doc.pages : [];
    const hits = pages
      .filter((p) => String(p.text || '').toLowerCase().includes(q))
      .map((p) => Number(p.page));
    if (!cancelled) {
      setSearchMatches(hits);
      setSearchIdx(0);
      if (hits.length > 0) scrollToPage(hits[0]);
    }
    return () => {
      cancelled = true;
    };
  }, [searchQuery, pdfDoc, doc?.pages]);

  const handleCreateAnnotation = async (payload) => {
    if (!doc?.id) return;
    try {
      const created = await studyStudioApi.createHighlight({
        documentId: doc.id,
        ...payload,
      });
      if (created) {
        setAnnotations((prev) => [...prev, created]);
        setUndoStack((prev) => [...prev, { op: 'create', item: created }]);
        setRedoStack([]);
      }
    } catch (_) {}
  };

  const handleDeleteAnnotation = async (id) => {
    const target = annotations.find((a) => a.id === id);
    if (!target) return;
    setAnnotations((prev) => prev.filter((a) => a.id !== id));
    setUndoStack((prev) => [...prev, { op: 'delete', item: target }]);
    setRedoStack([]);
    await studyStudioApi.deleteHighlight(id).catch(() => {});
  };

  const handleUpdateAnnotation = async (id, patch) => {
    const updated = await studyStudioApi.updateHighlight(id, patch).catch(() => null);
    if (updated) {
      setAnnotations((prev) => prev.map((a) => (a.id === id ? updated : a)));
    }
  };

  const handleUndo = async () => {
    const last = undoStack[undoStack.length - 1];
    if (!last) return;
    setUndoStack((prev) => prev.slice(0, -1));
    if (last.op === 'create') {
      setAnnotations((prev) => prev.filter((a) => a.id !== last.item.id));
      await studyStudioApi.deleteHighlight(last.item.id).catch(() => {});
      setRedoStack((prev) => [...prev, last]);
    } else if (last.op === 'delete') {
      const recreated = await studyStudioApi.createHighlight({
        documentId: doc.id,
        page: last.item.page,
        type: last.item.type,
        color: last.item.color,
        text: last.item.text,
        note: last.item.note,
        rects: last.item.rects,
        strokes: last.item.strokes,
        point: last.item.point,
      });
      if (recreated) {
        setAnnotations((prev) => [...prev, recreated]);
        setRedoStack((prev) => [...prev, { op: 'delete', item: recreated }]);
      }
    }
  };

  const handleRedo = async () => {
    const last = redoStack[redoStack.length - 1];
    if (!last) return;
    setRedoStack((prev) => prev.slice(0, -1));
    if (last.op === 'create') {
      const recreated = await studyStudioApi.createHighlight({
        documentId: doc.id,
        page: last.item.page,
        type: last.item.type,
        color: last.item.color,
        text: last.item.text,
        rects: last.item.rects,
        strokes: last.item.strokes,
        point: last.item.point,
      });
      if (recreated) {
        setAnnotations((prev) => [...prev, recreated]);
        setUndoStack((prev) => [...prev, { op: 'create', item: recreated }]);
      }
    } else if (last.op === 'delete') {
      setAnnotations((prev) => prev.filter((a) => a.id !== last.item.id));
      await studyStudioApi.deleteHighlight(last.item.id).catch(() => {});
      setUndoStack((prev) => [...prev, last]);
    }
  };

  const handleClearPageAnnotations = async () => {
    const pageItems = annotations.filter((a) => Number(a.page) === Number(currentPage));
    if (pageItems.length === 0) return;
    if (!window.confirm(`Remove all ${pageItems.length} annotation(s) on Page ${currentPage}?`)) return;
    setAnnotations((prev) => prev.filter((a) => Number(a.page) !== Number(currentPage)));
    setUndoStack((prev) => [...prev, ...pageItems.map((item) => ({ op: 'delete', item }))]);
    setRedoStack([]);
    await Promise.all(pageItems.map((item) => studyStudioApi.deleteHighlight(item.id).catch(() => {})));
  };

  // Keyboard shortcuts: Ctrl+Z (Undo), Ctrl+Y / Ctrl+Shift+Z (Redo), Ctrl+F (Search PDF)
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f' && doc?.id) {
        e.preventDefault();
        setShowSearch(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const toggleFullscreen = async () => {
    const el = viewerShellRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const toolBtnCls = (active) =>
    `p-1.5 rounded-lg transition-colors cursor-pointer ${
      active
        ? 'bg-[#6D4AFF] text-white shadow-sm'
        : 'text-[#4B5563] dark:text-[#CBD5E1] hover:bg-white dark:hover:bg-[#11182B]'
    }`;

  return (
    <div ref={viewerShellRef} className="flex flex-col flex-1 min-h-0 bg-white dark:bg-[#11182B]">
      {/* Single Compact Unified Toolbar: Filename + Nav + Zoom + Annotations */}
      <div className="px-2.5 py-1.5 bg-[#FAF9FF] dark:bg-[#161E32] border-b border-[#ECEEF8] dark:border-[#24324E] flex flex-wrap items-center justify-between gap-1.5 text-xs shrink-0">
        {/* Left: PDF Badge + Title + Page Nav + Zoom */}
        <div className="flex items-center gap-1.5 flex-wrap min-w-0 max-sm:w-full max-sm:justify-between">
          {doc && (
            <div className="flex items-center gap-1.5 mr-1 min-w-0">
              <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px] font-extrabold shrink-0">
                {doc.fileType || 'PDF'}
              </span>
              <span className="text-xs font-bold text-[#111827] dark:text-white truncate max-w-[135px]" title={doc.title}>
                {doc.title}
              </span>
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  doc.status === 'ready' ? 'bg-emerald-500' : doc.status === 'failed' ? 'bg-rose-500' : 'bg-amber-400 animate-pulse'
                }`}
                title={doc.status === 'ready' ? 'Ready' : doc.status}
              />
            </div>
          )}

          <div className="flex items-center gap-0.5 bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] rounded-lg px-1 py-0.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => scrollToPage(currentPage - 1)}
              className="p-0.5 rounded hover:bg-[#F5F6FC] dark:hover:bg-[#161E32] disabled:opacity-35 cursor-pointer"
              title="Previous page"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <input
              type="number"
              min={1}
              max={numPages}
              value={currentPage}
              onChange={(e) => scrollToPage(Number(e.target.value))}
              className="w-8 text-center font-bold text-[#111827] dark:text-white bg-transparent outline-none tabular-nums text-[11px]"
              aria-label="Current page"
            />
            <span className="text-[#6B7280] dark:text-[#94A3B8] pr-1 tabular-nums text-[11px]">/ {numPages}</span>
            <button
              type="button"
              disabled={currentPage >= numPages}
              onClick={() => scrollToPage(currentPage + 1)}
              className="p-0.5 rounded hover:bg-[#F5F6FC] dark:hover:bg-[#161E32] disabled:opacity-35 cursor-pointer"
              title="Next page"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="relative flex items-center gap-0.5 bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] rounded-lg px-1 py-0.5">
            <button
              type="button"
              onClick={() => { setFitWidth(false); setZoom((z) => Math.max(50, z - 15)); }}
              className="p-0.5 rounded hover:bg-[#F5F6FC] dark:hover:bg-[#161E32] cursor-pointer text-[#374151] dark:text-[#CBD5E1]"
              title="Zoom out"
            >
              <ZoomOut className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => setShowZoomMenu((s) => !s)}
              className="px-1.5 py-0.5 rounded text-[11px] font-semibold text-[#111827] dark:text-white hover:bg-[#F5F6FC] dark:hover:bg-[#161E32] cursor-pointer tabular-nums"
              title="Zoom level"
            >
              {fitWidth ? 'Fit' : `${zoom}%`}
            </button>
            {showZoomMenu && (
              <div className="absolute left-0 top-full mt-1 w-20 rounded-xl bg-white dark:bg-[#161E32] border border-[#DCE0F2] dark:border-[#303C50] shadow-lg py-1 z-40">
                {['fit', 75, 100, 125, 150, 200].map((v) => {
                  const isSelected = (v === 'fit' && fitWidth) || (!fitWidth && zoom === v);
                  return (
                    <button
                      key={String(v)}
                      type="button"
                      onClick={() => {
                        if (v === 'fit') {
                          setFitWidth(true);
                          setZoom(100);
                        } else {
                          setFitWidth(false);
                          setZoom(v);
                        }
                        setShowZoomMenu(false);
                      }}
                      className={`w-full text-left px-2.5 py-1 text-[11px] font-semibold tabular-nums cursor-pointer ${
                        isSelected
                          ? 'bg-[#EDE9FE] dark:bg-[#6D4AFF]/25 text-[#6D4AFF] dark:text-white'
                          : 'text-[#111827] dark:text-[#E2E8F0] hover:bg-[#F5F6FC] dark:hover:bg-[#11182B]'
                      }`}
                    >
                      {v === 'fit' ? 'Fit' : `${v}%`}
                    </button>
                  );
                })}
              </div>
            )}
            <button
              type="button"
              onClick={() => { setFitWidth(false); setZoom((z) => Math.min(225, z + 15)); }}
              className="p-0.5 rounded hover:bg-[#F5F6FC] dark:hover:bg-[#161E32] cursor-pointer text-[#374151] dark:text-[#CBD5E1]"
              title="Zoom in"
            >
              <ZoomIn className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Annotation, Navigation & Document Tools */}
        <div className="flex items-center gap-1 max-sm:w-full max-sm:justify-between max-sm:flex-wrap">
          {/* Undo / Redo */}
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className={`${toolBtnCls(false)} disabled:opacity-35 disabled:pointer-events-none`}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            className={`${toolBtnCls(false)} disabled:opacity-35 disabled:pointer-events-none`}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <div className="w-px h-4 bg-[#DCE0F2] dark:bg-[#24324E] mx-0.5" />

          {/* Search in PDF */}
          <button
            type="button"
            onClick={() => setShowSearch((s) => !s)}
            className={toolBtnCls(showSearch)}
            title="Search in PDF (Ctrl+F)"
          >
            <Search className="w-3.5 h-3.5" />
          </button>

          {/* Select & Pan */}
          <button type="button" onClick={() => setActiveTool('select')} className={toolBtnCls(activeTool === 'select')} title="Select Text">
            <MousePointer2 className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => setActiveTool('pan')} className={toolBtnCls(activeTool === 'pan')} title="Pan / Hand Tool">
            <Hand className="w-3.5 h-3.5" />
          </button>

          {/* Highlight + Underline sharing Color Picker */}
          <div className="relative flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => {
                setActiveTool('highlight');
                setShowColorMenu((s) => !s);
              }}
              className={toolBtnCls(activeTool === 'highlight')}
              title="Highlight & Color"
            >
              <Highlighter className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTool('underline');
                setShowColorMenu((s) => !s);
              }}
              className={toolBtnCls(activeTool === 'underline')}
              title="Underline & Color"
            >
              <Underline className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowColorMenu((s) => !s)}
              className="w-5 h-5 rounded-md flex items-center justify-center hover:bg-[#F5F6FC] dark:hover:bg-[#11182B] cursor-pointer"
              title={`Active color: ${(HIGHLIGHT_COLORS[activeColor] || HIGHLIGHT_COLORS.yellow).label}`}
            >
              <span className={`w-3 h-3 rounded-full ${(HIGHLIGHT_COLORS[activeColor] || HIGHLIGHT_COLORS.yellow).dot} ring-1 ring-black/15`} />
            </button>
            {showColorMenu && (
              <div className="absolute right-0 top-full mt-1 p-1.5 rounded-xl bg-white dark:bg-[#161E32] border border-[#DCE0F2] dark:border-[#303C50] shadow-lg flex items-center gap-1.5 z-30">
                {Object.entries(HIGHLIGHT_COLORS).map(([key, c]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setActiveColor(key);
                      setShowColorMenu(false);
                    }}
                    className={`w-4 h-4 rounded-full ${c.dot} ${
                      activeColor === key ? 'ring-2 ring-offset-1 ring-[#6D4AFF]' : ''
                    } cursor-pointer`}
                    title={c.label}
                  />
                ))}
              </div>
            )}
          </div>

          <button type="button" onClick={() => setActiveTool('pen')} className={toolBtnCls(activeTool === 'pen')} title="Freehand Pen">
            <Pen className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => setActiveTool('comment')} className={toolBtnCls(activeTool === 'comment')} title="Add Sticky Note / Comment">
            <MessageSquarePlus className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => setActiveTool('eraser')} className={toolBtnCls(activeTool === 'eraser')} title="Delete Highlight / Underline">
            <Eraser className="w-3.5 h-3.5" />
          </button>

          <div className="w-px h-4 bg-[#DCE0F2] dark:bg-[#24324E] mx-0.5" />

          {/* Visibility, Bookmark, Clear Page */}
          <button
            type="button"
            onClick={() => setShowAnnotations((s) => !s)}
            className={toolBtnCls(!showAnnotations)}
            title={showAnnotations ? 'Hide Annotations' : 'Show Annotations'}
          >
            {showAnnotations ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={handleToggleBookmark}
            className={toolBtnCls(isCurrentBookmarked)}
            title={isCurrentBookmarked ? `Remove bookmark (Page ${currentPage})` : `Bookmark Page ${currentPage}`}
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleClearPageAnnotations}
            disabled={!annotations.some((a) => Number(a.page) === Number(currentPage))}
            className="p-1.5 rounded-lg text-[#4B5563] dark:text-[#CBD5E1] hover:text-amber-500 hover:bg-amber-500/10 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
            title={`Clear all annotations on Page ${currentPage}`}
          >
            <X className="w-3.5 h-3.5" />
          </button>

          <div className="w-px h-4 bg-[#DCE0F2] dark:bg-[#24324E] mx-0.5" />

          <button type="button" onClick={toggleFullscreen} className={toolBtnCls(isFullscreen)} title="Fullscreen">
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          {doc && (
            <button type="button" onClick={onDownload} className={toolBtnCls(false)} title="Download PDF">
              <Download className="w-3.5 h-3.5" />
            </button>
          )}
          {doc && onDeleteDocument && (
            <button
              type="button"
              onClick={() => onDeleteDocument(doc)}
              className="p-1.5 rounded-lg text-[#4B5563] dark:text-[#CBD5E1] hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
              title="Delete PDF"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Search Bar */}
      {showSearch && (
        <div className="px-3 py-1.5 bg-[#F5F6FC] dark:bg-[#0F1629] border-b border-[#ECEEF8] dark:border-[#24324E] flex items-center gap-2 text-xs">
          <Search className="w-3.5 h-3.5 text-[#6D4AFF]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search text inside PDF..."
            className="flex-1 bg-transparent outline-none text-[#111827] dark:text-white"
            autoFocus
          />
          {searchMatches.length > 0 && (
            <div className="flex items-center gap-1 text-[11px] text-[#6B7280] dark:text-[#94A3B8] tabular-nums">
              <span>{searchIdx + 1}/{searchMatches.length} pages</span>
              <button
                type="button"
                onClick={() => {
                  const next = (searchIdx + 1) % searchMatches.length;
                  setSearchIdx(next);
                  scrollToPage(searchMatches[next]);
                }}
                className="px-1.5 py-0.5 rounded bg-white dark:bg-[#161E32] border border-[#DCE0F2] dark:border-[#303C50] cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
          <button type="button" onClick={() => { setShowSearch(false); setSearchQuery(''); }} className="p-0.5 text-[#6B7280] cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Continuous PDF Viewport (vertical scroll only in Fit mode) */}
      <div
        ref={scrollContainerRef}
        onScroll={() => setSelectionPopup(null)}
        className={`flex-1 min-h-0 overflow-y-auto p-2 space-y-3 bg-[#EFF1F8] dark:bg-[#0B1020] ${
          fitWidth ? 'overflow-x-hidden' : 'overflow-x-auto'
        }`}
      >
        {!doc ? (
          <div className="h-96 flex flex-col items-center justify-center text-center space-y-2">
            <FileText className="w-10 h-10 text-[#C4B5FD]" />
            <p className="text-sm font-bold text-[#111827] dark:text-white">Upload or select a document</p>
            <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">PDF, DOCX, PPTX, TXT, MD, and scanned images are supported.</p>
          </div>
        ) : loadingPdf ? (
          <div className="h-96 flex flex-col items-center justify-center gap-2 text-xs text-[#6B7280] dark:text-[#94A3B8]">
            <Loader2 className="w-6 h-6 animate-spin text-[#6D4AFF]" />
            <span>Rendering original PDF pages...</span>
          </div>
        ) : pdfDoc ? (
          Array.from({ length: numPages }, (_, idx) => idx + 1).map((pageNum) => (
            <PdfPageCanvas
              key={`${doc.id}_p_${pageNum}`}
              pdfDoc={pdfDoc}
              pageNumber={pageNum}
              zoom={zoom}
              fitWidthPx={fitWidth ? containerWidth : 0}
              activeTool={activeTool}
              activeColor={activeColor}
              annotations={annotations}
              showAnnotations={showAnnotations}
              searchQuery={searchQuery}
              isCurrent={currentPage === pageNum}
              onCreateAnnotation={handleCreateAnnotation}
              onDeleteAnnotation={handleDeleteAnnotation}
              onUpdateAnnotation={handleUpdateAnnotation}
              onSelectionPopup={setSelectionPopup}
              canvasMapRef={canvasMapRef}
            />
          ))
        ) : (
          <div className="rounded-xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-3 sm:p-6 shadow-sm space-y-3">
            {pdfError && (
              <div className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 px-3 py-2 rounded-lg">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{pdfError} Showing extracted text fallback.</span>
              </div>
            )}
            <div className="text-xs font-bold text-purple-primary">
              Page {currentPage}
            </div>
            <div className="text-sm text-[#1F2937] dark:text-[#E2E8F0] whitespace-pre-wrap leading-relaxed">
              {(Array.isArray(doc.pages) && doc.pages.find((p) => Number(p.page) === currentPage)?.text) ||
                (doc.status === 'failed' ? <div className="space-y-3">
                  <p>We couldn&apos;t process this document.</p>
                  {onUpload && <button type="button" onClick={onUpload} className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white">Upload again</button>}
                </div> :
                  'Document is still processing or has no extractable text.')}
            </div>
          </div>
        )}
      </div>

      {/* Contextual Floating Selection Toolbar */}
      {selectionPopup && (
        <div
          style={{ left: selectionPopup.anchorClient.x, top: selectionPopup.anchorClient.y }}
          className="fixed z-50 rounded-xl bg-white dark:bg-[#161E32] border border-[#DCE0F2] dark:border-[#303C50] shadow-2xl p-1.5 flex flex-wrap items-center gap-1 max-w-[380px]"
        >
          {Object.entries(HIGHLIGHT_COLORS).map(([cKey, cVal]) => (
            <button
              key={cKey}
              type="button"
              onClick={() => {
                handleCreateAnnotation({
                  page: selectionPopup.page,
                  type: 'highlight',
                  color: cKey,
                  text: selectionPopup.text,
                  rects: selectionPopup.rects,
                });
                setActiveColor(cKey);
                setSelectionPopup(null);
                window.getSelection()?.removeAllRanges();
              }}
              className={`w-4 h-4 rounded-full ${cVal.dot} hover:scale-110 transition-transform cursor-pointer mx-0.5`}
              title={`Highlight ${cVal.label}`}
            />
          ))}
          <div className="w-px h-4 bg-[#E6E8F5] dark:bg-[#24324E] mx-0.5" />
          {[
            { id: 'explain_selection', label: 'Explain', icon: Sparkles },
            { id: 'simplify', label: 'Simply', icon: BookOpen },
            { id: 'summarize_selection', label: 'Summarize', icon: FileText },
            { id: 'short_notes', label: 'Short Notes', icon: ScanLine },
            { id: 'give_example', label: 'Example', icon: Lightbulb },
          ].map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => {
                  onContextualAction?.({
                    action: act.id,
                    selectedText: selectionPopup.text,
                    page: selectionPopup.page,
                  });
                  setSelectionPopup(null);
                  window.getSelection()?.removeAllRanges();
                }}
                className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[#F5F6FC] dark:bg-[#11182B] text-[#111827] dark:text-white hover:bg-[#6D4AFF] hover:text-white transition-colors inline-flex items-center gap-1 cursor-pointer"
              >
                <Icon className="w-3 h-3" /> {act.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              onSaveSelectionToNotes?.({
                title: `${doc?.title || 'PDF'} — Page ${selectionPopup.page}`,
                content: selectionPopup.text,
                documentId: doc?.id || '',
              });
              setSelectionPopup(null);
              window.getSelection()?.removeAllRanges();
            }}
            className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white transition-colors inline-flex items-center gap-1 cursor-pointer"
          >
            <BookmarkPlus className="w-3 h-3" /> Save
          </button>
          <button
            type="button"
            onClick={() => setSelectionPopup(null)}
            className="p-1 text-[#6B7280] hover:text-[#111827] dark:hover:text-white cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
});
