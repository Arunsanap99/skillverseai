import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GripVertical } from 'lucide-react';
import { cn } from '../../utils/cn';

const DEFAULT_LEFT_WIDTH = 500;
const MIN_LEFT_WIDTH = 360;
const STORAGE_KEY = 'skillverse_resume_split_width';

export const ResizableSplitPane = ({
  left,
  right,
  mobileView = 'editor',
  className = '',
  minWidth = MIN_LEFT_WIDTH,
}) => {
  const containerRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isDesktop, setIsDesktop] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(min-width: 1024px)');
    const onChange = (e) => setIsDesktop(e.matches);
    setIsDesktop(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const [leftWidth, setLeftWidth] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= MIN_LEFT_WIDTH) {
          return parsed;
        }
      }
    } catch (_) { }
    return DEFAULT_LEFT_WIDTH;
  });

  // Calculate dynamic maximum width (up to 70% of container or 850px)
  const getMaxWidth = useCallback(() => {
    if (!containerRef.current) return 850;
    const containerWidth = containerRef.current.clientWidth;
    return Math.min(850, Math.floor(containerWidth * 0.68));
  }, []);

  const handlePointerDown = (e) => {
    // Only primary mouse button or touch
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    if (!isDragging || !containerRef.current) return;
    const containerRect = containerRef.current.getBoundingClientRect();
    const newWidth = e.clientX - containerRect.left;
    const maxWidth = getMaxWidth();

    const clamped = Math.max(minWidth, Math.min(newWidth, maxWidth));
    setLeftWidth(clamped);
  };

  const handlePointerUp = (e) => {
    if (isDragging) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch (_) { }
      setIsDragging(false);
      try {
        localStorage.setItem(STORAGE_KEY, leftWidth.toString());
      } catch (_) { }
    }
  };

  // Reset to default on double-click
  const handleDoubleClick = () => {
    setLeftWidth(DEFAULT_LEFT_WIDTH);
    try {
      localStorage.setItem(STORAGE_KEY, DEFAULT_LEFT_WIDTH.toString());
    } catch (_) { }
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        'flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden relative select-none print:overflow-visible print:h-auto print:block print:pb-0',
        isDragging && 'cursor-col-resize select-none',
        className
      )}
    >
      {/* LEFT PANE: Information Forms / Workspace */}
      <div
        className={cn(
          'flex-shrink-0 flex flex-col h-full min-h-0 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] shadow-xs overflow-hidden no-print print:hidden resume-editor-panel transition-[width] duration-75',
          mobileView === 'preview' ? 'hidden lg:flex' : 'flex w-full lg:w-auto'
        )}
        style={{
          width: isDesktop ? `${leftWidth}px` : undefined,
        }}
      >
        {left}
      </div>

      {/* RESIZER DIVIDER (Visible on lg+ screens) */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-valuenow={leftWidth}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        title="Drag to resize panels • Double-click to reset"
        className={cn(
          'hidden lg:flex items-center justify-center w-3 hover:w-3.5 -mx-1 z-30 cursor-col-resize group select-none transition-all duration-150 relative touch-none no-print print:hidden',
          isDragging && 'w-3.5'
        )}
      >
        {/* Subtle vertical line */}
        <div
          className={cn(
            'w-1 h-full rounded-full transition-all duration-150',
            isDragging
              ? 'bg-indigo-600 dark:bg-indigo-500 shadow-md shadow-indigo-500/30'
              : 'bg-transparent group-hover:bg-indigo-400/50 dark:group-hover:bg-indigo-500/40'
          )}
        />

        {/* Center Grab Handle Pill */}
        <div
          className={cn(
            'absolute top-1/2 -translate-y-1/2 w-4 h-9 rounded-full border border-slate-200/80 dark:border-white/[0.1] bg-white dark:bg-[#121826] shadow-sm flex items-center justify-center transition-all duration-150',
            isDragging
              ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 scale-110 shadow-md'
              : 'text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:scale-105'
          )}
        >
          <GripVertical className="w-3 h-3" />
        </div>
      </div>

      {/* RIGHT PANE: Live Document Preview */}
      <div
        className={cn(
          'flex-1 min-w-0 flex flex-col h-full min-h-0 print:h-auto print:w-full print:block',
          mobileView === 'editor' ? 'hidden lg:flex' : 'flex'
        )}
      >
        {right}
      </div>
    </div>
  );
};
