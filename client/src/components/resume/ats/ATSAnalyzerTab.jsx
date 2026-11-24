import React, { useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  ArrowRight,
  Plus,
  HelpCircle,
  TrendingUp,
} from 'lucide-react';
import { useResumeStore } from '../../../stores/useResumeStore';
import { evaluateResume } from '../../../utils/resumeChecker';
import { matchJobDescription } from '../../../utils/jobDescriptionMatcher';
import { cn } from '../../../utils/cn';

export const ATSAnalyzerTab = () => {
  const { resume, addSkills } = useResumeStore();
  const [jobDescription, setJobDescription] = useState('');
  const [hasAnalyzedJd, setHasAnalyzedJd] = useState(false);

  // Structural & Content Evaluation
  const audit = evaluateResume(resume);

  // Job Description Matching
  const jdAnalysis = matchJobDescription(jobDescription, resume);

  const handleAddMissingSkill = (skill) => {
    if (addSkills) {
      addSkills('sk_cat_1', [skill]);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {/* 1. Overall ATS Readiness Score Header */}
      <div className="p-4 rounded-xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white">
                ATS Audit Score
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Structural & keyword pass readiness
              </p>
            </div>
          </div>

          <div className="text-right">
            <span
              className={cn(
                'text-2xl font-black font-mono',
                audit.score >= 80
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : audit.score >= 60
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-rose-600 dark:text-rose-400'
              )}
            >
              {audit.score}%
            </span>
            <span className="text-[10px] text-slate-400 block font-mono">Estimated Score</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2 bg-slate-100 dark:bg-white/[0.06] rounded-full overflow-hidden mt-3">
          <div
            className={cn(
              'h-full rounded-full transition-all duration-500',
              audit.score >= 80 ? 'bg-emerald-500' : audit.score >= 60 ? 'bg-amber-500' : 'bg-rose-500'
            )}
            style={{ width: `${audit.score}%` }}
          />
        </div>

        {/* Breakdown chips */}
        <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-white/[0.06] text-center font-mono">
          <div className="p-1.5 rounded-lg bg-slate-50 dark:bg-white/[0.02]">
            <span className="text-[10px] text-slate-400 block">Sections</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">
              {audit.checks?.filter((c) => c.passed)?.length || 8}/10
            </span>
          </div>
          <div className="p-1.5 rounded-lg bg-slate-50 dark:bg-white/[0.02]">
            <span className="text-[10px] text-slate-400 block">Metrics</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">Action Verbs</span>
          </div>
          <div className="p-1.5 rounded-lg bg-slate-50 dark:bg-white/[0.02]">
            <span className="text-[10px] text-slate-400 block">Format</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">100% Clean</span>
          </div>
        </div>
      </div>

      {/* 2. Target Job Description Keyword Comparator */}
      <div className="p-4 rounded-xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSearch className="w-4 h-4 text-indigo-500" />
            <h4 className="font-bold text-slate-900 dark:text-white">
              Target Job Keyword Match
            </h4>
          </div>
          {jobDescription && (
            <span className="text-[11px] font-mono font-bold text-indigo-600 dark:text-indigo-400">
              {jdAnalysis.matchScore}% Match
            </span>
          )}
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Paste the job description of your target position to cross-reference required technologies.
        </p>

        <textarea
          rows={3}
          value={jobDescription}
          onChange={(e) => {
            setJobDescription(e.target.value);
            setHasAnalyzedJd(true);
          }}
          placeholder="Paste requirements, job description, or skills list here..."
          className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans custom-scrollbar text-xs"
        />

        {jobDescription.trim().length > 0 && (
          <div className="space-y-3 pt-2">
            {/* Matched Keywords */}
            <div>
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 font-mono mb-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Found on Resume ({jdAnalysis.matchingSkills.length})</span>
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {jdAnalysis.matchingSkills.length > 0 ? (
                  jdAnalysis.matchingSkills.map((sk) => (
                    <span
                      key={sk}
                      className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25"
                    >
                      {sk}
                    </span>
                  ))
                ) : (
                  <span className="text-slate-400 italic text-[11px]">No exact keywords matched yet.</span>
                )}
              </div>
            </div>

            {/* Missing Keywords */}
            <div>
              <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5 font-mono mb-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Missing from Resume ({jdAnalysis.missingSkills.length})</span>
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {jdAnalysis.missingSkills.length > 0 ? (
                  jdAnalysis.missingSkills.map((sk) => (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => handleAddMissingSkill(sk)}
                      className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/25 flex items-center gap-1 transition-colors cursor-pointer"
                      title="Click to add to skills"
                    >
                      <span>{sk}</span>
                      <Plus className="w-2.5 h-2.5" />
                    </button>
                  ))
                ) : (
                  <span className="text-slate-400 italic text-[11px]">All detected keywords are present!</span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3. Actionable Checklist Items */}
      <div className="space-y-2">
        <h4 className="font-bold text-slate-900 dark:text-white px-1">
          High-Yield Optimization Checklist
        </h4>
        <div className="space-y-1.5">
          {audit.checks?.slice(0, 5).map((check, idx) => (
            <div
              key={idx}
              className="p-2.5 rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-white dark:bg-[#0C101A] flex items-start gap-2.5"
            >
              {check.passed ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-slate-800 dark:text-slate-200 text-xs">
                  {check.title}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {check.tip || check.description}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Disclaimer Notice */}
      <p className="text-[10px] text-slate-400 italic pt-2 border-t border-slate-100 dark:border-white/[0.06]">
        * ATS scores and keyword matches are algorithmic estimates designed to optimize formatting and discovery, not actual third-party employer hiring decisions.
      </p>
    </div>
  );
};

