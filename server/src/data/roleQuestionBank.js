/**
 * SkillVerse AI — Role Question Bank Architecture
 * Prepared for clean integration with new user question dataset.
 * 
 * Developed by Arun Sanap.
 */

export const ROLE_QUESTION_BANK = {};

/**
 * Retrieve authentic domain questions for a role
 * Returns empty array when dataset is pending.
 */
export const getDomainQuestionsForRole = (roleSpec = {}, technology = '', experienceLevel = '3-5 years', difficulty = 'Medium') => {
  const roleId = roleSpec?.id;
  if (roleId && ROLE_QUESTION_BANK[roleId] && Array.isArray(ROLE_QUESTION_BANK[roleId])) {
    return ROLE_QUESTION_BANK[roleId];
  }
  return [];
};

export default {
  ROLE_QUESTION_BANK,
  getDomainQuestionsForRole,
};
