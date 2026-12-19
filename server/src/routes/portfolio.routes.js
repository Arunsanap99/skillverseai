import { Router } from 'express';
import {
  listPortfolios,
  getPortfolio,
  createPortfolio,
  updatePortfolio,
  deletePortfolio,
  generateContent,
  importGithub,
  publishPortfolio,
  unpublishPortfolio,
  duplicatePortfolio,
  getPublicPortfolio,
  listPublishedPortfolios,
} from '../controllers/portfolio.controller.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

/* ---- Protected portfolio CRUD (auth required) ---- */
const protectedRouter = Router();
protectedRouter.use(authenticate);

protectedRouter.get('/', listPortfolios);
protectedRouter.get('/:id', getPortfolio);
protectedRouter.post('/', createPortfolio);
protectedRouter.put('/:id', updatePortfolio);
protectedRouter.delete('/:id', deletePortfolio);
protectedRouter.post('/generate', generateContent);
protectedRouter.post('/import/github', importGithub);
protectedRouter.post('/:id/publish', publishPortfolio);
protectedRouter.post('/:id/unpublish', unpublishPortfolio);
protectedRouter.post('/:id/duplicate', duplicatePortfolio);

/* ---- Public portfolio routes (no auth) ---- */
router.get('/public', listPublishedPortfolios);
router.get('/public/:slug', getPublicPortfolio);

/* Mount protected routes under /portfolio */
router.use('/', protectedRouter);

export default router;
