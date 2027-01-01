import { recallExercises } from './studyRecall.service.js';
import {
  fsrs,
  generatorParameters,
  createEmptyCard,
  Rating,
  State,
} from 'ts-fsrs';
import {
  callGeminiStudy,
  logStudyActivity,
  studyRepository,
} from './studyStudio.service.js';
import {
  buildSourceContext,
  extractJsonBlock,
} from './studyStudioPhase2.service.js';
import { researchTopicWeb } from './smartNotesResearch.service.js';

const AMBIGUOUS_CS_TOPICS = [
  { rx: /^strings?$/i, resolved: 'Strings in Programming (Java/DSA character arrays, zero-based indexing, charAt, substring, immutability, StringBuilder)', domain: 'Computer Science / Programming' },
  { rx: /^arrays?$/i, resolved: 'Arrays in Programming & DSA (contiguous memory, zero-based indexing, traversal, two pointers, time complexity)', domain: 'Computer Science / DSA' },
  { rx: /^trees?$/i, resolved: 'Tree Data Structures (Binary Tree, BST, Inorder/Preorder/Postorder traversal, height)', domain: 'Computer Science / DSA' },
  { rx: /^graphs?$/i, resolved: 'Graph Data Structures & Algorithms (BFS, DFS, adjacency list, shortest path)', domain: 'Computer Science / DSA' },
  { rx: /^stacks?$/i, resolved: 'Stack Data Structure (LIFO, push/pop/peek, recursion call stack)', domain: 'Computer Science / DSA' },
  { rx: /^queues?$/i, resolved: 'Queue Data Structure (FIFO, enqueue/dequeue, circular queue, BFS)', domain: 'Computer Science / DSA' },
  { rx: /^linked\s*lists?$/i, resolved: 'Linked List Data Structure (nodes, next pointers, head/tail, insertion/reversal)', domain: 'Computer Science / DSA' },
  { rx: /^hash(?:ing|map|table)?s?$/i, resolved: 'Hashing & Hash Tables (hash functions, collisions, O(1) lookup)', domain: 'Computer Science / DSA' },
];

export function resolveAcademicTopicContext(topic = '', { subject = '', sourceLabel = '' } = {}) {
  const raw = String(topic || '').trim();
  const ctxHint = `${subject} ${sourceLabel}`.toLowerCase();
  const isNonCs = /\b(physics|music|guitar|violin|botany|forestry|biology|chemistry)\b/i.test(ctxHint);

  if (!isNonCs) {
    for (const rule of AMBIGUOUS_CS_TOPICS) {
      if (rule.rx.test(raw)) {
        return {
          displayTopic: raw,
          resolvedTopic: rule.resolved,
          inferredDomain: rule.domain,
          wasDisambiguated: true,
        };
      }
    }
  }

  return {
    displayTopic: raw,
    resolvedTopic: raw,
    inferredDomain: subject || 'Academic',
    wasDisambiguated: false,
  };
}

const RATING_MAP = {
  again: Rating.Again,
  review_again: Rating.Again,
  '1': Rating.Again,
  hard: Rating.Hard,
  '2': Rating.Hard,
  good: Rating.Good,
  known: Rating.Good,
  '3': Rating.Good,
  easy: Rating.Easy,
  '4': Rating.Easy,
};

function getScheduler(retention = 0.9) {
  const safeRetention = Math.min(0.97, Math.max(0.75, Number(retention) || 0.9));
  return fsrs(
    generatorParameters({
      request_retention: safeRetention,
      enable_fuzz: false,
      enable_short_term: true,
    })
  );
}

export function toFsrsCard(raw = {}, now = new Date()) {
  const f = raw?.fsrs;
  if (f && f.due) {
    return {
      due: new Date(f.due),
      stability: Number(f.stability) || 0,
      difficulty: Number(f.difficulty) || 0,
      elapsed_days: Number(f.elapsed_days) || 0,
      scheduled_days: Number(f.scheduled_days) || 0,
      reps: Number(f.reps) || 0,
      lapses: Number(f.lapses) || 0,
      learning_steps: Number(f.learning_steps) || 0,
      state: Number(f.state ?? State.New),
      last_review: f.last_review ? new Date(f.last_review) : undefined,
    };
  }
  const base = createEmptyCard(now);
  if (raw?.nextReviewAt) base.due = new Date(raw.nextReviewAt);
  if (raw?.lastReviewedAt) base.last_review = new Date(raw.lastReviewedAt);
  if (Number(raw?.repetitions) > 0) {
    base.reps = Number(raw.repetitions);
    base.state = raw.status === 'known' ? State.Review : State.Learning;
  }
  return base;
}

