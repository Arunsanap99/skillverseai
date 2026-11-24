import React from 'react';
import { ResumeLandingHero } from './ResumeLandingHero';
import { ResumeHowItWorks } from './ResumeHowItWorks';

export const ResumeLandingView = () => {
  return (
    <div className="w-full min-h-screen bg-white dark:bg-[#07090E] text-slate-900 dark:text-slate-100 selection:bg-indigo-500/25 selection:text-white transition-colors">
      {/* 1. Hero Section: Focused headline, single clear CTA, adaptive preview card */}
      <ResumeLandingHero />

      {/* 2. Simple 4-Step Process Guide with Integrated Action */}
      <ResumeHowItWorks />

      {/* 3. Minimalist Clean Footer */}
      <footer className="py-8 border-t border-slate-200/60 dark:border-white/[0.06] bg-slate-50/40 dark:bg-[#06080D]/80 text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <p className="font-semibold text-slate-700 dark:text-slate-300">
              SkillVerse AI Resume Builder
            </p>
            <span className="text-slate-300 dark:text-white/20">•</span>
            <span className="text-slate-500 dark:text-slate-400 font-normal">Vector PDF Export</span>
          </div>

          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            Strict Single-Page Guarantee • Recruiter-Tested Layouts • ATS Optimized
          </p>
        </div>
      </footer>
    </div>
  );
};
