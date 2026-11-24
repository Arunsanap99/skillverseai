import React, { useState } from 'react';
import {
  CheckCircle2,
  ShieldCheck,
  FileCheck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useResumeStore } from '../../../stores/useResumeStore';
import { cn } from '../../../utils/cn';

const SAMPLE_PROFILES = [
  {
    id: 'swe',
    tab: 'Full-Stack',
    name: 'Alex Morgan',
    role: 'Senior Full-Stack Software Engineer',
    initials: 'AM',
    accentColor: '#4F46E5',
    template: 'Stockholm',
    summary:
      'Results-oriented engineer with 5+ years building high-throughput microservices and resilient web apps with 99.99% uptime.',
    company: 'Lead Engineer • CloudScale',
    period: '2022 – Present',
    bullets: [
      'Scaled event ingestion pipeline to 50k req/s using Node.js & Kafka.',
      'Decreased P99 API latency by 42% via query caching and sharding.',
    ],
    skills: ['React.js', 'TypeScript', 'Node.js', 'PostgreSQL', 'Docker', 'AWS'],
    atsScore: 98,
  },
  {
    id: 'ai',
    tab: 'AI / ML',
    name: 'Sophia Chen',
    role: 'Senior Machine Learning Engineer',
    initials: 'SC',
    accentColor: '#10B981',
    template: 'Zurich Executive',
    summary:
      'Applied ML engineer specializing in large language model fine-tuning, retrieval-augmented generation (RAG), and high-throughput inference.',
    company: 'ML Specialist • NeuroStack AI',
    period: '2023 – Present',
    bullets: [
      'Trained domain-specific 7B LLM pipeline achieving 94% retrieval accuracy.',
      'Optimized distributed vLLM serving, cutting token generation latency by 3.4x.',
    ],
    skills: ['Python', 'PyTorch', 'vLLM', 'LangChain', 'FastAPI', 'Kubernetes'],
    atsScore: 99,
  },
  {
    id: 'pm',
    tab: 'Product',
    name: 'Marcus Vance',
    role: 'Staff Technical Product Manager',
    initials: 'MV',
    accentColor: '#0284C7',
    template: 'Harvard Classic',
    summary:
      'Strategic product leader with 7+ years driving enterprise SaaS roadmap execution, generating $4.2M net ARR expansion.',
    company: 'Group PM • Apex Enterprise',
    period: '2021 – Present',
    bullets: [
      'Led self-serve enterprise onboarding tier, reducing sales cycle from 45 to 14 days.',
      'Cut new customer churn from 18% to 6.2% across 120k active users.',
    ],
    skills: ['Product Strategy', 'Roadmapping', 'SQL', 'A/B Testing', 'User Research'],
    atsScore: 97,
  },
];

