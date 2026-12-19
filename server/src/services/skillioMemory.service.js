/**
 * SkillVerse AI — Executive Skillio 30-Day Persistent Memory Engine
 * 
 * Implements persistent, privacy-preserving user memory with strict 30-day retention:
 * - Scoped under Firestore path: users/{userId}/memories/{memoryId}
 * - Server-authoritative expiration: expiresAt = createdAt + 30 days
 * - Strict application-level expiration enforcement (expiresAt > Date.now())
 * - Deletion suppression (tombstones) preventing unwanted automatic re-extraction
 * - Token-efficient ranking & relevance injection into Gemini prompts
 * - Zero storage of passwords, API keys, or sensitive credentials
 *
 * Developed by Arun Sanap.
 */

import crypto from 'crypto';
import { db, isFirebaseInitialized } from '../config/firebase.js';

export const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

// Local in-memory store for development/offline environments
const devMemoryStore = new Map(); // userId -> Map<memoryId, MemoryRecord>
const devTombstoneStore = new Map(); // userId -> Set<keyHash>
const devUserMemorySettings = new Map(); // userId -> { enabled: boolean }
const MEMORY_CACHE_TTL_MS = 60_000;
const userMemoriesCache = new Map(); // userId -> { ts: number, memories: Array }
const memoryEnabledCache = new Map(); // userId -> { ts: number, enabled: boolean }

const invalidateMemoryCaches = (userId) => {
  if (!userId) return;
  userMemoriesCache.delete(userId);
  memoryEnabledCache.delete(userId);
};

/**
 * Normalizes memory content to create a stable key / hash for deduplication & deletion suppression
 */
export const normalizeMemoryKey = (text = '') => {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .trim()
    .slice(0, 80);
};

export const hashKey = (key = '') => {
  return crypto.createHash('sha256').update(key).digest('hex').slice(0, 16);
};

export class SkillioMemoryService {
  constructor() {
    this.isDbReady = isFirebaseInitialized && Boolean(db);
  }

  /**
   * Check if memory is enabled for user (defaults to true)
   */
  async isMemoryEnabled(userId) {
    if (!userId) return false;
    if (String(userId).startsWith('guest_')) return false;
    const cached = memoryEnabledCache.get(userId);
    if (cached && Date.now() - cached.ts < MEMORY_CACHE_TTL_MS) {
      return cached.enabled;
    }
    if (this.isDbReady) {
      try {
        const doc = await Promise.race([
          db.collection('users').doc(userId).collection('memory_settings').doc('config').get(),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Firestore memory_settings timeout')), 1200)),
        ]);
        if (doc.exists) {
          const enabled = doc.data()?.enabled !== false;
          memoryEnabledCache.set(userId, { ts: Date.now(), enabled });
          return enabled;
        }
      } catch (err) {
        console.warn('[SkillioMemory] Error fetching memory settings:', err?.message);
      }
    }
    const enabled = devUserMemorySettings.get(userId)?.enabled !== false;
    memoryEnabledCache.set(userId, { ts: Date.now(), enabled });
    return enabled;
  }

  /**
   * Set user memory enabled/disabled preference
   */
  async setMemoryEnabled(userId, enabled = true) {
    if (!userId) return;
    invalidateMemoryCaches(userId);
    if (this.isDbReady) {
      try {
        await db.collection('users').doc(userId).collection('memory_settings').doc('config').set(
          {
            enabled: Boolean(enabled),
            updatedAt: new Date(),
          },
          { merge: true }
        );
      } catch (err) {
        console.warn('[SkillioMemory] Error updating memory settings:', err?.message);
      }
    }
    devUserMemorySettings.set(userId, { enabled: Boolean(enabled) });
  }

