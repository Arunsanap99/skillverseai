import dns from 'dns';
try {
  dns.setDefaultResultOrder('ipv4first');
} catch (_) {}

import admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from './env.js';
import { logger } from './logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const normalizePrivateKey = (rawKey) => {
  if (typeof rawKey !== 'string') return '';
  let key = rawKey.trim();
  while (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1).trim();
  }
  key = key
    .replace(/\\\\r\\\\n/g, '\n')
    .replace(/\\\\n/g, '\n')
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
  if (!key.includes('-----BEGIN PRIVATE KEY-----') || !key.includes('-----END PRIVATE KEY-----')) {
    return '';
  }
  return key.endsWith('\n') ? key : `${key}\n`;
};

let isFirebaseInitialized = false;
const isOfflineTestMode =
  ((env.NODE_ENV === 'test' || process.env.NODE_TEST_CONTEXT) && !process.env.FIRESTORE_EMULATOR_HOST && process.env.ALLOW_LIVE_FIREBASE_TESTS !== 'true') ||
  process.env.DISABLE_LIVE_FIREBASE === 'true';

try {
  if (isOfflineTestMode) {
    isFirebaseInitialized = false;
    logger.info('Firebase Admin SDK live connection disabled in test mode (no production quota consumed).');
  } else if (admin.apps.length === 0) {
    const serviceAccountPaths = [
      path.resolve(__dirname, 'serviceAccountKey.json'),
      path.resolve(__dirname, '../../serviceAccountKey.json'),
      path.resolve(__dirname, '../../../serviceAccountKey.json'),
    ];
    const foundKeyPath = serviceAccountPaths.find((p) => fs.existsSync(p));

    if (foundKeyPath) {
      const serviceAccount = JSON.parse(fs.readFileSync(foundKeyPath, 'utf8'));
      const projectId = serviceAccount.project_id || env.FIREBASE_PROJECT_ID;
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId,
        databaseURL: process.env.FIREBASE_DATABASE_URL || `https://${projectId}-default-rtdb.firebaseio.com`,
      });
      isFirebaseInitialized = true;
      logger.info(`Firebase Admin SDK initialized with Service Account from ${path.basename(foundKeyPath)}`);
    } else if (env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY) {
      const privateKey = normalizePrivateKey(env.FIREBASE_PRIVATE_KEY);
      const projectId = env.FIREBASE_PROJECT_ID;
      if (!privateKey) {
        logger.error(
          { hasProjectId: Boolean(projectId), hasClientEmail: Boolean(env.FIREBASE_CLIENT_EMAIL) },
          'FIREBASE_PRIVATE_KEY is not a valid PEM private key. Check Render Environment formatting.'
        );
      } else {
        admin.initializeApp({
          credential: admin.credential.cert({
            projectId,
            clientEmail: env.FIREBASE_CLIENT_EMAIL.trim(),
            privateKey,
          }),
          projectId,
          databaseURL: process.env.FIREBASE_DATABASE_URL || `https://${projectId}-default-rtdb.firebaseio.com`,
        });
        isFirebaseInitialized = true;
        logger.info({ projectId }, 'Firebase Admin SDK initialized with service account env vars.');
      }
    } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.K_SERVICE) {
      const projectId = env.FIREBASE_PROJECT_ID;
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
        projectId,
        databaseURL: process.env.FIREBASE_DATABASE_URL || `https://${projectId}-default-rtdb.firebaseio.com`,
      });
      isFirebaseInitialized = true;
      logger.info('Firebase Admin SDK initialized with Application Default Credentials.');
    } else {
      admin.initializeApp({
        projectId: env.FIREBASE_PROJECT_ID,
      });
      isFirebaseInitialized = false;
      logger.warn('Firebase Admin initialized without service account key. Using secure dev-mode authentication.');
    }
  }
} catch (error) {
  logger.error({ err: error }, 'Failed to initialize Firebase Admin SDK.');
}

export const auth = admin.apps.length ? admin.auth() : null;
export const db = admin.apps.length ? admin.firestore() : null;
export const rtdb = admin.apps.length ? admin.database() : null;
export { isFirebaseInitialized };

