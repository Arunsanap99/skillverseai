import { Router } from 'express';
import { authenticate, optionalAuthenticate } from '../middleware/authenticate.js';
import { authorize, PERMISSIONS, requirePermission } from '../middleware/authorize.js';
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

// Taxonomy and Sources Catalog (read-only metadata)
router.get('/taxonomy', optionalAuthenticate, getTaxonomy);
router.get('/sources', optionalAuthenticate, getSources);

// All ingestion, export, sync, and curation endpoints strictly require Admin authorization
const requireKnowledgeAdmin = [authenticate, authorize(['admin']), requirePermission(PERMISSIONS.ADMIN_KNOWLEDGE)];

// Ingestion Pipeline & Firestore Sync
router.post('/ingest', ...requireKnowledgeAdmin, triggerIngestion);
router.get('/export', ...requireKnowledgeAdmin, exportDataset);
router.post('/sync-firestore', ...requireKnowledgeAdmin, syncFirestore);

// Admin Question Curation & Auditing
router.get('/stats', ...requireKnowledgeAdmin, getAuditStats);
router.get('/questions', ...requireKnowledgeAdmin, getKnowledgeQuestions);
router.patch('/questions/:id/verify', ...requireKnowledgeAdmin, updateQuestionVerification);
router.post('/questions', ...requireKnowledgeAdmin, createKnowledgeQuestion);
router.post('/reindex', ...requireKnowledgeAdmin, reindexAndRegenerateTrainingData);

export default router;
