import React, { useState, useEffect, useMemo } from 'react';
import Editor from '@monaco-editor/react';
import {
  Play,
  Send,
  Lightbulb,
  CheckCircle2,
  XCircle,
  Terminal,
  RotateCcw,
} from 'lucide-react';
import { interviewService } from '../../services/interviewService';
import { useTheme } from '../../hooks/useTheme';
import { cn } from '../../utils/cn';

const DEFAULT_TEMPLATES = {
  javascript: '// Write your solution here\nfunction solution() {\n  \n}\n',
  python: '# Write your solution here\ndef solution():\n    pass\n',
  cpp: '// Write your solution here\n#include <iostream>\nusing namespace std;\n\nint main() {\n    return 0;\n}\n',
  java: '// Write your solution here\nclass Solution {\n    public static void main(String[] args) {\n        \n    }\n}\n',
};

/**
 * Embedded Monaco Coding Workspace for Live Technical Interviews
 * Normalizes both structured DSA problem objects and session question items.
 */
export const InterviewCodingPanel = ({ problem, onCodeSubmitted }) => {
  const { isDark } = useTheme();
  const [language, setLanguage] = useState('javascript');

  // Normalize incoming problem properties cleanly across dataset formats
  const normalizedProblem = useMemo(() => {
    const description = problem?.description || problem?.question || 'Implement your solution in the code editor.';
    const hints =
      Array.isArray(problem?.hints) && problem.hints.length > 0
        ? problem.hints
        : problem?.hint
        ? [problem.hint]
        : [];
    const starterMap =
      typeof problem?.starterCode === 'object' && problem.starterCode !== null
        ? { ...DEFAULT_TEMPLATES, ...problem.starterCode }
        : {
            ...DEFAULT_TEMPLATES,
            javascript: problem?.codeStarter || DEFAULT_TEMPLATES.javascript,
          };

    return {
      id: problem?.id || problem?.questionId || problem?.title || 'coding_task',
      title: problem?.title || 'Coding Workspace',
      category: problem?.category || problem?.topic || 'Algorithms & Data Structures',
      difficulty: problem?.difficulty || 'Medium',
      description,
      examples: Array.isArray(problem?.examples) ? problem.examples : [],
      hints,
      starterMap,
    };
  }, [problem]);

  const [code, setCode] = useState(normalizedProblem.starterMap.javascript);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState(null);
  const [activeHintIndex, setActiveHintIndex] = useState(-1);
  const [activeTab, setActiveTab] = useState('problem'); // 'problem' | 'results'
  const [submittedNotice, setSubmittedNotice] = useState(false);

  // Sync editor state whenever the active question changes
  useEffect(() => {
    setCode(normalizedProblem.starterMap[language] || DEFAULT_TEMPLATES[language]);
    setEvaluationResult(null);
    setActiveHintIndex(-1);
    setActiveTab('problem');
    setSubmittedNotice(false);
  }, [normalizedProblem.id]);

  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    setCode(normalizedProblem.starterMap[newLang] || DEFAULT_TEMPLATES[newLang]);
  };

  const handleResetCode = () => {
    setCode(normalizedProblem.starterMap[language] || DEFAULT_TEMPLATES[language]);
  };

  const handleRequestHint = () => {
    if (activeHintIndex < normalizedProblem.hints.length - 1) {
      setActiveHintIndex((prev) => prev + 1);
    }
  };

  const handleRunCode = async () => {
    try {
      setIsRunning(true);
      setActiveTab('results');
      const result = await interviewService.evaluateCode({
        problem,
        code,
        language,
      });
      setEvaluationResult(result);
    } catch (err) {
      console.error('Run code error:', err);
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmitSolution = async () => {
    try {
      setIsSubmitting(true);
      setActiveTab('results');
      const result = await interviewService.evaluateCode({
        problem,
        code,
        language,
      });
      setEvaluationResult(result);
      setSubmittedNotice(true);
      if (onCodeSubmitted) {
        onCodeSubmitted({
          problemTitle: normalizedProblem.title,
          code,
          language,
          evaluation: result,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.error('Submit solution error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 h-full gap-4 font-sans">
      {/* Left Column: Problem Statement & Hints */}
      <div className="lg:col-span-5 flex flex-col h-full max-h-[460px] overflow-hidden border border-slate-200 dark:border-white/[0.08] rounded-xl bg-white dark:bg-[#0B0F17]">
        {/* Tab Header */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 dark:border-white/[0.06] bg-slate-50/70 dark:bg-white/[0.02] shrink-0">
          <div role="tablist" className="flex items-center gap-1">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'problem'}
              onClick={() => setActiveTab('problem')}
              className={cn(
                'text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer',
                activeTab === 'problem'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              Problem
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'results'}
              onClick={() => setActiveTab('results')}
              className={cn(
                'text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5',
                activeTab === 'results'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Output</span>
            </button>
          </div>

          <span className="text-[11px] font-medium px-2 py-0.5 border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] rounded-md text-slate-600 dark:text-slate-300">
            {normalizedProblem.difficulty}
          </span>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs leading-relaxed">
          {activeTab === 'problem' ? (
            <>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
                  {normalizedProblem.title}
                </h3>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono block">
                  {normalizedProblem.category}
                </span>
              </div>

              <div className="whitespace-pre-line text-slate-700 dark:text-slate-300">
                {normalizedProblem.description}
              </div>

              {normalizedProblem.examples.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                  <span className="font-semibold text-slate-900 dark:text-white block">Examples:</span>
                  {normalizedProblem.examples.map((ex, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-lg bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/[0.06] space-y-1 font-mono text-[11px]"
                    >
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white">Input: </span>
                        <span className="text-slate-700 dark:text-slate-300">{ex.input}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white">Output: </span>
                        <span className="text-slate-700 dark:text-slate-300">{ex.output}</span>
                      </div>
                      {ex.explanation && (
                        <div className="text-slate-600 dark:text-slate-400 font-sans text-[11px] pt-0.5">
                          {ex.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {normalizedProblem.hints.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Lightbulb className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                      <span>Hints</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleRequestHint}
                      disabled={activeHintIndex >= normalizedProblem.hints.length - 1}
                      className="text-[11px] px-2.5 py-1 rounded-md border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.05] transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      {activeHintIndex === -1 ? 'Show Hint' : 'Next Hint'}
                    </button>
                  </div>

                  {activeHintIndex >= 0 && (
                    <div className="space-y-1.5">
                      {normalizedProblem.hints.slice(0, activeHintIndex + 1).map((hint, i) => (
                        <div
                          key={i}
                          className="p-3 rounded-lg bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/30 text-slate-700 dark:text-slate-300 text-[11px]"
                        >
                          {hint}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3">
              {submittedNotice && (
                <div className="p-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-800/40 text-indigo-700 dark:text-indigo-300 text-[11px] font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Code saved to your interview answer record.</span>
                </div>
              )}

              {!evaluationResult ? (
                <div className="text-center py-8 space-y-1.5 text-slate-500 dark:text-slate-400">
                  <Terminal className="w-6 h-6 mx-auto text-slate-400" aria-hidden="true" />
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    No test runs executed yet
                  </p>
                  <p className="text-[11px]">
                    Click Run Code to verify syntax and sample checks, or Submit to attach this code to your answer.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div
                    className={cn(
                      'p-3.5 rounded-xl border flex items-center justify-between',
                      evaluationResult.passed
                        ? 'border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300'
                        : 'border-rose-200 dark:border-rose-800/40 bg-rose-50/60 dark:bg-rose-950/20 text-rose-800 dark:text-rose-300'
                    )}
                  >
                    <div className="flex items-center gap-2">
                      {evaluationResult.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                      )}
                      <div>
                        <span className="font-semibold text-xs block">
                          {evaluationResult.passed ? 'Checks Passed' : 'Checks Need Attention'}
                        </span>
                        <span className="text-[11px] opacity-85 font-mono">
                          {evaluationResult.testsPassed || 0} / {evaluationResult.totalTests || 3} cases
                        </span>
                      </div>
                    </div>
                  </div>

                  {evaluationResult.feedback && (
                    <div className="p-3 rounded-lg border border-slate-200 dark:border-white/[0.06] bg-slate-50 dark:bg-white/[0.02] text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                      {evaluationResult.feedback}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Monaco Editor */}
      <div className="lg:col-span-7 flex flex-col h-full border border-slate-200 dark:border-white/[0.08] rounded-xl bg-white dark:bg-[#0B0F17] overflow-hidden">
        {/* Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-slate-100 dark:border-white/[0.06] bg-slate-50/70 dark:bg-white/[0.02] shrink-0">
          <div className="flex items-center gap-2">
            <label htmlFor="coding-lang-select" className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Language
            </label>
            <select
              id="coding-lang-select"
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="text-xs py-1.5 px-2.5 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#0B0F17] text-slate-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
            >
              <option value="javascript">JavaScript</option>
              <option value="python">Python 3</option>
              <option value="cpp">C++ 20</option>
              <option value="java">Java 17</option>
            </select>

            <button
              type="button"
              onClick={handleResetCode}
              title="Reset starter template"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isRunning || isSubmitting}
              onClick={handleRunCode}
              className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.08] font-medium transition-colors disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5"
            >
              <Play className="w-3 h-3 fill-current" aria-hidden="true" />
              <span>{isRunning ? 'Running...' : 'Run Code'}</span>
            </button>
            <button
              type="button"
              disabled={isRunning || isSubmitting}
              onClick={handleSubmitSolution}
              className="text-xs px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition-colors disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
            >
              <Send className="w-3 h-3" aria-hidden="true" />
              <span>{isSubmitting ? 'Saving...' : 'Submit Code'}</span>
            </button>
          </div>
        </div>

        {/* Monaco Editor */}
        <div className="flex-1 min-h-[380px]">
          <Editor
            height="380px"
            language={language}
            value={code}
            onChange={(val) => setCode(val || '')}
            theme={isDark ? 'vs-dark' : 'light'}
            options={{
              minimap: { enabled: false },
              fontSize: 13,
              fontFamily: "'Fira Code', monospace",
              scrollBeyondLastLine: false,
              automaticLayout: true,
              tabSize: 2,
              padding: { top: 12 },
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default InterviewCodingPanel;
