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
  const { score = 0 } = evaluateResume(resume);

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
    <header className="z-20 bg-white dark:bg-[#111524] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3 sm:px-4 py-2.5 transition-colors no-print shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 max-w-full">
        {/* Left: Back Navigation + Editable Document Title & Inline Save Dot */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 sm:flex-initial">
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
            aria-label={viewMode === 'editor' ? 'Back to Information Form' : 'Back to Resumes Dashboard'}
            className="w-9 h-9 rounded-[10px] border border-slate-200 dark:border-[#24324E] bg-[#F8FAFC] dark:bg-[#151E35] text-slate-500 dark:text-[#94A3B8] hover:text-indigo-500 hover:border-indigo-500/50 hover:bg-slate-100 dark:hover:bg-[#1A2540] cursor-pointer flex items-center justify-center shrink-0 transition-all active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="min-w-0 flex items-center gap-3">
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
                      className="bg-white dark:bg-[#0B1222] text-slate-900 dark:text-[#F4F6FC] text-sm font-bold px-2.5 py-1 rounded-lg border border-indigo-500 focus:outline-none max-w-[200px] sm:max-w-[260px]"
                    />
                    <button
                      type="submit"
                      className="p-1 rounded text-indigo-500 hover:bg-indigo-600/10 cursor-pointer"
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
                    className="group flex items-center gap-1.5 cursor-pointer select-none min-w-0"
                    title="Click to rename resume"
                  >
                    <h1 className="text-[15px] font-bold text-slate-900 dark:text-[#F4F6FC] tracking-tight truncate max-w-[160px] sm:max-w-[240px] md:max-w-[300px] group-hover:text-indigo-500 transition-colors">
                      {resume.title || 'Untitled Resume'}
                    </h1>
                    <PenLine className="w-3.5 h-3.5 text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </div>
                )}

                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/12 border border-emerald-200/80 dark:border-emerald-500/25 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
                  <span
                    className={cn(
                      'w-2 h-2 rounded-full',
                      saveStatus === 'saving'
                        ? 'bg-indigo-600 animate-ping'
                        : saveStatus === 'unsaved'
                          ? 'bg-amber-400'
                          : 'bg-emerald-500'
                    )}
                  />
                  <span>
                    {saveStatus === 'saving'
                      ? 'Saving...'
                      : saveStatus === 'unsaved'
                        ? 'Unsaved'
                        : 'Saved'}
                  </span>
                </span>
              </>
            ) : viewMode === 'templates' ? (
              <div>
                <h1 className="text-sm font-bold text-slate-900 dark:text-[#F4F6FC] tracking-tight">
                  Template Library
                </h1>
              </div>
            ) : (
              <div>
                <h1 className="text-sm font-bold text-slate-900 dark:text-[#F4F6FC] tracking-tight">
                  ATS Readiness Audit
                </h1>
              </div>
            )}
          </div>
        </div>

        {/* Center: Clean Segmented Switch (Edit vs Customize on Desktop lg+) */}
        <div className="hidden lg:flex items-center justify-center">
          {viewMode === 'editor' ? (
            <div className="choice-buttons flex items-center">
              <button
                type="button"
                onClick={() => setActiveTab('editor')}
                className={cn(
                  'h-8 px-5 rounded-lg text-xs font-semibold transition-colors cursor-pointer select-none',
                  activeTab !== 'design'
                    ? 'bg-violet-100 text-violet-700 dark:bg-violet-600 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                )}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('design')}
                className={cn(
                  'h-8 px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer select-none',
                  activeTab === 'design'
                    ? 'bg-violet-100 text-violet-700 dark:bg-violet-600 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                )}
              >
                Customize
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-600/10 border border-indigo-500/25 text-xs font-medium text-indigo-500">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
              <span>ATS Evaluation & Recommendations</span>
            </div>
          )}
        </div>

        {/* Right: ATS Score Pill, Undo/Redo, Templates & Primary Download PDF */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {viewMode === 'editor' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setViewMode('analyzer');
                  navigate('/app/career/resume-builder/analyzer');
                }}
                title="Click to view full ATS Readiness Audit"
                className={cn(
                  'inline-flex items-center gap-1 sm:gap-1.5 h-9 px-2.5 sm:px-3 rounded-[10px] border text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                  score >= 75
                    ? 'border-emerald-500/30 bg-emerald-500/12 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                    : score >= 40
                      ? 'border-amber-500/30 bg-amber-500/12 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400'
                      : 'border-rose-500/30 bg-rose-500/12 hover:bg-rose-500/20 text-rose-700 dark:text-rose-400'
                )}
              >
                <Check
                  className={cn(
                    'w-3.5 h-3.5 shrink-0',
                    score >= 75
                      ? 'text-emerald-500'
                      : score >= 40
                        ? 'text-amber-500'
                        : 'text-rose-500'
                  )}
                />
                <span>{score}%</span>
                <span className="hidden sm:inline">ATS</span>
              </button>

              {/* Undo / Redo Group */}
              <div className="choice-buttons hidden sm:flex items-center h-9">
                <button
                  type="button"
                  onClick={undo}
                  disabled={past.length === 0}
                  title="Undo (Ctrl+Z)"
                  aria-label="Undo"
                  className="w-8 h-7 flex items-center justify-center rounded-[8px] text-slate-500 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-[#1A2540] disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={redo}
                  disabled={future.length === 0}
                  title="Redo (Ctrl+Y)"
                  aria-label="Redo"
                  className="w-8 h-7 flex items-center justify-center rounded-[8px] text-slate-500 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-[#1A2540] disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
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
                aria-label="Switch Resume Template"
                className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3.5 rounded-[10px] border border-slate-200 dark:border-[#24324E] bg-[#F8FAFC] dark:bg-[#151E35] hover:bg-slate-100 dark:hover:bg-[#1A2540] hover:border-indigo-500/50 text-slate-900 dark:text-[#F4F6FC] text-xs font-semibold transition-all cursor-pointer active:scale-[0.98]"
              >
                <Layout className="w-3.5 h-3.5 text-slate-500 dark:text-[#94A3B8]" />
                <span className="hidden md:inline">Templates</span>
              </button>

              {/* Primary Download PDF Button */}
              <button
                type="button"
                onClick={handlePrint}
                title="Download Single-Page Vector PDF (Ctrl+P)"
                className="h-9 px-3 sm:px-4 rounded-[10px] bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-[0_4px_14px_rgba(79,70,229,0.28)] hover:shadow-[0_6px_18px_rgba(79,70,229,0.36)] transition-all flex items-center gap-1.5 cursor-pointer active:scale-[0.98] whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-white shrink-0" />
                <span className="sm:hidden">PDF</span>
                <span className="hidden sm:inline">Download PDF</span>
              </button>
            </>
          ) : viewMode === 'templates' ? (
            <button
              type="button"
              onClick={() => {
                setViewMode('landing');
                navigate('/app/career/resume-builder');
              }}
              className="h-9 px-3.5 rounded-[10px] border border-slate-200 dark:border-[#24324E] bg-[#F8FAFC] dark:bg-[#151E35] hover:bg-slate-100 dark:hover:bg-[#1A2540] text-slate-900 dark:text-[#F4F6FC] text-xs font-semibold transition-all cursor-pointer"
            >
              <span>Landing Page</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setViewMode('templates');
                navigate('/app/career/resume-builder/templates');
              }}
              className="h-9 px-3.5 rounded-[10px] border border-slate-200 dark:border-[#24324E] bg-[#F8FAFC] dark:bg-[#151E35] hover:bg-slate-100 dark:hover:bg-[#1A2540] text-slate-900 dark:text-[#F4F6FC] text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Layout className="w-3.5 h-3.5 text-indigo-500" />
              <span>Templates</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile / Tablet 3-Tab Switcher + Compact Undo/Redo (Only shown in Editor view below lg) */}
      {viewMode === 'editor' && (
        <div className="lg:hidden mt-2.5 pt-2.5 border-t border-slate-200/70 dark:border-[#24324E]/70 flex items-center gap-2">
          <div className="choice-buttons flex-1 grid grid-cols-3">
            <button
              type="button"
              onClick={() => {
                setActiveTab('editor');
                setMobileView('editor');
              }}
              className={cn(
                'h-8 rounded-[8px] text-xs font-semibold transition-all cursor-pointer select-none',
                mobileView === 'editor' && activeTab !== 'design'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-500 dark:text-[#94A3B8]'
              )}
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('design');
                setMobileView('editor');
              }}
              className={cn(
                'h-8 rounded-[8px] text-xs font-semibold transition-all cursor-pointer select-none',
                mobileView === 'editor' && activeTab === 'design'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-500 dark:text-[#94A3B8]'
              )}
            >
              Customize
            </button>
            <button
              type="button"
              onClick={() => setMobileView('preview')}
              className={cn(
                'h-8 rounded-[8px] text-xs font-semibold transition-all cursor-pointer select-none',
                mobileView === 'preview'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-500 dark:text-[#94A3B8]'
              )}
            >
              Preview
            </button>
          </div>

          <div className="choice-buttons sm:hidden flex items-center h-9 shrink-0">
            <button
              type="button"
              onClick={undo}
              disabled={past.length === 0}
              aria-label="Undo"
              className="w-8 h-7 flex items-center justify-center rounded-[7px] text-slate-500 dark:text-[#94A3B8] disabled:opacity-30"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={future.length === 0}
              aria-label="Redo"
              className="w-8 h-7 flex items-center justify-center rounded-[7px] text-slate-500 dark:text-[#94A3B8] disabled:opacity-30"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
