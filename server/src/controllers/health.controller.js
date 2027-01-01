import { isFirebaseInitialized } from '../config/firebase.js';
import { env } from '../config/env.js';
import { getMuseTalkHealth } from '../services/museTalk.service.js';

let status = { available: false, status: 'checking' };
let refreshAfter = 0;

export const getHealth = async (req, res) => {
  if (Date.now() >= refreshAfter) {
    refreshAfter = Date.now() + 15000;
    getMuseTalkHealth().then(result => {
      status = { available: result.available === true, status: result.status };
    }).catch(() => {
      status = { available: false, status: 'offline' };
    });
  }
  const museTalkHealth = status;
  return res.status(200).json({
    success: true,
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      service: 'SkillVerse AI API Gateway',
      version: '1.0.0',
      commit: process.env.RENDER_GIT_COMMIT || process.env.GIT_COMMIT || null,
      services: {
        gemini: Boolean(env.GEMINI_API_KEY || env.AI_API_KEY),
        museTalk: Boolean(museTalkHealth?.available),
        museTalkStatus: museTalkHealth,
      },
      integrations: {
        firebase: isFirebaseInitialized ? 'connected' : 'unconfigured',
        database: 'firestore',
      },
    },
  });
};

