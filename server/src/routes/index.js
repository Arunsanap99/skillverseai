import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import interviewRoutes from './interview.routes.js';
import adminKnowledgeRoutes from './adminKnowledge.routes.js';
import resumeRoutes from './resume.routes.js';
import careerRoutes from './career.routes.js';
import studyRoutes from './study.routes.js';
import aptitudeRoutes from './aptitude.routes.js';
import aiPlacementAssistantRoutes from './aiPlacementAssistant.routes.js';
import recruitmentRoutes from './recruitment.routes.js';
import adminProjectRoutes from './adminProject.routes.js';
import communicationCoachRoutes from './communicationCoach.routes.js';
import jobMatchingRoutes from './jobMatching.routes.js';
import portfolioRoutes from './portfolio.routes.js';
import analyticsRoutes from './analytics.routes.js';
import domainRoutes from './domain.routes.js';
import { publicPortfolioV2Router, widgetsV2Router, domainsV2Router } from './publicPortfolioV2.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/interviews', interviewRoutes);
router.use('/admin/knowledge', adminKnowledgeRoutes);
router.use('/resume', resumeRoutes);
router.use('/career', careerRoutes);
router.use('/study', studyRoutes);
router.use('/aptitude', aptitudeRoutes);
router.use('/ai-assistant', aiPlacementAssistantRoutes);
router.use('/recruitment', recruitmentRoutes);
router.use('/admin/project', adminProjectRoutes);
router.use('/communication-coach', communicationCoachRoutes);
router.use('/job-matching', jobMatchingRoutes);
router.use('/portfolio', portfolioRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/domains', domainsV2Router);
router.use('/domains', domainRoutes);
router.use('/public', publicPortfolioV2Router);
router.use('/widgets', widgetsV2Router);

export default router;

