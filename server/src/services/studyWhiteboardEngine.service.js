import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { callGeminiStudy, studyRepository } from './studyStudio.service.js';
import { buildSourceContext } from './studyStudioPhase2.service.js';
import {
  normalizeNarrationForTts,
  synthesizeBatchPiperNarration,
} from './narrationPipeline.service.js';
import { streamGeminiLiveSpeech } from './aiInterview.service.js';
import { classifyAcademicTopic } from './smartNotesEngine.service.js';
import { executeCodeVerified } from './codeExecution.service.js';
import {
  getSessionCoverage,
  recordLessonCoverage,
  detectDuplicateLessonContent,
} from './studyVideoCurriculum.service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '../../..');

const linux = process.platform === 'linux';
function rendererBinary(name, fallback) {
  const bundled = path.resolve(__dirname, '../../.video/bin', name);
  if (fs.existsSync(bundled)) return bundled;
  return (process.env.PATH || '').split(path.delimiter).filter(Boolean)
    .map(dir => path.join(dir, linux ? name : name + '.exe'))
    .find(file => fs.existsSync(file)) || fallback;
}

export const PYTHON_STUDY_EXE = linux ? rendererBinary('python3', '/usr/bin/python3') : path.join(REPO_ROOT, 'ai-study-env', 'Scripts', 'python.exe');
export const PYTHON_PIPER_EXE = path.join(REPO_ROOT, 'ai-piper-env', 'Scripts', 'python.exe');
export const PIPER_EN_MODEL = path.join(REPO_ROOT, 'ai-piper-env', 'models', 'en_US-amy-low.onnx');
export const PIPER_HI_MODEL = path.join(REPO_ROOT, 'ai-piper-env', 'models', 'hi_IN-pratham-medium.onnx');
export const RENDERER_PY = path.resolve(__dirname, '../../python/whiteboard_renderer.py');

export const FFMPEG_EXE = rendererBinary('ffmpeg', linux ? '/usr/bin/ffmpeg' : 'C:\\Users\\HP\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.1-full_build\\bin\\ffmpeg.exe');
export const FFPROBE_EXE = rendererBinary('ffprobe', linux ? '/usr/bin/ffprobe' : 'C:\\Users\\HP\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.1-full_build\\bin\\ffprobe.exe');

export function getVideoRendererStatus() {
  const missing = [];
  if (!fs.existsSync(PYTHON_STUDY_EXE)) missing.push('python');
  if (!fs.existsSync(RENDERER_PY)) missing.push('renderer');
  if (!fs.existsSync(FFMPEG_EXE)) missing.push('ffmpeg');
  if (!fs.existsSync(FFPROBE_EXE)) missing.push('ffprobe');
  if (missing.length > 0) {
    return {
      available: false,
      mode: 'unavailable',
      reason: `Video renderer binaries unavailable (${missing.join(', ')})`,
    };
  }
  return { available: true, mode: 'local', reason: '' };
}

export const ALLOWED_SCENE_TYPES = new Set([
  'lesson_intro',
  'lesson_recap',
  'title_reveal',
  'bullet_points',
  'flowchart',
  'timeline',
  'math_equation',
  'table',
  'comparison',
  'graph',
  'algorithm',
  'process_diagram',
  'gantt_chart',
  'highlight_annotation',
  'worked_example',
  'shortcut_trick',
  'dsa_array',
  'tree_graph',
  'dry_run_trace',
  'code_walkthrough',
  'physics_diagram',
  'chemistry_diagram',
  'biology_diagram',
  'grammar_rules',
]);

const KNOWLEDGE_CACHE_PATH = path.join(REPO_ROOT, 'server', 'src', 'data', 'study_studio', 'knowledge_cache.json');
const TEACHING_DATASET_PATH = path.join(REPO_ROOT, 'server', 'src', 'data', 'study_studio', 'teaching_dataset.jsonl');
const TTS_CACHE_DIR = path.join(REPO_ROOT, 'server', 'src', 'data', 'study_studio', 'tts_cache');

function retrieveFewShotTeachingExamples(topic = '') {
  try {
    if (!fs.existsSync(TEACHING_DATASET_PATH)) return '';
    const tokens = new Set(String(topic || '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2));
    const lines = fs.readFileSync(TEACHING_DATASET_PATH, 'utf8').split(/\r?\n/).filter(Boolean);
    const scored = [];
    for (const ln of lines.slice(-60)) {
      try {
        const row = JSON.parse(ln);
        const hay = `${row.topic || ''} ${row.lessonTitle || ''}`.toLowerCase();
        let score = 0;
        for (const t of tokens) if (hay.includes(t)) score += 1;
        if (score > 0 || scored.length === 0) scored.push({ score, row });
      } catch { }
    }
    scored.sort((a, b) => b.score - a.score);
    return scored
      .slice(0, 2)
      .map((s) => `Example Lesson (${s.row.lessonTitle}): ${s.row.summary || ''}`)
      .join('\n');
  } catch {
    return '';
  }
}

function saveTeachingDatasetExample(plan, researchSources = []) {
  try {
    fs.mkdirSync(path.dirname(TEACHING_DATASET_PATH), { recursive: true });
    const entry = {
      topic: plan.lessonTitle,
      lessonTitle: plan.lessonTitle,
      language: plan.language,
      sceneTypes: (plan.scenes || []).map((s) => s.sceneType),
      summary: (plan.scenes || []).map((s) => `${s.sceneType}: ${s.heading}`).join(' | '),
      sourcesCount: researchSources.length,
      createdAt: new Date().toISOString(),
    };
    fs.appendFileSync(TEACHING_DATASET_PATH, `${JSON.stringify(entry)}\n`, 'utf8');
  } catch { }
}

function readKnowledgeCache() {
  try {
    if (!fs.existsSync(KNOWLEDGE_CACHE_PATH)) return {};
    return JSON.parse(fs.readFileSync(KNOWLEDGE_CACHE_PATH, 'utf8') || '{}');
  } catch {
    return {};
  }
}

function writeKnowledgeCache(cache) {
  try {
    fs.mkdirSync(path.dirname(KNOWLEDGE_CACHE_PATH), { recursive: true });
    fs.writeFileSync(KNOWLEDGE_CACHE_PATH, JSON.stringify(cache, null, 2), 'utf8');
  } catch (err) {
    logger.warn({ err: err?.message }, 'Failed to write study knowledge cache');
  }
}

export async function researchTopicForTeaching({ topic = '', chapterContext = '', language = 'English' }) {
  const cleanTopic = String(topic || '').trim();
  if (!cleanTopic) return { cached: false, sources: [], summaryText: '' };

  const key = `${cleanTopic.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 72)}_${String(language).toLowerCase()}`;
  const cache = readKnowledgeCache();
  const existing = cache[key];
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
  if (
    existing &&
    Array.isArray(existing.sources) &&
    existing.sources.length > 0 &&
    existing.youtubeBlueprint !== undefined &&
    existing.lectureIntelligence !== undefined &&
    Date.now() - Number(existing.updatedAt || 0) < SEVEN_DAYS_MS
  ) {
    return { ...existing, cached: true };
  }

  const sources = [];
  const query = [cleanTopic, chapterContext].filter(Boolean).join(' ').trim();

  let wikipediaUsed = false;

  const fetchOpenAlex = async () => {
    try {
      const oaRes = await fetch(
        `https://api.openalex.org/works?search=${encodeURIComponent(query)}&per-page=3&select=title,publication_year,id`,
        { signal: AbortSignal.timeout(3500) }
      );
      if (oaRes.ok) {
        const oaJson = await oaRes.json();
        for (const w of oaJson?.results || []) {
          if (w?.title) {
            sources.push({ type: 'OpenAlex', title: String(w.title), year: w.publication_year || '', url: w.id || '' });
          }
        }
      }
    } catch { }
  };

  const fetchArxiv = async () => {
    try {
      const axRes = await fetch(
        `https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(cleanTopic)}&start=0&max_results=2`,
        { signal: AbortSignal.timeout(3500) }
      );
      if (axRes.ok) {
        const xml = await axRes.text();
        const titleMatches = [...xml.matchAll(/<title>([^<]+)<\/title>/g)].slice(1, 3);
        for (const m of titleMatches) {
          const t = String(m[1] || '').replace(/\s+/g, ' ').trim();
          if (t) sources.push({ type: 'arXiv', title: t, url: 'https://arxiv.org' });
        }
      }
    } catch { }
  };

  const ytKey = (env.YOUTUBE_API_KEY || '').trim();
  let youtubeBlueprint = '';
  const fetchYouTubeResearch = async () => {
    if (!ytKey) return;
    try {
      const ytParams = new URLSearchParams({
        part: 'snippet',
        type: 'video',
        q: `${cleanTopic} ${language !== 'English' ? language : ''}`.trim(),
        maxResults: '4',
        safeSearch: 'strict',
        key: ytKey,
      });
      const ytRes = await fetch(`https://www.googleapis.com/youtube/v3/search?${ytParams.toString()}`, {
        signal: AbortSignal.timeout(3500),
      });
      if (!ytRes.ok) return;
      const ytJson = await ytRes.json();
      const vidIds = (ytJson?.items || []).map((it) => it?.id?.videoId).filter(Boolean);
      let detailItems = [];
      if (vidIds.length > 0) {
        const detRes = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${encodeURIComponent(vidIds.join(','))}&key=${encodeURIComponent(ytKey)}`,
          { signal: AbortSignal.timeout(3500) }
        );
        if (detRes.ok) {
          const detJson = await detRes.json();
          detailItems = Array.isArray(detJson?.items) ? detJson.items : [];
        }
      }
      const merged = (detailItems.length > 0 ? detailItems : ytJson?.items || []).map((it) => {
        const sn = it?.snippet || {};
        const desc = String(sn.description || '');
        const chapters = desc
          .split(/\r?\n/)
          .map((ln) => ln.trim())
          .filter((ln) => /^\d{1,2}:\d{2}/.test(ln))
          .slice(0, 6);
        return {
          id: typeof it?.id === 'string' ? it.id : it?.id?.videoId || '',
          title: String(sn.title || ''),
          channel: String(sn.channelTitle || ''),
          views: Number(it?.statistics?.viewCount || 0),
          chapters,
          snippet: desc.replace(/\s+/g, ' ').slice(0, 220),
        };
      }).filter((v) => v.title);

      merged.sort((a, b) => b.views - a.views);
      for (const v of merged.slice(0, 4)) {
        sources.push({
          type: 'YouTubeLecture',
          accessLevel: 'metadata_and_chapters_only',
          captionTracksCount: 0,
          title: v.title,
          channel: v.channel,
          views: v.views,
          chapters: v.chapters,
          snippet: v.snippet,
          url: v.id ? `https://www.youtube.com/watch?v=${v.id}` : '',
        });
      }
      youtubeBlueprint = merged
        .slice(0, 4)
        .map((v) => `• ${v.title} (${v.channel})${v.chapters.length ? ` | Chapters: ${v.chapters.join('; ')}` : ''}`)
        .join('\n');
    } catch { }
  };

  const fetchWikipedia = async () => {
    try {
      const wikiTitle = cleanTopic.replace(/\s*\([^)]*\)\s*/g, '').trim().replace(/\s+/g, '_');
      const wikiRes = await fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiTitle)}`,
        { signal: AbortSignal.timeout(3500), headers: { 'User-Agent': 'SkillVerseAI-StudyStudio/1.0' } }
      );
      if (wikiRes.ok) {
        const wj = await wikiRes.json();
        if (wj?.extract) {
          wikipediaUsed = true;
          sources.push({
            type: 'WikipediaSummary',
            accessLevel: 'full_summary',
            title: String(wj.title || cleanTopic),
            snippet: String(wj.extract).slice(0, 320),
            url: wj?.content_urls?.desktop?.page || '',
          });
        }
      }
    } catch { }
  };

  const fetchMdnDocs = async () => {
    if (!/\b(algorithm|array|tree|graph|code|program|java|python|javascript|c\+\+|html|css|http|api|sql|dbms|network|os|binary|sort|recursion|dp)\b/i.test(query)) {
      return;
    }
    try {
      const mdnRes = await fetch(
        `https://developer.mozilla.org/api/v1/search?q=${encodeURIComponent(cleanTopic)}&locale=en-US`,
        { signal: AbortSignal.timeout(3500) }
      );
      if (mdnRes.ok) {
        const mdnJson = await mdnRes.json();
        for (const d of (mdnJson?.documents || []).slice(0, 2)) {
          if (d?.title && d?.mdn_url) {
            sources.push({
              type: 'MDN',
              accessLevel: 'official_docs',
              title: String(d.title),
              snippet: String(d.summary || '').slice(0, 260),
              url: `https://developer.mozilla.org${d.mdn_url}`,
            });
          }
        }
      }
    } catch { }
  };

  const fetchGeminiGroundedResearch = async () => {
    const geminiKey = (env.GEMINI_API_KEY || '').trim();
    if (!geminiKey) return;
    const groundedModels = ['gemini-3.5-flash', 'gemini-2.5-flash'];
    for (const gModel of groundedModels) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${gModel}:generateContent?key=${encodeURIComponent(geminiKey)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `Research "${query}" for a classroom-level educational video (${language}). Provide concise verified facts: core definition, prerequisites, real-world applications, key algorithms/formulas, common student mistakes, shortcuts, and interview questions.`,
                  },
                ],
              },
            ],
            tools: [{ google_search: {} }],
            generationConfig: { temperature: 0.2, maxOutputTokens: 900 },
          }),
        });
        if (!res.ok) continue;
        const data = await res.json();
        const groundedText = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join(' ').trim();
        const chunks = data?.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        const webChunks = chunks.map((c) => c?.web).filter((w) => w?.uri && /^https?:\/\//i.test(w.uri));
        for (const w of webChunks.slice(0, 4)) {
          sources.push({
            type: 'GeminiGoogleSearch',
            accessLevel: 'google_search_grounding',
            title: String(w.title || cleanTopic).trim(),
            snippet: groundedText ? groundedText.slice(0, 320) : '',
            url: String(w.uri),
          });
        }
        if (webChunks.length === 0 && groundedText) {
          sources.push({
            type: 'GeminiResearchSummary',
            accessLevel: 'model_summary_no_web_chunks',
            title: `${cleanTopic} Grounded Notes`,
            snippet: groundedText.slice(0, 360),
            url: '',
          });
        }
        return;
      } catch { }
    }
  };

  await Promise.allSettled([
    fetchGeminiGroundedResearch(),
    fetchOpenAlex(),
    fetchArxiv(),
    fetchYouTubeResearch(),
    fetchWikipedia(),
    fetchMdnDocs(),
  ]);

  const ytSources = sources.filter((s) => s.type === 'YouTubeLecture');
  const extractedChapters = ytSources
    .flatMap((s) => s.chapters || [])
    .map((c) => c.replace(/^\d{1,2}:\d{2}(?::\d{2})?\s*[-–|:]?\s*/, '').trim())
    .filter(Boolean);
  const conceptSequence = [...new Set(extractedChapters)].slice(0, 10);
  const accessSummary = {
    fullTranscriptCount: ytSources.filter((s) => s.accessLevel === 'full_transcript').length,
    metadataOnlyCount: ytSources.filter((s) => s.accessLevel !== 'full_transcript').length,
    academicSourcesCount: sources.filter((s) => s.type === 'OpenAlex' || s.type === 'arXiv').length,
    wikipediaUsed,
  };
  const lectureIntelligence = {
    conceptSequence,
    teachingTechniques: [
      'Real-world analogy before formal definition',
      'Step-by-step worked numerical example',
      'Visual blackboard timeline / diagram',
      'Exam shortcut formula + quick self-check question',
    ],
    accessSummary,
  };

  const summaryText = sources
    .map((s) => `[${s.type}${s.accessLevel ? `:${s.accessLevel}` : ''}] ${s.title}${s.snippet ? `: ${s.snippet}` : ''}`)
    .join('\n')
    .slice(0, 1800);

  const researchStatus = sources.length >= 2 ? 'verified' : sources.length === 1 ? 'partial' : 'unavailable';

  const entry = {
    topic: cleanTopic,
    language,
    researchStatus,
    sources,
    youtubeBlueprint,
    lectureIntelligence,
    accessSummary,
    summaryText,
    updatedAt: Date.now(),
  };
  cache[key] = entry;
  writeKnowledgeCache(cache);
  return { ...entry, cached: false };
}

