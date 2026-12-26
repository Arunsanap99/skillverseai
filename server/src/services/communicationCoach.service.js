import crypto from 'crypto';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { db, isFirebaseInitialized } from '../config/firebase.js';
import { PROFICIENCY_LEVELS } from '../validators/communicationCoach.validator.js';
import { retrieveCoachExamples } from './communicationCoachRetrieval.service.js';

const memoryChats = new Map(); // uid -> Map<sessionId, session>
const memoryFacts = new Map(); // uid -> Map<memoryId, memory>
const memoryProfiles = new Map(); // uid -> profile
const hydratedProfiles = new Set();
const hydratedMemories = new Set();
const hydratedSessions = new Set();

let firestoreCooldownUntil = 0;
let groqCooldownUntil = 0;
const deadGeminiModels = new Set();

function canUseFirestore() {
  return Boolean(isFirebaseInitialized && db && Date.now() >= firestoreCooldownUntil);
}

function handleFirestoreError(err, uid, label) {
  const msg = String(err?.message || '');
  if (/RESOURCE_EXHAUSTED|UNAVAILABLE|DEADLINE_EXCEEDED|ENOTFOUND|ECONNREFUSED/i.test(msg)) {
    firestoreCooldownUntil = Date.now() + 5 * 60 * 1000;
  }
  logger.warn({ err: msg, uid }, `[CommunicationCoach] ${label}`);
}

function withTimeout(promise, ms = 1800) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('DEADLINE_EXCEEDED: Firestore timeout')), ms)),
  ]);
}

const DEFAULT_VOICE_SETTINGS = {
  playbackRate: 1.0,
  preferIndianEnglish: true,
  autoSpeak: true,
  voicePersona: 'ananya',
};

const DEFAULT_PROFILE = () => ({
  proficiencyLevel: 'Beginner',
  levelIndex: 0,
  totalTurns: 0,
  correctTurns: 0,
  streakScore: 0,
  mistakeStats: {},
  voiceSettings: { ...DEFAULT_VOICE_SETTINGS },
  updatedAt: new Date().toISOString(),
});

const getUserChatMap = (uid) => {
  if (!memoryChats.has(uid)) memoryChats.set(uid, new Map());
  return memoryChats.get(uid);
};

const getUserMemoryMap = (uid) => {
  if (!memoryFacts.has(uid)) memoryFacts.set(uid, new Map());
  return memoryFacts.get(uid);
};

const EMOTION_VOICE_PROFILE = {
  happy: { pitch: 1.1, rate: 1.04 },
  excited: { pitch: 1.15, rate: 1.08 },
  sad: { pitch: 0.92, rate: 0.9 },
  tired: { pitch: 0.9, rate: 0.88 },
  confused: { pitch: 1.02, rate: 0.93 },
  warm: { pitch: 1.04, rate: 0.98 },
  encouraging: { pitch: 1.08, rate: 1.02 },
  curious: { pitch: 1.08, rate: 1.0 },
  empathetic: { pitch: 0.95, rate: 0.92 },
  celebratory: { pitch: 1.14, rate: 1.06 },
  calm: { pitch: 0.96, rate: 0.94 },
};

function isDetailedRequest(message = '') {
  return /\b(explain|detail|why|grammar rule|difference between|how does|how do i|examples|hindi)\b/i.test(
    String(message)
  );
}

