import React, { useState, useMemo, useRef, useLayoutEffect } from 'react';
import { Check, Eye, SlidersHorizontal, Trash2, LayoutTemplate, MoveRight } from 'lucide-react';
import { ResumePreviewDocument } from '../ResumePreviewDocument';
import { SAMPLE_PREVIEW_RESUME } from '../../../data/samplePreviewResume';
import { getTemplateDefaultDesign } from '../../../services/resumeService';
import { cn } from '../../../utils/cn';

const PALETTE_COLORS = [
  { id: 'emerald', hex: '#10B981', label: 'Emerald' },
  { id: 'indigo', hex: '#4F46E5', label: 'Royal Indigo' },
  { id: 'blue', hex: '#0284C7', label: 'Ocean Blue' },
  { id: 'slate', hex: '#0F172A', label: 'Slate Noir' },
  { id: 'rose', hex: '#E11D48', label: 'Crimson Rose' },
  { id: 'amber', hex: '#D97706', label: 'Sunset Amber' },
];

export const ResumeTemplateCard = ({
  template,
  isSelected,
  onSelect,
  onPreview,
  onEdit,
  onDelete,
}) => {
  const [selectedColor, setSelectedColor] = useState(
    template.defaultAccentColor || PALETTE_COLORS[0].hex
  );
  const stageRef = useRef(null);
  const [stageSize, setStageSize] = useState({ width: 260, height: 310 });

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    };

    updateSize();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Build authentic preview resume for this specific template with real sample content
  const previewResume = useMemo(() => {
    const baseDesign = template.design || getTemplateDefaultDesign(template.id || 'modern');
    return {
      ...SAMPLE_PREVIEW_RESUME,
      design: {
        ...baseDesign,
        ...(selectedColor ? { accentColor: selectedColor } : {}),
      },
    };
  }, [template, selectedColor]);

  const previewMetrics = useMemo(() => {
    const pageSize = previewResume?.design?.pageSize || 'a4';
    const PAGE_DIMENSIONS = {
      a4: { width: 794, height: 1123 },
      letter: { width: 816, height: 1056 },
      legal: { width: 816, height: 1344 },
      executive: { width: 696, height: 1008 },
    };
    const dim = PAGE_DIMENSIONS[pageSize] || PAGE_DIMENSIONS.a4;
    const availW = Math.max(120, stageSize.width - 24);
    const availH = Math.max(160, stageSize.height - 20);
    const scale = Math.min(availW / dim.width, availH / dim.height);
    return {
      pageWidth: dim.width,
      pageHeight: dim.height,
      scale,
      boxWidth: Math.round(dim.width * scale),
      boxHeight: Math.round(dim.height * scale),
    };
  }, [previewResume?.design?.pageSize, stageSize.width, stageSize.height]);

  const handleUseTemplate = (e) => {
    if (e) e.stopPropagation();
    if (onSelect) {
      onSelect(template.id, selectedColor, template.design);
    }
  };

  const handleOpenPreview = (e) => {
    if (e) e.stopPropagation();
    if (onPreview) {
      onPreview(template.id, selectedColor);
    }
  };

  return (
    <div
      onClick={handleUseTemplate}
      className={cn(
        'group relative rounded-2xl bg-white dark:bg-[#0A0D14] border transition-all duration-200 flex flex-col justify-between overflow-hidden cursor-pointer',
        isSelected
          ? 'border-emerald-500/50 dark:border-emerald-500/40 shadow-xs'
          : 'border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20 shadow-2xs hover:shadow-md'
      )}
    >
      {/* Pristine Document Stage - Unobstructed Full View */}
      <div
        ref={stageRef}
        onClick={handleOpenPreview}
        className="relative h-[310px] sm:h-[325px] bg-slate-50/80 dark:bg-[#07090E] flex items-center justify-center overflow-hidden cursor-pointer"
      >
        {/* Authentic Scaled Document Sheet */}
        <div
          style={{
            width: `${previewMetrics.boxWidth}px`,
            height: `${previewMetrics.boxHeight}px`,
          }}
          className="bg-white rounded-xs ring-1 ring-black/[0.06] dark:ring-white/10 shadow-[0_2px_12px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.5)] overflow-hidden relative select-none pointer-events-none group-hover:scale-[1.01] transition-transform duration-200 flex-shrink-0"
        >
          <div
            style={{
              width: `${previewMetrics.pageWidth}px`,
              height: `${previewMetrics.pageHeight}px`,
              transform: `scale(${previewMetrics.scale})`,
              transformOrigin: 'top left',
            }}
          >
            <ResumePreviewDocument resume={previewResume} isThumbnail />
          </div>
        </div>

        {/* Clean Center Hover Preview Pill */}
        <div className="absolute inset-0 bg-slate-950/20 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-center justify-center p-4 z-20">
          <button
            type="button"
            onClick={handleOpenPreview}
            className="px-3.5 py-1.5 rounded-full bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-semibold shadow-lg border border-slate-200/80 dark:border-white/10 flex items-center justify-center gap-1.5 hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
        </div>

        {/* Top Right: Custom Edit/Delete Buttons (if custom template) */}
        {template.isCustom && (
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1 z-10">
            {onEdit && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(template);
                }}
                title="Modify Template"
                className="px-2 py-0.5 rounded-md bg-white/95 dark:bg-slate-900/95 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white text-[10px] font-medium border border-slate-200/80 dark:border-white/10 shadow-2xs cursor-pointer"
              >
                <SlidersHorizontal className="w-3 h-3 inline mr-1" />
                <span>Edit</span>
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (window.confirm(`Delete custom template "${template.name}"?`)) {
                    onDelete(template.id);
                  }
                }}
                title="Delete Template"
                className="w-5 h-5 rounded-md bg-white/95 dark:bg-slate-900/95 text-slate-400 hover:text-rose-500 border border-slate-200/80 dark:border-white/10 flex items-center justify-center shadow-2xs cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Ultra-Clean Card Info & Action Bar */}
      <div className="p-3.5 bg-white dark:bg-[#0A0D14] border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-3">
        {/* Left: Template Name, Category, ATS Rating & Color Dots */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white tracking-tight truncate">
              {template.name}
            </h3>
            {template.atsRating && (
              <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold shrink-0">
                • {template.atsRating.replace(' Safe', '').replace(' Score', '')}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 mt-1.5">
            <div className="flex items-center gap-1.5">
              {PALETTE_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedColor(c.hex);
                  }}
                  style={{ backgroundColor: c.hex }}
                  className={cn(
                    'w-3 h-3 rounded-full transition-transform cursor-pointer shadow-2xs',
                    selectedColor === c.hex
                      ? 'ring-1.5 ring-offset-1 ring-slate-900 dark:ring-white scale-110'
                      : 'hover:scale-125 opacity-70 hover:opacity-100'
                  )}
                  title={c.label}
                />
              ))}
            </div>
            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-normal truncate">
              {template.category}
            </span>
          </div>
        </div>

        {/* Right: Simple, Long Arrow Action Button (No background) */}
        <button
          type="button"
          onClick={handleUseTemplate}
          title={isSelected ? 'Active Template' : 'Use This Template'}
          aria-label={isSelected ? 'Active Template' : 'Use This Template'}
          className={cn(
            'group/btn p-1.5 flex items-center justify-center transition-colors duration-150 cursor-pointer shrink-0 bg-transparent border-0 outline-none',
            isSelected
              ? 'text-emerald-500 hover:text-emerald-400'
              : 'text-slate-400 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
          )}
        >
          {isSelected ? (
            <Check className="w-5 h-5 stroke-[2.5]" />
          ) : (
            <MoveRight className="w-5 h-5 stroke-[2] transition-transform duration-150 group-hover/btn:translate-x-1" />
          )}
        </button>
      </div>
    </div>
  );
};
