import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  adminConfigSchema,
  applicationSchema,
  feedbackSchema,
  parseResumeSchema,
  savePreferencesSchema,
  saveProfileSchema,
} from '../validators/jobMatching.validator.js';
import {
  handleAdminAnalytics,
  handleAdminReprocessJobs,
  handleAdminUpdateConfig,
  handleDeleteProfile,
  handleGetProfile,
  handleGetRecommendations,
  handleImportSkillVerseResume,
  handleListApplications,
  handleListNotifications,
  handleMarkNotificationRead,
  handleParseResume,
  handleRecordFeedback,
  handleResetPersonalization,
  handleSavePreferences,
  handleSaveProfile,
  handleUpsertApplication,
} from '../controllers/jobMatching.controller.js';

const router = Router();

const jmLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 80,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.uid || req.ip,
  message: {
    success: false,
    error: { message: 'Too many job matching requests. Please slow down.', code: 'RATE_LIMIT_EXCEEDED' },
  },
});

router.use(authenticate, jmLimiter);

// Candidate Profile & Resume Intelligence
router.post('/resume/parse', validateRequest({ body: parseResumeSchema }), handleParseResume);
router.post('/resume/import-skillverse', handleImportSkillVerseResume);
router.get('/profile', handleGetProfile);
router.put('/profile', validateRequest({ body: saveProfileSchema }), handleSaveProfile);
router.delete('/profile', handleDeleteProfile);
router.put('/preferences', validateRequest({ body: savePreferencesSchema }), handleSavePreferences);

// AI Recommendations & NL Search
router.get('/recommendations', handleGetRecommendations);

// Personalization Feedback
router.post('/feedback', validateRequest({ body: feedbackSchema }), handleRecordFeedback);
router.delete('/feedback', handleResetPersonalization);

// Application Tracker
router.get('/applications', handleListApplications);
router.put('/applications', validateRequest({ body: applicationSchema }), handleUpsertApplication);

// Notifications
router.get('/notifications', handleListNotifications);
router.patch('/notifications/:notifId/read', handleMarkNotificationRead);

// Admin Management
router.get('/admin/analytics', authorize(['admin']), handleAdminAnalytics);
router.patch('/admin/config', authorize(['admin']), validateRequest({ body: adminConfigSchema }), handleAdminUpdateConfig);
router.post('/admin/reprocess', authorize(['admin']), handleAdminReprocessJobs);

export default router;
