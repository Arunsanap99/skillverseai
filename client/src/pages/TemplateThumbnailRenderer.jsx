/**
 * SkillVerse AI — Isolated Template Thumbnail Renderer (Phase 3 Redesign)
 *
 * Standalone page that renders a single portfolio template at a specific
 * viewport size, used by the Playwright screenshot script to generate
 * high-quality thumbnails for the template gallery.
 *
 * Usage: http://localhost:5173/__thumb__/:templateId?device=desktop|tablet|mobile
 */

import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { RenderPortfolioTemplate } from '../components/portfolio/templateRegistry';
import { DEMO_PORTFOLIO_DATA } from '../data/portfolioPreviewData';
import { getPortfolioTemplate } from '../data/portfolioTemplates';

const DEVICE_WIDTHS = { desktop: 1200, tablet: 768, mobile: 390 };
const DEVICE_HEIGHTS = { desktop: 900, tablet: 1024, mobile: 844 };

const ThumbnailRenderer = () => {
  const { templateId = '' } = useParams();
  const [device, setDevice] = useState('desktop');

  useEffect(() => {
    setDevice(new URLSearchParams(window.location.search).get('device') || 'desktop');
  }, []);

  const template = getPortfolioTemplate(templateId);

  return (
    <div
      id="thumb-root"
      className="bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
      style={{
        width: DEVICE_WIDTHS[device] || 1200,
        height: DEVICE_HEIGHTS[device] || 900,
        overflow: 'hidden',
      }}
    >
      {template ? (
        <RenderPortfolioTemplate templateId={template.id} data={DEMO_PORTFOLIO_DATA} />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-slate-400 text-sm">
          Template not found: {templateId}
        </div>
      )}
    </div>
  );
};

export default ThumbnailRenderer;