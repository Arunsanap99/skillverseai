/**
 * SkillVerse AI — Client Environment Configuration & Validation
 *
 * Centralizes all PUBLIC browser-safe frontend environment variables using
 * static `import.meta.env.VITE_*` lookups so Vite NEVER serializes unrelated
 * or private variables into the compiled client bundle.
 */

const clean = (value, fallback = '') => String(value ?? fallback).trim();

const PRODUCTION_API_BASE_URL = 'https://skillverse-api-jplm.onrender.com/api/v1';
const resolveApiBaseUrl = () => {
  const configured = clean(import.meta.env.VITE_API_BASE_URL, '');
  if (import.meta.env.PROD && (!configured || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(configured))) {
    return PRODUCTION_API_BASE_URL;
  }
  return configured || '/api/v1';
};

export const env = Object.freeze({
  /**
   * Environment Runtime Mode
   */
  mode: import.meta.env.MODE || 'development',
  isProduction: Boolean(import.meta.env.PROD),
  isDevelopment: Boolean(import.meta.env.DEV),

  /**
   * Primary REST API Gateway
   */
  api: Object.freeze({
    baseURL: resolveApiBaseUrl(),
    timeout: 30000,
  }),

  /**
   * Google Firebase Client Credentials (public web SDK config; protected by Auth & Security Rules)
   */
  firebase: Object.freeze({
    apiKey: clean(import.meta.env.VITE_FIREBASE_API_KEY, 'AIzaSyBTX09lOly2EUMxzp1cPRxtoExJfVPSAUI'),
    authDomain: clean(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, 'skillverse-45dfc.firebaseapp.com'),
    databaseURL: clean(import.meta.env.VITE_FIREBASE_DATABASE_URL, 'https://skillverse-45dfc-default-rtdb.firebaseio.com'),
    projectId: clean(import.meta.env.VITE_FIREBASE_PROJECT_ID, 'skillverse-45dfc'),
    storageBucket: clean(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET, 'skillverse-45dfc.firebasestorage.app'),
    messagingSenderId: clean(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID, '233192760593'),
    appId: clean(import.meta.env.VITE_FIREBASE_APP_ID, '1:233192760593:web:bd263955a66c6904f658b0'),
    measurementId: clean(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID, 'G-3YTMMWYHP7'),
  }),

  /**
   * Cloudinary Asset Hosting (unsigned preset only; never expose API secrets)
   */
  cloudinary: Object.freeze({
    cloudName: clean(import.meta.env.VITE_CLOUDINARY_CLOUD_NAME, 'skillverse-cloud'),
    uploadPreset: clean(import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET, 'skillverse_unsigned_preset'),
  }),

  /**
   * LiveKit Real-Time WebRTC Video/Audio
   */
  livekit: Object.freeze({
    url: clean(import.meta.env.VITE_LIVEKIT_URL, 'wss://skillverse-t037rflc.livekit.cloud'),
  }),

  /**
   * ElevenLabs Voice AI (server-side proxy only; do NOT expose private API keys in browser builds)
   */
  elevenlabs: Object.freeze({
    voiceId: clean(import.meta.env.VITE_ELEVENLABS_VOICE_ID, ''),
  }),

  /**
   * Natural Speech AI (server-side proxy only; do NOT expose private API keys in browser builds)
   */
  fishAudio: Object.freeze({
    model: clean(import.meta.env.VITE_FISH_AUDIO_MODEL, 's2.1-pro-free'),
  }),
});

/**
 * Validates critical environment settings in development mode
 */
export const validateClientEnv = () => {
  if (env.isDevelopment) {
    const missing = [];
    if (!env.firebase.apiKey) missing.push('VITE_FIREBASE_API_KEY');
    if (!env.firebase.projectId) missing.push('VITE_FIREBASE_PROJECT_ID');

    if (missing.length > 0) {
      console.warn(
        `[SkillVerse Config] Missing recommended environment variables: ${missing.join(', ')}. Using development fallbacks.`
      );
    }
  }
};

export default env;
