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
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';
import { getStorage } from 'firebase/storage';
import { getAnalytics, isSupported } from 'firebase/analytics';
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

// Core Services
export const auth = getAuth(app);
export const authPersistenceReady =
  typeof window !== 'undefined'
    ? setPersistence(auth, browserLocalPersistence).catch((err) => {
        console.warn('[Firebase Auth] Could not enable browserLocalPersistence:', err?.message || err);
      })
    : Promise.resolve();
export const db = getFirestore(app);
export const rtdb = getDatabase(app, firebaseConfig.databaseURL);
export const storage = getStorage(app);

// Safe Analytics Initialization
let analyticsInstance = null;
if (typeof window !== 'undefined') {
  isSupported()
    .then((supported) => {
      if (supported) {
        analyticsInstance = getAnalytics(app);
      }
    })
    .catch(() => {
      // Analytics optional in offline/sandbox environments
    });
}
export const analytics = analyticsInstance;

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
