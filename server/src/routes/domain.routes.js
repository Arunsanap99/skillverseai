/**
 * SkillVerse AI — Custom Domain Routes (Phase 4)
 *
 *   POST   /api/v1/domains/register   (auth)
 *   GET    /api/v1/domains/verify     (auth)
 *   GET    /api/v1/domains            (auth)
 */

import { Router } from 'express';
import { authenticate, requireVerifiedEmail } from '../middleware/authenticate.js';
import { registerDomain, verifyDomain, listDomains } from '../controllers/domain.controller.js';

const router = Router();

router.use(authenticate);

router.post('/register', requireVerifiedEmail, registerDomain);
router.get('/verify', requireVerifiedEmail, verifyDomain);
router.get('/', listDomains);

export default router;
