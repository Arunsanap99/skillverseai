import { Router } from 'express';
import { syncSession, getMe, switchRole } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { syncSessionSchema, switchRoleSchema } from '../validators/auth.validator.js';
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

router.post(
  '/switch-role',
  authenticate,
  validateRequest({ body: switchRoleSchema }),
  switchRole
);

export default router;

