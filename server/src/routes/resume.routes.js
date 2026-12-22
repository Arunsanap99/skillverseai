import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { handleAiAssist } from '../controllers/resume.controller.js';

const router = Router();

router.post('/ai-assist', authenticate, aiRateLimiter, handleAiAssist);

export default router;

