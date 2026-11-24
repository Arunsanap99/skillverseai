import { Router } from 'express';
import {
  handleAssistantChat,
  getAssistantHistory,
  saveAssistantHistory,
  deleteAssistantSession,
  handleVoiceStream,
  handleVoiceTranscribe,
} from '../controllers/aiPlacementAssistant.controller.js';

const router = Router();

// 1. Generate AI Placement Assistant response (Gemini & Groq intelligent routing)
router.post('/chat', handleAssistantChat);

// 2. Real-Time Conversational Voice Response Streaming (SSE)
router.post('/voice/stream', handleVoiceStream);

// 3. High-Speed Audio Transcription (Groq Whisper Large v3 Turbo)
router.post('/voice/transcribe', handleVoiceTranscribe);

// 4. Fetch user's past chat history sessions
router.get('/history/:userId', getAssistantHistory);

// 3. Save a chat history session
router.post('/history', saveAssistantHistory);

// 4. Delete a chat history session
router.delete('/history/:userId/:sessionId', deleteAssistantSession);

export default router;
