import { db, auth, isFirebaseInitialized } from '../config/firebase.js';
import { logger } from '../config/logger.js';
import { env } from '../config/env.js';
import { ROLES, isAdminUser } from '../middleware/authorize.js';

const throwProductionStorageUnavailable = () => {
  const err = new Error('Authentication data store is temporarily unavailable.');
  err.statusCode = 503;
  err.code = 'AUTH_STORAGE_UNAVAILABLE';
  throw err;
};

// In-memory fallback repository when running in dev/test without live Firestore credentials
const memoryUsers = new Map();
const memoryStudentProfiles = new Map();

// Bounded profile-metadata cache (never stores authoritative admin privileges;
// role/admin are ALWAYS derived from the freshly verified Firebase ID token claims).
const SESSION_CACHE_TTL_MS = 5 * 60 * 1000;
const SESSION_CACHE_MAX = 1000;
const sessionProfileCache = new Map();
let authFirestoreCooldownUntil = 0;

const setSessionProfileCache = (uid, profile) => {
  if (sessionProfileCache.size >= SESSION_CACHE_MAX) {
    const oldest = sessionProfileCache.keys().next().value;
    if (oldest) sessionProfileCache.delete(oldest);
  }
  const { role: _r, admin: _a, ...safeMeta } = profile || {};
  sessionProfileCache.set(uid, { ts: Date.now(), meta: safeMeta });
};

const getSessionProfileCache = (uid) => {
  const entry = sessionProfileCache.get(uid);
  if (!entry || Date.now() - entry.ts >= SESSION_CACHE_TTL_MS) return null;
  return entry.meta;
};

const buildVerifiedFallbackUser = (authUser, meta = {}, cachedMeta = null, now = new Date().toISOString()) => {
  // SECURITY: admin/role ALWAYS come strictly from freshly verified Firebase token claims.
  const tokenAdmin = isAdminUser(authUser);
  const role = tokenAdmin ? ROLES.ADMIN : ROLES.STUDENT;
  return {
    ...(cachedMeta || {}),
    id: authUser.uid,
    email: authUser.email,
    displayName: cachedMeta?.displayName || meta.displayName || authUser.name || 'SkillVerse Learner',
    photoURL: cachedMeta?.photoURL || meta.photoURL || '',
    role,
    admin: tokenAdmin,
    isActive: cachedMeta?.isActive !== false,
    emailVerified: Boolean(authUser.emailVerified),
    preferredLanguage: cachedMeta?.preferredLanguage || meta.preferredLanguage || 'en',
    theme: cachedMeta?.theme || 'dark',
    createdAt: cachedMeta?.createdAt || now,
    updatedAt: now,
  };
};

// Every newly registered account defaults to `student`.
// Admin access is granted exclusively through Firebase Admin SDK custom claims.
const resolveAccountRole = (authUser) => (isAdminUser(authUser) ? ROLES.ADMIN : ROLES.STUDENT);

