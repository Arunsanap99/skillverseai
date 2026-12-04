import React from 'react';
import { User, Briefcase, GraduationCap, ArrowRight, Download, Check } from 'lucide-react';
import { motion } from 'framer-motion';

const STEPS = [
  {
    num: 1,
    title: 'Choose a template',
    description: 'Pick from a range of modern, ATS-friendly templates.',
    illustration: 'templates',
  },
  {
    num: 2,
    title: 'Add your details',
    description: 'Fill in your education, experience, projects, skills and more.',
    illustration: 'details',
  },
  {
    num: 3,
    title: 'Customize your resume',
    description: 'Edit content, styles, colors and layout to make it yours.',
    illustration: 'customize',
  },
  {
    num: 4,
    title: 'Download PDF',
    description: 'Get a clean, professional resume ready to share and apply with.',
    illustration: 'download',
  },
];

const StepIllustration = ({ type }) => {
  if (type === 'templates') {
    return (
      <div className="relative w-[108px] h-[74px] flex items-center justify-center shrink-0">
        <div className="absolute left-1 w-9 h-14 rounded-md bg-slate-200 dark:bg-[#232F46] border border-slate-300/70 dark:border-[#303C50] -rotate-6" />
        <div className="absolute right-1 w-9 h-14 rounded-md bg-slate-200 dark:bg-[#232F46] border border-slate-300/70 dark:border-[#303C50] rotate-6" />
        <div className="relative w-12 h-16 rounded-md bg-white border border-slate-200 shadow-md p-1.5 flex flex-col gap-1">
          <div className="h-1.5 w-6 rounded-full bg-[#5064F5]" />
          <div className="h-1 w-full rounded bg-slate-200" />
          <div className="h-1 w-4/5 rounded bg-slate-200" />
          <div className="mt-1 h-1 w-5 rounded bg-[#5064F5]/50" />
          <div className="h-1 w-full rounded bg-slate-200" />
          <div className="h-1 w-3/4 rounded bg-slate-200" />
          <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#5064F5] text-white flex items-center justify-center shadow">
            <Check className="w-2.5 h-2.5" strokeWidth={3} />
          </span>
        </div>
      </div>
    );
  }

  if (type === 'details') {
    return (
      <div className="w-[108px] h-[74px] rounded-xl bg-slate-100 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] p-2 flex flex-col justify-between shrink-0">
        {[User, Briefcase, GraduationCap].map((Icon, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            <div className="w-4 h-4 rounded bg-[#5064F5]/15 flex items-center justify-center shrink-0">
              <Icon className="w-2.5 h-2.5 text-[#5064F5]" />
            </div>
            <div className="flex-1 h-2 rounded bg-slate-200 dark:bg-[#2A3750]" />
          </div>
        ))}
      </div>
    );
  }

  if (type === 'customize') {
    return (
      <div className="w-[108px] h-[74px] rounded-xl bg-slate-100 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] p-2 flex flex-col justify-between shrink-0">
        <div className="flex items-center justify-between gap-1.5">
          <div className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-[#2A3750] text-[9px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Aa
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#5064F5]" />
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-white border border-slate-300" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <div className="h-6 rounded bg-slate-200/80 dark:bg-[#26324A] p-1 space-y-1">
            <div className="h-1 w-6 rounded bg-slate-400/70" />
            <div className="h-1 w-8 rounded bg-slate-400/40" />
          </div>
          <div className="h-6 rounded bg-[#5064F5]/20 border border-[#5064F5]/40 p-1 space-y-1">
            <div className="h-1 w-6 rounded bg-[#5064F5]" />
            <div className="h-1 w-8 rounded bg-[#5064F5]/60" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-[108px] h-[74px] flex items-center justify-center shrink-0">
      <div className="relative w-12 h-16 rounded-lg bg-white border border-slate-200 shadow-md p-1.5 flex flex-col justify-between">
        <div className="space-y-1">
          <div className="h-1 w-6 rounded bg-slate-300" />
          <div className="h-1 w-full rounded bg-slate-200" />
        </div>
        <div className="py-0.5 rounded bg-rose-500 text-white text-[8px] font-extrabold text-center tracking-wider">
          PDF
        </div>
        <div className="h-1 w-3/4 rounded bg-slate-200" />
        <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#5064F5] text-white flex items-center justify-center shadow-md border-2 border-white dark:border-[#161D2E]">
          <Download className="w-3 h-3" strokeWidth={2.5} />
        </span>
      </div>
    </div>
  );
};

export const ResumeHowItWorks = () => {
  return (
    <section
      id="how-to-build"
      className="py-12 sm:py-16 bg-[#F5F7FB] dark:bg-[#0E1422] relative"
    >
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Centered Serif Heading matching Reference Image */}
        <h2
          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          className="text-center font-bold tracking-tight text-[clamp(1.65rem,2.7vw,2.4rem)] text-[#0F172A] dark:text-[#F8FAFC] mb-9 sm:mb-11"
        >
          Your resume, ready in four steps.
        </h2>

        {/* 4-Step Connected Cards Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6 items-stretch relative">
          {STEPS.map((item, idx) => (
            <div key={item.num} className="relative flex items-center">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.3, delay: idx * 0.06 }}
                className="relative w-full h-full rounded-2xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] hover:border-[#5064F5]/50 p-4 sm:p-5 flex items-center gap-3.5 shadow-2xs transition-colors"
              >
                {/* Top-Left Numbered Pill */}
                <span className="absolute -top-2.5 left-3.5 w-6 h-6 rounded-md bg-[#5064F5] text-white text-xs font-bold flex items-center justify-center shadow-md">
                  {item.num}
                </span>

                {/* Step Mini UI Graphic */}
                <StepIllustration type={item.illustration} />

                {/* Text Content */}
                <div className="min-w-0 space-y-1">
                  <h3 className="text-[13.5px] font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-[11.5px] text-[#64748B] dark:text-[#A8B5CA] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </motion.div>

              {/* Connecting Arrow on Desktop between cards */}
              {idx < STEPS.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden lg:flex items-center justify-center -mr-5 ml-1 text-[#64748B] dark:text-[#A8B5CA] z-10 shrink-0"
                >
                  <ArrowRight className="w-4 h-4 opacity-70" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ResumeHowItWorks;
