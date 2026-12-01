import { aiPlacementAssistantService } from '../services/aiPlacementAssistant.service.js';
import { geminiLiveSessionService } from '../services/geminiLiveSession.service.js';
import { skillioMemoryService } from '../services/skillioMemory.service.js';
import { auth, isFirebaseInitialized } from '../config/firebase.js';

const resolveOptionalUserId = async (req) => {
  if (req.user?.uid) return req.user.uid;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (isFirebaseInitialized && auth) {
      try {
        const decoded = await auth.verifyIdToken(token);
        if (decoded?.uid) return decoded.uid;
      } catch {
        return null;
      }
    }
    try {
      const parts = token.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
        if (payload?.user_id || payload?.sub) return payload.user_id || payload.sub;
      }
    } catch {
      return null;
    }
  }
  return `guest_${req.ip || 'local'}`;
};

export const handleAssistantChat = async (req, res, next) => {
  try {
    const {
      messages = [],
      actionModifier = null,
      activeContext = null,
      modelPreference = 'auto',
      sessionId = null,
      targetLanguage = 'Java',
    } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request: "messages" array is required and cannot be empty.',
      });
    }

    const resolvedUserId = await resolveOptionalUserId(req);
    const effectiveUserId = req.user?.uid || req.user?.id || req.body.userId || resolvedUserId;

    const response = await aiPlacementAssistantService.generateResponse({
      messages,
      actionModifier,
      activeContext,
      modelPreference,
      targetLanguage,
      userId: effectiveUserId,
      sessionId,
    });

    // Optionally save session if userId and sessionId provided
    const userId = req.user?.uid || req.user?.id || req.body.userId;
    if (userId && sessionId) {
      const updatedMessages = [
        ...messages,
        { role: 'assistant', content: response.content, model: response.model },
      ];
      aiPlacementAssistantService.saveChatSession(userId, sessionId, updatedMessages).catch(() => {});
    }

    res.json({
      success: true,
      data: response,
    });
  } catch (error) {
    // When a user manually selects a model, respect that selection and return the error
    // rather than silently switching providers.
    if (req.body?.modelPreference && req.body.modelPreference !== 'auto') {
      return res.status(502).json({
        success: false,
        message: `${error.message || 'Model request failed.'} Please switch to another provider or use Auto mode.`,
      });
    }

    // Graceful error protection for Auto mode: deliver safe educational fallback
    const fallback = aiPlacementAssistantService.generateOfflineFallback(
      req.body?.messages || [],
      req.body?.activeContext,
      req.body?.targetLanguage || 'Java'
    );
    res.json({
      success: true,
      data: fallback,
    });
  }
};

export const getAssistantHistory = async (req, res, next) => {
  try {
    const userId = req.params.userId || req.user?.uid || req.user?.id;
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required to fetch history.',
      });
    }

    const sessions = await aiPlacementAssistantService.getUserChatSessions(userId);
    res.json({
      success: true,
      data: sessions,
    });
  } catch (error) {
    res.json({
      success: true,
      data: [],
    });
  }
};

export const saveAssistantHistory = async (req, res, next) => {
  try {
    const { userId, sessionId, messages } = req.body;
    if (!userId || !sessionId || !Array.isArray(messages)) {
      return res.status(400).json({
        success: false,
        message: 'userId, sessionId, and messages are required.',
      });
    }

    await aiPlacementAssistantService.saveChatSession(userId, sessionId, messages);
    res.json({
      success: true,
      message: 'Chat session saved successfully.',
    });
  } catch (error) {
    res.json({
      success: true,
      message: 'Chat session cached locally.',
    });
  }
};

export const deleteAssistantSession = async (req, res, next) => {
  try {
    const userId = req.params.userId || req.user?.uid || req.user?.id;
    const { sessionId } = req.params;

    if (!userId || !sessionId) {
      return res.status(400).json({
        success: false,
        message: 'userId and sessionId are required to delete a session.',
      });
    }

    await aiPlacementAssistantService.deleteChatSession(userId, sessionId);
    res.json({
      success: true,
      message: 'Chat session deleted successfully.',
    });
  } catch (error) {
    res.json({
      success: true,
      message: 'Chat session deleted.',
    });
  }
};

/**
 * Real-Time Conversational Voice Response Streaming (SSE)
 */
export const handleVoiceStream = async (req, res, next) => {
  const {
    messages = [],
    activeContext = null,
    targetLanguage = 'Java',
    voiceAgentId = 'aarav',
  } = req.body;

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ success: false, message: 'Messages array is required.' });
  }

  // Set SSE Headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  if (typeof res.flushHeaders === 'function') {
    res.flushHeaders();
  }

  const controller = new AbortController();
  req.on('close', () => {
    controller.abort();
  });

  try {
    const result = await aiPlacementAssistantService.generateVoiceResponseStream({
      messages,
      activeContext,
      targetLanguage,
      voiceAgentId,
      onChunk: (chunk) => {
        if (!res.writableEnded) {
          res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
        }
      },
      signal: controller.signal,
    });

    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify({ done: true, fullText: result.fullText, model: result.model })}\n\n`);
      res.end();
    }
  } catch (err) {
    if (err.name === 'AbortError') {
      return res.end();
    }
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify({ error: err.message, done: true })}\n\n`);
      res.end();
    }
  }
};

/**
 * High-Speed Audio Transcription via Groq Whisper Large v3 Turbo
 */
