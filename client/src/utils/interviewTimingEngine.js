/**
 * SkillVerse AI — Interview Timing Engine
 *
 * Implements deterministic question pacing and session planning:
 * - Theory questions: ~4 minutes each
 * - Coding challenges: ~5–7 minutes each
 * - Total duration: 15 / 30 / 45 / 60 minutes
 * - Resume-based interviews: minimum 30 minutes, structured across 3 continuous rounds
 *   (Round 1: Easy, Round 2: Medium, Round 3: Advanced)
 */

export const QUESTION_PACING = {
  THEORY_MINUTES: 4,
  CODING_MINUTES: 6, // 5–7 min range average
};

/**
 * Calculate the question distribution and round breakdown for an interview session.
 *
 * @param {Object} params
 * @param {'role' | 'skill' | 'core' | 'resume'} params.track
 * @param {number} params.durationMinutes - Total duration (15, 30, 45, 60)
 * @param {'Easy' | 'Medium' | 'Advanced'} params.difficulty
 * @param {boolean} params.codingRound - Whether coding challenges are included
 * @returns {Object} Calculated session plan with per-question pacing and rounds
 */
export const calculateSessionPlan = ({
  track = 'role',
  durationMinutes = 30,
  difficulty = 'Medium',
  codingRound = false,
} = {}) => {
  // Ensure valid duration boundaries
  const validDuration = track === 'resume'
    ? Math.max(30, Math.min(60, Number(durationMinutes) || 30))
    : Math.max(15, Math.min(60, Number(durationMinutes) || 30));

  // Determine question count based on question complexity and duration
  const minutesPerQuestion = codingRound
    ? (QUESTION_PACING.THEORY_MINUTES + QUESTION_PACING.CODING_MINUTES) / 2
    : QUESTION_PACING.THEORY_MINUTES;

  const totalQuestions = Math.max(3, Math.floor(validDuration / minutesPerQuestion));
  const estimatedCoding = codingRound ? Math.max(1, Math.floor(totalQuestions * 0.35)) : 0;
  const estimatedTheory = totalQuestions - estimatedCoding;

  // Breakdown for Resume-Based 3 Continuous Rounds
  const resumeRounds = [
    {
      roundNumber: 1,
      title: 'Round 1 — Fundamentals',
      difficulty: 'Easy',
      focus: 'Introduction, Education, Core Skills & Fundamentals',
      allocatedMinutes: Math.floor(validDuration / 3),
      plannedQuestions: Math.max(1, Math.round(estimatedTheory * 0.35)),
    },
    {
      roundNumber: 2,
      title: 'Round 2 — Practical Application',
      difficulty: 'Medium',
      focus: 'Projects, Tech Stack, Practical Problem-Solving',
      allocatedMinutes: Math.floor(validDuration / 3),
      plannedQuestions: Math.max(1, Math.round(totalQuestions * 0.4)),
    },
    {
      roundNumber: 3,
      title: 'Round 3 — Advanced & Scenarios',
      difficulty: 'Advanced',
      focus: 'Deep Architecture, Scenario Questions & System Edge Cases',
      allocatedMinutes: validDuration - 2 * Math.floor(validDuration / 3),
      plannedQuestions: Math.max(1, Math.round(totalQuestions * 0.25)),
    },
  ];

  let summaryText = `Auto-planned: ~${QUESTION_PACING.THEORY_MINUTES}m per theory question`;
  if (codingRound) {
    summaryText += `, ~${QUESTION_PACING.CODING_MINUTES}m per coding question`;
  }
  summaryText += ` (${validDuration} min total session).`;

  return {
    track,
    durationMinutes: validDuration,
    difficulty,
    codingRound,
    totalQuestions,
    estimatedTheory,
    estimatedCoding,
    summaryText,
    resumeRounds: track === 'resume' ? resumeRounds : null,
  };
};

export default calculateSessionPlan;
