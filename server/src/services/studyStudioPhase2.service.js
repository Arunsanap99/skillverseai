import { recallExercises } from './studyRecall.service.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';

const __filenameP2 = fileURLToPath(import.meta.url);
const __dirnameP2 = path.dirname(__filenameP2);
const YT_CACHE_PATH = path.resolve(__dirnameP2, '../data/study_studio/youtube_cache.json');
const YT_CACHE_TTL_MS = 12 * 60 * 60 * 1000;
import { logger } from '../config/logger.js';
import {
  normalizeYouTubeSearchTopic as normalizeTopicGateway,
  searchYouTubeOptimized,
} from './youtubeGateway.service.js';
import {
  callGeminiStudy,
  logStudyActivity,
  queryStudyChunks,
  studyRepository,
} from './studyStudio.service.js';

export function extractJsonBlock(raw = '', arrayPreferred = false) {
  const txt = String(raw || '').trim();
  if (!txt) return null;
  const cleaned = txt.replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch (_) {}
  const pattern = arrayPreferred ? /\[[\s\S]*\]/ : /\{[\s\S]*\}/;
  const match = cleaned.match(pattern) || cleaned.match(arrayPreferred ? /\{[\s\S]*\}/ : /\[[\s\S]*\]/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]);
  } catch (_) {
    return null;
  }
}

export function parseIsoDurationSeconds(iso = '') {
  const m = String(iso || '').match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  return (Number(m[1] || 0) * 3600) + (Number(m[2] || 0) * 60) + Number(m[3] || 0);
}

export function formatDurationClock(totalSeconds = 0) {
  const s = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export async function buildSourceContext(uid, opts = {}) {
  const {
    documentId = '',
    workspaceId = '',
    courseId = '',
    chapterId = '',
    noteId = '',
    selectedText = '',
    topic = '',
    queryText = '',
  } = opts;

  const chunks = [];
  const sourcePagesSet = new Set();
  let sourceLabel = topic || 'Study Material';
  let resolvedDocumentId = documentId || '';
  let resolvedWorkspaceId = workspaceId || '';

  if (selectedText && String(selectedText).trim()) {
    chunks.push({ page: 1, heading: 'Selected Text', excerpt: String(selectedText).trim().slice(0, 4000) });
  }

  if (noteId) {
    const note = await studyRepository.getDocById('studyNotes', noteId);
    if (note && note.userId === uid) {
      sourceLabel = note.title || sourceLabel;
      chunks.push({
        page: 1,
        heading: note.title || 'AI Note',
        excerpt: String(note.content || '').slice(0, 5000),
      });
      if (!resolvedDocumentId && note.documentId) resolvedDocumentId = note.documentId;
      if (!resolvedWorkspaceId && note.workspaceId) resolvedWorkspaceId = note.workspaceId;
    }
  }

  if (courseId) {
    const course = await studyRepository.getDocById('studyCourses', courseId);
    if (course && course.userId === uid) {
      sourceLabel = course.title || sourceLabel;
      if (!resolvedDocumentId && course.documentId) resolvedDocumentId = course.documentId;
      if (!resolvedWorkspaceId && course.workspaceId) resolvedWorkspaceId = course.workspaceId;
      const chapters = Array.isArray(course.chapters) ? course.chapters : [];
      const targetChapters = chapterId ? chapters.filter((c) => c.id === chapterId) : chapters;
      for (const ch of targetChapters) {
        const lessonsText = (ch.lessons || [])
          .map((l) => `- ${l.title}: ${l.summary || ''} (Pages: ${(l.sourcePages || []).join(', ') || 'N/A'})`)
          .join('\n');
        if (lessonsText) {
          chunks.push({ page: 1, heading: ch.title, excerpt: lessonsText.slice(0, 3500) });
        }
        (ch.lessons || []).forEach((l) => (l.sourcePages || []).forEach((p) => sourcePagesSet.add(Number(p))));
      }
    }
  }

  if (resolvedDocumentId) {
    const doc = await studyRepository.getDocById('studyDocuments', resolvedDocumentId);
    if (doc && doc.userId === uid) {
      sourceLabel = doc.title || sourceLabel;
      const rag = await queryStudyChunks({
        uid,
        queryText: queryText || topic || doc.title || 'key concepts summary',
        documentId: resolvedDocumentId,
        topK: 8,
      });
      if (rag.length > 0) {
        for (const r of rag) {
          chunks.push({ page: r.page || 1, heading: r.heading || '', excerpt: r.excerpt || '' });
          if (r.page) sourcePagesSet.add(Number(r.page));
        }
      } else if (Array.isArray(doc.pages)) {
        for (const p of doc.pages.slice(0, 10)) {
          chunks.push({ page: p.page || 1, heading: p.heading || '', excerpt: String(p.text || '').slice(0, 1500) });
          if (p.page) sourcePagesSet.add(Number(p.page));
        }
      }
    }
  } else if (resolvedWorkspaceId) {
    const rag = await queryStudyChunks({
      uid,
      queryText: queryText || topic || 'key concepts summary',
      workspaceId: resolvedWorkspaceId,
      topK: 8,
    });
    for (const r of rag) {
      chunks.push({ page: r.page || 1, heading: r.heading || r.title || '', excerpt: r.excerpt || '' });
      if (r.page) sourcePagesSet.add(Number(r.page));
    }
  }

  const contextText = chunks
    .map((c, i) => `[Source ${i + 1} | Page ${c.page}${c.heading ? ` | ${c.heading}` : ''}]:\n${c.excerpt}`)
    .join('\n\n')
    .slice(0, 12000);

  return {
    contextText,
    sourceLabel,
    documentId: resolvedDocumentId,
    workspaceId: resolvedWorkspaceId,
    sourcePages: Array.from(sourcePagesSet).filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b),
    hasGroundedContent: chunks.length > 0 && contextText.trim().length > 20,
  };
}

