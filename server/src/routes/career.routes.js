import { Router } from 'express';
import {
  handleCareerCoachTurn,
  handleGenerateCareerPlan,
} from '../controllers/career.controller.js';

const router = Router();

router.post('/coach', handleCareerCoachTurn);
router.post('/generate', handleGenerateCareerPlan);

export default router;

