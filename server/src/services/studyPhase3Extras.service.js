import { callGeminiStudy, logStudyActivity, queryStudyChunks, studyRepository } from './studyStudio.service.js';
import { getLearningTrackerSummary } from './studyStudioPhase2.service.js';

function reconstructOpenAlexAbstract(invertedIdx = null) {
  if (!invertedIdx || typeof invertedIdx !== 'object') return '';
  const words = [];
  for (const [word, positions] of Object.entries(invertedIdx)) {
    if (Array.isArray(positions)) {
      for (const pos of positions) words[pos] = word;
    }
  }
  return words.filter(Boolean).join(' ').slice(0, 450);
}

async function fetchOpenAlexWorks(query, limit = 4) {
  try {
    const url = `https://api.openalex.org/works?search=${encodeURIComponent(query)}&per-page=${limit}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const json = await res.json();
    return (json.results || []).map((w) => ({
      source: 'OpenAlex',
      title: w.title || 'Untitled Paper',
      year: w.publication_year || '',
      url: w.doi || w.id || '',
      snippet: reconstructOpenAlexAbstract(w.abstract_inverted_index),
    }));
  } catch {
    return [];
  }
}

async function fetchArxivWorks(query, limit = 4) {
  try {
    const url = `https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(query)}&start=0&max_results=${limit}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const xml = await res.text();
    const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)];
    return entries.map((m) => {
      const block = m[1];
      const title = (block.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '').replace(/\s+/g, ' ').trim();
      const id = (block.match(/<id>([\s\S]*?)<\/id>/)?.[1] || '').trim();
      const summary = (block.match(/<summary>([\s\S]*?)<\/summary>/)?.[1] || '').replace(/\s+/g, ' ').trim().slice(0, 400);
      return { source: 'arXiv', title, url: id, snippet: summary };
    });
  } catch {
    return [];
  }
}

