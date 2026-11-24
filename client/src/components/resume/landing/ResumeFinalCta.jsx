import React from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useResumeStore } from '../../../stores/useResumeStore';

export const ResumeFinalCta = () => {
  const navigate = useNavigate();
  const { createNewResume, setViewMode } = useResumeStore();

  const handleCreateResume = () => {
    createNewResume('My Resume');
    setViewMode('templates');
    navigate('/app/career/resume-builder/templates');
  };

  return (
    <section className="py-10 sm:py-14 border-t border-slate-200/80 dark:border-white/[0.08] relative overflow-hidden">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 relative z-10">
        <div className="group relative rounded-xl border border-slate-200/90 dark:border-white/[0.12] bg-white dark:bg-[#0B0F19] p-5 sm:p-7 flex flex-col sm:flex-row items-center justify-between gap-5 sm:gap-6 shadow-sm transition-colors overflow-hidden">
          {/* Left Content Area */}
          <div className="space-y-2 text-center sm:text-left min-w-0 relative z-10">
            {/* Live Status Pill */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/25 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Step 1 of 4 • Choose Template</span>
            </div>

            {/* Headline */}
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight leading-snug">
              Ready to build your resume?
            </h3>

            {/* Description */}
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-normal leading-relaxed max-w-xl">
              Create a recruiter-approved, single-page ATS resume in minutes. Production-ready formatting and instant vector PDF export.
            </p>

            {/* Crisp Feature Badges */}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1 text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-medium text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                Single-Page Strict
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/80 dark:border-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-medium text-[11px]">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
                ATS Parser Safe
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 font-medium text-[11px]">
                <Download className="w-3.5 h-3.5 text-slate-500" />
                Vector PDF Export
              </span>
            </div>
          </div>

          {/* Right Action Button with High-Craft Styling */}
          <div className="shrink-0 w-full sm:w-auto relative z-10 flex justify-center sm:justify-end">
            <button
              type="button"
              onClick={handleCreateResume}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-medium text-xs sm:text-sm shadow-xs transition-colors cursor-pointer"
            >
              <span>Start Building</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
