import {
  PORTFOLIO_TEMPLATES,
  PORTFOLIO_TEMPLATE_MAP,
  getImplementedTemplates,
  getTemplatesByCategory,
  countImplementedTemplates,
  countPlannedTemplates,
} from '../data/portfolioTemplates';
import { portfolioDataFromProfile, DEMO_PORTFOLIO_DATA } from '../data/portfolioPreviewData';

export const portfolioService = {
  templates: PORTFOLIO_TEMPLATES,
  getTemplate: (id) => PORTFOLIO_TEMPLATE_MAP[id] || null,
  getImplemented: getImplementedTemplates,
  getByCategory: getTemplatesByCategory,
  counts: () => ({ implemented: countImplementedTemplates(), planned: countPlannedTemplates(), total: PORTFOLIO_TEMPLATES.length }),

  /**
   * Resolve the data a template preview/use should render.
   * Prefers the live profile when it has an identity; otherwise uses the demo fallback
   * (clearly for template browsing only).
   */
  resolveData(profile) {
    return portfolioDataFromProfile(profile) || DEMO_PORTFOLIO_DATA;
  },

  /**
   * Build a stable draft id for a selected template + user.
   */
  draftId(userId, templateId) {
    return `portfolio_${userId}_${templateId}`;
  },
};

export default portfolioService;