import { Router } from 'express';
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

// Universal Technology Roles & Learning Profile
router.get('/roles', getUniversalRoleBlueprints);
router.get('/student-profile/:studentId?', getStudentLearningProfile);

// Gemini Model Training & SFT Dataset Pipeline
router.get('/model-status', getModelTrainingStatus);
router.get('/export-sft-dataset', exportSFTDataset);
router.post('/benchmark-test', runModelBenchmarkTest);

// Public / Candidate Knowledge Base
router.get('/stats', getInterviewCatalogStats);
router.get('/blueprints', getCompanyBlueprints);
router.get('/questions', getQuestionsBank);
router.get('/history', getUserHistory);

// Admin Dataset & Controlled Ingestion (26 Repositories)
router.get('/admin/datasets', getDatasetsSummary);
router.post('/admin/import', triggerRepoIngestionHandler);

// Session & Room Management
router.post('/token', getLiveKitToken);
router.post('/session', createInterviewSession);
router.get('/session/:id', getSessionById);

// Real-Time Interaction & Voice + MuseTalk Avatar
router.get('/personas', getInterviewersCatalog);
router.post('/chat', handleInterviewTurn);
router.post('/tts', streamTTS);
router.get('/avatar/status', getAvatarStatus);
router.post('/avatar/render', renderAvatarTurn);
router.post('/livetalking/offer', liveTalkingOffer);
router.post('/livetalking/speak', liveTalkingSpeak);
router.post('/livetalking/interrupt', liveTalkingInterrupt);
router.post('/livetalking/close', liveTalkingClose);

// Coding & Final Evaluation
router.post('/evaluate-code', handleCodeSubmission);
router.post('/evaluate', finalizeInterview);

export default router;