export function serializeFsrsCard(card) {
  return {
    due: card.due instanceof Date ? card.due.toISOString() : new Date(card.due).toISOString(),
    stability: Number((card.stability || 0).toFixed(4)),
    difficulty: Number((card.difficulty || 0).toFixed(4)),
    elapsed_days: Number(card.elapsed_days || 0),
    scheduled_days: Number(card.scheduled_days || 0),
    reps: Number(card.reps || 0),
    lapses: Number(card.lapses || 0),
    learning_steps: Number(card.learning_steps || 0),
    state: Number(card.state ?? State.New),
    last_review: card.last_review ? new Date(card.last_review).toISOString() : null,
  };
}

export function formatIntervalLabel(fromDate, toDate) {
  const diffMs = Math.max(0, new Date(toDate).getTime() - new Date(fromDate).getTime());
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return '<1m';
  if (mins < 60) return `${mins}m`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(diffMs / 86400000);
  if (days < 30) return `${days}d`;
  const months = (days / 30).toFixed(1).replace(/\.0$/, '');
  return `${months}mo`;
}

export function previewFsrsIntervals(rawCard, retention = 0.9, now = new Date()) {
  const scheduler = getScheduler(retention);
  const card = toFsrsCard(rawCard, now);
  const scheduling = scheduler.repeat(card, now);
  return {
    again: formatIntervalLabel(now, scheduling[Rating.Again].card.due),
    hard: formatIntervalLabel(now, scheduling[Rating.Hard].card.due),
    good: formatIntervalLabel(now, scheduling[Rating.Good].card.due),
    easy: formatIntervalLabel(now, scheduling[Rating.Easy].card.due),
  };
}

function mapFsrsStateToStatus(state, ratingVal) {
  if (ratingVal === Rating.Again) return 'relearning';
  if (state === State.Review) return 'known';
  if (state === State.Relearning) return 'relearning';
  if (state === State.Learning) return 'learning';
  return 'new';
}

export function isCardDue(rawCard, now = new Date()) {
  const dueIso = rawCard?.fsrs?.due || rawCard?.nextReviewAt;
  if (!dueIso) return true;
  return new Date(dueIso).getTime() <= now.getTime();
}

export function computeCardRetentionPct(rawCard, now = new Date()) {
  const s = Number(rawCard?.fsrs?.stability || 0);
  const last = rawCard?.fsrs?.last_review || rawCard?.lastReviewedAt;
  if (!s || !last) return null;
  const elapsedDays = Math.max(0, (now.getTime() - new Date(last).getTime()) / 86400000);
  const r = Math.pow(1 + (19 / 81) * (elapsedDays / Math.max(0.1, s)), -0.5);
  return Math.round(Math.min(100, Math.max(0, r * 100)));
}

function normalizeFrontKey(text = '') {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\u0900-\u097fa-z0-9]+/g, ' ')
    .trim();
}

