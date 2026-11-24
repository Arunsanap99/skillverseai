import React from 'react';
import {
  LayoutTemplate,
  PenLine,
  Sliders,
  Download,
  FileText,
  Zap,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useResumeStore } from '../../../stores/useResumeStore';

const STEPS = [
  {
    step: '01',
    title: 'Choose ATS Template',
    description:
      'Select from 12+ recruiter-tested architectures (Stockholm, Zurich, Harvard, Modern) optimized to pass ATS algorithms with 98%+ accuracy.',
    highlight: 'Recruiter-Tested',
    icon: LayoutTemplate,
    iconBg: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
  },
  {
    step: '02',
    title: 'Fill Your Details',
    description:
      'Guided section-by-section entry for work experience, skills, and projects with real-time field validation and smart suggestions.',
    highlight: 'Smart Validation',
    icon: PenLine,
    iconBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  },
  {
    step: '03',
    title: 'Live Edit & Studio',
    description:
      'Interactive split studio with real-time preview. Adjust typography, customize layout margins, and monitor your live ATS audit score.',
    highlight: 'Real-Time Preview',
    icon: Sliders,
    iconBg: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
  },
  {
    step: '04',
    title: 'Export Vector PDF',
    description:
      'Guaranteed single-page layout with zero overflow. Instantly download a crisp, professional vector PDF ready for job applications.',
    highlight: 'Single-Page Fit',
    icon: Download,
    iconBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  },
];

export const ResumeHowItWorks = () => {
  const navigate = useNavigate();
  const { createNewResume, setViewMode } = useResumeStore();

  const handleStartBuilding = () => {
    createNewResume('My Resume');
    setViewMode('templates');
    navigate('/app/career/resume-builder/templates');
  };

  return (
    <section
      id="how-to-build"
      className="py-16 sm:py-24 border-t border-slate-200/80 dark:border-white/[0.08] relative scroll-mt-12 bg-slate-50/40 dark:bg-white/[0.01]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16 space-y-3">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Build Your Resume in 4 Simple Steps
          </h2>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed font-normal">
            Follow our guided step-by-step workflow. Complete your details at your own pace and export your interview-ready PDF.
          </p>
        </div>

        {/* 4 Clean Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative rounded-2xl border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#0B0F19] p-6 shadow-xs hover:border-slate-300 dark:hover:border-white/20 transition-colors flex flex-col justify-between overflow-hidden"
              >
                <div className="space-y-4">
                  {/* Icon & Step Number */}
                  <div className="flex items-center justify-between">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center border ${item.iconBg}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-mono text-xl font-bold text-slate-300 dark:text-white/20">
                      {item.step}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight mb-2">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                      {item.description}
                    </p>
                  </div>
                </div>

                {/* Step Footer: Clear step count & highlight tag */}
                <div className="pt-4 mt-5 border-t border-slate-100 dark:border-white/[0.08] flex items-center justify-between text-xs">
                  <span className="font-mono font-medium text-slate-500 dark:text-slate-400">
                    Step {item.step} of 04
                  </span>
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    {item.highlight}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Why SkillVerse — 4-Feature Info Row */}
        <div className="mt-12 sm:mt-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">

            {/* Feature 1 */}
            <div className="rounded-xl border border-slate-200/90 dark:border-white/[0.07] bg-white dark:bg-[#0B0F19] p-5 flex flex-col gap-3 shadow-xs hover:border-slate-300 dark:hover:border-white/20 transition-colors">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/70 dark:border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white tracking-tight">12+ ATS Templates</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">Stockholm, Zurich, Harvard, Jake's LaTeX and more — all recruiter-approved.</p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="rounded-xl border border-slate-200/90 dark:border-white/[0.07] bg-white dark:bg-[#0B0F19] p-5 flex flex-col gap-3 shadow-xs hover:border-slate-300 dark:hover:border-white/20 transition-colors">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white tracking-tight">Live Edit & Preview</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">Real-time split view. See your changes instantly as you type — no refresh needed.</p>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="rounded-xl border border-slate-200/90 dark:border-white/[0.07] bg-white dark:bg-[#0B0F19] p-5 flex flex-col gap-3 shadow-xs hover:border-slate-300 dark:hover:border-white/20 transition-colors">
              <div className="w-9 h-9 rounded-lg bg-sky-50 dark:bg-sky-500/10 border border-sky-200/70 dark:border-sky-500/20 flex items-center justify-center text-sky-600 dark:text-sky-400">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white tracking-tight">ATS Score Audit</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">Built-in ATS readiness checker scores your resume before you export it.</p>
              </div>
            </div>

            {/* Feature 4 */}
            <div className="rounded-xl border border-slate-200/90 dark:border-white/[0.07] bg-white dark:bg-[#0B0F19] p-5 flex flex-col gap-3 shadow-xs hover:border-slate-300 dark:hover:border-white/20 transition-colors">
              <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white tracking-tight">Role-Specific Examples</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">Pre-filled with real metrics for Full-Stack, AI/ML, and CS Fresher roles.</p>
              </div>
            </div>
          </div>

          {/* CTA row below features */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleStartBuilding}
              className="inline-flex items-center justify-center px-6 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer"
            >
              Start Building Resume
            </button>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">
              Instant vector PDF export in minutes.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
