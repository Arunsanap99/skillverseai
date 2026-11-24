import React from 'react';
import { X, Plus, UploadCloud, ChevronRight, FileText } from 'lucide-react';
import { cn } from '../../utils/cn';

/**
 * SkillVerse AI - "How do you want to start?" Modal
 * Directly inspired by Resume.io's onboarding modal
 */
export const StartResumeModal = ({
  isOpen,
  onClose,
  onCreateNew,
  onUploadExisting,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0C101A] border border-slate-200/90 dark:border-white/[0.1] shadow-2xl overflow-hidden p-6 sm:p-7 relative transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Close Button */}
        <div className="flex items-center justify-between pb-5">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            How do you want to start?
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2 Primary Options */}
        <div className="space-y-3.5 pt-1">
          {/* Option 1: Create New Resume */}
          <button
            type="button"
            onClick={() => {
              onClose();
              if (onCreateNew) onCreateNew();
            }}
            className="w-full p-4 rounded-xl border border-slate-200/90 dark:border-white/[0.08] hover:border-blue-500/50 bg-slate-50/70 hover:bg-blue-50/30 dark:bg-white/[0.02] dark:hover:bg-blue-500/[0.06] text-left transition-all duration-150 flex items-center justify-between group cursor-pointer shadow-xs hover:shadow-md"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 dark:bg-blue-500/15 border border-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  Create new resume
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Start fresh with structured prompts & curated templates
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
          </button>

          {/* Option 2: Upload Existing Resume */}
          <button
            type="button"
            onClick={() => {
              onClose();
              if (onUploadExisting) onUploadExisting();
            }}
            className="w-full p-4 rounded-xl border border-slate-200/90 dark:border-white/[0.08] hover:border-emerald-500/50 bg-slate-50/70 hover:bg-emerald-50/30 dark:bg-white/[0.02] dark:hover:bg-emerald-500/[0.06] text-left transition-all duration-150 flex items-center justify-between group cursor-pointer shadow-xs hover:shadow-md"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                <UploadCloud className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  Upload existing resume
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Import PDF, DOCX, TXT or JSON with AI parser
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
};