export class AuthService {
  static async syncSession(authUser, meta = {}) {
    const now = new Date().toISOString();
    const userId = authUser.uid;
    const assignedRole = resolveAccountRole(authUser);
    const cachedMeta = getSessionProfileCache(userId);

    // Serve cached non-privilege metadata with live verified token claims
    if (cachedMeta) {
      return buildVerifiedFallbackUser(authUser, meta, cachedMeta, now);
    }

    if (!isFirebaseInitialized || !db) {
      if (env.NODE_ENV === 'production') {
        throwProductionStorageUnavailable();
      }
      let user = memoryUsers.get(userId);
      if (!user) {
        user = {
          id: userId,
          email: authUser.email,
          displayName: meta.displayName || authUser.name || 'SkillVerse Learner',
          photoURL: meta.photoURL || '',
          role: assignedRole,
          admin: assignedRole === ROLES.ADMIN,
          isActive: true,
          emailVerified: Boolean(authUser.emailVerified),
          preferredLanguage: meta.preferredLanguage || 'en',
          theme: 'dark',
          createdAt: now,
          updatedAt: now,
        };
        memoryUsers.set(userId, user);

        if (user.role === ROLES.STUDENT) {
          memoryStudentProfiles.set(userId, {
            userId,
            headline: 'Aspiring Software Engineer & Lifelong Learner',
            bio: '',
            skills: [
              { name: 'JavaScript', category: 'Frontend', proficiency: 4, verified: true },
              { name: 'Data Structures', category: 'Core CS', proficiency: 3, verified: true },
            ],
            careerGoals: ['Full Stack Developer'],
            portfolioPublished: false,
            completionPercentage: 45,
          });
        }
      } else {
        if (meta.displayName && !user.displayName) user.displayName = meta.displayName;
        if (meta.photoURL && !user.photoURL) user.photoURL = meta.photoURL;
        user.updatedAt = now;
      }
      setSessionProfileCache(userId, user);
      return user;
    }

    if (Date.now() < authFirestoreCooldownUntil) {
      return {
        ...buildVerifiedFallbackUser(authUser, meta, null, now),
        degraded: true,
      };
    }

    try {
      const userRef = db.collection('users').doc(userId);
      const doc = await Promise.race([
        userRef.get(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Firestore timeout')), 4000)),
      ]);

      if (!doc.exists) {
        const newUser = {
          id: userId,
          email: authUser.email,
          displayName: meta.displayName || authUser.name || 'SkillVerse Learner',
          photoURL: meta.photoURL || '',
          role: assignedRole,
          admin: assignedRole === ROLES.ADMIN,
          isActive: true,
          emailVerified: Boolean(authUser.emailVerified),
          preferredLanguage: meta.preferredLanguage || 'en',
          theme: 'dark',
          createdAt: now,
          updatedAt: now,
        };

        await userRef.set(newUser);

        if (auth) {
          try {
            await auth.setCustomUserClaims(userId, {
              role: newUser.role,
              ...(newUser.admin ? { admin: true } : {}),
            });
          } catch (e) {
            logger.warn({ err: e }, 'Could not set custom user claims on Firebase Auth');
          }
        }

        const studentProfileRef = db.collection('studentProfiles').doc(userId);
        await studentProfileRef.set({
          userId,
          headline: 'Aspiring Software Engineer & Lifelong Learner',
          bio: '',
          skills: [],
          careerGoals: [],
          portfolioPublished: false,
          completionPercentage: 20,
          createdAt: now,
          updatedAt: now,
        });

        setSessionProfileCache(userId, newUser);
        return newUser;
      }

      const existing = doc.data();
      // Preserve server-authoritative admin claim from freshly verified Firebase Auth token
      const effectiveAdmin = isAdminUser(authUser);
      const synced = {
        ...existing,
        role: effectiveAdmin ? ROLES.ADMIN : ROLES.STUDENT,
        admin: effectiveAdmin,
      };
      setSessionProfileCache(userId, synced);
      return synced;
    } catch (error) {
      const msg = String(error?.message || '');
      const isQuota = error?.code === 8 || /RESOURCE_EXHAUSTED|quota exceeded/i.test(msg);
      authFirestoreCooldownUntil = Date.now() + (isQuota ? 15 * 60 * 1000 : 30 * 1000);
      logger.warn({ err: msg, isQuota }, 'Firestore syncSession fallback using verified token claims');
      // SECURITY: Never grant admin privileges from cached/fallback data; strictly use verified authUser claims.
      return {
        ...buildVerifiedFallbackUser(authUser, meta, null, now),
        degraded: true,
      };
    }
  }

  static async getMe(userId) {
    if (!isFirebaseInitialized || !db) {
      if (env.NODE_ENV === 'production') {
        throwProductionStorageUnavailable();
      }
      const user = memoryUsers.get(userId) || {
        id: userId,
        email: 'student@skillverse.test',
        displayName: 'Test Student',
        role: ROLES.STUDENT,
        admin: false,
        isActive: true,
        emailVerified: true,
        preferredLanguage: 'en',
        theme: 'dark',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const profile = memoryStudentProfiles.get(userId) || null;
      return { user, profile };
    }

    try {
      const userDoc = await db.collection('users').doc(userId).get();
      if (!userDoc.exists) {
        return null;
      }

      const user = userDoc.data();
      let profile = null;
      const pDoc = await db.collection('studentProfiles').doc(userId).get();
      if (pDoc.exists) {
        profile = pDoc.data();
      }

      return { user, profile };
    } catch (error) {
      if (env.NODE_ENV === 'production') {
        logger.error({ err: error.message }, 'Firestore getMe failed in production');
        throwProductionStorageUnavailable();
      }
      logger.warn({ err: error.message }, 'Firestore getMe failed, falling back to in-memory store');
      const user = memoryUsers.get(userId) || null;
      const profile = memoryStudentProfiles.get(userId) || null;
      return { user, profile };
    }
  }
}

