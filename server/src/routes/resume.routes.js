import { Router } from 'express';
import { handleAiAssist } from '../controllers/resume.controller.js';

const router = Router();

router.post('/ai-assist', handleAiAssist);

export default router;

