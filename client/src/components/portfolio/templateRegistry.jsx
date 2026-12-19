import React from 'react';
import { getPortfolioTemplate } from '../../data/portfolioTemplates';
import MinimalProfessionalTemplate from './templates/MinimalProfessionalTemplate';
import EditorialTemplate from './templates/EditorialTemplate';
import SplitHeroTemplate from './templates/SplitHeroTemplate';
import { BentoDeveloperTemplate, MetricsBentoTemplate, BentoCreativeTemplate } from './templates/BentoTemplate';
import AsideNavTemplate from './templates/AsideNavTemplate';
import TimelineTemplate from './templates/TimelineTemplate';
import DarkPremiumTemplate from './templates/DarkPremiumTemplate';
import CreativeFullBleedTemplate from './templates/CreativeFullBleedTemplate';
import CreativeHorizontalScrollTemplate from './templates/CreativeHorizontalScrollTemplate';
import { TabbedUIUXTemplate, TabbedStackTemplate, TabbedCommandTemplate } from './templates/TabbedTemplate';
import { MasonryUIUXTemplate, MasonryDevTemplate } from './templates/MasonryTemplate';
import FresherTemplate from './templates/FresherTemplate';
import NeonPremiumTemplate from './templates/NeonPremiumTemplate';
import MidnightAsideTemplate from './templates/MidnightAsideTemplate';
import MagazineTemplate from './templates/MagazineTemplate';
import QuoteFullBleedTemplate from './templates/QuoteFullBleedTemplate';
import ParticleTemplate from './templates/ParticleTemplate';
import ResearchEditorialTemplate from './templates/ResearchEditorialTemplate';

/**
 * Renderer map keyed by the `component` value in portfolioTemplates.js.
 * Only entries listed here are renderable/implemented.
 */
export const PORTFOLIO_TEMPLATE_COMPONENTS = {
  MinimalProfessionalTemplate,
  EditorialTemplate,
  SplitHeroTemplate,
  BentoDeveloperTemplate,
  MetricsBentoTemplate,
  BentoCreativeTemplate,
  AsideNavTemplate,
  TimelineTemplate,
  DarkPremiumTemplate,
  CreativeFullBleedTemplate,
  CreativeHorizontalScrollTemplate,
  TabbedUIUXTemplate,
  TabbedStackTemplate,
  TabbedCommandTemplate,
  MasonryUIUXTemplate,
  MasonryDevTemplate,
  FresherTemplate,
  NeonPremiumTemplate,
  MidnightAsideTemplate,
  MagazineTemplate,
  QuoteFullBleedTemplate,
  ParticleTemplate,
  ResearchEditorialTemplate,
};

export const isTemplateImplemented = (template) =>
  Boolean(template?.implemented) && Boolean(PORTFOLIO_TEMPLATE_COMPONENTS[template?.component]);

/**
 * Render a template by id. Returns null if not implemented (caller should show a
 * "coming soon" state rather than a fake preview).
 */
export const RenderPortfolioTemplate = ({ templateId, data, variant = null }) => {
  const template = getPortfolioTemplate(templateId);
  if (!template) return null;
  const Component = PORTFOLIO_TEMPLATE_COMPONENTS[template.component];
  if (!Component) return null;
  const props = variant ? { data, variant } : { data };
  return <Component {...props} />;
};

export default PORTFOLIO_TEMPLATE_COMPONENTS;
