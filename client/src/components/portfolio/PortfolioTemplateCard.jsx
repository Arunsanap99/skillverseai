import React, { useState } from 'react';
import { Eye, LayoutTemplate, Check } from 'lucide-react';
import { cn } from '../../utils/cn';

/**
 * Static abstract thumbnail for a template spec (generated from its layout archetype +
 * palette). Not a screenshot of a real render — a compact visual cue for the gallery.
 * Implemented templates get a live render preview via PortfolioPreviewModal instead.
 */
const ARCHETYPE_BG = {
  'centered-hero': 'bg-slate-100 dark:bg-slate-800',
  'split-hero': 'bg-slate-100 dark:bg-slate-800',
  'aside-nav': 'bg-white dark:bg-slate-800',
  timeline: 'bg-white dark:bg-slate-800',
  masonry: 'bg-slate-100 dark:bg-slate-800',
  'editorial-column': 'bg-white dark:bg-slate-800',
  'full-bleed': 'bg-slate-900',
  tabbed: 'bg-white dark:bg-slate-800',
  bento: 'bg-slate-100 dark:bg-slate-800',
  'horizontal-scroll': 'bg-slate-100 dark:bg-slate-800',
};

const ACCENT_DOT = {
  indigo: 'bg-indigo-500',
  slate: 'bg-slate-400',
  stone: 'bg-stone-400',
  emerald: 'bg-emerald-500',
  blue: 'bg-blue-500',
  violet: 'bg-violet-500',
  dark: 'bg-slate-700',
  cyan: 'bg-cyan-500',
  pink: 'bg-pink-500',
  orange: 'bg-orange-500',
  purple: 'bg-purple-500',
  amber: 'bg-amber-500',
};

const ArchetypeThumb = ({ layout }) => {
  const bg = ARCHETYPE_BG[layout] || ARCHETYPE_BG['centered-hero'];
  if (layout === 'bento') {
    return (
      <div className="grid h-full grid-cols-3 grid-rows-2 gap-1 p-2">
        <div className="col-span-2 row-span-2 rounded bg-white/70 dark:bg-white/10" />
        <div className="rounded bg-white/70 dark:bg-white/10" />
        <div className="rounded bg-white/70 dark:bg-white/10" />
      </div>
    );
  }
  if (layout === 'timeline') {
    return (
      <div className="flex h-full gap-2 p-2">
        <div className="w-1/3 rounded bg-white/70 dark:bg-white/10" />
        <div className="flex-1 space-y-1">
          <div className="h-2 w-3/4 rounded bg-white/70 dark:bg-white/10" />
          <div className="h-2 w-1/2 rounded bg-white/70 dark:bg-white/10" />
          <div className="h-2 w-2/3 rounded bg-white/70 dark:bg-white/10" />
        </div>
      </div>
    );
  }
  if (layout === 'split-hero') {
    return (
      <div className="flex h-full gap-1 p-2">
        <div className="w-1/2 rounded bg-white/70 dark:bg-white/10" />
        <div className="flex-1 rounded bg-black/10 dark:bg-white/10" />
      </div>
    );
  }
  if (layout === 'aside-nav') {
    return (
      <div className="flex h-full gap-1 p-2">
        <div className="w-1/4 rounded bg-white/70 dark:bg-white/10" />
        <div className="flex-1 rounded bg-white/70 dark:bg-white/10" />
      </div>
    );
  }
  if (layout === 'full-bleed') {
    return <div className="h-full w-full bg-black/20 dark:bg-white/10" />;
  }
  // default centered column
  return (
    <div className="flex h-full flex-col items-center gap-1 p-3">
      <div className="h-6 w-6 rounded-full bg-white/80 dark:bg-white/20" />
      <div className="h-2 w-2/3 rounded bg-white/80 dark:bg-white/20" />
      <div className="h-1.5 w-1/2 rounded bg-white/60 dark:bg-white/15" />
    </div>
  );
};

const TemplateThumb = ({ template }) => (
  <div className={`relative flex h-36 items-center justify-center overflow-hidden ${ARCHETYPE_BG[template.layout] || ARCHETYPE_BG['centered-hero']}`}>
    <ArchetypeThumb layout={template.layout} />
    <span className={`absolute left-2 top-2 h-2 w-2 rounded-full ${ACCENT_DOT[template.accent] || 'bg-indigo-500'}`} aria-hidden="true" />
  </div>
);

export const PortfolioTemplateCard = ({ template, isSelected, onPreview, onUse }) => {
  const [accent] = useState(template.accent);
  const accentDot = ACCENT_DOT[accent] || 'bg-indigo-500';

  return (
    <div
      className={cn(
        'group flex flex-col overflow-hidden rounded-xl border bg-app-card text-app-text transition-colors',
        isSelected
          ? 'border-indigo-500 ring-1 ring-indigo-500/40'
          : 'border-app-border hover:border-indigo-400/60'
      )}
    >
      <button
        type="button"
        onClick={() => onPreview?.(template)}
        aria-label={`Preview ${template.name}`}
        className="block w-full text-left"
      >
        <TemplateThumb template={template} />
      </button>

      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold">{template.name}</h3>
            <p className="truncate text-[11px] text-app-muted">{template.category}</p>
          </div>
          <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${accentDot}`} aria-hidden="true" />
        </div>

        <div className="flex flex-wrap gap-1">
          <span className="rounded bg-app-input px-1.5 py-0.5 text-[10px] font-medium text-app-muted">{template.layout}</span>
          {template.sections.slice(0, 3).map((s) => (
            <span key={s} className="rounded bg-app-input px-1.5 py-0.5 text-[10px] text-app-muted">{s}</span>
          ))}
        </div>

        <div className="mt-auto flex gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => onPreview?.(template)}
            className="flex h-8 flex-1 items-center justify-center gap-1 rounded-lg border border-app-border text-xs font-semibold hover:bg-app-hover"
          >
            <Eye className="h-3.5 w-3.5" /> Preview
          </button>
          <button
            type="button"
            onClick={() => onUse?.(template)}
            className={cn(
              'flex h-8 flex-1 items-center justify-center gap-1 rounded-lg text-xs font-semibold',
              isSelected ? 'bg-app-hover text-app-text' : 'bg-primary text-primary-foreground hover:opacity-90'
            )}
          >
            {isSelected ? <Check className="h-3.5 w-3.5" /> : <LayoutTemplate className="h-3.5 w-3.5" />}
            {isSelected ? 'Selected' : 'Use'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PortfolioTemplateCard;