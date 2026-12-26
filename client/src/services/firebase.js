/**
 * SkillVerse AI — Firebase Client Architecture & Services
 *
 * Configures and initializes client Firebase services:
 * - Authentication (Google SSO, Email/Password, Sessions)
 * - Cloud Firestore (Real-time NoSQL Document Database)
 * - Realtime Database
 * - Cloud Storage
 * - Analytics (Optional, browser-supported)
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  signOut,
  onAuthStateChanged,
  onIdTokenChanged,
  updateProfile,
  connectAuthEmulator,
} from 'firebase/auth';
import { env } from '../config/env';

// Firebase client configuration loaded via centralized environment configuration
export const firebaseConfig = {
  apiKey: env.firebase.apiKey,
  authDomain: env.firebase.authDomain,
  databaseURL: env.firebase.databaseURL,
  projectId: env.firebase.projectId,
  storageBucket: env.firebase.storageBucket,
  messagingSenderId: env.firebase.messagingSenderId,
  appId: env.firebase.appId,
  measurementId: env.firebase.measurementId,
};

// Initialize or retrieve existing Firebase App instance
export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Opt-in local emulator mode (STRICTLY localhost + explicit build flag; never active in production)
const isLocalEmulatorMode =
  typeof window !== 'undefined' &&
  import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true' &&
  ['localhost', '127.0.0.1'].includes(window.location.hostname);

// Core Services
export const auth = getAuth(app);
if (isLocalEmulatorMode) {
  try {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  } catch {
    // Already connected during HMR
  }
}
export const authPersistenceReady =
  typeof window !== 'undefined'
    ? setPersistence(auth, browserLocalPersistence).catch((err) => {
        console.warn('[Firebase Auth] Could not enable browserLocalPersistence:', err?.message || err);
      })
    : Promise.resolve();
// Lazy async getters keep Firestore, Realtime Database & Storage off the initial landing-page bundle
let _dbPromise = null;
let _rtdbPromise = null;
let _storagePromise = null;

export const getDb = () => {
  if (!_dbPromise) {
    _dbPromise = import('firebase/firestore').then(({ getFirestore, connectFirestoreEmulator }) => {
      const instance = getFirestore(app);
      if (isLocalEmulatorMode) {
        try {
          connectFirestoreEmulator(instance, '127.0.0.1', 8080);
        } catch {
          // Already connected during HMR
        }
      }
      return instance;
    });
  }
  return _dbPromise;
};

export const getRtdb = () => {
  if (!_rtdbPromise) {
    _rtdbPromise = import('firebase/database').then(({ getDatabase }) =>
      getDatabase(app, firebaseConfig.databaseURL)
    );
  }
  return _rtdbPromise;
};

export const getStorageService = () => {
  if (!_storagePromise) {
    _storagePromise = import('firebase/storage').then(({ getStorage }) => getStorage(app));
  }
  return _storagePromise;
};

// Deferred optional Analytics initialization (kept off initial critical path)
let analyticsInstance = null;
if (typeof window !== 'undefined') {
  const initDeferredAnalytics = () => {
    import('firebase/analytics')
      .then(async ({ getAnalytics, isSupported }) => {
        if (await isSupported()) {
          analyticsInstance = getAnalytics(app);
        }
      })
      .catch(() => {
        // Analytics optional in offline/sandbox environments
      });
  };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(initDeferredAnalytics, { timeout: 4000 });
  } else {
    setTimeout(initDeferredAnalytics, 3000);
  }
}
export { analyticsInstance as analytics };

// Authentication Providers
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

/**
 * Maps raw Firebase authentication error codes to human-readable messages
 */
export const getFirebaseErrorMessage = (error) => {
  if (!error) return 'An unknown error occurred.';
  const code = error.code || '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return 'Incorrect email address or password. Please try again.';
    case 'auth/user-not-found':
      return 'No account found with this email address. Please sign up first.';
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Please allow popups for this site.';
    case 'auth/network-request-failed':
      return 'Network connection failed. Please check your internet connection.';
    case 'auth/too-many-requests':
      return 'Too many unsuccessful attempts. Access is temporarily paused for your security; please try again later or reset your password.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This user account has been disabled. Please contact support.';
    default:
      return error.message || 'Authentication failed. Please try again.';
  }
};

/**
 * Sign in with Google Popup
 */
export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return { user: result.user, error: null };
  } catch (error) {
    return { user: null, error: getFirebaseErrorMessage(error), rawError: error };
  }
};

/**
 * Sign in with Email and Password
 */
export const loginWithEmail = async (email, password) => {
  try {
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    if (credential.user && !credential.user.emailVerified) {
      sendEmailVerification(credential.user).catch(() => {
        // Non-blocking: user can also resend verification from settings
      });
    }
    return { user: credential.user, error: null };
  } catch (error) {
    return { user: null, error: getFirebaseErrorMessage(error), rawError: error };
  }
};

/**
 * Sign up with Email and Password
 */
export const registerWithEmail = async (email, password, displayName = '') => {
  try {
    const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (displayName && credential.user) {
      await updateProfile(credential.user, { displayName: displayName.trim() });
    }
    if (credential.user && !credential.user.emailVerified) {
      sendEmailVerification(credential.user).catch(() => {
        // Non-blocking: user can also resend verification from settings
      });
    }
    return { user: credential.user, error: null };
  } catch (error) {
    return { user: null, error: getFirebaseErrorMessage(error), rawError: error };
  }
};

/**
 * Send Password Reset Email
 */
export const resetPassword = async (email) => {
  try {
    await sendPasswordResetEmail(auth, email.trim());
    return { success: true, error: null };
  } catch (error) {
    return { success: false, error: getFirebaseErrorMessage(error), rawError: error };
  }
};

/**
 * Sign Out Current User
 */
export const logoutUser = async () => {
  try {
    await signOut(auth);
    return { success: true, error: null };
  } catch (error) {
    return { success: false, error: getFirebaseErrorMessage(error), rawError: error };
  }
};

/**
 * Send Email Verification link to the currently signed-in user
 */
export const sendVerificationEmail = async () => {
  try {
    if (!auth.currentUser) {
      return { success: false, error: 'You must be signed in to verify your email address.' };
    }
    await sendEmailVerification(auth.currentUser);
    return { success: true, error: null };
  } catch (error) {
    return { success: false, error: getFirebaseErrorMessage(error), rawError: error };
  }
};

/**
 * Force-refresh the current user's Firebase ID token
 */
export const refreshIdToken = async (forceRefresh = true) => {
  try {
    if (!auth.currentUser) return null;
    return await auth.currentUser.getIdToken(forceRefresh);
  } catch {
    return null;
  }
};

/**
 * Listen to Auth State Changes
 */
export const subscribeToAuth = (callback) => {
  return onAuthStateChanged(auth, callback);
};

/**
 * Listen to Auth ID Token changes (including silent hourly refreshes)
 */
export const subscribeToIdToken = (callback) => {
  return onIdTokenChanged(auth, callback);
};

export default app;
