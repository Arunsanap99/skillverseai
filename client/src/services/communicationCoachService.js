import api from './api';

/**
 * SkillVerse AI — Communication Coach Service
 *
 * Provides real-time speech analytics, scenario-based interview question banks,
 * filler-word detection algorithms, vocabulary enhancements, and session history persistence.
 */

export const PRACTICE_CATEGORIES = [
  { id: 'all', label: 'All Scenarios' },
  { id: 'hr_behavioral', label: 'HR & Behavioral', icon: 'Users' },
  { id: 'technical_pitch', label: 'Technical & Architecture', icon: 'Code2' },
  { id: 'leadership', label: 'Leadership & Conflict', icon: 'Award' },
  { id: 'intro', label: 'Elevator Pitches', icon: 'Sparkles' },
];

export const PRACTICE_PROMPTS = [
  {
    id: 'prompt-1',
    category: 'intro',
    title: 'Tell Me About Yourself',
    difficulty: 'Foundational',
    timeLimit: 120, // seconds
    context: 'The universal opening question in tech campus drives and FAANG screenings.',
    promptText: 'Walk me through your background, your technical core competencies, and what drove you to software engineering.',
    keyPointsToCover: [
      'Brief academic foundation & technical trajectory',
      'Key engineering projects & technologies mastered',
      'Recent achievement or internship milestone',
      'Why you are enthusiastic about this specific role',
    ],
    idealModelAnswer:
      "I am a final-year Computer Science engineer passionate about building scalable distributed systems and resilient web applications. Over the past three years, I've developed deep proficiency in TypeScript, React, and Node.js, and solved over 300 algorithmic challenges. Most recently, I architected an AI-powered study platform with real-time vector embeddings and sub-200ms query latency. I'm excited about this opportunity because your team works at the intersection of high concurrency and distributed infrastructure, where I can contribute and expand my engineering depth.",
  },
  {
    id: 'prompt-2',
    category: 'technical_pitch',
    title: 'Explain Your Most Challenging Project',
    difficulty: 'Advanced',
    timeLimit: 180,
    context: 'Tests your ability to communicate complex architecture and technical tradeoffs clearly to senior engineers.',
    promptText: 'Describe the most complex software system or project you built. What was the architecture, what bottleneck did you encounter, and how did you resolve it?',
    keyPointsToCover: [
      'High-level architectural topology & tech stack',
      'The specific bottleneck or failure state faced',
      'Deterministic tradeoff decisions considered',
      'Quantifiable outcome & performance improvement',
    ],
    idealModelAnswer:
      'In my distributed caching project, the primary challenge was cache stampede during sudden traffic bursts. I designed a tiered caching layer utilizing Redis and in-memory LRU buffers. When evaluating concurrency solutions, I implemented probabilistic early expiration coupled with distributed mutex locking. This prevented backend database saturation, reduced peak query latency by 64%, and sustained 12,000 requests per second with zero cache misses.',
  },
  {
    id: 'prompt-3',
    category: 'hr_behavioral',
    title: 'Handling a Team Disagreement or Deadlock',
    difficulty: 'Intermediate',
    timeLimit: 150,
    context: 'Evaluates emotional intelligence, diplomatic persuasion, and collaboration under delivery pressure.',
    promptText: 'Tell me about a time you had a strong technical disagreement with a team member. How did you handle the impasse and reach consensus?',
    keyPointsToCover: [
      'Neutral context without blaming peers',
      'Focus on objective metrics rather than personal opinions',
      'Constructive compromise or proof-of-concept benchmark',
      'Preservation of team camaraderie and successful delivery',
    ],
    idealModelAnswer:
      'During our hackathon capstone, a teammate and I disagreed on whether to use GraphQL or REST for our mobile client. Instead of debating theoretically, I proposed a 30-minute benchmark comparing payload size and mobile latency over simulated 3G networks. The data clearly demonstrated that GraphQL reduced mobile over-fetching by 45%. We adopted GraphQL with unanimous consensus, documented the tradeoff decisions, and finished second place in the hackathon.',
  },
  {
    id: 'prompt-4',
    category: 'leadership',
    title: 'Overcoming a Critical Bug Under Deadline Pressure',
    difficulty: 'Advanced',
    timeLimit: 150,
    context: 'Tests composure, systematic troubleshooting methodology, and root-cause accountability.',
    promptText: 'Tell me about a production bug or unexpected deployment failure you faced right before a submission or launch. How did you diagnose and mitigate it?',
    keyPointsToCover: [
      'Initial impact assessment and containment',
      'Systematic debugging and telemetry inspection',
      'Rollback or hotfix execution under pressure',
      'Post-mortem root cause analysis & prevention',
    ],
    idealModelAnswer:
      'Two hours prior to our semester demo, our authentication microservice began throwing unhandled 504 gateway timeouts. Rather than panicking, I systematically inspected server logs and database connection pool metrics. I identified an unindexed foreign key in our user permission queries causing connection pool exhaustion. I applied a temporary connection pool throttle, added the compound index, and deployed the hotfix in 25 minutes. We conducted a comprehensive post-mortem and added automated load tests to our CI pipeline.',
  },
  {
    id: 'prompt-5',
    category: 'intro',
    title: 'Why Are You Interested in Our Company?',
    difficulty: 'Foundational',
    timeLimit: 120,
    context: 'Assesses company research, role alignment, and genuine intellectual curiosity.',
    promptText: 'What specifically attracts you to our engineering culture, products, and tech stack over other product companies?',
    keyPointsToCover: [
      'Specific product or engineering challenge they solve',
      'Alignment with personal engineering interests & values',
      'Long-term growth and contribution mindset',
    ],
    idealModelAnswer:
      "I have followed your engineering team's open-source contributions to real-time stream processing and database reliability. What excites me most is your culture of engineering autonomy and deterministic quality standards. I am eager to apply my background in systems design and distributed data structures to help scale your consumer platform, while learning from seasoned staff engineers.",
  },
];

