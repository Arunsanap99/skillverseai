import { create } from 'zustand';
import {
  loginWithEmail,
  registerWithEmail,
  signInWithGoogle,
  logoutUser,
  subscribeToIdToken,
  sendVerificationEmail,
} from '../services/firebase';
import { api } from '../services/api';
import { jobMatchingApi } from '../services/jobMatchingService';
import { usePreferencesStore } from './usePreferencesStore';
import { useStudentProfileStore } from './useStudentProfileStore';

const defaultStudentProfile = {
  userId: 'usr_student_alpha',
  headline: 'Full-Stack Developer & AI Enthusiast | Final Year CS',
  bio: 'Passionate about building scalable distributed systems and deep learning models. Actively practicing DSA and looking for Software Engineer roles.',
  collegeName: 'National Institute of Technology',
  degree: 'Bachelor of Technology (B.Tech)',
  branch: 'Computer Science and Engineering',
  graduationYear: 2026,
  cgpa: 8.92,
  skills: [
    { name: 'JavaScript', category: 'Frontend', proficiency: 5, verified: true },
    { name: 'React', category: 'Frontend', proficiency: 5, verified: true },
    { name: 'Node.js', category: 'Backend', proficiency: 4, verified: true },
    { name: 'Python', category: 'AI/ML', proficiency: 4, verified: false },
    { name: 'Data Structures', category: 'Core CS', proficiency: 4, verified: true },
  ],
  stats: {
    dsaSolved: 142,
    studyHours: 86,
    assessmentsCompleted: 14,
    interviewScore: 88,
    atsResumeScore: 92,
    placementReadiness: 84,
  },
};

// Helper to update preferences store and student profile with current user
const syncPreferences = (user) => {
  if (!user) {
    useStudentProfileStore.getState().syncWithAuthUser(null);
    usePreferencesStore.setState({
      user: {
        name: 'Guest',
        role: 'Student',
        email: '',
        avatarUrl: '',
      },
    });
    return;
  }

  usePreferencesStore.setState({
    user: {
      name: user.displayName || user.name || 'SkillVerse User',
      role: (user.role || 'student').charAt(0).toUpperCase() + (user.role || 'student').slice(1),
      email: user.email || '',
      avatarUrl: user.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
    },
  });

  // Automatically keep Student Profile store in sync with logged-in user
  try {
    useStudentProfileStore.getState().syncWithAuthUser(user);
  } catch (err) {
    console.warn('Student profile sync warning:', err);
  }
};

const ROLE_PERMISSIONS = {
  student: [
    'profile:read:own',
    'profile:write:own',
    'assessment:take',
    'ai:use',
    'portfolio:manage:own',
    'study:manage:own',
    'jobs:save:own',
  ],
  admin: ['*'],
};

const clearLegacyDemoSession = () => {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem('skillverse_demo_session');
    }
  } catch {
    // ignore storage errors
  }
};

// Deduplicate and throttle /auth/sync-session calls per UID (60s TTL)
const SYNC_SESSION_TTL_MS = 60 * 1000;
const syncSessionCache = new Map();
const inFlightSync = new Map();

async function syncSessionThrottled(firebaseUser) {
  const uid = firebaseUser.uid;
  const cached = syncSessionCache.get(uid);
  if (cached && Date.now() - cached.ts < SYNC_SESSION_TTL_MS) {
    return cached.user;
  }
  if (inFlightSync.has(uid)) return inFlightSync.get(uid);
  const p = api
    .post('/auth/sync-session', {
      displayName: firebaseUser.displayName,
      photoURL: firebaseUser.photoURL,
    })
    .then((response) => {
      const user = response.data?.user || response.data;
      syncSessionCache.set(uid, { ts: Date.now(), user });
      return user;
    })
    .finally(() => inFlightSync.delete(uid));
  inFlightSync.set(uid, p);
  return p;
}

async function resolveSignInUser(firebaseUser) {
  const result = await firebaseUser.getIdTokenResult().catch(() => null);
  const admin = result?.claims?.admin === true || result?.claims?.role === 'admin';
  let user;
  try {
    user = await syncSessionThrottled(firebaseUser);
  } catch {
    user = {
      id: firebaseUser.uid,
      email: firebaseUser.email,
      displayName: firebaseUser.displayName || 'SkillVerse Learner',
      photoURL: firebaseUser.photoURL,
      role: 'student',
      admin: false,
      emailVerified: firebaseUser.emailVerified,
    };
  }
  return admin ? { ...user, role: 'admin', admin: true } : { ...user, role: 'student', admin: false };
}

