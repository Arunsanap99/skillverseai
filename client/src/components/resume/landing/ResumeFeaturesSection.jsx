import React from 'react';
import {
  ShieldCheck,
  Sparkles,
  Bot,
  Cpu,
  FileCheck,
  Layers,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Bot,
    title: 'ATS Reverse Engineering Agent',
    description:
      'Autonomous agent analyzes job descriptions in real-time, extracts required keywords, and adapts your resume for 95%+ pass rates on Greenhouse, Workday, and Taleo.',
    badge: 'AI Agent Skill',
    accentColor: 'indigo',
    iconBg: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
  },
  {
    icon: Sparkles,
    title: 'Quantified Bullet Rewriter Agent',
    description:
      'Applies Google’s XYZ formula ("Accomplished X measured by Y by doing Z") to turn passive responsibility lists into high-impact, metrics-driven bullets.',
    badge: 'Google XYZ Formula',
    accentColor: 'emerald',
    iconBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  },
  {
    icon: Cpu,
    title: 'Strict 1-Page Layout Density Engine',
    description:
      'Zero 2nd-page spillover guarantee. Real-time dynamic scale engine balances margins, font sizing, and section heights to fit dense experience onto exactly 1 single page.',
    badge: 'Strict 1-Page Guarantee',
    accentColor: 'sky',
    iconBg: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
  },
  {
    icon: ShieldCheck,
    title: 'Live Resume Audit Agent',
    description:
      'Deterministic 12-point heuristic audit evaluating strong action verbs, contact information completeness, bullet density, and grammar accuracy.',
    badge: 'Real-Time Heuristics',
    accentColor: 'violet',
    iconBg: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20',
  },
  {
    icon: Layers,
    title: '26+ Global Resume.io Architectures',
    description:
      'Stockholm, Toronto, Dublin, Sydney, Vienna, Moscow, and Berlin templates tailored for developers, students, researchers, and senior engineers.',
    badge: '26+ Templates',
    accentColor: 'amber',
    iconBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  },
  {
    icon: FileCheck,
    title: 'Vector PDF Print & Export',
    description:
      'Direct browser-native vector rendering guarantees crisp selectable text, clickable hyperlinks, and zero pixelation on recruiter monitors and ATS OCR scanners.',
    badge: 'Crisp Vector PDF',
    accentColor: 'pink',
    iconBg: 'bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20',
  },
];

export const ResumeFeaturesSection = () => {
  return (
    <section className="py-16 sm:py-24 border-t border-slate-200/80 dark:border-white/[0.08] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16 space-y-2.5">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Features Designed to Get You Noticed
          </h2>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 leading-relaxed font-normal">
            Every tool and feature in SkillVerse Resume Builder is engineered to save you time and maximize your interview callbacks.
          </p>
        </div>

        {/* 6 Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {FEATURES.map((feat, index) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="group rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] p-7 shadow-xs hover:shadow-xl hover:border-slate-300 dark:hover:border-white/[0.18] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  {/* Top: Icon + Badge */}
                  <div className="flex items-center justify-between mb-5">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center border ${feat.iconBg} shadow-2xs group-hover:scale-105 transition-transform`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-white/[0.06]">
                      {feat.badge}
                    </span>
                  </div>

                  {/* Feature Title */}
                  <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight mb-2">
                    {feat.title}
                  </h3>

                  {/* Feature Description */}
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-normal">
                    {feat.description}
                  </p>
                </div>

                <div className="pt-5 mt-5 border-t border-slate-100 dark:border-white/[0.05] flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Production Ready</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

