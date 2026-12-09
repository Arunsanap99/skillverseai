import React from 'react';
import { Sparkles, Layers } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useResumeStore } from '../../../stores/useResumeStore';

export const ResumeFinalCta = () => {
  const navigate = useNavigate();
  const { createNewResume, setViewMode } = useResumeStore();

  const handleStartBuilding = () => {
    createNewResume('My Resume');
    setViewMode('templates');
    navigate('/app/career/resume-builder/templates');
  };

  const handleExploreTemplates = () => {
    setViewMode('templates');
    navigate('/app/career/resume-builder/templates');
  };

  return (
    <section className="py-6 sm:py-8 border-t border-[#DCE3EE] dark:border-[#303C50] bg-[#F5F7FB] dark:bg-[#0E1422]">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="relative rounded-[16px] border border-[#CFD9FB] dark:border-[#35466B] bg-gradient-to-r from-white via-[#F6F8FF] to-[#EBF0FF] dark:from-[#161D2E] dark:via-[#17213B] dark:to-[#1B2B52] px-6 py-5 sm:px-8 sm:py-6 overflow-hidden shadow-sm flex flex-col lg:flex-row items-center justify-between gap-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_85%_at_88%_50%,rgba(80,100,245,0.18),transparent_70%)]"
          />

          <div className="space-y-1 text-center lg:text-left relative z-10 max-w-2xl">
            <h2
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              className="font-bold tracking-tight text-[clamp(1.45rem,2.2vw,1.95rem)] text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Ready to build a resume that opens doors?
            </h2>
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleStartBuilding}
              className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#5064F5] hover:bg-[#4356E0] text-white text-sm font-semibold shadow-[0_8px_24px_rgba(80,100,245,0.28)] transition-all cursor-pointer active:scale-[0.98]"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Start building resume</span>
            </button>
            <button
              type="button"
              onClick={handleExploreTemplates}
              className="inline-flex items-center gap-2 h-11 px-5 rounded-xl border border-[#DCE3EE] dark:border-[#38496B] bg-white/90 dark:bg-[#1B2436]/90 hover:border-[#5064F5]/65 hover:bg-slate-50 dark:hover:bg-[#222E45] text-[#0F172A] dark:text-[#F8FAFC] text-sm font-semibold transition-all cursor-pointer active:scale-[0.98]"
            >
              <Layers className="w-4 h-4 text-[#5064F5]" aria-hidden="true" />
              <span>Explore templates</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ResumeFinalCta;
