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
  handleCodeSubmission,
  finalizeInterview,
  getSessionById,
  getUserHistory,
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

// Real-Time Interaction & Voice
router.post('/chat', handleInterviewTurn);
router.post('/tts', streamTTS);

// Coding & Final Evaluation
router.post('/evaluate-code', handleCodeSubmission);
router.post('/evaluate', finalizeInterview);

export default router;

