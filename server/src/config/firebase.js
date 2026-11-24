import admin from 'firebase-admin';
import { env } from './env.js';
import { logger } from './logger.js';

let isFirebaseInitialized = false;

try {
  if (admin.apps.length === 0) {
    if (env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY) {
      const privateKey = env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n');
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: env.FIREBASE_PROJECT_ID,
          clientEmail: env.FIREBASE_CLIENT_EMAIL,
          privateKey,
        }),
      });
      isFirebaseInitialized = true;
      logger.info('Firebase Admin SDK initialized with service account.');
    } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
        projectId: env.FIREBASE_PROJECT_ID,
      });
      isFirebaseInitialized = true;
      logger.info('Firebase Admin SDK initialized with Application Default Credentials.');
    } else {
      admin.initializeApp({
        projectId: env.FIREBASE_PROJECT_ID,
      });
      isFirebaseInitialized = false;
      logger.warn('Firebase Admin initialized without service account key. Using secure dev-mode authentication & in-memory store.');
    }
  }
} catch (error) {
  logger.error({ err: error }, 'Failed to initialize Firebase Admin SDK.');
}

export const auth = admin.apps.length ? admin.auth() : null;
export const db = admin.apps.length ? admin.firestore() : null;
export { isFirebaseInitialized };

