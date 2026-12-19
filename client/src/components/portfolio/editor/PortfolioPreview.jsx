/**
 * SkillVerse AI — Portfolio Preview (Phase 2)
 *
 * Renders a selected Phase 1 template inside a device frame, applying design
 * settings (colors, typography, spacing, section visibility) at the wrapper
 * level so template switching preserves user content without touching templates.
 */

import React, { useEffect, useRef } from 'react';
import { Monitor, Tablet, Smartphone, Eye, RotateCcw } from 'lucide-react';
import { RenderPortfolioTemplate } from '../templateRegistry';
import { PORTFOLIO_SECTIONS, SECTION_LABELS } from '../../../data/portfolioSchema';

const DEVICE_WIDTHS = { desktop: 1024, tablet: 768, mobile: 390 };
const DEVICE_LABELS = { desktop: 'Desktop', tablet: 'Tablet', mobile: 'Mobile' };

const DESIGN_VARIABLES = (design) => {
  const accentMap = {
    indigo: '#4F46E5', slate: '#64748B', stone: '#78716C', emerald: '#10B981',
    blue: '#3B82F6', violet: '#8B5CF6', dark: '#334155', cyan: '#06B6D4',
    pink: '#EC4899', orange: '#F97316', purple: '#A855F7', amber: '#F59E0B',
  };
  return {
    '--pf-accent': accentMap[design.accent] || accentMap.indigo,
    '--pf-bg': design.background === 'white' ? '#FFFFFF' : '#0F172A',
    '--pf-surface': design.surface === 'white' ? '#FFFFFF' : '#1E293B',
    '--pf-text': design.text === 'slate-900' ? '#0F172A' : '#F8FAFC',
    '--pf-muted': design.muted === 'slate-500' ? '#64748B' : '#94A3B8',
    '--pf-heading-font': design.typography.headingFont === 'serif' ? 'Georgia, "Times New Roman", serif' : 'system-ui, -apple-system, sans-serif',
    '--pf-body-font': design.typography.bodyFont === 'serif' ? 'Georgia, "Times New Roman", serif' : 'system-ui, -apple-system, sans-serif',
    '--pf-section-padding': `${design.spacing.sectionPadding || 6}rem`,
    '--pf-gap': `${design.spacing.gap || 4}rem`,
    '--pf-max-width': design.layout.maxWidth || 'max-w-3xl',
  };
};

export const PortfolioPreview = ({ content, design, visibleSections, device = 'desktop', className = '' }) => {
  const containerRef = useRef(null);
  const templateId = design.templateId;

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const vars = DESIGN_VARIABLES(design);
    Object.entries(vars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });

    // Hide/show sections based on visibleSections
    PORTFOLIO_SECTIONS.forEach((sectionId) => {
      const el = root.querySelector(`#${sectionId}`);
      if (el) {
        el.style.display = visibleSections.includes(sectionId) ? '' : 'none';
      }
    });
  }, [content, design, visibleSections, device]);

  const width = DEVICE_WIDTHS[device] || DEVICE_WIDTHS.desktop;

  return (
    <div className={className}>
      <div
        ref={containerRef}
        className="relative mx-auto w-full max-w-[1024px] rounded-2xl border border-slate-200 shadow-xl dark:border-slate-700 overflow-hidden"
        style={{ maxWidth: `${width}px` }}
      >
        {/* Device chrome */}
        <div className="flex items-center justify-between px-4 py-2 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
          <div className="flex -space-x-2">
            {[Monitor, Tablet, Smartphone].map((Icon, i) => (
              <div
                key={i}
                className={`w-8 h-8 rounded-full bg-white border border-slate-300 dark:border-slate-600 shadow-sm flex items-center justify-center -mr-2 ${
                  device === (['desktop', 'tablet', 'mobile'][i]) ? 'ring-2 ring-indigo-500' : ''
                }`}
              >
                <Icon className="h-4 w-4 text-slate-600 dark:text-slate-300" />
              </div>
            ))}
          </div>
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {DEVICE_LABELS[device]} · {width}px
          </div>
        </div>

        <div className={`p-6 ${design.colors.background === 'white' ? 'bg-white text-slate-900' : 'bg-slate-950 text-slate-100'}`}>
          <RenderPortfolioTemplate templateId={templateId} data={content} />
        </div>
      </div>
    </div>
  );
};

export default PortfolioPreview;
