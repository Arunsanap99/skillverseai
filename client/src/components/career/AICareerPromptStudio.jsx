import React, { useState, useRef } from 'react';
import {
  Sparkles,
  Zap,
  ArrowRight,
  RotateCcw,
  Sliders,
  ChevronDown,
  ChevronUp,
  Bookmark,
  Compass,
  CheckCircle2,
  Clock,
  Target,
  GraduationCap,
  Briefcase,
  Layers,
  Code2,
  Building2,
  Flame,
  BrainCircuit,
  AlertCircle,
  HelpCircle,
  Trash2,
} from 'lucide-react';
import { useCareerAdvisorStore } from '../../stores/useCareerAdvisorStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { CareerPlanResultDashboard } from './CareerPlanResultDashboard';
import { cn } from '../../utils/cn';

const EXAMPLE_PROMPTS = [
  {
    id: 'p1',
    title: 'Full-Stack in 6 Months',
    prompt: 'I want to become a Full-Stack Developer in 6 months.',
    tag: 'Web & Cloud',
    icon: Code2,
    gradient: 'from-blue-500/10 to-indigo-500/10 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-500/20',
  },
  {
    id: 'p2',
    title: 'Google SDE Placement',
    prompt: 'I want to prepare for a Google Software Engineer interview.',
    tag: 'FAANG Interview',
    icon: Target,
    gradient: 'from-emerald-500/10 to-teal-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20',
  },
  {
    id: 'p3',
    title: 'AI Engineer from Scratch',
    prompt: 'I want to become an AI Engineer from beginner level.',
    tag: 'GenAI & LLMs',
    icon: BrainCircuit,
    gradient: 'from-purple-500/10 to-pink-500/10 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-500/20',
  },
  {
    id: 'p4',
    title: 'Java + DSA Placement Sprint',
    prompt: 'I know Java and DSA and want to get a product-based company placement.',
    tag: 'DSA & Systems',
    icon: Flame,
    gradient: 'from-amber-500/10 to-orange-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/20',
  },
  {
    id: 'p5',
    title: 'Data Science 1-Year Plan',
    prompt: 'I want to become a Data Scientist within one year.',
    tag: 'ML & Analytics',
    icon: Compass,
    gradient: 'from-sky-500/10 to-cyan-500/10 text-sky-600 dark:text-sky-400 border-sky-200 dark:border-sky-500/20',
  },
];

