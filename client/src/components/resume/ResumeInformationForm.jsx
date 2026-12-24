import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  User,
  FileText,
  GraduationCap,
  Briefcase,
  Code2,
  FolderGit2,
  Award,
  Trophy,
  Globe,
  MoreHorizontal,
  Trash2,
  CheckCircle2,
  ExternalLink,
  ArrowRight,
  ArrowLeft,
  Check,
  AlertCircle,
  ChevronDown,
  Sparkles,
  Lightbulb,
  X,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useResumeStore } from '../../stores/useResumeStore';
import { requestAiAssistance } from '../../services/resumeAiService';
import { ResumePreviewDocument } from './ResumePreviewDocument';
import { sanitizeResumeData, isPhotoTemplate } from '../../services/resumeService';
import { TEMPLATE_CATALOG } from './templates/ResumeTemplateGallery';
import { ResumeStepSections } from './form/ResumeStepSections';
import { useResumeForm } from '../../hooks/useResumeForm';
import { cn } from '../../utils/cn';

const STEPS = [
  { id: 1, key: 'personal', title: 'Personal Information', shortTitle: 'Personal Info', icon: User, desc: 'Add your basic details so employers can identify and contact you.' },
  { id: 2, key: 'summary', title: 'Summary', shortTitle: 'Summary', icon: FileText, desc: 'Write 2–4 concise sentences highlighting your strengths and impact.' },
  { id: 3, key: 'education', title: 'Education', shortTitle: 'Education', icon: GraduationCap, desc: 'Add your university degrees, coursework, and academic achievements.' },
  { id: 4, key: 'experience', title: 'Experience', shortTitle: 'Experience', icon: Briefcase, desc: 'Include full-time roles, internships, research, or freelance work.' },
  { id: 5, key: 'skills', title: 'Skills', shortTitle: 'Skills', icon: Code2, desc: 'Organize your core programming languages, frameworks, and tools.' },
  { id: 6, key: 'projects', title: 'Projects', shortTitle: 'Projects', icon: FolderGit2, desc: 'Showcase technical builds, live demos, and measurable results.' },
  { id: 7, key: 'certifications', title: 'Certifications', shortTitle: 'Certifications', icon: Award, desc: 'Add industry certifications and verified credentials.' },
  { id: 8, key: 'achievements', title: 'Achievements', shortTitle: 'Achievements', icon: Trophy, desc: 'Highlight competitions, scholarships, and notable recognitions.' },
  { id: 9, key: 'languages', title: 'Languages', shortTitle: 'Languages', icon: Globe, desc: 'Specify spoken languages and your proficiency level.' },
  { id: 10, key: 'review', title: 'Additional', shortTitle: 'Additional', icon: MoreHorizontal, desc: 'Add coursework, extracurricular leadership, publications & verify readiness.' },
];