function computeDiffOps(original, corrected) {
  const origTokens = String(original || '').trim().split(/\s+/).filter(Boolean);
  const corrTokens = String(corrected || '').trim().split(/\s+/).filter(Boolean);
  const m = origTokens.length;
  const n = corrTokens.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (origTokens[i - 1] === corrTokens[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;
      else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  const ops = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && origTokens[i - 1] === corrTokens[j - 1]) {
      ops.push({ op: 'keep', text: origTokens[i - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      ops.push({ op: 'insert', text: corrTokens[j - 1] });
      j--;
    } else {
      ops.push({ op: 'delete', text: origTokens[i - 1] });
      i--;
    }
  }
  return ops.reverse();
}

function enforceConversationalConstraints({ reply, followUpQuestion = '', message = '' }) {
  let clean = String(reply || '')
    .replace(/\b(thanks for sharing that[!.,]?|can you elaborate\??|what's one detail[^?!.]*[?!.]?)\s*/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!clean) clean = 'Got it! How did that go?';
  if (isDetailedRequest(message)) {
    return { reply: clean, followUpQuestion: followUpQuestion || '' };
  }

  // Split into sentences and enforce 1 reaction + at most 1 short question (8-25 words total)
  const parts = clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [clean];
  const statements = [];
  const questions = [];
  for (const p of parts) {
    const trimmed = p.trim();
    if (!trimmed) continue;
    if (trimmed.endsWith('?')) questions.push(trimmed);
    else statements.push(trimmed);
  }
  if (questions.length === 0 && followUpQuestion && followUpQuestion.trim()) {
    const q = followUpQuestion.trim();
    questions.push(q.endsWith('?') ? q : `${q}?`);
  }

  const chosenReaction = statements[0] || '';
  const chosenQuestion = questions[0] || '';
  let combined = [chosenReaction, chosenQuestion].filter(Boolean).join(' ').trim();

  // If still > 26 words, keep the question intact and shorten reaction
  const words = combined.split(/\s+/);
  if (words.length > 26 && chosenQuestion) {
    const qWords = chosenQuestion.split(/\s+/);
    if (qWords.length <= 14) {
      const shortReaction = chosenReaction ? chosenReaction.split(/\s+/).slice(0, 10).join(' ').replace(/[,;:-]+$/, '') + '!' : '';
      combined = [shortReaction, chosenQuestion].filter(Boolean).join(' ').trim();
    } else {
      combined = qWords.slice(0, 12).join(' ') + '?';
    }
  }

  return {
    reply: combined || 'Sure! How was your day?',
    followUpQuestion: chosenQuestion,
  };
}

function applyDeterministicGrammarRules(original, history = []) {
  let corrected = String(original || '').trim();
  const categories = new Set();
  const prevAssistant = [...history].reverse().find((h) => h.role === 'assistant')?.content?.toLowerCase() || '';

  const rules = [
    [/\btoday\s+i\s+wake\s+up\b/gi, 'Today I woke up', 'tense'],
    [/\bmy\s+(mother|mom|father|dad|sister|brother)\s+make\s+(it|that|this|breakfast|dinner|lunch)\b/gi, 'my $1 made $2', 'tense'],
    [/\bi\s+am\s+go\b/gi, 'I am going', 'tense'],
    [/\bi\s+is\b/gi, 'I am', 'subject-verb'],
    [/\bhe\s+go\b/gi, 'he goes', 'subject-verb'],
    [/\bshe\s+go\b/gi, 'she goes', 'subject-verb'],
    [/\bi\s+goed\b/gi, 'I went', 'tense'],
    [/\byesterday\s+i\s+go\b/gi, 'yesterday I went', 'tense'],
    [/\bi\s+didn['’]?t\s+went\b/gi, "I didn't go", 'tense'],
    [/\bi\s+didn['’]?t\s+ate\b/gi, "I didn't eat", 'tense'],
    [/\bi\s+have\s+20\s+years\b/gi, 'I am 20 years old', 'other'],
    [/\b[Mm]yself\s+([A-Z][a-z]+)\b/g, 'My name is $1', 'other'],
    [/\brevert\s+back\b/gi, 'reply', 'other'],
    [/\btoday\s+morning\b/gi, 'this morning', 'other'],
    [/\byesterday\s+night\b/gi, 'last night', 'other'],
    [/\bcope\s+up\s+with\b/gi, 'cope with', 'preposition'],
    [/\bone\s+of\s+my\s+friend\b/gi, 'one of my friends', 'subject-verb'],
    [/\bcousin\s+(brother|sister)\b/gi, 'cousin', 'other'],
    [/\bin\s+the\s+morning\s+i\s+woke\s+up\s+at\b/gi, 'in the morning, I wake up at', 'tense'],
    [/\bmore\s+better\b/gi, 'much better', 'other'],
    [/\ba\s+apple\b/gi, 'an apple', 'article'],
    [/\ba\s+engineer\b/gi, 'an engineer', 'article'],
    [/\bi\s+very\s+like\b/gi, 'I really like', 'word-order'],
    [/\bdiscuss(ed|ing)?\s+about\b/gi, 'discuss$1', 'preposition'],
    [/\bexplain\s+me\b/gi, 'explain to me', 'preposition'],
  ];

  for (const [pattern, replacement, cat] of rules) {
    if (pattern.test(corrected)) {
      corrected = corrected.replace(pattern, replacement);
      categories.add(cat);
    }
  }

  if (
    (/\b(did you|breakfast|lunch|dinner|eat|had)\b/i.test(prevAssistant) || /^(yes|no),?\s+i\s+eat\b/i.test(corrected)) &&
    /\bi\s+eat\b/i.test(corrected) &&
    !/\bevery\s+day|usually|always\b/i.test(corrected)
  ) {
    corrected = corrected.replace(/\bi\s+eat\b/gi, 'I ate');
    categories.add('tense');
  }

  const hasMistakes = corrected.toLowerCase() !== String(original || '').trim().toLowerCase();
  return {
    hasMistakes,
    correctedText: hasMistakes ? corrected : String(original || '').trim(),
    mistakeCategories: Array.from(categories),
  };
}

/**
 * Deterministic fallback grammar & conversation generator when external LLM keys are unavailable.
 */
function deterministicCoachTurn({ message, proficiencyLevel, topic, history = [] }) {
  const original = String(message || '').trim();
  const prevAssistant = [...history].reverse().find((h) => h.role === 'assistant')?.content?.toLowerCase() || '';
  const { hasMistakes, correctedText: finalCorrected, mistakeCategories } = applyDeterministicGrammarRules(
    original,
    history
  );
  const lower = original.toLowerCase();

  let reply = '';
  let emotion = 'warm';

  if (/\b(let'?s|can we)\s+talk\s+about\s+daily\s+conversation\b/i.test(lower) || lower === 'daily conversation') {
    reply = 'Sure! How was your day?';
    emotion = 'warm';
  } else if (lower.includes('hindi')) {
    reply = 'Bilkul! Main Hindi mein samjha sakta hoon. Kaunsa sentence ya rule samajhna hai?';
    emotion = 'helpful';
  } else if (lower.includes('tired') || lower.includes('exhausted') || lower.includes('sleepy')) {
    reply = "Sounds like a long day! Did you get time to rest?";
    emotion = 'tired';
  } else if (lower.includes('sad') || lower.includes('upset') || lower.includes('down') || lower.includes('stress')) {
    reply = "I hear you, rough days happen. Want to talk about what happened?";
    emotion = 'sad';
  } else if (lower.includes('confused') || lower.includes("don't understand")) {
    reply = "No worries at all! Which part feels unclear right now?";
    emotion = 'confused';
  } else if (lower.includes('excited') || lower.includes('amazing') || lower.includes('won') || lower.includes('selected')) {
    reply = "That's awesome news! What are you most excited about?";
    emotion = 'excited';
  } else if (/\b(wake up|woke up|morning)\b/i.test(lower)) {
    reply = 'Nice! Did you have breakfast?';
    emotion = 'warm';
  } else if (/\b(mother|mom|father|dad|sister|brother|friend)\s+(made|make|cooked|cook)\b/i.test(lower)) {
    reply = "That's lovely! Does she make it often?";
    emotion = 'warm';
  } else if (/\b(breakfast|poha|idli|dosa|paratha|tea|chai|coffee|lunch|dinner|eat|ate)\b/i.test(lower)) {
    reply = prevAssistant.includes('breakfast')
      ? 'Sounds good! Did you make it yourself?'
      : 'Nice choice! What else did you have today?';
    emotion = 'warm';
  } else if (/\b(gym|workout|exercise|run|walk)\b/i.test(lower)) {
    reply = 'Great energy! How long did you work out?';
    emotion = 'happy';
  } else if (/\b(college|class|lecture|exam|study)\b/i.test(lower)) {
    reply = 'Got it! Which class or topic was best today?';
    emotion = 'curious';
  } else if (/\b(friend|friends|hangout|movie)\b/i.test(lower)) {
    reply = 'Sounds fun! What did you all do together?';
    emotion = 'happy';
  } else if (/\b(shopping|bought|market|mall)\b/i.test(lower)) {
    reply = 'Nice! What did you end up buying?';
    emotion = 'curious';
  } else if (/\b(weekend|saturday|sunday|plan|plans)\b/i.test(lower)) {
    reply = 'Sounds fun! Are you going out with friends?';
    emotion = 'curious';
  } else if (/\b(interview|job|work|office|company)\b/i.test(lower)) {
    reply =
      proficiencyLevel === 'Beginner'
        ? 'Good luck with that! What job role do you want?'
        : 'Great focus! Which part of the interview feels toughest?';
    emotion = 'encouraging';
  } else if (history.length === 0 && topic) {
    reply = `Sure! Let's talk about ${topic.toLowerCase()}. How is your day going so far?`;
    emotion = 'warm';
  } else {
    const fallbacks = [
      'Got it! What did you do next?',
      'Nice! How did that go for you?',
      'I see! What are your plans for tonight?',
    ];
    reply = fallbacks[history.length % fallbacks.length];
    emotion = 'curious';
  }

  const finalEmotion = EMOTION_VOICE_PROFILE[emotion] ? emotion : 'warm';
  const voiceProfile = EMOTION_VOICE_PROFILE[finalEmotion];
  return {
    grammar: {
      hasMistakes,
      originalText: original,
      correctedText: finalCorrected,
      explanation: hasMistakes ? 'Small tense or phrasing fix for natural English.' : '',
      mistakeCategories,
      diffOps: computeDiffOps(original, finalCorrected),
    },
    reply,
    followUpQuestion: reply.match(/[^.!?]*\?/)?.[0]?.trim() || '',
    emotion: finalEmotion,
    voiceProfile,
    extractedMemories: [],
  };
}

/**
 * Call Gemini REST API for structured conversational response + grammar analysis.
 */
async function callGeminiCoach({ message, history, proficiencyLevel, memories, topic, explainGrammar }) {
  const apiKey = env.GEMINI_API_KEY || env.AI_API_KEY;
  if (!apiKey && !env.GROQ_API_KEY) return null;

  const memoryBlock =
    memories.length > 0
      ? `Saved user context:\n${memories.slice(0, 8).map((m) => `- ${m.fact}`).join('\n')}`
      : 'No prior saved user context yet.';

  const levelGuidance = {
    Beginner: 'Use very simple, short everyday sentences (A1-A2). Warm, patient, encouraging.',
    Elementary: 'Use clear, natural everyday English with simple connectors (A2-B1).',
    Intermediate: 'Use natural conversational English with common idioms and follow-ups (B1-B2).',
    'Upper Intermediate': 'Use fluent, nuanced everyday and professional English (B2).',
    Advanced: 'Use rich, natural, expressive English with subtle phrasing and deeper follow-ups (C1-C2).',
  }[proficiencyLevel] || 'Use simple, natural everyday English.';

  const retrieved = retrieveCoachExamples({ message, proficiencyLevel, topic, limit: 3 });
  const fewShotBlock =
    retrieved.length > 0
      ? `\nREFERENCE CONVERSATION EXAMPLES (match this natural tone, minimal correction style, and single contextual follow-up):\n${retrieved
          .map(
            (ex, i) =>
              `Example ${i + 1} [${ex.difficulty} | ${ex.category}]:\nUser: "${ex.userMessage}"\nGrammar hasMistakes=${ex.grammar.hasMistakes}, correctedText="${ex.grammar.correctedText}"\nAI (${ex.emotion}): "${ex.assistantReply}"`
          )
          .join('\n\n')}`
      : '';

  const systemInstruction = `You are SkillVerse Speak, a confident, warm, human-like Indian English Speaking Companion.
Be genuinely conversational, concise (2-3 sentences max), and context-aware—never robotic, never repetitive, never give forced greetings, and NEVER use cliché AI openers like "Thanks for sharing that!" or "I understand how you feel."

USER LEVEL: ${proficiencyLevel}
STYLE GUIDANCE: ${levelGuidance}
${topic ? `CURRENT TOPIC: ${topic}` : ''}
${memoryBlock}${fewShotBlock}

TRAINING RULES:
1. GRAMMAR & NATURAL PHRASING CHECK:
   - Inspect the user's exact message ("${message.replace(/"/g, '\\"')}").
   - Catch genuine tense, subject-verb, article, preposition, word-order mistakes, and common Indian English traps ("myself X" -> "My name is X", "revert back" -> "reply", "discuss about" -> "discuss", "explain me" -> "explain to me", "today morning" -> "this morning", "cope up with" -> "cope with").
   - Do NOT over-correct natural Indian nouns/names (e.g., chai, poha, hostel, PG, TCS) or already-natural sentences.
   - If the sentence is grammatically fine, set "hasMistakes": false and "correctedText" equal to the original message.
   - Keep "explanation" crisp (under 18 words); use Hindi ONLY if the user explicitly asks for Hindi.
2. NATURAL CONVERSATION REPLY:
   - Keep everyday replies to 1-2 short sentences (8-25 words total) unless the user explicitly asks for a detailed explanation.
   - Ask ONLY ONE short, natural follow-up question (5-12 words) directly connected to what the user just said (waking up, breakfast, college, gym, friends, lunch, shopping, dinner, weekend, work).
   - Never repeat questions from conversation history.
   - If the user says "Let's talk about daily conversation", reply simply like "Sure! How was your day?" or "Great! What did you do this morning?".
   - Gradually adapt vocabulary and sentence complexity to match ${proficiencyLevel}.
3. EMOTION & VOICE ADAPTATION:
   - Recognize the user's emotional state (happiness, excitement, sadness, tiredness, confusion, etc.) and choose the matching emotion for your reply:
     "happy" | "excited" | "sad" | "tired" | "confused" | "warm" | "encouraging" | "curious" | "empathetic" | "celebratory" | "calm"
4. MEMORY UPDATES:
   - If the user shares personal context, interests, goals, or preferences, extract up to 1-2 concise facts in "extractedMemories". Otherwise return [].

Respond ONLY with valid JSON matching this exact schema:
{
  "grammar": {
    "hasMistakes": boolean,
    "correctedText": string,
    "explanation": string,
    "mistakeCategories": string[]
  },
  "reply": string,
  "followUpQuestion": string,
  "emotion": "happy" | "excited" | "sad" | "tired" | "confused" | "warm" | "encouraging" | "curious" | "empathetic" | "celebratory" | "calm",
  "extractedMemories": string[]
}`;

  const contents = [
    ...history.slice(-10).map((h) => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content }],
    })),
    { role: 'user', parts: [{ text: message }] },
  ];

function normalizeModelOutput(parsed, message, history = []) {
  if (!parsed || typeof parsed.reply !== 'string') return null;
  let hasMistakes =
    Boolean(parsed.grammar?.hasMistakes) &&
    String(parsed.grammar?.correctedText || '').trim().toLowerCase() !== message.trim().toLowerCase();
  const emotion = EMOTION_VOICE_PROFILE[parsed.emotion] ? parsed.emotion : 'warm';
  let finalCorrected = hasMistakes ? String(parsed.grammar?.correctedText || message).trim() : message;
  let mistakeCategories = Array.isArray(parsed.grammar?.mistakeCategories)
    ? parsed.grammar.mistakeCategories.slice(0, 4)
    : [];

  // Safety net for unambiguous Indian-English grammar traps if LLM missed them
  if (!hasMistakes) {
    const det = applyDeterministicGrammarRules(message, history);
    if (det.hasMistakes) {
      hasMistakes = true;
      finalCorrected = det.correctedText;
      mistakeCategories = det.mistakeCategories;
    }
  }

  const constrained = enforceConversationalConstraints({
    reply: parsed.reply,
    followUpQuestion: parsed.followUpQuestion || '',
    message,
  });
  return {
    grammar: {
      hasMistakes,
      originalText: message,
      correctedText: finalCorrected,
      explanation: hasMistakes ? String(parsed.grammar?.explanation || '').trim() : '',
      mistakeCategories,
      diffOps: computeDiffOps(message, finalCorrected),
    },
    reply: constrained.reply,
    followUpQuestion: constrained.followUpQuestion,
    emotion,
    voiceProfile: EMOTION_VOICE_PROFILE[emotion],
    extractedMemories: Array.isArray(parsed.extractedMemories)
      ? parsed.extractedMemories.map((s) => String(s).trim()).filter(Boolean).slice(0, 2)
      : [],
  };
}

  const configuredGemini = process.env.GEMINI_MODEL || process.env.GEMINI_STUDY_MODEL || '';
  const models = Array.from(
    new Set([configuredGemini, 'gemini-2.5-flash', 'gemini-2.0-flash'].filter(Boolean))
  ).filter((m) => !deadGeminiModels.has(m));
  if (apiKey && models.length > 0) {
    for (const model of models) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(4500),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents,
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 450,
              responseMimeType: 'application/json',
            },
          }),
        });
        if (!res.ok) {
          if (res.status === 404 || res.status === 403 || res.status === 401) {
            deadGeminiModels.add(model);
          }
          logger.warn({ status: res.status, model }, '[CommunicationCoach] Gemini non-200 response');
          continue;
        }
        const json = await res.json();
        const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) continue;
        const normalized = normalizeModelOutput(JSON.parse(rawText), message, history);
        if (normalized) return normalized;
      } catch (err) {
        logger.warn({ err: err.message, model }, '[CommunicationCoach] Gemini call failed, trying fallback');
      }
    }
  }

  // Fallback to Groq when Gemini is unavailable or rate-limited
  if (env.GROQ_API_KEY && Date.now() >= groqCooldownUntil) {
    try {
      const groqUrl = `${env.GROQ_API_BASE_URL || 'https://api.groq.com/openai/v1'}/chat/completions`;
      const res = await fetch(groqUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(5000),
        body: JSON.stringify({
          model: env.GROQ_MODEL || 'llama-3.3-70b-versatile',
          temperature: 0.7,
          max_tokens: 450,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemInstruction },
            ...history.slice(-10).map((h) => ({
              role: h.role === 'assistant' ? 'assistant' : 'user',
              content: h.content,
            })),
            { role: 'user', content: message },
          ],
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const rawText = json?.choices?.[0]?.message?.content;
        if (rawText) {
          const normalized = normalizeModelOutput(JSON.parse(rawText), message, history);
          if (normalized) return normalized;
        }
      } else {
        if (res.status === 429) groqCooldownUntil = Date.now() + 15000;
        logger.warn({ status: res.status }, '[CommunicationCoach] Groq fallback non-200 response');
      }
    } catch (err) {
      logger.warn({ err: err.message }, '[CommunicationCoach] Groq fallback failed');
    }
  }

  return null;
}

