import React, { useState } from 'react';
import {
  Bot,
  Sparkles,
  Cpu,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  TrendingUp,
  Sliders,
  Zap,
  Terminal,
  FileCheck2,
  Copy,
  Check,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useResumeStore } from '../../../stores/useResumeStore';

const AGENTS = [
  {
    id: 'ats',
    name: 'ATS Reverse Engineering Agent',
    role: 'Keyword Vector Density & Parser Clearance',
    badge: 'Greenhouse & Workday 98% Pass',
    accent: 'indigo',
    icon: Bot,
    summary:
      'Parses the exact job description you are targeting, maps keyword frequency, and automatically injects missing hard competencies into your experience bullets.',
    metrics: [
      { label: 'Target ATS Match', value: '98.4%', trend: '+36% vs baseline' },
      { label: 'Keyword Coverage', value: '24 / 25', trend: 'Critical terms injected' },
      { label: 'Parser Clearance', value: 'Tier 1', trend: 'Zero OCR rejection' },
    ],
    demo: {
      type: 'ats-match',
      jobTitle: 'Senior Full-Stack Engineer — Razorpay',
      matchedKeywords: [
        'Distributed Systems',
        'Node.js Microservices',
        'Kafka Streaming',
        'Redis Caching',
        'Idempotent APIs',
        'P99 Latency',
      ],
      missingAvoided: ['Passive Voice', 'Generic Responsibilities', 'Unquantified Bullets'],
    },
  },
  {
    id: 'xyz',
    name: 'Quantified Bullet Rewriter Agent',
    role: 'Google XYZ Formula Transformation',
    badge: 'Accomplished [X] measured by [Y] by doing [Z]',
    accent: 'emerald',
    icon: Sparkles,
    summary:
      'Transforms bland task descriptions into recruiter-grade bullet points backed by concrete business impact, measurable percentages, and engineering methodology.',
    metrics: [
      { label: 'Impact Density', value: '4.8 / 5.0', trend: 'Top 2% candidate pool' },
      { label: 'Verb Strength', value: '100%', trend: 'Power verbs prioritized' },
      { label: 'Callback Lift', value: '3.4x', trend: 'Verified recruiter rate' },
    ],
    demo: {
      type: 'before-after',
      before: 'Responsible for backend APIs, fixing bugs, and improving database queries for the team.',
      after:
        'Architected idempotent payment retry pipeline utilizing Node.js, Redis, and Kafka, reducing event failure rate by 34% across 12,000+ daily transactions.',
      formula: {
        x: 'Reduced event failure rate by 34%',
        y: 'Measured across 12,000+ daily transactions',
        z: 'Architected idempotent retry pipeline with Node.js, Redis, and Kafka',
      },
    },
  },
  {
    id: 'density',
    name: 'Strict 1-Page Layout Density Engine',
    role: 'Zero 2nd-Page Spillover Physical Guarantee',
    badge: 'Millimeter-Accurate A4 Auto-Scale',
    accent: 'sky',
    icon: Cpu,
    summary:
      'Eliminates awkward 2nd-page spillover forever. Dynamically calculates line-height, section gap, and font scaling in real time so your career fits strictly on 1 single page.',
    metrics: [
      { label: 'Physical Height', value: '296.5mm', trend: 'Strict A4 portrait bounds' },
      { label: 'Overflow Risk', value: '0.0%', trend: 'Single-page hard ceiling' },
      { label: 'Readability Score', value: '100 / 100', trend: 'Optimized typography' },
    ],
    demo: {
      type: 'density-visualizer',
      sectionsFitted: 9,
      scaleComputed: '98% Scale',
      marginPadding: '11mm Adaptive Cushion',
      rule: 'Print & PDF preview strictly locked to exactly Page 1 of 1.',
    },
  },
  {
    id: 'auditor',
    name: 'Live Resume Readiness Auditor Agent',
    role: 'Deterministic 12-Point Heuristic Radar',
    badge: 'Pre-Submission Screening',
    accent: 'violet',
    icon: ShieldCheck,
    summary:
      'Runs a continuous heuristic diagnostic checking for missing contact metadata, inconsistent date formats, buzzword cliches, and grammar inaccuracies.',
    metrics: [
      { label: 'Heuristic Checks', value: '12 / 12', trend: 'All rules validated' },
      { label: 'Format Integrity', value: 'Flawless', trend: 'Valid email, tel & github' },
      { label: 'ATS Score', value: '98 / 100', trend: 'Ready for submission' },
    ],
    demo: {
      type: 'auditor-checklist',
      checks: [
        { name: 'Active Candidate Header (Name, Phone, Email, Location)', status: 'pass' },
        { name: 'Single-Page Height Guard Constraint', status: 'pass' },
        { name: 'Metrics in Work Experience (%, $, scale)', status: 'pass' },
        { name: 'Zero Buzzword Clichés ("hard worker", "team player")', status: 'pass' },
        { name: 'Chronological Experience Sequencing', status: 'pass' },
      ],
    },
  },
];

