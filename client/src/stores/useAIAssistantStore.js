import { create } from 'zustand';
import { aiAssistantService } from '../services/aiAssistantService';
import { auth } from '../services/firebase';

let currentAbortController = null;
let speechSynthUtterance = null;
let speechRecognitionInstance = null;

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
        '👋 Hello! I am **Skillio**, your AI placement mentor.\n\nI can help you master **DSA & multi-language coding**, solve **Aptitude & Reasoning** questions step-by-step, review **Company Test Papers (TCS NQT, Infosys, etc.)**, and prepare for **Technical & HR Interviews**.\n\nAsk me anything in English, Hindi, or Marathi, or tap a quick action below!',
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
            '✨ New session started! Ask Skillio any question in English, Hindi, or Marathi—from DSA and coding to aptitude and interview strategy.',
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
      voiceModeEnabled,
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
        timestamp: new Date().toISOString(),
      };

      set({
        messages: [...newMessages, assistantMsg],
        isLoading: false,
      });

      // Auto-narrate if voice mode is explicitly enabled by the user
      if (voiceModeEnabled && assistantMsg.content) {
        get().speakText(assistantMsg.content);
      }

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
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    window.speechSynthesis.cancel();

    // Clean markdown syntax for clean spoken speech
    const cleanSpeech = text
      .replace(/```[\s\S]*?```/g, 'Code block omitted.')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/[*_#]/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .slice(0, 1500);

    const voiceLang = get().voiceLanguage || 'en-US';
    speechSynthUtterance = new SpeechSynthesisUtterance(cleanSpeech);
    speechSynthUtterance.lang = voiceLang;
    speechSynthUtterance.rate = 1.0;
    speechSynthUtterance.pitch = 1.0;

    // Pick appropriate voice if available
    const voices = window.speechSynthesis.getVoices();
    const matchingVoice = voices.find(
      (v) => v.lang === voiceLang || v.lang.startsWith(voiceLang.split('-')[0])
    );
    if (matchingVoice) {
      speechSynthUtterance.voice = matchingVoice;
    }

    speechSynthUtterance.onstart = () => set({ isSpeaking: true });
    speechSynthUtterance.onend = () => set({ isSpeaking: false });
    speechSynthUtterance.onerror = () => set({ isSpeaking: false });

    window.speechSynthesis.speak(speechSynthUtterance);
  },

  stopSpeaking: () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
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
      alert('Speech Recognition is not supported in this browser.');
      return;
    }

    get().stopSpeaking();

    if (speechRecognitionInstance) {
      speechRecognitionInstance.abort();
    }

    const voiceLang = get().voiceLanguage || 'en-US';
    speechRecognitionInstance = new SpeechRecognition();
    speechRecognitionInstance.continuous = false;
    speechRecognitionInstance.interimResults = false;
    speechRecognitionInstance.lang = voiceLang;

    speechRecognitionInstance.onstart = () => set({ isListening: true });
    speechRecognitionInstance.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || '';
      if (transcript && onTranscript) {
        onTranscript(transcript);
      }
      set({ isListening: false });
    };
    speechRecognitionInstance.onerror = () => set({ isListening: false });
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
