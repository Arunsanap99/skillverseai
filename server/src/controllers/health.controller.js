import { isFirebaseInitialized } from '../config/firebase.js';
import { env } from '../config/env.js';
import { getMuseTalkHealth } from '../services/museTalk.service.js';

export const getHealth = async (req, res) => {
  const museTalkHealth = await getMuseTalkHealth();
  return res.status(200).json({
    success: true,
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      service: 'SkillVerse AI API Gateway',
      version: '1.0.0',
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

