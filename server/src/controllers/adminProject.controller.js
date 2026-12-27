import { isFirebaseInitialized } from '../config/firebase.js';
import { env } from '../config/env.js';
import { getMuseTalkHealth } from '../services/museTalk.service.js';
import { getAdminDashboardData, listUsersForAdmin } from '../services/recruitment/recruitmentDb.service.js';
import {
  COMPANY_BLUEPRINTS,
  CODING_PROBLEMS_BANK,
  getMasterQuestionsBank,
} from '../data/interviewKnowledgeBase.js';
import { UNIVERSAL_ROLE_REGISTRY } from '../data/roleRegistry.js';
import { INTERVIEWER_PERSONAS } from '../data/interviewerPersonas.js';

export const getProjectAdminOverview = async (req, res) => {
  const forceRefresh = req.query?.fresh === '1';
  const [museTalkRes, recruitmentRes, usersRes] = await Promise.allSettled([
    getMuseTalkHealth(),
    getAdminDashboardData({ forceRefresh }),
    listUsersForAdmin(),
  ]);

  const museTalk =
    museTalkRes.status === 'fulfilled'
      ? museTalkRes.value
      : { available: false, status: 'offline' };
  const recruitment =
    recruitmentRes.status === 'fulfilled' ? recruitmentRes.value : { stats: {} };
  const users = usersRes.status === 'fulfilled' ? usersRes.value : [];

  const masterQuestions = getMasterQuestionsBank();

  return res.status(200).json({
    success: true,
    data: {
      fetchedAt: new Date().toISOString(),
      sourceStatus: {
        museTalkOk: museTalkRes.status === 'fulfilled',
        recruitmentOk: recruitmentRes.status === 'fulfilled',
        usersOk: usersRes.status === 'fulfilled',
      },
      system: {
        nodeEnv: env.NODE_ENV,
        uptimeSec: Math.round(process.uptime()),
        firebaseInitialized: Boolean(isFirebaseInitialized),
        museTalk,
        integrations: {
          gemini: Boolean(env.GEMINI_API_KEY || env.AI_API_KEY),
          openai: Boolean(env.OPENAI_API_KEY),
          groq: Boolean(env.GROQ_API_KEY),
          livekit: Boolean(env.LIVEKIT_URL && env.LIVEKIT_API_KEY),
          cloudinary: Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY),
          elevenlabs: Boolean(env.ELEVENLABS_API_KEY),
        },
      },
      recruitment: recruitment.stats || {},
      interviews: {
        totalQuestions: masterQuestions.length,
        codingProblems: CODING_PROBLEMS_BANK.length,
        roles: Object.keys(UNIVERSAL_ROLE_REGISTRY).length,
        companies: Object.keys(COMPANY_BLUEPRINTS).length,
        personas: INTERVIEWER_PERSONAS.length,
      },
      users: {
        totalListed: users.length,
      },
    },
  });
};