export async function generateSmartFlashcards(uid, opts = {}) {
  const {
    documentId = '',
    workspaceId = '',
    courseId = '',
    chapterId = '',
    noteId = '',
    selectedText = '',
    videoTitle = '',
    transcript = '',
    topic = '',
    language = 'English',
    difficulty = 'Mixed',
    objective = 'Concept Mastery',
    count = 10,
    retention = 0.9,
  } = opts;

  const safeCount = Math.min(25, Math.max(2, Number(count) || 10));
  const ctx = await buildSourceContext(uid, {
    documentId,
    workspaceId,
    courseId,
    chapterId,
    noteId,
    selectedText: selectedText || transcript,
    topic: topic || videoTitle,
    queryText: topic || videoTitle || 'key definitions formulas concepts examples code diagrams',
  });

  const effectiveTopic = String(topic || videoTitle || ctx.sourceLabel || '').trim();
  if (!ctx.hasGroundedContent && !effectiveTopic) {
    throw Object.assign(new Error('Provide a topic, document, Smart Note, or video transcript.'), { statusCode: 400 });
  }

  const disambiguated = resolveAcademicTopicContext(effectiveTopic, {
    subject: ctx.subject || opts.subject || '',
    sourceLabel: ctx.sourceLabel || '',
  });
  const researchQuery = disambiguated.resolvedTopic || effectiveTopic;

  let webResearchContext = '';
  if (!ctx.hasGroundedContent && researchQuery) {
    try {
      const wr = await researchTopicWeb(researchQuery, disambiguated.inferredDomain);
      if (wr?.context) webResearchContext = wr.context.slice(0, 3200);
    } catch {}
  }

  const systemPrompt = [
    `You are an expert interactive CS & academic learning designer using active recall and FSRS principles.`,
    `Topic Domain: ${disambiguated.inferredDomain}. Resolved Meaning: ${disambiguated.resolvedTopic}.`,
    `CRITICAL: Never confuse programming terms (like String, Array, Tree, Stack, Queue, Graph) with physical objects (ropes, fibers, plants).`,
    `Generate ${safeCount} concise, non-duplicate, genuinely INTERACTIVE flashcards in ${language} (difficulty: ${difficulty}, goal: ${objective}).`,
    `Select the best interactionType per card from:`,
    `- "string_index": Clickable string characters with 0-based indices (include codeSnippet e.g. 'String word = "SKILL"; word.charAt(2);', visualizationData: {"chars":["S","K","I","L","L"]}, correctAnswer: "2" or "I").`,
    `- "array_index": Clickable array cells with indices (visualizationData: {"array":[10,25,30,45]}, correctAnswer: "2").`,
    `- "binary_search_pointer": Sorted array where student selects the mid/target index (visualizationData: {"array":[2,5,8,12,16,23],"low":0,"high":5,"target":16}, correctAnswer: "2").`,
    `- "linked_list": Clickable linked-list nodes (visualizationData: {"nodes":["10","20","30","null"]}, correctAnswer: "20").`,
    `- "tree_traversal": Clickable binary tree nodes in traversal order (visualizationData: {"nodes":[{"id":"1","label":"10","x":0.5,"y":0.2},{"id":"2","label":"5","x":0.25,"y":0.65},{"id":"3","label":"15","x":0.75,"y":0.65}],"edges":[["1","2"],["1","3"]],"order":"Inorder"}, correctAnswer: ["5","10","15"]).`,
    `- "code_output" / "code_debug": Syntax-highlighted codeSnippet + 4 options + correctIndex + expectedOutput.`,
    `- "math_steps": KaTeX equation + progressive steps: ["Step 1...","Step 2..."] + correctAnswer.`,
    `- "ordering" (drag-and-drop sequence, items: [...]) / "matching" (pairs: [{"left":"...","right":"..."}]).`,
    `- "mcq" (options: [...], correctIndex: 0-3) / "true_false" (isTrue: true|false) / "cloze" ({{c1::answer}}) / "diagram" (mermaid).`,
    `Rules:`,
    `CRITICAL LANGUAGE FOCUS: User selected "${language}".`,
    /marathi/i.test(String(language))
      ? `- Write EVERY front, back, hint, and explanation strictly in clear, natural Marathi (Devanagari script). Keep only code snippets, formulas, and technical identifiers in English.`
      : /hindi/i.test(String(language))
        ? `- Write EVERY front, back, hint, and explanation strictly in clear, natural Hindi (Devanagari script). Keep only code snippets, formulas, and technical identifiers in English.`
        : /hinglish/i.test(String(language))
          ? `- Write EVERY front, back, hint, and explanation strictly in natural Hinglish (conversational Hindi in Roman script mixed with standard English technical terms). Keep code snippets and formulas unchanged.`
          : `- Write EVERY front, back, hint, and explanation strictly in clear, natural English.`,
    `- Write voice-friendly sentences so AI text-to-speech reads every question and answer naturally and clearly.`,
    `- Include badgeLabel (e.g. "JAVA / PREDICT THE OUTPUT", "DSA / BINARY SEARCH", "MATH / STEP SOLVER", "DBMS / NORMALIZATION").`,
    `- Include concise front/question (<= 30 words), crisp back/correctAnswer, 1 short hint, and 1-sentence explanation.`,
    `Return ONLY a valid JSON array of card objects.`,
  ].join('\n');

  const userPrompt = [
    `Topic: ${disambiguated.displayTopic}`,
    disambiguated.wasDisambiguated ? `Context Clarification: ${disambiguated.resolvedTopic}` : '',
    `Available Source Pages: ${ctx.sourcePages.join(', ') || '1'}`,
    ctx.contextText ? `\nGrounded Source Content:\n${ctx.contextText.slice(0, 12000)}` : '',
    webResearchContext ? `\nVerified Reference Research:\n${webResearchContext}` : '',
  ].filter(Boolean).join('\n');

  const raw = await callGeminiStudy(systemPrompt, userPrompt, Math.min(8000, Math.max(4200, safeCount * 320)), '', true);
  const parsed = extractJsonBlock(raw, true);
  let list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.cards) ? parsed.cards : []);
  const recall = !list.some(c => (c?.front || c?.question) && (c.back || c.correctAnswer != null || c.expectedOutput || c.explanation));
  if (recall) list = await recallExercises(ctx, topic || videoTitle, safeCount, webResearchContext);

  const now = new Date();
  const nowIso = now.toISOString();
  const seenFronts = new Set();
  const cards = [];

  for (let idx = 0; idx < list.length && cards.length < safeCount; idx++) {
    const c = list[idx];
    const front = String(c?.front || c?.question || '').trim();
    const back = String(
      c?.back ??
      (Array.isArray(c?.correctAnswer) ? c.correctAnswer.join(' -> ') : c?.correctAnswer) ??
      c?.expectedOutput ??
      c?.explanation ??
      ''
    ).trim();
    const key = normalizeFrontKey(front);
    if (!front || !back || !key || seenFronts.has(key)) continue;
    seenFronts.add(key);

    const emptyFsrs = serializeFsrsCard(createEmptyCard(now));
    const cardObj = {
      id: `fc_${Date.now()}_${cards.length + 1}_${Math.random().toString(36).slice(2, 5)}`,
      type: String(c?.interactionType || c?.type || 'concept').toLowerCase(),
      interactionType: String(c?.interactionType || c?.type || 'concept').toLowerCase(),
      badgeLabel: String(c?.badgeLabel || '').trim(),
      front,
      back,
      hint: String(c?.hint || '').trim(),
      explanation: String(c?.explanation || '').trim(),
      codeSnippet: String(c?.codeSnippet || '').trim(),
      expectedOutput: String(c?.expectedOutput || '').trim(),
      mermaid: String(c?.mermaid || '').trim(),
      occlusionLabel: String(c?.occlusionLabel || '').trim(),
      sourcePage: ctx.hasGroundedContent ? (Number(c?.sourcePage) || ctx.sourcePages[0] || 1) : null,
      sourceRef: String(c?.sourceRef || (ctx.hasGroundedContent ? ctx.sourceLabel : '')).trim(),
      bookmarked: false,
      status: 'new',
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      lapses: 0,
      fsrs: emptyFsrs,
      nextReviewAt: nowIso,
      lastReviewedAt: null,
    };
    if (c?.visualizationData && typeof c.visualizationData === 'object') cardObj.visualizationData = c.visualizationData;
    if (c?.correctAnswer !== undefined && c?.correctAnswer !== null) cardObj.correctAnswer = c.correctAnswer;
    if (Array.isArray(c?.options) && c.options.length > 0) cardObj.options = c.options.slice(0, 4).map((o) => String(o));
    if (Number.isInteger(c?.correctIndex)) cardObj.correctIndex = c.correctIndex;
    if (typeof c?.isTrue === 'boolean') cardObj.isTrue = c.isTrue;
    if (Array.isArray(c?.pairs) && c.pairs.length > 0) cardObj.pairs = c.pairs.slice(0, 4).map((p) => ({ left: String(p?.left || ''), right: String(p?.right || '') }));
    if (Array.isArray(c?.items) && c.items.length > 0) cardObj.items = c.items.slice(0, 6).map((it) => String(it));
    if (Array.isArray(c?.steps) && c.steps.length > 0) cardObj.steps = c.steps.slice(0, 6).map((st) => String(st));
    cardObj.intervalPreviews = previewFsrsIntervals(cardObj, retention, now);
    cards.push(cardObj);
  }

  if (cards.length === 0) {
    throw Object.assign(new Error('No usable cards found. Add a more specific topic or longer study notes.'), { statusCode: 422 });
  }

  const deckId = `deck_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const deck = await studyRepository.saveDoc('flashcardDecks', deckId, {
    userId: uid,
    recall,
    title: effectiveTopic || `Flashcards: ${ctx.sourceLabel}`,
    subject: ctx.subject || 'General',
    language,
    difficulty,
    objective,
    retention: Math.min(0.97, Math.max(0.75, Number(retention) || 0.9)),
    favorite: false,
    sourceLabel: ctx.sourceLabel || effectiveTopic,
    documentId: ctx.documentId || '',
    workspaceId: ctx.workspaceId || '',
    noteId: noteId || '',
    courseId: courseId || '',
    chapterId: chapterId || '',
    cards,
    reviewHistory: [],
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  await logStudyActivity(uid, {
    type: 'flashcards_generated',
    deckId,
    documentId: ctx.documentId || '',
    title: `Created FSRS deck: ${deck.title} (${cards.length} cards)`,
  });

  return deck;
}

export async function reviewCardWithFsrs(uid, deck, cardId, outcome, opts = {}) {
  const now = new Date();
  const ratingKey = String(outcome || 'good').toLowerCase();
  const rating = RATING_MAP[ratingKey] ?? Rating.Good;
  const retention = Number(opts.retention || deck.retention || 0.9);
  const reviewEventId = String(opts.reviewEventId || '').trim();

  if (reviewEventId && Array.isArray(deck.reviewHistory) && deck.reviewHistory.some((h) => h.reviewEventId === reviewEventId)) {
    return deck; // Idempotent deduplication
  }

  const scheduler = getScheduler(retention);
  let prevSnapshot = null;
  let found = false;

  const updatedCards = (deck.cards || []).map((c) => {
    if (c.id !== cardId) return c;
    found = true;
    prevSnapshot = { ...c };
    const currentFsrs = toFsrsCard(c, now);
    const result = scheduler.repeat(currentFsrs, now)[rating];
    const nextFsrs = serializeFsrsCard(result.card);
    const nextStatus = mapFsrsStateToStatus(nextFsrs.state, rating);
    const intervalDays = Math.max(0, Number(nextFsrs.scheduled_days || 0));

    const updatedCard = {
      ...c,
      status: nextStatus,
      repetitions: nextFsrs.reps,
      lapses: nextFsrs.lapses,
      intervalDays,
      fsrs: nextFsrs,
      lastReviewedAt: now.toISOString(),
      nextReviewAt: nextFsrs.due,
    };
    updatedCard.intervalPreviews = previewFsrsIntervals(updatedCard, retention, now);
    return updatedCard;
  });

  if (!found) {
    throw Object.assign(new Error('Card not found in deck'), { statusCode: 404 });
  }

  const ratingLabel = Object.keys(Rating).find((k) => Rating[k] === rating)?.toLowerCase() || 'good';
  const history = [
    ...(Array.isArray(deck.reviewHistory) ? deck.reviewHistory.slice(-99) : []),
    {
      reviewEventId: reviewEventId || `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      cardId,
      rating: ratingLabel,
      outcome: ratingLabel,
      reviewedAt: now.toISOString(),
      prevSnapshot,
    },
  ];

  return studyRepository.saveDoc('flashcardDecks', deck.id, {
    ...deck,
    cards: updatedCards,
    reviewHistory: history,
    updatedAt: now.toISOString(),
  });
}