// â”€â”€â”€ STEP 3: AI COURSE BUILDER â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export async function generateStudyCourse(uid, { documentId = '', workspaceId = '', title = '', targetLevel = 'Intermediate' }) {
  const ctx = await buildSourceContext(uid, {
    documentId,
    workspaceId,
    topic: title || 'Complete Study Course',
    queryText: 'table of contents chapters topics definitions examples concepts',
  });
  if (!ctx.hasGroundedContent) {
    throw Object.assign(
      new Error('Selected document or workspace has no indexed content yet. Upload and process a document first.'),
      { statusCode: 400 }
    );
  }

  const systemPrompt = [
    'You are SkillVerse AI Course Architect.',
    'Generate a structured learning course strictly grounded in the provided document excerpts.',
    'Separate document-grounded facts from any optional AI-generated study tips (`aiEnrichment`).',
    'Never invent document pages that are not in the provided sources.',
    'Return ONLY valid JSON with this exact shape:',
    '{"title":"...","overview":"...","chapters":[{"title":"Chapter 1: ...","lessons":[{"title":"...","summary":"...","objectives":["..."],"concepts":["..."],"estimatedMinutes":15,"sourcePages":[1],"documentGrounded":true,"aiEnrichment":"Brief study tip"}]}]}',
  ].join(' ');

  const userPrompt = `Requested Title: ${title || ctx.sourceLabel}\nLevel: ${targetLevel}\nAvailable Source Pages: ${ctx.sourcePages.join(', ') || '1'}\n\nSource Content:\n${ctx.contextText}\n\nCreate 2-4 chapters with 2-3 lessons each.`;

  const raw = await callGeminiStudy(systemPrompt, userPrompt, 2600);
  const parsed = extractJsonBlock(raw, false);

  let chapters = Array.isArray(parsed?.chapters) ? parsed.chapters : [];
  if (chapters.length === 0) {
    chapters = [
      {
        title: `Chapter 1: ${ctx.sourceLabel}`,
        lessons: [
          {
            title: `Core Concepts of ${ctx.sourceLabel}`,
            summary: ctx.contextText.slice(0, 320),
            objectives: ['Understand key definitions and structure from the uploaded source'],
            concepts: [ctx.sourceLabel],
            estimatedMinutes: 15,
            sourcePages: ctx.sourcePages.length ? ctx.sourcePages.slice(0, 3) : [1],
            documentGrounded: true,
            aiEnrichment: 'Review the referenced pages in the Document Reader while taking notes.',
          },
        ],
      },
    ];
  }

  const normalizedChapters = chapters.map((ch, cIdx) => ({
    id: `ch_${cIdx + 1}_${Math.random().toString(36).slice(2, 6)}`,
    title: String(ch?.title || `Chapter ${cIdx + 1}`).trim(),
    order: cIdx + 1,
    lessons: (Array.isArray(ch?.lessons) ? ch.lessons : []).map((ls, lIdx) => ({
      id: `ls_${cIdx + 1}_${lIdx + 1}_${Math.random().toString(36).slice(2, 6)}`,
      title: String(ls?.title || `Lesson ${lIdx + 1}`).trim(),
      summary: String(ls?.summary || '').trim(),
      objectives: Array.isArray(ls?.objectives) ? ls.objectives.map(String).slice(0, 5) : [],
      concepts: Array.isArray(ls?.concepts) ? ls.concepts.map(String).slice(0, 6) : [],
      estimatedMinutes: Math.min(90, Math.max(5, Number(ls?.estimatedMinutes) || 15)),
      sourcePages: Array.isArray(ls?.sourcePages) && ls.sourcePages.length
        ? ls.sourcePages.map((p) => Number(p)).filter((p) => Number.isFinite(p) && p > 0)
        : ctx.sourcePages.slice(0, 2),
      documentGrounded: ls?.documentGrounded !== false,
      aiEnrichment: String(ls?.aiEnrichment || '').trim(),
      completed: false,
      order: lIdx + 1,
    })),
  }));

  const id = `crs_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const course = await studyRepository.saveDoc('studyCourses', id, {
    userId: uid,
    title: String(title || parsed?.title || `Course: ${ctx.sourceLabel}`).trim(),
    overview: String(parsed?.overview || `Structured study course grounded in ${ctx.sourceLabel}.`).trim(),
    documentId: ctx.documentId,
    workspaceId: ctx.workspaceId,
    sourceLabel: ctx.sourceLabel,
    targetLevel,
    chapters: normalizedChapters,
    lastLessonId: normalizedChapters[0]?.lessons?.[0]?.id || '',
    createdAt: new Date().toISOString(),
  });

  await logStudyActivity(uid, {
    type: 'course_generated',
    courseId: id,
    documentId: ctx.documentId,
    title: `Generated course: ${course.title}`,
  });

  return course;
}

export async function regenerateCourseLesson(uid, course, lessonId) {
  let targetChapter = null;
  let targetLesson = null;
  for (const ch of course.chapters || []) {
    const found = (ch.lessons || []).find((l) => l.id === lessonId);
    if (found) {
      targetChapter = ch;
      targetLesson = found;
      break;
    }
  }
  if (!targetLesson) {
    throw Object.assign(new Error('Lesson not found in course'), { statusCode: 404 });
  }

  const ctx = await buildSourceContext(uid, {
    documentId: course.documentId,
    workspaceId: course.workspaceId,
    topic: targetLesson.title,
    queryText: `${targetChapter.title} ${targetLesson.title} ${(targetLesson.concepts || []).join(' ')}`,
  });

  const raw = await callGeminiStudy(
    'Regenerate one structured lesson strictly from the provided source context. Return ONLY JSON: {"title":"...","summary":"...","objectives":["..."],"concepts":["..."],"estimatedMinutes":15,"sourcePages":[1],"aiEnrichment":"..."}',
    `Chapter: ${targetChapter.title}\nLesson: ${targetLesson.title}\nSource:\n${ctx.contextText}`,
    1200
  );
  const parsed = extractJsonBlock(raw, false);
  const updatedChapters = (course.chapters || []).map((ch) => ({
    ...ch,
    lessons: (ch.lessons || []).map((ls) =>
      ls.id !== lessonId
        ? ls
        : {
            ...ls,
            title: String(parsed?.title || ls.title).trim(),
            summary: String(parsed?.summary || ls.summary).trim(),
            objectives: Array.isArray(parsed?.objectives) && parsed.objectives.length ? parsed.objectives.map(String) : ls.objectives,
            concepts: Array.isArray(parsed?.concepts) && parsed.concepts.length ? parsed.concepts.map(String) : ls.concepts,
            estimatedMinutes: Number(parsed?.estimatedMinutes) || ls.estimatedMinutes,
            sourcePages: Array.isArray(parsed?.sourcePages) && parsed.sourcePages.length
              ? parsed.sourcePages.map(Number).filter((n) => n > 0)
              : ls.sourcePages,
            aiEnrichment: String(parsed?.aiEnrichment || ls.aiEnrichment || '').trim(),
          }
    ),
  }));

  return studyRepository.saveDoc('studyCourses', course.id, {
    ...course,
    chapters: updatedChapters,
  });
}

// â”€â”€â”€ STEP 4: QUIZ GENERATOR â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export function sanitizeQuizForActiveTest(quiz) {
  if (!quiz) return null;
  return {
    ...quiz,
    questions: (quiz.questions || []).map((q) => ({
      id: q.id,
      question: q.question,
      options: q.options,
      topic: q.topic,
      difficulty: q.difficulty,
      sourcePages: q.sourcePages || [],
    })),
  };
}

export async function generateGroundedQuiz(uid, opts = {}) {
  const {
    documentId = '',
    workspaceId = '',
    courseId = '',
    chapterId = '',
    topic = '',
    count = 5,
    difficulty = 'Mixed',
    timerMinutes = 10,
  } = opts;

  const safeCount = Math.min(30, Math.max(1, Number(count) || 5));
  const ctx = await buildSourceContext(uid, {
    documentId,
    noteId: opts.noteId,
    selectedText: opts.selectedText,
    workspaceId,
    courseId,
    chapterId,
    topic,
    queryText: topic || 'definitions concepts formulas applications',
  });

  if (!ctx.hasGroundedContent && !topic) {
    throw Object.assign(new Error('Select a document, course, or enter a topic to generate a quiz.'), { statusCode: 400 });
  }

  const systemPrompt = [
    'You are SkillVerse AI Assessment Engine.',
    `Generate ${safeCount} unique ${difficulty} multiple-choice questions.`,
    'Every question MUST have 4 distinct options and a valid integer correctIndex (0, 1, 2, or 3).',
    'Base questions strictly on the provided source when present, and cite sourcePages accurately.',
    'Do not repeat or paraphrase duplicate questions.',
    'Return ONLY a valid JSON array: [{"question":"...","options":["...","...","...","..."],"correctIndex":0,"explanation":"...","topic":"...","difficulty":"Easy|Medium|Hard","sourcePages":[1]}]',
  ].join(' ');

  const userPrompt = `Topic: ${topic || ctx.sourceLabel}\nDifficulty: ${difficulty}\nAvailable Pages: ${ctx.sourcePages.join(', ') || '1'}\n${ctx.contextText ? `\nSource Content:\n${ctx.contextText}` : ''}`;

  const raw = await callGeminiStudy(systemPrompt, userPrompt, Math.min(8000, Math.max(2800, safeCount * 300)), '', true);
  const parsed = extractJsonBlock(raw, true);
  const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.questions) ? parsed.questions : [];

  const seenStems = new Set();
  const validated = [];
  function validate(items) {
    for (const item of items) {
      const qText = String(item?.question || '').trim();
      const stemKey = qText.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').slice(0, 80);
      if (!qText || seenStems.has(stemKey)) continue;

      const optsArr = Array.isArray(item?.options) ? item.options.map((o) => String(o || '').trim()).filter(Boolean) : [];
      const uniqueOpts = Array.from(new Set(optsArr)).slice(0, 4);
      if (uniqueOpts.length < 4) continue;

      let cIdx = item?.correctIndex == null || item.correctIndex === '' ? NaN : Number(item.correctIndex);
      if (!Number.isInteger(cIdx) || cIdx < 0 || cIdx >= uniqueOpts.length) {
        if (item?.correctAnswer) {
          const foundIdx = uniqueOpts.findIndex((o) => o.toLowerCase() === String(item.correctAnswer).trim().toLowerCase());
          if (foundIdx < 0) continue;
          cIdx = foundIdx;
        } else {
          continue;
        }
      }

      seenStems.add(stemKey);
      validated.push({
        id: `q_${validated.length + 1}_${Math.random().toString(36).slice(2, 6)}`,
        question: qText,
        options: uniqueOpts,
        correctIndex: cIdx,
        explanation: String(item?.explanation || 'Review the referenced study section for full details.').trim(),
        topic: String(item?.topic || topic || ctx.sourceLabel).trim(),
        difficulty: String(item?.difficulty || difficulty).trim(),
        sourcePages: Array.isArray(item?.sourcePages)
          ? item.sourcePages.map(Number).filter((n) => Number.isFinite(n) && n > 0)
          : ctx.sourcePages.slice(0, 2),
      });
      if (validated.length >= safeCount) break;
    }

  }
  validate(list);
  const recall = validated.length === 0;
  if (recall) validate(await recallExercises(ctx, topic, safeCount));
  if (validated.length === 0) {
    throw Object.assign(new Error('Quiz generation is unavailable. Try a more specific topic or paste a longer passage in Smart Notes.'), {
      statusCode: 422,
    });
  }

  const id = `quiz_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const saved = await studyRepository.saveDoc('studyQuizzes', id, {
    userId: uid,
    title: `${topic || ctx.sourceLabel} (${difficulty})`,
    topic: topic || ctx.sourceLabel,
    difficulty,
    timerMinutes: Math.min(120, Math.max(1, Number(timerMinutes) || 10)),
    documentId: ctx.documentId,
    workspaceId: ctx.workspaceId,
    courseId,
    chapterId,
    grounded: ctx.hasGroundedContent,
    recall,
    questions: validated,
    createdAt: new Date().toISOString(),
  });

  await logStudyActivity(uid, {
    type: 'quiz_generated',
    quizId: id,
    documentId: ctx.documentId,
    title: `Generated ${validated.length}-question quiz: ${saved.title}`,
  });

  return saved;
}