export function getAvailableVoices() {
  const voices = [];
  if ((env.GEMINI_API_KEY || '').trim()) {
    voices.push(
      { id: 'gemini:Orus', label: 'Orus (Gemini Indian Hindi / Hinglish — hi-IN)', provider: 'gemini', voiceName: 'Orus', languageCode: 'hi-IN', languages: ['Hindi', 'Hinglish'], preferredFor: ['Hindi', 'Hinglish'], commercialSafe: true },
      { id: 'gemini:Aoede', label: 'Aoede (Gemini Indian Hindi / Hinglish — hi-IN)', provider: 'gemini', voiceName: 'Aoede', languageCode: 'hi-IN', languages: ['Hindi', 'Hinglish', 'English'], commercialSafe: true },
      { id: 'gemini:Kore', label: 'Kore (Gemini — EN / HI / Hinglish)', provider: 'gemini', voiceName: 'Kore', languageCode: 'hi-IN', languages: ['English', 'Hindi', 'Hinglish'], commercialSafe: true },
      { id: 'gemini:Puck', label: 'Puck (Gemini — EN / HI / Hinglish)', provider: 'gemini', voiceName: 'Puck', languageCode: 'hi-IN', languages: ['English', 'Hindi', 'Hinglish'], commercialSafe: true },
      { id: 'gemini:Charon', label: 'Charon (Gemini — EN / HI / Hinglish)', provider: 'gemini', voiceName: 'Charon', languageCode: 'en-US', languages: ['English', 'Hindi', 'Hinglish'], commercialSafe: true }
    );
  }
  if (fs.existsSync(PYTHON_PIPER_EXE) && fs.existsSync(PIPER_HI_MODEL)) {
    voices.push({
      id: 'piper:hi_IN-pratham-medium',
      label: 'Pratham (Local Piper Offline — Hindi / Hinglish, Non-Commercial Dev)',
      provider: 'piper',
      voiceName: 'hi_IN-pratham-medium',
      languages: ['Hindi', 'Hinglish'],
      commercialSafe: false,
      license: 'CC BY-NC-SA 4.0 (Local Non-Commercial Dev Only)',
      attribution: 'AI4Bharat IndicNLP / Piper hi_IN-pratham-medium',
    });
  }
  if (fs.existsSync(PYTHON_PIPER_EXE) && fs.existsSync(PIPER_EN_MODEL)) {
    voices.push({
      id: 'piper:en_US-amy-low',
      label: 'Amy (Local Piper Offline — English MIT)',
      provider: 'piper',
      voiceName: 'en_US-amy-low',
      languages: ['English'],
      preferredFor: ['English'],
      commercialSafe: true,
      license: 'MIT',
    });
  }
  return voices;
}