export const VOCABULARY_POWER_WORDS = [
  {
    informal: 'I did a lot of work on',
    elevated: 'I architected and orchestrated',
    category: 'Ownership & Initiative',
    example: 'I architected the database schema and orchestrated cross-service communication.',
  },
  {
    informal: 'We had a big problem with',
    elevated: 'We encountered a critical bottleneck in',
    category: 'Technical Precision',
    example: 'We encountered a critical memory bottleneck in our JSON deserialization pipeline.',
  },
  {
    informal: 'I helped my teammate with',
    elevated: 'I facilitated technical alignment with',
    category: 'Collaboration',
    example: 'I facilitated technical alignment with the frontend team to lock down API contracts.',
  },
  {
    informal: 'It made things faster',
    elevated: 'It achieved a 40% reduction in latency',
    category: 'Quantifiable Impact',
    example: 'Implementing Redis caching achieved a 65% reduction in 99th-percentile response latency.',
  },
  {
    informal: 'I figured out what was wrong',
    elevated: 'I conducted a root-cause telemetry diagnosis',
    category: 'Troubleshooting',
    example: 'I conducted a root-cause telemetry diagnosis and identified connection pool leaks.',
  },
  {
    informal: 'I learned it by myself',
    elevated: 'I demonstrated self-directed technical mastery in',
    category: 'Growth Mindset',
    example: 'I demonstrated self-directed technical mastery in Rust to build our microservice.',
  },
];

const FILLER_WORDS = ['um', 'uh', 'like', 'you know', 'basically', 'actually', 'sort of', 'kind of', 'literally', 'so yeah', 'i mean'];

/**
 * Analyzes spoken transcript for fluency, grammar, filler words, WPM, and STAR structure
 */
