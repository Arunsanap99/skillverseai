import * as Dialog from '@radix-ui/react-dialog';
import React, { useState, useRef } from 'react';
import {
  ChevronDown,
  AlertCircle,
  Trash2,
  Bookmark,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import { useCareerAdvisorStore } from '../../stores/useCareerAdvisorStore';
import { CareerPlanResultDashboard } from './CareerPlanResultDashboard';

const PLAN_TEMPLATES = [
  {
    id: 'fullstack',
    label: 'Full-Stack Developer (6 mo)',
    role: 'Full-Stack Developer',
    timeline: '6 Months',
    prompt: 'Build and deploy a scalable full-stack web application using React, Node.js, PostgreSQL, and modern cloud hosting.',
  },
  {
    id: 'ai',
    label: 'AI Engineer (6 mo)',
    role: 'AI Engineer',
    timeline: '6 Months',
    prompt: 'I want to become an AI Engineer mastering Python, ML, LLMs, and deploying real-world AI projects.',
  },
  {
    id: 'data',
    label: 'Data Analyst (4 mo)',
    role: 'Data Analyst',
    timeline: '4 Months',
    prompt: 'Master SQL, Python, and dashboarding to turn datasets into portfolio-ready analytics projects.',
  },
  {
    id: 'android',
    label: 'Android Developer (5 mo)',
    role: 'Android Developer',
    timeline: '5 Months',
    prompt: 'Build and ship an offline-first native Android app using Kotlin and Jetpack Compose architecture.',
  },
  {
    id: 'dsa',
    label: 'DSA + Placement (3 mo)',
    role: 'SDE-1',
    timeline: '3 Months',
    prompt: 'Prepare for software engineering placements with structured DSA practice, core CS subjects, and mock interviews.',
  },
  {
    id: 'backend',
    label: 'Backend & DevOps (6 mo)',
    role: 'DevOps / Cloud Engineer',
    timeline: '6 Months',
    prompt: 'Design scalable backend APIs, microservices, Dockerized deployments, and CI/CD pipelines on AWS.',
  },
];

const FEATURE_CHIPS = [
  'Skill Gap Analysis',
  'Personalized Career Paths',
  'Weekly Milestones',
  'Hands-on Projects',
];

const ROLE_OPTIONS = [
  'AI Engineer',
  'Full-Stack Developer',
  'Data Analyst',
  'Android Developer',
  'SDE-1',
  'Backend Engineer',
  'Frontend Engineer',
  'DevOps / Cloud Engineer',
];

const DAILY_HOUR_OPTIONS = ['1 Hour', '2 Hours', '3 Hours', '4 Hours'];
const TIMELINE_OPTIONS = ['4 Weeks', '8 Weeks', '3 Months', '4 Months', '5 Months', '6 Months', '1 Year'];
const EXPERIENCE_OPTIONS = ['Beginner', 'Intermediate', 'Advanced'];

export const AICareerPromptStudio = () => {
  const {
    careerPrompt = '',
    setCareerPrompt,
    isGeneratingPlan,
    generationError,
    activeCareerPlan,
    setActiveCareerPlan,
    executeGenerateCareerPlan,
    deleteSavedPlan,
    optionalPreferences = {},
    updateOptionalPreferences,
    savedCareerPlans = [],
  } = useCareerAdvisorStore();

  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false);
  const [showSavedModal, setShowSavedModal] = useState(false);
  const [validationMessage, setValidationMessage] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const textareaRef = useRef(null);
  const charLimit = 1500;
  const currentChars = careerPrompt.length;

  const handleGeneratePlan = async () => {
    const trimmed = careerPrompt.trim();
    if (trimmed.length < 15) textareaRef.current?.focus();
    if (!trimmed) {
      setValidationMessage('Please describe your career goal.');
      return;
    }
    if (trimmed.length < 15) {
      setValidationMessage('Please provide a bit more detail (at least 15 characters) for a high-quality roadmap.');
      return;
    }
    setValidationMessage('');
    await executeGenerateCareerPlan(trimmed);
  };

  const handleTemplateSelect = (templateId) => {
    setSelectedTemplateId(templateId);
    const tpl = PLAN_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setCareerPrompt(tpl.prompt);
    updateOptionalPreferences({
      targetRole: tpl.role,
      timeline: tpl.timeline,
    });
    setValidationMessage('');
    textareaRef.current?.focus();
  };

  if (activeCareerPlan) {
    return (
      <CareerPlanResultDashboard
        plan={activeCareerPlan}
        onBack={() => setActiveCareerPlan(null)}
      />
    );
  }

  return (
    <div className="plan-builder mx-auto w-full max-w-[1080px]">
      {/* Centered Hero */}
      <header className="advisor-hero">
        <div className="advisor-hero-glow-center" aria-hidden="true" />

        <div className="relative z-10 mx-auto max-w-3xl">
          <span className="advisor-pill hidden sm:inline-flex">AI Career Advisor</span>

          <h1 className="advisor-hero-title mt-2 text-3xl font-bold leading-[1.08] sm:text-5xl lg:text-[3.25rem]">
            Career Advisor
          </h1>

          <p className="mx-auto mt-2.5 max-w-2xl text-sm font-medium text-app-muted sm:text-[15.5px]">
            Turn your career goal into a personalized, AI-powered weekly learning plan.
          </p>
          <p className="mx-auto mt-1 hidden sm:block max-w-2xl text-xs text-app-muted/75 sm:text-[13px]">
            Define your target role below to generate a structured weekly curriculum with milestones and projects.
          </p>

          <div className="mt-4 hidden sm:flex flex-wrap items-center justify-center gap-2">
            {FEATURE_CHIPS.map((label) => (
              <span key={label} className="advisor-feature-chip">
                {label}
              </span>
            ))}
          </div>
        </div>
      </header>

      {/* Unified Prompt Composer Bar */}
      <div className="advisor-composer-shell career-composer relative z-10 mx-auto w-full">
        <div className="advisor-composer-inner px-4 pb-3 pt-3.5 sm:px-5 sm:pb-3.5 sm:pt-4">
          <div className="flex flex-col sm:flex-row items-start gap-3">
            <textarea
              ref={textareaRef}
              id="career-prompt-textarea"
              rows={3}
              maxLength={charLimit}
              value={careerPrompt}
              onChange={(e) => {
                setCareerPrompt(e.target.value);
                if (validationMessage) setValidationMessage('');
              }}
              placeholder="I want to become an AI Engineer mastering Python, ML, LLMs, and deploying real-world AI projects..."
              disabled={isGeneratingPlan}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  handleGeneratePlan();
                }
              }}
              className="block w-full resize-none border-0 bg-transparent text-[15px] leading-6 text-app-text placeholder:text-app-muted/70 focus:outline-none"
            />
            <div className="flex w-full sm:w-auto shrink-0 justify-between sm:flex-col items-end gap-1.5 pt-0.5">
              <span className="text-xs font-medium tabular-nums text-app-muted">
                {currentChars} / {charLimit}
              </span>
              {savedCareerPlans.length > 0 && (
                <button
                  type="button"
                  disabled={isGeneratingPlan}
                  onClick={() => setShowSavedModal(true)}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-[#96A8FF] transition-colors hover:bg-[#536DFE]/15"
                >
                  <Bookmark className="size-3" />
                  <span>Saved ({savedCareerPlans.length})</span>
                </button>
              )}
            </div>
          </div>

          {validationMessage && (
            <p
              role="alert"
              className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-500 dark:text-rose-400"
            >
              <AlertCircle className="size-3.5 shrink-0" />
              <span>{validationMessage}</span>
            </p>
          )}

          {generationError && (
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-rose-500/25 bg-rose-500/10 p-2.5 text-xs text-rose-600 dark:text-rose-300">
              <div className="flex items-center gap-2">
                <AlertCircle className="size-3.5 shrink-0" />
                <span>{generationError}</span>
              </div>
              <button
                type="button"
                onClick={handleGeneratePlan}
                className="shrink-0 font-semibold underline"
              >
                Retry
              </button>
            </div>
          )}

          {/* Single-Line Compact Toolbar */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-app-border/70 pt-3 lg:flex-nowrap">
            <div className="advisor-options flex min-w-0 flex-wrap items-center gap-1.5 lg:flex-nowrap">
              {/* Target Role */}
              <label className="relative">
                <select
                  aria-label="Target role"
                  disabled={isGeneratingPlan}
                  value={optionalPreferences.targetRole || ''}
                  onChange={(event) => updateOptionalPreferences({ targetRole: event.target.value })}
                  className="advisor-select-pill w-[148px]"
                >
                  <option value="">Target Role</option>
                  {ROLE_OPTIONS.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-app-muted" />
              </label>

              {/* Daily Time */}
              <label className="relative">
                <select
                  aria-label="Daily time"
                  disabled={isGeneratingPlan}
                  value={optionalPreferences.dailyHours || ''}
                  onChange={(event) => updateOptionalPreferences({ dailyHours: event.target.value })}
                  className="advisor-select-pill w-[112px]"
                >
                  <option value="">Daily Time</option>
                  {DAILY_HOUR_OPTIONS.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-app-muted" />
              </label>

              {/* Duration */}
              <label className="relative">
                <select
                  aria-label="Duration"
                  disabled={isGeneratingPlan}
                  value={optionalPreferences.timeline || ''}
                  onChange={(event) => updateOptionalPreferences({ timeline: event.target.value })}
                  className="advisor-select-pill w-[108px]"
                >
                  <option value="">Duration</option>
                  {TIMELINE_OPTIONS.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-app-muted" />
              </label>

              {/* Experience */}
              <label className="relative">
                <select
                  aria-label="Experience level"
                  disabled={isGeneratingPlan}
                  value={optionalPreferences.experienceLevel || ''}
                  onChange={(event) => updateOptionalPreferences({ experienceLevel: event.target.value })}
                  className="advisor-select-pill w-[112px]"
                >
                  <option value="">Experience</option>
                  {EXPERIENCE_OPTIONS.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-app-muted" />
              </label>

              {/* Plan Templates Dropdown */}
              <label className="relative">
                <select
                  aria-label="Plan templates"
                  disabled={isGeneratingPlan}
                  value={selectedTemplateId}
                  onChange={(event) => handleTemplateSelect(event.target.value)}
                  className="advisor-select-pill w-[142px]"
                >
                  <option value="">Plan Templates</option>
                  {PLAN_TEMPLATES.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-app-muted" />
              </label>

              {/* More Options Toggle */}
              <button
                type="button"
                disabled={isGeneratingPlan}
                aria-expanded={isPreferencesOpen}
                onClick={() => setIsPreferencesOpen((open) => !open)}
                className="advisor-btn-pill shrink-0"
              >
                <SlidersHorizontal className="size-3 text-app-muted" />
                <span>More</span>
                <ChevronDown
                  className={isPreferencesOpen ? 'size-3 rotate-180 text-app-muted transition-transform' : 'size-3 text-app-muted transition-transform'}
                />
              </button>
            </div>

            {/* Primary CTA */}
            <button
              type="button"
              onClick={handleGeneratePlan}
              disabled={isGeneratingPlan || !careerPrompt.trim()}
              className="advisor-create-btn inline-flex h-[2.15rem] shrink-0 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white disabled:cursor-not-allowed sm:text-[13px]"
            >
              {isGeneratingPlan ? (
                <>
                  <span className="size-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  <span>Creating…</span>
                </>
              ) : (
                <>
                  <Sparkles className="size-3.5" />
                  <span>Create Plan</span>
                </>
              )}
            </button>
          </div>

          {/* Expandable Extra Preferences */}
          {isPreferencesOpen && (
            <div className="mt-3 grid min-w-0 gap-3 border-t border-app-border/60 pt-3 sm:grid-cols-2">
              {[
                ['education', 'Education', 'e.g. B.Tech CSE 3rd Year'],
                ['targetCompanies', 'Target companies', 'e.g. Google, Microsoft, Amazon'],
              ].map(([key, label, placeholder]) => (
                <label key={key} className="min-w-0 text-xs font-medium text-app-muted">
                  {label}
                  <input
                    disabled={isGeneratingPlan}
                    maxLength={120}
                    placeholder={placeholder}
                    value={optionalPreferences[key] || ''}
                    onChange={(event) => updateOptionalPreferences({ [key]: event.target.value })}
                    className="mt-1 block h-9 w-full rounded-lg border border-app-border bg-app-input px-3 text-xs text-app-text placeholder:text-app-muted/60 focus:border-[#748BFF] focus:outline-none dark:bg-[#0B1222]/85"
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Saved plans dialog */}
      <Dialog.Root open={showSavedModal} onOpenChange={setShowSavedModal}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[1100] bg-black/60 backdrop-blur-sm" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-0 z-[1101] m-auto h-fit max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-auto rounded-2xl border border-app-border bg-app-card p-4 text-app-text shadow-2xl sm:p-5"
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <Dialog.Title className="text-lg font-semibold tracking-tight">
                Your saved career plans
              </Dialog.Title>
              <Dialog.Close className="rounded-lg px-3 py-1.5 text-sm text-app-muted hover:bg-app-hover">
                Close
              </Dialog.Close>
            </div>
            <div className="divide-y divide-app-border">
              {savedCareerPlans.length === 0 ? (
                <div className="p-8 text-center text-xs tabular-nums text-app-muted">
                  Create a plan to see it here.
                </div>
              ) : (
                savedCareerPlans.map((plan) => (
                  <div key={plan.id} className="flex items-center gap-2 py-2">
                    <button
                      type="button"
                      className="min-w-0 flex-1 rounded-lg p-2 text-left hover:bg-app-hover"
                      onClick={() => {
                        setActiveCareerPlan(plan);
                        setShowSavedModal(false);
                      }}
                    >
                      <span className="block break-words text-sm font-semibold">{plan.title}</span>
                      <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs tabular-nums text-app-muted">
                        <span>{[plan.timeline, plan.targetLevel].filter(Boolean).join(' · ')}</span>
                        <span>{plan.progress ?? 0}% complete</span>
                        {plan.createdAt && Number.isFinite(Date.parse(plan.createdAt)) && (
                          <span>{new Date(plan.createdAt).toLocaleDateString()}</span>
                        )}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${plan.title}`}
                      onClick={() => deleteSavedPlan(plan.id)}
                      className="rounded-lg p-2.5 text-app-muted hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
};

export default AICareerPromptStudio;