function runBin(exe, args, timeoutMs = 120000, stdinText = null) {
  return new Promise((resolve, reject) => {
    const child = spawn(exe, args, { windowsHide: true });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL'); } catch { }
      reject(new Error(`${path.basename(exe)} timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    child.stdout.on('data', (d) => { stdout += d.toString(); });
    child.stderr.on('data', (d) => { stderr += d.toString(); });
    child.on('error', (err) => { clearTimeout(timer); reject(err); });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error(stderr.slice(-400) || stdout.slice(-400) || `Exited with code ${code}`));
    });
    if (stdinText !== null) {
      child.stdin.write(stdinText);
      child.stdin.end();
    }
  });
}

export function buildDeterministicSchedulingDataset() {
  const procs = [
    { label: 'P1', at: 0, bt: 4 },
    { label: 'P2', at: 1, bt: 3 },
    { label: 'P3', at: 2, bt: 5 },
  ];
  let t = 0;
  const fcfsBars = [];
  const fcfsMetrics = [];
  for (const p of procs) {
    const start = Math.max(t, p.at);
    const end = start + p.bt;
    const tat = end - p.at;
    const wt = tat - p.bt;
    fcfsBars.push({ label: p.label, start, end });
    fcfsMetrics.push({ ...p, start, end, ct: end, tat, wt });
    t = end;
  }
  const avgTat = Number((fcfsMetrics.reduce((s, m) => s + m.tat, 0) / fcfsMetrics.length).toFixed(2));
  const avgWt = Number((fcfsMetrics.reduce((s, m) => s + m.wt, 0) / fcfsMetrics.length).toFixed(2));

  const rrBars = [
    { label: 'P1', start: 0, end: 2 },
    { label: 'P2', start: 2, end: 4 },
    { label: 'P3', start: 4, end: 6 },
    { label: 'P1', start: 6, end: 8 },
    { label: 'P2', start: 8, end: 9 },
    { label: 'P3', start: 9, end: 12 },
  ];

  return {
    procs,
    fcfs: {
      bars: fcfsBars,
      metrics: fcfsMetrics,
      totalSpan: t,
      avgTat,
      avgWt,
      summaryText: `FCFS Avg TAT = ${avgTat} ms  |  Avg WT = ${avgWt} ms  |  Span = 0 to ${t} ms`,
      narration: `Look at our verified FCFS Gantt chart: P1 arrives at 0 with burst 4 and runs from 0 to 4. P2 arrives at 1 with burst 3 and runs from 4 to 7, and P3 arrives at 2 with burst 5 and runs from 7 to 12. That gives an average turnaround time of ${avgTat} milliseconds and average waiting time of ${avgWt} milliseconds.`,
    },
    rr: {
      quantum: 2,
      bars: rrBars,
      avgTat: 8.67,
      avgWt: 4.67,
    },
  };
}

export function classifySubjectDomain(topic = '', chapterContext = '') {
  const hay = `${topic} ${chapterContext}`.toLowerCase();
  if (/\b(kadane|subarray|binary\s*search|bst|binary\s*search\s*tree|tree|graph|bfs|dfs|dynamic\s*programming|dp\b|sorting|merge\s*sort|quick\s*sort|linked\s*list|stack|queue|heap|trie|dijkstra|knapsack|recursion|backtracking|cpu\s*sched|fcfs|sjf|round\s*robin|algorithm)\b/i.test(hay)) {
    return 'dsa_algorithm';
  }
  if (/\b(java|python|c\+\+|javascript|typescript|oop|inheritance|polymorphism|exception|multithreading|collection|pointer|class|interface|programming|coding|sql\s*query)\b/i.test(hay)) {
    return 'programming_language';
  }
  if (/\b(dbms|normalization|1nf|2nf|3nf|bcnf|acid|transaction|deadlock|operating\s*system|paging|virtual\s*memory|osi\s*model|tcp|networking|compiler)\b/i.test(hay)) {
    return 'dbms_cs_theory';
  }
  if (/\b(differentiat[a-z]*|derivative|integrat[a-z]*|calculus|matrix|matrices|determinant|probability|algebra|trigonometry|differential\s*equation|limit|continuity|quadratic|eigen|math)\b/i.test(hay)) {
    return 'mathematics';
  }
  if (/\b(newton|motion|force|kinematics|thermodynamics|optics|electricity|magnetism|gravity|quantum|momentum|energy|wave|circuit|ohm|physics)\b/i.test(hay)) {
    return 'physics';
  }
  if (/\b(chemistry|chemical|reaction|organic|inorganic|periodic|covalent|ionic|acid|base|mole|stoichiometry|equilibrium|hydrocarbon|oxidation|reduction)\b/i.test(hay)) {
    return 'chemistry';
  }
  if (/\b(biology|photosynthesis|cell|mitosis|meiosis|dna|rna|respiration|nervous|heart|digestion|genetics|evolution|ecosystem|enzyme)\b/i.test(hay)) {
    return 'biology';
  }
  if (/\b(history|revolution|war|empire|mughal|independence|constitution|geography|monsoon|plate\s*tectonics|river|climate|civilization|treaty|renaissance|world\s*war)\b/i.test(hay)) {
    return 'history_geography';
  }
  if (/\b(english|grammar|tense|tenses|voice|narration|preposition|clause|essay|comprehension|poetry|figure\s*of\s*speech|vocabulary|pronunciation|parts\s*of\s*speech)\b/i.test(hay)) {
    return 'english_language';
  }
  return 'general_academic';
}

function getSubjectPedagogy(domain) {
  const map = {
    dsa_algorithm: {
      label: 'Computer Science / DSA & Algorithms',
      requiredScenes: ['code_walkthrough', 'dry_run_trace'],
      instructions: [
        'Teach from intuition -> brute-force approach & why it is slow -> optimal intuition -> data structure visualization (dsa_array or tree_graph) -> complete working code (code_walkthrough with codeLines, variables watch, output) -> step-by-step animated dry run (dry_run_trace table with Step, Input, Variables, Action, State) -> time & space complexity comparison table -> edge cases & real-world uses.',
        'For tree/BST topics, include a tree_graph scene with nodes [{id,label,x,y}] and edges [[fromId,toId]] plus traversal order.',
        'For array/subarray topics (like Kadane), include dsa_array with array, pointers, highlightIndex, AND dry_run_trace showing exact variable changes at every index.',
      ],
    },
    programming_language: {
      label: 'Programming Language & Software Engineering',
      requiredScenes: ['code_walkthrough', 'dry_run_trace'],
      instructions: [
        'Explain core concept & mental model -> syntax & rules -> complete runnable program in code_walkthrough (with codeLines, variables, output) -> line-by-line execution & memory/output dry_run_trace -> common bugs & best practices -> real-world application.',
      ],
    },
    dbms_cs_theory: {
      label: 'DBMS & Computer Science Theory',
      requiredScenes: ['table', 'comparison'],
      instructions: [
        'Start with why anomalies or failures occur -> formal rules -> show a concrete unnormalized table and transform it step by step across scenes (e.g., 1NF -> 2NF -> 3NF -> BCNF) using table and comparison scenes with actual columns & rows -> worked decomposition example -> interview takeaways.',
      ],
    },
    mathematics: {
      label: 'Mathematics',
      requiredScenes: ['math_equation', 'graph', 'worked_example'],
      instructions: [
        'Start with geometric/physical intuition -> formal definition & formula (math_equation with equation & derivation steps) -> visual curve/tangent/function graph (graph with 7+ [x, y] points and mainText) -> step-by-step solved numerical examples (worked_example / math_equation) -> exam shortcut rules -> real-world applications.',
      ],
    },
    physics: {
      label: 'Physics',
      requiredScenes: ['physics_diagram', 'math_equation', 'worked_example'],
      instructions: [
        'Start with everyday physical observation -> state the law clearly -> draw force/motion/vector diagram (physics_diagram with vectors [{label,dx,dy}], equation, subText) -> derive/present the mathematical formula (math_equation) -> solve a concrete numerical problem step by step (worked_example) -> engineering/real-world applications.',
      ],
    },
    chemistry: {
      label: 'Chemistry',
      requiredScenes: ['chemistry_diagram', 'worked_example'],
      instructions: [
        'Explain atomic/molecular intuition -> balanced chemical equation & reaction conditions (chemistry_diagram with reactants, conditions, products, equation, bullets) -> step-by-step mechanism or stoichiometry calculation (worked_example) -> industrial & everyday applications.',
      ],
    },
    biology: {
      label: 'Biology',
      requiredScenes: ['biology_diagram', 'flowchart'],
      instructions: [
        'Introduce the living system & where it occurs -> labelled biological diagram / stages (biology_diagram with parts/stages, equation if applicable, bullets) -> step-by-step process flowchart -> physiological/ecological importance.',
      ],
    },
    history_geography: {
      label: 'History & Geography',
      requiredScenes: ['timeline', 'comparison'],
      instructions: [
        'Set historical/geographical context -> root causes -> chronological timeline (timeline with events [{year,title,detail}] or steps) -> major turning points & cause-effect comparison -> long-term impact & exam summary.',
      ],
    },
    english_language: {
      label: 'English Language & Grammar',
      requiredScenes: ['grammar_rules', 'table'],
      instructions: [
        'Explain why the rule matters in real communication -> clear structure & formula (grammar_rules with formula, rules, examples) -> tense/usage comparison table (table) -> common mistakes vs correct sentences (comparison) -> speaking & writing practice tips.',
      ],
    },
    general_academic: {
      label: 'General Academic Subject',
      requiredScenes: ['flowchart', 'worked_example'],
      instructions: [
        'Introduce the big picture -> core definitions -> structured process/framework (flowchart / table) -> concrete real-world case study (worked_example) -> key takeaways.',
      ],
    },
  };
  return map[domain] || map.general_academic;
}

const geminiPlanModelCooldown = new Map();

async function callGeminiTeachingJson(systemPrompt, userPrompt, maxTokens = 8192) {
  const geminiKey = (env.GEMINI_API_KEY || '').trim();
  if (geminiKey) {
    const models = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'];
    for (const model of models) {
      if (Date.now() < (geminiPlanModelCooldown.get(model) || 0)) continue;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 28000);
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: maxTokens,
              responseMimeType: 'application/json',
            },
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const txt = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
          if (txt) return txt;
        } else {
          const errTxt = await res.text().catch(() => '');
          logger.warn({ model, status: res.status, err: errTxt.slice(0, 200) }, 'Gemini teaching plan JSON call non-OK');
          if (res.status === 429 || res.status === 503 || res.status === 404) {
            geminiPlanModelCooldown.set(model, Date.now() + 60_000);
          }
          if (res.status === 404 || res.status === 400) continue;
        }
      } catch (err) {
        logger.warn({ model, err: err.message }, 'Gemini teaching plan JSON call failed');
      } finally {
        clearTimeout(timer);
      }
    }
  }
  return callGeminiStudy(systemPrompt, userPrompt, maxTokens);
}

export function validateTeachingPlan(parsed, domain, isCpuSched, isSubVideo = false, subVideoRole = '', language = 'English') {
  const issues = [];
  const scenes = Array.isArray(parsed?.scenes) ? parsed.scenes : [];
  const isSeriesPart = Boolean(isSubVideo || subVideoRole);
  const minScenes = isSeriesPart ? 4 : 8;
  if (scenes.length < minScenes) {
    issues.push(`Too few scenes (${scenes.length}); generate at least ${minScenes} connected concept-based chapters/scenes.`);
  }
  const wordCounts = scenes.map((s) => String(s?.narration || '').trim().split(/\s+/).filter(Boolean).length);
  const avgWords = wordCounts.length ? wordCounts.reduce((a, b) => a + b, 0) / wordCounts.length : 0;
  if (avgWords < 28) {
    issues.push(`Narration is too brief (avg ${avgWords.toFixed(1)} words/scene); expand each scene to 45-85 words of natural YouTube-style explanation.`);
  }

  const hasInteractivePause = scenes.some((s) =>
    /pause\s+(the\s+video|and\s+try)|quiz\s+prompt|test\s+yourself\s+before/i.test(String(s?.narration || '')) ||
    s?.sceneType === 'practice_question'
  );
  if (hasInteractivePause) {
    issues.push('Remove interactive pauses, quizzes, or "pause the video" prompts inside the video; keep continuous YouTube-style teaching.');
  }

  if (String(language || '').toLowerCase() === 'hinglish') {
    const hasBoardDevanagari = scenes.some((s) =>
      /[\u0900-\u097F]/.test(`${s?.heading || ''} ${s?.chapter || ''} ${JSON.stringify(s?.visualData || {})}`)
    );
    if (hasBoardDevanagari) {
      issues.push('Hinglish mode rule: ALL visible whiteboard headings, chapters, code, formulas, diagrams, and labels MUST be in English (zero Devanagari).');
    }
    const pureHindiNarration = scenes.some((s) => {
      const n = String(s?.narration || '');
      const devCount = (n.match(/[\u0900-\u097F]/g) || []).length;
      const latinWords = (n.match(/\b[a-zA-Z]{2,}\b/g) || []).length;
      return devCount > 25 && latinWords < 3;
    });
    if (pureHindiNarration) {
      issues.push('Hinglish mode rule: Do NOT generate 100% pure Hindi narration; use conversational Hindi-English mixing with English technical terms in Roman script.');
    }
  }

  const types = new Set(scenes.map((s) => s?.sceneType));
  if (!isSeriesPart) {
    if ((domain === 'dsa_algorithm' || domain === 'programming_language') && !isCpuSched) {
      const codeSc = scenes.find((s) => s?.sceneType === 'code_walkthrough');
      const codeLines = codeSc?.visualData?.codeLines || [];
      if (!codeSc || codeLines.length < 4) {
        issues.push('Include a complete code_walkthrough scene with >= 5 working codeLines, variables watch, and output.');
      }
      if (!types.has('dry_run_trace') && !types.has('dsa_array') && !types.has('tree_graph')) {
        issues.push('Include a dry_run_trace (step-by-step variable execution table) or dsa_array / tree_graph visual scene.');
      }
    } else if (domain === 'mathematics') {
      if (!types.has('math_equation')) issues.push('Include math_equation scenes with step-by-step derivation.');
      if (!types.has('graph')) issues.push('Include a graph scene with real [x, y] function points.');
    } else if (domain === 'physics') {
      if (!types.has('physics_diagram')) issues.push('Include a physics_diagram scene with force/motion vectors.');
    } else if (domain === 'dbms_cs_theory') {
      if (!types.has('table') && !types.has('comparison')) issues.push('Include table/comparison scenes showing concrete schema/table transformations.');
    } else if (domain === 'history_geography') {
      if (!types.has('timeline')) issues.push('Include a chronological timeline scene with dated events.');
    } else if (domain === 'english_language') {
      if (!types.has('grammar_rules') && !types.has('table')) issues.push('Include grammar_rules and table scenes with examples.');
    }
  }
  return { valid: issues.length === 0, issues, avgWords };
}

export function analyzeTopicForVideoOutline(topic = '', { level = 'Intermediate', targetDuration = 'auto', noteContent = '' } = {}) {
  const academic = classifyAcademicTopic(topic);
  const t = String(topic || '').toLowerCase();
  const isAdvanced = /advanced|dynamic programming|dijkstra|bcnf|deadlock|thermodynamics|quantum|derivation|electromagnetism/i.test(t) || /advanced/i.test(level);
  const isIntro = /intro|basics|overview|what is/i.test(t) && !isAdvanced;
  const complexity = isAdvanced ? 'advanced' : isIntro ? 'introductory' : 'standard';

  const durNum = Number(targetDuration);
  const targetChapters = Number.isFinite(durNum) && durNum >= 8
    ? 10
    : Number.isFinite(durNum) && durNum >= 5
      ? 8
      : complexity === 'advanced' ? 9 : complexity === 'introductory' ? 6 : 8;

  const baseOutline = [
    'Overview & Introduction',
    'Formal Definition & Learning Objectives',
    academic.domain === 'dsa' ? 'Core Intuition & Algorithm Strategy' : academic.domain === 'dbms' ? 'Schema, Relational Model & Architecture' : 'Fundamental Concepts & Working Principles',
    academic.domain === 'math_physics' ? 'Formulas, Units & Step-by-Step Derivation' : academic.domain === 'dsa' ? 'Complete Code Walkthrough (Java)' : 'Visual Diagram & Step-by-Step Flow',
    academic.domain === 'dsa' ? 'Dry-Run Trace & Complexity Analysis' : academic.domain === 'math_physics' ? 'Solved Numerical & Practical Example' : 'Practical Example & Case Study',
    'Advantages, Limitations & Common Mistakes',
    'Exam-Oriented Questions & Takeaways',
    'Conclusion & Quick Revision',
  ];

  return {
    topic,
    subjectDomain: academic.label,
    domainKey: academic.domain,
    complexity,
    targetChapters,
    academicOutline: baseOutline.slice(0, targetChapters),
    hasNoteGrounding: Boolean(String(noteContent || '').trim()),
  };
}

export async function generateTeachingPlan(uid, opts = {}) {
  const {
    documentId = '',
    workspaceId = '',
    courseId = '',
    chapterId = '',
    noteId = '',
    noteContent = '',
    topic = '',
    selectedPages = '',
    customConcept = '',
    level = 'Intermediate',
    language = 'English',
    programmingLanguage = 'Java',
    rootTopic = '',
    style = 'Step-by-Step',
    targetDuration = 'auto',
  } = opts;

  let resolvedNoteText = String(noteContent || '').trim();
  let resolvedNoteTitle = '';
  if (!resolvedNoteText && noteId) {
    const savedNote = await studyRepository.getDocById('studyNotes', noteId);
    if (savedNote && savedNote.userId === uid) {
      resolvedNoteText = String(savedNote.content || '').trim();
      resolvedNoteTitle = String(savedNote.title || '').trim();
    }
  }

  const ctx = await buildSourceContext(uid, {
    documentId,
    workspaceId,
    courseId,
    chapterId,
    topic: customConcept || topic || resolvedNoteTitle,
    queryText: customConcept || topic || resolvedNoteTitle || 'key concepts architecture example',
  });

  if (!ctx.hasGroundedContent && !customConcept && !topic && !resolvedNoteText) {
    throw Object.assign(new Error('Select a document, Smart Note, course, or enter a topic.'), { statusCode: 400 });
  }

  const topicLabel = customConcept || topic || resolvedNoteTitle || ctx.sourceLabel;
  const outlineAnalysis = analyzeTopicForVideoOutline(topicLabel, {
    level,
    targetDuration,
    noteContent: resolvedNoteText,
  });
  const researchTopicKey = String(rootTopic || topicLabel).trim();
  const research = await researchTopicForTeaching({
    topic: researchTopicKey,
    chapterContext: chapterId || '',
    language,
  });

  const domain = classifySubjectDomain(topicLabel, chapterId);
  const pedagogy = getSubjectPedagogy(domain);
  const isCpuSched = /cpu\s*sched|process\s*sched|fcfs|sjf|round\s*robin/i.test(topicLabel);
  const isBinarySearch = /binary\s*search/i.test(topicLabel);
  const schedData = isCpuSched ? buildDeterministicSchedulingDataset() : null;
  const codeLang = String(programmingLanguage || 'Java').trim() || 'Java';
  const generationSessionId = String(opts.generationSessionId || '').trim();
  const curriculumEntry = opts.curriculumEntry || null;
  const sessionCoverage = generationSessionId ? await getSessionCoverage(generationSessionId) : null;

  // Complexity-driven chapter scaling
  const isSubVideo = Boolean(opts.isSubVideo);
  const subVideoRole = String(opts.subVideoRole || '');
  const targetScenes = subVideoRole || isSubVideo ? 4 : outlineAnalysis.targetChapters;

  const langInstruction =
    language === 'Hindi'
      ? 'Write narration in 100% PURE conversational Hindi in Devanagari script ONLY (zero English/Latin words, zero ASCII symbols in narration). Transliterate all technical terms cleanly into Devanagari (e.g. बाइनरी सर्च, ऐरे, पॉइंटर, एल्गोरिदम, कॉम्प्लेक्सिटी) and write numbers as spoken Hindi words. Keep English code/formulas ONLY inside visualData.'
      : language === 'Hinglish'
        ? 'HINGLISH MODE (STRICT): ALL visible whiteboard content (lessonTitle, chapter, heading, visualData bullets, labels, code, formulas, diagrams) MUST stay 100% in English (ZERO Devanagari on the board). Write narration in natural conversational Roman Hinglish (e.g. "Toh dosto, aaj hum Binary Search samjhenge! Basically yeh ek sorted array par kaam karta hai...") mixing natural spoken Hindi with English technical terms. NEVER write pure Hindi or Devanagari in Hinglish mode.'
        : 'Write narration in warm, engaging, natural spoken English (14-24 words per sentence, smooth transitions, zero robotic bullet-reading).';

  const seriesInstruction =
    subVideoRole === 'concept_intro'
      ? 'Generate 4 focused scenes for Part 1 (Concept & Definition): (1) lesson_intro with clear definition, (2) bullet_points explaining core intuition & why it matters, (3) worked_example or flowchart overview, (4) lesson_recap leading to Part 2.'
      : subVideoRole === 'diagram_working'
        ? 'Generate 4 focused scenes for Part 2 (Interactive Diagram & Step-by-Step Working): (1) visual diagram (dsa_array / tree_graph / gantt_chart / physics_diagram / math_equation / flowchart), (2) code_walkthrough or dry_run_trace step-by-step execution, (3) complexity/analysis or key rules, (4) lesson_recap.'
        : subVideoRole === 'example_practice' || isSubVideo
          ? 'Generate 4 focused scenes for Part 3 (Real-World Example, Shortcut & Practice): (1) real-world application example, (2) shortcut_trick & common student mistakes, (3) worked practice problem with complete solution, (4) lesson_recap.'
          : `Generate ${targetScenes} to 14 logically connected concept-based chapters/scenes for ${level} level using ${style} style.`;

  const systemPrompt = [
    'You are SkillVerse AI Master Blackboard Teacher — an experienced YouTube educator.',
    `Subject Domain: ${pedagogy.label}.`,
    'Explain concepts progressively from beginner intuition to advanced depth on a classroom blackboard. NEVER read blackboard text or PDFs word-for-word; blackboard shows concise visual cues, code, formulas, and diagrams while narration explains the "why" and "how" naturally.',
    langInstruction,
    seriesInstruction,
    'Follow the adaptive classroom flow: Definition -> Importance -> Applications -> Visual Explanation -> Animated Dry Run -> Code Walkthrough -> Actual Execution -> Output -> Complexity -> Tricks -> Revision (adapt steps naturally for non-coding subjects).',
    `For programming/DSA code_walkthrough scenes, default to ${codeLang} with complete runnable code, brute-force vs optimized comparison, edge cases, and time/space complexity.`,
    isBinarySearch ? 'For Binary Search: BEFORE code_walkthrough, include a dsa_array scene animating the sorted array, low/high/mid pointers, eliminatedIndices (indices discarded after comparison), and comparisonText.' : '',
    'IMPORTANT: This is a continuous YouTube-style educational video. Do NOT include interactive pauses, "pause the video", quizzes, or answer prompts inside any scene or narration.',
    ...pedagogy.instructions,
    'Allowed sceneType values: lesson_intro, bullet_points, worked_example, dsa_array, tree_graph, dry_run_trace, code_walkthrough, physics_diagram, chemistry_diagram, biology_diagram, grammar_rules, gantt_chart, flowchart, timeline, math_equation, table, comparison, graph, algorithm, process_diagram, highlight_annotation, shortcut_trick, lesson_recap.',
    'Keep blackboard visualData crisp and uncrowded (max 5 bullets, max 10 codeLines, max 6 dry-run rows, max 4 equation steps). Every number in visualData MUST match narration.',
    schedData ? 'For CPU Scheduling gantt_chart, you MUST use the exact Verified Scheduling Dataset provided.' : '',
    'Return ONLY valid JSON matching this schema:',
    '{"lessonTitle":"...","subjectDomain":"...","objectives":["..."],"introduction":"...","prerequisites":["..."],"definitions":[{"term":"...","meaning":"..."}],"commonMistakes":["..."],"recap":"...","suggestedQuizQuestions":["..."],"sourcePages":[1],"scenes":[{"sceneType":"...","chapter":"Concept Chapter Name","heading":"...","learningObjective":"...","highlightTargets":["line 3","mid pointer"],"animationEvents":[{"step":1,"atPct":0.35,"target":"mid pointer"}],"interactionCheckpoint":{"type":"knowledge_check|predict_output|pause_and_solve","prompt":"...","options":["..."],"correctAnswer":"...","hint":"...","explanation":"..."},"narration":"60-100 words of rich, natural spoken teacher explanation","visualData":{"mainText":"...","subText":"...","bullets":["..."],"steps":["..."],"codeLines":["..."],"variables":[{"name":"i","value":"0 -> 1"}],"output":"...","complexity":"Time: O(n) | Space: O(1)","array":[10,20,30],"pointers":[{"label":"low","index":0},{"label":"mid","index":1},{"label":"high","index":2}],"eliminatedIndices":[0],"comparisonText":"arr[mid] < target -> search right","highlightIndex":1,"nodes":[{"id":"1","label":"10","x":0.5,"y":0.2}],"edges":[["1","2"]],"vectors":[{"label":"F = ma","dx":140,"dy":0}],"reactants":"6CO2 + 6H2O","conditions":"Sunlight + Chlorophyll","products":"C6H12O6 + 6O2","parts":[{"label":"Chloroplast","role":"Site of light reaction"}],"formula":"Subject + V2 + Object","examples":["..."],"events":[{"year":"1760","title":"...","detail":"..."}],"headers":["..."],"rows":[["..."]],"bars":[{"label":"...","start":0,"end":4}],"equation":"...","points":[[0,0],[1,1],[2,4]]}}]}',
    'Include interactionCheckpoint on 2-3 key scenes (for player-overlay checkpoints only, NEVER mention pausing the video in narration).',
  ].filter(Boolean).join(' ');

  const fewShotExamples = retrieveFewShotTeachingExamples(topicLabel);
  const coverageConstraintLines = [];
  if (curriculumEntry) {
    if (curriculumEntry.learningObjectives?.length) {
      coverageConstraintLines.push(`Lesson Learning Objectives: ${curriculumEntry.learningObjectives.join('; ')}`);
    }
    if (curriculumEntry.conceptsCovered?.length) {
      coverageConstraintLines.push(`Concepts You MUST Teach in Depth Here: ${curriculumEntry.conceptsCovered.join('; ')}`);
    }
    if (curriculumEntry.excludedConcepts?.length) {
      coverageConstraintLines.push(`Concepts EXCLUDED From This Video (covered by other subtopic videos; do NOT repeat them in depth): ${curriculumEntry.excludedConcepts.join('; ')}`);
    }
  }
  if (sessionCoverage?.coveredConcepts?.length) {
    coverageConstraintLines.push(`Previously Covered Concepts in This Topic Series (brief 1-sentence bridge only if needed): ${sessionCoverage.coveredConcepts.join(', ')}`);
  }
  if (sessionCoverage?.previousSummaries?.length) {
    coverageConstraintLines.push(`Previous Lesson Summaries (DO NOT duplicate these explanations or examples):\n${sessionCoverage.previousSummaries.join('\n')}`);
  }
  if (sessionCoverage?.usedExamples?.length) {
    coverageConstraintLines.push(`Already Used Examples (pick DIFFERENT, fresh examples): ${sessionCoverage.usedExamples.join(' | ')}`);
  }

  const baseUserPrompt = [
    `Topic/Concept: ${topicLabel}`,
    selectedPages ? `Selected Pages Filter: ${selectedPages}` : '',
    `Available Source Pages: ${ctx.sourcePages.join(', ') || '1'}`,
    coverageConstraintLines.length > 0 ? `\nCurriculum & Anti-Duplication Rules:\n${coverageConstraintLines.join('\n')}` : '',
    schedData
      ? `\nVerified Scheduling Dataset (USE THESE EXACT NUMBERS):\nProcesses: P1(AT=0,BT=4), P2(AT=1,BT=3), P3(AT=2,BT=5)\nFCFS Bars: ${JSON.stringify(schedData.fcfs.bars)}\nFCFS Avg TAT=${schedData.fcfs.avgTat}ms, Avg WT=${schedData.fcfs.avgWt}ms`
      : '',
    research.youtubeBlueprint ? `\nTop YouTube Lecture Blueprint (emulate depth & pacing with 100% original wording):\n${research.youtubeBlueprint}` : '',
    research.summaryText ? `\nVerified External Reference Metadata:\n${research.summaryText}` : '',
    fewShotExamples ? `\nDistilled Teaching Style Examples:\n${fewShotExamples}` : '',
    resolvedNoteText ? `\nStudent Smart Notes Content (stay consistent with these definitions, formulas, and examples):\n${resolvedNoteText.slice(0, 4500)}` : '',
    ctx.contextText ? `\nSource Context:\n${ctx.contextText}` : '',
  ].filter(Boolean).join('\n');

  let parsed = null;
  let lastIssues = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    const promptWithFeedback = attempt === 0 || lastIssues.length === 0
      ? baseUserPrompt
      : `${baseUserPrompt}\n\nPREVIOUS DRAFT FAILED QUALITY VALIDATION. FIX THESE ISSUES:\n- ${lastIssues.join('\n- ')}`;
    const raw = await callGeminiTeachingJson(systemPrompt, promptWithFeedback, 8192);
    let candidate = null;
    if (raw) {
      try {
        const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim();
        const m = cleaned.match(/\{[\s\S]*\}/);
        if (m) candidate = JSON.parse(m[0]);
      } catch (_) { }
    }
    if (candidate && Array.isArray(candidate.scenes) && candidate.scenes.length > 0) {
      parsed = candidate;
      const check = validateTeachingPlan(candidate, domain, isCpuSched, isSubVideo, subVideoRole, language);
      if (check.valid) break;
      lastIssues = check.issues;
      logger.warn({ topicLabel, attempt, issues: lastIssues }, 'Teaching plan failed quality check; regenerating');
    }
  }

  // Semantic & concept overlap check against previous lessons in the same topic session
  let duplicateCheck = { hasDuplicates: false, maxSimilarity: 0, overlappingScenes: [] };
  if (parsed && sessionCoverage && Array.isArray(sessionCoverage.sceneFingerprints) && sessionCoverage.sceneFingerprints.length > 0) {
    duplicateCheck = detectDuplicateLessonContent(parsed, sessionCoverage);
    if (duplicateCheck.hasDuplicates) {
      logger.warn({ topicLabel, overlappingCount: duplicateCheck.overlappingScenes.length, maxSimilarity: duplicateCheck.maxSimilarity }, 'Detected overlapping scenes; rewriting affected scenes');
      const overlapIndices = duplicateCheck.overlappingScenes.map((o) => o.sceneIndex);
      const rewritePrompt = [
        `Rewrite ONLY scenes at indices [${overlapIndices.join(', ')}] of lesson "${topicLabel}" so they are 100% unique and teach new depth/examples.`,
        `Already covered concepts (DO NOT REPEAT): ${(sessionCoverage.coveredConcepts || []).join(', ')}`,
        `Already used examples (DO NOT REPEAT): ${(sessionCoverage.usedExamples || []).join(' | ')}`,
        `Overlapping scenes to replace:\n${JSON.stringify(duplicateCheck.overlappingScenes.map((o) => ({ index: o.sceneIndex, scene: parsed.scenes[o.sceneIndex] })))}`,
        'Return ONLY JSON: {"rewritten":[{"index":0,"scene":{...}}]} keeping the exact same scene schema.',
      ].join('\n');
      try {
        const rwRaw = await callGeminiTeachingJson(systemPrompt, rewritePrompt, 4096);
        const rwClean = String(rwRaw || '').replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim();
        const rwMatch = rwClean.match(/\{[\s\S]*\}/);
        if (rwMatch) {
          const rwJson = JSON.parse(rwMatch[0]);
          for (const item of rwJson?.rewritten || []) {
            if (Number.isInteger(item?.index) && item.scene && parsed.scenes[item.index]) {
              parsed.scenes[item.index] = item.scene;
            }
          }
          duplicateCheck = detectDuplicateLessonContent(parsed, sessionCoverage);
        }
      } catch (rwErr) {
        logger.warn({ topicLabel, err: rwErr.message }, 'Scene overlap rewrite failed; keeping original');
      }
    }
  }

  // Verify code_walkthrough scenes via Judge0 / local runtime when runnable code is present
  if (Array.isArray(parsed?.scenes)) {
    for (const sc of parsed.scenes) {
      if (sc?.sceneType === 'code_walkthrough' && Array.isArray(sc?.visualData?.codeLines) && sc.visualData.codeLines.length >= 3) {
        const codeStr = sc.visualData.codeLines.join('\n');
        const hasEntryPoint = /\b(main\s*\(|print\s*\(|console\.log|System\.out\.print|cout\s*<<)/.test(codeStr);
        if (hasEntryPoint) {
          const execRes = await executeCodeVerified({ code: codeStr, language: codeLang });
          if (execRes.executed && execRes.stdout) {
            sc.visualData.output = execRes.stdout.slice(0, 220);
            sc.visualData.executionVerified = true;
            sc.visualData.executionProvider = execRes.provider;
          }
        }
      }
    }
  }

  const isPureHindiFallback = String(language || '').trim().toLowerCase() === 'hindi';
  const isHinglishFallback = String(language || '').trim().toLowerCase() === 'hinglish';
  const scenesRaw = Array.isArray(parsed?.scenes) && parsed.scenes.length > 0
    ? parsed.scenes
    : isPureHindiFallback
      ? [
        {
          sceneType: 'lesson_intro',
          heading: topicLabel,
          narration: 'नमस्ते छात्रों! आज हम इस विषय को बुनियादी सिद्धांत से लेकर व्यावहारिक उदाहरण तक चरण दर चरण समझेंगे। ब्लैकबोर्ड पर हम मुख्य परिभाषा, कार्य प्रणाली और अभ्यास प्रश्न को विस्तार से देखेंगे।',
          visualData: { mainText: topicLabel, subText: `${level} • ${pedagogy.label}` },
        },
        {
          sceneType: 'bullet_points',
          heading: 'मुख्य बिंदु और सिद्धांत',
          narration: 'सबसे पहले हम यह समझते हैं कि यह विषय किस समस्या को हल करता है, इसके मुख्य नियम क्या हैं, और परीक्षा तथा वास्तविक जीवन में इसका क्या महत्व है।',
          visualData: {
            bullets: ['मूल सिद्धांत और परिभाषा', 'मुख्य नियम और चरण', 'वास्तविक जीवन में उपयोग'],
          },
        },
        {
          sceneType: 'worked_example',
          heading: 'उदाहरण और अभ्यास',
          narration: 'आइए अब एक सरल उदाहरण की मदद से प्रत्येक चरण को हल करके देखते हैं ताकि पूरा तरीका पूरी तरह स्पष्ट हो जाए।',
          visualData: {
            steps: ['दिए गए मान पहचानें', 'मुख्य नियम चरणबद्ध लागू करें', 'अंतिम उत्तर की जाँच करें'],
          },
        },
      ]
      : isHinglishFallback
        ? [
          {
            sceneType: 'lesson_intro',
            heading: topicLabel,
            narration: `Namaste dosto! Aaj hum ${topicLabel} ko bilkul basic intuition se lekar practical examples tak step by step samjhenge. Board par hum core definition, working principle, aur real-world applications dekhenge.`,
            visualData: { mainText: topicLabel, subText: `${level} • ${pedagogy.label}` },
          },
          {
            sceneType: 'bullet_points',
            heading: 'Core Intuition & Foundations',
            narration: `Sabse pehle yeh samajhte hain ki ${topicLabel} ka main purpose kya hai, iske important rules kya hain, aur real-world systems mein yeh kahan use hota hai.`,
            visualData: {
              bullets: ['Core definition and intuition', 'Key working rules and steps', 'Real-world applications'],
            },
          },
          {
            sceneType: 'worked_example',
            heading: 'Step-by-Step Worked Example',
            narration: `Chaliye ab ek simple example ke saath ${topicLabel} ke har step ko trace karte hain taaki poora concept crystal clear ho jaaye.`,
            visualData: {
              steps: ['Identify inputs and constraints', 'Apply core rule step by step', 'Verify the final result'],
            },
          },
          {
            sceneType: 'lesson_recap',
            heading: 'Key Takeaways & Summary',
            narration: `Toh recap karte hain: ${topicLabel} ka core idea, step-by-step execution, aur important edge cases jo exams aur interviews mein pooche jaate hain.`,
            visualData: { mainText: `Summary: ${topicLabel}`, subText: 'Complete Concept Recap' },
          },
        ]
        : [
          {
            sceneType: 'lesson_intro',
            heading: topicLabel,
            narration: `Hello and welcome! Today we are going to master ${topicLabel} from first principles all the way to practical problem solving. On the blackboard, we will break down the core intuition, walk through concrete examples, and examine key edge cases step by step.`,
            visualData: { mainText: topicLabel, subText: `${level} • ${pedagogy.label}` },
          },
          {
            sceneType: 'bullet_points',
            heading: 'Core Intuition & Foundations',
            narration: ctx.contextText.slice(0, 280) || `To understand ${topicLabel} deeply, let us start with the core problem it solves and the fundamental principles behind how it works in practice.`,
            visualData: {
              bullets: ['Core intuition and problem solved', 'Key components and rules', 'Real-world significance'],
            },
          },
          {
            sceneType: 'worked_example',
            heading: 'Step-by-Step Worked Example',
            narration: `Let us trace a concrete example of ${topicLabel} step by step so every rule becomes crystal clear on the blackboard.`,
            visualData: {
              steps: ['Identify inputs and constraints', 'Apply core rule step by step', 'Verify the final result'],
            },
          },
          {
            sceneType: 'lesson_recap',
            heading: 'Key Takeaways & Summary',
            narration: `To wrap up ${topicLabel}, remember the core intuition, the step-by-step method we traced on the board, and the edge cases to watch out for.`,
            visualData: { mainText: `Summary: ${topicLabel}`, subText: 'Complete Concept Recap' },
          },
        ];

  const objectivesList = Array.isArray(parsed?.objectives) ? parsed.objectives.map(String).slice(0, 6) : [];
  const scenes = scenesRaw.slice(0, 24).map((sc, idx) => {
    const rawType = sc?.sceneType === 'avatar_intro' ? 'lesson_intro' : sc?.sceneType === 'avatar_recap' ? 'lesson_recap' : sc?.sceneType;
    const stype = ALLOWED_SCENE_TYPES.has(rawType) ? rawType : 'bullet_points';
    const vd = typeof sc?.visualData === 'object' && sc.visualData ? { ...sc.visualData } : {};
    let narrationText = String(sc?.narration || '').trim() || `Let us examine ${sc?.heading || `Part ${idx + 1}`}.`;

    if (stype === 'lesson_intro') {
      if (!Array.isArray(vd.bullets) || vd.bullets.length < 3) {
        vd.bullets = [
          ...objectivesList,
          ...(Array.isArray(parsed?.prerequisites) ? parsed.prerequisites.map((p) => `Prereq: ${p}`) : []),
          'Intuition, visual demonstration, worked examples & applications',
        ].filter(Boolean).slice(0, 4);
      }
      if (!vd.mainText) vd.mainText = String(parsed?.lessonTitle || topicLabel).trim();
    }
    if (stype === 'lesson_recap') {
      if (!Array.isArray(vd.bullets) || vd.bullets.length < 3) {
        vd.bullets = [
          ...(Array.isArray(parsed?.commonMistakes) ? parsed.commonMistakes.slice(0, 2).map((m) => `Avoid: ${m}`) : []),
          ...(Array.isArray(parsed?.definitions) ? parsed.definitions.slice(0, 1).map((d) => `${d.term}: ${d.meaning}`) : []),
          'Review Summary, Notes & Quiz below the player',
        ].filter(Boolean).slice(0, 4);
      }
      if (!vd.mainText) vd.mainText = `Recap: ${String(parsed?.lessonTitle || topicLabel).trim()}`;
    }
    if ((stype === 'bullet_points' || stype === 'worked_example') && (!Array.isArray(vd.bullets) || vd.bullets.length === 0) && (!Array.isArray(vd.steps) || vd.steps.length === 0)) {
      const defs = Array.isArray(parsed?.definitions) ? parsed.definitions.map((d) => `${d.term}: ${d.meaning}`) : [];
      vd.bullets = defs.length > 0 ? defs.slice(0, 4) : narrationText.split(/(?<=[.!?])\s+/).filter(Boolean).slice(0, 4);
    }
    if (stype === 'shortcut_trick' && !vd.subText) {
      vd.subText = Array.isArray(vd.bullets) && vd.bullets.length > 0
        ? vd.bullets.join('  •  ')
        : narrationText;
    }

    // Deterministic Gantt validation & repair so narration and diagram NEVER disagree
    if (stype === 'gantt_chart' && schedData) {
      const rawBars = Array.isArray(vd.bars) ? vd.bars : [];
      const validBars = rawBars.filter(
        (b) => b && b.label && Number.isFinite(Number(b.start)) && Number.isFinite(Number(b.end)) && Number(b.end) > Number(b.start)
      );
      const expectedTotal = schedData.fcfs.totalSpan;
      const matchesFcfs =
        validBars.length === 3 &&
        Number(validBars[0].start) === 0 &&
        Number(validBars[0].end) === 4 &&
        Number(validBars[1].start) === 4 &&
        Number(validBars[1].end) === 7 &&
        Number(validBars[2].start) === 7 &&
        Number(validBars[2].end) === expectedTotal;

      if (!matchesFcfs) {
        vd.bars = schedData.fcfs.bars;
      }
      vd.summaryText = schedData.fcfs.summaryText;
      const narrHasExactNumbers = /\b4\b/.test(narrationText) && /\b7\b/.test(narrationText) && /\b12\b/.test(narrationText);
      if (!matchesFcfs || !narrHasExactNumbers) {
        narrationText = schedData.fcfs.narration;
      }
    }

    return {
      id: `sc_${idx + 1}`,
      sceneType: stype,
      chapter: String(sc?.chapter || '').trim(),
      heading: String(sc?.heading || `Part ${idx + 1}`).trim(),
      learningObjective: String(sc?.learningObjective || '').trim(),
      highlightTargets: Array.isArray(sc?.highlightTargets) ? sc.highlightTargets.map(String).slice(0, 6) : [],
      animationEvents: Array.isArray(sc?.animationEvents) ? sc.animationEvents.slice(0, 8) : [],
      interactionCheckpoint:
        sc?.interactionCheckpoint && typeof sc.interactionCheckpoint === 'object' && sc.interactionCheckpoint.prompt
          ? {
              type: String(sc.interactionCheckpoint.type || 'knowledge_check'),
              prompt: String(sc.interactionCheckpoint.prompt),
              options: Array.isArray(sc.interactionCheckpoint.options) ? sc.interactionCheckpoint.options.map(String).slice(0, 4) : [],
              correctAnswer: String(sc.interactionCheckpoint.correctAnswer || ''),
              hint: String(sc.interactionCheckpoint.hint || ''),
              explanation: String(sc.interactionCheckpoint.explanation || ''),
              starterCode: String(sc.interactionCheckpoint.starterCode || ''),
            }
          : null,
      narration: narrationText,
      visualData: vd,
    };
  });

  const resultPlan = {
    lessonTitle: String(parsed?.lessonTitle || customConcept || topic || ctx.sourceLabel).trim(),
    subjectDomain: domain,
    objectives: Array.isArray(parsed?.objectives) ? parsed.objectives.map(String).slice(0, 6) : [],
    introduction: String(parsed?.introduction || '').trim(),
    prerequisites: Array.isArray(parsed?.prerequisites) ? parsed.prerequisites.map(String).slice(0, 5) : [],
    definitions: Array.isArray(parsed?.definitions) ? parsed.definitions.slice(0, 6) : [],
    commonMistakes: Array.isArray(parsed?.commonMistakes) ? parsed.commonMistakes.map(String).slice(0, 5) : [],
    recap: String(parsed?.recap || '').trim(),
    suggestedQuizQuestions: Array.isArray(parsed?.suggestedQuizQuestions) ? parsed.suggestedQuizQuestions.map(String).slice(0, 4) : [],
    sourcePages: Array.isArray(parsed?.sourcePages) && parsed.sourcePages.length
      ? parsed.sourcePages.map(Number).filter((n) => Number.isFinite(n) && n > 0)
      : ctx.sourcePages.slice(0, 4),
    documentId: ctx.documentId,
    workspaceId: ctx.workspaceId,
    documentGrounded: ctx.hasGroundedContent,
    researchCached: research.cached,
    researchSources: research.sources || [],
    lectureIntelligence: research.lectureIntelligence || null,
    accessSummary: research.accessSummary || null,
    duplicateCheck,
    language,
    scenes,
  };
  if (generationSessionId) {
    await recordLessonCoverage(generationSessionId, resultPlan, { lessonId: opts.lessonId || '', userId: uid });
  }
  if (parsed?.scenes?.length) saveTeachingDatasetExample(resultPlan, research.sources || []);
  return resultPlan;
}

export const RENDER_PRESETS = {
  fast: { id: 'fast', width: 854, height: 480, fps: 15, ffmpegPreset: 'ultrafast', resolution: '854x480', encoderMode: 'auto' },
  balanced: { id: 'balanced', width: 1280, height: 720, fps: 24, ffmpegPreset: 'veryfast', resolution: '1280x720', encoderMode: 'auto' },
  quality: { id: 'quality', width: 1920, height: 1080, fps: 30, ffmpegPreset: 'veryfast', resolution: '1920x1080', encoderMode: 'auto' },
};

export function normalizeCaptionText(raw = '') {
  return String(raw || '')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u00A0\u202F\u2009]/g, ' ')
    .replace(/\u2026/g, '...')
    .replace(/\u200B/g, '')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-');
}

export function normalizeSpeechText(raw = '', language = 'English') {
  let s = normalizeCaptionText(raw);
  // Complexity & math notation
  s = s
    .replace(/\bO\(\s*n\s*log\s*n\s*\)/gi, 'big O of n log n')
    .replace(/\bO\(\s*log\s*n\s*\)/gi, 'big O of log n')
    .replace(/\bO\(\s*n\s*\^\s*2\s*\)/gi, 'big O of n squared')
    .replace(/\bO\(\s*n\s*\^\s*3\s*\)/gi, 'big O of n cubed')
    .replace(/\bO\(\s*2\s*\^\s*n\s*\)/gi, 'big O of 2 to the power n')
    .replace(/\bO\(\s*n\s*\)/gi, 'big O of n')
    .replace(/\bO\(\s*1\s*\)/gi, 'big O of 1')
    .replace(/\bdy\s*\/\s*dx\b/gi, 'd y by d x')
    .replace(/\bd\s*\/\s*dx\b/gi, 'd by d x')
    .replace(/\bf''\(([^)]+)\)/gi, 'f double prime of $1')
    .replace(/\bf'\(([^)]+)\)/gi, 'f prime of $1')
    .replace(/([a-zA-Z0-9]+)\^2\b/g, '$1 squared')
    .replace(/([a-zA-Z0-9]+)\^3\b/g, '$1 cubed')
    .replace(/([a-zA-Z0-9]+)\^([a-zA-Z0-9+-]+)/g, '$1 to the power $2')
    .replace(/\b([a-zA-Z_][a-zA-Z0-9_]*)\[([a-zA-Z0-9_+\- ]+)\]/g, '$1 of $2');

  // Programming & relational operators
  s = s
    .replace(/!==|!=/g, ' not equal to ')
    .replace(/===|==/g, ' equals ')
    .replace(/<=/g, ' less than or equal to ')
    .replace(/>=/g, ' greater than or equal to ')
    .replace(/\+= /g, ' plus equals ')
    .replace(/->|=>/g, ' leads to ')
    .replace(/&&/g, ' and ')
    .replace(/\|\|/g, ' or ');

  // Technical acronyms & normalization forms
  s = s
    .replace(/\b1NF\b/g, 'First Normal Form')
    .replace(/\b2NF\b/g, 'Second Normal Form')
    .replace(/\b3NF\b/g, 'Third Normal Form')
    .replace(/\bBCNF\b/g, 'Boyce Codd Normal Form')
    .replace(/\bDBMS\b/g, 'D B M S')
    .replace(/\bBST\b/g, 'B S T')
    .replace(/\bDSA\b/g, 'D S A')
    .replace(/\bFCFS\b/g, 'F C F S')
    .replace(/\bSJF\b/g, 'S J F')
    .replace(/\bJVM\b/g, 'J V M')
    .replace(/\bJDK\b/g, 'J D K');

  // Clean whitespace and ensure natural sentence pauses
  s = s.replace(/\s+/g, ' ').trim();
  if (language === 'Hindi' || language === 'Hinglish') {
    s = s.replace(/\|/g, '। ');
  } else {
    s = s.replace(/\|/g, ', ');
  }
  return s;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let geminiTtsCooldownUntil = 0;

export async function synthesizeSceneAudio(text, voiceId, outWavPath, language = 'English') {
  // Resume support: reuse already-rendered valid audio segment
  if (fs.existsSync(outWavPath) && fs.statSync(outWavPath).size > 1024) {
    return { provider: voiceId || 'resumed:cached_wav', resumed: true };
  }

  const safeRawText = String(text || '')
    .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '')
    .trim();
  const normRes = normalizeNarrationForTts(safeRawText, language);
  const cleanText = String(normRes.text || '').replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '') || 'Continuing to the next concept.';
  const isHindiLike = /^(hindi|hinglish)$/i.test(String(language || '').trim());
  const isEnglish = String(language || 'English').toLowerCase() === 'english';
  const effectiveVoice =
    voiceId && voiceId !== 'auto'
      ? voiceId
      : isHindiLike && fs.existsSync(PIPER_HI_MODEL)
        ? 'piper:hi_IN-pratham-medium'
        : 'piper:en_US-amy-low';

  const ttsHash = crypto
    .createHash('sha256')
    .update(`${effectiveVoice}|${language}|${cleanText}`)
    .digest('hex')
    .slice(0, 24);
  const cachedWavPath = path.join(TTS_CACHE_DIR, `${ttsHash}.wav`);
  if (fs.existsSync(cachedWavPath) && fs.statSync(cachedWavPath).size > 1024) {
    fs.copyFileSync(cachedWavPath, outWavPath);
    return { provider: `${effectiveVoice}:cached`, resumed: true, ttsCached: true };
  }
  const saveToTtsCache = () => {
    try {
      fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
      if (fs.existsSync(outWavPath) && fs.statSync(outWavPath).size > 1024) {
        fs.copyFileSync(outWavPath, cachedWavPath);
      }
    } catch { }
  };
  const geminiKey = (env.GEMINI_API_KEY || '').trim();
  const geminiVoice = effectiveVoice.startsWith('gemini:') ? effectiveVoice.split(':')[1] : 'Orus';

  // 0. Prioritize Skillio's Gemini Live Native Audio WebSocket (verified zero 429 & natural Indian Hindi/Hinglish)
  if (effectiveVoice.startsWith('gemini:') && geminiKey) {
    const liveInputText = isHindiLike ? normalizeCaptionText(safeRawText || cleanText) : cleanText;
    for (let liveAttempt = 0; liveAttempt < 2; liveAttempt++) {
      try {
        const wavBuf = await streamGeminiLiveSpeech({ text: liveInputText, geminiVoice });
        if (wavBuf && wavBuf.length > 1024) {
          fs.writeFileSync(outWavPath, wavBuf);
          saveToTtsCache();
          return { provider: `gemini-live:${geminiVoice}`, resumed: false };
        }
      } catch (liveErr) {
        logger.warn({ geminiVoice, liveAttempt: liveAttempt + 1, err: liveErr.message }, 'Gemini Live TTS attempt failed');
      }
    }
  }

  const wantGemini = effectiveVoice.startsWith('gemini:') && geminiKey && Date.now() >= geminiTtsCooldownUntil;

  let lastGeminiErr = Date.now() < geminiTtsCooldownUntil ? 'Gemini TTS rate-limit cooldown active' : '';
  let quotaExhausted = Date.now() < geminiTtsCooldownUntil;

  if (wantGemini) {
    const ttsModels = ['gemini-2.5-flash-preview-tts', 'gemini-3.1-flash-tts-preview', 'gemini-2.5-pro-preview-tts'];
    const speechLangCode = isHindiLike ? 'hi-IN' : 'en-US';
    const ttsInputText = isHindiLike ? normalizeCaptionText(String(text || '').trim()) : cleanText;
    for (const ttsModel of ttsModels) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${ttsModel}:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(15000),
            body: JSON.stringify({
              contents: [{ parts: [{ text: ttsInputText }] }],
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  languageCode: speechLangCode,
                  voiceConfig: { prebuiltVoiceConfig: { voiceName: geminiVoice } },
                },
              },
            }),
          }
        );
        if (res.ok) {
          const json = await res.json();
          const b64 = json?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (b64) {
            const pcmPath = `${outWavPath}.pcm`;
            fs.writeFileSync(pcmPath, Buffer.from(b64, 'base64'));
            await runBin(FFMPEG_EXE, ['-y', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', pcmPath, outWavPath], 30000);
            try { fs.unlinkSync(pcmPath); } catch { }
            saveToTtsCache();
            return { provider: `gemini:${geminiVoice}:${ttsModel}`, resumed: false };
          }
          lastGeminiErr = `${ttsModel} returned empty audio payload`;
        } else {
          const errBody = await res.text().catch(() => '');
          lastGeminiErr = `${ttsModel} HTTP ${res.status}`;
          if (res.status === 429 || errBody.includes('RESOURCE_EXHAUSTED')) {
            quotaExhausted = true;
            continue;
          }
        }
      } catch (err) {
        lastGeminiErr = err?.message || `${ttsModel} network error`;
        logger.warn({ ttsModel, err: lastGeminiErr }, 'Gemini TTS attempt failed');
      }
    }
    if (quotaExhausted) {
      geminiTtsCooldownUntil = Date.now() + 60_000;
    }
  }

  if (linux && (isEnglish || isHindiLike) && fs.existsSync('/usr/bin/espeak-ng')) {
    const locale = isHindiLike ? 'hi' : 'en';
    await runBin('/usr/bin/espeak-ng', ['-v', locale, '-s', '150', '-w', outWavPath, '--stdin'], 60000, cleanText);
    return { provider: 'espeak-ng:' + locale, resumed: false };
  }

  // Preferred Hindi/Hinglish local dev voice: Pratham (CC BY-NC-SA 4.0)
  if (isHindiLike) {
    if (fs.existsSync(PYTHON_PIPER_EXE) && fs.existsSync(PIPER_HI_MODEL)) {
      await runBin(
        PYTHON_PIPER_EXE,
        ['-m', 'piper', '--model', PIPER_HI_MODEL, '--length-scale', '1.06', '--sentence-silence', '0.38', '--output_file', outWavPath],
        60000,
        cleanText
      );
      saveToTtsCache();
      return { provider: 'piper:hi_IN-pratham-medium', resumed: false };
    }
    const reason = quotaExhausted
      ? 'Gemini TTS quota exhausted or rate-limited'
      : lastGeminiErr || 'Gemini TTS unavailable';
    throw Object.assign(
      new Error(
        `${language} narration requires Pratham or Gemini TTS (${reason}). Cannot silently switch to an English voice.`
      ),
      { code: quotaExhausted ? 'TTS_QUOTA_EXHAUSTED' : 'TTS_LANGUAGE_UNAVAILABLE' }
    );
  }

  // Commercial-safe local Piper English fallback (MIT)
  if (isEnglish && fs.existsSync(PYTHON_PIPER_EXE) && fs.existsSync(PIPER_EN_MODEL)) {
    await runBin(
      PYTHON_PIPER_EXE,
      ['-m', 'piper', '--model', PIPER_EN_MODEL, '--length-scale', '1.04', '--sentence-silence', '0.35', '--output_file', outWavPath],
      60000,
      cleanText
    );
    saveToTtsCache();
    return { provider: 'piper:en_US-amy-low', resumed: false };
  }

  throw new Error(lastGeminiErr || 'No licensed TTS provider available to synthesize narration');
}

export async function probeMedia(filePath) {
  const { stdout } = await runBin(
    FFPROBE_EXE,
    ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', filePath],
    20000
  );
  const parsed = JSON.parse(stdout || '{}');
  const streams = Array.isArray(parsed.streams) ? parsed.streams : [];
  const videoStream = streams.find((s) => s.codec_type === 'video');
  const audioStream = streams.find((s) => s.codec_type === 'audio');
  const durationSec = Number(parsed?.format?.duration || 0);
  return {
    durationSec,
    hasVideo: Boolean(videoStream),
    hasAudio: Boolean(audioStream),
    width: Number(videoStream?.width || 0),
    height: Number(videoStream?.height || 0),
    videoCodec: videoStream?.codec_name || '',
    audioCodec: audioStream?.codec_name || '',
  };
}

export function buildWebVtt(timelineScenes = []) {
  const fmt = (sec) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = (sec % 60).toFixed(3).padStart(6, '0');
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${s}`;
  };
  const lines = ['WEBVTT', ''];
  let number = 0;
  for (const sc of timelineScenes) {
    const words = normalizeCaptionText(sc.narration).trim().split(/\s+/).filter(Boolean);
    const duration = sc.endSec - sc.startSec;
    if (!words.length || duration <= 0) continue;
    // Estimate phrase timings from the measured audio length of this scene.
    const cues = [];
    let rows = [''];
    for (const [i, word] of words.entries()) {
      const next = (rows.at(-1) + ' ' + word).trim();
      if (next.length > 42 && rows.at(-1)) {
        if (rows.length === 2) {
          cues.push({ rows, end: i });
          rows = [];
        }
        rows.push(word);
      } else rows[rows.length - 1] = next;
      const start = cues.at(-1)?.end || 0;
      if (i + 1 === words.length || (/[.!?।]$/.test(word) && i - start >= 3 && words.length - i > 3)) {
        cues.push({ rows, end: i + 1 });
        rows = [''];
      }
    }
    let start = sc.startSec;
    for (const cue of cues) {
      const end = sc.startSec + duration * cue.end / words.length;
      lines.push(String(++number), `${fmt(start)} --> ${fmt(end)}`, ...cue.rows.map(row => row.replaceAll('&', '&amp;').replaceAll('<', '&lt;')), '');
      start = end;
    }
  }
  return lines.join('\n');
}

export async function renderWhiteboardVideoFromPlan({ workDir, plan, voiceId, renderPreset = 'balanced', onStage }) {
  fs.mkdirSync(workDir, { recursive: true });
  const totalStart = Date.now();
  const preset = RENDER_PRESETS[renderPreset] || RENDER_PRESETS.balanced;
  const language = plan.language || 'English';

  await onStage?.('generating_narration', 45);
  let cursorSec = 0;
  const timedScenes = [];
  let usedProvider = '';
  let resumedSegments = 0;

  const isHindiLike = /^(hindi|hinglish)$/i.test(String(language || '').trim());
  const isEnglish = String(language || 'English').toLowerCase() === 'english';
  const batchPiperModel = isHindiLike
    ? PIPER_HI_MODEL
    : isEnglish
      ? PIPER_EN_MODEL
      : '';
  const batchPiperId = isHindiLike ? 'piper:hi_IN-pratham-medium' : 'piper:en_US-amy-low';
  const useBatchPiper =
    Boolean(batchPiperModel) &&
    fs.existsSync(PYTHON_PIPER_EXE) &&
    fs.existsSync(batchPiperModel) &&
    !String(voiceId || '').startsWith('gemini:') &&
    (String(voiceId || '').startsWith('piper:') ||
      Date.now() < geminiTtsCooldownUntil ||
      !(env.GEMINI_API_KEY || '').trim());

  const wavPaths = plan.scenes.map((_, i) => path.join(work_dir_safe(workDir), `narration_${i}.wav`));

  if (useBatchPiper) {
    const batchRes = await synthesizeBatchPiperNarration({
      scenes: plan.scenes,
      wavPaths,
      language,
      voiceId,
      speechSpeed: 1.0,
    });
    resumedSegments += batchRes.resumedSegments || 0;
    usedProvider = batchRes.providerId;
  } else {
    // Run TTS with bounded concurrency: 6 parallel for local Piper, 4 for Gemini TTS
    const CONCURRENCY = linux ? 1 : String(voiceId || '').startsWith('gemini:') ? 4 : 6;
    const results = new Array(plan.scenes.length);
    for (let start = 0; start < plan.scenes.length; start += CONCURRENCY) {
      const batch = plan.scenes.slice(start, start + CONCURRENCY).map(async (sc, offset) => {
        const idx = start + offset;
        results[idx] = await synthesizeSceneAudio(sc.narration, voiceId, wavPaths[idx], language);
      });
      await Promise.all(batch);
    }
    for (const ttsRes of results) {
      if (ttsRes?.resumed) resumedSegments += 1;
      if (ttsRes?.provider) usedProvider = ttsRes.provider;
    }
  }

  const probedList = [];
  for (let i = 0; i < wavPaths.length; i += 3) {
    probedList.push(...await Promise.all(wavPaths.slice(i, i + 3).map(wp => probeMedia(wp))));
  }
  for (let i = 0; i < plan.scenes.length; i++) {
    const sc = plan.scenes[i];
    if (!probedList[i].hasAudio || !(probedList[i].durationSec > 0)) {
      fs.unlinkSync(wavPaths[i]);
      throw new Error(`Missing narration for scene ${i + 1}`);
    }
    const dur = Math.max(1.5, probedList[i].durationSec);
    timedScenes.push({
      ...sc,
      narration: normalizeCaptionText(sc.narration),
      audioPath: wavPaths[i],
      durationSec: dur,
      startSec: Number(cursorSec.toFixed(2)),
      endSec: Number((cursorSec + dur).toFixed(2)),
    });
    cursorSec += dur;
  }

  await onStage?.('rendering_animations', 65);
  const manifestPath = path.join(workDir, 'manifest.json');
  const outMp4 = path.join(workDir, 'lesson.mp4');
  const thumbPng = path.join(workDir, 'thumbnail.png');
  const vttPath = path.join(workDir, 'captions.vtt');

  fs.writeFileSync(
    manifestPath,
    JSON.stringify({ lessonTitle: normalizeCaptionText(plan.lessonTitle), voice: usedProvider || voiceId || '', scenes: timedScenes }, null, 2),
    'utf-8'
  );
  fs.writeFileSync(vttPath, buildWebVtt(timedScenes), 'utf-8');

  await onStage?.('composing_video', 80);
  const renderRes = await runBin(
    PYTHON_STUDY_EXE,
    [
      RENDERER_PY,
      '--manifest', manifestPath,
      '--ffmpeg', FFMPEG_EXE,
      '--output-mp4', outMp4,
      '--thumbnail-png', thumbPng,
      '--fps', String(preset.fps),
      '--width', String(preset.width),
      '--height', String(preset.height),
      '--workers', linux ? '1' : preset.id === 'quality' ? '2' : '3',
      '--ffmpeg-preset', preset.ffmpegPreset,
      '--encoder-mode', linux ? 'cpu' : preset.encoderMode || 'auto',
    ],
    600000
  );
  let encoderUsed = 'libx264';
  try {
    const parsedOut = JSON.parse(String(renderRes?.stdout || '{}').trim().split('\n').pop() || '{}');
    if (parsedOut.encoderUsed) encoderUsed = parsedOut.encoderUsed;
  } catch (_) { }

  await onStage?.('validating_output', 92);
  if (!fs.existsSync(outMp4)) throw new Error('Rendered MP4 missing');
  const media = await probeMedia(outMp4);
  if (!media.hasVideo || !media.hasAudio || media.width !== preset.width || media.height !== preset.height ||
      !(media.durationSec > 0.5) || Math.abs(media.durationSec - cursorSec) > 0.5 + timedScenes.length / preset.fps) {
    throw new Error(`Invalid MP4 output: ${JSON.stringify(media)}`);
  }

  // Cleanup intermediate WAV/manifest files ONLY after final MP4 validates
  for (const sc of timedScenes) {
    try { fs.unlinkSync(sc.audioPath); } catch { }
  }
  try { fs.unlinkSync(manifestPath); } catch { }

  const renderDurationMs = Date.now() - totalStart;
  return {
    mp4Path: outMp4,
    thumbPath: thumbPng,
    vttPath,
    voiceUsed: usedProvider,
    renderPreset: preset.id,
    fps: preset.fps,
    encoderUsed,
    resumedSegments,
    renderDurationMs,
    media,
    timedScenes: timedScenes.map(({ audioPath, ...rest }) => rest),
  };
}

function work_dir_safe(dir) {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export async function verifyStudyVideoOwnership(uid, lessonId) {
  const lesson = await studyRepository.getDocById('studyVideoLessons', lessonId);
  if (!lesson) throw Object.assign(new Error('Video lesson not found'), { statusCode: 404 });
  if (lesson.userId !== uid) throw Object.assign(new Error('Forbidden'), { statusCode: 403 });
  return lesson;
}

/**
 * Phase 6: Regenerate an individual chapter without re-rendering untouched chapters.
 */
export async function regenerateSingleChapter({ lesson, chapterIndex, renderPreset }) {
  const idx = Number(chapterIndex);
  const scenes = Array.isArray(lesson?.scenes) ? [...lesson.scenes] : [];
  if (!Number.isInteger(idx) || idx < 0 || idx >= scenes.length) {
    throw Object.assign(new Error('Invalid chapter index'), { statusCode: 400 });
  }
  const mp4Path = lesson._internalMp4;
  if (!mp4Path || !fs.existsSync(mp4Path)) {
    throw Object.assign(new Error('Original video file not found for chapter regeneration'), { statusCode: 404 });
  }
  const workDir = path.dirname(mp4Path);
  const preset = RENDER_PRESETS[renderPreset || lesson.renderPreset] || RENDER_PRESETS.fast;
  const targetScene = { ...scenes[idx] };
  const wavPath = path.join(workDir, `regen_ch_${idx}.wav`);

  const voiceId = String(lesson.voiceUsed || '').startsWith('gemini-live:')
    ? `gemini:${String(lesson.voiceUsed).split(':')[1]}`
    : String(lesson.voiceUsed || 'piper:en_US-amy-low');
  await synthesizeSceneAudio(targetScene.narration, voiceId, wavPath, lesson.language || 'English');
  const probed = await probeMedia(wavPath);
  const newDur = Math.max(1.5, probed?.durationSec || targetScene.durationSec || 3.0);

  const singleManifest = path.join(workDir, `regen_manifest_${idx}.json`);
  const singleMp4 = path.join(workDir, `regen_part_${idx}.mp4`);
  const singleThumb = path.join(workDir, `regen_thumb_${idx}.png`);
  fs.writeFileSync(
    singleManifest,
    JSON.stringify({
      lessonTitle: normalizeCaptionText(lesson.title || 'Lesson'),
      scenes: [{ ...targetScene, audioPath: wavPath, durationSec: newDur }],
    }, null, 2),
    'utf-8'
  );

  await runBin(
    PYTHON_STUDY_EXE,
    [
      WHITEBOARD_PY,
      '--manifest', singleManifest,
      '--ffmpeg', FFMPEG_EXE,
      '--output-mp4', singleMp4,
      '--thumbnail-png', singleThumb,
      '--fps', String(preset.fps),
      '--width', String(preset.width),
      '--height', String(preset.height),
      '--workers', '1',
      '--ffmpeg-preset', preset.ffmpegPreset,
      '--encoder-mode', linux ? 'cpu' : preset.encoderMode || 'auto',
    ],
    180000
  );

  const concatParts = [];
  const tempFiles = [wavPath, singleManifest, singleMp4, singleThumb];
  if (idx > 0) {
    const preEnd = scenes[idx].startSec;
    if (preEnd > 0.1) {
      const preMp4 = path.join(workDir, `regen_pre_${idx}.mp4`);
      await runBin(FFMPEG_EXE, ['-y', '-ss', '0', '-to', String(preEnd), '-i', mp4Path, '-c', 'copy', preMp4], 60000);
      concatParts.push(preMp4);
      tempFiles.push(preMp4);
    }
  }
  concatParts.push(singleMp4);
  if (idx < scenes.length - 1) {
    const postStart = scenes[idx].endSec;
    const totalDur = Number(lesson.durationSec || 0);
    if (totalDur - postStart > 0.1) {
      const postMp4 = path.join(workDir, `regen_post_${idx}.mp4`);
      await runBin(FFMPEG_EXE, ['-y', '-ss', String(postStart), '-i', mp4Path, '-c', 'copy', postMp4], 60000);
      concatParts.push(postMp4);
      tempFiles.push(postMp4);
    }
  }

  const concatTxt = path.join(workDir, `regen_concat_${idx}.txt`);
  concatTxt.writeFileSync ? null : fs.writeFileSync(concatTxt, concatParts.map((p) => `file '${path.basename(p)}'`).join('\n'), 'utf-8');
  tempFiles.push(concatTxt);

  const outTmpMp4 = path.join(workDir, `lesson_regen_${idx}.mp4`);
  await runBin(FFMPEG_EXE, ['-y', '-f', 'concat', '-safe', '0', '-i', concatTxt, '-c', 'copy', '-movflags', '+faststart', outTmpMp4], 90000);

  const media = await probeMedia(outTmpMp4);
  if (!media.hasVideo || !media.hasAudio || media.durationSec <= 0.5) {
    throw new Error('Regenerated video failed media validation');
  }

  fs.renameSync(outTmpMp4, mp4Path);
  for (const tf of tempFiles) {
    try { if (fs.existsSync(tf)) fs.unlinkSync(tf); } catch { }
  }

  // Recompute chapter timestamps
  let cursor = 0;
  const updatedScenes = scenes.map((sc, i) => {
    const dur = i === idx ? newDur : Math.max(1.5, (sc.endSec || 0) - (sc.startSec || 0) || sc.durationSec || 3.0);
    const next = { ...sc, durationSec: dur, startSec: Number(cursor.toFixed(2)), endSec: Number((cursor + dur).toFixed(2)) };
    cursor += dur;
    return next;
  });

  const vttPath = lesson._internalVtt || path.join(workDir, 'captions.vtt');
  fs.writeFileSync(vttPath, buildWebVtt(updatedScenes), 'utf-8');

  return { mp4Path, vttPath, timedScenes: updatedScenes, media };
}