export const analyzeSpeechTranscript = ({ transcript = '', prompt = null, durationSeconds = 60 }) => {
  const cleanText = transcript.trim();
  const words = cleanText.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  if (wordCount < 5) {
    return {
      wordCount,
      wpm: 0,
      fillerCount: 0,
      fillerWordsFound: [],
      fluencyScore: 20,
      grammarScore: 30,
      vocabularyScore: 25,
      impactScore: 20,
      overallScore: 24,
      feedback: 'Response was too brief to evaluate accurately. Speak in complete sentences for at least 30-45 seconds.',
      strengths: ['Started speaking'],
      improvements: ['Elaborate with concrete technical examples', 'Structure your thought process into clear phases'],
      elevatedVersion: prompt?.idealModelAnswer || 'Provide a structured, multi-sentence response covering technical tradeoffs.',
    };
  }

  // 1. Calculate WPM (Words Per Minute)
  const durationMinutes = Math.max(0.2, durationSeconds / 60);
  const wpm = Math.round(wordCount / durationMinutes);

  // 2. Filler words analysis
  const lowerText = cleanText.toLowerCase();
  const fillerWordsFound = [];
  let fillerCount = 0;

  FILLER_WORDS.forEach((fw) => {
    const regex = new RegExp(`\\b${fw}\\b`, 'gi');
    const matches = lowerText.match(regex);
    if (matches && matches.length > 0) {
      fillerCount += matches.length;
      fillerWordsFound.push({ word: fw, count: matches.length });
    }
  });

  // 3. Technical & Professional Vocabulary check
  const techKeywords = [
    'architect', 'latency', 'concurrency', 'database', 'benchmark', 'optimize',
    'tradeoff', 'scale', 'microservice', 'distributed', 'consensus', 'cache',
    'algorithm', 'performance', 'orchestrate', 'telemetry', 'pipeline', 'deployment',
    'metrics', 'result', 'implemented', 'designed', 'tested', 'resolved', 'system'
  ];

  let techWordMatches = 0;
  techKeywords.forEach((kw) => {
    if (lowerText.includes(kw)) techWordMatches++;
  });

  // 4. Calculate Scores
  // Fluency score (Pacing: 120-160 WPM is ideal; penalties for excessive fillers)
  let fluencyScore = 85;
  if (wpm < 90) fluencyScore -= 15;
  else if (wpm > 175) fluencyScore -= 10;
  fluencyScore -= Math.min(25, fillerCount * 4);
  fluencyScore = Math.max(35, Math.min(98, fluencyScore));

  // Grammar & Clarity Score
  const sentenceCount = (cleanText.match(/[.!?]+/g) || []).length || 1;
  const avgSentenceLength = wordCount / sentenceCount;
  let grammarScore = 80;
  if (avgSentenceLength > 35) grammarScore -= 10; // Run-on sentences
  if (avgSentenceLength < 6) grammarScore -= 8; // Choppy sentences
  grammarScore = Math.max(40, Math.min(96, grammarScore));

  // Vocabulary Score (Technical density + absence of informal slurs)
  let vocabularyScore = 70 + Math.min(25, techWordMatches * 4);
  if (fillerCount > 3) vocabularyScore -= 10;
  vocabularyScore = Math.max(40, Math.min(99, vocabularyScore));

  // Impact Score (Structure, STAR method alignment, presence of results/metrics)
  let impactScore = 72;
  if (cleanText.match(/\d+%/g) || cleanText.match(/\d+\s*(ms|seconds|users|requests|percent)/gi)) {
    impactScore += 15; // Mentioned quantifiable metrics
  }
  if (lowerText.includes('because') || lowerText.includes('therefore') || lowerText.includes('resulted in')) {
    impactScore += 8;
  }
  impactScore = Math.max(45, Math.min(98, impactScore));

  // Overall Weighted Score
  const overallScore = Math.round(
    fluencyScore * 0.3 + grammarScore * 0.25 + vocabularyScore * 0.25 + impactScore * 0.2
  );

  // 5. Strengths & Improvement Observations
  const strengths = [];
  const improvements = [];

  if (wpm >= 115 && wpm <= 165) {
    strengths.push(`Excellent speaking cadence at ${wpm} WPM (ideal professional standard).`);
  } else if (wpm < 115) {
    improvements.push(`Pacing is slightly slow at ${wpm} WPM. Aim for 120-150 WPM to maintain executive interest.`);
  } else {
    improvements.push(`Pacing is rapid at ${wpm} WPM. Pause deliberately between conceptual ideas.`);
  }

  if (fillerCount === 0) {
    strengths.push('Zero filler words detected! High clarity and composure.');
  } else if (fillerCount <= 2) {
    strengths.push(`Minimal filler word usage (${fillerCount} detected).`);
  } else {
    improvements.push(`Reduce filler words (${fillerCount} detected: ${fillerWordsFound.map((f) => `"${f.word}" (${f.count})`).join(', ')}). Use brief pauses instead.`);
  }

  if (techWordMatches >= 3) {
    strengths.push(`Strong engineering vocabulary demonstrated (${techWordMatches}+ technical terms utilized).`);
  } else {
    improvements.push('Inject more precise engineering terminology (e.g. latency, throughput, bottleneck, architectural tradeoffs).');
  }

  if (cleanText.match(/\d+/g)) {
    strengths.push('Good inclusion of quantitative data and measurable outcomes.');
  } else {
    improvements.push('Incorporate quantifiable metrics (e.g., "reduced latency by 35%", "handled 5,000 active sessions").');
  }

  // 6. Detailed Actionable Feedback
  let feedback = 'Well-structured response with clear technical direction. ';
  if (overallScore >= 85) {
    feedback += 'Your communication reflects strong placement readiness with crisp phrasing and confidence.';
  } else if (overallScore >= 70) {
    feedback += 'Good foundation. Focus on trimming filler words and structuring your points directly around the STAR framework.';
  } else {
    feedback += 'Keep practicing. Speak in full declarative sentences, avoid filler pauses, and back statements with numbers.';
  }

  return {
    wordCount,
    wpm,
    fillerCount,
    fillerWordsFound,
    fluencyScore,
    grammarScore,
    vocabularyScore,
    impactScore,
    overallScore,
    feedback,
    strengths: strengths.slice(0, 3),
    improvements: improvements.slice(0, 3),
    elevatedVersion: prompt?.idealModelAnswer || cleanText,
  };
};

