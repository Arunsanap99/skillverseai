import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate } from '../middleware/authenticate.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  chatTurnSchema,
  grammarAnalyzeSchema,
  createMemorySchema,
  voiceSettingsSchema,
  voiceSynthesizeSchema,
} from '../validators/communicationCoach.validator.js';
import {
  handleChatTurn,
  handleGrammarAnalyze,
  handleListSessions,
  handleGetSession,
  handleDeleteSession,
  handleGetProgress,
  handleListMemories,
  handleAddMemory,
  handleDeleteMemory,
  handleClearMemories,
  handleUpdateVoiceSettings,
  handleVoiceSynthesize,
  handleGetPracticeScripts,
  handleSpeakingAssessment,
} from '../controllers/communicationCoach.controller.js';

const router = Router();

const coachLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.uid || req.ip,
  message: {
    success: false,
    error: { message: 'Too many communication coach requests. Please slow down.', code: 'RATE_LIMIT_EXCEEDED' },
  },
});

router.use(authenticate, coachLimiter);

router.post('/chat', validateRequest({ body: chatTurnSchema }), handleChatTurn);
router.post('/grammar', validateRequest({ body: grammarAnalyzeSchema }), handleGrammarAnalyze);

router.get('/sessions', handleListSessions);
router.get('/sessions/:sessionId', handleGetSession);
router.delete('/sessions/:sessionId', handleDeleteSession);

router.get('/progress', handleGetProgress);

router.get('/memories', handleListMemories);
router.post('/memories', validateRequest({ body: createMemorySchema }), handleAddMemory);
router.delete('/memories/:memoryId', handleDeleteMemory);
router.delete('/memories', handleClearMemories);

router.patch('/voice/settings', validateRequest({ body: voiceSettingsSchema }), handleUpdateVoiceSettings);
router.post('/voice/speak', validateRequest({ body: voiceSynthesizeSchema }), handleVoiceSynthesize);

router.get('/practice-scripts', handleGetPracticeScripts);
router.post('/speaking-assessment', handleSpeakingAssessment);

export default router;