export async function submitQuizAttempt(uid, quiz, answers = {}, timeSpentSeconds = 0) {
  const results = (quiz.questions || []).map((q) => {
    const selected = answers[q.id] !== undefined && answers[q.id] !== null ? Number(answers[q.id]) : -1;
    const isCorrect = selected === Number(q.correctIndex);
    return {
      questionId: q.id,
      question: q.question,
      options: q.options,
      selectedIndex: selected,
      correctIndex: Number(q.correctIndex),
      isCorrect,
      explanation: q.explanation,
      topic: q.topic || quiz.topic,
      sourcePages: q.sourcePages || [],
    };
  });

  const correctCount = results.filter((r) => r.isCorrect).length;
  const totalCount = results.length || 1;
  const scorePct = Math.round((correctCount / totalCount) * 100);
  const weakTopics = Array.from(new Set(results.filter((r) => !r.isCorrect).map((r) => r.topic).filter(Boolean)));

  const attemptId = `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const attempt = await studyRepository.saveDoc('quizAttempts', attemptId, {
    userId: uid,
    quizId: quiz.id,
    quizTitle: quiz.title,
    documentId: quiz.documentId || '',
    courseId: quiz.courseId || '',
    score: correctCount,
    total: totalCount,
    percentage: scorePct,
    timeSpentSeconds: Math.max(0, Number(timeSpentSeconds) || 0),
    weakTopics,
    results,
    createdAt: new Date().toISOString(),
  });

  await logStudyActivity(uid, {
    type: 'quiz_completed',
    quizId: quiz.id,
    attemptId,
    title: `Scored ${scorePct}% on ${quiz.title}`,
  });

  return attempt;
}

// â”€â”€â”€ STEP 5: FLASHCARDS & SPACED REPETITION â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export async function generateFlashcardDeck(uid, opts = {}) {
  const {
    documentId = '',
    workspaceId = '',
    courseId = '',
    chapterId = '',
    noteId = '',
    selectedText = '',
    topic = '',
    count = 8,
  } = opts;

  const safeCount = Math.min(25, Math.max(2, Number(count) || 8));
  const ctx = await buildSourceContext(uid, {
    documentId,
    workspaceId,
    courseId,
    chapterId,
    noteId,
    selectedText,
    topic,
    queryText: topic || 'key terms definitions formulas concepts',
  });

  if (!ctx.hasGroundedContent && !topic) {
    throw Object.assign(new Error('Provide a document, chapter, note, selected text, or topic.'), { statusCode: 400 });
  }

  const topicLabel = String(topic || ctx.sourceLabel || 'General Study Topic').trim();
  const systemPrompt = [
    'You are a creative, world-class learning designer who creates high-retention, voice-friendly study flashcards for ANY topic (tech, science, math, history, medicine, law, business, languages, exams, or everyday skills).',
    `Generate exactly ${safeCount} diverse flashcards adapted specifically to the given topic and source content.`,
    'Mix card styles creatively across the deck:',
    '1. Core Concept / Term (clear, crisp definition)',
    '2. Analogy / Intuition ("Think of it like..." memory hook)',
    '3. Why / How Mechanism (cause-and-effect understanding)',
    '4. Real-World Application (concrete example or scenario)',
    '5. Common Mistake / Exam Trap (what learners confuse)',
    '6. Quick Recall Check (short active-recall prompt)',
    'Write answers concisely (1–3 natural sentences) so they read aloud smoothly with text-to-speech. Avoid raw markdown symbols or heavy formatting.',
    'Return ONLY a valid JSON array: [{"front":"concise question or term","back":"clear, memorable, voice-friendly answer","sourcePage":1,"tag":"concept|analogy|example|trap|recall"}].',
  ].join('\n');

  let raw = '';
  try {
    raw = await callGeminiStudy(
      systemPrompt,
      `Topic: ${topicLabel}\nAvailable Pages: ${ctx.sourcePages.join(', ') || '1'}\n${ctx.contextText ? `\nSource:\n${ctx.contextText}` : '\n(No source document attached — use accurate general knowledge for this universal topic.)'}`,
      2600
    );
  } catch {
    raw = '';
  }

  const parsed = extractJsonBlock(raw, true);
  let list = Array.isArray(parsed) ? parsed : [];
  if (list.length === 0) {
    const universalTemplates = [
      { front: `In simple words, what is ${topicLabel}?`, back: `${topicLabel} is a core concept you can break into its goal, key building blocks, and how it applies in real problems. Anchor it by stating its purpose in one clear sentence.`, tag: 'concept' },
      { front: `Think of an analogy: how does ${topicLabel} behave in everyday life?`, back: `Connect ${topicLabel} to a familiar system with inputs, rules, and outputs. Comparing new ideas to something you already know speeds up recall.`, tag: 'analogy' },
      { front: `Why does ${topicLabel} matter in practice?`, back: `Understanding ${topicLabel} helps you solve problems faster, make stronger decisions, and avoid guesswork when facing real-world or exam scenarios.`, tag: 'example' },
      { front: `What are the key components to remember inside ${topicLabel}?`, back: `Group ${topicLabel} into three buckets: foundational rules, common tools or methods, and the exact outcome it produces.`, tag: 'concept' },
      { front: `What is a common mistake beginners make with ${topicLabel}?`, back: `Memorizing definitions of ${topicLabel} without testing them on a real example. Always pair theory with one concrete case.`, tag: 'trap' },
      { front: `How do you apply ${topicLabel} step by step?`, back: `First define the problem, second pick the right rule or method from ${topicLabel}, third execute cleanly, and fourth verify the result.`, tag: 'example' },
      { front: `How would you explain ${topicLabel} to a friend in 15 seconds?`, back: `Start with what problem ${topicLabel} solves, give one crisp real-life example, and summarize the main takeaway without jargon.`, tag: 'recall' },
      { front: `What is the best quick self-test for ${topicLabel}?`, back: `Close your notes and list one definition, one real example, and one common pitfall of ${topicLabel} from memory.`, tag: 'recall' },
    ];
    list = universalTemplates.slice(0, safeCount);
  }

  const nowIso = new Date().toISOString();
  const cards = list.slice(0, safeCount).map((c, idx) => ({
    id: `fc_${Date.now()}_${idx + 1}_${Math.random().toString(36).slice(2, 5)}`,
    front: String(c?.front || '').trim(),
    back: String(c?.back || '').trim(),
    sourcePage: Number(c?.sourcePage) || ctx.sourcePages[0] || 1,
    status: 'new',
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    nextReviewAt: nowIso,
    lastReviewedAt: null,
  })).filter((c) => c.front && c.back);

  const deckId = `deck_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const deck = await studyRepository.saveDoc('flashcardDecks', deckId, {
    userId: uid,
    title: topic || `Flashcards: ${ctx.sourceLabel}`,
    sourceLabel: ctx.sourceLabel,
    documentId: ctx.documentId,
    workspaceId: ctx.workspaceId,
    courseId,
    chapterId,
    cards,
    reviewHistory: [],
    createdAt: nowIso,
  });

  await logStudyActivity(uid, {
    type: 'flashcards_generated',
    deckId,
    documentId: ctx.documentId,
    title: `Created flashcard deck: ${deck.title} (${cards.length} cards)`,
  });

  return deck;
}

