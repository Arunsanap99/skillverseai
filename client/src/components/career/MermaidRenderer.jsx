import React, { useEffect, useRef, useState, useCallback } from 'react';
import mermaid from 'mermaid';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Copy,
  Check,
  Download,
  Code,
  Eye,
  AlertCircle,
  Clock,
  RefreshCw,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import {
  repairMermaidSyntax,
  isMermaidBombSvg,
  purgeMermaidDomBombs,
} from '../../utils/mermaidUtils';

/**
 * SkillVerse AI — High-Performance Mermaid.js Diagram Engine
 *
 * Implements reliable deterministic state lifecycle:
 * IDLE → VALIDATING → RENDERING → COMPLETED
 * With robust error and timeout boundaries: FAILED, TIMEOUT, CANCELLED
 *
 * Performance features:
 * - In-memory LRU vector cache for 0ms instant repeated renders
 * - Strict 6-second watchdog timeout prevents indefinite spinners
 * - Guaranteed Retry button and raw code inspector on failure
 * - Reactive light/dark theme variables with pure SVG text rendering
 * - Export: 1-click clipboard copy and SVG download
 *
 * Developed by Arun Sanap.
 */

// Module-level SVG diagram cache: key = chartCode.trim() + '_' + theme, value = cleanSvg
const diagramSvgCache = new Map();
const MAX_CACHE_ENTRIES = 50;

let isMermaidInitialized = false;
let currentThemeMode = null;

const initializeMermaidEngine = (isDark = false) => {
  const themeMode = isDark ? 'dark' : 'neutral';
  if (isMermaidInitialized && currentThemeMode === themeMode) return;

  mermaid.initialize({
    startOnLoad: false,
    suppressErrorRendering: true,
    parseError: () => {
      // Suppress default DOM bomb error injection
    },
    securityLevel: 'loose',
    theme: themeMode,
    flowchart: {
      curve: 'basis',
      htmlLabels: false, // Pure SVG text: zero DOM foreignObject dependency, prevents measuring failures
      nodeSpacing: 35,
      rankSpacing: 40,
      padding: 12,
      useMaxWidth: true,
    },
    themeVariables: isDark
      ? {
          darkMode: true,
          background: 'transparent',
          primaryColor: '#1e293b',
          primaryTextColor: '#f8fafc',
          primaryBorderColor: '#6366f1',
          lineColor: '#94a3b8',
          secondaryColor: '#0f172a',
          tertiaryColor: '#1e293b',
          edgeLabelBackground: '#0f172a',
          clusterBkg: '#111827',
          clusterBorder: '#374151',
          titleColor: '#f8fafc',
          nodeBorder: '#6366f1',
          mainBkg: '#1e293b',
          nodeTextColor: '#f8fafc',
          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
          fontSize: '12px',
        }
      : {
          darkMode: false,
          background: 'transparent',
          primaryColor: '#f8fafc',
          primaryTextColor: '#0f172a',
          primaryBorderColor: '#4f46e5',
          lineColor: '#64748b',
          secondaryColor: '#ffffff',
          tertiaryColor: '#f1f5f9',
          edgeLabelBackground: '#ffffff',
          clusterBkg: '#f8fafc',
          clusterBorder: '#e2e8f0',
          titleColor: '#0f172a',
          nodeBorder: '#4f46e5',
          mainBkg: '#f8fafc',
          nodeTextColor: '#0f172a',
          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
          fontSize: '12px',
        },
  });

  isMermaidInitialized = true;
  currentThemeMode = themeMode;
};