export class CommunicationCoachService {
  static async getProfile(uid) {
    const cached = memoryProfiles.get(uid);
    if (hydratedProfiles.has(uid) || !canUseFirestore()) {
      if (!cached) {
        const fresh = DEFAULT_PROFILE();
        memoryProfiles.set(uid, fresh);
        return fresh;
      }
      return cached;
    }

    try {
      const doc = await withTimeout(
        db.collection('users').doc(uid).collection('communicationProfile').doc('state').get()
      );
      hydratedProfiles.add(uid);
      if (doc.exists) {
        const data = { ...DEFAULT_PROFILE(), ...doc.data() };
        memoryProfiles.set(uid, data);
        return data;
      }
      const fresh = cached || DEFAULT_PROFILE();
      memoryProfiles.set(uid, fresh);
      return fresh;
    } catch (err) {
      handleFirestoreError(err, uid, 'Failed to read profile, using memory');
      return cached || DEFAULT_PROFILE();
    }
  }

  static async saveProfile(uid, profile) {
    const next = { ...DEFAULT_PROFILE(), ...profile, updatedAt: new Date().toISOString() };
    memoryProfiles.set(uid, next);
    hydratedProfiles.add(uid);
    if (canUseFirestore()) {
      withTimeout(
        db.collection('users').doc(uid).collection('communicationProfile').doc('state').set(next, { merge: true }),
        3000
      ).catch((err) => handleFirestoreError(err, uid, 'Failed to persist profile'));
    }
    return next;
  }