export async function reviewFlashcard(uid, deck, cardId, outcome) {
  const now = new Date();
  const isKnown = outcome === 'known';
  let found = false;
  const updatedCards = (deck.cards || []).map((c) => {
    if (c.id !== cardId) return c;
    found = true;
    let repetitions = Number(c.repetitions) || 0;
    let easeFactor = Number(c.easeFactor) || 2.5;
    let intervalDays = Number(c.intervalDays) || 0;

    if (isKnown) {
      repetitions += 1;
      intervalDays = repetitions === 1 ? 1 : repetitions === 2 ? 6 : Math.round(intervalDays * easeFactor);
      easeFactor = Math.max(1.3, Number((easeFactor + 0.1).toFixed(2)));
    } else {
      repetitions = 0;
      intervalDays = 1;
      easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(2)));
    }

    const nextDate = new Date(now.getTime() + intervalDays * 86400000).toISOString();
    return {
      ...c,
      status: isKnown ? 'known' : 'review',
      repetitions,
      easeFactor,
      intervalDays,
      lastReviewedAt: now.toISOString(),
      nextReviewAt: nextDate,
    };
  });

  if (!found) {
    throw Object.assign(new Error('Card not found in deck'), { statusCode: 404 });
  }

  const history = [
    ...(Array.isArray(deck.reviewHistory) ? deck.reviewHistory.slice(-49) : []),
    { cardId, outcome: isKnown ? 'known' : 'review_again', reviewedAt: now.toISOString() },
  ];

  return studyRepository.saveDoc('flashcardDecks', deck.id, {
    ...deck,
    cards: updatedCards,
    reviewHistory: history,
  });
}