// ─── DEEP RESEARCH ────────────────────────────────────────────────────────────
export async function runDeepResearch(uid, { question, documentId = '', workspaceId = '', includeExternal = true }) {
  if (!question || !String(question).trim()) {
    throw Object.assign(new Error('Research question is required'), { statusCode: 400 });
  }

  const docChunks = await queryStudyChunks({
    uid,
    queryText: question,
    documentId,
    workspaceId,
    topK: 6,
  });

  const externalWorks = includeExternal
    ? [...(await fetchOpenAlexWorks(question, 3)), ...(await fetchArxivWorks(question, 3))]
    : [];

  const docEvidence = docChunks.map((c, idx) => ({
    id: `doc_${idx + 1}`,
    documentId: c.documentId,
    title: c.title || 'Uploaded Document',
    page: c.page || 1,
    excerpt: String(c.excerpt || '').slice(0, 280),
  }));

  const prompt = [
    `Research Question: ${question}`,
    docEvidence.length
      ? `\nUploaded Document Evidence:\n${docEvidence.map((d) => `[${d.id} | ${d.title} p.${d.page}]: ${d.excerpt}`).join('\n')}`
      : '\nUploaded Document Evidence: None matched.',
    externalWorks.length
      ? `\nExternal Academic Sources:\n${externalWorks.map((e, i) => `[ext_${i + 1} | ${e.source} | ${e.title} | ${e.url}]: ${e.snippet}`).join('\n')}`
      : '\nExternal Academic Sources: None retrieved.',
  ].join('\n');

  const report = await callGeminiStudy(
    'You are SkillVerse Deep Research Analyst. Produce a structured Markdown research report with Executive Summary, Document Evidence Findings, External Literature Comparison, and Key Takeaways. Clearly separate Document Evidence from External Sources. Never invent URLs or DOIs not present in the provided sources.',
    prompt,
    2200
  );

  const id = `res_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const session = await studyRepository.saveDoc('studyResearchSessions', id, {
    userId: uid,
    question: String(question).trim(),
    documentId,
    workspaceId,
    includeExternal: Boolean(includeExternal),
    report: report || 'Research synthesis unavailable.',
    documentCitations: docEvidence,
    externalCitations: externalWorks,
    createdAt: new Date().toISOString(),
  });

  await logStudyActivity(uid, {
    type: 'deep_research',
    researchId: id,
    title: `Deep Research: ${session.question.slice(0, 60)}`,
  });

  return session;
}

// ─── INTELLIGENT STUDY PLANNER ────────────────────────────────────────────────
export async function generateIntelligentStudyPlan(uid, opts = {}) {
  const {
    title = 'Exam Study Plan',
    subjects = [],
    examDate = '',
    dailyHours = 2,
    targetTopics = [],
    priority = 'High',
    preferredDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  } = opts;

  const tracker = await getLearningTrackerSummary(uid);
  const weakTopics = (tracker.weakTopics || []).map((w) => w.topic);
  const remainingLessons = (tracker.remainingLessons || []).map((l) => l.title);
  const dueCards = tracker.metrics?.dueReviewCards || 0;

  const safeDailyMinutes = Math.min(720, Math.max(30, Math.round((Number(dailyHours) || 2) * 60)));
  const subjectList = Array.isArray(subjects) && subjects.length ? subjects : ['Core Subject'];
  const topicPool = Array.from(
    new Set([
      ...(Array.isArray(targetTopics) ? targetTopics : []),
      ...weakTopics,
      ...remainingLessons,
      ...subjectList,
    ].filter(Boolean))
  );

  const daysCount = examDate
    ? Math.min(21, Math.max(3, Math.ceil((new Date(examDate).getTime() - Date.now()) / 86400000)))
    : 7;

  const activeDays = Array.isArray(preferredDays) && preferredDays.length ? preferredDays : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const tasks = [];

  for (let i = 0; i < daysCount; i++) {
    const dt = new Date(Date.now() + i * 86400000);
    const dayName = dayNames[dt.getDay()];
    if (!activeDays.includes(dayName) && i > 0) continue;

    const dateStr = dt.toISOString().slice(0, 10);
    const mainTopic = topicPool[i % Math.max(1, topicPool.length)] || subjectList[0];

    // Strictly cap allocated minutes <= safeDailyMinutes
    const focusMin = Math.round(safeDailyMinutes * 0.55);
    const practiceMin = Math.round(safeDailyMinutes * 0.25);
    const reviewMin = Math.max(15, safeDailyMinutes - focusMin - practiceMin);

    tasks.push({
      id: `ptask_${i}_1`,
      date: dateStr,
      dayName,
      kind: 'study',
      title: `Study & Notes: ${mainTopic}`,
      minutes: focusMin,
      completed: false,
    });
    tasks.push({
      id: `ptask_${i}_2`,
      date: dateStr,
      dayName,
      kind: weakTopics.includes(mainTopic) ? 'weak_quiz' : 'quiz',
      title: weakTopics.includes(mainTopic) ? `Weak-Topic Quiz Drill: ${mainTopic}` : `Practice Quiz: ${mainTopic}`,
      minutes: practiceMin,
      completed: false,
    });
    if (dueCards > 0 || i % 2 === 1) {
      tasks.push({
        id: `ptask_${i}_3`,
        date: dateStr,
        dayName,
        kind: 'flashcards',
        title: `Flashcard Spaced Repetition (${dueCards || 'Active'} cards)`,
        minutes: reviewMin,
        completed: false,
      });
    }
  }

  const id = `plan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const plan = await studyRepository.saveDoc('studyPlans', id, {
    userId: uid,
    title: String(title).trim(),
    subjects: subjectList,
    examDate,
    dailyHours: Number(dailyHours) || 2,
    dailyMinutesCap: safeDailyMinutes,
    priority,
    preferredDays: activeDays,
    weakTopicsUsed: weakTopics,
    tasks,
    createdAt: new Date().toISOString(),
  });

  await logStudyActivity(uid, {
    type: 'study_plan_created',
    planId: id,
    title: `Created study plan: ${plan.title}`,
  });

  return plan;
}
