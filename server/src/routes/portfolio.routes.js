import { Router } from 'express';
import multer from 'multer';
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
import {
  parseResume,
  aiRewrite,
  getDraft,
  saveDraft,
  publishV2,
} from '../controllers/portfolioV2.controller.js';
import { authenticate, requireVerifiedEmail } from '../middleware/authenticate.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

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
protectedRouter.post('/parse-resume', upload.single('resume'), parseResume);
protectedRouter.post('/ai-rewrite', aiRewrite);
protectedRouter.get('/:id/draft', getDraft);
protectedRouter.patch('/:id/draft', saveDraft);
protectedRouter.post('/:id/draft', saveDraft);
protectedRouter.post('/:id/publish', requireVerifiedEmail, (req, res, next) =>
  req.body?.doc ? publishV2(req, res, next) : publishPortfolio(req, res, next)
);
protectedRouter.post('/:id/unpublish', requireVerifiedEmail, unpublishPortfolio);
protectedRouter.post('/:id/duplicate', duplicatePortfolio);

/* ---- Public portfolio routes (no auth) ---- */
router.get('/public', listPublishedPortfolios);
router.get('/public/:slug', getPublicPortfolio);

/* Mount protected routes under /portfolio */
router.use('/', protectedRouter);

export default router;