const POPULAR_CAREERS = [
  'Full-Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Java Developer',
  'Python Developer',
  'MERN Stack Developer',
  'Software Engineer',
  'Data Analyst',
  'Data Scientist',
  'Machine Learning Engineer',
  'AI Engineer',
  'Cloud Engineer',
  'DevOps Engineer',
  'Cybersecurity Engineer',
  'UI/UX Designer',
  'Mobile App Developer',
  'Android Developer',
  'iOS Developer',
  'Database Administrator',
  'QA Engineer',
  'Product Manager',
];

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
    setActiveTab,
  } = useCareerAdvisorStore();

  const authUser = useAuthStore((state) => state.user);

  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false);
  const [showSavedModal, setShowSavedModal] = useState(false);
  const [validationMessage, setValidationMessage] = useState('');
  const textareaRef = useRef(null);

  const charLimit = 1500;
  const currentChars = careerPrompt.length;

  const handleSelectExample = (promptText) => {
    setCareerPrompt(promptText);
    setValidationMessage('');
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  const handleClearPrompt = () => {
    setCareerPrompt('');
    setValidationMessage('');
  };

  const handleGeneratePlan = async () => {
    const trimmed = careerPrompt.trim();
    if (!trimmed) {
      setValidationMessage('Please describe your career goal or select an example prompt.');
      return;
    }
    if (trimmed.length < 15) {
      setValidationMessage('Please provide a bit more detail (at least 15 characters) for a high-quality roadmap.');
      return;
    }
    setValidationMessage('');
    await executeGenerateCareerPlan(trimmed);
  };

  // If an active generated career plan is open, render the 8-tab Result Dashboard
  if (activeCareerPlan) {
    return (
      <CareerPlanResultDashboard
        plan={activeCareerPlan}
        onBack={() => setActiveCareerPlan(null)}
      />
    );
  }

  return (
    <div className="space-y-6 font-sans animate-in fade-in duration-200">
      {/* 1. Header Banner */}
      <div className="rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all">
        <div className="space-y-1">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                  Career Trajectory Planner
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-mono font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  <Zap className="w-3 h-3 text-emerald-500" />
                  Adaptive Intelligence
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-[#B4BFD6] mt-0.5">
                Generate personalized milestones, skill acquisition plans, and company readiness roadmaps
              </p>
            </div>
          </div>
        </div>

        {/* Saved Plans */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setShowSavedModal(!showSavedModal)}
            className="px-3.5 py-2 rounded-lg bg-[#F5F7FB] dark:bg-[#0E1422] hover:bg-slate-100 dark:hover:bg-[#1C2436]/40 border border-[#DCE3EE] dark:border-[#303C50] text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer flex items-center gap-2"
          >
            <Bookmark className="w-3.5 h-3.5 text-emerald-500" />
            <span>Saved Plans ({savedCareerPlans.length})</span>
          </button>
        </div>
      </div>

      {/* 2. Hero Career Prompt Input Area */}
      <div className="rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-6 space-y-5 relative overflow-hidden transition-all">
        <div className="flex items-center justify-between">
          <label
            htmlFor="career-prompt-textarea"
            className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2"
          >
            <Compass className="w-4 h-4 text-emerald-500" />
            <span>Describe Your Career Objective</span>
          </label>
          <span
            className={cn(
              'text-xs sm:text-sm font-mono font-medium',
              currentChars > 1400
                ? 'text-rose-500 font-bold'
                : 'text-slate-500 dark:text-[#B4BFD6]'
            )}
          >
            {currentChars} / {charLimit}
          </span>
        </div>

        {/* Multiline Textarea */}
        <div className="relative">
          <textarea
            ref={textareaRef}
            id="career-prompt-textarea"
            rows={5}
            maxLength={charLimit}
            value={careerPrompt}
            onChange={(e) => {
              setCareerPrompt(e.target.value);
              if (validationMessage) setValidationMessage('');
            }}
            placeholder="Describe your career goal, current experience, interests, and where you want to reach..."
            className="w-full text-base sm:text-lg p-5 sm:p-6 rounded-2xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/80 dark:bg-[#161D2E] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/15 transition-all resize-none shadow-inner leading-relaxed min-h-[140px]"
          />

          {validationMessage && (
            <p className="text-xs sm:text-sm text-rose-600 dark:text-rose-400 flex items-center gap-1.5 pt-2 font-medium animate-in fade-in">
              <AlertCircle className="w-4 h-4" />
              <span>{validationMessage}</span>
            </p>
          )}

          {generationError && (
            <div className="p-3.5 mt-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 text-xs sm:text-sm flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{generationError}</span>
              </div>
              <button
                type="button"
                onClick={handleGeneratePlan}
                className="font-bold underline cursor-pointer text-xs sm:text-sm"
              >
                Retry
              </button>
            </div>
          )}
        </div>

        {/* Action Controls Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-1">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleClearPrompt}
              disabled={!careerPrompt}
              className="px-4 py-2.5 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] text-xs sm:text-sm font-semibold text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#222E45] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer flex items-center gap-2 shadow-2xs"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Clear Prompt</span>
            </button>

            <span className="hidden md:inline-block text-xs sm:text-sm text-slate-500 dark:text-[#B4BFD6] font-mono">
              Natural language enabled • Any engineering domain
            </span>
          </div>

          <button
            type="button"
            onClick={handleGeneratePlan}
            disabled={isGeneratingPlan || !careerPrompt.trim()}
            className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm sm:text-base shadow-[0_4px_24px_rgba(147,51,234,0.4)] hover:shadow-[0_6px_30px_rgba(147,51,234,0.55)] hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2.5"
          >
            {isGeneratingPlan ? (
              <>
                <span className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                <span>Synthesizing Plan...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5 text-amber-300" />
                <span>Generate Career Plan</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* 3. Clickable Example Prompts */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-500" />
            <span>Example Career Inquiries (Click to populate)</span>
          </span>
          <span className="text-xs sm:text-sm font-mono text-slate-500 dark:text-[#B4BFD6] font-semibold">
            5 Curated Tracks
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {EXAMPLE_PROMPTS.map((ex) => {
            const Icon = ex.icon;
            const isSelected = careerPrompt === ex.prompt;

            return (
              <div
                key={ex.id}
                onClick={() => handleSelectExample(ex.prompt)}
                className={cn(
                  'group p-5 sm:p-6 rounded-2xl border bg-white dark:bg-app-card hover:-translate-y-1 hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between gap-4 shadow-xs min-h-[160px] sm:min-h-[175px]',
                  isSelected
                    ? 'border-purple-500 ring-2 ring-purple-500/20 bg-purple-500/[0.04]'
                    : 'border-slate-200/80 dark:border-app-border hover:border-purple-400/50'
                )}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={cn('text-xs font-mono font-extrabold px-2.5 py-1 rounded-md border', ex.gradient)}>
                      {ex.tag}
                    </span>
                    <Icon className="w-4 h-4 text-slate-400 group-hover:text-purple-500 transition-colors" />
                  </div>
                  <h4 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] line-clamp-3 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors leading-snug">
                    &ldquo;{ex.prompt}&rdquo;
                  </h4>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-[#303C50] text-xs sm:text-sm font-bold text-purple-600 dark:text-purple-400">
                  <span>Use this prompt</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Optional Career Preferences (Collapsible Accordion) */}
      <div className="rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-app-border bg-white dark:bg-app-card p-4 sm:p-7 shadow-xs space-y-3 sm:space-y-4">
        <button
          type="button"
          onClick={() => setIsPreferencesOpen(!isPreferencesOpen)}
          className="w-full flex items-center justify-between gap-2.5 text-left cursor-pointer group"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-500/20 flex-shrink-0">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                Refine With Optional Career Preferences
              </h3>
              <p className="text-xs text-slate-500 dark:text-[#B4BFD6] mt-0.5">
                Optional: Target role, companies, available study hours, and timeline
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-semibold text-slate-400 dark:text-[#77869D] hidden sm:inline">
              {isPreferencesOpen ? 'Collapse' : 'Expand Form'}
            </span>
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-center text-slate-500">
              {isPreferencesOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </div>
        </button>

        {isPreferencesOpen && (
          <div className="pt-4 border-t border-slate-100 dark:border-[#303C50] space-y-4 animate-in fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Education */}
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                  Current Education
                </label>
                <select
                  value={optionalPreferences.education || 'B.Tech Computer Science'}
                  onChange={(e) => updateOptionalPreferences({ education: e.target.value })}
                  className="w-full text-xs sm:text-sm p-3 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#161D2E] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-purple-500 shadow-2xs"
                >
                  <option value="B.Tech Computer Science">B.Tech / B.E Computer Science</option>
                  <option value="BCA / MCA">BCA / MCA</option>
                  <option value="Non-CS Engineering">Non-CS Engineering (ECE/Mech/Civil)</option>
                  <option value="B.Sc / M.Sc Computer Science">B.Sc / M.Sc Computer Science / IT</option>
                  <option value="Self-Taught / Bootcamp">Self-Taught / Coding Bootcamp</option>
                  <option value="Working Professional">Working Professional in Tech</option>
                </select>
              </div>

              {/* Experience Level */}
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                  Current Experience Level
                </label>
                <select
                  value={optionalPreferences.experienceLevel || 'Beginner / Student'}
                  onChange={(e) => updateOptionalPreferences({ experienceLevel: e.target.value })}
                  className="w-full text-xs sm:text-sm p-3 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#161D2E] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-purple-500 shadow-2xs"
                >
                  <option value="Complete Beginner">Complete Beginner (No coding experience)</option>
                  <option value="Beginner / Student">Beginner / Student (Knows basic syntax)</option>
                  <option value="Intermediate">Intermediate (1-2 projects built)</option>
                  <option value="Advanced / SDE-1">Advanced / Placement Ready</option>
                </select>
              </div>

              {/* Target Job Role */}
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                  Target Job Role
                </label>
                <input
                  type="text"
                  value={optionalPreferences.targetRole || ''}
                  onChange={(e) => updateOptionalPreferences({ targetRole: e.target.value })}
                  placeholder="e.g. Full-Stack Developer, AI Engineer"
                  className="w-full text-xs sm:text-sm p-3 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#161D2E] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400 focus:outline-none focus:border-purple-500 shadow-2xs"
                />
              </div>

              {/* Target Companies */}
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                  Target Companies
                </label>
                <input
                  type="text"
                  value={optionalPreferences.targetCompanies || ''}
                  onChange={(e) => updateOptionalPreferences({ targetCompanies: e.target.value })}
                  placeholder="e.g. Google, Microsoft, Amazon, Top Unicorns"
                  className="w-full text-xs sm:text-sm p-3 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#161D2E] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400 focus:outline-none focus:border-purple-500 shadow-2xs"
                />
              </div>

              {/* Available Daily Learning Hours */}
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                  Daily Study Hours Available
                </label>
                <select
                  value={optionalPreferences.dailyHours || '2-4 hours/day'}
                  onChange={(e) => updateOptionalPreferences({ dailyHours: e.target.value })}
                  className="w-full text-xs sm:text-sm p-3 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#161D2E] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-purple-500 shadow-2xs"
                >
                  <option value="1-2 hours/day">1-2 hours/day (Light consistency)</option>
                  <option value="2-4 hours/day">2-4 hours/day (Recommended standard)</option>
                  <option value="4-6 hours/day">4-6 hours/day (Intensive sprint)</option>
                  <option value="6+ hours/day (Full-time)">6+ hours/day (Full-time dedication)</option>
                </select>
              </div>

              {/* Desired Completion Timeline */}
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                  Desired Completion Timeline
                </label>
                <select
                  value={optionalPreferences.timeline || '6 months'}
                  onChange={(e) => updateOptionalPreferences({ timeline: e.target.value })}
                  className="w-full text-xs sm:text-sm p-3 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#161D2E] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-purple-500 shadow-2xs"
                >
                  <option value="3 months">3 Months (Aggressive Sprint)</option>
                  <option value="6 months">6 Months (Optimal Balance)</option>
                  <option value="9 months">9 Months (Comprehensive Placement)</option>
                  <option value="1 year">1 Year (Mastery Curriculum)</option>
                </select>
              </div>
            </div>

            {/* Quick Pill presets for Target Career */}
            <div className="pt-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-[#B4BFD6] block mb-2">
                Popular Target Careers (Click to set):
              </span>
              <div className="flex flex-wrap gap-2">
                {POPULAR_CAREERS.slice(0, 10).map((roleName) => (
                  <button
                    key={roleName}
                    type="button"
                    onClick={() => updateOptionalPreferences({ targetRole: roleName })}
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer',
                      optionalPreferences.targetRole === roleName
                        ? 'bg-purple-500/15 border-purple-500 text-purple-700 dark:text-purple-300 font-bold shadow-xs'
                        : 'bg-slate-100 dark:bg-[#1B2436] border-[#DCE3EE] dark:border-[#303C50] text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white'
                    )}
                  >
                    {roleName}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 5. Supported Pillars Preview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-5 sm:p-6 rounded-3xl border border-slate-200/90 dark:border-app-border bg-white dark:bg-app-card space-y-3 shadow-xs hover:border-purple-500/30 transition-all">
          <div className="w-10 h-10 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-500/20">
            <Compass className="w-5 h-5" />
          </div>
          <h4 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Mermaid.js Visual Roadmaps
          </h4>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B4BFD6] leading-relaxed">
            Generates interactive, zooming flowchart diagrams mapping phases from fundamentals to production placement.
          </p>
        </div>

        <div className="p-5 sm:p-6 rounded-3xl border border-slate-200/90 dark:border-app-border bg-white dark:bg-app-card space-y-3 shadow-xs hover:border-emerald-500/30 transition-all">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <h4 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Deterministic Skill Analysis
          </h4>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B4BFD6] leading-relaxed">
            Diagnoses programming, framework, and database competencies with prioritized learning activities.
          </p>
        </div>

        <div className="p-5 sm:p-6 rounded-3xl border border-slate-200/90 dark:border-app-border bg-white dark:bg-app-card space-y-3 shadow-xs hover:border-sky-500/30 transition-all">
          <div className="w-10 h-10 rounded-2xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center border border-sky-500/20">
            <Briefcase className="w-5 h-5" />
          </div>
          <h4 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Portfolio Projects & DSA
          </h4>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#B4BFD6] leading-relaxed">
            Recommends beginner-to-advanced project features, complexity standards, and tailored interview questions.
          </p>
        </div>
      </div>

      {/* 6. Saved Plans Modal Drawer */}
      {showSavedModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-app-card border border-slate-200 dark:border-app-border rounded-3xl max-w-xl w-full p-5 sm:p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#303C50]">
              <div className="flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-purple-500" />
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Your Saved Career Plans
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSavedModal(false)}
                className="text-xs font-semibold text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                Close ✕
              </button>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto custom-scrollbar pr-1">
              {savedCareerPlans.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs font-mono">
                  No saved plans yet. Generate your first plan using the prompt studio!
                </div>
              ) : (
                savedCareerPlans.map((plan) => (
                  <div
                    key={plan.id}
                    className="p-3.5 rounded-2xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/50 dark:bg-[#161D2E] flex items-center justify-between gap-3 shadow-2xs hover:border-purple-400 transition-colors group cursor-pointer"
                  >
                    <div
                      className="space-y-0.5 flex-1 min-w-0"
                      onClick={() => {
                        setActiveCareerPlan(plan);
                        setShowSavedModal(false);
                      }}
                    >
                      <h4 className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                        {plan.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {plan.timeline} • Target: {plan.targetLevel}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 flex-shrink-0">
                      <div
                        className="text-right"
                        onClick={() => {
                          setActiveCareerPlan(plan);
                          setShowSavedModal(false);
                        }}
                      >
                        <span className="text-xs font-bold font-mono text-purple-600 dark:text-purple-400 block">
                          {plan.progress}% Complete
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {new Date(plan.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteSavedPlan(plan.id);
                        }}
                        title="Delete Plan"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AICareerPromptStudio;

