import React, { useState } from 'react';
import {
  FileText,
  MoreVertical,
  Edit3,
  Copy,
  Trash2,
  Download,
  Calendar,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { evaluateResume } from '../../../utils/resumeChecker';
import { cn } from '../../../utils/cn';

export const ResumeCard = ({
  resume,
  isActive,
  onOpen,
  onDuplicate,
  onDelete,
  onRename,
  onDownloadPdf,
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState(resume.title || 'Untitled Resume');

  // Compute live ATS score
  const { score = 85 } = evaluateResume(resume);

  // Compute completeness
  const sections = [
    resume.personal?.fullName,
    resume.personal?.email,
    resume.personal?.phone,
    resume.summary,
    (resume.education || []).length > 0,
    (resume.skills || []).length > 0,
    (resume.experience || []).length > 0,
    (resume.projects || []).length > 0,
  ];
  const filledCount = sections.filter(Boolean).length;
  const completionPct = Math.round((filledCount / sections.length) * 100);

  const formattedDate = resume.lastUpdated
    ? new Date(resume.lastUpdated).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
    : 'Recently';

  const handleTitleSubmit = (e) => {
    e.preventDefault();
    if (titleInput.trim()) {
      onRename(titleInput.trim());
    } else {
      setTitleInput(resume.title);
    }
    setIsEditingTitle(false);
  };

  const templateName = resume.design?.template || 'Modern';

  return (
    <div
      className={cn(
        'group relative rounded-xl border transition-colors duration-150 bg-white dark:bg-[#0C101A] flex flex-col justify-between shadow-2xs hover:shadow-xs hover:border-slate-300 dark:hover:border-white/20',
        showMenu ? 'z-30' : 'z-0',
        isActive
          ? 'border-indigo-500/60 ring-2 ring-indigo-500/20'
          : 'border-slate-200/80 dark:border-white/[0.08]'
      )}
    >
      {/* Top Graphic Header / Thumbnail Skeleton */}
      <div
        onClick={onOpen}
        className="relative h-44 sm:h-48 rounded-t-xl bg-slate-50 dark:bg-white/[0.02] border-b border-slate-100 dark:border-white/[0.06] p-4 flex items-center justify-center cursor-pointer overflow-hidden group-hover:bg-slate-100/50 dark:group-hover:bg-white/[0.04] transition-colors"
      >
        {/* Decorative mini A4 sheet illustration */}
        <div className="w-32 h-40 bg-white dark:bg-[#121826] rounded-md shadow-sm border border-slate-200/80 dark:border-white/[0.1] p-2.5 flex flex-col justify-between">
          <div className="space-y-1.5">
            {/* Top Bar Accent */}
            <div
              className="h-1.5 rounded-full w-2/3"
              style={{ backgroundColor: resume.design?.accentColor || '#10B981' }}
            />
            <div className="h-1 bg-slate-200 dark:bg-white/[0.15] rounded-full w-1/2" />
            <div className="h-0.5 bg-slate-100 dark:bg-white/[0.08] rounded-full w-full mt-2" />
            {/* Simulated bullet points */}
            <div className="space-y-1 pt-1.5">
              <div className="flex items-center gap-1">
                <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-white/[0.2]" />
                <div className="h-1 bg-slate-100 dark:bg-white/[0.1] rounded-full w-4/5" />
              </div>
              <div className="flex items-center gap-1">
                <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-white/[0.2]" />
                <div className="h-1 bg-slate-100 dark:bg-white/[0.1] rounded-full w-3/4" />
              </div>
              <div className="flex items-center gap-1">
                <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-white/[0.2]" />
                <div className="h-1 bg-slate-100 dark:bg-white/[0.1] rounded-full w-5/6" />
              </div>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between">
            <div className="h-1 bg-slate-200 dark:bg-white/[0.1] rounded-full w-8" />
            <div className="h-1 bg-slate-200 dark:bg-white/[0.1] rounded-full w-6" />
          </div>
        </div>

        {/* Hover overlay pill */}
        <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpen();
            }}
            className="px-3 py-1.5 rounded-lg bg-white text-slate-900 dark:bg-slate-900 dark:text-white text-xs font-semibold shadow-md flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5 text-indigo-500" />
            <span>Open in Editor</span>
          </button>
        </div>

        {/* Badge: ATS Score */}
        <div className="absolute top-2.5 left-2.5">
          <span
            className={cn(
              'px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border shadow-2xs backdrop-blur-md',
              score >= 80
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                : score >= 60
                  ? 'bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300'
                  : 'bg-rose-500/15 border-rose-500/30 text-rose-700 dark:text-rose-300'
            )}
          >
            {score}% ATS
          </span>
        </div>

        {/* Badge: Active marker if selected */}
        {isActive && (
          <div className="absolute top-2.5 right-2.5">
            <span className="px-2 py-0.5 rounded-full bg-indigo-500 text-white text-[10px] font-bold shadow-2xs">
              Active
            </span>
          </div>
        )}
      </div>

      {/* Card Details & Actions */}
      <div className="p-4 flex flex-col justify-between flex-1">
        <div>
          <div className="flex items-start justify-between gap-2">
            {isEditingTitle ? (
              <form onSubmit={handleTitleSubmit} className="flex-1">
                <input
                  type="text"
                  autoFocus
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  onBlur={handleTitleSubmit}
                  className="w-full text-sm font-bold text-slate-900 dark:text-white bg-slate-100 dark:bg-white/[0.08] px-2 py-1 rounded-md border border-indigo-500 focus:outline-none"
                />
              </form>
            ) : (
              <h3
                onClick={onOpen}
                className="text-sm font-bold text-slate-900 dark:text-white tracking-tight hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors truncate cursor-pointer flex-1"
                title={resume.title}
              >
                {resume.title || 'Untitled Resume'}
              </h3>
            )}

            {/* Context dropdown menu */}
            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMenu(!showMenu);
                  setConfirmDelete(false);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                title="More options"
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
                    className="absolute right-0 top-full mt-1.5 w-48 rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#121826] shadow-xl py-1 z-40 text-xs font-medium animate-in fade-in zoom-in-95 duration-100"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        onOpen();
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.05] cursor-pointer transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Edit Resume</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        setIsEditingTitle(true);
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.05] cursor-pointer transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-slate-400" />
                      <span>Rename</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        onDuplicate();
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.05] cursor-pointer transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5 text-slate-400" />
                      <span>Duplicate</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        if (onDownloadPdf) onDownloadPdf();
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.05] cursor-pointer transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-400" />
                      <span>Download PDF</span>
                    </button>

                    <div className="my-1 border-t border-slate-100 dark:border-white/[0.06]" />

                    {confirmDelete ? (
                      <div className="p-2.5 mx-1.5 my-1 rounded-lg bg-rose-50/80 dark:bg-rose-500/15 border border-rose-200/80 dark:border-rose-500/25 space-y-2">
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
                            className="flex-1 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold text-center cursor-pointer transition-colors shadow-2xs"
                          >
                            Yes, Delete
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDelete(false);
                            }}
                            className="flex-1 py-1 rounded border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 text-[11px] font-medium text-center hover:bg-white dark:hover:bg-white/10 cursor-pointer transition-colors"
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

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1 capitalize font-sans">
            <span className="capitalize">{templateName} Style</span>
            <span>·</span>
            <span className="text-[11px] font-mono">{formattedDate}</span>
          </div>
        </div>

        {/* Progress & Quick Action Footer */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-14 h-1.5 bg-slate-100 dark:bg-white/[0.08] rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <span className="text-[10px] font-mono text-slate-400 font-semibold">
              {completionPct}% Complete
            </span>
          </div>

          <button
            type="button"
            onClick={onOpen}
            className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform"
          >
            <span>Edit</span>
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};

