/**
 * SkillVerse AI — Adaptive Career Personalization & Feedback Ranking Engine (V3 Phases 1 & 2)
 *
 * Deterministic, explainable preference- and feedback-based re-ranking.
 * Note: Adjusts local ranking scores only; never claims base LLM weights are retrained.
 */

export const PERSONALIZATION_VERSION = 'v3.0-deterministic';

export const createDefaultPersonalization = () => ({
  version: PERSONALIZATION_VERSION,
  interests: [],
  preferredTech: [],
  learningStyle: 'hands-on', // 'hands-on' | 'structured' | 'project-first' | 'dsa-first'
  skillPriorities: [],
  acceptedIds: [],
  rejectedIds: [],
  feedbackHistory: [], // { id, title, vote: 'helpful' | 'not_helpful' | 'accepted' | 'rejected', reason, tags, updatedAt }
  updatedAt: null,
});

const norm = (val) => String(val || '').trim().toLowerCase();

const normalizeList = (items) => {
  if (!items) return [];
  const raw = Array.isArray(items) ? items : String(items).split(',');
  return [...new Set(raw.map((s) => String(s || '').trim()).filter(Boolean))];
};

/**
 * Records or updates feedback for a recommendation id (deduplicated per id).
 */
export const recordRecommendationFeedback = (
  currentState,
  { id, title = '', vote, reason = '', tags = [], now = new Date().toISOString() } = {}
) => {
  const base = { ...createDefaultPersonalization(), ...(currentState || {}) };
  const recId = String(id || '').trim();
  if (!recId || !['helpful', 'not_helpful', 'accepted', 'rejected'].includes(vote)) {
    return base;
  }

  const cleanReason = String(reason || '').trim().slice(0, 200);
  const cleanTags = normalizeList(tags);

  const entry = {
    id: recId,
    title: String(title || recId).trim(),
    vote,
    reason: cleanReason,
    tags: cleanTags,
    updatedAt: now,
  };

  const feedbackHistory = [
    entry,
    ...(Array.isArray(base.feedbackHistory) ? base.feedbackHistory : []).filter((f) => f?.id !== recId),
  ].slice(0, 100);

  let acceptedIds = new Set(Array.isArray(base.acceptedIds) ? base.acceptedIds : []);
  let rejectedIds = new Set(Array.isArray(base.rejectedIds) ? base.rejectedIds : []);

  if (vote === 'helpful' || vote === 'accepted') {
    acceptedIds.add(recId);
    rejectedIds.delete(recId);
  } else {
    rejectedIds.add(recId);
    acceptedIds.delete(recId);
  }

  return {
    ...base,
    acceptedIds: [...acceptedIds],
    rejectedIds: [...rejectedIds],
    feedbackHistory,
    updatedAt: now,
  };
};

/**
 * Updates student personalization preferences without erasing feedback history.
 */
export const updatePersonalizationPreferences = (
  currentState,
  { interests, preferredTech, learningStyle, skillPriorities, now = new Date().toISOString() } = {}
) => {
  const base = { ...createDefaultPersonalization(), ...(currentState || {}) };
  return {
    ...base,
    interests: interests !== undefined ? normalizeList(interests) : base.interests,
    preferredTech: preferredTech !== undefined ? normalizeList(preferredTech) : base.preferredTech,
    learningStyle: learningStyle !== undefined ? String(learningStyle || 'hands-on') : base.learningStyle,
    skillPriorities: skillPriorities !== undefined ? normalizeList(skillPriorities) : base.skillPriorities,
    updatedAt: now,
  };
};

/**
 * Deterministically re-ranks recommendations using explicit preferences and student feedback.
 * Returns each recommendation enriched with `baseScore`, `personalizedScore`, `delta`, and `reasons`.
 */
export const rankRecommendationsWithFeedback = (recommendations = [], personalization = {}) => {
  const state = { ...createDefaultPersonalization(), ...(personalization || {}) };
  const interests = state.interests.map(norm);
  const preferredTech = state.preferredTech.map(norm);
  const skillPriorities = state.skillPriorities.map(norm);
  const feedbackMap = new Map(
    (Array.isArray(state.feedbackHistory) ? state.feedbackHistory : []).map((f) => [f.id, f])
  );

  return (Array.isArray(recommendations) ? recommendations : [])
    .map((rec) => {
      const baseScore = Math.max(
        0,
        Math.min(100, Number(rec.matchPercentage ?? rec.matchScore ?? 0))
      );
      const haystack = [
        rec.id,
        rec.title,
        rec.sector,
        rec.description,
        ...(Array.isArray(rec.requiredTechnicalSkills) ? rec.requiredTechnicalSkills : []),
        ...(Array.isArray(rec.tags) ? rec.tags : []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      let delta = 0;
      const reasons = [];

      const matchedInterests = interests.filter((i) => i && haystack.includes(i));
      if (matchedInterests.length > 0) {
        const boost = Math.min(10, matchedInterests.length * 4);
        delta += boost;
        reasons.push(`+${boost} matches interest: ${matchedInterests.slice(0, 2).join(', ')}`);
      }

      const matchedTech = preferredTech.filter((t) => t && haystack.includes(t));
      if (matchedTech.length > 0) {
        const boost = Math.min(9, matchedTech.length * 3);
        delta += boost;
        reasons.push(`+${boost} uses preferred tech: ${matchedTech.slice(0, 2).join(', ')}`);
      }

      const matchedPriorities = skillPriorities.filter((p) => p && haystack.includes(p));
      if (matchedPriorities.length > 0) {
        const boost = Math.min(6, matchedPriorities.length * 3);
        delta += boost;
        reasons.push(`+${boost} aligns with priority skill: ${matchedPriorities.slice(0, 2).join(', ')}`);
      }

      const fb = feedbackMap.get(rec.id);
      if (fb) {
        if (fb.vote === 'helpful' || fb.vote === 'accepted') {
          delta += 6;
          reasons.push('+6 previously marked helpful/accepted');
        } else if (fb.vote === 'not_helpful' || fb.vote === 'rejected') {
          delta -= 12;
          reasons.push(fb.reason ? `-12 marked not helpful (${fb.reason})` : '-12 marked not helpful');
        }
      }

      const personalizedScore = Math.max(0, Math.min(100, Math.round(baseScore + delta)));

      return {
        ...rec,
        baseScore,
        personalizedScore,
        delta,
        personalizationReasons: reasons,
        feedbackVote: fb?.vote || null,
        feedbackReason: fb?.reason || '',
      };
    })
    .sort((a, b) => b.personalizedScore - a.personalizedScore || b.baseScore - a.baseScore);
};

export const resetPersonalizationState = () => ({
  ...createDefaultPersonalization(),
  updatedAt: new Date().toISOString(),
});
