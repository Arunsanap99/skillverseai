import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { db, isFirebaseInitialized } from '../../config/firebase.js';
import { logger } from '../../config/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const JM_SNAPSHOT_PATH = path.resolve(__dirname, '../../data/job_matching_snapshot.json');
let jmSaveTimer = null;

/**
 * Unified Firestore + In-Memory Store for Job Matching collections
 * with quota/timeout circuit-breaker so reads and writes never stall.
 */
export const JM_COLLECTIONS = {
  candidateProfiles: 'candidate_profiles',
  candidatePreferences: 'candidate_preferences',
  jobIntelligence: 'job_intelligence',
  jobMatches: 'job_matches',
  jobApplications: 'job_applications',
  matchingFeedback: 'matching_feedback',
  jobNotifications: 'job_notifications',
  matchingConfig: 'matching_config',
  matchingAnalytics: 'matching_analytics',
};

const mem = {
  candidate_profiles: new Map(),
  candidate_preferences: new Map(),
  job_intelligence: new Map(),
  job_matches: new Map(),
  job_applications: new Map(),
  matching_feedback: new Map(),
  job_notifications: new Map(),
  matching_config: new Map(),
  matching_analytics: new Map(),
};

function loadJmSnapshot() {
  if (process.env.NODE_ENV === 'test' || process.env.DISABLE_LOCAL_SNAPSHOTS === 'true') return;
  try {
    if (!fs.existsSync(JM_SNAPSHOT_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(JM_SNAPSHOT_PATH, 'utf8'));
    for (const [col, entries] of Object.entries(raw || {})) {
      if (mem[col] && Array.isArray(entries)) {
        for (const item of entries) {
          if (item?.id) mem[col].set(String(item.id), item);
        }
      }
    }
  } catch (err) {
    logger.warn({ err: err?.message }, '[JobMatchingDb] Failed to load local snapshot');
  }
}

let jmWriteInFlight = false;
let jmWriteQueued = false;

async function flushJmSnapshotAsync() {
  if (jmWriteInFlight) {
    jmWriteQueued = true;
    return;
  }
  jmWriteInFlight = true;
  try {
    do {
      jmWriteQueued = false;
      const payload = {};
      for (const [col, map] of Object.entries(mem)) {
        payload[col] = Array.from(map.values());
      }
      const tmp = `${JM_SNAPSHOT_PATH}.${process.pid}.tmp`;
      await fs.promises.writeFile(tmp, JSON.stringify(payload));
      await fs.promises.rename(tmp, JM_SNAPSHOT_PATH);
    } while (jmWriteQueued);
  } catch (err) {
    logger.warn({ err: err?.message }, '[JobMatchingDb] Failed to persist local snapshot');
  } finally {
    jmWriteInFlight = false;
  }
}

function scheduleJmSnapshotSave() {
  if (process.env.NODE_ENV === 'test' || process.env.DISABLE_LOCAL_SNAPSHOTS === 'true' || jmSaveTimer) return;
  jmSaveTimer = setTimeout(() => {
    jmSaveTimer = null;
    flushJmSnapshotAsync();
  }, 500);
  jmSaveTimer.unref?.();
}

loadJmSnapshot();

let fsCooldownUntil = 0;

function canUseFs() {
  return Boolean(isFirebaseInitialized && db && process.env.NODE_ENV !== 'test' && Date.now() >= fsCooldownUntil);
}

function handleFsErr(err, label) {
  const msg = String(err?.message || '');
  if (/RESOURCE_EXHAUSTED|UNAVAILABLE|DEADLINE_EXCEEDED|ENOTFOUND|ECONNREFUSED/i.test(msg)) {
    fsCooldownUntil = Date.now() + 5 * 60 * 1000;
  }
  logger.warn({ err: msg }, `[JobMatchingDb] ${label}`);
}

function withTimeout(promise, ms = 1800) {
  let timer;
  return Promise.race([
    promise.finally(() => clearTimeout(timer)),
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('DEADLINE_EXCEEDED: timeout')), ms);
      timer.unref?.();
    }),
  ]);
}

export const DEFAULT_MATCHING_CONFIG = {
  id: 'global',
  enabled: true,
  algorithmVersion: 'hybrid-v2.0',
  embeddingVersion: 'det-v1',
  hybridWeights: {
    mandatorySkills: 0.30,
    preferredSkills: 0.10,
    relevantExperience: 0.20,
    roleAndDomain: 0.15,
    projectRelevance: 0.10,
    educationAndCerts: 0.10,
    candidatePreferences: 0.05,
  },
  fresherWeights: {
    technicalSkills: 0.4,
    projectRelevance: 0.25,
    roleCompatibility: 0.15,
    internshipExperience: 0.1,
    educationAndCerts: 0.1,
  },
  experiencedWeights: {
    relevantExperience: 0.35,
    technicalSkills: 0.3,
    roleAndSeniority: 0.2,
    achievements: 0.1,
    certifications: 0.05,
  },
  updatedAt: new Date().toISOString(),
};