export async function undoLastFsrsReview(uid, deck) {
  const history = Array.isArray(deck.reviewHistory) ? [...deck.reviewHistory] : [];
  if (history.length === 0) {
    throw Object.assign(new Error('No review to undo'), { statusCode: 400 });
  }
  const last = history.pop();
  if (!last?.prevSnapshot || !last?.cardId) {
    throw Object.assign(new Error('Previous card snapshot unavailable for undo'), { statusCode: 400 });
  }
  const updatedCards = (deck.cards || []).map((c) => (c.id === last.cardId ? last.prevSnapshot : c));
  return studyRepository.saveDoc('flashcardDecks', deck.id, {
    ...deck,
    cards: updatedCards,
    reviewHistory: history,
    updatedAt: new Date().toISOString(),
  });
}

export async function regenerateSingleCard(uid, deck, cardId) {
  const existing = (deck.cards || []).find((c) => c.id === cardId);
  if (!existing) {
    throw Object.assign(new Error('Card not found in deck'), { statusCode: 404 });
  }

  const raw = await callGeminiStudy(
    `Regenerate 1 improved active-recall flashcard on the same concept. Keep it concise, accurate, and distinct from the previous wording. Return ONLY JSON: {"type":"${existing.type || 'concept'}","front":"...","back":"...","hint":"...","explanation":"..."}`,
    `Deck: ${deck.title}\nPrevious Front: ${existing.front}\nPrevious Back: ${existing.back}`,
    700
  );
  const parsed = extractJsonBlock(raw, false);
  if (!parsed?.front || !parsed?.back) {
    throw Object.assign(new Error('Failed to regenerate card'), { statusCode: 502 });
  }

  const updatedCards = (deck.cards || []).map((c) =>
    c.id === cardId
      ? {
          ...c,
          type: String(parsed.type || c.type || 'concept'),
          front: String(parsed.front).trim(),
          back: String(parsed.back).trim(),
          hint: String(parsed.hint || '').trim(),
          explanation: String(parsed.explanation || '').trim(),
        }
      : c
  );

  return studyRepository.saveDoc('flashcardDecks', deck.id, {
    ...deck,
    cards: updatedCards,
    updatedAt: new Date().toISOString(),
  });
}

