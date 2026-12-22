import { Router } from 'express';
import { syncSession, getMe } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { syncSessionSchema } from '../validators/auth.validator.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post(
  '/sync-session',
  authRateLimiter,
  authenticate,
  validateRequest({ body: syncSessionSchema }),
  syncSession
);

router.get('/me', authenticate, getMe);

export default router;

