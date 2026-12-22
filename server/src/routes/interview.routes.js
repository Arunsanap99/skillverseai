import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize, PERMISSIONS, requireOwnerOrRole, requirePermission } from '../middleware/authorize.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import {
  getCompanyBlueprints,
  getUniversalRoleBlueprints,
  getStudentLearningProfile,
  getQuestionsBank,
  getLiveKitToken,
  createInterviewSession,
  handleInterviewTurn,
  streamTTS,
  getInterviewersCatalog,
  getAvatarStatus,
  renderAvatarTurn,
  liveTalkingStatus,
  liveTalkingOffer,
  liveTalkingSpeak,
  liveTalkingInterrupt,
  liveTalkingClose,
  handleCodeSubmission,
  finalizeInterview,
  getSessionById,
  getUserHistory,
  getInterviewCatalogStats,
  getDatasetsSummary,
  triggerRepoIngestionHandler,
  getModelTrainingStatus,
  exportSFTDataset,
  runModelBenchmarkTest,
} from '../controllers/interview.controller.js';

const router = Router();
const requireInterviewAdmin = [authenticate, authorize(['admin']), requirePermission(PERMISSIONS.ADMIN_INTERVIEWS)];

// Public / Candidate Knowledge Base (read-only catalogs)
router.get('/roles', getUniversalRoleBlueprints);
router.get('/stats', getInterviewCatalogStats);
router.get('/blueprints', getCompanyBlueprints);
router.get('/questions', getQuestionsBank);
router.get('/personas', getInterviewersCatalog);
router.get('/avatar/status', getAvatarStatus);
router.get('/livetalking/status', liveTalkingStatus);
router.get('/model-status', getModelTrainingStatus);

// Owner-scoped Student Learning Profile & History
router.get(
  '/student-profile/:studentId?',
  authenticate,
  requireOwnerOrRole((req) => req.params.studentId || req.query.studentId, ['admin']),
  getStudentLearningProfile
);
router.get('/history', authenticate, getUserHistory);

// Admin Dataset, SFT Export, Benchmark & Controlled Ingestion (26 Repositories)
router.get('/admin/datasets', ...requireInterviewAdmin, getDatasetsSummary);
router.post('/admin/import', ...requireInterviewAdmin, triggerRepoIngestionHandler);
router.get('/export-sft-dataset', ...requireInterviewAdmin, exportSFTDataset);
router.post('/benchmark-test', ...requireInterviewAdmin, runModelBenchmarkTest);

// Session & Room Management (authenticated)
router.post('/token', authenticate, aiRateLimiter, getLiveKitToken);
router.post('/session', authenticate, aiRateLimiter, createInterviewSession);
router.get('/session/:id', authenticate, getSessionById);

// Real-Time Interaction & Voice + MuseTalk Avatar (authenticated + rate limited)
router.post('/chat', authenticate, aiRateLimiter, handleInterviewTurn);
router.post('/tts', authenticate, aiRateLimiter, streamTTS);
router.post('/avatar/render', authenticate, aiRateLimiter, renderAvatarTurn);
router.post('/livetalking/offer', authenticate, aiRateLimiter, liveTalkingOffer);
router.post('/livetalking/speak', authenticate, aiRateLimiter, liveTalkingSpeak);
router.post('/livetalking/interrupt', authenticate, aiRateLimiter, liveTalkingInterrupt);
router.post('/livetalking/close', authenticate, liveTalkingClose);

// Coding & Final Evaluation (authenticated)
router.post('/evaluate-code', authenticate, aiRateLimiter, handleCodeSubmission);
router.post('/evaluate', authenticate, aiRateLimiter, finalizeInterview);

export default router;

