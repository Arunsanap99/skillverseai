import React, { useState } from 'react';
import Editor from '@monaco-editor/react';
import { Play, Send, Lightbulb, CheckCircle2, XCircle, Code2, Sparkles, Terminal } from 'lucide-react';
import { interviewService } from '../../services/interviewService';
import { useTheme } from '../../hooks/useTheme';
import { cn } from '../../utils/cn';

export const InterviewCodingPanel = ({ problem, onCodeSubmitted }) => {
  const { isDark } = useTheme();
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState(problem?.starterCode?.javascript || '// Write your solution here\nfunction solution() {\n  \n}\n');
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState(null);
  const [activeHintIndex, setActiveHintIndex] = useState(-1);
  const [activeTab, setActiveTab] = useState('problem'); // 'problem' | 'results'

  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    if (problem?.starterCode?.[newLang]) {
      setCode(problem.starterCode[newLang]);
    }
  };

  const handleRequestHint = () => {
    const hints = problem?.hints || [];
    if (activeHintIndex < hints.length - 1) {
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
      if (onCodeSubmitted) {
        onCodeSubmitted({
          problemTitle: problem?.title || 'Coding Problem',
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
    <div className="grid grid-cols-1 lg:grid-cols-12 h-full gap-4 font-sans animate-in fade-in duration-150">
      {/* Left Column: Problem Statement & Hints */}
      <div className="lg:col-span-5 flex flex-col h-full overflow-hidden border border-slate-200/80 dark:border-white/[0.08] rounded-2xl bg-white dark:bg-[#1c2433] shadow-xs">
        {/* Tab Header */}
        <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-100 dark:border-white/[0.06] bg-slate-50 dark:bg-[#101722] flex-shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('problem')}
              className={cn(
                'text-xs font-semibold px-3 py-1 rounded-lg transition-colors cursor-pointer',
                activeTab === 'problem'
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              Description
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('results')}
              className={cn(
                'text-xs font-semibold px-3 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1',
                activeTab === 'results'
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              <Terminal className="w-3 h-3" />
              <span>Results {evaluationResult ? (evaluationResult.passed ? '✓' : '✗') : ''}</span>
            </button>
          </div>

          <span className="text-[10px] font-mono font-bold px-2 py-0.5 border border-emerald-500/30 bg-emerald-500/10 rounded-md text-emerald-700 dark:text-emerald-400">
            {problem?.difficulty || 'Medium'}
          </span>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs leading-relaxed">
          {activeTab === 'problem' ? (
            <>
              <div>
                <h3 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                  {problem?.title || 'Coding Problem'}
                </h3>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  {problem?.category || 'Algorithms'}
                </span>
              </div>

              <div className="space-y-1.5 whitespace-pre-line text-slate-700 dark:text-slate-300">
                {problem?.description}
              </div>

              {/* Examples */}
              {problem?.examples && problem.examples.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                  <span className="font-bold text-slate-900 dark:text-white block">Examples:</span>
                  {problem.examples.map((ex, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-[#101722] border border-slate-200/80 dark:border-white/[0.06] space-y-1 font-mono text-[11px]"
                    >
                      <div>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">Input: </span>
                        <span className="text-slate-800 dark:text-slate-200">{ex.input}</span>
                      </div>
                      <div>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">Output: </span>
                        <span className="text-slate-800 dark:text-slate-200">{ex.output}</span>
                      </div>
                      {ex.explanation && (
                        <div className="text-slate-500 font-sans text-[11px] pt-0.5">
                          Explanation: {ex.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Progressive Hints */}
              <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                    <span>Algorithmic Hints</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleRequestHint}
                    disabled={activeHintIndex >= (problem?.hints?.length || 0) - 1}
                    className="text-[11px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-emerald-500/40 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors disabled:opacity-30 cursor-pointer shadow-2xs"
                  >
                    {activeHintIndex === -1 ? 'Get Hint' : 'Next Hint'}
                  </button>
                </div>

                {activeHintIndex >= 0 && (
                  <div className="space-y-1.5">
                    {problem?.hints?.slice(0, activeHintIndex + 1).map((hint, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-800 dark:text-emerald-300 text-[11px]"
                      >
                        <span className="font-bold mr-1">Hint #{i + 1}:</span>
                        <span>{hint}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Results Tab */
            <div className="space-y-3">
              {!evaluationResult ? (
                <div className="text-center py-8 space-y-1 text-slate-500 dark:text-slate-400">
                  <Terminal className="w-6 h-6 mx-auto text-slate-400" />
                  <p className="text-xs">No testcases executed yet.</p>
                  <p className="text-[11px]">Click &quot;Run Code&quot; below to execute and verify your solution against unit tests.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className={cn(
                    'p-3.5 rounded-xl border flex items-center justify-between',
                    evaluationResult.passed
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                      : 'border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-300'
                  )}>
                    <div className="flex items-center gap-2">
                      {evaluationResult.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                      )}
                      <div>
                        <span className="font-bold text-xs block">
                          {evaluationResult.passed ? 'Solution Passed All Tests' : 'Tests Failed'}
                        </span>
                        <span className="text-[11px] opacity-80 font-mono">
                          Passed {evaluationResult.testsPassed || 0} of {evaluationResult.totalTests || 3} tests
                        </span>
                      </div>
                    </div>
                    {evaluationResult.score !== undefined && (
                      <span className="text-lg font-black font-mono">{evaluationResult.score}/100</span>
                    )}
                  </div>

                  {evaluationResult.feedback && (
                    <div className="p-3 rounded-xl border border-slate-200 dark:border-white/[0.06] bg-slate-50 dark:bg-[#101722] text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                      <span className="font-bold block mb-1 text-slate-900 dark:text-white">Execution Feedback:</span>
                      {evaluationResult.feedback}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Code Editor */}
      <div className="lg:col-span-7 flex flex-col h-full border border-slate-200/80 dark:border-white/[0.08] rounded-2xl bg-white dark:bg-[#1c2433] overflow-hidden shadow-xs">
        {/* Editor Controls Bar */}
        <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-100 dark:border-white/[0.06] bg-slate-50 dark:bg-[#101722] flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Language:</span>
            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="text-xs py-1 px-2.5 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#1c2433] text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 transition-colors shadow-2xs"
            >
              <option value="javascript">JavaScript (ES6)</option>
              <option value="python">Python 3</option>
              <option value="cpp">C++ 20</option>
              <option value="java">Java 17</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isRunning || isSubmitting}
              onClick={handleRunCode}
              className="text-xs px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.04] text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors disabled:opacity-50 cursor-pointer shadow-2xs flex items-center gap-1"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>{isRunning ? 'Running...' : 'Run Code'}</span>
            </button>
            <button
              type="button"
              disabled={isRunning || isSubmitting}
              onClick={handleSubmitSolution}
              className="text-xs px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-all shadow-[0_4px_16px_rgba(16,185,129,0.3)] disabled:opacity-50 cursor-pointer flex items-center gap-1"
            >
              <Send className="w-3 h-3" />
              <span>{isSubmitting ? 'Submitting...' : 'Submit Solution'}</span>
            </button>
          </div>
        </div>

        {/* Monaco Editor with Dynamic Theme */}
        <div className="flex-1 min-h-[380px]">
          <Editor
            height="100%"
            language={language === 'cpp' ? 'cpp' : language}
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
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default InterviewCodingPanel;