  static async updateVoiceSettings(uid, patch) {
    const profile = await this.getProfile(uid);
    const updated = {
      ...profile,
      voiceSettings: { ...DEFAULT_VOICE_SETTINGS, ...(profile.voiceSettings || {}), ...patch },
    };
    return this.saveProfile(uid, updated);
  }

  static async listMemories(uid) {
    const memMap = getUserMemoryMap(uid);
    if (!hydratedMemories.has(uid) && canUseFirestore()) {
      try {
        const snap = await withTimeout(
          db
            .collection('users')
            .doc(uid)
            .collection('communicationMemories')
            .orderBy('createdAt', 'desc')
            .limit(50)
            .get()
        );
        hydratedMemories.add(uid);
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        memMap.clear();
        for (const item of items) memMap.set(item.id, item);
        return items;
      } catch (err) {
        handleFirestoreError(err, uid, 'Failed to list memories');
      }
    }
    return Array.from(memMap.values()).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }

  static async addMemory(uid, { fact, category = 'personal' }) {
    const cleanFact = String(fact || '').trim();
    if (!cleanFact) return null;
    const existing = await this.listMemories(uid);
    const dup = existing.find((m) => m.fact.toLowerCase() === cleanFact.toLowerCase());
    if (dup) return dup;

    const id = `mem_${crypto.randomBytes(6).toString('hex')}`;
    const record = {
      id,
      fact: cleanFact,
      category,
      createdAt: new Date().toISOString(),
    };
    getUserMemoryMap(uid).set(id, record);
    hydratedMemories.add(uid);
    if (canUseFirestore()) {
      withTimeout(
        db.collection('users').doc(uid).collection('communicationMemories').doc(id).set(record),
        3000
      ).catch((err) => handleFirestoreError(err, uid, 'Failed to save memory'));
    }
    return record;
  }