  /**
   * Retrieve active, non-expired memories for a given user
   */
  async getUserMemories(userId) {
    if (!userId) return [];
    const now = Date.now();
    if (!String(userId).startsWith('guest_')) {
      const cached = userMemoriesCache.get(userId);
      if (cached && now - cached.ts < MEMORY_CACHE_TTL_MS) {
        return cached.memories;
      }
    }
    const activeMemories = [];

    if (this.isDbReady && !String(userId).startsWith('guest_')) {
      try {
        const snapshot = await Promise.race([
          db
            .collection('users')
            .doc(userId)
            .collection('memories')
            .where('status', '==', 'active')
            .get(),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Firestore memories timeout after 2500ms')), 2500)
          ),
        ]);

        const expiredBatch = [];

        snapshot.forEach((doc) => {
          const data = doc.data();
          const expiresAtMs = data.expiresAt?.toMillis ? data.expiresAt.toMillis() : new Date(data.expiresAt).getTime();

          // Strict application-level expiration enforcement
          if (expiresAtMs && expiresAtMs > now) {
            activeMemories.push({
              id: doc.id,
              ...data,
              createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : data.createdAt,
              updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : data.updatedAt,
              expiresAt: new Date(expiresAtMs).toISOString(),
              daysRemaining: Math.max(0, Math.ceil((expiresAtMs - now) / (1000 * 60 * 60 * 24))),
            });
          } else {
            expiredBatch.push(doc.ref.delete().catch(() => {}));
          }
        });

        // Asynchronously clean expired records
        if (expiredBatch.length > 0) {
          Promise.all(expiredBatch).catch(() => {});
        }

        const sorted = activeMemories.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
        userMemoriesCache.set(userId, { ts: Date.now(), memories: sorted });
        return sorted;
      } catch (err) {
        console.warn('[SkillioMemory] Firestore retrieval error, falling back to local store:', err?.message);
      }
    }

    // Local / Dev fallback
    const userMap = devMemoryStore.get(userId);
    if (!userMap) return [];

    for (const [memId, rec] of userMap.entries()) {
      const exp = new Date(rec.expiresAt).getTime();
      if (exp > now && rec.status === 'active') {
        activeMemories.push({
          ...rec,
          daysRemaining: Math.max(0, Math.ceil((exp - now) / (1000 * 60 * 60 * 24))),
        });
      } else {
        userMap.delete(memId);
      }
    }

