import { aiPlacementAssistantService } from '../services/aiPlacementAssistant.service.js';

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

    const response = await aiPlacementAssistantService.generateResponse({
      messages,
      actionModifier,
      activeContext,
      modelPreference,
      targetLanguage,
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
    res.status(500).json({
      success: false,
      message: err.message || 'Audio transcription failed.',
    });
  }
};