// â”€â”€â”€ STEP 6: VIDEO LEARNING & YOUTUBE DATA API v3 â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function readYtCache() {
  try {
    if (!fs.existsSync(YT_CACHE_PATH)) return {};
    return JSON.parse(fs.readFileSync(YT_CACHE_PATH, 'utf8') || '{}');
  } catch {
    return {};
  }
}

function writeYtCache(cache) {
  try {
    fs.mkdirSync(path.dirname(YT_CACHE_PATH), { recursive: true });
    fs.writeFileSync(YT_CACHE_PATH, JSON.stringify(cache, null, 2), 'utf8');
  } catch {}
}

export function normalizeYouTubeSearchTopic(raw = '') {
  return normalizeTopicGateway(raw);
}

export async function searchYouTubeEducational(opts = {}) {
  return searchYouTubeOptimized(opts);
}


export async function generateAiVideoPlaylist(uid, course) {
  const items = [];
  items.push({
    id: `vitem_overview_${Date.now()}`,
    type: 'overview',
    chapterTitle: 'Course Overview',
    lessonId: '',
    title: `${course.title} â€” Course Overview`,
    summary: course.overview || '',
    estimatedMinutes: 5,
    sourcePages: [],
    renderStatus: 'pending_phase3_render',
    playable: false,
    videoUrl: null,
    completed: false,
  });

  for (const ch of course.chapters || []) {
    for (const ls of ch.lessons || []) {
      items.push({
        id: `vitem_${ls.id}`,
        type: 'lesson',
        chapterId: ch.id,
        chapterTitle: ch.title,
        lessonId: ls.id,
        title: ls.title,
        summary: ls.summary || '',
        estimatedMinutes: ls.estimatedMinutes || 15,
        sourcePages: ls.sourcePages || [],
        renderStatus: 'pending_phase3_render',
        playable: false,
        videoUrl: null,
        completed: Boolean(ls.completed),
      });
    }
  }

  const playlistId = `pl_ai_${course.id}`;
  return studyRepository.saveDoc('studyPlaylists', playlistId, {
    userId: uid,
    type: 'ai_video',
    courseId: course.id,
    title: `${course.title} â€” AI Video Plan`,
    documentId: course.documentId || '',
    items,
    createdAt: new Date().toISOString(),
  });
}