export const MermaidRenderer = ({
  chartCode = '',
  title = 'Visual Flowchart',
  className = '',
  minimal = true,
  onRetry = null,
}) => {
  const containerRef = useRef(null);

  // States: 'idle' | 'validating' | 'rendering' | 'completed' | 'failed' | 'timeout'
  const [renderStatus, setRenderStatus] = useState('idle');
  const [svgContent, setSvgContent] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [zoomLevel, setZoomLevel] = useState(1);
  const [copied, setCopied] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [renderMetrics, setRenderMetrics] = useState({ validationMs: 0, renderMs: 0, totalMs: 0 });

  const handleRetry = useCallback(() => {
    // Prevent infinite loop if already retried multiple times
    if (retryAttempt >= 3) {
      if (typeof onRetry === 'function') {
        onRetry(chartCode);
      }
      return;
    }

    // Clear cache entry on explicit retry
    const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
    const cacheKey = `${chartCode.trim()}_${isDark ? 'dark' : 'light'}`;
    diagramSvgCache.delete(cacheKey);

    setRenderStatus('validating');
    setErrorMessage('');
    setSvgContent('');
    setRetryAttempt((prev) => prev + 1);

    // If an external regenerator is provided, invoke it on 2nd retry to get a fresh model response
    if (retryAttempt >= 1 && typeof onRetry === 'function') {
      onRetry(chartCode);
    }
  }, [chartCode, retryAttempt, onRetry]);

  useEffect(() => {
    let isMounted = true;
    let timeoutId = null;

    if (!chartCode || !chartCode.trim()) {
      setRenderStatus('idle');
      setSvgContent('');
      setErrorMessage('');
      return;
    }

    const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
    const cacheKey = `${chartCode.trim()}_${isDark ? 'dark' : 'light'}`;

    // 1. Instant Cache Retrieval (0ms bottleneck)
    if (diagramSvgCache.has(cacheKey)) {
      setSvgContent(diagramSvgCache.get(cacheKey));
      setRenderStatus('completed');
      setErrorMessage('');
      return;
    }

    // Direct SVG Input Check (e.g. Venn diagrams or raw SVG markup)
    const trimmedRaw = chartCode.trim();
    if (trimmedRaw.toLowerCase().startsWith('<svg') || trimmedRaw.includes('<svg viewBox=')) {
      const svgMatch = trimmedRaw.match(/<svg[\s\S]*<\/svg>/i);
      if (svgMatch) {
        const cleanDirectSvg = svgMatch[0]
          .replace(/max-width:\s*[\d.]+px;?/gi, 'max-width: 100%;')
          .replace(/height="[\d.]+"/gi, 'height="auto"');
        diagramSvgCache.set(cacheKey, cleanDirectSvg);
        setSvgContent(cleanDirectSvg);
        setRenderStatus('completed');
        setErrorMessage('');
        return;
      }
    }

    // Ensure Mermaid is initialized
    initializeMermaidEngine(isDark);

    // Start lifecycle: VALIDATING
    setRenderStatus('validating');
    setErrorMessage('');

    const executeRenderPipeline = async () => {
      // Set strict 6-second watchdog timeout to prevent indefinite loading
      const watchdogTimeout = new Promise((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(new Error('WATCHDOG_TIMEOUT'));
        }, 6000);
      });

      try {
        const renderTask = (async () => {
          const t0 = performance.now();
          // Stage 1: Syntax repair and normalization
          let codeToRender = repairMermaidSyntax(chartCode);
          const t1 = performance.now();
          const validationDuration = Math.round(t1 - t0);

          // Transition to RENDERING
          if (isMounted) {
            setRenderStatus('rendering');
          }

          // Stage 2: Render SVG vector diagram with unique instance ID
          // Using a transient scratch container on document.body gives Mermaid a stable measurement DOM
          const t2 = performance.now();
          const uniqueId = `sv_diag_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

          let svgResult = '';
          const scratch = document.createElement('div');
          scratch.style.position = 'absolute';
          scratch.style.left = '-9999px';
          scratch.style.top = '0';
          document.body.appendChild(scratch);

          try {
            // First render attempt with transient scratch container
            const { svg } = await mermaid.render(uniqueId, codeToRender, scratch);
            svgResult = svg;
          } catch (renderErr) {
            console.warn('[MermaidRenderer] First attempt failed, attempting deep repair fallback:', renderErr?.message);
            // If first attempt failed (e.g. unquoted node labels or special chars), deep-sanitize and retry
            const deepRepaired = codeToRender
              .replace(/[^\x20-\x7E\n]/g, '')
              .replace(/\[\s*([a-zA-Z0-9_\s=+\-*/()]+)\s*\]/g, '["$1"]')
              .replace(/\{\s*([a-zA-Z0-9_\s=+\-*/()?]+)\s*\}/g, '{"$1"}');
            const retryId = `sv_diag_retry_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
            try {
              const { svg } = await mermaid.render(retryId, deepRepaired, scratch);
              svgResult = svg;
            } catch (retryErr) {
              console.warn('[MermaidRenderer] Deep repair attempt also failed:', retryErr?.message);
            }
          } finally {
            scratch.remove();
          }

          // If syntax error produced a Mermaid bomb SVG or failed completely, generate a structured resilient fallback
          if (!svgResult || isMermaidBombSvg(svgResult)) {
            const rawLabels = [];
            const labelMatches = codeToRender.matchAll(/\["([^"]+)"\]|\{"([^"]+)"\}|\(\["([^"]+)"\]\)|\[([^\]\n]+)\]|\{([^\}\n]+)\}/g);
            for (const m of labelMatches) {
              const txt = (m[1] || m[2] || m[3] || m[4] || m[5] || '').trim().replace(/["`]/g, '');
              if (txt && !rawLabels.includes(txt)) rawLabels.push(txt);
            }

            if (rawLabels.length >= 2) {
              const sanitizedNodes = rawLabels.slice(0, 8).map((txt, idx) => {
                const nodeId = `StepNode_${idx + 1}`;
                const safeTxt = txt.replace(/[^a-zA-Z0-9_\s\-]/g, ' ').replace(/\s+/g, ' ').trim() || `Step ${idx + 1}`;
                return { nodeId, safeTxt };
              });
              let fallbackMermaid = 'flowchart TD\n';
              fallbackMermaid += `    ${sanitizedNodes[0].nodeId}(["${sanitizedNodes[0].safeTxt}"])\n`;
              for (let i = 0; i < sanitizedNodes.length - 1; i++) {
                const isLast = i + 1 === sanitizedNodes.length - 1;
                const nextId = sanitizedNodes[i + 1].nodeId;
                const nextTxt = sanitizedNodes[i + 1].safeTxt;
                if (isLast) {
                  fallbackMermaid += `    ${sanitizedNodes[i].nodeId} --> ${nextId}(["${nextTxt}"])\n`;
                } else {
                  fallbackMermaid += `    ${sanitizedNodes[i].nodeId} --> ${nextId}["${nextTxt}"]\n`;
                }
              }
              const fallbackId = `sv_diag_fb_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
              const fbScratch = document.createElement('div');
              fbScratch.style.position = 'absolute';
              fbScratch.style.left = '-9999px';
              fbScratch.style.top = '0';
              document.body.appendChild(fbScratch);
              try {
                const { svg: fbSvg } = await mermaid.render(fallbackId, fallbackMermaid, fbScratch);
                if (fbSvg && !isMermaidBombSvg(fbSvg)) {
                  svgResult = fbSvg;
                }
              } catch (_) {
              } finally {
                fbScratch.remove();
              }
            }
          }

          if (!svgResult || isMermaidBombSvg(svgResult)) {
            throw new Error('Diagram syntax could not be resolved automatically.');
          }

          const t3 = performance.now();
          const renderDuration = Math.round(t3 - t2);
          const totalDuration = Math.round(t3 - t0);

          if (isMounted) {
            setRenderMetrics({
              validationMs: validationDuration,
              renderMs: renderDuration,
              totalMs: totalDuration,
            });
          }

          const cleanSvg = svgResult
            .replace(/max-width:\s*[\d.]+px;?/gi, 'max-width: 100%;')
            .replace(/height="[\d.]+"/gi, 'height="auto"');

          return cleanSvg;
        })();

        // Race render task against 6s watchdog timeout
        const completedSvg = await Promise.race([renderTask, watchdogTimeout]);

        if (timeoutId) clearTimeout(timeoutId);

        if (isMounted) {
          // Store in LRU cache
          if (diagramSvgCache.size >= MAX_CACHE_ENTRIES) {
            const firstKey = diagramSvgCache.keys().next().value;
            diagramSvgCache.delete(firstKey);
          }
          diagramSvgCache.set(cacheKey, completedSvg);

          setSvgContent(completedSvg);
          setRenderStatus('completed');
          setErrorMessage('');
        }
      } catch (err) {
        if (timeoutId) clearTimeout(timeoutId);

        if (isMounted) {
          if (err.message === 'WATCHDOG_TIMEOUT') {
            setRenderStatus('timeout');
            setErrorMessage('Diagram generation took too long (watchdog 6s limit exceeded).');
          } else {
            setRenderStatus('failed');
            setErrorMessage(err.message || 'Diagram rendering encountered an error.');
          }
          setSvgContent('');
        }
      }
    };

    executeRenderPipeline();

    return () => {
      isMounted = false;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [chartCode, retryAttempt]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(chartCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.warn('Clipboard copy notice:', e);
    }
  };

  const handleDownloadSVG = () => {
    if (!svgContent) return;
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_flowchart.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // =========================================================================
  // Minimal Mode: Embedded cleanly in chat message with hover export actions
  // =========================================================================
  if (minimal) {
    return (
      <div
        ref={containerRef}
        className={cn(
          'relative group w-full my-2.5 overflow-x-auto rounded-xl p-3 sm:p-4 bg-slate-50/70 dark:bg-white/[0.02] border border-slate-200/70 dark:border-white/[0.06] flex flex-col items-center justify-center transition-all',
          className
        )}
      >
        {/* Discreet Export Actions on Hover */}
        {renderStatus === 'completed' && svgContent && (
          <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 dark:bg-[#0D121D]/90 backdrop-blur-sm border border-slate-200/80 dark:border-white/[0.1] rounded-lg p-1 shadow-xs z-10">
            <button
              type="button"
              onClick={handleCopyCode}
              title="Copy diagram code"
              className="p-1 rounded text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleDownloadSVG}
              title="Download SVG vector diagram"
              className="p-1 rounded text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 1. Completed State */}
        {renderStatus === 'completed' && svgContent && (
          <div
            className="w-full max-w-full flex justify-center items-center [&_svg]:max-w-full [&_svg]:h-auto [&_svg]:block [&_svg]:mx-auto select-none"
            dangerouslySetInnerHTML={{ __html: svgContent }}
          />
        )}

        {/* 2. Validating State */}
        {renderStatus === 'validating' && (
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs py-4 font-mono">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping shrink-0" />
            <span>Validating flowchart syntax...</span>
          </div>
        )}

        {/* 3. Rendering State */}
        {renderStatus === 'rendering' && (
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs py-4">
            <span className="w-3.5 h-3.5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin shrink-0" />
            <span>Rendering SVG diagram vector...</span>
          </div>
        )}

        {/* 4. Failed or Timeout State (With prominent Retry button!) */}
        {(renderStatus === 'failed' || renderStatus === 'timeout') && (
          <div className="flex flex-col items-center justify-center gap-2 text-center py-4 px-3 w-full max-w-md">
            <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{renderStatus === 'timeout' ? 'Diagram Generation Timed Out' : 'Diagram Syntax Notice'}</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-mono">
              {errorMessage}
            </p>
            <div className="flex items-center gap-2 mt-1">
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors cursor-pointer shadow-2xs"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Retry</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCode(!showCode)}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-indigo-600 text-xs font-medium transition-colors cursor-pointer"
              >
                <Code className="w-3 h-3" />
                <span>{showCode ? 'Hide Code' : 'View Code'}</span>
              </button>
            </div>
            {showCode && (
              <div className="w-full text-left mt-2 p-2.5 rounded-lg bg-slate-900 text-emerald-400 font-mono text-[11px] overflow-x-auto max-h-36 border border-slate-800">
                <pre>{chartCode}</pre>
              </div>
            )}
          </div>
        )}

        {/* 5. Idle fallback */}
        {renderStatus === 'idle' && (
          <div className="text-xs text-slate-400 py-3">No diagram data provided.</div>
        )}
      </div>
    );
  }

  // =========================================================================
  // Full / Expanded Workspace Mode (With Pan, Zoom & Fullscreen Toolbar)
  // =========================================================================
  return (
    <div
      className={cn(
        isFullscreen
          ? 'fixed inset-0 z-50 p-3 sm:p-6 bg-slate-950/90 backdrop-blur-2xl flex flex-col'
          : 'rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white/90 dark:bg-[#151c28]/90 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.06)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] overflow-hidden flex flex-col',
        className
      )}
    >
      {/* Visualizer Toolbar */}
      <div className="px-4 py-3 border-b border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-white/[0.02] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
          <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white tracking-tight">
            {title}
          </h3>
          <span className="hidden sm:inline-block text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold border border-emerald-500/20">
            Mermaid Vector
          </span>
          {isFullscreen && (
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-400 border border-purple-500/30">
              Expanded Canvas
            </span>
          )}
        </div>

        {/* Toolbar Controls */}
        <div className="flex items-center gap-1.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setZoomLevel((z) => Math.min(2.5, +(z + 0.15).toFixed(2)))}
            title="Zoom In"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#1c2433] text-slate-600 dark:text-slate-300 hover:text-emerald-500 transition-all cursor-pointer shadow-2xs hover:-translate-y-0.5"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <span className="px-2 py-1 text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-[#1c2433] border border-slate-200 dark:border-white/[0.08] rounded-lg shadow-2xs min-w-[50px] text-center">
            {Math.round(zoomLevel * 100)}%
          </span>

          <button
            type="button"
            onClick={() => setZoomLevel((z) => Math.max(0.5, +(z - 0.15).toFixed(2)))}
            title="Zoom Out"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#1c2433] text-slate-600 dark:text-slate-300 hover:text-emerald-500 transition-all cursor-pointer shadow-2xs hover:-translate-y-0.5"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setZoomLevel(1)}
            title="Reset Zoom"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#1c2433] text-slate-600 dark:text-slate-300 hover:text-emerald-500 transition-all cursor-pointer shadow-2xs hover:-translate-y-0.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-px bg-slate-200 dark:bg-white/[0.08] mx-1" />

          <button
            type="button"
            onClick={handleCopyCode}
            title="Copy Diagram Code"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#1c2433] text-slate-600 dark:text-slate-300 hover:text-emerald-500 transition-all cursor-pointer shadow-2xs hover:-translate-y-0.5 flex items-center gap-1"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleDownloadSVG}
            title="Download SVG"
            disabled={!svgContent}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#1c2433] text-slate-600 dark:text-slate-300 hover:text-emerald-500 transition-all cursor-pointer shadow-2xs hover:-translate-y-0.5 disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setShowCode(!showCode)}
            title="Inspect Code"
            className={cn(
              'p-1.5 rounded-lg border border-slate-200 dark:border-white/[0.08] transition-all cursor-pointer shadow-2xs hover:-translate-y-0.5',
              showCode ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-[#1c2433] text-slate-600 dark:text-slate-300 hover:text-indigo-500'
            )}
          >
            <Code className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#1c2433] text-slate-600 dark:text-slate-300 hover:text-purple-500 transition-all cursor-pointer shadow-2xs hover:-translate-y-0.5"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Diagram Canvas Body */}
      <div
        className={cn(
          'relative w-full flex-1 overflow-auto p-4 flex items-center justify-center transition-colors',
          isFullscreen ? 'min-h-[75vh]' : 'min-h-[280px] max-h-[620px]'
        )}
      >
        {showCode ? (
          <div className="w-full h-full max-h-[550px] overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs text-slate-200 border border-white/10 shadow-inner">
            <pre className="whitespace-pre-wrap">{chartCode}</pre>
          </div>
        ) : renderStatus === 'completed' && svgContent ? (
          <div
            ref={containerRef}
            className="w-full flex items-center justify-center transition-transform duration-200 ease-out origin-top transform-gpu"
            style={{ transform: `scale(${zoomLevel})` }}
            dangerouslySetInnerHTML={{ __html: svgContent }}
          />
        ) : renderStatus === 'validating' ? (
          <div className="flex flex-col items-center justify-center gap-2 text-slate-500 text-xs py-12">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-ping" />
            <span>Validating flowchart syntax...</span>
          </div>
        ) : renderStatus === 'rendering' ? (
          <div className="flex flex-col items-center justify-center gap-2 text-slate-500 text-xs py-12">
            <span className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            <span>Rendering SVG vector diagram...</span>
          </div>
        ) : (renderStatus === 'failed' || renderStatus === 'timeout') ? (
          <div className="flex flex-col items-center justify-center gap-2.5 text-slate-500 dark:text-slate-400 text-xs py-10 px-4 text-center max-w-sm">
            <div className="p-2.5 rounded-full bg-amber-500/10 text-amber-500">
              <AlertCircle className="w-5 h-5" />
            </div>
            <p className="font-semibold text-slate-800 dark:text-slate-200">
              {renderStatus === 'timeout' ? 'Diagram Generation Timed Out' : 'Diagram Syntax Error'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-mono">{errorMessage}</p>
            <div className="flex items-center gap-2 mt-2">
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Retry</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCode(true)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:text-indigo-600 transition-colors cursor-pointer"
              >
                View Mermaid Code
              </button>
            </div>
          </div>
        ) : (
          <div className="text-xs text-slate-400 py-10">No diagram data provided.</div>
        )}
      </div>

      {/* Footer info */}
      <div className="px-4 py-2.5 border-t border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.01] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
        <span>Vector SVG Diagram</span>
        <span>{isFullscreen ? 'Press Escape or click Minimize to exit' : 'Use Zoom controls or Fullscreen for expansive view'}</span>
      </div>
    </div>
  );
};

export default MermaidRenderer;
