import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  Layers,
  MoreVertical,
  Target,
  Trash2,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { ResumePreviewDocument } from '../ResumePreviewDocument';
import { evaluateResume } from '../../../utils/resumeChecker';
import { cn } from '../../../utils/cn';

const THUMB_WIDTH = 94;
const A4_WIDTH = 794;
const A4_HEIGHT = 1123;
const THUMB_SCALE = THUMB_WIDTH / A4_WIDTH;
const THUMB_HEIGHT = Math.round(A4_HEIGHT * THUMB_SCALE);

export const getResumeCompletionPct = (resume = {}) => {
  const checks = [
    Boolean(resume.personal?.fullName?.trim()),
    Boolean(resume.personal?.email?.trim()),
    Boolean(resume.personal?.phone?.trim()),
    Boolean(resume.personal?.headline?.trim()),
    Boolean(resume.summary?.trim()),
    (resume.education || []).length > 0,
    (resume.experience || []).length > 0,
    (resume.skills || []).some((cat) => (cat?.skills || cat?.items || []).length > 0),
    (resume.projects || []).length > 0,
  ];
  const filled = checks.filter(Boolean).length;
  return Math.round((filled / checks.length) * 100);
};

export const getResumeAtsScore = (resume = {}) => {
  const { score = 0 } = evaluateResume(resume);
  return Math.max(0, Math.min(100, Math.round(score)));
};

const formatTemplateName = (rawId = 'modern') =>
  String(rawId)
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

