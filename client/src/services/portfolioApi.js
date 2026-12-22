/**
 * SkillVerse AI — Portfolio API Client (Phase 2 + Phase 3)
 *
 * Wraps the Express portfolio API (/api/v1/portfolio). Protected CRUD endpoints
 * enforce authentication + ownership (token attached automatically by api.js).
 * Public portfolio endpoints (/public/*) require no auth.
 *
 * Phase 3 additions: publish, unpublish, duplicate, public portfolio retrieval,
 * published portfolio listing, and analytics event recording.
 */

import { apiPost, apiGet, apiPut, apiDelete } from './api';

const BASE = '/portfolio';
const DOMAINS = '/domains';

export const portfolioApi = {
  /* ---- Protected CRUD (auth required) ---- */
  listPortfolios: () => apiGet(BASE),

  getPortfolio: (id) => apiGet(`${BASE}/${id}`),

  createPortfolio: (payload) => apiPost(BASE, payload),

  updatePortfolio: (id, payload) => apiPut(`${BASE}/${id}`, payload),

  deletePortfolio: (id) => apiDelete(`${BASE}/${id}`),

  generateContent: (payload) => apiPost(`${BASE}/generate`, payload),

  importGithub: (payload) => apiPost(`${BASE}/import/github`, payload),

  /* ---- Publishing (auth required) ---- */
  publishPortfolio: (id, payload = {}) => apiPost(`${BASE}/${id}/publish`, payload),

  unpublishPortfolio: (id) => apiPost(`${BASE}/${id}/unpublish`),

  duplicatePortfolio: (id, payload = {}) => apiPost(`${BASE}/${id}/duplicate`, payload),

  /* ---- Public portfolios (no auth) ---- */
  getPublicPortfolio: (slug) => apiGet(`${BASE}/public/${slug}`),

  listPublishedPortfolios: () => apiGet(`${BASE}/public`),

  /* ---- Analytics (event recording: no auth; stats: auth required) ---- */
  recordAnalyticsEvent: (payload) => apiPost('/analytics/event', payload),

  getAnalyticsStats: (portfolioId, params = {}) =>
    apiGet(`/analytics/portfolio/${portfolioId}/stats`, { params }),

  getAnalyticsEvents: (portfolioId, params = {}) =>
    apiGet(`/analytics/portfolio/${portfolioId}/events`, { params }),

  /* ---- Custom domains (auth required) ---- */
  registerDomain: (payload) => apiPost(`${DOMAINS}/register`, payload),

  verifyDomain: (domain) => apiGet(`${DOMAINS}/verify`, { params: { domain } }),

  listDomains: () => apiGet(DOMAINS),

  /* ---- V2.0 Studio Draft, AI Parse & Resolve ---- */
  saveDraft: (id, payload) => apiPost(`${BASE}/${encodeURIComponent(id)}/draft`, payload),

  loadDraft: (id) => apiGet(`${BASE}/${encodeURIComponent(id)}/draft`),

  parseResume: (payload) => apiPost(`${BASE}/parse-resume`, payload),

  aiRewrite: (payload) => apiPost(`${BASE}/ai-rewrite`, payload),

  resolvePublicHost: (host) => apiGet('/public/resolve', { params: { host } }),
};

export default portfolioApi;