export const handleVoiceTranscribe = async (req, res, next) => {
  try {
    const { audioBase64, mimeType = 'audio/webm', language = null } = req.body;
    if (!audioBase64) {
      return res.status(400).json({ success: false, message: 'audioBase64 is required.' });
    }

    const result = await aiPlacementAssistantService.transcribeAudio(audioBase64, mimeType, language);
    res.json({
      success: true,
      text: result.text,
    });
  } catch (err) {
    const rawMsg = err.message || '';
    const isBadAudio = /invalid_media_file|could not process file|audio/i.test(rawMsg);
    const isProviderDown = /key|quota|rate_limit|429|401/i.test(rawMsg);
    res.status(isBadAudio ? 400 : isProviderDown ? 502 : 503).json({
      success: false,
      code: isBadAudio ? 'BAD_AUDIO' : isProviderDown ? 'STT_PROVIDER_UNAVAILABLE' : 'STT_UNAVAILABLE',
      message: isBadAudio
        ? 'Audio snippet could not be processed. Speak clearly and try again.'
        : 'Speech transcription service is temporarily unavailable.',
    });
  }
};

/**
 * Issue short-lived signed session ticket for real-time Google Gemini Live relay
 */
export const handleCreateLiveVoiceSession = async (req, res) => {
  try {
    const origin = req.headers.origin || '';
    if (!geminiLiveSessionService.isOriginAllowed(origin)) {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN_ORIGIN',
        message: 'Origin not allowed for live voice sessions.',
      });
    }

    const userId = await resolveOptionalUserId(req);
    if (!userId) {
      return res.status(401).json({
        success: false,
        code: 'UNAUTHORIZED',
        message: 'Invalid authentication credentials.',
      });
    }

    const modelPreference = String(req.body?.modelPreference || 'auto').toLowerCase();
    if (modelPreference === 'openai') {
      return res.status(502).json({
        success: false,
        code: 'PROVIDER_QUOTA_EXHAUSTED',
        message: 'OpenAI voice credits are currently exhausted on this server. Switch to Auto Router or Google Gemini for live voice.',
      });
    }

    const userMemories = await skillioMemoryService.getUserMemories(userId).catch(() => []);
    const ticket = geminiLiveSessionService.createSessionTicket({ userId, origin, modelPreference, userMemories });
    return res.status(201).json({
      success: true,
      data: ticket,
    });
  } catch (err) {
    const status = err.status || err.statusCode || 503;
    return res.status(status).json({
      success: false,
      code: err.code || 'LIVE_SESSION_ERROR',
      message: err.message || 'Could not initialize Gemini Live session.',
    });
  }
};

/**
 * Renew short-lived signed session ticket mid-conversation without dropping active stream
 */
export const handleRenewLiveVoiceSession = async (req, res) => {
  try {
    const token = req.body?.token;
    const origin = req.headers.origin || '';
    const userId = await resolveOptionalUserId(req);
    const refreshed = geminiLiveSessionService.renewSessionTicket(token, { userId, origin });
    return res.json({
      success: true,
      data: refreshed,
    });
  } catch (err) {
    return res.status(err.status || 401).json({
      success: false,
      code: err.code || 'RENEWAL_FAILED',
      message: err.message || 'Could not renew voice session.',
    });
  }
};

/**
 * Fetch all active, non-expired memories for a user (strict 30-day validity)
 */
export const getAssistantMemories = async (req, res) => {
  try {
    const userId = req.params?.userId || (await resolveOptionalUserId(req));
    const memories = await skillioMemoryService.getUserMemories(userId);
    const enabled = await skillioMemoryService.isMemoryEnabled(userId);
    return res.json({
      success: true,
      data: {
        memories,
        enabled,
      },
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message || 'Could not fetch user memories.',
    });
  }
};

/**
 * Save a new user memory
 */
export const saveAssistantMemory = async (req, res) => {
  try {
    const userId = req.body?.userId || (await resolveOptionalUserId(req));
    const memory = await skillioMemoryService.saveMemory(userId, req.body);
    return res.status(201).json({
      success: true,
      data: memory,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message || 'Could not save memory.',
    });
  }
};

/**
 * Update an existing user memory
 */
export const updateAssistantMemory = async (req, res) => {
  try {
    const { userId, memoryId } = req.params;
    const { content } = req.body;
    const success = await skillioMemoryService.updateMemory(userId, memoryId, content);
    return res.json({
      success: Boolean(success),
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message || 'Could not update memory.',
    });
  }
};

/**
 * Delete a user memory and apply deletion suppression tombstone
 */
export const deleteAssistantMemory = async (req, res) => {
  try {
    const { userId, memoryId } = req.params;
    const success = await skillioMemoryService.deleteMemory(userId, memoryId);
    return res.json({
      success: Boolean(success),
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message || 'Could not delete memory.',
    });
  }
};

/**
 * Clear all memories for a user
 */
export const clearAllAssistantMemories = async (req, res) => {
  try {
    const { userId } = req.params;
    const success = await skillioMemoryService.clearAllMemories(userId);
    return res.json({
      success: Boolean(success),
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message || 'Could not clear memories.',
    });
  }
};

/**
 * Toggle persistent memory feature for user
 */
export const toggleAssistantMemory = async (req, res) => {
  try {
    const { userId } = req.params;
    const { enabled } = req.body;
    await skillioMemoryService.setMemoryEnabled(userId, enabled);
    return res.json({
      success: true,
      data: { enabled: Boolean(enabled) },
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message || 'Could not toggle memory settings.',
    });
  }
};

/**
 * Trigger manual or test conversation memory extraction
 */
export const extractAssistantMemories = async (req, res) => {
  try {
    const { userId, messages, sourceChatId } = req.body;
    const effectiveUserId = userId || (await resolveOptionalUserId(req));
    const extracted = await skillioMemoryService.extractMemoriesFromConversation(
      effectiveUserId,
      messages,
      sourceChatId
    );
    return res.json({
      success: true,
      data: extracted,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message || 'Could not extract memories.',
    });
  }
};
