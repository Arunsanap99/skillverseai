/**
 * SkillVerse AI — Premium Template Gallery (Phase 3 Redesign)
 *
 * Visual-first template browsing experience:
 * - Large rendered previews from cached Playwright thumbnails (with lazy loading)
 * - Graceful inline fallback when a thumbnail is not yet cached
 * - Hover effects with live device switching (desktop/tablet/mobile)
 * - Full-screen interactive preview with "Use Template" action
 * - Responsive grid, category filters, and search
 * - No developer-facing labels, counts, or oversized descriptions
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { getTemplateThumbnail } from '../../data/templateThumbnails';
import { RenderPortfolioTemplate } from './templateRegistry';
import { DEMO_PORTFOLIO_DATA } from '../../data/portfolioPreviewData';
import { getPortfolioTemplate } from '../../data/portfolioTemplates';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { EmptyState } from '../ui/EmptyState';
import { PortfolioPreviewModal } from './PortfolioPreviewModal';
import {
  Search, LayoutTemplate, Check, Eye, Monitor, Tablet, Smartphone,
  ArrowUpRight, Sparkles, X,
} from 'lucide-react';
import { cn } from '../../utils/cn';

const DEVICE_META = {
  desktop: { label: 'Desktop', Icon: Monitor, width: 1100 },
  tablet: { label: 'Tablet', Icon: Tablet, width: 768 },
  mobile: { label: 'Mobile', Icon: Smartphone, width: 390 },
};

export const TemplateGallery = ({ templates, onUseTemplate, selectedId, categories, query, setQuery, category, setCategory }) => {
  const [hoveredId, setHoveredId] = useState(null);
  const [previewId, setPreviewId] = useState(null);
  const [device, setDevice] = useState('desktop');
  const [loadedImages, setLoadedImages] = useState(() => new Set());
  const [revealedId, setRevealedId] = useState(null);
  const gridRef = useRef(null);

  const filteredTemplates = useCallback(() => {
    const q = query.trim().toLowerCase();
    return templates.filter((t) => {
      const matchesCat = category === 'All' || t.category === category;
      const matchesQ =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
  }, [templates, category, query]);

  const filtered = filteredTemplates();

  const handlePreview = (template) => {
    setPreviewId(template.id);
    setDevice('desktop');
  };

  const handleUse = (template) => {
    onUseTemplate?.(template);
    setPreviewId(null);
  };

  return (
    <div className="space-y-6" ref={gridRef}>
      {/* Toolbar: category filters + search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {['All', ...categories].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-semibold transition-all',
                category === c
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                  : 'border-app-border bg-app-card text-app-muted hover:border-indigo-400 hover:text-app-text'
              )}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-app-muted" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search templates..."
            className="pl-9"
            aria-label="Search templates"
          />
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<LayoutTemplate className="h-6 w-6" />}
          title="No templates match"
          description="Try a different category or search term."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((template) => (
            <TemplateCard
              key={template.id}
              template={template}
              isSelected={selectedId === template.id}
              onPreview={handlePreview}
              onUse={handleUse}
              device={device}
            />
          ))}
        </div>
      )}

      {/* Full-screen interactive preview */}
      <PortfolioPreviewModal
        isOpen={Boolean(previewId)}
        onClose={() => setPreviewId(null)}
        template={getPortfolioTemplate(previewId)}
        data={DEMO_PORTFOLIO_DATA}
        onUseTemplate={handleUse}
        device={device}
        onDeviceChange={setDevice}
      />
    </div>
  );
};

const TemplateCard = ({ template, isSelected, onPreview, onUse, device: initialDevice = 'desktop' }) => {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [device, setDevice] = useState(initialDevice);
  const thumb = getTemplateThumbnail(template.id, device);

  useEffect(() => {
    if (!thumb) return;
    const img = new Image();
    img.onload = () => setImgLoaded(true);
    img.onerror = () => setImgError(true);
    img.src = thumb;
    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [thumb]);

  const showThumb = thumb && imgLoaded && !imgError;
  const Device = DEVICE_META[device]?.Icon || Monitor;

  return (
    <div
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-2xl border bg-app-card text-app-text transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-500/10',
        isSelected ? 'border-indigo-500 ring-2 ring-indigo-500/30' : 'border-app-border'
      )}
    >
      {/* Preview area */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onPreview?.(template)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onPreview?.(template);
          }
        }}
        className="relative block w-full cursor-pointer overflow-hidden border-b border-app-border bg-slate-100 dark:bg-slate-900"
        style={{ aspectRatio: '4/3', minHeight: '180px' }}
        aria-label={`Preview ${template.name}`}
      >
        {showThumb ? (
          <img
            src={thumb}
            alt={`${template.name} preview`}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            {imgError ? (
              <div className="text-center text-xs text-app-muted">
                <LayoutTemplate className="mx-auto mb-1 h-5 w-5" />
                Preview rendering
              </div>
            ) : (
              <div className="h-full w-full">
                <RenderPortfolioTemplate templateId={template.id} data={DEMO_PORTFOLIO_DATA} />
              </div>
            )}
          </div>
        )}

        {/* Hover overlay: device switcher + quick actions */}
        <div className="absolute inset-0 flex items-center justify-center gap-2 bg-slate-950/60 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <div className="choice-buttons flex">
            {Object.entries(DEVICE_META).map(([key, d]) => (
              <button
                key={key}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setDevice(key);
                }}
                aria-label={`${d.label} preview`}
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-md transition-colors',
                  device === key ? 'bg-white text-slate-900' : 'text-white hover:bg-white/20'
                )}
              >
                <d.Icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
        </div>

        {/* Selection indicator */}
        {isSelected && (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white shadow">
            <Check className="h-3 w-3" /> Selected
          </span>
        )}
      </div>

      {/* Card body: name + category + actions */}
      <div className="flex flex-1 flex-col gap-2.5 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-app-text">{template.name}</h3>
            <p className="truncate text-xs text-app-muted">{template.category}</p>
          </div>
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
              'flex h-8 flex-1 items-center justify-center gap-1 rounded-lg text-xs font-semibold transition-colors',
              isSelected
                ? 'bg-app-hover text-app-text'
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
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

export default TemplateGallery;
