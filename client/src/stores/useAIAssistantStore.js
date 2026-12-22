import { create } from 'zustand';
import { aiAssistantService } from '../services/aiAssistantService';
import { auth } from '../services/firebase';

let currentAbortController = null;
let speechSynthUtterance = null;
let speechRecognitionInstance = null;

export const cleanAssistantText = (text = '') => text.replace(/^\s*\[SILENCE_REMINDER\]\s*/i, '');

export const useAIAssistantStore = create((set, get) => ({
  isOpen: false,
  isMinimized: false,
  activeSessionId: `session_${Date.now()}`,
  sessions: [],
  messages: [
    {
      id: 'welcome_1',
      role: 'assistant',
      content:
        'Hello. I am **Skillio**, your placement mentor.\n\nI can help with **DSA & coding**, **Aptitude & Reasoning** step-by-step, **Company Test Papers (TCS NQT, Infosys)**, and **Technical & HR Interviews**.\n\nAsk anything in English, Hindi, or Marathi, or choose a prompt below.',
      model: 'Skillio Hybrid (Gemini + Groq)',
      timestamp: new Date().toISOString(),
    },
  ],
  isLoading: false,
  error: null,
  modelPreference: 'auto', // 'auto' | 'gemini' | 'openai' | 'llama'
  programmingLanguage:
    typeof window !== 'undefined'
      ? localStorage.getItem('skillverse_pref_prog_lang') || 'Python'
      : 'Python',
  voiceLanguage:
    typeof window !== 'undefined'
      ? localStorage.getItem('skillverse_pref_voice_lang') || 'en-US'
      : 'en-US',
  includeActiveContext: true,
  activeContext: null,

  // Voice mode
  voiceModeEnabled: false,
  isListening: false,
  isSpeaking: false,

  setIsOpen: (isOpen) => set({ isOpen }),
  toggleOpen: () => set((state) => ({ isOpen: !state.isOpen, isMinimized: false })),
  toggleMinimize: () => set((state) => ({ isMinimized: !state.isMinimized })),

  setModelPreference: (modelPreference) => set({ modelPreference, error: null }),
  setProgrammingLanguage: (programmingLanguage) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('skillverse_pref_prog_lang', programmingLanguage);
    }
    set({ programmingLanguage });
  },
  setVoiceLanguage: (voiceLanguage) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('skillverse_pref_voice_lang', voiceLanguage);
    }
    set({ voiceLanguage });
  },
  setIncludeActiveContext: (includeActiveContext) => set({ includeActiveContext }),
  setActiveContext: (activeContext) => set({ activeContext }),

  /**
   * Start a fresh chat session
   */
  startNewChat: () => {
    get().stopSpeaking();
    get().stopGeneration();
    set({
      activeSessionId: `session_${Date.now()}`,
      messages: [
        {
          id: `welcome_${Date.now()}`,
          role: 'assistant',
          content:
            'New session started. Ask Skillio about DSA, coding, aptitude, or interview strategy in English, Hindi, or Marathi.',
          model: 'Skillio Hybrid',
          timestamp: new Date().toISOString(),
        },
      ],
      error: null,
      isLoading: false,
    });
  },

  /**
   * Send a message to AI assistant
   */
  sendMessage: async (userText, actionModifier = null) => {
    const {
      messages,
      isLoading,
      activeSessionId,
      modelPreference,
      includeActiveContext,
      activeContext,
    } = get();

    if (isLoading && !actionModifier) return;

    const trimmed = (userText || '').trim();
    if (!trimmed && !actionModifier) return;

    // Build the user message with human-readable content
    const userMsgId = `msg_${Date.now()}_u`;
    let userDisplayContent = trimmed
      .replace(/\[Action:\s*visualize_solution\]/gi, 'Visualize solution as a flowchart')
      .replace(/\[Action:\s*([^\]]+)\]/gi, '$1')
      .trim();

    if (!userDisplayContent && actionModifier) {
      if (actionModifier === 'visualize_solution') {
        userDisplayContent = 'Visualize solution as a flowchart';
      } else if (actionModifier.startsWith('explain_')) {
        const mode = actionModifier.replace('explain_', '');
        userDisplayContent = `Explain (${mode.charAt(0).toUpperCase() + mode.slice(1)})`;
      } else if (actionModifier === 'show_code') {
        userDisplayContent = 'Show working code';
      } else if (actionModifier === 'show_formula') {
        userDisplayContent = 'Show mathematical formula';
      } else if (actionModifier === 'show_dry_run') {
        userDisplayContent = 'Show dry run trace table';
      } else {
        userDisplayContent = actionModifier.replace(/_/g, ' ');
      }
    }

    const userMessage = {
      id: userMsgId,
      role: 'user',
      content: userDisplayContent || 'Explain this',
      actionModifier,
      timestamp: new Date().toISOString(),
    };

    const newMessages = [...messages, userMessage];

    // Abort any in-flight request
    if (currentAbortController) {
      currentAbortController.abort();
    }
    currentAbortController = new AbortController();

    set({
      messages: newMessages,
      isLoading: true,
      error: null,
    });

    try {
      // Format messages payload (role & content), keeping the most relevant recent turns (up to 12)
      // Exclude standalone welcome greetings from the LLM prompt payload so the context begins cleanly with user input
      const relevantHistory = newMessages.filter(
        (m, idx) => !(idx === 0 && m.role === 'assistant' && (m.id.startsWith('welcome_') || m.content.includes('👋 Hello')))
      );
      const boundedHistory = relevantHistory.slice(-12);

      const payloadMessages = boundedHistory.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const contextPayload = includeActiveContext ? activeContext : null;

      const result = await aiAssistantService.sendMessage({
        messages: payloadMessages,
        actionModifier,
        activeContext: contextPayload,
        modelPreference,
        targetLanguage: get().programmingLanguage || 'Java',
        sessionId: activeSessionId,
        signal: currentAbortController.signal,
      });

      const assistantMsg = {
        id: `msg_${Date.now()}_a`,
        role: 'assistant',
        content: result.content || 'I could not generate a response. Please try again.',
        model: result.model || 'SkillVerse AI',
        clientActions: Array.isArray(result.clientActions) ? result.clientActions : [],
        pendingAction: result.pendingAction || null,
        timestamp: new Date().toISOString(),
      };

      set({
        messages: [...newMessages, assistantMsg],
        isLoading: false,
      });

      // Auto-narrate if voice mode is explicitly enabled by the user

      // Persist to user's history in Firestore
      const user = auth.currentUser;
      if (user?.uid) {
        aiAssistantService.saveChatSession(user.uid, activeSessionId, [...newMessages, assistantMsg]);
      }

      // Persist locally for instant offline retrieval
      try {
        const localKey = 'skillverse_local_chats';
        const raw = localStorage.getItem(localKey);
        const existing = raw ? JSON.parse(raw) : [];
        const sessionObj = {
          sessionId: activeSessionId,
          title: newMessages.find((m) => m.role === 'user')?.content?.slice(0, 45) || 'Placement Discussion',
          messages: [...newMessages, assistantMsg],
          updatedAt: new Date().toISOString(),
        };
        const updated = [sessionObj, ...existing.filter((s) => s.sessionId !== activeSessionId)].slice(0, 20);
        localStorage.setItem(localKey, JSON.stringify(updated));
      } catch (e) {}
    } catch (err) {
      if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') {
        set({ isLoading: false });
        return;
      }
      console.error('[useAIAssistantStore] Chat error:', err);
      set({
        error: err.response?.data?.message || err.message || 'Failed to generate response.',
        isLoading: false,
      });
    } finally {
      currentAbortController = null;
    }
  },

  /**
   * Append a completed realtime voice turn cleanly:
   * - Merges consecutive user turns caused by brief pauses/interruptions before AI replies
   * - Persists voice transcripts to local chat history
   */
  appendVoiceTurn: (role, content) => {
    const transcript = role === 'assistant' ? cleanAssistantText(content || '') : content || '';
    const clean = transcript.replace(/\s+/g, ' ').trim();
    if (!clean) return;

    const { activeSessionId } = get();
    let updatedMessages = [];

    set((state) => {
      const prev = state.messages;
      const last = prev[prev.length - 1];

      if (role === 'user' && last?.role === 'user') {
        const lastClean = (last.content || '').trim();
        // Avoid duplicating identical/trailing consecutive transcripts; otherwise merge into one clean turn
        const mergedContent =
          lastClean === clean || lastClean.endsWith(clean)
            ? lastClean
            : clean.startsWith(lastClean)
              ? clean
              : `${lastClean} ${clean}`.trim();
        updatedMessages = [
          ...prev.slice(0, -1),
          {
            ...last,
            content: mergedContent,
            timestamp: new Date().toISOString(),
          },
        ];
      } else {
        updatedMessages = [
          ...prev,
          {
            id: `msg_voice_${Date.now()}_${role[0]}`,
            role,
            content: clean,
            model: role === 'assistant' ? 'Skillio Realtime Voice' : undefined,
            timestamp: new Date().toISOString(),
          },
        ];
      }

      return { messages: updatedMessages };
    });

    if (typeof window !== 'undefined' && updatedMessages.length > 0) {
      try {
        const localKey = 'skillverse_local_chats';
        const raw = localStorage.getItem(localKey);
        const existing = raw ? JSON.parse(raw) : [];
        const title =
          updatedMessages.find((m) => m.role === 'user')?.content?.slice(0, 45) ||
          'Voice Conversation';
        const sessionObj = {
          sessionId: activeSessionId,
          title,
          messages: updatedMessages,
          updatedAt: new Date().toISOString(),
        };
        const updated = [sessionObj, ...existing.filter((s) => s.sessionId !== activeSessionId)].slice(0, 20);
        localStorage.setItem(localKey, JSON.stringify(updated));
      } catch {}
    }
  },

  /**
   * Stop generation
   */
  stopGeneration: () => {
    if (currentAbortController) {
      currentAbortController.abort();
      currentAbortController = null;
    }
    set({ isLoading: false });
  },

  /**
   * Regenerate last assistant response
   */
  regenerateLastMessage: () => {
    const { messages, isLoading } = get();
    if (isLoading || messages.length === 0) return;

    // Find last user message
    let lastUserIndex = -1;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        lastUserIndex = i;
        break;
      }
    }

    if (lastUserIndex === -1) return;

    const trimmedMessages = messages.slice(0, lastUserIndex + 1);
    const lastUserMsg = messages[lastUserIndex];

    set({ messages: trimmedMessages });
    get().sendMessage(lastUserMsg.content);
  },

  /**
   * Voice Mode: Speech Synthesis (TTS)
   */
  setVoiceModeEnabled: (enabled) => {
    if (!enabled) {
      get().stopSpeaking();
      get().stopListening();
    }
    set({ voiceModeEnabled: enabled });
  },

  speakText: (text) => {
    if (typeof window === 'undefined' || !window.speechSynthesis || !text) return;

    try {
      window.speechSynthesis.cancel();
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch (_) {}

    // Clean markdown, code blocks, and LaTeX for natural spoken playback
    const cleanSpeech = text
      .replace(/```[\s\S]*?```/g, 'Code block shown on screen.')
      .replace(/\$\$[\s\S]*?\$\$/g, '')
      .replace(/\$([^$]+)\$/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/[*_#]/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 1500);

    if (!cleanSpeech) return;

    const voiceLang = get().voiceLanguage || 'en-IN';
    const utterance = new SpeechSynthesisUtterance(cleanSpeech);
    speechSynthUtterance = utterance;
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    // Pick best matching Indian / English voice
    const isDevanagari = /[\u0900-\u097F]/.test(cleanSpeech);
    const voices = window.speechSynthesis.getVoices() || [];
    const targetPrefix = isDevanagari ? 'hi' : voiceLang.split('-')[0] || 'en';
    const matchingVoice =
      voices.find((v) => !isDevanagari && v.lang.toLowerCase() === 'en-in') ||
      voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (matchingVoice) {
      utterance.voice = matchingVoice;
      utterance.lang = matchingVoice.lang;
    } else {
      utterance.lang = isDevanagari ? 'hi-IN' : voiceLang;
    }

    if (typeof window !== 'undefined') {
      window.__skillverseActiveUtterances = window.__skillverseActiveUtterances || new Set();
      window.__skillverseActiveUtterances.add(utterance);
    }

    const safetyTimeout = setTimeout(() => {
      window.__skillverseActiveUtterances?.delete(utterance);
      if (speechSynthUtterance === utterance) {
        set({ isSpeaking: false });
      }
    }, Math.max(8000, cleanSpeech.length * 100));

    const finish = () => {
      clearTimeout(safetyTimeout);
      window.__skillverseActiveUtterances?.delete(utterance);
      if (speechSynthUtterance === utterance) {
        set({ isSpeaking: false });
      }
    };

    utterance.onstart = () => set({ isSpeaking: true });
    utterance.onend = finish;
    utterance.onerror = finish;

    window.speechSynthesis.speak(utterance);
  },

  stopSpeaking: () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      window.__skillverseActiveUtterances?.clear();
    }
    set({ isSpeaking: false });
  },

  /**
   * Voice Mode: Speech Recognition (STT)
   */
  startListening: (onTranscript) => {
    if (typeof window === 'undefined') return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      set({ error: 'Voice speech recognition is not supported in this browser.', isListening: false });
      return;
    }

    get().stopSpeaking();

    if (speechRecognitionInstance) {
      speechRecognitionInstance.abort();
    }

    const voiceLang = get().voiceLanguage || 'en-IN';
    speechRecognitionInstance = new SpeechRecognition();
    speechRecognitionInstance.continuous = false;
    speechRecognitionInstance.interimResults = true;
    speechRecognitionInstance.lang = voiceLang;

    let finalTranscript = '';
    speechRecognitionInstance.onstart = () => set({ isListening: true, error: null });
    speechRecognitionInstance.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0]?.transcript || '';
        }
      }
      const latest = finalTranscript || event.results[event.results.length - 1]?.[0]?.transcript || '';
      if (event.results[event.results.length - 1]?.isFinal && latest.trim() && onTranscript) {
        onTranscript(latest.trim());
        set({ isListening: false });
      }
    };
    speechRecognitionInstance.onerror = (event) => {
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        set({ error: `Microphone recognition error: ${event.error}`, isListening: false });
      } else {
        set({ isListening: false });
      }
    };
    speechRecognitionInstance.onend = () => set({ isListening: false });

    try {
      speechRecognitionInstance.start();
    } catch (e) {
      set({ isListening: false });
    }
  },

  stopListening: () => {
    if (speechRecognitionInstance) {
      speechRecognitionInstance.abort();
      speechRecognitionInstance = null;
    }
    set({ isListening: false });
  },

  /**
   * Load session history for user
   */
  loadUserHistory: async () => {
    let list = [];
    const user = auth.currentUser;
    if (user?.uid) {
      try {
        const firestoreSessions = await aiAssistantService.getChatHistory(user.uid);
        if (firestoreSessions && firestoreSessions.length > 0) {
          list = firestoreSessions;
        }
      } catch (e) {
        console.warn('Failed to load Firestore sessions:', e);
      }
    }

    if (list.length === 0 && typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('skillverse_local_chats');
        if (raw) list = JSON.parse(raw);
      } catch (e) {}
    }

    set({ sessions: list || [] });
  },

  /**
   * Restore a past session
   */
  restoreSession: (session) => {
    get().stopSpeaking();
    get().stopGeneration();
    set({
      activeSessionId: session.sessionId || session.id,
      messages: session.messages || [],
      error: null,
      isLoading: false,
    });
  },

  /**
   * Delete a session
   */
  deleteSession: async (sessionId) => {
    if (!sessionId) return;
    const user = auth.currentUser;
    if (user?.uid) {
      aiAssistantService.deleteChatSession(user.uid, sessionId).catch(() => {});
    }

    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('skillverse_local_chats');
        if (raw) {
          const list = JSON.parse(raw);
          const filtered = list.filter((s) => (s.sessionId || s.id) !== sessionId);
          localStorage.setItem('skillverse_local_chats', JSON.stringify(filtered));
        }
      } catch (e) {}
    }

    const { sessions, activeSessionId } = get();
    const updatedSessions = sessions.filter((s) => (s.sessionId || s.id) !== sessionId);
    set({ sessions: updatedSessions });

    if (activeSessionId === sessionId) {
      get().startNewChat();
    }
  },
}));
