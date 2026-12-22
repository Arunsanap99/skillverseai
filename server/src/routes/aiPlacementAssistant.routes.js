import { Router } from 'express';
import {
  handleAssistantChat,
  handleExecuteAssistantTool,
  getAssistantHistory,
  saveAssistantHistory,
  deleteAssistantSession,
  handleVoiceStream,
  handleVoiceTranscribe,
  handleCreateLiveVoiceSession,
  handleRenewLiveVoiceSession,
  getAssistantMemories,
  saveAssistantMemory,
  updateAssistantMemory,
  deleteAssistantMemory,
  clearAllAssistantMemories,
  toggleAssistantMemory,
  extractAssistantMemories,
} from '../controllers/aiPlacementAssistant.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { ToolExecuteSchema } from '../services/skillioPlatformTools.service.js';

const router = Router();
router.use(authenticate);
router.use(aiRateLimiter);

// 1. Generate AI Placement Assistant response (Gemini & Groq intelligent routing + platform tools)
router.post('/chat', handleAssistantChat);

// 1b. Execute validated, owner-scoped SkillVerse platform module tool
router.post('/tools/execute', validateRequest({ body: ToolExecuteSchema }), handleExecuteAssistantTool);

// 2. Real-Time Conversational Voice Response Streaming (SSE)
router.post('/voice/stream', handleVoiceStream);

// 3. High-Speed Audio Transcription (Groq Whisper Large v3 Turbo)
router.post('/voice/transcribe', handleVoiceTranscribe);

// 4. Secure Short-Lived Gemini Live Session Provisioning & Renewal
router.post('/voice/live-session', handleCreateLiveVoiceSession);
router.post('/voice/live-session/renew', handleRenewLiveVoiceSession);

// 5. Fetch user's past chat history sessions
router.get('/history/:userId', getAssistantHistory);

// 6. Save a chat history session
router.post('/history', saveAssistantHistory);

// 7. Delete a chat history session
router.delete('/history/:userId/:sessionId', deleteAssistantSession);

// 8. 30-Day Persistent Memory Management
router.get('/memories/:userId', getAssistantMemories);
router.post('/memories', saveAssistantMemory);
router.patch('/memories/:userId/:memoryId', updateAssistantMemory);
router.delete('/memories/:userId/:memoryId', deleteAssistantMemory);
router.delete('/memories/:userId', clearAllAssistantMemories);
router.post('/memories/:userId/toggle', toggleAssistantMemory);
router.post('/memories/extract', extractAssistantMemories);

export default router;