export async function summarizeVideoLesson(uid, { title, description = '', documentId = '', courseId = '' }) {
  const ctx = await buildSourceContext(uid, {
    documentId,
    courseId,
    topic: title,
    queryText: title,
  });

  const sourceUsed = ctx.hasGroundedContent ? 'document_chunks' : 'video_metadata';
  const promptInput = ctx.hasGroundedContent
    ? `Video Title: ${title}\nGrounded Document Context:\n${ctx.contextText}`
    : `Video Title: ${title}\nVideo Description Metadata:\n${description || 'No description metadata available.'}`;

  const summary = await callGeminiStudy(
    'Summarize this study video topic concisely using bullet points and key takeaways. Never invent a video transcript. Stick strictly to the provided context.',
    promptInput,
    900
  );

  return {
    summary: summary || description || `Summary unavailable for "${title}".`,
    sourceUsed,
    sourceLabel: ctx.hasGroundedContent ? ctx.sourceLabel : 'YouTube Video Metadata',
  };
}

function formatMmSs(sec = 0) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function parseVideoFollowUps(raw = '') {
  const match = String(raw).match(/<<<FOLLOWUPS>>>([\s\S]*?)<<<END_FOLLOWUPS>>>/);
  if (!match) return { cleanReply: String(raw || '').trim(), followUps: [] };
  const cleanReply = String(raw).replace(/<<<FOLLOWUPS>>>[\s\S]*?<<<END_FOLLOWUPS>>>/, '').trim();
  let followUps = [];
  try {
    const parsed = JSON.parse(match[1].trim());
    if (Array.isArray(parsed)) {
      followUps = parsed.map((q) => String(q || '').trim()).filter(Boolean).slice(0, 3);
    }
  } catch (_) {}
  return { cleanReply, followUps };
}

async function fetchYouTubeTimestampedTranscript(videoId) {
  if (!videoId) return '';
  const urls = [
    `https://www.youtube.com/api/timedtext?v=${encodeURIComponent(videoId)}&lang=en`,
    `https://www.youtube.com/api/timedtext?v=${encodeURIComponent(videoId)}&lang=en&kind=asr`,
    `https://www.youtube.com/api/timedtext?v=${encodeURIComponent(videoId)}&lang=hi`,
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
      if (!res.ok) continue;
      const xml = await res.text();
      if (!xml || !xml.includes('<text')) continue;
      const lines = [...xml.matchAll(/<text\s+start="([\d.]+)"[^>]*>([\s\S]*?)<\/text>/g)].map((m) => {
        const ts = formatMmSs(parseFloat(m[1]));
        const txt = m[2]
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&#39;/g, "'")
          .replace(/&quot;/g, '"')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        return txt ? `[${ts}] ${txt}` : '';
      }).filter(Boolean);
      if (lines.length > 0) return lines.join('\n').slice(0, 12000);
    } catch (_) {}
  }
  return '';
}

