import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  CheckCircle2,
  RotateCcw,
  RotateCw,
  Download,
  Upload,
  PenLine,
  Check,
  Palette,
  Layout,
  ArrowLeft,
  FolderGit2,
  ChevronLeft,
} from 'lucide-react';
import { useResumeStore } from '../../stores/useResumeStore';
import { evaluateResume } from '../../utils/resumeChecker';
import { triggerPdfExport } from '../../utils/pdfExport';
import { cn } from '../../utils/cn';

export const ResumeTopBar = ({
  onOpenImportModal,
  onOpenUploadModal,
  onOpenStartModal,
}) => {
  const navigate = useNavigate();
  const {
    resume,
    updateDesignSettings,
    setResumeTitle,
    activeTab,
    setActiveTab,
    viewMode,
    setViewMode,
    past,
    future,
    undo,
    redo,
    saveStatus,
    lastSavedAt,
    mobileView,
    setMobileView,
  } = useResumeStore();

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [tempTitle, setTempTitle] = useState(resume.title);

  // Live ATS score
  const { score = 85 } = evaluateResume(resume);

  const handleTitleSubmit = (e) => {
    e.preventDefault();
    if (tempTitle.trim()) {
      setResumeTitle(tempTitle.trim());
    } else {
      setTempTitle(resume.title);
    }
    setIsEditingTitle(false);
  };

  const handlePrint = () => {
    triggerPdfExport(resume);
  };

  return (
    <header className="z-20 bg-white/95 dark:bg-[#0C101A]/95 backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] rounded-2xl px-4 sm:px-5 py-2.5 transition-colors no-print shadow-xs">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 max-w-full">
        {/* Left: Back Navigation + Editable Document Title & Status */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (viewMode === 'editor') {
                setViewMode('form');
                navigate('/app/career/resume-builder/create');
              } else {
                setViewMode('dashboard');
                navigate('/app/career/resume-builder/my-resumes');
              }
            }}
            title={viewMode === 'editor' ? 'Back to Information Form' : 'Back to Resumes Dashboard'}
            className="w-8 h-8 rounded-xl border border-slate-200/80 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] text-slate-500 hover:text-indigo-600 hover:border-indigo-200 dark:hover:border-indigo-500/30 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.08] cursor-pointer shadow-2xs flex items-center justify-center flex-shrink-0 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="min-w-0">
            {viewMode === 'editor' ? (
              <>
                {isEditingTitle ? (
                  <form onSubmit={handleTitleSubmit} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      autoFocus
                      value={tempTitle}
                      onChange={(e) => setTempTitle(e.target.value)}
                      onBlur={handleTitleSubmit}
                      className="bg-slate-50 dark:bg-white/[0.06] text-slate-900 dark:text-white text-xs font-bold px-2.5 py-1 rounded-lg border border-indigo-500 focus:outline-none max-w-[200px] sm:max-w-[280px] ring-2 ring-indigo-500/20"
                    />
                    <button
                      type="submit"
                      className="p-1 rounded text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </form>
                ) : (
                  <div
                    onClick={() => {
                      setTempTitle(resume.title);
                      setIsEditingTitle(true);
                    }}
                    className="group flex items-center gap-1.5 cursor-pointer select-none"
                    title="Click to rename resume"
                  >
                    <h1 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight truncate max-w-[140px] sm:max-w-[260px] md:max-w-[320px] group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {resume.title || 'Untitled Resume'}
                    </h1>
                    <PenLine className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                  </div>
                )}

                {/* Save Status indicator & Template Pill */}
                <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                  <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
                    <span
                      className={cn(
                        'w-1.5 h-1.5 rounded-full',
                        saveStatus === 'saving'
                          ? 'bg-indigo-500 animate-ping'
                          : saveStatus === 'unsaved'
                            ? 'bg-amber-400'
                            : 'bg-emerald-500'
                      )}
                    />
                    <span>
                      {saveStatus === 'saving'
                        ? 'Saving...'
                        : saveStatus === 'unsaved'
                          ? 'Unsaved changes'
                          : lastSavedAt
                            ? `Saved at ${lastSavedAt}`
                            : 'Saved to cloud'}
                    </span>
                  </span>
                  <span className="text-slate-300 dark:text-white/20 hidden sm:inline">•</span>
                  <span className="px-1.5 py-0.2 rounded-md bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 font-medium capitalize text-[10px] hidden sm:inline-block">
                    {resume.design?.template || 'Stockholm'}
                  </span>
                </div>
              </>
            ) : viewMode === 'templates' ? (
              <div className="flex items-center gap-2">
                <div>
                  <h1 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                    Template Library
                  </h1>
                  <p className="text-[11px] text-slate-400">
                    Choose from 12 ATS-compliant styles
                  </p>
                </div>
              </div>
            ) : (
              <div>
                <h1 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                  SkillVerse Resume Builder
                </h1>
                <p className="text-[11px] text-slate-400">
                  Professional ATS Engineering Resumes
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Center: Segmented Switch (Content vs Design) + Live ATS Metric Pill */}
        <div className="flex items-center justify-center gap-2.5">
          {viewMode === 'editor' ? (
            <>
              {/* Simple & Clean Segmented Control */}
              <div className="flex items-center p-0.5 bg-slate-100/90 dark:bg-white/[0.06] rounded-xl border border-slate-200/70 dark:border-white/[0.1] shadow-2xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('editor')}
                  className={cn(
                    'h-7 px-3.5 rounded-lg text-xs font-semibold transition-all cursor-pointer select-none',
                    activeTab !== 'design'
                      ? 'bg-white dark:bg-[#0C101A] text-slate-900 dark:text-white shadow-2xs border border-slate-200/80 dark:border-white/[0.12]'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-medium'
                  )}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('design')}
                  className={cn(
                    'h-7 px-3.5 rounded-lg text-xs font-semibold transition-all cursor-pointer select-none',
                    activeTab === 'design'
                      ? 'bg-white dark:bg-[#0C101A] text-slate-900 dark:text-white shadow-2xs border border-slate-200/80 dark:border-white/[0.12]'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-medium'
                  )}
                >
                  Customize
                </button>
              </div>

              {/* Live ATS Score Metric Pill */}
              <button
                type="button"
                onClick={() => {
                  setViewMode('analyzer');
                  navigate('/app/career/resume-builder/analyzer');
                }}
                title="Click to view full ATS Readiness Audit"
                className="hidden sm:flex items-center gap-1.5 h-8 px-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.02] hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:border-slate-300 dark:hover:border-white/[0.15] shadow-2xs text-xs font-mono transition-all cursor-pointer"
              >
                <span
                  className={cn(
                    'w-2 h-2 rounded-full',
                    score >= 80 ? 'bg-emerald-500 animate-pulse' : score >= 60 ? 'bg-amber-500' : 'bg-rose-500'
                  )}
                />
                <span className="font-bold text-slate-700 dark:text-slate-200">ATS {score}%</span>
              </button>
            </>
          ) : viewMode === 'templates' ? (
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/80 dark:border-indigo-500/25 text-xs font-medium text-indigo-700 dark:text-indigo-300">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
              <span>Choose Your Template</span>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/25 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Fill Resume Information</span>
            </div>
          )}
        </div>

        {/* Right: History, Template Quick Switch & Primary Download CTA */}
        <div className="flex items-center gap-2 flex-wrap">
          {viewMode === 'editor' ? (
            <>
              {/* Undo / Redo Group */}
              <div className="hidden sm:flex items-center bg-slate-100/90 dark:bg-white/[0.05] p-1 rounded-xl border border-slate-200/80 dark:border-white/[0.08] h-8">
                <button
                  type="button"
                  onClick={undo}
                  disabled={past.length === 0}
                  title="Undo (Ctrl+Z)"
                  className="w-6 h-6 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-white dark:hover:bg-white/[0.08] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={redo}
                  disabled={future.length === 0}
                  title="Redo (Ctrl+Y)"
                  className="w-6 h-6 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-white dark:hover:bg-white/[0.08] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Templates Switcher Button */}
              <button
                type="button"
                onClick={() => {
                  setViewMode('templates');
                  navigate('/app/career/resume-builder/templates');
                }}
                title="Switch Resume Template"
                className="hidden md:inline-flex items-center gap-1.5 h-8 px-3 rounded-xl border border-slate-200/80 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
              >
                <Layout className="w-3.5 h-3.5 text-indigo-500" />
                <span>Templates</span>
              </button>

              {/* Simple & Clean Primary Download Button */}
              <button
                type="button"
                onClick={handlePrint}
                title="Download Single-Page Vector PDF (Ctrl+P)"
                className="h-8 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-sm shadow-indigo-600/25 border border-indigo-400/30 transition-all flex items-center gap-1.5 cursor-pointer hover:scale-[1.01] active:scale-95 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-white" />
                <span>Download PDF</span>
              </button>
            </>
          ) : viewMode === 'templates' ? (
            <>
              {/* Back to Landing Page */}
              <button
                type="button"
                onClick={() => {
                  setViewMode('landing');
                  navigate('/app/career/resume-builder');
                }}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200/80 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
              >
                <span>Landing Page</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setViewMode('templates')}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200/80 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Layout className="w-3.5 h-3.5 text-indigo-500" />
                <span>Templates</span>
              </button>
            </>
          )}

          {/* Mobile Screen Switcher (Editor vs Preview) - Only shown in Editor view */}
          {viewMode === 'editor' && (
            <div className="lg:hidden flex items-center bg-slate-100 dark:bg-white/[0.05] p-1 rounded-xl border border-slate-200/90 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => setMobileView('editor')}
                className={cn(
                  'px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer',
                  mobileView === 'editor'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                )}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setMobileView('preview')}
                className={cn(
                  'px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer',
                  mobileView === 'preview'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                )}
              >
                Preview
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
