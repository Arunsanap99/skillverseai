import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../middleware/authenticate.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { handleAiAssist, handleParseResumeFile } from '../controllers/resume.controller.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.post('/ai-assist', authenticate, aiRateLimiter, handleAiAssist);
router.post('/parse', authenticate, aiRateLimiter, upload.single('file'), handleParseResumeFile);

export default router;

