import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import {
  handleCareerCoachTurn,
  handleGenerateCareerPlan,
} from '../controllers/career.controller.js';

const router = Router();

// All Career Advisor endpoints process private student context and require authentication
router.use(authenticate);
router.use(aiRateLimiter);

router.post('/coach', handleCareerCoachTurn);
router.post('/generate', handleGenerateCareerPlan);

export default router;

