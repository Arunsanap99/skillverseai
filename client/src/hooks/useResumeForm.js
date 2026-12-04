/**
 * SkillVerse AI — useResumeForm Custom Hook
 *
 * Encapsulates multi-step resume form progression, step validation rules,
 * completion calculation, and ATS evaluation, cleanly decoupling business logic
 * from UI rendering in `ResumeInformationForm`.
 */

import { useState, useMemo, useCallback } from 'react';
import { evaluateResume } from '../utils/resumeChecker';
import { hasResumeUserContent } from '../services/resumeService';

export const useResumeForm = (resume, totalSteps = 10) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [isFresher, setIsFresher] = useState(false);
  const [skipProjects, setSkipProjects] = useState(false);
  const [validationError, setValidationError] = useState(null);

  const personal = resume?.personal || {};
  const education = resume?.education || [];
  const experience = resume?.experience || [];
  const skills = resume?.skills || [];
  const projects = resume?.projects || [];
  const certifications = resume?.certifications || [];
  const achievements = resume?.achievements || [];
  const languages = resume?.languages || [];
  const summary = resume?.summary || '';

  // Step Completion Validation Engine
  const checkStepValidity = useCallback(
    (stepId) => {
      switch (stepId) {
        case 1: {
          const first = personal.firstName?.trim() || personal.fullName?.trim().split(/\s+/)[0] || '';
          const last = personal.lastName?.trim() || personal.fullName?.trim().split(/\s+/).slice(1).join(' ') || '';
          const hasHeadline = Boolean((personal.headline || personal.jobTarget || '').trim());
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          const hasValidEmail = Boolean(personal.email?.trim() && emailRegex.test(personal.email.trim()));
          const hasPhone = Boolean(personal.phone?.trim());
          const hasLocation = Boolean((personal.location || personal.cityState || '').trim());
          if (!first || !last) return { valid: false, error: 'Please enter your First Name and Last Name to continue.' };
          if (!hasHeadline) return { valid: false, error: 'Please enter your Professional Title to continue.' };
          if (!hasValidEmail) return { valid: false, error: 'Please enter a valid Email Address to continue.' };
          if (!hasPhone) return { valid: false, error: 'Please enter your Phone Number to continue.' };
          if (!hasLocation) return { valid: false, error: 'Please enter your Location to continue.' };
          return { valid: true };
        }
        case 2: {
          const hasSummary = Boolean(summary && summary.trim().length >= 20);
          if (!hasSummary) return { valid: false, error: 'Please enter a summary of at least 20 characters (or generate with AI).' };
          return { valid: true };
        }
        case 3: {
          const hasEducation = education.length > 0 && education.some((e) => (e.institution || '').trim() && (e.degree || '').trim());
          if (!hasEducation) return { valid: false, error: 'Please add at least one education entry with an Institution and Degree.' };
          return { valid: true };
        }
        case 4: {
          const hasExp = experience.length > 0 && experience.some((e) => (e.company || '').trim() && (e.position || '').trim());
          if (!hasExp && !isFresher) return { valid: false, error: 'Please add work experience or check "I am a fresher / student with no experience".' };
          return { valid: true };
        }
        case 5: {
          let totalSkills = 0;
          skills.forEach((cat) => {
            if (Array.isArray(cat.skills)) totalSkills += cat.skills.length;
            else if (Array.isArray(cat.items)) totalSkills += cat.items.length;
          });
          if (totalSkills < 3) return { valid: false, error: 'Please add at least 3 skills to fulfill ATS screening requirements.' };
          return { valid: true };
        }
        case 6: {
          const hasProj = projects.length > 0 && projects.some((p) => (p.title || '').trim());
          if (!hasProj && !skipProjects) return { valid: false, error: 'Please add at least 1 project or check "No projects to include".' };
          return { valid: true };
        }
        case 7:
        case 8:
        case 9:
        case 10:
          return { valid: true };
        default:
          return { valid: true };
      }
    },
    [personal, summary, education, experience, isFresher, skills, projects, skipProjects]
  );

  // Real-time ATS readiness score
  const atsScore = useMemo(() => {
    try {
      if (!hasResumeUserContent(resume)) return 0;
      const evaluation = evaluateResume(resume);
      return evaluation?.score || 0;
    } catch (e) {
      return 0;
    }
  }, [resume]);

  // Overall completion metrics across the 9 content sections
  const { progressPercent, completedCount } = useMemo(() => {
    if (!hasResumeUserContent(resume)) {
      return { progressPercent: 0, completedCount: 0 };
    }
    let completed = 0;
    if (checkStepValidity(1).valid) completed += 1;
    if (checkStepValidity(2).valid) completed += 1;
    if (checkStepValidity(3).valid) completed += 1;
    if (checkStepValidity(4).valid) completed += 1;
    if (checkStepValidity(5).valid) completed += 1;
    if (checkStepValidity(6).valid) completed += 1;
    if (certifications.length > 0) completed += 1;
    if (achievements.length > 0) completed += 1;
    if (languages.length > 0) completed += 1;

    return {
      progressPercent: Math.round((completed / 9) * 100),
      completedCount: completed,
    };
  }, [resume, checkStepValidity, certifications.length, achievements.length, languages.length]);

  // Strict data-driven completion check for sidebar & progress stepper indicators
  const isSectionCompleted = useCallback(
    (stepId) => {
      switch (stepId) {
        case 1:
        case 2:
        case 3:
        case 4:
        case 5:
        case 6:
          return checkStepValidity(stepId).valid;
        case 7:
          return certifications.some((c) => Boolean((c?.name || c?.title || '').trim()));
        case 8:
          return achievements.some((a) => Boolean((a?.title || a?.name || '').trim()));
        case 9:
          return languages.some((l) => Boolean((l?.name || l?.language || '').trim()));
        case 10:
          return completedCount >= 5;
        default:
          return false;
      }
    },
    [checkStepValidity, certifications, achievements, languages, completedCount]
  );

  // Step Transition Controls
  const handleStepClick = useCallback(
    (targetStep) => {
      setValidationError(null);
      if (targetStep < currentStep) {
        setCurrentStep(targetStep);
        return;
      }
      for (let s = 1; s < targetStep; s++) {
        const check = checkStepValidity(s);
        if (!check.valid) {
          setValidationError(`Step ${s} is incomplete: ${check.error}`);
          setCurrentStep(s);
          return;
        }
      }
      setCurrentStep(targetStep);
    },
    [currentStep, checkStepValidity]
  );

  const handleNext = useCallback(() => {
    setValidationError(null);
    const check = checkStepValidity(currentStep);
    if (!check.valid) {
      setValidationError(check.error);
      return false;
    }
    if (currentStep < totalSteps) {
      setCurrentStep((prev) => prev + 1);
      return true;
    }
    return true;
  }, [currentStep, totalSteps, checkStepValidity]);

  const handlePrev = useCallback(() => {
    setValidationError(null);
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  }, [currentStep]);

  return {
    currentStep,
    setCurrentStep,
    isFresher,
    setIsFresher,
    skipProjects,
    setSkipProjects,
    validationError,
    setValidationError,
    atsScore,
    progressPercent,
    completedCount,
    isSectionCompleted,
    checkStepValidity,
    handleStepClick,
    handleNext,
    handlePrev,
  };
};

export default useResumeForm;
