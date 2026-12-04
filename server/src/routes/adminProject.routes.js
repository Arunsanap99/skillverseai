import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { getProjectAdminOverview } from '../controllers/adminProject.controller.js';

const router = Router();

router.get('/overview', authenticate, authorize(['admin']), getProjectAdminOverview);

export default router;
