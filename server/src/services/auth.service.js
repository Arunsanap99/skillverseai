import { db, auth, isFirebaseInitialized } from '../config/firebase.js';
import { logger } from '../config/logger.js';

// In-memory fallback repository when running in dev/test without live Firestore credentials
const memoryUsers = new Map();
const memoryStudentProfiles = new Map();

export class AuthService {
  static async syncSession(authUser, meta = {}) {
    const now = new Date().toISOString();
    const userId = authUser.uid;

    if (!isFirebaseInitialized || !db) {
      let user = memoryUsers.get(userId);
      if (!user) {
        user = {
          id: userId,
          email: authUser.email,
          displayName: meta.displayName || authUser.name || 'SkillVerse Learner',
          photoURL: meta.photoURL,
          role: meta.role || authUser.role || 'student',
          isActive: true,
          emailVerified: authUser.emailVerified,
          preferredLanguage: meta.preferredLanguage || 'en',
          theme: 'dark',
          createdAt: now,
          updatedAt: now,
        };
        memoryUsers.set(userId, user);

        if (user.role === 'student') {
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
      }
      return user;
    }

    try {
      const userRef = db.collection('users').doc(userId);
      const doc = await userRef.get();

      if (!doc.exists) {
        const newUser = {
          id: userId,
          email: authUser.email,
          displayName: meta.displayName || authUser.name || 'SkillVerse Learner',
          photoURL: meta.photoURL || '',
          role: meta.role || 'student',
          isActive: true,
          emailVerified: authUser.emailVerified,
          preferredLanguage: meta.preferredLanguage || 'en',
          theme: 'dark',
          createdAt: now,
          updatedAt: now,
        };

        await userRef.set(newUser);

        if (auth) {
          try {
            await auth.setCustomUserClaims(userId, { role: newUser.role });
          } catch (e) {
            logger.warn({ err: e }, 'Could not set custom user claims on Firebase Auth');
          }
        }

        if (newUser.role === 'student') {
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
        }

        return newUser;
      } else {
        return doc.data();
      }
    } catch (error) {
      logger.warn({ err: error.message }, 'Firestore syncSession failed, falling back to in-memory store');
      let user = memoryUsers.get(userId);
      if (!user) {
        user = {
          id: userId,
          email: authUser.email,
          displayName: meta.displayName || authUser.name || 'SkillVerse Learner',
          photoURL: meta.photoURL || '',
          role: meta.role || authUser.role || 'student',
          isActive: true,
          emailVerified: authUser.emailVerified,
          preferredLanguage: meta.preferredLanguage || 'en',
          theme: 'dark',
          createdAt: now,
          updatedAt: now,
        };
        memoryUsers.set(userId, user);
      }
      return user;
    }
  }

  static async getMe(userId) {
    if (!isFirebaseInitialized || !db) {
      const user = memoryUsers.get(userId) || {
        id: userId,
        email: 'student@skillverse.test',
        displayName: 'Test Student',
        role: 'student',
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

      if (user.role === 'student') {
        const pDoc = await db.collection('studentProfiles').doc(userId).get();
        if (pDoc.exists) {
          profile = pDoc.data();
        }
      }

      return { user, profile };
    } catch (error) {
      logger.warn({ err: error.message }, 'Firestore getMe failed, falling back to in-memory store');
      const user = memoryUsers.get(userId) || null;
      const profile = memoryStudentProfiles.get(userId) || null;
      return { user, profile };
    }
  }

  static async switchRole(userId, newRole) {
    if (!isFirebaseInitialized || !db) {
      const user = memoryUsers.get(userId);
      if (user) {
        user.role = newRole;
        user.updatedAt = new Date().toISOString();
      }
      return user;
    }

    try {
      const userRef = db.collection('users').doc(userId);
      await userRef.update({ role: newRole, updatedAt: new Date().toISOString() });
      const updated = await userRef.get();
      return updated.data();
    } catch (error) {
      logger.warn({ err: error.message }, 'Firestore switchRole failed, falling back to in-memory store');
      const user = memoryUsers.get(userId);
      if (user) {
        user.role = newRole;
        user.updatedAt = new Date().toISOString();
      }
      return user;
    }
  }
}

