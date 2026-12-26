import { api } from './api';
import { getDb, auth } from './firebase';

const loadFs = () => Promise.all([getDb(), import('firebase/firestore')]);

/**
 * SkillVerse AI — Skillio AI Assistant Service Client
 * Secure communication via backend proxy (/api/v1/ai-assistant/*)
 * and optional Firestore direct sync for authenticated users.
 */
export const aiAssistantService = {
  /**
   * Send chat messages to Skillio AI assistant with intelligent routing (Gemini + Groq)
   */
  async sendMessage({
    messages,
    actionModifier = null,
    activeContext = null,
    modelPreference = 'auto',
    targetLanguage = null,
    sessionId = null,
    signal = null,
  }) {
    const user = auth.currentUser;
    const userId = user?.uid || null;

    const res = await api.post(
      '/ai-assistant/chat',
      {
        messages,
        actionModifier,
        activeContext,
        modelPreference,
        targetLanguage,
        sessionId,
        userId,
      },
      { timeout: 60000, signal }
    );

    // Unpack response safely
    if (res?.data?.content !== undefined) {
      return res.data;
    }
    if (res?.content !== undefined) {
      return res;
    }
    if (res && res.data) {
      return res.data;
    }
    return res;
  },

  /**
   * Fetch chat sessions history for user
   */
  async getChatHistory(userId) {
    if (!userId) return [];

    // 1. Try Firestore direct (check skillioChats first, fallback to aiPlacementChats)
    try {
      const [db, { collection, query, orderBy, limit, getDocs }] = await loadFs();
      const q = query(
        collection(db, 'users', userId, 'skillioChats'),
        orderBy('updatedAt', 'desc'),
        limit(20)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        const list = [];
        snap.forEach((d) => list.push(d.data()));
        return list;
      }
    } catch (e) {
      // Fall through
    }

    try {
      const [db, { collection, query, orderBy, limit, getDocs }] = await loadFs();
      const qLegacy = query(
        collection(db, 'users', userId, 'aiPlacementChats'),
        orderBy('updatedAt', 'desc'),
        limit(20)
      );
      const snapLegacy = await getDocs(qLegacy);
      if (!snapLegacy.empty) {
        const list = [];
        snapLegacy.forEach((d) => list.push(d.data()));
        return list;
      }
    } catch (e) {}

    // 2. Try Backend API
    try {
      const res = await api.get(`/ai-assistant/history/${userId}`);
      if (res && res.data) {
        return res.data;
      }
      return res || [];
    } catch (e) {
      return [];
    }
  },

  /**
   * Save chat session
   */
  async saveChatSession(userId, sessionId, messages) {
    if (!userId || !sessionId || !messages?.length) return;

    // 1. Direct Firestore save
    try {
      const [db, { doc, setDoc }] = await loadFs();
      const chatDocRef = doc(db, 'users', userId, 'skillioChats', sessionId);
      await setDoc(
        chatDocRef,
        {
          sessionId,
          userId,
          messages,
          title: messages.find((m) => m.role === 'user')?.content?.slice(0, 50) || 'Skillio Discussion',
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    } catch (e) {}

    // 2. Backend API fallback
    try {
      await api.post('/ai-assistant/history', {
        userId,
        sessionId,
        messages,
      });
    } catch (e) {
      // Best-effort attempt
    }
  },

  /**
   * Delete chat session
   */
  async deleteChatSession(userId, sessionId) {
    if (!userId || !sessionId) return;

    try {
      const [db, { doc, deleteDoc }] = await loadFs();
      await deleteDoc(doc(db, 'users', userId, 'skillioChats', sessionId));
    } catch (e) {}
    try {
      const [db, { doc, deleteDoc }] = await loadFs();
      await deleteDoc(doc(db, 'users', userId, 'aiPlacementChats', sessionId));
    } catch (e) {}

    try {
      await api.delete(`/ai-assistant/history/${userId}/${sessionId}`);
    } catch (e) {}
  },

  /**
   * Save user's selected Indian voice agent persona to Firebase Firestore & localStorage
   */
  async saveVoicePreference(userId, voiceAgentId) {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('skillverse_voice_agent_id', voiceAgentId);
      } catch (_) {}
    }
    if (!userId) return;

    try {
      const [db, { doc, setDoc }] = await loadFs();
      const prefRef = doc(db, 'users', userId, 'preferences', 'voice');
      await setDoc(prefRef, {
        preferredVoiceAgent: voiceAgentId,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
    } catch (err) {
      console.warn('[aiAssistantService] Firestore saveVoicePreference warning:', err.message);
    }
  },

  /**
   * Get user's preferred voice agent from Firebase or localStorage
   */
  async getVoicePreference(userId) {
    let local = 'aarav';
    if (typeof window !== 'undefined') {
      try {
        local = localStorage.getItem('skillverse_voice_agent_id') || 'aarav';
      } catch (_) {}
    }

    if (!userId) return local;

    try {
      const [db, { doc, getDoc }] = await loadFs();
      const prefRef = doc(db, 'users', userId, 'preferences', 'voice');
      const snap = await getDoc(prefRef);
      if (snap.exists() && snap.data()?.preferredVoiceAgent) {
        return snap.data().preferredVoiceAgent;
      }
    } catch (err) {
      // Return local fallback
    }
    return local;
  },
};