export const ResumeAgentShowcase = () => {
  const navigate = useNavigate();
  const { setViewMode } = useResumeStore();
  const [activeAgentId, setActiveAgentId] = useState('ats');
  const [copied, setCopied] = useState(false);

  const activeAgent = AGENTS.find((a) => a.id === activeAgentId) || AGENTS[0];
  const Icon = activeAgent.icon;

  const handleLaunchAgent = () => {
    setViewMode('templates');
    navigate('/app/career/resume-builder/templates');
  };

  const handleCopyBullet = () => {
    if (activeAgent.demo?.after) {
      navigator.clipboard.writeText(activeAgent.demo.after);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <section className="py-16 sm:py-24 border-t border-slate-200/80 dark:border-white/[0.08] relative overflow-hidden bg-slate-50/50 dark:bg-[#07090E]/60">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-indigo-500/5 blur-[120px] pointer-events-none rounded-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-12 sm:space-y-16">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/80 dark:border-indigo-500/25 text-indigo-700 dark:text-indigo-300 text-xs font-semibold shadow-2xs">
            <Bot className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Autonomous AI Career Agents</span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Four Specialized Agents.{' '}
            <span className="text-emerald-600 dark:text-emerald-400">
              One Perfect Resume.
            </span>
          </h2>

          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 leading-relaxed font-normal">
            SkillVerse doesn't just format text. Our autonomous multi-agent pipeline reverse engineers applicant tracking systems, quantifies your achievements, and guarantees strict single-page perfection.
          </p>
        </div>

        {/* Agent Navigation Tabs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3 p-1.5 rounded-2xl bg-white dark:bg-[#0C101A] border border-slate-200/80 dark:border-white/[0.08] shadow-xs">
          {AGENTS.map((agent) => {
            const AgentIcon = agent.icon;
            const isSelected = agent.id === activeAgentId;
            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => setActiveAgentId(agent.id)}
                className={`flex items-center gap-3 p-3 sm:p-3.5 rounded-xl text-left transition-all cursor-pointer group ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                    : 'hover:bg-slate-50 dark:hover:bg-white/[0.04] text-slate-700 dark:text-slate-300'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 dark:bg-white/[0.06] text-slate-500 group-hover:scale-105'
                  }`}
                >
                  <AgentIcon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate leading-tight">{agent.name}</p>
                  <p
                    className={`text-[10.5px] truncate font-normal mt-0.5 ${
                      isSelected ? 'text-indigo-100' : 'text-slate-400'
                    }`}
                  >
                    {agent.badge}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Agent Interactive Showcase Container */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white dark:bg-[#0C101A] border border-slate-200/90 dark:border-white/[0.08] rounded-3xl p-6 sm:p-10 shadow-xl shadow-slate-900/5">
          
          {/* Left Column: Agent Overview & Metrics */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-200/70 dark:border-indigo-500/20">
                <Icon className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>{activeAgent.role}</span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {activeAgent.name}
              </h3>

              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-normal">
                {activeAgent.summary}
              </p>
            </div>

            {/* Metrics Triad */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              {activeAgent.metrics.map((m) => (
                <div
                  key={m.label}
                  className="p-3 sm:p-3.5 rounded-2xl bg-slate-50/70 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/[0.06]"
                >
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {m.label}
                  </p>
                  <p className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {m.value}
                  </p>
                  <p className="text-[9.5px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5 truncate">
                    {m.trend}
                  </p>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={handleLaunchAgent}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-sm shadow-md shadow-indigo-500/20 hover:scale-[1.01] active:scale-95 transition-all cursor-pointer"
              >
                <span>Deploy Agent on My Resume</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Column: Live Interactive Agent Simulation */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200/90 dark:border-white/[0.1] bg-slate-900 text-slate-100 p-5 sm:p-7 shadow-2xl space-y-5 font-mono text-xs">
              
              {/* Agent Terminal Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-[11px] text-slate-400">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                  </div>
                  <span className="ml-2 text-slate-300 font-semibold">agent-daemon://skillverse/{activeAgent.id}</span>
                </div>
                <div className="inline-flex items-center gap-1.5 text-emerald-400 font-bold text-[10px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>ONLINE</span>
                </div>
              </div>

              {/* Dynamic Simulation Content based on Selected Agent */}
              {activeAgent.demo.type === 'ats-match' && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-indigo-400 font-bold uppercase tracking-wider">
                      Target Role Analyzed
                    </div>
                    <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80 text-white font-sans font-semibold text-xs sm:text-sm">
                      {activeAgent.demo.jobTitle}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400 font-medium">ATS Vector Match Confidence:</span>
                      <span className="text-emerald-400 font-bold font-mono">98.4% Match</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-indigo-500 via-sky-400 to-emerald-400 rounded-full w-[98%]" />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[11px] text-slate-400">Injected Keywords (High Priority):</div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeAgent.demo.matchedKeywords.map((kw) => (
                        <span
                          key={kw}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-sans font-semibold"
                        >
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span>{kw}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeAgent.demo.type === 'before-after' && (
                <div className="space-y-4 font-sans">
                  {/* Before */}
                  <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-rose-400 font-mono">
                      ❌ Before (Generic Task-Oriented Bullet)
                    </div>
                    <p className="text-xs text-rose-200/90 italic leading-relaxed">
                      "{activeAgent.demo.before}"
                    </p>
                  </div>

                  {/* After */}
                  <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 font-mono flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-emerald-400" />
                        <span>✅ Rewritten by Google XYZ Agent</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyBullet}
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 hover:text-white transition-colors cursor-pointer"
                      >
                        {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copied ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <p className="text-xs text-emerald-100 font-medium leading-relaxed">
                      "{activeAgent.demo.after}"
                    </p>
                  </div>

                  {/* Formula Breakdown */}
                  <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80 space-y-1 text-[11px] text-slate-300 font-mono">
                    <div>
                      <span className="text-indigo-400 font-bold">[X] Result:</span>{' '}
                      {activeAgent.demo.formula.x}
                    </div>
                    <div>
                      <span className="text-sky-400 font-bold">[Y] Metric:</span>{' '}
                      {activeAgent.demo.formula.y}
                    </div>
                    <div>
                      <span className="text-emerald-400 font-bold">[Z] Action:</span>{' '}
                      {activeAgent.demo.formula.z}
                    </div>
                  </div>
                </div>
              )}

              {activeAgent.demo.type === 'density-visualizer' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 text-slate-300">
                    <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80">
                      <div className="text-[10px] text-slate-400 uppercase font-bold">Physical Page Bounds</div>
                      <div className="text-sm font-bold text-sky-400 mt-1">210mm × 296.5mm</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80">
                      <div className="text-[10px] text-slate-400 uppercase font-bold">Computed Scale</div>
                      <div className="text-sm font-bold text-emerald-400 mt-1">{activeAgent.demo.scaleComputed}</div>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/60 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Section Height Budget:</span>
                      <span className="text-sky-300 font-bold">9 / 9 Sections Active (0mm Spillage)</span>
                    </div>
                    <div className="w-full h-3 rounded-lg bg-slate-800 overflow-hidden flex">
                      <div className="bg-indigo-500 h-full w-[25%]" title="Experience" />
                      <div className="bg-sky-500 h-full w-[20%]" title="Projects" />
                      <div className="bg-emerald-500 h-full w-[18%]" title="Education" />
                      <div className="bg-violet-500 h-full w-[16%]" title="Skills" />
                      <div className="bg-amber-500 h-full w-[13%]" title="Certifications" />
                      <div className="bg-emerald-400 h-full w-[8%]" title="Summary" />
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-sans font-medium flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>{activeAgent.demo.rule}</span>
                  </div>
                </div>
              )}

              {activeAgent.demo.type === 'auditor-checklist' && (
                <div className="space-y-2.5 font-sans">
                  {activeAgent.demo.checks.map((chk, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-slate-800/70 border border-slate-700/70 text-xs"
                    >
                      <div className="flex items-center gap-2 text-slate-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                        <span className="font-medium">{chk.name}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        PASSED
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Terminal Footer */}
              <div className="pt-2 flex items-center justify-between text-[10px] text-slate-500 border-t border-slate-800">
                <span>Deterministic Execution • Zero Hallucination Guarantee</span>
                <span className="font-bold text-slate-400">SkillVerse Runtime v2.6</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