export const ResumeCard = ({
  resume,
  isActive,
  onOpen,
  onPreview,
  onDuplicate,
  onDelete,
  onRename,
  onDownloadPdf,
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState(resume.title || 'Untitled Resume');

  const atsScore = useMemo(() => getResumeAtsScore(resume), [resume]);
  const completionPct = useMemo(() => getResumeCompletionPct(resume), [resume]);

  const formattedDate = resume.lastUpdated
    ? new Date(resume.lastUpdated).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Recently';

  const templateName = formatTemplateName(resume.design?.template || resume.template || 'modern');

  const handleTitleSubmit = (e) => {
    e.preventDefault();
    if (titleInput.trim()) {
      onRename(titleInput.trim());
    } else {
      setTitleInput(resume.title || 'Untitled Resume');
    }
    setIsEditingTitle(false);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={cn(
        'group relative h-full rounded-[16px] border p-4 bg-white dark:bg-[#161D2E] flex flex-col justify-between gap-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,23,42,0.08)] dark:hover:shadow-[0_14px_30px_rgba(0,0,0,0.38)]',
        showMenu ? 'z-30' : 'z-0',
        isActive
          ? 'border-[#5064F5]/70 ring-1 ring-[#5064F5]/30'
          : 'border-[#DCE3EE] dark:border-[#303C50] hover:border-[#5064F5]/55'
      )}
    >
      {/* Top 2-Column Info Row: Real Mini A4 Preview + Metrics */}
      <div className="flex items-start gap-3.5 min-w-0">
        {/* Left: Live Rendered Miniature A4 Sheet */}
        <button
          type="button"
          onClick={() => (onPreview ? onPreview() : onOpen())}
          aria-label={`Preview ${resume.title || 'resume'}`}
          style={{ width: `${THUMB_WIDTH}px`, height: `${THUMB_HEIGHT}px` }}
          className="relative shrink-0 rounded-lg bg-white ring-1 ring-black/10 dark:ring-white/15 shadow-xs overflow-hidden cursor-pointer select-none group-hover:ring-[#5064F5]/50 transition-all"
        >
          <div
            style={{
              width: `${A4_WIDTH}px`,
              height: `${A4_HEIGHT}px`,
              transform: `scale(${THUMB_SCALE})`,
              transformOrigin: 'top left',
            }}
            className="pointer-events-none"
          >
            <ResumePreviewDocument resume={resume} isThumbnail />
          </div>
        </button>

        {/* Right: Title, Badge, Template, Updated Date, Completion & ATS Estimate */}
        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
          {/* Title + Active Badge + Action Menu */}
          <div className="flex items-start justify-between gap-1.5">
            {isEditingTitle ? (
              <form onSubmit={handleTitleSubmit} className="flex-1 min-w-0">
                <input
                  type="text"
                  autoFocus
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  onBlur={handleTitleSubmit}
                  className="w-full text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] bg-[#F8FAFC] dark:bg-[#111A29] px-2 py-1 rounded-md border border-[#5064F5] focus:outline-none"
                />
              </form>
            ) : (
              <div className="flex items-start gap-1.5 min-w-0 flex-1">
                <h3
                  onClick={onOpen}
                  title={resume.title || 'Untitled Resume'}
                  className="text-sm font-bold leading-snug text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#5064F5] transition-colors line-clamp-2 cursor-pointer"
                >
                  {resume.title || 'Untitled Resume'}
                </h3>
                {isActive && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shrink-0 mt-0.5">
                    Active
                  </span>
                )}
              </div>
            )}

            {/* Three-dot dropdown menu */}
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMenu((prev) => !prev);
                  setConfirmDelete(false);
                }}
                aria-label={`More actions for ${resume.title || 'Untitled Resume'}`}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#64748B] dark:text-[#A8B5CA] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#222E45] transition-colors cursor-pointer"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {showMenu && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowMenu(false);
                      setConfirmDelete(false);
                    }}
                  />
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-0 top-full mt-1.5 w-48 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] shadow-xl py-1.5 z-40 text-xs font-medium"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        onOpen();
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-50 dark:hover:bg-[#222E45] cursor-pointer transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#5064F5]" />
                      <span>Edit Resume</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        setTitleInput(resume.title || 'Untitled Resume');
                        setIsEditingTitle(true);
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[#0F172A] dark:text-[#A8B5CA] hover:bg-slate-50 dark:hover:bg-[#222E45] cursor-pointer transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A8B5CA]" />
                      <span>Rename</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        onDuplicate();
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[#0F172A] dark:text-[#A8B5CA] hover:bg-slate-50 dark:hover:bg-[#222E45] cursor-pointer transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A8B5CA]" />
                      <span>Duplicate</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        onDownloadPdf?.();
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[#0F172A] dark:text-[#A8B5CA] hover:bg-slate-50 dark:hover:bg-[#222E45] cursor-pointer transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A8B5CA]" />
                      <span>Download PDF</span>
                    </button>

                    <div className="my-1 border-t border-[#DCE3EE] dark:border-[#303C50]" />

                    {confirmDelete ? (
                      <div className="p-2.5 mx-1.5 my-1 rounded-lg bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 space-y-2">
                        <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                          Delete this resume?
                        </p>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowMenu(false);
                              setConfirmDelete(false);
                              onDelete();
                            }}
                            className="flex-1 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold cursor-pointer transition-colors"
                          >
                            Yes, Delete
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDelete(false);
                            }}
                            className="flex-1 py-1 rounded-md border border-[#DCE3EE] dark:border-[#303C50] text-[#64748B] dark:text-[#A8B5CA] text-[11px] font-medium hover:bg-white dark:hover:bg-[#222E45] cursor-pointer transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDelete(true);
                        }}
                        className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Resume</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Template Style & Updated Date */}
          <div className="space-y-1 text-xs text-[#64748B] dark:text-[#A8B5CA]">
            <div className="flex items-center gap-1.5 truncate">
              <Layers className="w-3.5 h-3.5 shrink-0 opacity-80" />
              <span className="truncate">{templateName}</span>
            </div>
            <div className="flex items-center gap-1.5 truncate">
              <Calendar className="w-3.5 h-3.5 shrink-0 opacity-80" />
              <span className="truncate">{formattedDate}</span>
            </div>
          </div>

          {/* Dynamic Completion Meter */}
          <div className="pt-1 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#64748B] dark:text-[#A8B5CA]">Completion</span>
              <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                {completionPct}%
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-[#1B2436] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#5064F5] transition-all duration-300"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>

          {/* Live Calculated ATS Estimate */}
          <div className="flex items-center justify-between text-xs pt-0.5">
            <span className="inline-flex items-center gap-1.5 text-[#64748B] dark:text-[#A8B5CA]">
              <Target className="w-3.5 h-3.5 shrink-0 opacity-85" />
              <span>ATS Estimate</span>
            </span>
            <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
              {atsScore}%
            </span>
          </div>
        </div>
      </div>

      {/* Equal-Width Footer Buttons: Preview + Edit */}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => (onPreview ? onPreview() : onOpen())}
          className="h-10 px-3 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#1B2436] hover:border-[#5064F5]/60 hover:bg-slate-50 dark:hover:bg-[#222E45] text-[#0F172A] dark:text-[#F8FAFC] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A8B5CA]" />
          <span>Preview</span>
        </button>

        <button
          type="button"
          onClick={onOpen}
          className="h-10 px-3 rounded-xl bg-[#5064F5] hover:bg-[#4356E0] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-[0_4px_14px_rgba(80,100,245,0.28)] transition-colors cursor-pointer active:scale-[0.98]"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Edit</span>
        </button>
      </div>
    </motion.article>
  );
};
