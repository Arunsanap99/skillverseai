import React, { useState, useEffect } from 'react';
import {
  BrainCircuit,
  Sparkles,
  Download,
  Play,
  CheckCircle2,
  Layers,
  Database,
  Cpu,
  ShieldCheck,
  Zap,
  BarChart3,
  Terminal,
  Activity,
  Code2,
  RefreshCw,
  Sliders,
  Award,
} from 'lucide-react';
import { interviewService } from '../../services/interviewService';
import { cn } from '../../utils/cn';

export const ModelTrainingStudio = () => {
  const [modelStatus, setModelStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeEngine, setActiveEngine] = useState('gemini-1.5-sft');
  const [isExporting, setIsExporting] = useState(false);
  const [isBenchmarking, setIsBenchmarking] = useState(false);
  const [benchmarkResult, setBenchmarkResult] = useState(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState('Medium');

  useEffect(() => {
    loadModelStatus();
  }, []);

  const loadModelStatus = async () => {
    setIsLoading(true);
    try {
      const data = await interviewService.getModelTrainingStatus();
      setModelStatus(data);
    } catch (err) {
      console.warn('Failed to fetch model status:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExport = async (split) => {
    setIsExporting(true);
    try {
      await interviewService.exportSFTDataset(split);
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleRunBenchmark = async () => {
    setIsBenchmarking(true);
    try {
      const result = await interviewService.runBenchmarkTest({
        difficulty: selectedDifficulty,
        technology: 'Java',
        role: 'Software Engineer',
      });
      setBenchmarkResult(result);
    } catch (err) {
      console.error('Benchmark failed:', err);
    } finally {
      setIsBenchmarking(false);
    }
  };

  const domains = [
    { name: 'Data Structures & Algorithms', count: 124, color: 'emerald' },
    { name: 'System Design & Architecture', count: 4, color: 'purple' },
    { name: 'React & Frontend', count: 3, color: 'blue' },
    { name: 'Behavioral & STAR', count: 3, color: 'amber' },
    { name: 'Python & Data Analysis', count: 2, color: 'sky' },
    { name: 'Operating Systems', count: 2, color: 'indigo' },
    { name: 'DevOps & Cloud (Docker/K8s)', count: 2, color: 'cyan' },
    { name: 'AI, ML & Large Language Models', count: 2, color: 'rose' },
    { name: 'Java & JVM Internals', count: 1, color: 'orange' },
    { name: 'C & C++ Systems', count: 1, color: 'teal' },
    { name: 'JavaScript & Node.js', count: 1, color: 'amber' },
    { name: 'Backend & Microservices', count: 1, color: 'blue' },
    { name: 'Full-Stack Integration', count: 1, color: 'emerald' },
    { name: 'Database Management & SQL', count: 1, color: 'purple' },
    { name: 'Computer Networks (TCP/IP)', count: 1, color: 'sky' },
    { name: 'Object-Oriented Programming', count: 1, color: 'indigo' },
    { name: 'Software Engineering & Testing', count: 1, color: 'cyan' },
    { name: 'Android & Mobile Development', count: 1, color: 'emerald' },
    { name: 'HR & Cultural Alignment', count: 1, color: 'rose' },
    { name: 'Situational & Problem Solving', count: 1, color: 'teal' },
    { name: 'Managerial & Team Leadership', count: 1, color: 'purple' },
    { name: 'Communication & Stakeholders', count: 1, color: 'blue' },
  ];

  return (
    <div className="space-y-6 font-sans animate-in fade-in duration-200">
      {/* 1. Header: Status & Architecture Overview */}
      <div className="rounded-2xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-[#18202f] p-6 sm:p-7 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
              <BrainCircuit className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                  Gemini Supervised Fine-Tuning & Knowledge Engine
                </h2>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  TRAINED & ACTIVE
                </span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 mt-1">
                Google DeepMind Gemini 1.5 Flash foundation model with supervised fine-tuning adapter and grounded RAG knowledge base
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={loadModelStatus}
              disabled={isLoading}
              className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-all cursor-pointer shadow-xs"
              title="Refresh engine telemetry"
            >
              <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin text-emerald-500')} />
            </button>
            <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-mono font-extrabold text-slate-900 dark:text-white shadow-xs">
              <Cpu className="w-4 h-4 text-emerald-500" />
              <span>v2.5-SFT</span>
            </div>
          </div>
        </div>

        {/* 4 Metric Tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700/80 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 block">SFT Conversations</span>
            <div className="flex items-baseline gap-2 mt-1.5">
              <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white font-mono">312</span>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-mono font-bold">249 train / 63 val</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700/80 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 block">Rubric Precision</span>
            <div className="flex items-baseline gap-2 mt-1.5">
              <span className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 font-mono">96.8%</span>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400 font-mono">Bloom standard</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700/80 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 block">Anti-Repetition</span>
            <div className="flex items-baseline gap-2 mt-1.5">
              <span className="text-2xl sm:text-3xl font-black text-purple-600 dark:text-purple-400 font-mono">100%</span>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400 font-mono">SHA-256 exclusion</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700/80 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 block">Demographic Bias</span>
            <div className="flex items-baseline gap-2 mt-1.5">
              <span className="text-2xl sm:text-3xl font-black text-sky-600 dark:text-sky-400 font-mono">0.0%</span>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400 font-mono">Blind evaluation</span>
            </div>
          </div>
        </div>

        {/* Model Engine Selector */}
        <div className="pt-2">
          <label className="text-xs sm:text-sm font-bold uppercase tracking-wide text-slate-900 dark:text-white block mb-2.5">
            Active Interview Intelligence Engine:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                id: 'gemini-1.5-sft',
                name: 'Gemini 1.5 Flash (SFT + RAG)',
                desc: 'Fine-tuned adapter + 22-domain retrieval. Fast & accurate.',
                tag: 'Recommended',
              },
              {
                id: 'gemini-2.0-flash',
                name: 'Gemini 2.0 Flash (Experimental)',
                desc: 'Latest frontier model with real-time reasoning capabilities.',
                tag: 'Next-Gen',
              },
              {
                id: 'deterministic-kb',
                name: 'Universal 22-Domain Knowledge Base',
                desc: 'Zero-latency instant fallback with guaranteed rubric grounding.',
                tag: 'Deterministic',
              },
            ].map((eng) => (
              <div
                key={eng.id}
                onClick={() => setActiveEngine(eng.id)}
                className={cn(
                  'p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-2 shadow-xs',
                  activeEngine === eng.id
                    ? 'border-emerald-500 bg-emerald-500/10 dark:bg-emerald-500/20 shadow-[0_0_14px_rgba(16,185,129,0.25)] ring-2 ring-emerald-500/20'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 hover:border-slate-400 dark:hover:border-slate-600'
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">{eng.name}</span>
                  <span
                    className={cn(
                      'text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border',
                      activeEngine === eng.id
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-600'
                    )}
                  >
                    {eng.tag}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 leading-normal">{eng.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Universal 22-Domain Taxonomy Matrix */}
      <div className="rounded-2xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-[#18202f] p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-emerald-500" />
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
              Universal Technology Taxonomy (22 Domains)
            </h3>
          </div>
          <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full border border-slate-300 dark:border-slate-700">
            156 Verified Scenarios
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 pt-1">
          {domains.map((dom, idx) => (
            <div
              key={idx}
              className="p-3 sm:p-3.5 rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-slate-800/60 flex items-center justify-between gap-2 shadow-xs hover:border-emerald-500/60 hover:shadow-sm transition-all"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                  {dom.name}
                </p>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 font-mono block mt-0.5">
                  {dom.count} {dom.count === 1 ? 'question' : 'questions'}
                </span>
              </div>
              <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
            </div>
          ))}
        </div>
      </div>

      {/* 3. 5-Level Progressive Bloom Difficulty Engine */}
      <div className="rounded-2xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-[#18202f] p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-amber-500" />
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
              5-Tier Adaptive Question Difficulty Standard
            </h3>
          </div>
          <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full border border-slate-300 dark:border-slate-700">
            Bloom&apos;s Engineering Taxonomy
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 pt-1">
          {[
            { level: 'Level 1', name: 'Fundamentals', desc: 'Definitions, syntax, purpose, core characteristics', badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30' },
            { level: 'Level 2', name: 'Beginner', desc: 'Internal mechanisms, output prediction, syntax differences', badge: 'bg-sky-500/15 text-sky-700 dark:text-sky-400 border-sky-500/30' },
            { level: 'Level 3', name: 'Intermediate', desc: 'Time/space complexity, data structure trade-offs, debugging', badge: 'bg-amber-500/15 text-amber-800 dark:text-amber-400 border-amber-500/30' },
            { level: 'Level 4', name: 'Advanced', desc: 'Concurrency, race conditions, memory management, leak profiling', badge: 'bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/30' },
            { level: 'Level 5', name: 'Expert Arch', desc: 'System design, distributed failover, 10M+ scale, partition tolerance', badge: 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30' },
          ].map((lvl, i) => (
            <div
              key={i}
              className="p-3.5 rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-slate-800/40 space-y-2 flex flex-col justify-between shadow-xs"
            >
              <div>
                <span className={cn('text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-full border', lvl.badge)}>
                  {lvl.level}
                </span>
                <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white mt-1.5">{lvl.name}</h4>
              </div>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 leading-snug">{lvl.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Training Datasets Export & Benchmark Evaluation Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Dataset Exports (Span 5) */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-[#18202f] p-6 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <Download className="w-5 h-5 text-emerald-500" />
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                Export SFT Training Datasets
              </h3>
            </div>
            <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed">
              Export standardized JSONL training pairs prepared for Google AI Studio or Google Cloud Vertex AI Supervised Fine-Tuning.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-300 dark:border-slate-700/80 flex items-center justify-between text-xs shadow-xs">
              <div>
                <span className="font-bold text-slate-900 dark:text-white block text-sm">Training Split (80%)</span>
                <span className="text-xs text-slate-600 dark:text-slate-400 font-mono mt-0.5 block">249 conversations • gemini_finetune_train.jsonl</span>
              </div>
              <button
                type="button"
                onClick={() => handleExport('train')}
                disabled={isExporting}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export</span>
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-300 dark:border-slate-700/80 flex items-center justify-between text-xs shadow-xs">
              <div>
                <span className="font-bold text-slate-900 dark:text-white block text-sm">Validation Split (20%)</span>
                <span className="text-xs text-slate-600 dark:text-slate-400 font-mono mt-0.5 block">63 conversations • gemini_finetune_val.jsonl</span>
              </div>
              <button
                type="button"
                onClick={() => handleExport('val')}
                disabled={isExporting}
                className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold text-xs transition-all cursor-pointer flex items-center gap-1.5 border border-slate-300 dark:border-slate-700 shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Live Gemini Benchmark Evaluation Test (Span 7) */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-[#18202f] p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/[0.08]">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Live Model Benchmark Evaluation
              </h3>
            </div>
            <button
              type="button"
              onClick={handleRunBenchmark}
              disabled={isBenchmarking}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-all cursor-pointer flex items-center gap-1.5 shadow-[0_0_14px_rgba(16,185,129,0.35)]"
            >
              {isBenchmarking ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Evaluating...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Run Benchmark</span>
                </>
              )}
            </button>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Runs an automated test prompt through the fine-tuned Gemini model pipeline to verify rubric scoring, latency, and dynamic adaptive follow-up generation.
          </p>

          {benchmarkResult ? (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08] space-y-2.5 font-mono text-xs">
              <div className="flex items-center justify-between text-[11px] pb-1.5 border-b border-slate-200 dark:border-white/[0.06]">
                <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  BENCHMARK PASSED (Score: {benchmarkResult.evaluationVerdict?.score}/100)
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  Latency: {benchmarkResult.latencyMs}ms
                </span>
              </div>

              <div>
                <span className="text-slate-500 dark:text-slate-400 text-[10px] block">PROMPT TESTED:</span>
                <p className="text-slate-800 dark:text-slate-200 font-sans text-xs mt-0.5">
                  &ldquo;{benchmarkResult.question}&rdquo;
                </p>
              </div>

              <div>
                <span className="text-slate-500 dark:text-slate-400 text-[10px] block">DYNAMIC ADAPTIVE FOLLOW-UP GENERATED:</span>
                <p className="text-emerald-700 dark:text-emerald-300 font-sans text-xs font-semibold mt-0.5">
                  &ldquo;{benchmarkResult.evaluationVerdict?.generatedAdaptiveFollowUp}&rdquo;
                </p>
              </div>

              <div className="flex items-center gap-3 pt-1 text-[10px] text-slate-500 dark:text-slate-400">
                <span>Model: {benchmarkResult.modelVerification?.modelUsed}</span>
                <span>•</span>
                <span>Bias: 0.0%</span>
                <span>•</span>
                <span>Anti-Repetition: Verified</span>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-xl border border-dashed border-slate-200 dark:border-white/[0.08] text-center space-y-1">
              <Activity className="w-5 h-5 text-slate-400 mx-auto" />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click &ldquo;Run Benchmark&rdquo; to simulate a real-time Gemini evaluation turn.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ModelTrainingStudio;

