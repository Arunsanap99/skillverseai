import React from 'react';
import {
  Compass,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Sparkles,
  HelpCircle,
  Award,
  Target,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { ASSESSMENT_QUESTIONS } from '../../data/careerRolesData';
import { useCareerAdvisorStore } from '../../stores/useCareerAdvisorStore';
import { cn } from '../../utils/cn';

export const CareerAssessmentWizard = () => {
  const {
    assessmentResponses,
    assessmentStep,
    setAssessmentResponse,
    nextAssessmentStep,
    prevAssessmentStep,
    setAssessmentStep,
    submitAssessment,
    resetAssessment,
    isAssessmentCompleted,
    completedAt,
    setActiveTab,
    getRecommendations,
  } = useCareerAdvisorStore();

  const totalQuestions = ASSESSMENT_QUESTIONS.length;
  const currentQuestion = ASSESSMENT_QUESTIONS[assessmentStep] || ASSESSMENT_QUESTIONS[0];
  const selectedOptionId = assessmentResponses[currentQuestion.id];

  const answeredCount = Object.keys(assessmentResponses).length;
  const progressPercent = Math.round((answeredCount / totalQuestions) * 100);

  const isCurrentAnswered = !!selectedOptionId;
  const isLastQuestion = assessmentStep === totalQuestions - 1;

  const topRecommendations = getRecommendations().slice(0, 3);

  if (isAssessmentCompleted) {
    return (
      <div className="space-y-4 pb-4 animate-in fade-in duration-200">
        <div className="p-4 sm:p-4 sm:p-5 rounded-2xl bg-app-card border border-app-border shadow-sm dark:shadow-none space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold shadow-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                <span>Assessment Completed & Active</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold text-app-text">
                Career Discovery Profile Synchronized
              </h2>
              <p className="text-xs sm:text-sm text-app-muted max-w-xl leading-relaxed">
                Your responses have calibrated the deterministic recommendation engine.
                {completedAt && ` Recorded on ${new Date(completedAt).toLocaleDateString()}.`}
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={resetAssessment}
              leftIcon={<RotateCcw className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
              className="border-slate-300 dark:border-app-border text-app-muted hover:bg-slate-100 dark:hover:bg-white/5 flex-shrink-0 text-xs rounded-xl font-bold bg-slate-50 dark:bg-transparent shadow-xs"
            >
              Retake Assessment
            </Button>
          </div>

          {/* Top Aligned Roles Card */}
          <div className="pt-4 border-t border-app-border">
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block mb-3">
              Top Career Archetypes Aligned with Your Answers:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {topRecommendations.map((role) => (
                <div
                  key={role.id}
                  className="p-4 rounded-2xl bg-app-input border border-app-border space-y-1 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-app-text truncate">{role.title}</span>
                    <span className="text-xs tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                      {role.matchPercentage}%
                    </span>
                  </div>
                  <span className="text-[11px] text-app-muted block">{role.sector}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <Button
              variant="primary"
              size="md"
              onClick={() => setActiveTab('recommendations')}
              rightIcon={<ArrowRight className="w-4 h-4" />}
              className="bg-indigo-600 text-white hover:bg-indigo-500 font-semibold text-xs rounded-xl shadow-md"
            >
              Explore Calibrated Recommendations
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-4 max-w-3xl mx-auto animate-in fade-in duration-200">
      {/* Wizard Header */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Question {assessmentStep + 1} of {totalQuestions}
            </span>
            <h2 className="text-xl sm:text-2xl font-semibold text-app-text tracking-tight mt-0.5">
              {currentQuestion.title}
            </h2>
          </div>
          <span className="text-xs tabular-nums font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 dark:bg-emerald-500/15 px-3.5 py-1 rounded-full border border-app-border">
            {progressPercent}% Complete
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2.5 bg-slate-100 dark:bg-app-card rounded-full overflow-hidden border border-app-border p-0.5">
          <div
            className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-300 rounded-full"
            style={{ width: `${Math.max(10, ((assessmentStep + 1) / totalQuestions) * 100)}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="p-4 sm:p-4 sm:p-5 rounded-2xl bg-app-card border border-app-border space-y-6 shadow-sm dark:shadow-none">
        <div className="space-y-1.5 pb-3 border-b border-app-border">
          <h3 className="text-base sm:text-lg font-semibold text-app-text leading-snug">
            {currentQuestion.question}
          </h3>
          <p className="text-xs sm:text-sm text-app-muted">
            {currentQuestion.description}
          </p>
        </div>

        {/* Options List */}
        <div className="space-y-3">
          {currentQuestion.options.map((option) => {
            const isSelected = selectedOptionId === option.id;

            return (
              <div
                key={option.id}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setAssessmentResponse(currentQuestion.id, option.id);
                  }
                }}
                onClick={() => setAssessmentResponse(currentQuestion.id, option.id)}
                className={cn(
                  'p-4 sm:p-5 rounded-2xl border transition-all duration-150 cursor-pointer flex items-start gap-4 select-none shadow-xs',
                  isSelected
                    ? 'bg-indigo-500/5 dark:bg-indigo-500/10 border-indigo-500/40 ring-2 ring-indigo-500/20 shadow-sm'
                    : 'bg-app-input border-app-border hover:border-emerald-500/30 dark:hover:border-slate-700 hover:bg-emerald-500/5 dark:hover:bg-white/5'
                )}
              >
                {/* Radio Indicator */}
                <div
                  className={cn(
                    'w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors',
                    isSelected
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-300 dark:border-emerald-500/40 bg-transparent'
                  )}
                >
                  {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                </div>

                <div className="space-y-1 min-w-0">
                  <h4 className="text-sm sm:text-base font-bold text-app-text">
                    {option.label}
                  </h4>
                  <p className="text-xs sm:text-sm text-app-muted leading-relaxed">
                    {option.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Step Navigation Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-app-border">
          <Button
            variant="ghost"
            size="sm"
            onClick={prevAssessmentStep}
            disabled={assessmentStep === 0}
            leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
            className="text-app-muted hover:text-slate-900 dark:hover:text-white disabled:opacity-30 rounded-xl"
          >
            Previous
          </Button>

          <div className="flex items-center gap-2">
            {isLastQuestion ? (
              <Button
                variant="primary"
                size="md"
                onClick={submitAssessment}
                disabled={!isCurrentAnswered}
                leftIcon={<CheckCircle2 className="w-4 h-4" />}
                className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/40 disabled:opacity-40 rounded-xl font-bold text-xs"
              >
                Complete & Calibrate
              </Button>
            ) : (
              <Button
                variant="primary"
                size="md"
                onClick={nextAssessmentStep}
                disabled={!isCurrentAnswered}
                rightIcon={<ArrowRight className="w-4 h-4" />}
                className="bg-indigo-600 text-white hover:bg-indigo-500 font-bold shadow-md shadow-emerald-500/20 disabled:opacity-40 rounded-xl font-bold text-xs"
              >
                Next Question
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
