import { studyRepository } from './studyStudio.service.js';

const SESSION_COVERAGE_CACHE = new Map();

const STOP_WORDS = new Set([
  'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'a', 'an', 'and', 'or', 'but',
  'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'as', 'into', 'like', 'through',
  'after', 'over', 'between', 'out', 'against', 'during', 'without', 'before', 'under', 'around',
  'this', 'that', 'these', 'those', 'it', 'its', 'we', 'you', 'they', 'their', 'our', 'your',
  'hai', 'hain', 'mein', 'aur', 'ka', 'ki', 'ke', 'ko', 'se', 'par', 'yeh', 'woh', 'hum', 'aaj',
  'samjhenge', 'dekhenge', 'chaliye', 'basically', 'let', 'lets', 'now', 'here', 'step',
]);

function tokenizeForSimilarity(text = '') {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

function buildNgrams(tokens = [], n = 3) {
  const set = new Set();
  if (tokens.length < n) {
    for (const t of tokens) set.add(t);
    return set;
  }
  for (let i = 0; i <= tokens.length - n; i++) {
    set.add(tokens.slice(i, i + n).join(' '));
  }
  return set;
}

function jaccardSimilarity(setA, setB) {
  if (!setA.size || !setB.size) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union > 0 ? intersection / union : 0;
}

/**
 * Builds a structured curriculum with explicit concept boundaries and exclusions
 * so overview and subtopic videos never teach substantially identical content.
 */
export function buildStructuredCurriculum({
  generationSessionId = '',
  baseTopic = '',
  plannedLessons = [],
  level = 'Intermediate',
  domain = 'general',
}) {
  const allTitles = plannedLessons.map((l) => String(l.title || '').trim()).filter(Boolean);
  const coveredSoFar = [];
  const entries = [];

  for (let i = 0; i < plannedLessons.length; i++) {
    const lesson = plannedLessons[i];
    const isOverview = i === 0 || lesson.depth === 0;
    const otherSubtopics = allTitles.filter((_, idx) => idx !== i && idx !== 0);
    const conceptsCovered = isOverview
      ? [`${baseTopic} big-picture intuition`, 'Core definition & importance', 'Learning roadmap across subtopics']
      : [lesson.title, ...(lesson.parentSubtopic ? [`Relation to ${lesson.parentSubtopic}`] : []), `${lesson.title} worked example & edge cases`];

    const entry = {
      lessonId: lesson.lessonId,
      order: lesson.order ?? i,
      title: lesson.title,
      lessonRole: isOverview ? 'overview' : lesson.subVideoRole || 'subtopic',
      learningObjectives: isOverview
        ? [`Understand what ${baseTopic} is, why it matters, and how its subtopics connect`]
        : [`Master ${lesson.title} in depth with visual intuition, worked examples, and mistakes to avoid`],
      conceptsCovered,
      prerequisites: isOverview ? [] : [...coveredSoFar],
      uniqueExamples: isOverview
        ? [`High-level introductory motivation for ${baseTopic}`]
        : [`Dedicated worked example & trace exclusively for ${lesson.title}`],
      visualRequirements: isOverview
        ? ['Roadmap flowchart', 'High-level intuition diagram']
        : domain === 'dsa_algorithm' || domain === 'programming_language'
          ? ['Animated state visualization', 'Dry-run trace', 'Progressive code walkthrough']
          : domain === 'mathematics' || domain === 'physics'
            ? ['Step-by-step equation derivation', 'Graph / diagram']
            : ['Architecture / process diagram', 'Comparison or worked table'],
      previouslyCoveredConcepts: [...coveredSoFar],
      excludedConcepts: isOverview
        ? ['Deep line-by-line subtopic implementations (reserved for subtopic videos)']
        : otherSubtopics,
    };

    entries.push(entry);
    coveredSoFar.push(lesson.title);
  }

  return {
    generationSessionId,
    baseTopic,
    level,
    domain,
    entries,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Loads or initializes the shared coverage record for a generation session.
 */
export async function getSessionCoverage(generationSessionId = '') {
  const sid = String(generationSessionId || '').trim();
  if (!sid) {
    return { generationSessionId: '', coveredConcepts: [], previousSummaries: [], usedExamples: [], sceneFingerprints: [] };
  }
  if (SESSION_COVERAGE_CACHE.has(sid)) {
    return SESSION_COVERAGE_CACHE.get(sid);
  }
  try {
    const doc = await studyRepository.getDocById('studyVideoCurricula', sid);
    if (doc && doc.coverage) {
      SESSION_COVERAGE_CACHE.set(sid, doc.coverage);
      return doc.coverage;
    }
  } catch { }
  const empty = {
    generationSessionId: sid,
    coveredConcepts: [],
    previousSummaries: [],
    usedExamples: [],
    sceneFingerprints: [],
  };
  SESSION_COVERAGE_CACHE.set(sid, empty);
  return empty;
}

/**
 * Records covered concepts, summaries, and scene fingerprints after a lesson plan is accepted.
 */
export async function recordLessonCoverage(generationSessionId = '', plan = {}, lessonMeta = {}) {
  const sid = String(generationSessionId || '').trim();
  if (!sid || !plan) return;
  const current = await getSessionCoverage(sid);

  const scenes = Array.isArray(plan.scenes) ? plan.scenes : [];
  const newFingerprints = scenes.map((sc, idx) => {
    const combined = `${sc?.heading || ''} ${sc?.narration || ''} ${(sc?.visualData?.bullets || []).join(' ')} ${(sc?.visualData?.codeLines || []).join(' ')}`;
    return {
      lessonId: lessonMeta.lessonId || '',
      lessonTitle: plan.lessonTitle || lessonMeta.title || '',
      sceneIndex: idx,
      heading: sc?.heading || '',
      tokens: tokenizeForSimilarity(combined),
    };
  });

  const summary = `${plan.lessonTitle || lessonMeta.title || 'Lesson'}: ${(plan.objectives || []).slice(0, 2).join('; ')} | Scenes: ${scenes.map((s) => s.heading).filter(Boolean).slice(0, 5).join(', ')}`;
  const examples = scenes
    .filter((s) => /example|code_walkthrough|dry_run|math_equation/i.test(String(s?.sceneType || '')))
    .map((s) => String(s?.heading || s?.visualData?.mainText || '').trim())
    .filter(Boolean);

  const updated = {
    generationSessionId: sid,
    coveredConcepts: Array.from(new Set([...(current.coveredConcepts || []), plan.lessonTitle || lessonMeta.title || ''].filter(Boolean))),
    previousSummaries: [...(current.previousSummaries || []), summary].slice(-8),
    usedExamples: Array.from(new Set([...(current.usedExamples || []), ...examples])).slice(-16),
    sceneFingerprints: [...(current.sceneFingerprints || []), ...newFingerprints].slice(-60),
  };

  SESSION_COVERAGE_CACHE.set(sid, updated);
  try {
    await studyRepository.saveDoc('studyVideoCurricula', sid, {
      id: sid,
      userId: lessonMeta.userId || 'system',
      coverage: updated,
      updatedAt: new Date().toISOString(),
    });
  } catch { }
}

/**
 * Detects semantic / n-gram and concept overlap between a candidate lesson plan
 * and previously generated lessons in the same topic session.
 */
export function detectDuplicateLessonContent(candidatePlan = {}, sessionCoverage = {}) {
  const prior = Array.isArray(sessionCoverage?.sceneFingerprints) ? sessionCoverage.sceneFingerprints : [];
  const scenes = Array.isArray(candidatePlan?.scenes) ? candidatePlan.scenes : [];
  if (!prior.length || !scenes.length) {
    return { hasDuplicates: false, maxSimilarity: 0, overlappingScenes: [] };
  }

  const overlappingScenes = [];
  let maxSimilarity = 0;

  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    // Brief recap or intro transitions are naturally lighter; focus overlap check on core teaching scenes
    const isTransition = sc?.sceneType === 'lesson_recap';
    const text = `${sc?.heading || ''} ${sc?.narration || ''} ${(sc?.visualData?.bullets || []).join(' ')} ${(sc?.visualData?.codeLines || []).join(' ')}`;
    const tokens = tokenizeForSimilarity(text);
    const tokSet = new Set(tokens);
    const ngramSet = buildNgrams(tokens, 3);

    let bestScore = 0;
    let matchedHeading = '';
    let matchedLesson = '';

    for (const prev of prior) {
      const prevTokens = Array.isArray(prev.tokens) ? prev.tokens : [];
      if (!prevTokens.length) continue;
      const tokenSim = jaccardSimilarity(tokSet, new Set(prevTokens));
      const ngramSim = jaccardSimilarity(ngramSet, buildNgrams(prevTokens, 3));
      const blended = tokenSim * 0.55 + ngramSim * 0.45;
      if (blended > bestScore) {
        bestScore = blended;
        matchedHeading = prev.heading || '';
        matchedLesson = prev.lessonTitle || '';
      }
    }

    if (bestScore > maxSimilarity) maxSimilarity = bestScore;
    if (!isTransition && bestScore >= 0.42) {
      overlappingScenes.push({
        sceneIndex: i,
        heading: sc?.heading || `Scene ${i + 1}`,
        similarity: Number(bestScore.toFixed(3)),
        matchedLesson,
        matchedHeading,
      });
    }
  }

  return {
    hasDuplicates: overlappingScenes.length > 0,
    maxSimilarity: Number(maxSimilarity.toFixed(3)),
    overlappingScenes,
  };
}