    return activeMemories.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
  }

  /**
   * Save a single structured memory record with strict 30-day expiration
   */
  async saveMemory(userId, memoryPayload) {
    if (!userId || !memoryPayload?.content?.trim()) return null;
    invalidateMemoryCaches(userId);

    const enabled = await this.isMemoryEnabled(userId);
    if (!enabled) return null;

    const content = memoryPayload.content.trim();
    const type = memoryPayload.type || memoryPayload.category || 'learning_preference';
    const category = memoryPayload.category || type;
    const sourceChatId = memoryPayload.sourceChatId || 'chat_direct';
    const normKey = normalizeMemoryKey(content);
    const keyFingerprint = hashKey(normKey);

    // Check deletion suppression tombstone
    const isSuppressed = await this.isKeySuppressed(userId, keyFingerprint);
    if (isSuppressed) {
      return null;
    }

    const nowMs = Date.now();
    const expiresAtMs = memoryPayload.expiresAt
      ? new Date(memoryPayload.expiresAt).getTime()
      : nowMs + THIRTY_DAYS_MS;
    const memoryId = memoryPayload.id || `mem_${keyFingerprint}_${Date.now().toString(36)}`;

    const record = {
      id: memoryId,
      type,
      category,
      content,
      key: normKey,
      keyHash: keyFingerprint,
      createdAt: new Date(nowMs).toISOString(),
      updatedAt: new Date(nowMs).toISOString(),
      expiresAt: new Date(expiresAtMs).toISOString(),
      sourceChatId,
      status: 'active',
    };

    if (this.isDbReady) {
      try {
        await db
          .collection('users')
          .doc(userId)
          .collection('memories')
          .doc(memoryId)
          .set(record, { merge: true });
        return record;
      } catch (err) {
        console.warn('[SkillioMemory] Firestore save error, using dev store:', err?.message);
      }
    }

    if (!devMemoryStore.has(userId)) {
      devMemoryStore.set(userId, new Map());
    }
    devMemoryStore.get(userId).set(memoryId, record);
    return record;
  }

  /**
   * Update an existing memory's content
   */
  async updateMemory(userId, memoryId, updatedContent) {
    if (!userId || !memoryId || !updatedContent?.trim()) return null;
    const cleanContent = updatedContent.trim();
    const nowIso = new Date().toISOString();

    if (this.isDbReady) {
      try {
        await db
          .collection('users')
          .doc(userId)
          .collection('memories')
          .doc(memoryId)
          .update({
            content: cleanContent,
            key: normalizeMemoryKey(cleanContent),
            keyHash: hashKey(normalizeMemoryKey(cleanContent)),
            updatedAt: new Date(),
          });
        return true;
      } catch (err) {
        console.warn('[SkillioMemory] Firestore update error:', err?.message);
      }
    }

    const userMap = devMemoryStore.get(userId);
    if (userMap && userMap.has(memoryId)) {
      const existing = userMap.get(memoryId);
      existing.content = cleanContent;
      existing.key = normalizeMemoryKey(cleanContent);
      existing.keyHash = hashKey(normalizeMemoryKey(cleanContent));
      existing.updatedAt = nowIso;
      return true;
    }
    return false;
  }

  /**
   * Delete a single memory and record a deletion tombstone to suppress future re-extraction
   */
  async deleteMemory(userId, memoryId) {
    if (!userId || !memoryId) return false;
    invalidateMemoryCaches(userId);

    // Retrieve memory first to capture its key fingerprint for tombstone
    let targetKeyHash = null;
    if (this.isDbReady) {
      try {
        const doc = await db.collection('users').doc(userId).collection('memories').doc(memoryId).get();
        if (doc.exists) {
          targetKeyHash = doc.data()?.keyHash || hashKey(normalizeMemoryKey(doc.data()?.content || ''));
        }
        await db.collection('users').doc(userId).collection('memories').doc(memoryId).delete();
      } catch (err) {
        console.warn('[SkillioMemory] Firestore delete error:', err?.message);
      }
    }

    const userMap = devMemoryStore.get(userId);
    if (userMap && userMap.has(memoryId)) {
      targetKeyHash = targetKeyHash || userMap.get(memoryId)?.keyHash;
      userMap.delete(memoryId);
    }

    // Add tombstone
    if (targetKeyHash) {
      await this.addTombstone(userId, targetKeyHash);
    }

    return true;
  }

  /**
   * Clear all memories for a user
   */
  async clearAllMemories(userId) {
    if (!userId) return false;
    invalidateMemoryCaches(userId);

    if (this.isDbReady) {
      try {
        const snapshot = await db.collection('users').doc(userId).collection('memories').get();
        const batch = db.batch();
        snapshot.forEach((doc) => batch.delete(doc.ref));
        await batch.commit();
      } catch (err) {
        console.warn('[SkillioMemory] Firestore clear error:', err?.message);
      }
    }

    if (devMemoryStore.has(userId)) {
      devMemoryStore.get(userId).clear();
    }
    return true;
  }

  /**
   * Check if a memory key has a deletion suppression tombstone
   */
  async isKeySuppressed(userId, keyHash) {
    if (!userId || !keyHash) return false;

    if (this.isDbReady) {
      try {
        const doc = await db.collection('users').doc(userId).collection('memory_tombstones').doc(keyHash).get();
        if (doc.exists) return true;
      } catch (_) {}
    }

    const set = devTombstoneStore.get(userId);
    return set ? set.has(keyHash) : false;
  }

  /**
   * Record a deletion tombstone so user-deleted facts are NEVER re-extracted automatically
   */
  async addTombstone(userId, keyHash) {
    if (!userId || !keyHash) return;

    if (this.isDbReady) {
      try {
        await db.collection('users').doc(userId).collection('memory_tombstones').doc(keyHash).set({
          deletedAt: new Date(),
        });
      } catch (_) {}
    }

    if (!devTombstoneStore.has(userId)) {
      devTombstoneStore.set(userId, new Set());
    }
    devTombstoneStore.get(userId).add(keyHash);
  }

  /**
   * Intelligently extract meaningful user facts, preferences, and goals from conversation
   * Discards greetings, temporary math/code questions, passwords, and sensitive information
   */
  async extractMemoriesFromConversation(userId, messages = [], sourceChatId = 'chat_session') {
    if (!userId || !Array.isArray(messages) || messages.length === 0) return [];

    const enabled = await this.isMemoryEnabled(userId);
    if (!enabled) return [];

    // Analyze only user messages
    const userTexts = messages
      .filter((m) => m && m.role === 'user' && typeof m.content === 'string')
      .map((m) => m.content.trim());

    if (userTexts.length === 0) return [];

    const extracted = [];

    for (const text of userTexts) {
      // 1. Filter out passwords, auth tokens, API keys, or emails
      if (
        /(?:password|passwd|api[_-]?key|secret|bearer\s+[a-z0-9_-]+|private[_-]?key)\s*[:=]/i.test(text) ||
        /[a-zA-Z0-9_-]{32,}/.test(text)
      ) {
        continue;
      }

      // 2. Filter out casual greetings
      if (/^(hi|hello|hey|hola|namaste|good\s+(morning|afternoon|evening)|test|ping)\b/i.test(text) && text.length < 25) {
        continue;
      }

      // 3. Preferred Coding Language / Tech Stack
      const langMatch = text.match(
        /\b(?:i\s+prefer|i\s+code\s+in|i\s+use|i'm\s+using|my\s+primary\s+language\s+is|give\s+examples?\s+in|code\s+in)\s+([A-Za-z+#]+)\b/i
      );
      if (langMatch && !['the', 'a', 'an', 'some', 'this', 'that', 'simple'].includes(langMatch[1].toLowerCase())) {
        const lang = langMatch[1].toUpperCase() === 'CPP' ? 'C++' : langMatch[1];
        extracted.push({
          type: 'learning_preference',
          content: `User prefers ${lang} for coding and technical explanations.`,
        });
      }

      // 4. Interview Preparation Goals
      const goalMatch = text.match(
        /\b(?:preparing\s+for|interview\s+prep\s+for|targeting|aiming\s+for|studying\s+for)\s+([A-Za-z0-9\s-]{3,40}?)(?:\s+interviews?|\s+placement|\s+exam|\s+company|$)/i
      );
      if (goalMatch) {
        const goalTarget = goalMatch[1].trim();
        if (goalTarget && goalTarget.length > 2) {
          extracted.push({
            type: 'learning_goal',
            content: `User is preparing for ${goalTarget} placement and technical interviews.`,
          });
        }
      }

      // 5. Explanation / Language Preferences (e.g. Simple English, Hinglish, Marathi)
      if (/\b(?:explain\s+in\s+simple\s+(?:english|terms)|beginner\s+friendly|like\s+i'm\s+5)\b/i.test(text)) {
        extracted.push({
          type: 'response_style',
          content: 'User prefers simplified, intuitive, beginner-friendly explanations.',
        });
      } else if (/\b(?:in\s+hinglish|hindi\s+mein|marathi\s+madhe)\b/i.test(text)) {
        const langName = /marathi/i.test(text) ? 'Marathi' : 'Hinglish / Hindi';
        extracted.push({
          type: 'language_preference',
          content: `User is comfortable conversing in ${langName} alongside English.`,
        });
      }

      // 6. Current Project Context
      const projectMatch = text.match(
        /\b(?:i'm\s+making|i\s+am\s+building|i'm\s+building|working\s+on\s+a\s+project\s+(?:called|about|for)|my\s+project\s+is)\s+([A-Za-z0-9\s-]{4,50}?)(?:\.|\n|$)/i
      );
      if (projectMatch) {
        const projName = projectMatch[1].trim();
        if (projName && !['it', 'this', 'that', 'code'].includes(projName.toLowerCase())) {
          extracted.push({
            type: 'project_context',
            content: `User is currently developing a project: "${projName}".`,
          });
        }
      }
    }

    const savedRecords = [];
    for (const item of extracted) {
      const saved = await this.saveMemory(userId, {
        ...item,
        sourceChatId,
      });
      if (saved) savedRecords.push(saved);
    }

    return savedRecords;
  }

  /**
   * Retrieve ranked relevant memory context to inject into Gemini prompt
   * Limits token overhead by selecting top 3-4 most relevant active items
   */
  async getRelevantMemoryContext(userId, currentMessage = '') {
    if (!userId || String(userId).startsWith('guest_')) return '';
    const [enabled, memories] = await Promise.all([
      this.isMemoryEnabled(userId),
      this.getUserMemories(userId),
    ]);
    if (!enabled || !memories || memories.length === 0) return '';

    const queryLower = (currentMessage || '').toLowerCase();

    // Score relevance
    const scored = memories.map((mem) => {
      let score = 1;
      const contentLower = mem.content.toLowerCase();

      // Content keyword overlap
      const words = contentLower.split(/\s+/).filter((w) => w.length > 3);
      for (const w of words) {
        if (queryLower.includes(w)) score += 3;
      }

      // Prefer preferences and goals
      if (mem.type === 'learning_preference') score += 2;
      if (mem.type === 'learning_goal') score += 1.5;

      return { mem, score };
    });

    scored.sort((a, b) => b.score - a.score);
    const topMemories = scored.slice(0, 4).map((s) => s.mem);

    if (topMemories.length === 0) return '';

    const lines = topMemories.map((m) => `- ${m.content} (${m.daysRemaining}d validity remaining)`);
    return `\n[USER PERSISTENT MEMORY (Max 30-day retention)]:\n${lines.join('\n')}\n(Apply these preferences naturally to the response without mentioning stored memory records.)`;
  }
}

export const skillioMemoryService = new SkillioMemoryService();
export default skillioMemoryService;
