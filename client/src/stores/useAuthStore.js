import { create } from 'zustand';
import {
  loginWithEmail,
  registerWithEmail,
  signInWithGoogle,
  logoutUser,
  subscribeToAuth,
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

const getDemoUser = (role = 'student') => ({
  id: `usr_${role}_alpha`,
  email: `${role}.user@skillverse.edu`,
  displayName:
    role === 'admin'
      ? 'Platform Admin'
      : role === 'recruiter'
        ? 'Sarah Recruiter'
        : role === 'faculty'
          ? 'Prof. David Vance'
          : 'Alex Chen',
  photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
  role: role,
  admin: role === 'admin',
  isActive: true,
  emailVerified: true,
  preferredLanguage: 'en',
  theme: 'dark',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

// Helper to update preferences store and student profile with current user
const syncPreferences = (user) => {
  if (!user) {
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

export const useAuthStore = create((set, get) => ({
  user: getDemoUser('student'),
  profile: defaultStudentProfile,
  token: 'demo-student-token',
  isAuthenticated: true,
  isLoading: false,
  authInitialized: false,
  error: null,

  setUser: (user) => {
    syncPreferences(user);
    if (user) {
      try {
        useStudentProfileStore.getState().syncWithAuthUser(user);
      } catch (err) {
        console.warn('Student profile sync warning:', err);
      }
    }
    set({ user });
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

    // Check for an active demo session first
    const savedDemo = sessionStorage.getItem('skillverse_demo_role');
    if (savedDemo) {
      const demoUser = getDemoUser(savedDemo);
      syncPreferences(demoUser);
      set({
        user: demoUser,
        profile: defaultStudentProfile,
        token: `demo-${savedDemo}-token`,
        isAuthenticated: true,
        isLoading: false,
        authInitialized: true,
      });
      return;
    }

    // Subscribe to Firebase Auth
    const unsubscribe = subscribeToAuth(async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const token = await firebaseUser.getIdToken();
          const tokenResult = await firebaseUser.getIdTokenResult().catch(() => null);
          const claimRole = tokenResult?.claims?.admin === true ? 'admin' : tokenResult?.claims?.role;
          set({ token });

          // Synchronize session with backend to get authorized role and metadata
          let userData = null;
          try {
            const response = await api.post('/auth/sync-session', {
              displayName: firebaseUser.displayName,
              photoURL: firebaseUser.photoURL,
            });
            userData = response.data?.user || response.data;
            if (claimRole && (!userData.role || userData.role === 'student') && claimRole !== 'student') {
              userData = { ...userData, role: claimRole, admin: claimRole === 'admin' };
            }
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
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            authInitialized: true,
          });
        }
      } else {
        // Only clear if not in a demo session
        if (!sessionStorage.getItem('skillverse_demo_role')) {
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
      }
    });

    return unsubscribe;
  },

  /**
   * Login with Email and Password
   */
  loginWithCredentials: async (email, password) => {
    set({ isLoading: true, error: null });
    sessionStorage.removeItem('skillverse_demo_role');

    const { user: firebaseUser, error } = await loginWithEmail(email, password);
    if (error || !firebaseUser) {
      set({ isLoading: false, error });
      return { success: false, error };
    }

    try {
      const token = await firebaseUser.getIdToken();
      set({ token });

      let userData;
      try {
        const response = await api.post('/auth/sync-session', {
          displayName: firebaseUser.displayName,
          photoURL: firebaseUser.photoURL,
        });
        userData = response.data?.user || response.data;
      } catch (backendErr) {
        userData = {
          id: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName || 'SkillVerse Learner',
          photoURL: firebaseUser.photoURL,
          role: 'student',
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
   * Register with Email, Password, Name, and Role
   */
  registerUser: async ({ email, password, displayName, role = 'student' }) => {
    set({ isLoading: true, error: null });
    sessionStorage.removeItem('skillverse_demo_role');

    const validRoles = ['student', 'faculty', 'recruiter'];
    const safeRole = validRoles.includes(role) ? role : 'student';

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
        const response = await api.post('/auth/sync-session', {
          displayName,
          role: safeRole,
          photoURL: firebaseUser.photoURL,
        });
        userData = response.data?.user || response.data;
      } catch (backendErr) {
        userData = {
          id: firebaseUser.uid,
          email: firebaseUser.email,
          displayName,
          role: safeRole,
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
   * Sign In with Google
   */
  loginWithGoogle: async (role = 'student') => {
    set({ isLoading: true, error: null });
    sessionStorage.removeItem('skillverse_demo_role');

    const validRoles = ['student', 'faculty', 'recruiter'];
    const safeRole = validRoles.includes(role) ? role : 'student';

    const { user: firebaseUser, error } = await signInWithGoogle();
    if (error || !firebaseUser) {
      set({ isLoading: false, error });
      return { success: false, error };
    }

    try {
      const token = await firebaseUser.getIdToken();
      set({ token });

      let userData;
      try {
        const response = await api.post('/auth/sync-session', {
          displayName: firebaseUser.displayName,
          photoURL: firebaseUser.photoURL,
          role: safeRole,
        });
        userData = response.data?.user || response.data;
      } catch (backendErr) {
        userData = {
          id: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName,
          photoURL: firebaseUser.photoURL,
          role: safeRole,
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
   * One-Click Demo Mode Sign-In
   */
  loginAsDemo: (role = 'student') => {
    const validRoles = ['student', 'faculty', 'recruiter'];
    const safeRole = validRoles.includes(role) ? role : 'student';
    const demoUser = getDemoUser(safeRole);

    sessionStorage.setItem('skillverse_demo_role', safeRole);
    syncPreferences(demoUser);

    set({
      user: demoUser,
      profile: defaultStudentProfile,
      token: `demo-${safeRole}-token`,
      isAuthenticated: true,
      isLoading: false,
      authInitialized: true,
      error: null,
    });

    return { success: true, user: demoUser };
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

    sessionStorage.removeItem('skillverse_demo_role');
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
