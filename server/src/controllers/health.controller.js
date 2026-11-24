import { isFirebaseInitialized } from '../config/firebase.js';

export const getHealth = async (req, res) => {
  return res.status(200).json({
    success: true,
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      service: 'SkillVerse AI API Gateway',
      version: '1.0.0',
      integrations: {
        firebase: isFirebaseInitialized ? 'connected' : 'unconfigured',
        database: 'firestore',
      },
    },
  });
};

