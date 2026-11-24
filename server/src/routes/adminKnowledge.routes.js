import { Router } from 'express';
import {
  getAuditStats,
  getKnowledgeQuestions,
  getTaxonomy,
  getSources,
  triggerIngestion,
  exportDataset,
  syncFirestore,
  updateQuestionVerification,
  createKnowledgeQuestion,
  reindexAndRegenerateTrainingData,
} from '../controllers/adminKnowledge.controller.js';

const router = Router();

// Taxonomy and Sources Catalog
router.get('/taxonomy', getTaxonomy);
router.get('/sources', getSources);

// Ingestion Pipeline & Firestore Sync
router.post('/ingest', triggerIngestion);
router.get('/export', exportDataset);
router.post('/sync-firestore', syncFirestore);

// Admin Question Curation & Auditing
router.get('/stats', getAuditStats);
router.get('/questions', getKnowledgeQuestions);
router.patch('/questions/:id/verify', updateQuestionVerification);
router.post('/questions', createKnowledgeQuestion);
router.post('/reindex', reindexAndRegenerateTrainingData);

export default router;
