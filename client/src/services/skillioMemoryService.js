/**
 * SkillVerse AI — Executive Skillio Client Memory Service
 * 
 * Communicates with backend Firestore memory service for persistent 30-day user memories.
 * Provides offline/local fallback caching.
 *
 * Developed by Arun Sanap.
 */

import { api } from './api';

const LOCAL_STORAGE_KEY_PREFIX = 'skillio_memories_';
const LOCAL_SETTINGS_KEY_PREFIX = 'skillio_memory_settings_';

export const skillioMemoryService = {
  /**
   * Fetch active, non-expired memories for user
   */
  async getMemories(userId) {
    if (!userId) return { memories: [], enabled: true };
    try {
      const res = await api.get(`/ai-assistant/memories/${encodeURIComponent(userId)}`);
      if (res.data?.success && res.data?.data) {
        // Cache to localStorage
        try {
          localStorage.setItem(
            `${LOCAL_STORAGE_KEY_PREFIX}${userId}`,
            JSON.stringify(res.data.data.memories || [])
          );
        } catch (_) {}
        return res.data.data;
      }
    } catch (err) {
      console.warn('[SkillioMemory] Remote fetch failed, using local cache:', err?.message);
    }

    // LocalStorage fallback
    try {
      const cached = localStorage.getItem(`${LOCAL_STORAGE_KEY_PREFIX}${userId}`);
      const enabled = localStorage.getItem(`${LOCAL_SETTINGS_KEY_PREFIX}${userId}`) !== 'false';
      if (cached) {
        const parsed = JSON.parse(cached);
        const now = Date.now();
        const active = parsed.filter((m) => new Date(m.expiresAt).getTime() > now);
        return { memories: active, enabled };
      }
      return { memories: [], enabled };
    } catch (_) {
      return { memories: [], enabled: true };
    }
  },

  /**
   * Save a single user memory
   */
  async saveMemory(userId, memoryPayload) {
    if (!userId || !memoryPayload?.content) return null;
    try {
      const res = await api.post('/ai-assistant/memories', {
        userId,
        ...memoryPayload,
      });
      if (res.data?.success && res.data?.data) {
        return res.data.data;
      }
    } catch (err) {
      console.warn('[SkillioMemory] Remote save failed:', err?.message);
    }
    return null;
  },

  /**
   * Update memory content
   */
  async updateMemory(userId, memoryId, content) {
    if (!userId || !memoryId || !content) return false;
    try {
      const res = await api.patch(
        `/ai-assistant/memories/${encodeURIComponent(userId)}/${encodeURIComponent(memoryId)}`,
        { content }
      );
      return Boolean(res.data?.success);
    } catch (err) {
      console.warn('[SkillioMemory] Remote update failed:', err?.message);
      return false;
    }
  },

  /**
   * Delete a single memory and register deletion suppression tombstone
   */
  async deleteMemory(userId, memoryId) {
    if (!userId || !memoryId) return false;
    try {
      const res = await api.delete(
        `/ai-assistant/memories/${encodeURIComponent(userId)}/${encodeURIComponent(memoryId)}`
      );
      // Remove from local cache
      try {
        const cached = localStorage.getItem(`${LOCAL_STORAGE_KEY_PREFIX}${userId}`);
        if (cached) {
          const list = JSON.parse(cached).filter((m) => m.id !== memoryId);
          localStorage.setItem(`${LOCAL_STORAGE_KEY_PREFIX}${userId}`, JSON.stringify(list));
        }
      } catch (_) {}
      return Boolean(res.data?.success);
    } catch (err) {
      console.warn('[SkillioMemory] Remote delete failed:', err?.message);
      return false;
    }
  },

  /**
   * Clear all memories for user
   */
  async clearAllMemories(userId) {
    if (!userId) return false;
    try {
      const res = await api.delete(`/ai-assistant/memories/${encodeURIComponent(userId)}`);
      try {
        localStorage.removeItem(`${LOCAL_STORAGE_KEY_PREFIX}${userId}`);
      } catch (_) {}
      return Boolean(res.data?.success);
    } catch (err) {
      console.warn('[SkillioMemory] Remote clear failed:', err?.message);
      return false;
    }
  },

  /**
   * Toggle memory enabled/disabled preference
   */
  async toggleMemory(userId, enabled) {
    if (!userId) return false;
    try {
      const res = await api.post(`/ai-assistant/memories/${encodeURIComponent(userId)}/toggle`, {
        enabled: Boolean(enabled),
      });
      try {
        localStorage.setItem(`${LOCAL_SETTINGS_KEY_PREFIX}${userId}`, String(Boolean(enabled)));
      } catch (_) {}
      return Boolean(res.data?.success);
    } catch (err) {
      console.warn('[SkillioMemory] Remote toggle failed:', err?.message);
      return false;
    }
  },
};

export default skillioMemoryService;