async function callGeminiWithYouTubeVideo({ videoId, systemPrompt, userPrompt, maxTokens = 1400 }) {
  const geminiKey = (env.GEMINI_API_KEY || '').trim();
  if (!geminiKey || !videoId) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 32000);
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [
          {
            role: 'user',
            parts: [
              { fileData: { fileUri: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}` } },
              { text: userPrompt },
            ],
          },
        ],
        generationConfig: { temperature: 0.25, maxOutputTokens: maxTokens, thinkingConfig: { thinkingBudget: 0 } },
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const txt = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
    return txt || null;
  } catch (err) {
    logger.warn({ err: err.message }, 'Gemini YouTube video understanding call failed');
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function askVideoTeacherAi(uid, payload = {}) {
  const {
    videoId = '',
    source = 'ai_lesson', // 'ai_lesson' | 'youtube'
    title = '',
    channelTitle = '',
    description = '',
    timestampSec = 0,
    action = 'ask',
    question = '',
    history = [],
    transcript = '',
    documentId = '',
  } = payload;

  const tsLabel = formatMmSs(timestampSec);
  const actionMap = {
    summarize: 'Provide a structured, concise summary of this video with [mm:ss] timestamp references.',
    key_concepts: 'List the key concepts, formulas, or definitions taught in this video with [mm:ss] timestamps.',
    explain_simply: `Explain the concept being taught around ${tsLabel} in simple, intuitive terms with a concrete example.`,
    explain_again: `Re-explain the concept being taught around ${tsLabel} from a fresh angle, step by step, so it is crystal clear.`,
    simplify: `Simplify the concept being taught around ${tsLabel} into beginner-friendly language with short bullet points and an everyday analogy.`,
    give_example: `Give 1-2 clear, practical real-world or worked examples illustrating the concept taught around ${tsLabel}.`,
    timestamp_help: `Focus specifically on what is explained at ${tsLabel} in this video and clarify it step by step.`,
    generate_notes: 'Generate clean, well-structured Markdown study notes from this video with headings, bullet points, formulas, and [mm:ss] timestamps.',
  };
  const effectiveQuestion = String(question || '').trim() || actionMap[action] || 'Summarize this video.';

  const historyBlock = Array.isArray(history) && history.length > 0
    ? `\nRecent Conversation:\n${history.slice(-6).map((h) => `${h.role === 'user' ? 'Student' : 'AI'}: ${String(h.content || '').slice(0, 400)}`).join('\n')}`
    : '';

  const sysPrompt = [
    'You are SkillVerse AI Video Assistant.',
    'Answer ONLY using actual video content (stored narration script, transcript, or YouTube video understanding).',
    'Never fabricate or guess video content from the title alone.',
    'Include clickable [mm:ss] timestamp references (e.g. [0:32], [2:15]) wherever supported by the script/video.',
    'At the very end of your reply, append 3 concise, relevant follow-up questions about THIS video inside:',
    '<<<FOLLOWUPS>>>["Question 1?","Question 2?","Question 3?"]<<<END_FOLLOWUPS>>>',
  ].join(' ');

  if (source === 'ai_lesson') {
    const lesson = videoId ? await studyRepository.getDocById('studyVideoLessons', videoId) : null;
    if (lesson && lesson.userId && lesson.userId !== uid) {
      throw Object.assign(new Error('Forbidden'), { statusCode: 403 });
    }
    const scenes = Array.isArray(lesson?.scenes) ? lesson.scenes : [];
    const scriptLines = scenes.map((sc, i) =>
      `[${formatMmSs(sc.startSec)}-${formatMmSs(sc.endSec)}] Scene ${i + 1} (${sc.heading || 'Segment'}): ${sc.narration || ''}`
    );
    const activeScene = scenes.find((sc) => timestampSec >= Number(sc.startSec || 0) && timestampSec < Number(sc.endSec || 0)) || scenes[0];

    const hasScript = scriptLines.length > 0 || Boolean(lesson?.introduction) || Boolean(lesson?.recap) || Boolean(transcript);
    if (!hasScript) {
      return {
        contentAvailable: false,
        sourceUsed: 'unavailable',
        answer: 'This AI lesson does not have a stored narration script or transcript yet, so I cannot summarize it without guessing.',
        followUps: [],
      };
    }

    const docChunks = documentId || lesson?.documentId
      ? await queryStudyChunks({ uid, queryText: effectiveQuestion, documentId: documentId || lesson.documentId, topK: 3 }).catch(() => [])
      : [];

    const userPrompt = [
      `AI Lesson Title: ${lesson?.title || title}`,
      `Current Playback Timestamp: ${tsLabel}${activeScene ? ` (Active Scene: ${activeScene.heading})` : ''}`,
      lesson?.introduction ? `Introduction: ${lesson.introduction}` : '',
      lesson?.objectives?.length ? `Objectives: ${lesson.objectives.join('; ')}` : '',
      scriptLines.length ? `\nTimestamped Narration Script:\n${scriptLines.join('\n')}` : '',
      lesson?.recap ? `Recap: ${lesson.recap}` : '',
      docChunks.length ? `\nSource PDF Context:\n${docChunks.map((c) => `[p.${c.page}] ${c.excerpt}`).join('\n')}` : '',
      historyBlock,
      `\nStudent Request: ${effectiveQuestion}`,
    ].filter(Boolean).join('\n');

    const raw = await callGeminiStudy(sysPrompt, userPrompt, 1400);
    if (!raw) {
      return {
        contentAvailable: false,
        sourceUsed: 'unavailable',
        answer: 'The AI service is temporarily unavailable. Please retry in a moment.',
        followUps: [],
      };
    }
    const { cleanReply, followUps } = parseVideoFollowUps(raw);
    return {
      contentAvailable: true,
      sourceUsed: 'ai_lesson_script',
      sourceLabel: `AI Lesson Script (${scenes.length} scenes)`,
      answer: cleanReply,
      followUps,
    };
  }

  // YouTube Video path: try live YouTube transcript + Gemini native YouTube video understanding
  const ytTranscript = String(transcript || '').trim() || (await fetchYouTubeTimestampedTranscript(videoId));
  const ytPrompt = [
    `YouTube Video: ${title || videoId}${channelTitle ? ` by ${channelTitle}` : ''}`,
    `Current Playback Timestamp: ${tsLabel}`,
    ytTranscript ? `\nAccessible Captions/Transcript:\n${ytTranscript}` : '',
    description ? `\nVideo Description:\n${String(description).slice(0, 900)}` : '',
    historyBlock,
    `\nStudent Request: ${effectiveQuestion}`,
    !ytTranscript
      ? '\nIMPORTANT: If you cannot access the actual audio/visual content of this YouTube video, state clearly that the video content is unavailable instead of guessing from the title.'
      : '',
  ].filter(Boolean).join('\n');

  let raw = await callGeminiWithYouTubeVideo({
    videoId,
    systemPrompt: sysPrompt,
    userPrompt: ytPrompt,
    maxTokens: 1400,
  });
  let sourceUsed = raw ? 'youtube_video' : 'unavailable';

  if (!raw && ytTranscript) {
    raw = await callGeminiStudy(sysPrompt, ytPrompt, 1400);
    if (raw) sourceUsed = 'youtube_transcript';
  }

  if (!raw) {
    return {
      contentAvailable: false,
      sourceUsed: 'unavailable',
      sourceLabel: 'Unavailable',
      answer: 'Video content and captions could not be accessed for this YouTube video (it may restrict captions or external video analysis). Please try another video or use an AI-generated lesson.',
      followUps: [],
    };
  }

  const { cleanReply, followUps } = parseVideoFollowUps(raw);
  return {
    contentAvailable: true,
    sourceUsed,
    sourceLabel: sourceUsed === 'youtube_video' ? 'YouTube Video + Captions' : 'YouTube Captions',
    answer: cleanReply,
    followUps,
  };
}

// â”€â”€â”€ STEP 7: LEARNING TRACKER & ANALYTICS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export async function getLearningTrackerSummary(uid) {
  const [courses, attempts, decks, playlists, notes, progress, activities] = await Promise.all([
    studyRepository.listUserDocs('studyCourses', uid),
    studyRepository.listUserDocs('quizAttempts', uid),
    studyRepository.listUserDocs('flashcardDecks', uid),
    studyRepository.listUserDocs('studyPlaylists', uid),
    studyRepository.listUserDocs('studyNotes', uid),
    studyRepository.listUserDocs('studyReadingProgress', uid),
    studyRepository.listUserDocs('studyActivity', uid),
  ]);

  let completedLessons = 0;
  let totalLessons = 0;
  const completedTopics = [];
  const remainingLessons = [];

  for (const c of courses) {
    for (const ch of c.chapters || []) {
      for (const ls of ch.lessons || []) {
        totalLessons += 1;
        if (ls.completed) {
          completedLessons += 1;
          completedTopics.push({ courseId: c.id, courseTitle: c.title, lessonId: ls.id, title: ls.title });
        } else {
          remainingLessons.push({
            courseId: c.id,
            courseTitle: c.title,
            chapterTitle: ch.title,
            lessonId: ls.id,
            title: ls.title,
            estimatedMinutes: ls.estimatedMinutes || 15,
          });
        }
      }
    }
  }

  const quizAveragePct = attempts.length
    ? Math.round(attempts.reduce((s, a) => s + Number(a.percentage || 0), 0) / attempts.length)
    : 0;

  const weakTopicCounts = new Map();
  for (const a of attempts) {
    for (const wt of a.weakTopics || []) {
      weakTopicCounts.set(wt, (weakTopicCounts.get(wt) || 0) + 1);
    }
  }
  const weakTopics = Array.from(weakTopicCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([topic, misses]) => ({ topic, misses }));

  let totalCards = 0;
  let knownCards = 0;
  let dueReviewCards = 0;
  const nowMs = Date.now();
  for (const d of decks) {
    for (const c of d.cards || []) {
      totalCards += 1;
      if (c.status === 'known') knownCards += 1;
      if (!c.nextReviewAt || new Date(c.nextReviewAt).getTime() <= nowMs) dueReviewCards += 1;
    }
  }

  const ytPlaylists = playlists.filter((p) => p.type === 'youtube');
  const watchedVideos = ytPlaylists.reduce(
    (s, p) => s + (p.items || []).filter((i) => i.completed).length,
    0
  );
  const totalSavedVideos = ytPlaylists.reduce((s, p) => s + (p.items || []).length, 0);

  const totalStudySeconds = progress.reduce((s, p) => s + Number(p.studySeconds || 0), 0);

  const continueLearning = [];
  if (remainingLessons[0]) {
    continueLearning.push({
      kind: 'course_lesson',
      title: remainingLessons[0].title,
      subtitle: `${remainingLessons[0].courseTitle} â€¢ ${remainingLessons[0].chapterTitle}`,
      courseId: remainingLessons[0].courseId,
      view: 'courses',
    });
  }
  if (dueReviewCards > 0 && decks[0]) {
    continueLearning.push({
      kind: 'flashcards',
      title: `Review ${dueReviewCards} due flashcards`,
      subtitle: decks[0].title,
      deckId: decks[0].id,
      view: 'flashcards',
    });
  }
  if (weakTopics[0]) {
    continueLearning.push({
      kind: 'quiz_retry',
      title: `Practice weak topic: ${weakTopics[0].topic}`,
      subtitle: `${weakTopics[0].misses} missed question(s) in recent quizzes`,
      topic: weakTopics[0].topic,
      view: 'quizzes',
    });
  }

  return {
    metrics: {
      totalCourses: courses.length,
      completedLessons,
      totalLessons,
      quizAttemptsCount: attempts.length,
      quizAveragePct,
      totalDecks: decks.length,
      totalCards,
      knownCards,
      dueReviewCards,
      watchedVideos,
      totalSavedVideos,
      savedNotes: notes.length,
      totalStudySeconds,
    },
    completedTopics: completedTopics.slice(0, 20),
    remainingLessons: remainingLessons.slice(0, 20),
    weakTopics: weakTopics.slice(0, 10),
    recentAttempts: [...attempts]
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
      .slice(0, 10),
    continueLearning,
    recentActivity: [...activities]
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
      .slice(0, 15),
  };
}
