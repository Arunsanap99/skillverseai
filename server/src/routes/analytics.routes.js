import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import {
  recordEvent,
  getStats,
  getRecentEvents,
} from '../controllers/analytics.controller.js';

const router = Router();

const requireAuth = (handler) => (req, res, next) =>
  authenticate(req, res, () => handler(req, res));

/* ---- Public event recording (no auth) ---- */
router.post('/event', recordEvent);

/* ---- Owner-only stats (auth required) ---- */
router.get('/portfolio/:id/stats', requireAuth(getStats));
router.get('/portfolio/:id/events', requireAuth(getRecentEvents));

export default router;