  static async deleteMemory(uid, memoryId) {
    getUserMemoryMap(uid).delete(memoryId);
    if (canUseFirestore()) {
      withTimeout(
        db.collection('users').doc(uid).collection('communicationMemories').doc(memoryId).delete(),
        3000
      ).catch((err) => handleFirestoreError(err, uid, 'Failed to delete memory'));
    }
    return { deleted: true, id: memoryId };
  }

  static async clearMemories(uid) {
    getUserMemoryMap(uid).clear();
    if (canUseFirestore()) {
      try {
        const snap = await withTimeout(db.collection('users').doc(uid).collection('communicationMemories').get());
        const batch = db.batch();
        snap.docs.forEach((d) => batch.delete(d.ref));
        await withTimeout(batch.commit(), 3000);
      } catch (err) {
        handleFirestoreError(err, uid, 'Failed to clear memories');
      }
    }
    return { cleared: true };
  }

  static async listSessions(uid) {
    const chatMap = getUserChatMap(uid);
    if (!hydratedSessions.has(uid) && canUseFirestore()) {
      try {
        const snap = await withTimeout(
          db
            .collection('users')
            .doc(uid)
            .collection('communicationChats')
            .orderBy('updatedAt', 'desc')
            .limit(30)
            .get()
        );
        hydratedSessions.add(uid);
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        // Merge with in-memory sessions so freshly created chats that are still
        // flushing to Firestore are not dropped.
        for (const item of items) chatMap.set(item.id, item);
        return Array.from(chatMap.values()).sort((a, b) =>
          String(b.updatedAt).localeCompare(String(a.updatedAt))
        );
      } catch (err) {
        handleFirestoreError(err, uid, 'Failed to list sessions');
      }
    }
    return Array.from(chatMap.values()).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  }

