import React, { useState, useMemo, useRef, useLayoutEffect, useEffect } from 'react';
import { Check, Eye, SlidersHorizontal, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { ResumePreviewDocument } from '../ResumePreviewDocument';
import { SAMPLE_PREVIEW_RESUME } from '../../../data/samplePreviewResume';
import { getTemplateDefaultDesign } from '../../../services/resumeService';
import { cn } from '../../../utils/cn';

const TEMPLATE_COLOR_PALETTES = {
  classic: ['#1F2937', '#B91C1C', '#2563EB', '#0F766E'],
  traditional: ['#0F172A', '#D97706', '#4F46E5', '#059669'],
  professional: ['#0D5C46', '#0284C7', '#7C3AED', '#334155'],
  'prime-ats': ['#1D4ED8', '#E11D48', '#0D9488', '#B45309'],
  'pure-ats': ['#111827', '#5064F5', '#059669', '#9333EA'],
  'specialist-ats': ['#312E81', '#0EA5E9', '#10B981', '#BE123C'],
};

const PALETTE_PRESETS = [
  ['#5064F5', '#10B981', '#F59E0B', '#E11D48'],
  ['#0F766E', '#0284C7', '#7C3AED', '#B45309'],
  ['#E11D48', '#1D4ED8', '#059669', '#334155'],
  ['#7C3AED', '#EC4899', '#0EA5E9', '#1E293B'],
  ['#B45309', '#0D9488', '#4338CA', '#1F2937'],
  ['#0284C7', '#6366F1', '#16A34A', '#9F1239'],
  ['#15803D', '#EA580C', '#2563EB', '#0F172A'],
  ['#881337', '#0369A1', '#0D9488', '#4F46E5'],
  ['#4338CA', '#D97706', '#059669', '#BE123C'],
  ['#0369A1', '#9333EA', '#16A34A', '#DC2626'],
  ['#059669', '#2563EB', '#DB2777', '#1E293B'],
  ['#DC2626', '#4F46E5', '#0891B2', '#65A30D'],
];

const hashTemplateId = (str = '') => {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
};

const getCardSwatches = (template) => {
  if (Array.isArray(template?.palettes) && template.palettes.length >= 4) {
    return template.palettes.slice(0, 4).map((c) => c.toUpperCase());
  }
  const tplId = template?.id || '';
  if (TEMPLATE_COLOR_PALETTES[tplId]) {
    return TEMPLATE_COLOR_PALETTES[tplId];
  }
  const presetIdx = hashTemplateId(tplId || template?.name || 'default') % PALETTE_PRESETS.length;
  const preset = PALETTE_PRESETS[presetIdx];
  const base = (template?.defaultAccentColor || preset[0]).toUpperCase();
  const list = [base];
  for (const hex of preset) {
    if (list.length >= 4) break;
    const upper = hex.toUpperCase();
    if (!list.includes(upper)) list.push(upper);
  }
  for (const fallback of ['#5064F5', '#0D9488', '#E11D48', '#D97706']) {
    if (list.length >= 4) break;
    if (!list.includes(fallback)) list.push(fallback);
  }
  return list;
};

const deriveCardTags = (template) => {
  const raw = Array.isArray(template?.tags)
    ? template.tags.filter((t) => t && t.toLowerCase() !== 'all')
    : [];
  const merged = Array.from(
    new Set([
      ...raw,
      template?.category,
      ...(Array.isArray(template?.formats) ? template.formats : []),
    ].filter(Boolean))
  );
  return merged.slice(0, 3);
};

export const ResumeTemplateCard = ({
  template,
  isSelected,
  onSelect,
  onPreview,
  onEdit,
  onDelete,
  variant = 'gallery', // 'gallery' | 'showcase'
}) => {
  const swatches = useMemo(
    () => getCardSwatches(template),
    [template]
  );
  const [selectedColor, setSelectedColor] = useState(swatches[0]);

  useEffect(() => {
    setSelectedColor(swatches[0]);
  }, [template?.id, swatches]);

  const stageRef = useRef(null);
  const [stageWidth, setStageWidth] = useState(260);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;

    const updateWidth = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) setStageWidth(rect.width);
    };

    updateWidth();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const previewResume = useMemo(() => {
    const baseDesign = template.design || getTemplateDefaultDesign(template.id || 'modern');
    return {
      ...SAMPLE_PREVIEW_RESUME,
      design: {
        ...baseDesign,
        bodyFontSize: baseDesign.bodyFontSize ? Math.max(Number(baseDesign.bodyFontSize), 12) : 12,
        headingFontSize: baseDesign.headingFontSize ? Math.max(Number(baseDesign.headingFontSize), 14.5) : 14.5,
        sectionTitleFontSize: baseDesign.sectionTitleFontSize
          ? Math.max(Number(baseDesign.sectionTitleFontSize), 13.5)
          : 13.5,
        nameFontSize: baseDesign.nameFontSize ? Math.max(Number(baseDesign.nameFontSize), 28) : 28,
        pageMargins: Math.min(Number(baseDesign.pageMargins) || 12, 12),
        sectionSpacing: Math.min(Number(baseDesign.sectionSpacing) || 13, 13),
        lineHeight: Number(baseDesign.lineHeight) || 1.38,
        ...(selectedColor ? { accentColor: selectedColor } : {}),
      },
    };
  }, [template, selectedColor]);

  const pageDimensions = useMemo(() => {
    const pageSize = previewResume?.design?.pageSize || 'a4';
    const isCompactMobile = stageWidth < 200;
    const PAGE_MAP = {
      a4: { width: 794, height: 1123, stageHeight: isCompactMobile ? 500 : 620 },
      letter: { width: 816, height: 1056, stageHeight: isCompactMobile ? 500 : 620 },
      legal: { width: 816, height: 1344, stageHeight: isCompactMobile ? 510 : 640 },
      executive: { width: 696, height: 1008, stageHeight: isCompactMobile ? 460 : 560 },
    };
    const dim = PAGE_MAP[pageSize] || PAGE_MAP.a4;
    const scale = stageWidth / dim.width;
    return { ...dim, scale };
  }, [previewResume?.design?.pageSize, stageWidth]);

  const cardBadges = useMemo(() => deriveCardTags(template), [template]);

  const handleUseTemplate = (e) => {
    if (e) e.stopPropagation();
    onSelect?.(template.id, selectedColor, template.design);
  };

  const handleOpenPreview = (e) => {
    if (e) e.stopPropagation();
    onPreview?.(template.id, selectedColor);
  };

  const thumbnailStage = (
    <div className={cn('relative', variant === 'showcase' ? 'px-2 pt-1 pb-0 sm:px-3.5 sm:pt-1' : 'p-2 pb-0 sm:p-3 sm:pb-0')}>
      <div
        ref={stageRef}
        onClick={handleOpenPreview}
        style={{ aspectRatio: `${pageDimensions.width} / ${pageDimensions.stageHeight}` }}
        className="w-full relative rounded-md sm:rounded-lg bg-white overflow-hidden ring-1 ring-black/[0.08] dark:ring-white/10 shadow-xs cursor-pointer select-none"
      >
        <div
          style={{
            width: `${pageDimensions.width}px`,
            height: `${pageDimensions.height}px`,
            transform: `scale(${pageDimensions.scale})`,
            transformOrigin: 'top left',
          }}
          className="pointer-events-none"
        >
          <ResumePreviewDocument resume={previewResume} isThumbnail />
        </div>

        {isSelected && (
          <div className="absolute top-2 left-2 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#5064F5] text-white text-[10px] font-semibold shadow-sm">
            <Check className="w-3 h-3" />
            <span>Selected</span>
          </div>
        )}

        {template.isCustom && (
          <div className="absolute top-2 right-2 flex items-center gap-1 z-10">
            {onEdit && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(template);
                }}
                title="Edit custom template"
                className="px-2 py-0.5 rounded-md bg-white/95 dark:bg-[#161D2E]/95 text-[#64748B] dark:text-[#A8B5CA] hover:text-[#0F172A] dark:hover:text-white text-[10px] font-medium border border-[#DCE3EE] dark:border-[#303C50] shadow-xs cursor-pointer"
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
                title="Delete custom template"
                className="w-5 h-5 rounded-md bg-white/95 dark:bg-[#161D2E]/95 text-slate-500 hover:text-rose-500 border border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-center shadow-xs cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );

  const metaRows = (
    <>
      {/* Title & Accent Swatches Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 min-h-[24px]">
        <h3 className="text-xs sm:text-[15px] font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight truncate">
          {template.name}
        </h3>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0" role="group" aria-label={`${template.name} accent colors`}>
          {swatches.map((hex) => {
            const active = selectedColor.toUpperCase() === hex;
            return (
              <button
                key={hex}
                type="button"
                aria-label={`Set ${template.name} color ${hex}`}
                aria-pressed={active}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedColor(hex);
                }}
                style={{ backgroundColor: hex }}
                className={cn(
                  variant === 'showcase'
                    ? 'w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border transition-transform cursor-pointer'
                    : 'w-3 h-3 sm:w-4 sm:h-4 rounded-full sm:rounded-[4px] border transition-transform cursor-pointer',
                  active
                    ? 'border-white ring-2 ring-[#5064F5] scale-110'
                    : 'border-slate-300/60 dark:border-white/15 opacity-85 hover:opacity-100 hover:scale-105'
                )}
              />
            );
          })}
        </div>
      </div>

      {/* Category & Format Badges Row (Desktop/Tablet) */}
      <div className="hidden sm:flex items-center gap-1.5 min-h-[24px] overflow-hidden">
        {cardBadges.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-slate-100 dark:bg-[#1B2436] text-[#64748B] dark:text-[#A8B5CA] border border-[#DCE3EE] dark:border-[#303C50] whitespace-nowrap"
          >
            {tag}
          </span>
        ))}
      </div>
    </>
  );

  const actionRow = (
    <div className="flex sm:grid sm:grid-cols-2 gap-1.5 sm:gap-2 pt-0.5">
      <button
        type="button"
        onClick={handleOpenPreview}
        aria-label="Preview template"
        className="w-8 sm:w-auto h-8 sm:h-9 px-0 sm:px-3 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#1B2436] hover:border-[#5064F5]/60 text-[#0F172A] dark:text-[#F8FAFC] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
      >
        <Eye className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A8B5CA]" aria-hidden="true" />
        <span className="hidden sm:inline">Preview</span>
      </button>

      <button
        type="button"
        onClick={handleUseTemplate}
        aria-label="Use template"
        className="flex-1 sm:flex-none h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg bg-[#5064F5] hover:bg-[#4356E0] text-white text-[11px] sm:text-xs font-semibold flex items-center justify-center transition-colors cursor-pointer shadow-2xs active:scale-[0.98] whitespace-nowrap"
      >
        <span className="sm:hidden">Use</span>
        <span className="hidden sm:inline">Use template</span>
      </button>
    </div>
  );

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.18 }}
      className={cn(
        'group relative rounded-xl sm:rounded-2xl bg-white dark:bg-[#161D2E] border transition-colors duration-200 flex flex-col justify-between overflow-hidden h-full',
        isSelected
          ? 'border-[#5064F5] ring-1 ring-[#5064F5]/40 shadow-[0_12px_30px_rgba(80,100,245,0.18)]'
          : 'border-[#DCE3EE] dark:border-[#303C50] hover:border-[#5064F5]/55 shadow-xs hover:shadow-lg'
      )}
    >
      {variant === 'showcase' ? (
        <>
          <div className="px-2.5 pt-2.5 pb-1 sm:px-3 sm:pt-3 sm:pb-1.5 space-y-1 sm:space-y-1.5">{metaRows}</div>
          {thumbnailStage}
          <div className="p-2 pt-1.5 sm:p-3 sm:pt-2">{actionRow}</div>
        </>
      ) : (
        <>
          {thumbnailStage}
          <div className="p-2 pt-2 sm:p-3 sm:pt-2.5 flex flex-col gap-1.5 sm:gap-2 flex-1 justify-end">
            {metaRows}
            {actionRow}
          </div>
        </>
      )}
    </motion.div>
  );
};

export default ResumeTemplateCard;