export const ResumeLandingHero = () => {
  const navigate = useNavigate();
  const { createNewResume, setViewMode } = useResumeStore();
  const [activeProfileIdx, setActiveProfileIdx] = useState(0);

  const activeProfile = SAMPLE_PROFILES[activeProfileIdx];

  const handleCreateResume = () => {
    createNewResume('My Resume');
    setViewMode('templates');
    navigate('/app/career/resume-builder/templates');
  };

  return (
    <section className="relative pt-10 sm:pt-16 pb-16 sm:pb-24 overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(99,102,241,0.09),transparent_70%)] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">

          {/* Left Column: Headline & Action Buttons */}
          <div className="lg:col-span-7 space-y-6 sm:space-y-7 text-center lg:text-left">
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.1] text-slate-700 dark:text-slate-300 text-xs font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Strict Single-Page Guarantee • Instant Vector PDF</span>
            </div>

            {/* Main Heading */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-[1.12]">
              Build a Resume That{' '}
              <span className="text-indigo-600 dark:text-indigo-400">
                Gets You Hired.
              </span>
            </h1>

            {/* Subtitle */}
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-normal">
              Create an ATS-optimized, beautifully formatted resume in minutes. Choose an executive template, fill your details with real-time feedback, and export a clean single-page PDF.
            </p>

            {/* Action Buttons: Primary Start + 4-Step Process Anchor */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-1">
              <button
                type="button"
                onClick={handleCreateResume}
                className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-xs transition-colors cursor-pointer"
              >
                <span>Start Building Resume</span>
              </button>

              <a
                href="#how-to-build"
                className="w-full sm:w-auto px-5 py-3 rounded-lg border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 font-medium text-sm flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
              >
                <span>4-Step Workflow</span>
              </a>
            </div>

            {/* Reassurance Highlights */}
            <div className="pt-4 sm:pt-6 border-t border-slate-200/80 dark:border-white/[0.08] flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-slate-500 dark:text-slate-400 font-medium">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span className="font-semibold text-slate-800 dark:text-slate-200">Instant PDF Download</span>
              </div>

              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-500" />
                <span className="font-semibold text-slate-800 dark:text-slate-200">ATS Parser Compliant</span>
              </div>

              <div className="flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-emerald-500" />
                <span className="font-semibold text-slate-800 dark:text-slate-200">Strict Single-Page PDF</span>
              </div>
            </div>
          </div>

          {/* Right Column: Clean Interactive Professional Resume Preview Card */}
          <div className="lg:col-span-5 relative flex flex-col items-center">
            {/* Interactive Role Switcher Tabs (Simple & Clean Border) */}
            <div className="flex items-center gap-1 p-0.5 rounded-xl bg-slate-100/90 dark:bg-white/[0.06] border border-slate-200/60 dark:border-white/[0.08] mb-3 shadow-2xs self-center">
              {SAMPLE_PROFILES.map((prof, idx) => (
                <button
                  key={prof.id}
                  type="button"
                  onClick={() => setActiveProfileIdx(idx)}
                  className={cn(
                    'px-3 py-1 rounded-lg text-xs transition-all cursor-pointer',
                    activeProfileIdx === idx
                      ? 'bg-white dark:bg-[#151C2C] text-slate-900 dark:text-white font-bold shadow-2xs border border-slate-200/60 dark:border-white/[0.08]'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white font-medium'
                  )}
                >
                  {prof.tab}
                </button>
              ))}
            </div>

            {/* Resume Card Container (Theme Adaptive) */}
            <div className="relative w-full max-w-[430px] bg-white dark:bg-[#0E1320] rounded-2xl shadow-[0_20px_50px_-15px_rgba(0,0,0,0.12)] dark:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.65)] border border-slate-200/90 dark:border-white/10 p-6 sm:p-7 text-slate-900 dark:text-slate-100 select-none transition-colors">

              {/* Document Header */}
              <div className="border-b border-slate-100 dark:border-white/[0.08] pb-4 mb-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                      {activeProfile.name}
                    </h3>
                    <p
                      className="text-xs font-semibold mt-0.5"
                      style={{ color: activeProfile.accentColor }}
                    >
                      {activeProfile.role}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                      {activeProfile.name.toLowerCase().replace(' ', '.')}@example.com • San Francisco, CA
                    </p>
                  </div>
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 border"
                    style={{
                      backgroundColor: `${activeProfile.accentColor}15`,
                      borderColor: `${activeProfile.accentColor}30`,
                      color: activeProfile.accentColor,
                    }}
                  >
                    {activeProfile.initials}
                  </div>
                </div>
              </div>

              {/* Profile Summary */}
              <div className="space-y-1 mb-4">
                <h4 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  Summary
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                  {activeProfile.summary}
                </p>
              </div>

              {/* Experience */}
              <div className="space-y-1.5 mb-4">
                <h4 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  Experience
                </h4>
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="font-bold text-slate-900 dark:text-white">{activeProfile.company}</span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">{activeProfile.period}</span>
                  </div>
                  <ul className="text-[10.5px] text-slate-600 dark:text-slate-300 space-y-1 list-disc pl-3">
                    {activeProfile.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Core Technologies */}
              <div className="space-y-1.5">
                <h4 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  Core Technologies
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {activeProfile.skills.map((skill) => (
                    <span
                      key={skill}
                      className="px-2 py-0.5 rounded-md text-[9px] font-semibold bg-slate-100 dark:bg-white/[0.05] text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Floating Reassurance Pill */}
              <div className="absolute -bottom-3 right-4 sm:right-6 px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#121826] border border-emerald-500/40 text-emerald-700 dark:text-emerald-400 text-xs font-bold shadow-lg flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>{activeProfile.atsScore}% ATS Pass Score</span>
                <span className="text-slate-300 dark:text-white/20">•</span>
                <span className="text-[10px] text-slate-400 capitalize font-normal">{activeProfile.template}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