export const jobMatchingDb = {
  async getDoc(col, id) {
    const store = mem[col];
    if (store?.has(id)) return store.get(id);
    if (canUseFs()) {
      try {
        const snap = await withTimeout(db.collection(col).doc(String(id)).get());
        if (snap.exists) {
          const data = { id: snap.id, ...snap.data() };
          store?.set(id, data);
          return data;
        }
      } catch (err) {
        handleFsErr(err, `getDoc(${col}/${id})`);
      }
    }
    return null;
  },

  async setDoc(col, id, data, merge = true) {
    const record = { ...data, id: String(id) };
    mem[col]?.set(String(id), record);
    scheduleJmSnapshotSave();
    if (canUseFs()) {
      withTimeout(db.collection(col).doc(String(id)).set(record, { merge }), 3000).catch((err) =>
        handleFsErr(err, `setDoc(${col}/${id})`)
      );
    }
    return record;
  },

  async deleteDoc(col, id) {
    mem[col]?.delete(String(id));
    scheduleJmSnapshotSave();
    if (canUseFs()) {
      withTimeout(db.collection(col).doc(String(id)).delete(), 3000).catch((err) =>
        handleFsErr(err, `deleteDoc(${col}/${id})`)
      );
    }
    return { deleted: true, id };
  },

  async listByUser(col, uid, limitCount = 100) {
    const store = mem[col];
    const memList = Array.from(store?.values() || []).filter((r) => r.uid === uid);
    if (canUseFs() && memList.length === 0) {
      try {
        const snap = await withTimeout(
          db.collection(col).where('uid', '==', uid).limit(limitCount).get()
        );
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        for (const item of items) store?.set(item.id, item);
        return items;
      } catch (err) {
        handleFsErr(err, `listByUser(${col}, ${uid})`);
      }
    }
    return memList.slice(0, limitCount);
  },

  async listAll(col, limitCount = 500) {
    const store = mem[col];
    const memList = Array.from(store?.values() || []);
    if (canUseFs() && memList.length === 0) {
      try {
        const snap = await withTimeout(db.collection(col).limit(limitCount).get());
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        for (const item of items) store?.set(item.id, item);
        return items;
      } catch (err) {
        handleFsErr(err, `listAll(${col})`);
      }
    }
    return memList.slice(0, limitCount);
  },

  async getConfig() {
    const cfg = await this.getDoc(JM_COLLECTIONS.matchingConfig, 'global');
    if (cfg) return { ...DEFAULT_MATCHING_CONFIG, ...cfg };
    await this.setDoc(JM_COLLECTIONS.matchingConfig, 'global', DEFAULT_MATCHING_CONFIG, false);
    return DEFAULT_MATCHING_CONFIG;
  },

  async saveConfig(patch) {
    const current = await this.getConfig();
    const next = {
      ...current,
      ...patch,
      fresherWeights: { ...current.fresherWeights, ...(patch.fresherWeights || {}) },
      experiencedWeights: { ...current.experiencedWeights, ...(patch.experiencedWeights || {}) },
      updatedAt: new Date().toISOString(),
    };
    return this.setDoc(JM_COLLECTIONS.matchingConfig, 'global', next, true);
  },

  async clearMatchingSession(uid) {
    await this.deleteDoc(JM_COLLECTIONS.candidateProfiles, uid);
    await this.deleteDoc(JM_COLLECTIONS.candidatePreferences, uid);
    const matchItems = await this.listByUser(JM_COLLECTIONS.jobMatches, uid, 500);
    for (const item of matchItems) {
      await this.deleteDoc(JM_COLLECTIONS.jobMatches, item.id);
    }
    return { cleared: true, uid, preservedSaved: true };
  },

  async deleteUserRecords(uid) {
    await this.deleteDoc(JM_COLLECTIONS.candidateProfiles, uid);
    await this.deleteDoc(JM_COLLECTIONS.candidatePreferences, uid);
    for (const col of [
      JM_COLLECTIONS.jobMatches,
      JM_COLLECTIONS.jobApplications,
      JM_COLLECTIONS.matchingFeedback,
      JM_COLLECTIONS.jobNotifications,
    ]) {
      const items = await this.listByUser(col, uid, 500);
      for (const item of items) {
        await this.deleteDoc(col, item.id);
      }
    }
    return { deleted: true, uid };
  },
};
