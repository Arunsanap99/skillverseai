import React, { useState } from 'react';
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
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  ExternalLink,
  ArrowRight,
  ArrowLeft,
  Check,
  AlertCircle,
  ChevronDown,
  BarChart2,
  X,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useResumeStore } from '../../stores/useResumeStore';
import { requestAiAssistance } from '../../services/resumeAiService';
import { ResumePreviewDocument } from './ResumePreviewDocument';
import { isPhotoTemplate } from '../../services/resumeService';
import { TEMPLATE_CATALOG } from './templates/ResumeTemplateGallery';
import { ResumeStepSections } from './form/ResumeStepSections';
import { useResumeForm } from '../../hooks/useResumeForm';
import { cn } from '../../utils/cn';

const STEPS = [
  { id: 1, key: 'personal', title: 'Personal Info', heading: 'Personal Information', icon: User, desc: 'Add your basic details so employers can identify and contact you.' },
  { id: 2, key: 'summary', title: 'Summary', heading: 'Professional Summary', icon: FileText, desc: 'Write 2–4 concise sentences highlighting your strengths and impact.' },
  { id: 3, key: 'education', title: 'Education', heading: 'Education', icon: GraduationCap, desc: 'Add your university degrees, coursework, and academic achievements.' },
  { id: 4, key: 'experience', title: 'Experience', heading: 'Work Experience', icon: Briefcase, desc: 'Include full-time roles, internships, research, or freelance work.' },
  { id: 5, key: 'skills', title: 'Skills', heading: 'Skills & Tech Stack', icon: Code2, desc: 'Organize your core programming languages, frameworks, and tools.' },
  { id: 6, key: 'projects', title: 'Projects', heading: 'Key Projects', icon: FolderGit2, desc: 'Showcase technical builds, live demos, and measurable results.' },
  { id: 7, key: 'certifications', title: 'Certifications', heading: 'Certifications', icon: Award, desc: 'Add industry certifications and verified credentials.' },
  { id: 8, key: 'achievements', title: 'Achievements', heading: 'Achievements & Awards', icon: Trophy, desc: 'Highlight competitions, scholarships, and notable recognitions.' },
  { id: 9, key: 'languages', title: 'Languages', heading: 'Languages', icon: Globe, desc: 'Specify spoken languages and your proficiency level.' },
  { id: 10, key: 'review', title: 'Additional', heading: 'Additional Information', icon: Plus, desc: 'Add coursework, extracurricular leadership, publications & verify readiness.' },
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
    progressPercent,
    completedCount,
    isSectionCompleted,
    handleStepClick: hookHandleStepClick,
    handleNext: hookHandleNext,
    handlePrev: hookHandlePrev,
  } = useResumeForm(resume, 10);

  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState('');
  const [saveToast, setSaveToast] = useState(false);
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [showReadinessMenu, setShowReadinessMenu] = useState(false);
  const [previewZoom, setPreviewZoom] = useState(0.55);

  const personal = resume.personal || {};
  const education = resume.education || [];
  const skills = resume.skills || [];
  const summary = resume.summary || '';
  const design = resume.design || {};
  const currentTemplate = design.template || 'ats';
  const isCurrentPhotoTemplate = isPhotoTemplate(currentTemplate);

  const handleManualSave = async () => {
    if (saveNow) {
      await saveNow();
    }
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2500);
  };

  const handleNext = () => {
    if (currentStep < 10) {
      const moved = hookHandleNext();
      if (moved) {
        if (saveNow) saveNow();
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
  };

  const handleStepClick = (stepId) => {
    hookHandleStepClick(stepId);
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
  const readinessLabel =
    atsScore >= 80 ? 'ATS Ready' : atsScore >= 55 ? 'Getting Strong' : 'In Progress';

  return (
    <div className="flex h-full flex-col w-full max-w-[1440px] mx-auto px-2 sm:px-4 gap-3 sm:gap-3.5">
      {/* Compact Top Action Toolbar */}
      <div className="shrink-0 rounded-xl border border-app-border bg-app-card px-3 sm:px-4 py-2.5 shadow-sm dark:shadow-none">
        <div className="flex flex-col sm:flex-row flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3">
          {/* Left Group: Back, Section Indicator, Template Selector, Readiness Selector */}
          <div className="flex items-center justify-between sm:justify-start gap-2 sm:gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setViewMode('templates');
                navigate('/app/career/resume-builder/templates');
              }}
              className="h-10 px-3 sm:px-3.5 rounded-lg border border-app-border bg-slate-50 dark:bg-[#151E35] hover:bg-slate-100 dark:hover:bg-[#1A2540] hover:border-indigo-500/45 text-slate-900 dark:text-[#F4F6FC] text-sm font-semibold inline-flex items-center gap-2 transition-all cursor-pointer active:scale-[0.98]"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-500 dark:text-[#94A3B8]" />
              <span>Templates</span>
            </button>

            <span className="hidden sm:inline-block h-5 w-px bg-slate-200 dark:bg-[#24324E]" />



            {/* Template Selector */}
            <div className="inline-flex items-center gap-1.5 min-w-0 order-last basis-full sm:order-none sm:basis-auto">
              <span className="text-xs text-slate-500 dark:text-[#94A3B8] hidden md:inline">Template:</span>
              <div className="relative inline-flex items-center w-full sm:w-auto">
                <FileText className="w-3.5 h-3.5 text-slate-500 dark:text-[#94A3B8] absolute left-3 pointer-events-none" />
                <select
                  aria-label="Select resume template"
                  value={currentTemplate}
                  onChange={(e) => {
                    const tpl = TEMPLATE_CATALOG.find((t) => t.id === e.target.value);
                    applyTemplate?.(e.target.value, design.accentColor || tpl?.defaultAccentColor);
                  }}
                  className="w-full truncate sm:w-auto h-10 pl-9 pr-7 rounded-lg border border-app-border bg-slate-50 dark:bg-[#151E35] hover:bg-slate-100 dark:hover:bg-[#1A2540] hover:border-indigo-500/45 text-sm font-semibold text-slate-900 dark:text-[#F4F6FC] appearance-none focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all cursor-pointer"
                >
                  {TEMPLATE_CATALOG.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-[#94A3B8] absolute right-2.5 pointer-events-none" />
              </div>
            </div>

            <span className="hidden xl:inline-block h-5 w-px bg-slate-200 dark:bg-[#24324E]" />

            {/* Live Readiness Indicator + Dropdown Audit */}
            <div className="relative inline-flex items-center gap-1.5">
              <span className="text-xs text-slate-500 dark:text-[#94A3B8] hidden xl:inline">Readiness:</span>
              <button
                type="button"
                onClick={() => setShowReadinessMenu((prev) => !prev)}
                className="h-10 px-3 sm:px-3.5 rounded-lg border border-app-border bg-slate-50 dark:bg-[#151E35] hover:bg-slate-100 dark:hover:bg-[#1A2540] hover:border-indigo-500/45 text-sm font-semibold text-slate-900 dark:text-[#F4F6FC] inline-flex items-center gap-2 sm:gap-2 cursor-pointer transition-all active:scale-[0.98]"
              >
                <BarChart2 className="w-3.5 h-3.5 text-indigo-500 dark:text-[#96A8FF]" />
                <span className="hidden sm:inline">{readinessLabel}</span>
                <span className="text-[11px] font-mono text-indigo-600 dark:text-[#96A8FF]">{atsScore}%</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-[#94A3B8]" />
              </button>

              {showReadinessMenu && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setShowReadinessMenu(false)} />
                  <div className="absolute right-0 sm:left-0 sm:right-auto top-full mt-2 w-64 rounded-xl border border-slate-200 dark:border-[#26334A] bg-white dark:bg-[#11182B] shadow-xl p-3.5 z-40 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-[#F4F6FC]">Live Resume Audit</span>
                      <span className="font-mono font-bold text-indigo-600 dark:text-[#96A8FF]">{atsScore}% ATS</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-[#1A2540] overflow-hidden">
                      <div
                        className="h-full bg-indigo-500 rounded-full transition-all"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                      {completedCount} of 9 scored sections completed ({progressPercent}% overall progress).
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right Group: Preview Toggle Switch, Clear, Save */}
          <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-2.5 flex-wrap pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/70 dark:border-[#24324E]/70">
            {/* Switch Preview Toggle */}
            <div className="inline-flex items-center gap-2 pr-1">
              <span className="text-xs font-medium text-slate-500 dark:text-[#94A3B8]">Preview</span>
              <button
                type="button"
                role="switch"
                aria-checked={showLivePreview}
                aria-label="Toggle live preview"
                onClick={() => setShowLivePreview((prev) => !prev)}
                className={cn(
                  'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer',
                  showLivePreview
                    ? 'bg-indigo-600 border-indigo-500'
                    : 'bg-slate-200 dark:bg-[#151E35] border-slate-300 dark:border-[#26334A]'
                )}
              >
                <span
                  className={cn(
                    'inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform',
                    showLivePreview ? 'translate-x-5' : 'translate-x-1'
                  )}
                />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-block h-5 w-px bg-slate-200 dark:bg-[#24324E]" />

              <button
                type="button"
                onClick={() => {
                  if (clearDummyData) clearDummyData();
                }}
                title="Clear form fields and start fresh"
                className="h-10 px-3 sm:px-3.5 rounded-lg border border-app-border bg-white dark:bg-[#151E35] hover:border-rose-500/45 hover:bg-rose-500/10 hover:text-rose-500 text-slate-900 dark:text-[#F4F6FC] text-sm font-semibold inline-flex items-center gap-2 transition-all cursor-pointer active:scale-[0.98]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>

              <button
                type="button"
                onClick={handleManualSave}
                className="h-10 px-3.5 sm:px-4 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-200 text-sm font-semibold inline-flex items-center gap-2 transition-all cursor-pointer active:scale-[0.98]"
              >
                {saveToast ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                <span>{saveToast ? 'Saved' : 'Save'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Horizontal Numbered Progress Stepper (1 through 10) */}
      <div className="hidden md:block lg:hidden px-2 mb-1 sm:px-3 py-0.5">
        <div className="relative flex items-center justify-between">
          <div className="absolute left-4 right-4 top-1/2 -translate-y-1/2 h-[1.5px] bg-slate-200 dark:bg-[#24324E] z-0" />
          <div
            className="absolute left-4 top-1/2 -translate-y-1/2 h-[1.5px] bg-indigo-500 z-0 transition-all duration-300"
            style={{ width: `calc(${((currentStep - 1) / (STEPS.length - 1)) * 100}% - 16px)` }}
          />
          {STEPS.map((s) => {
            const isActive = currentStep === s.id;
            const isDone = isSectionCompleted(s.id);
            const isPassed = s.id < currentStep || isDone;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleStepClick(s.id)}
                title={`${s.id}. ${s.title}`}
                aria-label={`Step ${s.id}: ${s.title}`}
                className={cn(
                  'relative z-10 size-9 rounded-full text-xs font-bold flex items-center justify-center transition-all cursor-pointer border',
                  isActive
                    ? 'bg-indigo-600 border-indigo-500 text-white ring-4 ring-indigo-500/20 shadow-sm'
                    : isPassed
                      ? 'bg-indigo-500/15 border-indigo-500/60 text-indigo-600 dark:text-[#C7D2FE] dark:bg-[#151E35]'
                      : 'bg-white dark:bg-[#11182B] border-slate-200 dark:border-[#24324E] text-slate-500 dark:text-[#94A3B8] hover:border-indigo-500/50 hover:text-slate-900 dark:hover:text-[#F4F6FC]'
                )}
              >
                {s.id}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile / Tablet Step Rail (< md screens) */}
      <div className="md:hidden w-full">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const isActive = currentStep === s.id;
            const isCompleted = isSectionCompleted(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleStepClick(s.id)}
                aria-current={isActive ? 'step' : undefined}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-xs whitespace-nowrap flex-shrink-0 transition-all cursor-pointer border',
                  isActive
                    ? 'bg-indigo-600 border-indigo-500 text-white font-semibold shadow-xs'
                    : 'bg-white dark:bg-[#11182B] border-slate-200 dark:border-[#24324E] text-slate-500 dark:text-[#94A3B8]'
                )}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{s.id}. {s.title}</span>
                {isCompleted && <CheckCircle2 className="w-3 h-3 shrink-0 text-emerald-400" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Preserved Left Section Navigation Panel + Active Section Form + Optional Right Live Preview */}
      <div className="grid min-h-0 flex-1 grid-rows-1 grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Section Navigation Sidebar */}
        <aside
          className={cn(
            'hidden lg:flex flex-col gap-1 rounded-xl border border-app-border bg-app-card p-3 shadow-sm dark:shadow-none max-h-full overflow-y-auto overscroll-contain custom-scrollbar [&>button]:shrink-0',
            showLivePreview ? 'lg:col-span-3 xl:col-span-3' : 'lg:col-span-3 xl:col-span-3'
          )}
        >
          {/* Mini Completion Header */}
          <div className="px-2 pt-1 pb-2.5 mb-1 border-b border-slate-200/70 dark:border-[#26334A]/70 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-slate-500 dark:text-slate-400 uppercase tracking-wider">Sections</span>
              <span className="font-mono tabular-nums text-indigo-600 dark:text-indigo-300">{completedCount}/9 scored</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-200/80 dark:bg-white/[0.07] overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {STEPS.map((s) => {
            const isActive = currentStep === s.id;
            const isCompleted = isSectionCompleted(s.id);

            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleStepClick(s.id)}
                aria-current={isActive ? 'step' : undefined}
                className={cn(
                  'relative w-full flex min-h-11 items-center justify-between px-3 py-2 rounded-lg text-left text-sm transition-all cursor-pointer border',
                  isActive
                    ? 'bg-indigo-50 border-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:border-indigo-400/30 dark:text-indigo-100 font-semibold'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-white/[0.04] hover:text-slate-900 dark:hover:text-[#F4F6FC] font-medium'
                )}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <s.icon aria-hidden="true" className={cn("size-[17px] shrink-0", isActive ? "text-indigo-600 dark:text-indigo-300" : "text-slate-500 dark:text-slate-400")} />
                  <span className="truncate">{s.title}</span>
                </span>

                {isCompleted && (
                  <CheckCircle2
                    className={cn('w-4 h-4 shrink-0', isActive ? 'text-indigo-500 dark:text-indigo-300' : 'text-emerald-400')}
                  />
                )}
              </button>
            );
          })}
        </aside>

        {/* Center Active Form Card */}
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
          className={cn(
            'guided-builder-form max-h-full overflow-y-auto overscroll-contain custom-scrollbar min-w-0 rounded-2xl border border-app-border bg-app-card shadow-sm dark:shadow-none px-3 sm:px-6 xl:px-7 pb-1 space-y-5',
            showLivePreview ? 'lg:col-span-5 xl:col-span-5' : 'lg:col-span-9 xl:col-span-9'
          )}
        >
          {/* Consistent Header Strip Across All 10 Steps */}
          <div className="sticky top-0 z-10 bg-app-card flex items-center gap-3.5 py-3 sm:py-4 border-b border-app-border">

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-[#F4F6FC] tracking-tight leading-snug">
                  {activeStepMeta.heading}
                </h1>
                <span className="ml-auto rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold tabular-nums text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-200">
                  Step {currentStep} of 10
                </span>
              </div>
              <p className="hidden sm:block text-sm text-app-muted mt-1 leading-relaxed">
                {activeStepMeta.desc}
              </p>
            </div>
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

          {/* Validation Error Alert Banner */}
          {validationError && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center justify-between gap-3 animate-in fade-in duration-150">
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />
                <span className="truncate">{validationError}</span>
              </div>
              <button
                type="button"
                onClick={() => setValidationError(null)}
                className="px-2.5 py-1 rounded-md text-rose-600 hover:bg-rose-500/15 font-bold text-xs cursor-pointer flex-shrink-0 transition-colors"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Bottom Step Actions: Previous & Save & Continue */}
          <div className="sticky bottom-0 z-10 py-4 border-t border-app-border bg-app-card flex items-center justify-between gap-3">
            <button
              type="button"
              aria-label="Previous section"
              onClick={handlePrev}
              disabled={currentStep === 1}
              className="h-10 px-3 sm:px-4 rounded-lg border border-app-border bg-app-card hover:bg-app-hover text-app-text text-sm font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-40 disabled:pointer-events-none"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Previous</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="h-10 px-3 sm:px-5 rounded-lg focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary bg-primary hover:bg-indigo-700 text-primary-foreground text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition-all duration-150 cursor-pointer active:scale-[0.98]"
            >
              <span>{currentStep === 10 ? 'Save & Open Editor' : 'Save & Continue'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>

        {/* Right: Sticky Live Real-Time Preview Canvas */}
        {showLivePreview && (
          <div className="hidden lg:flex lg:col-span-4 xl:col-span-4 min-w-0 flex-col h-full bg-slate-50 dark:bg-[#0B1222] border border-slate-200 dark:border-[#24324E] rounded-2xl overflow-hidden shadow-sm">
            {/* Top Preview Control Strip */}
            <div className="px-3.5 py-2.5 bg-white/95 dark:bg-[#11182B]/95 border-b border-slate-200 dark:border-[#24324E] flex items-center justify-between gap-2 z-10 backdrop-blur-md">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                  Real-Time Preview
                </span>
                <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 rounded-md border border-indigo-200/60 dark:border-indigo-500/20 capitalize truncate">
                  {design.template || 'Stockholm'}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="choice-buttons flex items-center text-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewZoom((z) => Math.max(0.35, Math.round((z - 0.05) * 100) / 100))}
                    className="w-5 h-5 flex items-center justify-center rounded text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    title="Zoom Out"
                  >
                    -
                  </button>
                  <span className="text-[10px] font-mono font-bold min-w-[32px] text-center text-slate-700 dark:text-slate-200">
                    {Math.round(previewZoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewZoom((z) => Math.min(1.1, Math.round((z + 0.05) * 100) / 100))}
                    className="w-5 h-5 flex items-center justify-center rounded text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    title="Zoom In"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (saveNow) saveNow();
                    setViewMode('editor');
                    navigate('/app/career/resume-builder/edit');
                  }}
                  className="p-1.5 rounded-xl border border-slate-200 dark:border-[#26334A] bg-white dark:bg-[#151E35] text-slate-500 dark:text-[#94A3B8] hover:text-indigo-500 cursor-pointer shadow-2xs"
                  title="Open Live Editor Studio"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Scrollable Document Canvas */}
            <div className="flex-1 overflow-auto custom-scrollbar p-3 flex items-start bg-slate-100/60 dark:bg-[#0B1222]/80">
              <div
                style={{
                  zoom: previewZoom,
                }}
                className="shadow-md shrink-0 mx-auto rounded-sm my-1"
              >
                <ResumePreviewDocument resume={resume} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Android / Mobile Live Preview Fullscreen Sheet (< lg screens, rendered in Portal above Navbar) */}
      {showLivePreview &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="lg:hidden fixed inset-0 z-[1100] bg-black/65 backdrop-blur-xs flex flex-col animate-in fade-in duration-150"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile resume preview"
          >
            <div className="h-14 px-3 bg-white dark:bg-[#11182B] border-b border-slate-200 dark:border-[#24324E] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setShowLivePreview(false)}
                  aria-label="Back to form"
                  className="w-10 h-10 rounded-full hover:bg-slate-100 dark:hover:bg-[#1A2540] text-slate-900 dark:text-[#F4F6FC] flex items-center justify-center cursor-pointer shrink-0 active:scale-95"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-bold text-slate-900 dark:text-[#F4F6FC] truncate">
                  Live Preview
                </span>
                <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-[#96A8FF] bg-indigo-500/10 px-2 py-0.5 rounded-md border border-indigo-500/20 capitalize truncate">
                  {design.template || 'Stockholm'}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (saveNow) saveNow();
                    setShowLivePreview(false);
                    setViewMode('editor');
                    navigate('/app/career/resume-builder/edit');
                  }}
                  className="h-9 px-3.5 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Studio</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowLivePreview(false)}
                  aria-label="Close preview"
                  className="w-10 h-10 rounded-full border border-slate-200 dark:border-[#26334A] bg-slate-50 dark:bg-[#151E35] text-slate-500 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-white flex items-center justify-center cursor-pointer active:scale-95"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-3 flex justify-center items-start bg-slate-100 dark:bg-[#0B1222] pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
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
                    className="shrink-0 relative flex flex-col items-center"
                  >
                    <div
                      style={{
                        width: '794px',
                        transform: `scale(${mobileScale})`,
                        transformOrigin: 'top center',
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