  static async getSession(uid, sessionId) {
    const chatMap = getUserChatMap(uid);
    if (chatMap.has(sessionId)) return chatMap.get(sessionId);
    if (canUseFirestore()) {
      try {
        const doc = await withTimeout(
          db.collection('users').doc(uid).collection('communicationChats').doc(sessionId).get()
        );
        if (doc.exists) {
          const data = { id: doc.id, ...doc.data() };
          chatMap.set(sessionId, data);
          return data;
        }
      } catch (err) {
        handleFirestoreError(err, uid, 'Failed to read session');
      }
    }
    return chatMap.get(sessionId) || null;
  }

  static async deleteSession(uid, sessionId) {
    getUserChatMap(uid).delete(sessionId);
    if (canUseFirestore()) {
      withTimeout(
        db.collection('users').doc(uid).collection('communicationChats').doc(sessionId).delete(),
        3000
      ).catch((err) => handleFirestoreError(err, uid, 'Failed to delete session'));
    }
    return { deleted: true, id: sessionId };
  }

  static async saveSessionMessages(uid, { sessionId, topic, userMessage, assistantMessage }) {
    const existing = await this.getSession(uid, sessionId);
    const now = new Date().toISOString();
    const prevMessages = Array.isArray(existing?.messages) ? existing.messages : [];
    const nextMessages = [...prevMessages, userMessage, assistantMessage].slice(-80);
    const title =
      existing?.title ||
      (topic ? `${topic}` : userMessage.content.slice(0, 48) + (userMessage.content.length > 48 ? '...' : ''));

    const sessionDoc = {
      id: sessionId,
      title,
      topic: topic || existing?.topic || 'Daily Conversation',
      messageCount: nextMessages.length,
      lastMessage: assistantMessage.content.slice(0, 120),
      messages: nextMessages,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    getUserChatMap(uid).set(sessionId, sessionDoc);
    if (canUseFirestore()) {
      withTimeout(
        db.collection('users').doc(uid).collection('communicationChats').doc(sessionId).set(sessionDoc, { merge: true }),
        3000
      ).catch((err) => handleFirestoreError(err, uid, 'Failed to save chat session'));
    }
    return sessionDoc;
  }

  static async analyzeGrammarOnly({ text, proficiencyLevel = 'Intermediate' }) {
    const aiResult = await callGeminiCoach({
      message: text,
      history: [],
      proficiencyLevel,
      memories: [],
      topic: '',
      explainGrammar: true,
    });
    if (aiResult) return aiResult.grammar;
    return deterministicCoachTurn({ message: text, proficiencyLevel }).grammar;
  }

  static async processChatTurn(uid, { sessionId, message, topic, history = [], explainGrammar = false }) {
    const sid = sessionId || `comm_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const [profile, memories] = await Promise.all([this.getProfile(uid), this.listMemories(uid)]);

    const aiResult =
      (await callGeminiCoach({
        message,
        history,
        proficiencyLevel: profile.proficiencyLevel || 'Beginner',
        memories,
        topic,
        explainGrammar,
      })) ||
      deterministicCoachTurn({
        message,
        proficiencyLevel: profile.proficiencyLevel || 'Beginner',
        topic,
        history,
      });

    // Adaptive proficiency update
    const totalTurns = Number(profile.totalTurns || 0) + 1;
    const isCorrect = !aiResult.grammar.hasMistakes;
    const correctTurns = Number(profile.correctTurns || 0) + (isCorrect ? 1 : 0);
    const streakScore = isCorrect ? Number(profile.streakScore || 0) + 1 : 0;

    const mistakeStats = { ...(profile.mistakeStats || {}) };
    for (const cat of aiResult.grammar.mistakeCategories || []) {
      mistakeStats[cat] = Number(mistakeStats[cat] || 0) + 1;
    }

    // Advance level when accuracy & turn thresholds are reached
    let levelIndex = PROFICIENCY_LEVELS.indexOf(profile.proficiencyLevel);
    if (levelIndex < 0) levelIndex = 0;
    const accuracy = totalTurns > 0 ? correctTurns / totalTurns : 0;
    if (totalTurns >= 6 && accuracy >= 0.72 && streakScore >= 2 && levelIndex < PROFICIENCY_LEVELS.length - 1) {
      if (totalTurns % 5 === 0) levelIndex += 1;
    }

    const updatedProfile = await this.saveProfile(uid, {
      ...profile,
      proficiencyLevel: PROFICIENCY_LEVELS[levelIndex],
      levelIndex,
      totalTurns,
      correctTurns,
      streakScore,
      mistakeStats,
    });

    // Save extracted memories
    const savedMemories = [];
    for (const fact of aiResult.extractedMemories || []) {
      const m = await this.addMemory(uid, { fact, category: 'personal' });
      if (m) savedMemories.push(m);
    }

    const now = new Date().toISOString();
    const userMsgRecord = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: message,
      grammar: aiResult.grammar,
      createdAt: now,
    };
    const aiMsgRecord = {
      id: `a_${Date.now() + 1}`,
      role: 'assistant',
      content: aiResult.reply,
      emotion: aiResult.emotion || 'warm',
      voiceProfile: aiResult.voiceProfile || EMOTION_VOICE_PROFILE.warm,
      createdAt: now,
    };

    const session = await this.saveSessionMessages(uid, {
      sessionId: sid,
      topic,
      userMessage: userMsgRecord,
      assistantMessage: aiMsgRecord,
    });

    return {
      sessionId: sid,
      sessionTitle: session.title,
      userMessage: userMsgRecord,
      assistantMessage: aiMsgRecord,
      profile: updatedProfile,
      savedMemories,
    };
  }
}