export const useAuthStore = create((set, get) => ({
  user: null,
  profile: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,
  authInitialized: false,
  error: null,

  hasRole: (allowedRoles = []) => {
    const user = get().user;
    if (!user) return false;
    if ((user.admin === true || user.role === 'admin') && allowedRoles.includes('admin')) return true;
    return allowedRoles.includes(user.role);
  },

  hasPermission: (permission) => {
    const user = get().user;
    if (!user) return false;
    if (user.admin === true || user.role === 'admin') return true;
    const perms = ROLE_PERMISSIONS[user.role] || [];
    return perms.includes('*') || perms.includes(permission);
  },

  setUser: (user) => {
    syncPreferences(user);
    set({ user });
  },

  setProfile: (profile) => set({ profile }),

  setToken: (token) => set({ token, isAuthenticated: Boolean(token) }),

  /**
   * Initializes Firebase Auth state listener.
   * Runs once on app startup.
   */
  initializeAuth: () => {
    if (get().authInitialized) return;

    // Always clear any legacy demo session keys from previous builds
    clearLegacyDemoSession();

    // Subscribe to Firebase ID Token changes (covers sign-in, sign-out, and silent token refresh)
    const unsubscribe = subscribeToIdToken(async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const token = await firebaseUser.getIdToken();
          const tokenResult = await firebaseUser.getIdTokenResult().catch(() => null);
          const claimRole = tokenResult?.claims?.admin === true ? 'admin' : tokenResult?.claims?.role;
          set({ token });

          // Synchronize session with backend (deduplicated/throttled per UID)
          let userData = null;
          try {
            userData = await syncSessionThrottled(firebaseUser);
            const isClaimAdmin = claimRole === 'admin';
            userData = { ...userData, role: isClaimAdmin ? 'admin' : 'student', admin: isClaimAdmin };
          } catch (backendErr) {
            console.warn('Backend session sync fallback:', backendErr.message);
            userData = {
              id: firebaseUser.uid,
              email: firebaseUser.email,
              displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'SkillVerse Learner',
              photoURL: firebaseUser.photoURL,
              role: claimRole || 'student',
              admin: claimRole === 'admin',
              emailVerified: firebaseUser.emailVerified,
            };
          }

          syncPreferences(userData);
          set({
            user: userData,
            profile: defaultStudentProfile,
            token,
            isAuthenticated: true,
            isLoading: false,
            authInitialized: true,
            error: null,
          });
        } catch (err) {
          console.error('Auth initialization error:', err);
          syncPreferences(null);
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            authInitialized: true,
          });
        }
      } else {
        clearLegacyDemoSession();
        syncPreferences(null);
        set({
          user: null,
          profile: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
          authInitialized: true,
        });
      }
    });

    return unsubscribe;
  },

  /**
   * Login with Email and Password
   */
  loginWithCredentials: async (email, password) => {
    set({ isLoading: true, error: null });
    clearLegacyDemoSession();

    const { user: firebaseUser, error } = await loginWithEmail(email, password);
    if (error || !firebaseUser) {
      set({ isLoading: false, error });
      return { success: false, error };
    }

    try {
      const token = await firebaseUser.getIdToken();
      set({ token });

      const userData = await resolveSignInUser(firebaseUser);
      syncPreferences(userData);
      set({
        user: userData,
        profile: defaultStudentProfile,
        token,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });

      return { success: true, user: userData };
    } catch (err) {
      set({ isLoading: false, error: err.message });
      return { success: false, error: err.message };
    }
  },

  /**
   * Register with Email, Password, and Name (server always assigns default `student` role)
   */
  registerUser: async ({ email, password, displayName }) => {
    set({ isLoading: true, error: null });
    clearLegacyDemoSession();

    const { user: firebaseUser, error } = await registerWithEmail(email, password, displayName);
    if (error || !firebaseUser) {
      set({ isLoading: false, error });
      return { success: false, error };
    }

    try {
      const token = await firebaseUser.getIdToken();
      set({ token });

      let userData;
      try {
        userData = await syncSessionThrottled(firebaseUser);
      } catch (backendErr) {
        userData = {
          id: firebaseUser.uid,
          email: firebaseUser.email,
          displayName,
          role: 'student',
          admin: false,
          photoURL: firebaseUser.photoURL,
          emailVerified: firebaseUser.emailVerified,
        };
      }

      syncPreferences(userData);
      set({
        user: userData,
        profile: defaultStudentProfile,
        token,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });

      return { success: true, user: userData };
    } catch (err) {
      set({ isLoading: false, error: err.message });
      return { success: false, error: err.message };
    }
  },

  /**
   * Sign In with Google (server assigns default `student` role for new accounts)
   */
  loginWithGoogle: async () => {
    set({ isLoading: true, error: null });
    clearLegacyDemoSession();

    const { user: firebaseUser, error } = await signInWithGoogle();
    if (error || !firebaseUser) {
      set({ isLoading: false, error });
      return { success: false, error };
    }

    try {
      const token = await firebaseUser.getIdToken();
      set({ token });

      const userData = await resolveSignInUser(firebaseUser);
      syncPreferences(userData);
      set({
        user: userData,
        profile: defaultStudentProfile,
        token,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });

      return { success: true, user: userData };
    } catch (err) {
      set({ isLoading: false, error: err.message });
      return { success: false, error: err.message };
    }
  },

  /**
   * Resend email verification link for the active Firebase user
   */
  sendVerificationEmail: async () => {
    return sendVerificationEmail();
  },

  /**
   * Real Logout Action
   */
  logout: async () => {
    try {
      await jobMatchingApi.clearSessionProfile();
    } catch {
      // ignore if backend unavailable
    }
    try {
      await logoutUser();
    } catch (err) {
      console.warn('Firebase logout warning:', err);
    }

    clearLegacyDemoSession();
    localStorage.removeItem('skillverse_token');

    syncPreferences(null);

    set({
      user: null,
      profile: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
    });

    return { success: true };
  },
}));
