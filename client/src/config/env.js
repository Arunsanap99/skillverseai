/**
 * SkillVerse AI — Client Environment Configuration & Validation
 *
 * Centralizes all frontend environment variables, validates configurations,
 * and prevents scattered direct accesses to `import.meta.env` throughout
 * application components and services.
 */

const getEnvVar = (key, fallback = '') => {
  return (import.meta?.env?.[key] ?? fallback).trim();
};

export const env = Object.freeze({
  /**
   * Environment Runtime Mode
   */
  mode: import.meta?.env?.MODE || 'development',
  isProduction: Boolean(import.meta?.env?.PROD),
  isDevelopment: Boolean(import.meta?.env?.DEV),

  /**
   * Primary REST API Gateway
   */
  api: Object.freeze({
    baseURL: getEnvVar('VITE_API_BASE_URL', '/api/v1'),
    timeout: 30000,
  }),

  /**
   * Google Firebase Client Credentials
   */
  firebase: Object.freeze({
    apiKey: getEnvVar('VITE_FIREBASE_API_KEY', 'AIzaSyBTX09lOly2EUMxzp1cPRxtoExJfVPSAUI'),
    authDomain: getEnvVar('VITE_FIREBASE_AUTH_DOMAIN', 'skillverse-45dfc.firebaseapp.com'),
    databaseURL: getEnvVar('VITE_FIREBASE_DATABASE_URL', 'https://skillverse-45dfc-default-rtdb.firebaseio.com'),
    projectId: getEnvVar('VITE_FIREBASE_PROJECT_ID', 'skillverse-45dfc'),
    storageBucket: getEnvVar('VITE_FIREBASE_STORAGE_BUCKET', 'skillverse-45dfc.firebasestorage.app'),
    messagingSenderId: getEnvVar('VITE_FIREBASE_MESSAGING_SENDER_ID', '233192760593'),
    appId: getEnvVar('VITE_FIREBASE_APP_ID', '1:233192760593:web:bd263955a66c6904f658b0'),
    measurementId: getEnvVar('VITE_FIREBASE_MEASUREMENT_ID', 'G-3YTMMWYHP7'),
  }),

  /**
   * Cloudinary Asset Hosting
   */
  cloudinary: Object.freeze({
    cloudName: getEnvVar('VITE_CLOUDINARY_CLOUD_NAME', 'skillverse-cloud'),
    uploadPreset: getEnvVar('VITE_CLOUDINARY_UPLOAD_PRESET', 'skillverse_unsigned_preset'),
  }),

  /**
   * LiveKit Real-Time WebRTC Video/Audio
   */
  livekit: Object.freeze({
    url: getEnvVar('VITE_LIVEKIT_URL', 'wss://skillverse-t037rflc.livekit.cloud'),
  }),

  /**
   * ElevenLabs Voice AI
   */
  elevenlabs: Object.freeze({
    apiKey: getEnvVar('VITE_ELEVENLABS_API_KEY', ''),
    voiceId: getEnvVar('VITE_ELEVENLABS_VOICE_ID', ''),
  }),

  /**
   * Natural Speech AI (Fish Audio TTS)
   */
  fishAudio: Object.freeze({
    apiKey: getEnvVar('VITE_FISH_AUDIO_API_KEY', ''),
    model: getEnvVar('VITE_FISH_AUDIO_MODEL', 's2.1-pro-free'),
    apiUrl: getEnvVar('VITE_FISH_AUDIO_API_URL', 'https://api.fish.audio/v1/tts'),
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
