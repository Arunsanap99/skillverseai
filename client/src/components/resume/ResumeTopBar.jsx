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
    <header className="z-20 bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] rounded-[14px] px-3 sm:px-4 py-2.5 transition-colors no-print shadow-xs">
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
            className="w-9 h-9 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-[#F8FAFC] dark:bg-[#1B2436] text-[#64748B] dark:text-[#A8B5CA] hover:text-[#5064F5] hover:border-[#5064F5]/50 hover:bg-slate-100 dark:hover:bg-[#222E45] cursor-pointer flex items-center justify-center shrink-0 transition-all active:scale-95"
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
                      className="bg-white dark:bg-[#111A29] text-[#0F172A] dark:text-[#F8FAFC] text-sm font-bold px-2.5 py-1 rounded-lg border border-[#5064F5] focus:outline-none max-w-[200px] sm:max-w-[260px]"
                    />
                    <button
                      type="submit"
                      className="p-1 rounded text-[#5064F5] hover:bg-[#5064F5]/10 cursor-pointer"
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
                    <h1 className="text-[15px] font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight truncate max-w-[160px] sm:max-w-[240px] md:max-w-[300px] group-hover:text-[#5064F5] transition-colors">
                      {resume.title || 'Untitled Resume'}
                    </h1>
                    <PenLine className="w-3.5 h-3.5 text-[#64748B] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </div>
                )}

                <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#A8B5CA] shrink-0">
                  <span
                    className={cn(
                      'w-2 h-2 rounded-full',
                      saveStatus === 'saving'
                        ? 'bg-[#5064F5] animate-ping'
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
                <h1 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                  Template Library
                </h1>
              </div>
            ) : (
              <div>
                <h1 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                  ATS Readiness Audit
                </h1>
              </div>
            )}
          </div>
        </div>

        {/* Center: Clean Segmented Switch (Edit vs Customize on Desktop lg+) */}
        <div className="hidden lg:flex items-center justify-center">
          {viewMode === 'editor' ? (
            <div className="flex items-center p-1 bg-[#F8FAFC] dark:bg-[#111A29] rounded-[12px] border border-[#DCE3EE] dark:border-[#303C50]">
              <button
                type="button"
                onClick={() => setActiveTab('editor')}
                className={cn(
                  'h-8 px-5 rounded-[9px] text-xs font-semibold transition-all cursor-pointer select-none',
                  activeTab !== 'design'
                    ? 'bg-[#5064F5] text-white shadow-[0_2px_10px_rgba(80,100,245,0.28)]'
                    : 'text-[#64748B] dark:text-[#A8B5CA] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                )}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('design')}
                className={cn(
                  'h-8 px-4 rounded-[9px] text-xs font-semibold transition-all cursor-pointer select-none',
                  activeTab === 'design'
                    ? 'bg-[#5064F5] text-white shadow-[0_2px_10px_rgba(80,100,245,0.28)]'
                    : 'text-[#64748B] dark:text-[#A8B5CA] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                )}
              >
                Customize
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#5064F5]/10 border border-[#5064F5]/25 text-xs font-medium text-[#5064F5]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#5064F5]" />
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
                className="inline-flex items-center gap-1 sm:gap-1.5 h-9 px-2.5 sm:px-3 rounded-[10px] border border-emerald-500/30 bg-emerald-500/12 hover:bg-emerald-500/20 text-[11px] sm:text-xs font-semibold text-emerald-700 dark:text-emerald-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>{score}%</span>
                <span className="hidden sm:inline">ATS</span>
              </button>

              {/* Undo / Redo Group */}
              <div className="hidden sm:flex items-center bg-[#F8FAFC] dark:bg-[#1B2436] p-0.5 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] h-9">
                <button
                  type="button"
                  onClick={undo}
                  disabled={past.length === 0}
                  title="Undo (Ctrl+Z)"
                  aria-label="Undo"
                  className="w-8 h-7 flex items-center justify-center rounded-[8px] text-[#64748B] dark:text-[#A8B5CA] hover:text-[#0F172A] dark:hover:text-white hover:bg-white dark:hover:bg-[#222E45] disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={redo}
                  disabled={future.length === 0}
                  title="Redo (Ctrl+Y)"
                  aria-label="Redo"
                  className="w-8 h-7 flex items-center justify-center rounded-[8px] text-[#64748B] dark:text-[#A8B5CA] hover:text-[#0F172A] dark:hover:text-white hover:bg-white dark:hover:bg-[#222E45] disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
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
                className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3.5 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-[#F8FAFC] dark:bg-[#1B2436] hover:bg-slate-100 dark:hover:bg-[#222E45] hover:border-[#5064F5]/50 text-[#0F172A] dark:text-[#F8FAFC] text-xs font-semibold transition-all cursor-pointer active:scale-[0.98]"
              >
                <Layout className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A8B5CA]" />
                <span className="hidden md:inline">Templates</span>
              </button>

              {/* Primary Download PDF Button */}
              <button
                type="button"
                onClick={handlePrint}
                title="Download Single-Page Vector PDF (Ctrl+P)"
                className="h-9 px-3 sm:px-4 rounded-[10px] bg-[#5064F5] hover:bg-[#4356E0] text-white font-semibold text-xs shadow-[0_4px_14px_rgba(80,100,245,0.28)] hover:shadow-[0_6px_18px_rgba(80,100,245,0.36)] transition-all flex items-center gap-1.5 cursor-pointer active:scale-[0.98] whitespace-nowrap"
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
              className="h-9 px-3.5 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-[#F8FAFC] dark:bg-[#1B2436] hover:bg-slate-100 dark:hover:bg-[#222E45] text-[#0F172A] dark:text-[#F8FAFC] text-xs font-semibold transition-all cursor-pointer"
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
              className="h-9 px-3.5 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-[#F8FAFC] dark:bg-[#1B2436] hover:bg-slate-100 dark:hover:bg-[#222E45] text-[#0F172A] dark:text-[#F8FAFC] text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Layout className="w-3.5 h-3.5 text-[#5064F5]" />
              <span>Templates</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile / Tablet 3-Tab Switcher + Compact Undo/Redo (Only shown in Editor view below lg) */}
      {viewMode === 'editor' && (
        <div className="lg:hidden mt-2.5 pt-2.5 border-t border-[#DCE3EE]/70 dark:border-[#303C50]/70 flex items-center gap-2">
          <div className="flex-1 grid grid-cols-3 gap-1 p-1 bg-[#F8FAFC] dark:bg-[#111A29] rounded-[11px] border border-[#DCE3EE] dark:border-[#303C50]">
            <button
              type="button"
              onClick={() => {
                setActiveTab('editor');
                setMobileView('editor');
              }}
              className={cn(
                'h-8 rounded-[8px] text-xs font-semibold transition-all cursor-pointer select-none',
                mobileView === 'editor' && activeTab !== 'design'
                  ? 'bg-[#5064F5] text-white shadow-xs'
                  : 'text-[#64748B] dark:text-[#A8B5CA]'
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
                  ? 'bg-[#5064F5] text-white shadow-xs'
                  : 'text-[#64748B] dark:text-[#A8B5CA]'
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
                  ? 'bg-[#5064F5] text-white shadow-xs'
                  : 'text-[#64748B] dark:text-[#A8B5CA]'
              )}
            >
              Preview
            </button>
          </div>

          <div className="sm:hidden flex items-center bg-[#F8FAFC] dark:bg-[#1B2436] p-0.5 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] h-9 shrink-0">
            <button
              type="button"
              onClick={undo}
              disabled={past.length === 0}
              aria-label="Undo"
              className="w-8 h-7 flex items-center justify-center rounded-[7px] text-[#64748B] dark:text-[#A8B5CA] disabled:opacity-30"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={future.length === 0}
              aria-label="Redo"
              className="w-8 h-7 flex items-center justify-center rounded-[7px] text-[#64748B] dark:text-[#A8B5CA] disabled:opacity-30"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