/**
 * Storage helpers for longitudinal communication tracking
 */
const STORAGE_KEY = 'skillverse_communication_sessions_v1';

export const getSavedSessions = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultDemoSessions();
    return JSON.parse(raw);
  } catch {
    return getDefaultDemoSessions();
  }
};

export const saveSessionRecord = (session) => {
  try {
    const existing = getSavedSessions();
    const updated = [session, ...existing.slice(0, 24)];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.warn('Failed to save session record:', err);
    return [];
  }
};

const getDefaultDemoSessions = () => [
  {
    id: 'sess-1',
    title: 'Tell Me About Yourself',
    date: 'Yesterday, 3:45 PM',
    overallScore: 84,
    fluencyScore: 86,
    grammarScore: 88,
    vocabularyScore: 80,
    impactScore: 82,
    wpm: 132,
    fillerCount: 1,
    durationSeconds: 95,
  },
  {
    id: 'sess-2',
    title: 'Explain Your Most Challenging Project',
    date: '3 days ago',
    overallScore: 78,
    fluencyScore: 75,
    grammarScore: 82,
    vocabularyScore: 85,
    impactScore: 72,
    wpm: 110,
    fillerCount: 4,
    durationSeconds: 140,
  },
  {
    id: 'sess-3',
    title: 'Handling a Team Disagreement or Deadlock',
    date: 'Last week',
    overallScore: 89,
    fluencyScore: 92,
    grammarScore: 90,
    vocabularyScore: 86,
    impactScore: 88,
    wpm: 138,
    fillerCount: 0,
    durationSeconds: 115,
  },
];

export const communicationCoachApi = {
  async sendChatTurn(payload) {
    const res = await api.post('/communication-coach/chat', payload, { timeout: 25000 });
    return res?.data;
  },

  async analyzeGrammar(payload) {
    const res = await api.post('/communication-coach/grammar', payload, { timeout: 15000 });
    return res?.data;
  },

  async getSessions() {
    const res = await api.get('/communication-coach/sessions', { timeout: 10000 });
    return res?.data?.sessions || [];
  },

  async getSessionById(sessionId) {
    const res = await api.get(`/communication-coach/sessions/${encodeURIComponent(sessionId)}`, { timeout: 10000 });
    return res?.data?.session || null;
  },

  async deleteSession(sessionId) {
    const res = await api.delete(`/communication-coach/sessions/${encodeURIComponent(sessionId)}`, { timeout: 10000 });
    return res?.data;
  },

  async getProgress() {
    const res = await api.get('/communication-coach/progress', { timeout: 10000 });
    return res?.data?.profile || null;
  },

  async getMemories() {
    const res = await api.get('/communication-coach/memories', { timeout: 10000 });
    return res?.data?.memories || [];
  },

  async addMemory(payload) {
    const res = await api.post('/communication-coach/memories', payload, { timeout: 10000 });
    return res?.data?.memory || null;
  },

  async deleteMemory(memoryId) {
    const res = await api.delete(`/communication-coach/memories/${encodeURIComponent(memoryId)}`, { timeout: 10000 });
    return res?.data;
  },

  async clearMemories() {
    const res = await api.delete('/communication-coach/memories', { timeout: 10000 });
    return res?.data;
  },

  async updateVoiceSettings(payload) {
    const res = await api.patch('/communication-coach/voice/settings', payload, { timeout: 10000 });
    return res?.data?.profile || null;
  },

  async synthesizeVoice({ text, emotion, personaId = 'ananya' }) {
    const res = await api.post(
      '/communication-coach/voice/speak',
      { text, emotion, personaId },
      { responseType: 'blob', timeout: 15000 }
    );
    // If backend returned JSON fallback ({ fallback: 'browser' }), detect via content-type
    const contentType = res?.headers?.['content-type'] || '';
    if (contentType.includes('application/json') || !(res?.data instanceof Blob)) {
      return { fallback: 'browser', blob: null };
    }
    return { fallback: null, blob: res.data };
  },
};

