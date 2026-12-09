import { CommunicationCoachService } from '../services/communicationCoach.service.js';
import {
  getPracticeScripts,
  evaluateSpeakingAttempt,
} from '../services/communicationCoachRetrieval.service.js';
import { elevenlabsVoiceService } from '../services/elevenlabsVoice.service.js';
import { env } from '../config/env.js';

export const handleChatTurn = async (req, res, next) => {
  try {
    const uid = req.user.uid;
    const result = await CommunicationCoachService.processChatTurn(uid, req.body);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

export const handleGrammarAnalyze = async (req, res, next) => {
  try {
    const grammar = await CommunicationCoachService.analyzeGrammarOnly(req.body);
    return res.status(200).json({ success: true, data: grammar });
  } catch (err) {
    return next(err);
  }
};

export const handleListSessions = async (req, res, next) => {
  try {
    const sessions = await CommunicationCoachService.listSessions(req.user.uid);
    return res.status(200).json({ success: true, data: { sessions } });
  } catch (err) {
    return next(err);
  }
};

export const handleGetSession = async (req, res, next) => {
  try {
    const session = await CommunicationCoachService.getSession(req.user.uid, req.params.sessionId);
    if (!session) {
      return res.status(404).json({ success: false, error: { message: 'Conversation not found' } });
    }
    return res.status(200).json({ success: true, data: { session } });
  } catch (err) {
    return next(err);
  }
};

export const handleDeleteSession = async (req, res, next) => {
  try {
    const resData = await CommunicationCoachService.deleteSession(req.user.uid, req.params.sessionId);
    return res.status(200).json({ success: true, data: resData });
  } catch (err) {
    return next(err);
  }
};

export const handleGetProgress = async (req, res, next) => {
  try {
    const profile = await CommunicationCoachService.getProfile(req.user.uid);
    return res.status(200).json({ success: true, data: { profile } });
  } catch (err) {
    return next(err);
  }
};

export const handleListMemories = async (req, res, next) => {
  try {
    const memories = await CommunicationCoachService.listMemories(req.user.uid);
    return res.status(200).json({ success: true, data: { memories } });
  } catch (err) {
    return next(err);
  }
};

export const handleAddMemory = async (req, res, next) => {
  try {
    const memory = await CommunicationCoachService.addMemory(req.user.uid, req.body);
    return res.status(201).json({ success: true, data: { memory } });
  } catch (err) {
    return next(err);
  }
};

export const handleDeleteMemory = async (req, res, next) => {
  try {
    const result = await CommunicationCoachService.deleteMemory(req.user.uid, req.params.memoryId);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

export const handleClearMemories = async (req, res, next) => {
  try {
    const result = await CommunicationCoachService.clearMemories(req.user.uid);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

export const handleUpdateVoiceSettings = async (req, res, next) => {
  try {
    const profile = await CommunicationCoachService.updateVoiceSettings(req.user.uid, req.body);
    return res.status(200).json({ success: true, data: { profile } });
  } catch (err) {
    return next(err);
  }
};

export const handleVoiceSynthesize = async (req, res) => {
  const { text, personaId = 'ananya' } = req.body;
  if (!env.ELEVENLABS_API_KEY) {
    return res.status(200).json({ success: true, data: { fallback: 'browser' } });
  }
  try {
    const audioBuffer = await elevenlabsVoiceService.synthesizeSpeech({ text, personaId });
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(audioBuffer);
  } catch {
    return res.status(200).json({ success: true, data: { fallback: 'browser' } });
  }
};

export const handleGetPracticeScripts = async (req, res, next) => {
  try {
    const { difficulty, category, limit } = req.query || {};
    const scripts = getPracticeScripts({
      difficulty: difficulty ? String(difficulty) : 'Beginner',
      category: category ? String(category) : 'pronunciation_shadowing',
      limit: limit ? Math.min(20, Math.max(1, Number(limit))) : 6,
    });
    return res.status(200).json({ success: true, data: { scripts } });
  } catch (err) {
    return next(err);
  }
};

export const handleSpeakingAssessment = async (req, res, next) => {
  try {
    const { targetScript = '', spokenTranscript = '' } = req.body || {};
    if (!String(targetScript).trim() || !String(spokenTranscript).trim()) {
      return res.status(400).json({
        success: false,
        error: { message: 'targetScript and spokenTranscript are required.' },
      });
    }
    const assessment = evaluateSpeakingAttempt({ targetScript, spokenTranscript });
    return res.status(200).json({ success: true, data: assessment });
  } catch (err) {
    return next(err);
  }
};
