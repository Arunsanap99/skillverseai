import React from 'react';
import { ResumeLandingHero } from './ResumeLandingHero';
import { ResumeHowItWorks } from './ResumeHowItWorks';
import { ResumeTemplatesPreview } from './ResumeTemplatesPreview';
import { ResumeFinalCta } from './ResumeFinalCta';

export const ResumeLandingView = () => {
  return (
    <div className="w-full min-h-screen bg-[#F5F7FB] dark:bg-[#0E1422] text-[#0F172A] dark:text-[#F8FAFC] selection:bg-[#5064F5]/25 selection:text-white transition-colors">
      <ResumeLandingHero />
      <ResumeHowItWorks />
      <ResumeTemplatesPreview />
      <ResumeFinalCta />

      <footer className="py-7 border-t border-[#DCE3EE] dark:border-[#303C50] bg-[#F5F7FB] dark:bg-[#0E1422] text-xs text-[#64748B] dark:text-[#A8B5CA]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              SkillVerse AI Resume Builder
            </p>
            <span className="opacity-40">•</span>
            <span>Strict A4 Vector PDF Export</span>
          </div>

          <p className="text-[11px]">
            Strict Single-Page Guarantee • Recruiter-Tested Layouts • ATS Optimized
          </p>
        </div>
      </footer>
    </div>
  );
};

export default ResumeLandingView;
