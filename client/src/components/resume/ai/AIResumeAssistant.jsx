import React, { useState } from 'react';
import {
  Wand2,
  Check,
  Copy,
  RotateCcw,
  Send,
  Target,
  Zap,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  PenLine,
} from 'lucide-react';
import { useResumeStore } from '../../../stores/useResumeStore';
import { requestAiAssistance } from '../../../services/resumeAiService';
import { cn } from '../../../utils/cn';

const ACTION_VERBS = [
  'Architected',
  'Spearheaded',
  'Orchestrated',
  'Optimized',
  'Streamlined',
  'Engineered',
  'Automated',
  'Accelerated',
  'Formulated',
  'Decoupled',
  'Implemented',
  'Pioneered',
];

const SKILL_SUGGESTIONS = {
  Frontend: ['React.js', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Redux Toolkit', 'WebSockets', 'GraphQL', 'Vite'],
  Backend: ['Node.js', 'Express.js', 'PostgreSQL', 'Redis', 'Docker', 'RESTful APIs', 'Microservices', 'Kafka'],
  DevOps: ['Docker', 'Kubernetes', 'AWS (S3, EC2)', 'GitHub Actions', 'CI/CD Pipelines', 'Linux', 'Nginx', 'Terraform'],
};

export const AIResumeAssistant = () => {
  const { resume, updateSummary, updatePersonal } = useResumeStore();

  const [activeAction, setActiveAction] = useState('improve-summary');
  const [targetRole, setTargetRole] = useState(resume.personal?.headline || 'Software Engineer');
  const [inputText, setInputText] = useState(resume.summary || '');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const [appliedSuccess, setAppliedSuccess] = useState(false);

  const handleRunAi = async () => {
    setIsLoading(true);
    setResult(null);
    setAppliedSuccess(false);

    try {
      const response = await requestAiAssistance({
        actionType: activeAction,
        currentText: inputText,
        context: {
          role: targetRole,
          education: resume.education,
          skills: resume.skills,
        },
      });

      setResult(response);
    } catch (err) {
      console.warn('AI assist fallback triggered:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyToResume = () => {
    if (!result?.improvedText) return;

    if (activeAction === 'improve-summary') {
      updateSummary(result.improvedText);
      setAppliedSuccess(true);
      setTimeout(() => setAppliedSuccess(false), 3000);
    } else if (activeAction === 'suggest-action-verbs') {
      navigator.clipboard.writeText(result.improvedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopy = () => {
    if (!result?.improvedText) return;
    navigator.clipboard.writeText(result.improvedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSelectVerb = (verb) => {
    setInputText((prev) => `${verb} ${prev.replace(/^[A-Za-z]+ed\s+|^Worked on\s+/i, '')}`);
  };

  return (
    <div className="space-y-4 text-xs pb-6">
      {/* Header Banner */}
      <div className="p-3.5 rounded-xl border border-indigo-500/20 bg-indigo-500/5 dark:bg-indigo-500/[0.08] flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 flex-shrink-0">
          <PenLine className="w-4 h-4" />
        </div>
        <div>
          <h4 className="font-bold text-slate-900 dark:text-white text-xs">
            Resume Writing Assistant
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Polish bullet points, improve summaries, and elevate technical phrasing.
          </p>
        </div>
      </div>

      {/* Target Role Field */}
      <div>
        <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5 font-bold">
          Target Job Role
        </label>
        <div className="relative">
          <Target className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g. Senior Frontend Engineer"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-xs font-medium"
          />
        </div>
      </div>

      {/* Feature Selector Tabs */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            setActiveAction('improve-summary');
            setInputText(resume.summary || '');
            setResult(null);
          }}
          className={cn(
            'p-2.5 rounded-xl text-left border transition-all cursor-pointer flex items-center gap-2',
            activeAction === 'improve-summary'
              ? 'bg-indigo-600 border-indigo-500 text-white shadow-xs'
              : 'bg-white dark:bg-[#0C101A] border-slate-200/90 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.04]'
          )}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span className="font-semibold truncate">Polish Summary</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveAction('rewrite-experience');
            setInputText(
              resume.experience?.[0]?.responsibilities?.join('\n') ||
                'Worked on building the web application and backend APIs.'
            );
            setResult(null);
          }}
          className={cn(
            'p-2.5 rounded-xl text-left border transition-all cursor-pointer flex items-center gap-2',
            activeAction === 'rewrite-experience'
              ? 'bg-indigo-600 border-indigo-500 text-white shadow-xs'
              : 'bg-white dark:bg-[#0C101A] border-slate-200/90 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.04]'
          )}
        >
          <Wand2 className="w-3.5 h-3.5" />
          <span className="font-semibold truncate">Improve Bullets</span>
        </button>
      </div>

      {/* Input Area */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">
            {activeAction === 'improve-summary' ? 'Current Summary Text' : 'Bullet Points to Elevate'}
          </label>
          <button
            type="button"
            onClick={() => {
              if (activeAction === 'improve-summary') setInputText(resume.summary || '');
            }}
            className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer font-semibold"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            <span>Load from Resume</span>
          </button>
        </div>

        <textarea
          rows={4}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Paste or type text here..."
          className="w-full p-3 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans custom-scrollbar text-xs leading-relaxed"
        />
      </div>

      {/* Action Verbs Quick Pills (Single-row clean scrollable carousel) */}
      <div>
        <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block mb-1">
          Power Action Verbs (Click to Prepend):
        </span>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
          {ACTION_VERBS.map((verb) => (
            <button
              key={verb}
              type="button"
              onClick={() => handleSelectVerb(verb)}
              className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-semibold bg-slate-100 hover:bg-indigo-50 dark:bg-white/[0.05] dark:hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-400 border border-slate-200/80 dark:border-white/[0.06] hover:border-indigo-500/30 whitespace-nowrap transition-all cursor-pointer shadow-2xs"
            >
              {verb}
            </button>
          ))}
        </div>
      </div>

      {/* Generate Button */}
      <button
        type="button"
        disabled={isLoading || !inputText.trim()}
        onClick={handleRunAi}
        className={cn(
          'w-full py-2.5 rounded-xl font-bold text-white shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer',
          isLoading || !inputText.trim()
            ? 'bg-slate-300 dark:bg-slate-800 text-slate-500 cursor-not-allowed opacity-70'
            : 'bg-indigo-600 hover:bg-indigo-500 hover:scale-[1.01]'
        )}
      >
        {isLoading ? (
          <>
            <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            <span>Analyzing phrasing...</span>
          </>
        ) : (
          <>
            <Wand2 className="w-3.5 h-3.5" />
            <span>Enhance Phrasing</span>
          </>
        )}
      </button>

      {/* Suggestion Output Area (Human in the Loop) */}
      {result && (
        <div className="p-3.5 rounded-xl border border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-500/[0.05] space-y-3 animate-in fade-in duration-150">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-400 flex items-center gap-1.5 font-mono">
              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500" />
              <span>Suggested Revision</span>
            </span>
          </div>

          <div className="p-2.5 rounded-lg bg-white dark:bg-[#0C101A] border border-slate-200/80 dark:border-white/[0.06] text-slate-800 dark:text-slate-200 leading-relaxed font-sans text-xs whitespace-pre-wrap select-all">
            {result.improvedText}
          </div>

          {result.explanation && (
            <div className="flex items-start gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <HelpCircle className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              <span>{result.explanation}</span>
            </div>
          )}

          {/* Action Button Bar */}
          <div className="flex items-center gap-2 pt-1">
            {activeAction === 'improve-summary' && (
              <button
                type="button"
                onClick={handleApplyToResume}
                className={cn(
                  'flex-1 py-1.5 rounded-lg text-xs font-bold text-white shadow-2xs flex items-center justify-center gap-1.5 transition-all cursor-pointer',
                  appliedSuccess ? 'bg-emerald-600' : 'bg-indigo-600 hover:bg-indigo-500'
                )}
              >
                <Check className="w-3.5 h-3.5" />
                <span>{appliedSuccess ? 'Applied to Resume ✓' : 'Apply to Resume'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.05] text-slate-700 dark:text-slate-300 font-semibold text-xs hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                  <span>Copy</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setResult(null)}
              className="px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs cursor-pointer"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {/* Safety & Grounding Notice */}
      <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06] flex items-start gap-1.5 text-[10px] text-slate-400">
        <AlertCircle className="w-3 h-3 text-slate-400 flex-shrink-0 mt-0.5" />
        <span>
          SkillVerse AI enhances phrasing and impact verbs without inventing qualifications or metrics.
        </span>
      </div>
    </div>
  );
};

