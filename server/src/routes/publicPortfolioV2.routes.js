import { Router } from 'express';
import {
  resolvePublicHost,
  getGitHubWidget,
  submitContactLead,
  recordPublicAnalyticsHit,
  verifyCustomDomain,
} from '../controllers/portfolioV2.controller.js';
import { authenticate } from '../middleware/authenticate.js';

export const publicPortfolioV2Router = Router();
publicPortfolioV2Router.get('/resolve', resolvePublicHost);
publicPortfolioV2Router.post('/contact/:id', submitContactLead);
publicPortfolioV2Router.post('/analytics/hit', recordPublicAnalyticsHit);
publicPortfolioV2Router.get('/robots.txt', (_req, res) => {
  res.type('text/plain').send('User-agent: *\nAllow: /\nSitemap: /api/v1/public/sitemap.xml\n');
});
publicPortfolioV2Router.get('/sitemap.xml', (_req, res) => {
  res.type('application/xml').send(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://skillverse.app/</loc></url>\n</urlset>\n'
  );
});

export const widgetsV2Router = Router();
widgetsV2Router.get('/github/:user', getGitHubWidget);

export const domainsV2Router = Router();
domainsV2Router.post('/verify', authenticate, verifyCustomDomain);
