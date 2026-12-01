import { api } from './api';
import { env } from '../config/env';
import { auth } from './firebase';
import { interviewDatasetService } from './interviewDatasetService';

export const interviewService = {
  /**
   * Fetch universal technology roles
   */
  async getRoles() {
    try {
      const response = await api.get('/interviews/roles');
      return response.data;
    } catch (error) {
      console.warn('Using fallback for technology roles:', error);
      return null;
    }
  },

  /**
   * Fetch student personalized learning profile & question history
   */
  async getStudentProfile(studentId = '') {
    try {
      const response = await api.get(`/interviews/student-profile/${studentId}`);
      return response.data;
    } catch (error) {
      console.warn('Using fallback for student profile:', error);
      return null;
    }
  },

  /**
   * Fetch company interview blueprints (legacy fallback)
   */
  async getBlueprints() {
    try {
      const response = await api.get('/interviews/blueprints');
      return response.data;
    } catch (error) {
      console.warn('Using client-side fallback for blueprints:', error);
      return null;
    }
  },

  /**
   * Fetch curated interview questions bank
   */
  async getQuestionsBank(params = {}) {
    try {
      const response = await api.get('/interviews/questions', { params });
      return response.data;
    } catch (error) {
      console.warn('Using client-side fallback for questions bank:', error);
      return null;
    }
  },

  /**
   * Get candidate LiveKit room token
   */
  async getLiveKitToken({ roomName, participantName, participantId }) {
    try {
      const response = await api.post('/interviews/token', {
        roomName,
        participantName,
        participantId,
      });
      return response.data;
    } catch (error) {
      console.warn('Failed to obtain server LiveKit token, using fallback:', error);
      return {
        token: null,
        url: env.livekit.url,
        roomName,
      };
    }
  },

  /**
   * Configure and generate interview questions
   */
  async createSession(config = {}) {
    // Clean and sanitize payload to guarantee no circular references or DOM event objects
    const currentUid = auth?.currentUser?.uid;
    const safePayload = {
      track: typeof config.track === 'string' ? config.track : 'role',
      role: typeof config.role === 'string' ? config.role : 'software-developer',
      roleTitle: typeof config.roleTitle === 'string' ? config.roleTitle : 'Software Developer',
      technology:
        typeof config.technology === 'string'
          ? config.technology
          : Array.isArray(config.selectedTechnologies) && config.selectedTechnologies.length > 0
          ? config.selectedTechnologies.join(', ')
          : 'Software Engineering',
      fresherOrExperienced: typeof config.fresherOrExperienced === 'string' ? config.fresherOrExperienced : 'experienced',
      experienceLevel: typeof config.experienceLevel === 'string' ? config.experienceLevel : '1-3 years',
      interviewType: typeof config.interviewType === 'string' ? config.interviewType : 'Technical',
      difficulty: typeof config.difficulty === 'string' ? config.difficulty : 'Medium',
      language: typeof config.language === 'string' ? config.language : 'English',
      duration: typeof config.duration === 'number' ? config.duration : 30,
      codingRound: Boolean(config.codingRound),
      videoEnabled: Boolean(config.videoEnabled),
      visualCoachingEnabled: config.visualCoachingEnabled !== false,
      jobDescription: typeof config.jobDescription === 'string' ? config.jobDescription : '',
      resumeFileName: typeof config.resumeFileName === 'string' ? config.resumeFileName : '',
      resumeText: typeof config.resumeText === 'string' ? config.resumeText : '',
      selectedTechnologies: Array.isArray(config.selectedTechnologies) ? config.selectedTechnologies : [],
      selectedCoreSubjects: Array.isArray(config.selectedCoreSubjects) ? config.selectedCoreSubjects : [],
      studentId: currentUid || (typeof config.studentId === 'string' ? config.studentId : 'guest'),
    };

    try {
      const response = await api.post('/interviews/session', safePayload);
      const sessionPlan = response?.data?.data || response?.data;
      if (sessionPlan && Array.isArray(sessionPlan.questions) && sessionPlan.questions.length > 0) {
        return sessionPlan;
      }
      const datasetQuestions = await interviewDatasetService.getQuestions(safePayload);
      return generateClientSessionPlan(safePayload, datasetQuestions);
    } catch (error) {
      const datasetQuestions = await interviewDatasetService.getQuestions(safePayload);
      return generateClientSessionPlan(safePayload, datasetQuestions);
    }
  },

  /**
   * Send candidate answer to AI interviewer for real-time response
   */
  async processTurn(payload) {
    try {
      const response = await api.post('/interviews/chat', payload);
      return response.data;
    } catch (error) {
      console.warn('Error in interview turn, using local conversational fallback:', error);
      return {
        interviewerSpokenText: 'Thank you for your explanation. Let us move forward to the next consideration.',
        shouldAdvanceToNextQuestion: true,
      };
    }
  },

  /**
   * Fetch natural speech audio from Fish Audio TTS (with backend stream and Web Speech fallback)
   */
  async getSpeechAudio(text, voice = 'alloy') {
    try {
      const baseURL = env.api.baseURL;
      const response = await fetch(`${baseURL}/interviews/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice }),
      });

      if (response.ok) {
        const blob = await response.blob();
        return URL.createObjectURL(blob);
      }
    } catch (error) {
      console.warn('Backend TTS endpoint unavailable, attempting direct Fish Audio:', error);
    }

    // Direct Fish Audio client-side fallback
    if (env.fishAudio.apiKey) {
      try {
        const fishRes = await fetch(
          env.fishAudio.apiUrl,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${env.fishAudio.apiKey}`,
              'Content-Type': 'application/json',
              model: env.fishAudio.model,
            },
            body: JSON.stringify({ text: text.slice(0, 1500) }),
          }
        );

        if (fishRes.ok) {
          const blob = await fishRes.blob();
          return URL.createObjectURL(blob);
        }
      } catch (err) {
        console.warn('Direct Fish Audio fallback warning:', err);
      }
    }

    return null;
  },

  /**
   * Evaluate code in Monaco editor
   */
  async evaluateCode(payload) {
    try {
      const response = await api.post('/interviews/evaluate-code', payload);
      return response.data;
    } catch (error) {
      console.error('Error evaluating code:', error);
      throw error;
    }
  },

  /**
   * Finalize interview and generate comprehensive report
   */
  async finalizeEvaluation(payload) {
    try {
      const response = await api.post('/interviews/evaluate', payload);
      const data = response?.data?.data || response?.data || {};
      return {
        ...data,
        interviewId: payload.interviewId,
        config: payload.config,
        questions: payload.questions || [],
        transcripts: payload.transcripts || [],
        codeSubmissions: payload.codeSubmissions || [],
        durationMinutes: Math.max(1, Math.round((payload.durationSeconds || 1200) / 60)),
        completedAt: data.completedAt || new Date().toISOString(),
      };
    } catch (error) {
      console.warn('API evaluation unavailable, storing verified Q&A session record:', error);
      const clientReport = generateClientEvaluationReport(payload);
      return {
        ...clientReport,
        questions: payload.questions || [],
        transcripts: payload.transcripts || [],
        codeSubmissions: payload.codeSubmissions || [],
      };
    }
  },

  /**
   * Fetch candidate interview history
   */
  async getUserHistory() {
    try {
      const response = await api.get('/interviews/history');
      if (Array.isArray(response.data)) {
        return response.data;
      }
      return [];
    } catch (error) {
      console.warn('Notice: No backend history records found:', error?.message || error);
      return [];
    }
  },

  /**
   * Get 26 Repositories dataset summary
   */
  async getDatasetsSummary() {
    try {
      const response = await api.get('/interviews/admin/datasets');
      return response.data;
    } catch (error) {
      console.warn('Error fetching datasets summary:', error);
      return null;
    }
  },

  /**
   * Trigger controlled repository ingestion
   */
  async triggerRepoIngestion() {
    try {
      const response = await api.post('/interviews/admin/import');
      return response.data;
    } catch (error) {
      console.error('Error triggering repository ingestion:', error);
      throw error;
    }
  },

  /**
   * Get 16 Roles Universal Taxonomy
   */
  async getUniversalTaxonomy() {
    try {
      const response = await api.get('/admin/knowledge/taxonomy');
      return response.data;
    } catch (error) {
      console.warn('Error fetching universal taxonomy:', error);
      return null;
    }
  },

  /**
   * Get 10 Target Knowledge Sources Catalog
   */
  async getKnowledgeSources() {
    try {
      const response = await api.get('/admin/knowledge/sources');
      return response.data;
    } catch (error) {
      console.warn('Error fetching knowledge sources:', error);
      return null;
    }
  },

  /**
   * Trigger Universal 16 Roles Ingestion Pipeline
   */
  async runUniversalIngestion() {
    try {
      const response = await api.post('/admin/knowledge/ingest');
      return response.data;
    } catch (error) {
      console.error('Error running universal ingestion:', error);
      throw error;
    }
  },

  /**
   * Export Universal Dataset as JSON or CSV
   */
  async exportKnowledgeDataset(format = 'json') {
    try {
      const response = await api.get(`/admin/knowledge/export?format=${format}`, {
        responseType: format === 'csv' ? 'blob' : 'json',
      });
      return response.data;
    } catch (error) {
      console.error('Error exporting dataset:', error);
      throw error;
    }
  },

  /**
   * Batch Sync Knowledge Base to Firestore
   */
  async syncKnowledgeToFirestore() {
    try {
      const response = await api.post('/admin/knowledge/sync-firestore');
      return response.data;
    } catch (error) {
      console.error('Error syncing to Firestore:', error);
      throw error;
    }
  },

  /**
   * Fetch Gemini SFT & AI Training Engine Status
   */
  async getModelTrainingStatus() {
    try {
      const response = await api.get('/interviews/model-status');
      return response.data;
    } catch (error) {
      console.warn('Error fetching model training status:', error);
      return null;
    }
  },

  /**
   * Export or download SFT JSONL dataset
   */
  async exportSFTDataset(split = 'train') {
    try {
      const baseURL = env.api.baseURL;
      const url = `${baseURL}/interviews/export-sft-dataset?split=${split}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP error: ${response.status}`);
      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `gemini_finetune_${split}.jsonl`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(downloadUrl);
      return true;
    } catch (error) {
      console.error('Error exporting dataset:', error);
      throw error;
    }
  },

  /**
   * Run live Gemini model benchmark evaluation test
   */
  async runBenchmarkTest(payload = {}) {
    try {
      const response = await api.post('/interviews/benchmark-test', payload);
      return response.data;
    } catch (error) {
      console.error('Error running benchmark test:', error);
      throw error;
    }
  },
};

export const generateClientSessionPlan = (config = {}, questions = []) => {
  return {
    interviewId: `intv_${Date.now()}`,
    interviewerIntro: '',
    config,
    questions: Array.isArray(questions) ? questions : [],
  };
};

export const generateClientEvaluationReport = ({
  interviewId,
  config,
  questions = [],
  transcripts = [],
  codeSubmissions = [],
  durationSeconds = 1200,
  candidateName = 'Candidate',
}) => {
  return {
    interviewId: interviewId || `intv_${Date.now()}`,
    candidateName,
    completedAt: new Date().toISOString(),
    durationMinutes: Math.max(1, Math.round((durationSeconds || 1200) / 60)),
    config,
    questions,
    transcripts,
    codeSubmissions,
    evaluationProvider: 'session-record',
  };
};