export async function createCardsFromQuizMistakes(uid, { quizTitle = 'Quiz Revision', mistakes = [], documentId = '' }) {
  const wrong = (Array.isArray(mistakes) ? mistakes : []).filter((m) => m && !m.isCorrect && m.question);
  if (wrong.length === 0) {
    throw Object.assign(new Error('No incorrect quiz answers found to convert.'), { statusCode: 400 });
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const cards = wrong.slice(0, 20).map((m, idx) => {
    const emptyFsrs = serializeFsrsCard(createEmptyCard(now));
    const card = {
      id: `fc_qm_${Date.now()}_${idx + 1}`,
      type: 'concept',
      front: String(m.question).trim(),
      back: String(m.options?.[m.correctIndex] || m.correctAnswer || 'See explanation').trim(),
      hint: m.topic ? `Topic: ${m.topic}` : '',
      explanation: String(m.explanation || '').trim(),
      codeSnippet: '',
      mermaid: '',
      sourcePage: Number(m.sourcePage) || null,
      sourceRef: quizTitle,
      bookmarked: true,
      status: 'new',
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      lapses: 0,
      fsrs: emptyFsrs,
      nextReviewAt: nowIso,
      lastReviewedAt: null,
    };
    card.intervalPreviews = previewFsrsIntervals(card, 0.9, now);
    return card;
  });

  const deckId = `deck_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  return studyRepository.saveDoc('flashcardDecks', deckId, {
    userId: uid,
    title: `Mistake Revision: ${quizTitle}`,
    subject: 'Revision',
    language: 'English',
    difficulty: 'Mixed',
    objective: 'Weak Concepts',
    retention: 0.9,
    favorite: false,
    sourceLabel: quizTitle,
    documentId: documentId || '',
    cards,
    reviewHistory: [],
    createdAt: nowIso,
    updatedAt: nowIso,
  });
}

/**
 * AI Teacher integration for active flashcards: Explain Simply, Give Example,
 * Memory Trick, Visualize (Mermaid), Ask Doubt, Why Am I Wrong, and Generate Similar.
 */
export async function assistFlashcardWithAi(
  uid,
  { deckId = '', card = {}, action = 'explain_simply', language = 'English', userAnswer = '', question = '' } = {}
) {
  const front = String(card?.front || '').trim();
  const back = String(card?.back || '').trim();
  if (!front && !back) {
    throw Object.assign(new Error('Card content is required for AI assistance.'), { statusCode: 400 });
  }

  const isHinglish = String(language || '').toLowerCase() === 'hinglish';
  const langRule = isHinglish
    ? 'Respond in natural conversational Hinglish (Roman script mixing Hindi & English technical terms like "Basically yeh...", keeping all technical terms, code, and formulas in English).'
    : 'Respond in clear, concise, student-friendly English.';

  if (action === 'visualize') {
    const raw = await callGeminiStudy(
      'Return ONLY a valid Mermaid diagram (flowchart TD or graph LR) inside ```mermaid ... ``` illustrating the concept cleanly with <= 8 nodes.',
      `Concept Front: ${front}\nAnswer: ${back}`,
      700
    );
    const m = String(raw || '').match(/```mermaid\s*([\s\S]*?)```/i);
    const mermaidChart = m ? m[1].trim() : String(raw || '').trim();
    if (!mermaidChart) {
      const label = text => text.replace(/\s+/g, ' ').slice(0, 140)
        .replace(/["<>#&]/g, char => '#' + char.charCodeAt(0) + ';');
      const prompt = label(front);
      const answer = label(back);
      return {
        action,
        reply: 'AI diagram unavailable. Review your card: ' + (back || front),
        mermaid: prompt && answer ? 'flowchart TD\nQ["' + prompt + '"] --> A["' + answer + '"]' : '',
      };
    }
    return { action, reply: 'Generated concept diagram below.', mermaid: mermaidChart };
  }

  if (action === 'generate_similar') {
    const raw = await callGeminiStudy(
      `Generate 2 new, distinct, non-duplicate practice flashcards testing the same underlying concept in ${language}. Return ONLY a JSON array of [{"type":"concept|mcq|cloze","front":"...","back":"...","hint":"...","explanation":"...","options":[],"correctIndex":0}].`,
      `Original Card Front: ${front}\nAnswer: ${back}`,
      1000
    );
    const parsed = extractJsonBlock(raw, true);
    const list = Array.isArray(parsed) ? parsed : [];
    const now = new Date();
    const nowIso = now.toISOString();
    const newCards = list.slice(0, 2).map((c, idx) => {
      const emptyFsrs = serializeFsrsCard(createEmptyCard(now));
      const cardObj = {
        id: `fc_sim_${Date.now()}_${idx + 1}_${Math.random().toString(36).slice(2, 5)}`,
        type: String(c?.type || 'concept').toLowerCase(),
        front: String(c?.front || '').trim(),
        back: String(c?.back || '').trim(),
        hint: String(c?.hint || '').trim(),
        explanation: String(c?.explanation || '').trim(),
        options: Array.isArray(c?.options) && c.options.length >= 2 ? c.options.slice(0, 4).map(String) : undefined,
        correctIndex: Number.isInteger(c?.correctIndex) ? c.correctIndex : undefined,
        bookmarked: false,
        status: 'new',
        easeFactor: 2.5,
        intervalDays: 0,
        repetitions: 0,
        lapses: 0,
        fsrs: emptyFsrs,
        nextReviewAt: nowIso,
        lastReviewedAt: null,
      };
      cardObj.intervalPreviews = previewFsrsIntervals(cardObj, 0.9, now);
      return cardObj;
    }).filter((c) => c.front && c.back);

    if (deckId && newCards.length > 0) {
      const deck = await studyRepository.getDocById('flashcardDecks', deckId);
      if (deck && deck.userId === uid) {
        const updatedCards = [...(deck.cards || []), ...newCards];
        await studyRepository.saveDoc('flashcardDecks', deck.id, { ...deck, cards: updatedCards, updatedAt: nowIso });
      }
    }
    return { action, reply: `Added ${newCards.length} similar practice card(s).`, newCards };
  }

  const actionPrompts = {
    explain_simply: 'Explain this concept simply like a friendly human teacher using a 2-3 sentence intuitive analogy.',
    give_example: 'Give one concrete, easy-to-follow real-world or code/numerical example.',
    memory_trick: 'Provide a crisp mnemonic, memory trick, or exam shortcut to remember this effortlessly.',
    why_wrong: `The student answered: "${userAnswer || 'uncertain'}". Explain gently why that reasoning is off and how to arrive at the right answer.`,
    ask_doubt: `Answer the student's specific doubt: "${question || 'Clarify this concept.'}"`,
  };

  const reply = await callGeminiStudy(
    `You are SkillVerse AI Flashcard Teacher. ${langRule} Keep replies concise (3-5 sentences max).`,
    `Card Question: ${front}\nCorrect Answer: ${back}\nTask: ${actionPrompts[action] || actionPrompts.explain_simply}`,
    700
  );

  const fallback = isHinglish
    ? 'AI abhi available nahi hai. Apna card revise karein: '
    : 'AI is unavailable. Review your card: ';
  return { action, reply: String(reply || '').trim() || fallback + (back || front) };
}

