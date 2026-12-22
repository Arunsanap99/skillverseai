import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultPersonalization,
  recordRecommendationFeedback,
  updatePersonalizationPreferences,
  rankRecommendationsWithFeedback,
  resetPersonalizationState,
} from '../../client/src/utils/careerPersonalizationEngine.js';

const sampleRecs = [
  { id: 'full-stack-developer', title: 'Full Stack Developer', sector: 'Web', matchPercentage: 75, requiredTechnicalSkills: ['React', 'Node.js'] },
  { id: 'ai-ml-engineer', title: 'AI/ML Engineer', sector: 'AI', matchPercentage: 78, requiredTechnicalSkills: ['Python', 'PyTorch'] },
  { id: 'cloud-engineer', title: 'Cloud Engineer', sector: 'Cloud', matchPercentage: 72, requiredTechnicalSkills: ['AWS', 'Docker'] },
];

test('rankRecommendationsWithFeedback boosts matching preferences and helpful feedback, penalizes rejected', () => {
  let state = createDefaultPersonalization();
  state = updatePersonalizationPreferences(state, {
    interests: ['Web'],
    preferredTech: ['React', 'Node.js'],
    skillPriorities: ['React'],
  });
  state = recordRecommendationFeedback(state, {
    id: 'full-stack-developer',
    title: 'Full Stack Developer',
    vote: 'helpful',
  });
  state = recordRecommendationFeedback(state, {
    id: 'ai-ml-engineer',
    title: 'AI/ML Engineer',
    vote: 'not_helpful',
    reason: 'Prefer web development',
  });

  const ranked = rankRecommendationsWithFeedback(sampleRecs, state);
  assert.equal(ranked[0].id, 'full-stack-developer');
  assert.ok(ranked[0].personalizedScore > ranked[0].baseScore);
  assert.ok(ranked[0].personalizationReasons.length >= 2);

  const ai = ranked.find((r) => r.id === 'ai-ml-engineer');
  assert.ok(ai.personalizedScore < ai.baseScore);
  assert.ok(ai.personalizationReasons.some((r) => r.includes('Prefer web development')));
});

test('recordRecommendationFeedback deduplicates votes per id and keeps accepted/rejected mutually exclusive', () => {
  let state = createDefaultPersonalization();
  state = recordRecommendationFeedback(state, { id: 'cloud-engineer', vote: 'not_helpful', reason: 'Not interested' });
  assert.deepEqual(state.rejectedIds, ['cloud-engineer']);
  assert.deepEqual(state.acceptedIds, []);

  state = recordRecommendationFeedback(state, { id: 'cloud-engineer', vote: 'accepted' });
  assert.equal(state.feedbackHistory.length, 1);
  assert.deepEqual(state.acceptedIds, ['cloud-engineer']);
  assert.deepEqual(state.rejectedIds, []);
});

test('resetPersonalizationState clears preferences and feedback without affecting other user states', () => {
  const userA = recordRecommendationFeedback(createDefaultPersonalization(), { id: 'ai-ml-engineer', vote: 'helpful' });
  const userB = resetPersonalizationState();

  assert.deepEqual(userA.acceptedIds, ['ai-ml-engineer']);
  assert.deepEqual(userB.acceptedIds, []);
  assert.deepEqual(userB.feedbackHistory, []);
  assert.equal(userB.interests.length, 0);
});