export const ResumeInformationForm = () => {
  const navigate = useNavigate();
  const {
    resume,
    saveNow,
    applyTemplate,
    setViewMode,
    clearDummyData,
  } = useResumeStore();

  const {
    currentStep,
    isFresher,
    setIsFresher,
    skipProjects,
    setSkipProjects,
    validationError,
    setValidationError,
    atsScore,
    completedCount,
    isSectionCompleted,
    handleStepClick: hookHandleStepClick,
    handleNext: hookHandleNext,
    handlePrev: hookHandlePrev,
  } = useResumeForm(resume, 10);

  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState('');
  const [saveToast, setSaveToast] = useState(false);
  const [showLivePreview, setShowLivePreview] = useState(true);
  const [showReadinessMenu, setShowReadinessMenu] = useState(false);

  const personal = resume.personal || {};
  const education = resume.education || [];
  const skills = resume.skills || [];
  const summary = resume.summary || '';
  const design = resume.design || {};
  const currentTemplate = design.template || 'classic';
  const currentTemplateName =
    TEMPLATE_CATALOG.find((t) => t.id === currentTemplate)?.name ||
    currentTemplate.charAt(0).toUpperCase() + currentTemplate.slice(1);
  const isCurrentPhotoTemplate = isPhotoTemplate(currentTemplate);

  // Purge any lingering dummy information on form entry unless user explicitly loaded an editable role starter
  useEffect(() => {
    if (resume && !resume.isRoleStarter) {
      const sanitized = sanitizeResumeData(resume);
      const isDifferent =
        sanitized.summary !== resume.summary ||
        (sanitized.experience || []).length !== (resume.experience || []).length ||
        (sanitized.education || []).length !== (resume.education || []).length ||
        (sanitized.certifications || []).length !== (resume.certifications || []).length ||
        (sanitized.achievements || []).length !== (resume.achievements || []).length ||
        (sanitized.projects || []).length !== (resume.projects || []).length ||
        sanitized.personal?.fullName !== resume.personal?.fullName ||
        sanitized.personal?.email !== resume.personal?.email ||
        sanitized.personal?.phone !== resume.personal?.phone ||
        sanitized.personal?.headline !== resume.personal?.headline ||
        sanitized.personal?.location !== resume.personal?.location;

      if (isDifferent) {
        useResumeStore.setState({ resume: { ...sanitized, isRoleStarter: false } });
      }
    }
  }, []);

  const assistantTips = useMemo(() => {
    const hasIdentity = Boolean(personal.fullName?.trim() && personal.headline?.trim());
    const hasContact = Boolean(personal.email?.trim() && (personal.phone?.trim() || personal.location?.trim()));
    const hasLinks = Boolean(personal.linkedin?.trim() || personal.github?.trim() || personal.website?.trim());
    const hasSummary = Boolean(summary?.trim() && summary.trim().length >= 30);
    return [
      { done: hasIdentity, text: hasIdentity ? 'Identity & role completed' : 'Add your full name and target role' },
      { done: hasContact, text: hasContact ? 'Essential contact details added' : 'Add email and phone or location' },
      { done: hasLinks, text: hasLinks ? 'Social profile links included' : 'Add LinkedIn, GitHub, or portfolio link' },
      { done: hasSummary, text: hasSummary ? 'Summary is ready' : 'Continue to Step 2: Summary' },
    ];
  }, [personal, summary]);

  const totalSections = STEPS.length;
  const displayedCompleted = Math.min(totalSections, completedCount);
  const progressPercent = Math.round((displayedCompleted / totalSections) * 100);

  const handleManualSave = async () => {
    if (saveNow) {
      await saveNow();
    }
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2000);
  };

  const handleNext = () => {
    if (currentStep < 10) {
      const moved = hookHandleNext();
      if (moved) {
        if (saveNow) saveNow();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else {
      setValidationError(null);
      if (saveNow) saveNow();
      setViewMode('editor');
      navigate('/app/career/resume-builder/edit');
    }
  };

  const handlePrev = () => {
    hookHandlePrev();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStepClick = (stepId) => {
    hookHandleStepClick(stepId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAiImproveSummary = async () => {
    setIsAiLoading(true);
    setAiSuggestion('');
    try {
      const res = await requestAiAssistance({
        actionType: 'improve-summary',
        currentText: summary,
        context: {
          role: personal.headline || 'Software Engineer',
          skills,
          education,
        },
      });
      if (res?.improvedText) {
        setAiSuggestion(res.improvedText);
      }
    } catch (e) {
      console.warn('AI assist failed:', e);
    } finally {
      setIsAiLoading(false);
    }
  };

  const activeStepMeta = STEPS[currentStep - 1] || STEPS[0];
  const readinessBarColor =
    atsScore >= 80 ? 'bg-emerald-500' : atsScore >= 40 ? 'bg-emerald-500' : 'bg-amber-500';

  return (
    <div className="w-full max-w-[1440px] mx-auto pb-8 px-2 sm:px-4 space-y-4">
      {/* Top Action Toolbar */}
      <header className="flex flex-wrap items-center justify-between gap-2.5 px-3 sm:px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111524] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        {/* Left group */}
        <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setViewMode('templates');
              navigate('/app/career/resume-builder/templates');
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#171C2E] hover:bg-slate-50 dark:hover:bg-[#1F253B] text-slate-700 dark:text-slate-100 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Templates</span>
          </button>

          <span className="hidden sm:inline-block h-4 w-px bg-slate-200 dark:bg-white/[0.1]" />

          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
            Section {currentStep}/10
          </span>

          <div className="relative inline-flex items-center">
            <select
              aria-label="Select resume template"
              value={currentTemplate}
              onChange={(e) => {
                const tpl = TEMPLATE_CATALOG.find((t) => t.id === e.target.value);
                applyTemplate?.(e.target.value, design.accentColor || tpl?.defaultAccentColor);
              }}
              className="h-9 pl-3 pr-7 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#171C2E] text-xs font-medium text-slate-800 dark:text-slate-100 appearance-none focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 cursor-pointer"
            >
              {TEMPLATE_CATALOG.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  Template: {tpl.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 pointer-events-none" />
          </div>
        </div>

        {/* Center Readiness Pill */}
        <div className="relative hidden xl:block">
          <button
            type="button"
            onClick={() => setShowReadinessMenu((prev) => !prev)}
            className="h-9 px-3.5 rounded-full border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/90 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Readiness: {atsScore}% Complete</span>
            <span className="w-12 h-1 rounded-full bg-emerald-200/80 dark:bg-emerald-950 overflow-hidden">
              <span
                className={cn('block h-full rounded-full transition-all duration-300', readinessBarColor)}
                style={{ width: `${Math.max(4, atsScore)}%` }}
              />
            </span>
          </button>

          {showReadinessMenu && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setShowReadinessMenu(false)} />
              <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-64 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#151A2C] shadow-xl p-3.5 z-40 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">ATS Readiness</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{atsScore}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-white/[0.08] overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${atsScore}%` }} />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {displayedCompleted} of {totalSections} sections completed.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Right group */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="inline-flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Preview</span>
            <button
              type="button"
              role="switch"
              aria-checked={showLivePreview}
              aria-label="Toggle live preview"
              onClick={() => setShowLivePreview((prev) => !prev)}
              className={cn(
                'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer',
                showLivePreview ? 'bg-violet-600' : 'bg-slate-300 dark:bg-white/[0.16]'
              )}
            >
              <span
                className={cn(
                  'inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform',
                  showLivePreview ? 'translate-x-[18px]' : 'translate-x-[3px]'
                )}
              />
            </button>
          </div>

          <button
            type="button"
            onClick={() => clearDummyData?.()}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#171C2E] hover:bg-rose-50 dark:hover:bg-rose-500/10 hover:border-rose-300 dark:hover:border-rose-500/30 hover:text-rose-600 dark:hover:text-rose-300 text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>

          <button
            type="button"
            onClick={handleManualSave}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#171C2E] hover:bg-slate-50 dark:hover:bg-[#1F253B] text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Check className={cn('w-3.5 h-3.5', saveToast ? 'text-emerald-500' : 'text-slate-400')} />
            <span>{saveToast ? 'Saved' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="h-9 px-4 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer active:scale-[0.98]"
          >
            <span>{currentStep === 10 ? 'Open Editor' : 'Save & Continue'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Horizontal Numbered Stepper (1–10 with labels) */}
      <nav aria-label="Resume sections progress" className="hidden md:block px-3 pt-1 pb-2">
        <div className="relative flex items-start justify-between">
          <div className="absolute left-6 right-6 top-3.5 h-px bg-slate-200 dark:bg-white/[0.1] z-0" />
          <div
            className="absolute left-6 top-3.5 h-px bg-violet-500 z-0 transition-all duration-300"
            style={{ width: `calc(${((currentStep - 1) / (STEPS.length - 1)) * 100}% - 12px)` }}
          />
          {STEPS.map((s) => {
            const isActive = currentStep === s.id;
            const isDone = isSectionCompleted(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleStepClick(s.id)}
                className="relative z-10 flex flex-col items-center gap-1.5 cursor-pointer group min-w-[68px]"
              >
                <span
                  className={cn(
                    'w-7 h-7 rounded-full text-[11px] font-bold flex items-center justify-center transition-all border',
                    isActive
                      ? 'bg-violet-600 border-violet-500 text-white ring-4 ring-violet-500/20'
                      : isDone
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-[#1A2033] border-slate-200 dark:border-white/[0.1] text-slate-500 dark:text-slate-400 group-hover:border-violet-400'
                  )}
                >
                  {s.id}
                </span>
                <span
                  className={cn(
                    'text-[11px] leading-tight text-center max-w-[92px] truncate',
                    isActive
                      ? 'font-semibold text-slate-900 dark:text-white'
                      : 'font-medium text-slate-500 dark:text-slate-400'
                  )}
                >
                  {s.shortTitle}
                </span>
                {isActive && (
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 -mt-1">Step {s.id}</span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Step Rail */}
      <div className="md:hidden flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
        {STEPS.map((s) => {
          const Icon = s.icon;
          const isActive = currentStep === s.id;
          const isDone = isSectionCompleted(s.id);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => handleStepClick(s.id)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap shrink-0 border cursor-pointer',
                isActive
                  ? 'bg-violet-600 border-violet-500 text-white font-semibold'
                  : 'bg-white dark:bg-[#131829] border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-300'
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{s.id}. {s.shortTitle}</span>
              {isDone && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
            </button>
          );
        })}
      </div>

      {/* Main 3-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Sidebar: SECTIONS */}
        <aside className="hidden lg:flex lg:col-span-2 flex-col rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111524] p-3 sticky top-3 space-y-1">
          <div className="flex items-center justify-between px-2 pt-1 pb-2.5 border-b border-slate-100 dark:border-white/[0.06] mb-1">
            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
              Sections
            </span>
            <span className="text-[11px] font-medium text-slate-400 dark:text-slate-400 tabular-nums">
              {displayedCompleted}/{totalSections}
            </span>
          </div>

          {STEPS.map((s) => {
            const Icon = s.icon;
            const isActive = currentStep === s.id;
            const isDone = isSectionCompleted(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleStepClick(s.id)}
                className={cn(
                  'w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-[12.5px] transition-colors cursor-pointer border',
                  isActive
                    ? 'bg-violet-50 border-violet-200/80 text-violet-700 font-semibold dark:bg-violet-500/15 dark:border-violet-400/30 dark:text-violet-200'
                    : 'border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.04] hover:text-slate-900 dark:hover:text-white font-medium'
                )}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Icon
                    className={cn(
                      'w-3.5 h-3.5 shrink-0',
                      isActive ? 'text-violet-600 dark:text-violet-300' : 'text-slate-400 dark:text-slate-500'
                    )}
                  />
                  <span className="truncate">{s.id}. {s.shortTitle}</span>
                </span>
                {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
              </button>
            );
          })}

          <div className="pt-3 mt-2 border-t border-slate-100 dark:border-white/[0.06] px-1.5 space-y-1.5">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Progress: {displayedCompleted}/{totalSections} completed
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full bg-violet-600 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </aside>

        {/* Center Active Section Form */}
        <motion.main
          key={currentStep}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.15 }}
          className={cn(
            'guided-builder-form space-y-4 min-w-0',
            showLivePreview ? 'lg:col-span-6' : 'lg:col-span-10'
          )}
        >
          {/* Clean Section Heading */}
          <div className="flex items-start justify-between gap-3 px-0.5">
            <div>
              <h1 className="text-[22px] font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                {activeStepMeta.title}
              </h1>
              <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1">
                {activeStepMeta.desc} • Step {currentStep} of 10
              </p>
            </div>
            {currentStep === 2 && (
              <button
                type="button"
                onClick={handleAiImproveSummary}
                disabled={isAiLoading}
                className="h-9 px-3 rounded-lg border border-violet-200 dark:border-violet-400/30 bg-violet-50/70 dark:bg-violet-500/15 hover:bg-violet-100/80 dark:hover:bg-violet-500/25 text-violet-700 dark:text-violet-200 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isAiLoading ? 'Drafting...' : 'Auto-fill with AI'}</span>
              </button>
            )}
          </div>

          <ResumeStepSections
            currentStep={currentStep}
            isCurrentPhotoTemplate={isCurrentPhotoTemplate}
            currentTemplate={currentTemplate}
            isFresher={isFresher}
            setIsFresher={setIsFresher}
            skipProjects={skipProjects}
            setSkipProjects={setSkipProjects}
            setValidationError={setValidationError}
            isAiLoading={isAiLoading}
            aiSuggestion={aiSuggestion}
            setAiSuggestion={setAiSuggestion}
            handleAiImproveSummary={handleAiImproveSummary}
            isSectionCompleted={isSectionCompleted}
            handleStepClick={handleStepClick}
            completedCount={completedCount}
          />

          {validationError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="truncate">{validationError}</span>
              </div>
              <button
                type="button"
                onClick={() => setValidationError(null)}
                className="px-2 py-1 rounded hover:bg-rose-500/15 font-semibold cursor-pointer shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Bottom Step Navigation */}
          <div className="pt-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentStep === 1}
              className="h-10 px-4 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#171C2E] hover:bg-slate-50 dark:hover:bg-[#1F253B] text-slate-700 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="h-10 px-5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer active:scale-[0.98]"
            >
              <span>{currentStep === 10 ? 'Save & Open Editor' : 'Save & Continue'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.main>

        {/* Right Column: Live Resume Preview + AI Profile Assistant */}
        {showLivePreview && (
          <aside className="hidden lg:flex lg:col-span-4 flex-col gap-4 sticky top-3">
            {/* Live Resume Preview Card */}
            <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111524] overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="px-4 py-3 flex items-center justify-between border-b border-slate-100 dark:border-white/[0.06]">
                <div className="min-w-0">
                  <h2 className="text-[13.5px] font-bold text-slate-900 dark:text-white leading-tight">
                    Live Resume Preview
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {currentTemplateName} Template • Auto-updates
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (saveNow) saveNow();
                    setViewMode('editor');
                    navigate('/app/career/resume-builder/edit');
                  }}
                  title="Open full editor"
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] text-slate-500 dark:text-slate-300 hover:text-violet-600 dark:hover:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-500/10 cursor-pointer transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="p-3 bg-slate-50/70 dark:bg-[#0C101C] flex justify-center overflow-hidden">
                <div
                  className="relative overflow-hidden rounded-sm shadow-md bg-white"
                  style={{ width: '318px', height: '410px' }}
                >
                  <div
                    style={{
                      width: '794px',
                      transform: 'scale(0.4)',
                      transformOrigin: 'top left',
                    }}
                  >
                    <ResumePreviewDocument resume={resume} />
                  </div>
                </div>
              </div>
            </div>

            {/* AI Profile Assistant Card */}
            <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111524] p-4 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  <h3 className="text-[13.5px] font-bold text-slate-900 dark:text-white">
                    AI Profile Assistant
                  </h3>
                </div>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                  ATS Score: {atsScore}%
                </span>
              </div>

              <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-600 to-emerald-500 transition-all duration-300"
                  style={{ width: `${Math.max(3, atsScore)}%` }}
                />
              </div>

              <ul className="space-y-2">
                {assistantTips.map((tip) => (
                  <li key={tip.text} className="flex items-center gap-2 text-xs">
                    {tip.done ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : (
                      <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    )}
                    <span className={tip.done ? 'text-slate-700 dark:text-slate-200' : 'text-slate-500 dark:text-slate-400'}>
                      {tip.text}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        )}
      </div>

      {/* Mobile Fullscreen Preview Sheet */}
      {showLivePreview &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="lg:hidden fixed inset-0 z-[1100] bg-black/65 backdrop-blur-xs flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile resume preview"
          >
            <div className="h-14 px-3 bg-white dark:bg-[#111524] border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setShowLivePreview(false)}
                  aria-label="Back to form"
                  className="w-9 h-9 rounded-full hover:bg-slate-100 dark:hover:bg-white/[0.08] text-slate-900 dark:text-white flex items-center justify-center cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  Live Preview
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowLivePreview(false)}
                aria-label="Close preview"
                className="w-9 h-9 rounded-full border border-slate-200 dark:border-white/[0.1] text-slate-500 dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-3 flex justify-center items-start bg-slate-100 dark:bg-[#0C101C]">
              {(() => {
                const mobileScale =
                  typeof window !== 'undefined'
                    ? Math.min(0.85, Math.max(0.36, Math.floor(((window.innerWidth - 28) / 794) * 100) / 100))
                    : 0.44;
                return (
                  <div
                    style={{
                      width: `${Math.round(794 * mobileScale)}px`,
                      minHeight: `${Math.round(1123 * mobileScale)}px`,
                    }}
                    className="shrink-0 relative"
                  >
                    <div
                      style={{
                        width: '794px',
                        transform: `scale(${mobileScale})`,
                        transformOrigin: 'top left',
                      }}
                      className="shadow-2xl rounded-sm overflow-hidden"
                    >
                      <ResumePreviewDocument resume={resume} />
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