/**
 * Converts a flashcard deck into a saved timed quiz in studyQuizzes.
 */
export async function convertDeckToQuiz(uid, deck) {
  const cards = Array.isArray(deck?.cards) ? deck.cards : [];
  if (cards.length === 0) {
    throw Object.assign(new Error('Deck has no cards to convert into a quiz.'), { statusCode: 400 });
  }

  const raw = await callGeminiStudy(
    `Convert these flashcards into ${Math.min(10, cards.length)} high-quality 4-option MCQs. Return ONLY a JSON array: [{"question":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":"...","topic":"${deck.subject || deck.title}"}]`,
    cards.slice(0, 12).map((c, i) => `${i + 1}. Q: ${c.front} | A: ${c.back}`).join('\n'),
    2400
  );
  const parsed = extractJsonBlock(raw, true);
  const list = Array.isArray(parsed) ? parsed : [];
  let questions = list
    .filter((q) => q?.question && Array.isArray(q?.options) && q.options.length >= 2)
    .slice(0, 10)
    .map((q, idx) => ({
      id: `q_fc_${Date.now()}_${idx + 1}`,
      question: String(q.question).trim(),
      options: q.options.slice(0, 4).map(String),
      correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex) || 0)),
      explanation: String(q.explanation || '').trim(),
      topic: String(q.topic || deck.subject || deck.title || 'General'),
    }));

  // Deterministic fallback using the deck's own cards if Gemini is temporarily rate-limited
  if (questions.length === 0 && cards.length >= 2) {
    questions = cards.slice(0, 10).map((c, idx) => {
      const correct = String(c.back || '').trim();
      const distractors = cards
        .filter((_, j) => j !== idx)
        .map((other) => String(other.back || '').trim())
        .filter((b) => b && b !== correct)
        .slice(0, 3);
      while (distractors.length < 3) distractors.push(`Alternative concept ${distractors.length + 1}`);
      const options = [correct, ...distractors].slice(0, 4);
      const shift = idx % options.length;
      const rotated = [...options.slice(shift), ...options.slice(0, shift)];
      return {
        id: `q_fc_${Date.now()}_${idx + 1}`,
        question: String(c.front || '').replace(/\{\{c\d+::([^}]+)\}\}/g, '_____').trim(),
        options: rotated,
        correctIndex: rotated.indexOf(correct),
        explanation: String(c.explanation || correct).trim(),
        topic: String(deck.subject || deck.title || 'General'),
      };
    });
  }

  if (questions.length === 0) {
    throw Object.assign(new Error('Could not convert deck to quiz questions.'), { statusCode: 502 });
  }

  const quizId = `quiz_fc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  return studyRepository.saveDoc('studyQuizzes', quizId, {
    userId: uid,
    title: `${deck.title} (Deck Quiz)`,
    subject: deck.subject || 'General',
    difficulty: deck.difficulty || 'Mixed',
    timerMinutes: Math.max(5, questions.length * 2),
    questions,
    sourceDeckId: deck.id,
    createdAt: new Date().toISOString(),
  });
}
