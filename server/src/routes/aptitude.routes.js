import { Router } from 'express';
import {
  getAptitudeCategories,
  getAptitudeTopics,
  getAptitudeTopicById,
  getAptitudeTestById,
  submitAptitudeTest,
  getAptitudeTestAttempts,
  getMostRepeatedTests,
  getPlacementCompanies,
  getPlacementCompanyById,
  getPlacementCompanyTests,
} from '../controllers/aptitude.controller.js';

const router = Router();

// -1. Company-Wise Placement Tests (Kody, Aress, etc.)
router.get('/companies', getPlacementCompanies);
router.get('/companies/:companyId', getPlacementCompanyById);
router.get('/companies/:companyId/tests', getPlacementCompanyTests);

// 0. Most Repeated Questions Tests
router.get('/most-repeated/tests', getMostRepeatedTests);

// 1. Categories
router.get('/categories', getAptitudeCategories);

// 2. Topics under category
router.get('/categories/:categoryId/topics', getAptitudeTopics);

// 3. Topic details
router.get('/topics/:topicId', getAptitudeTopicById);

// 4. Test details & questions (client-safe)
router.get('/tests/:testId', getAptitudeTestById);

// 5. Test submission (secure server-side scoring & explanations)
router.post('/tests/:testId/submit', submitAptitudeTest);

// 6. Test past attempts (unlimited retakes history)
router.get('/tests/:testId/attempts', getAptitudeTestAttempts);

export default router;
