import React, { useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  ArrowRight,
  FileSearch,
  Layers,
  Wand2,
  Check,
  Copy,
  TrendingUp,
  Info,
} from 'lucide-react';
import { useResumeStore } from '../../stores/useResumeStore';
import { evaluateResume } from '../../utils/resumeChecker';
import { matchJobDescription } from '../../utils/jobDescriptionMatcher';
import { requestAiAssistance } from '../../services/resumeAiService';
import { AiReviewModal } from './AiReviewModal';
import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';

export const ResumeCheckWorkspace = () => {
  const { resume, updatePersonalInfo, updateSummary, updateExperience, updateProjects } = useResumeStore();

  const [activeSubTab, setActiveSubTab] = useState('overview'); // 'overview' | 'job-match' | 'ai-assist'
  const [selectedCategory, setSelectedCategory] = useState('all'); // 'all' | 'contact' | 'content' | 'formatting' | 'ats'

  // Job Description Matching state
  const [jdText, setJdText] = useState('');
  const [matchResult, setMatchResult] = useState(null);
  const [isMatching, setIsMatching] = useState(false);

  // AI Assistant Modal state
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiModalData, setAiModalData] = useState({
    actionTitle: '',
    actionType: '',
    originalText: '',
    improvedText: '',
    explanation: '',
    isLoading: false,
    error: null,
    onApply: null,
  });

  // Run deterministic checks
  const evaluation = evaluateResume(resume);
  const { score, passedCount, warningCount, issueCount, checks } = evaluation;

  // Filter checks by category
  const filteredChecks = selectedCategory === 'all'
    ? checks
    : checks.filter((c) => c.category === selectedCategory);

  // Score color grading
  const scoreColor =
    score >= 80 ? 'text-emerald-400' : score >= 60 ? 'text-amber-400' : 'text-rose-400';
  const scoreBg =
    score >= 80 ? 'from-emerald-500 to-emerald-400' : score >= 60 ? 'from-emerald-500 to-amber-400' : 'from-rose-500 to-amber-400';

  // Handle JD Match Action
  const handleRunJdMatch = () => {
    setIsMatching(true);
    setTimeout(() => {
      const res = matchJobDescription(jdText, resume);
      setMatchResult(res);
      setIsMatching(false);
    }, 250);
  };

  // Trigger AI Action
  const handleTriggerAiAction = async (actionType, title, currentText, onApplyCallback) => {
    setAiModalData({
      actionTitle: title,
      actionType,
      originalText: currentText,
      improvedText: '',
      explanation: '',
      isLoading: true,
      error: null,
      onApply: onApplyCallback,
    });
    setIsAiModalOpen(true);

    try {
      const res = await requestAiAssistance({
        actionType,
        currentText,
        context: {
          role: resume.personal?.headline || 'Software Engineer',
          skills: (resume.skills || []).flatMap((c) => c.skills || []),
        },
        jobDescription: jdText || '',
      });

      setAiModalData((prev) => ({
        ...prev,
        isLoading: false,
        improvedText: res.improvedText,
        explanation: res.explanation,
      }));
    } catch (err) {
      setAiModalData((prev) => ({
        ...prev,
        isLoading: false,
        error: err?.message || 'Could not connect to AI assistant. Try again.',
      }));
    }
  };

  return (
    <div className="space-y-4 pb-12 animate-in fade-in duration-200">
      {/* Sub-Tabs Navigation Strip */}
      <div className="flex items-center gap-1 overflow-x-auto p-1 bg-app-input rounded-xl border border-app-border no-scrollbar shadow-xs">
        {[
          { id: 'overview', label: 'Resume Health', icon: ShieldCheck },
          { id: 'job-match', label: 'Job Description Match', icon: FileSearch },
          { id: 'ai-assist', label: 'Optimization', icon: Wand2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                isActive
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow-sm shadow-emerald-500/25'
                  : 'text-app-muted hover:text-app-text hover:bg-white/5'
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* =========================================================================
          VIEW 1: RESUME HEALTH OVERVIEW
          ========================================================================= */}
      {activeSubTab === 'overview' && (
        <div className="space-y-4">
          {/* Score Hero Banner */}
          <div className="rounded-2xl border border-app-border bg-app-card p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center flex-shrink-0">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-app-text">Heuristic Quality & ATS Audit</h3>
                  <p className="text-[11px] text-app-muted leading-relaxed">
                    Automated structural analysis based on Tier-1 recruiter pre-screening standards.
                  </p>
                </div>
              </div>

              <div className="text-right flex-shrink-0">
                <div className="flex items-baseline justify-end gap-1">
                  <span className={`text-3xl font-black font-mono ${scoreColor}`}>
                    {score}
                  </span>
                  <span className="text-xs text-app-muted font-bold">/ 100</span>
                </div>
                <span className="text-[10px] text-app-muted block font-semibold">
                  {score >= 80 ? 'Placement Ready' : score >= 60 ? 'Competitive' : 'Needs Polish'}
                </span>
              </div>
            </div>

            {/* Score Bar */}
            <div className="w-full bg-app-input rounded-full h-2.5 overflow-hidden border border-app-border/40">
              <div
                className={`bg-gradient-to-r ${scoreBg} h-full rounded-full transition-all duration-500`}
                style={{ width: `${score}%` }}
              />
            </div>

            {/* Statistics Counters */}
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="p-2 rounded-xl bg-app-input/50 border border-app-border/40">
                <span className="text-xs font-bold text-emerald-400 block">{passedCount}</span>
                <span className="text-[10px] text-app-muted">Passed Checks</span>
              </div>
              <div className="p-2 rounded-xl bg-app-input/50 border border-app-border/40">
                <span className="text-xs font-bold text-amber-400 block">{warningCount}</span>
                <span className="text-[10px] text-app-muted">Warnings</span>
              </div>
              <div className="p-2 rounded-xl bg-app-input/50 border border-app-border/40">
                <span className="text-xs font-bold text-rose-400 block">{issueCount}</span>
                <span className="text-[10px] text-app-muted">Critical Issues</span>
              </div>
            </div>

            {/* Disclaimer */}
            <div className="flex items-center gap-1.5 text-[10px] text-app-muted pt-1 border-t border-app-border/40">
              <Info className="w-3 h-3 text-emerald-400 flex-shrink-0" />
              <span>
                <strong>Heuristic Estimate:</strong> This score represents an objective structural heuristic evaluation, not a vendor-specific ATS algorithm guarantee.
              </span>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: `All (${checks.length})` },
              { id: 'contact', label: 'Contact Details' },
              { id: 'content', label: 'Content' },
              { id: 'formatting', label: 'Formatting' },
              { id: 'ats', label: 'ATS Checks' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={cn(
                  'px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap',
                  selectedCategory === cat.id
                    ? 'bg-emerald-500/15 text-emerald-400 font-bold border border-emerald-500/30'
                    : 'bg-app-card text-app-muted border border-app-border hover:bg-app-hover hover:text-app-text'
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Checks List */}
          <div className="space-y-2.5">
            {filteredChecks.map((chk, idx) => {
              const isPass = chk.status === 'pass';
              const isWarn = chk.status === 'warn';
              return (
                <div
                  key={idx}
                  className={cn(
                    'p-3.5 rounded-xl border transition-all flex items-start gap-3',
                    isPass
                      ? 'bg-app-card border-app-border/60 text-app-text'
                      : isWarn
                      ? 'bg-amber-500/5 border-amber-500/20 text-app-text'
                      : 'bg-rose-500/5 border-rose-500/20 text-app-text'
                  )}
                >
                  {isPass ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  ) : isWarn ? (
                    <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-app-text">{chk.title}</p>
                      <span
                        className={cn(
                          'text-[9px] uppercase px-1.5 py-0.2 rounded font-bold tracking-wider',
                          isPass
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : isWarn
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        )}
                      >
                        {chk.status}
                      </span>
                    </div>

                    <p className="text-[11px] text-app-muted mt-0.5 leading-relaxed">
                      {chk.description}
                    </p>

                    {chk.recommendation && (
                      <div className="mt-2 pt-2 border-t border-app-border/40 text-[11px] text-emerald-400 flex items-start gap-1">
                        <ArrowRight className="w-3 h-3 flex-shrink-0 mt-0.5 text-emerald-400" />
                        <span>
                          <strong>Recommendation:</strong> {chk.recommendation}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW 2: JOB DESCRIPTION MATCHING
          ========================================================================= */}
      {activeSubTab === 'job-match' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-app-border bg-app-card p-4 sm:p-5 space-y-3.5">
            <div>
              <h3 className="text-xs font-bold text-app-text flex items-center gap-1.5">
                <FileSearch className="w-4 h-4 text-emerald-400" /> Target Job Description Matcher
              </h3>
              <p className="text-[11px] text-app-muted mt-0.5">
                Paste a target job posting from LinkedIn, Indeed, or campus drive to analyze keyword and skill alignment.
              </p>
            </div>

            <textarea
              rows={6}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste job description text here (e.g. 'We are looking for a Software Engineer proficient in React, Node.js, PostgreSQL, Docker...')"
              className="w-full bg-app-input border border-app-border rounded-xl p-3 text-xs text-app-text focus:outline-none focus:border-emerald-500 leading-relaxed resize-y"
            />

            <div className="flex justify-end">
              <Button
                variant="primary"
                size="sm"
                disabled={!jdText.trim() || isMatching}
                onClick={handleRunJdMatch}
                leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
              >
                {isMatching ? 'Analyzing Alignment...' : 'Analyze Alignment'}
              </Button>
            </div>
          </div>

          {/* Analysis Results */}
          {matchResult && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Match Score Card */}
              <div className="rounded-2xl border border-app-border bg-app-card p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-app-text">Target Job Alignment Match</span>
                  <span className="text-xl font-black font-mono text-emerald-400">
                    {matchResult.matchScore}%
                  </span>
                </div>
                <div className="w-full bg-app-input rounded-full h-2 overflow-hidden border border-app-border/40">
                  <div
                    className="bg-gradient-to-r from-emerald-600 to-emerald-400 h-full rounded-full transition-all duration-500"
                    style={{ width: `${matchResult.matchScore}%` }}
                  />
                </div>
                <p className="text-[11px] text-app-muted italic">
                  {matchResult.experienceRelevance}
                </p>
              </div>

              {/* Matching Skills */}
              <div className="rounded-2xl border border-app-border bg-app-card p-4 space-y-2.5">
                <label className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Matching Skills Found in Your Resume ({matchResult.matchingSkills.length})
                </label>
                {matchResult.matchingSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {matchResult.matchingSkills.map((s, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-app-muted">No direct skill matches detected yet.</p>
                )}
              </div>

              {/* Missing Skills */}
              <div className="rounded-2xl border border-app-border bg-app-card p-4 space-y-2.5">
                <label className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" /> High-Priority Keywords in JD Not on Resume ({matchResult.missingSkills.length})
                </label>
                {matchResult.missingSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {matchResult.missingSkills.map((s, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-semibold"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-app-muted">All primary keywords from this JD are already represented.</p>
                )}
              </div>

              {/* Grounded Recommendations */}
              <div className="rounded-2xl border border-app-border bg-app-card p-4 space-y-2.5">
                <label className="text-xs font-bold text-app-text flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> Grounded ATS Alignment Recommendations
                </label>
                <div className="space-y-2 text-[11px] text-app-muted leading-relaxed">
                  {matchResult.suggestedImprovements.map((sug, idx) => (
                    <div key={idx} className="flex items-start gap-2 p-2 rounded-lg bg-app-bg border border-app-border/60">
                      <ArrowRight className="w-3 h-3 flex-shrink-0 mt-0.5 text-emerald-400" />
                      <span>{sug}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          VIEW 3: AI ASSISTANT QUICK ACTIONS
          ========================================================================= */}
      {activeSubTab === 'ai-assist' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 space-y-1">
            <h3 className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
              <Wand2 className="w-4 h-4 text-emerald-400" /> Fact-Grounded Resume Assistant
            </h3>
            <p className="text-[11px] text-app-muted leading-relaxed">
              Enhance phrasing, action verbs, and readability using your actual experience as ground truth. All suggestions require your explicit approval before applying.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* 1. Improve Summary */}
            <div className="p-4 rounded-2xl border border-app-border bg-app-card flex flex-col justify-between space-y-3">
              <div>
                <span className="text-xs font-bold text-app-text block">Improve Professional Summary</span>
                <p className="text-[11px] text-app-muted mt-1 leading-relaxed">
                  Refine your current summary into a high-impact, placement-ready executive profile.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  handleTriggerAiAction(
                    'improve-summary',
                    'Improve Professional Summary',
                    resume.summary || '',
                    (newSummary) => updateSummary(newSummary)
                  )
                }
                leftIcon={<Wand2 className="w-3.5 h-3.5 text-emerald-400" />}
              >
                Optimize Summary
              </Button>
            </div>

            {/* 2. Rewrite Experience Bullets */}
            <div className="p-4 rounded-2xl border border-app-border bg-app-card flex flex-col justify-between space-y-3">
              <div>
                <span className="text-xs font-bold text-app-text block">Rewrite Experience Bullets</span>
                <p className="text-[11px] text-app-muted mt-1 leading-relaxed">
                  Rephrase role duties with strong engineering action verbs and clear structural separation.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const firstExp = (resume.experience || [])[0];
                  const bullets = (firstExp?.responsibilities || []).join('\n');
                  handleTriggerAiAction(
                    'rewrite-experience',
                    'Rewrite Experience Bullets',
                    bullets || 'Worked on backend features and fixed bugs with team.',
                    (improvedText) => {
                      if (firstExp) {
                        const newBullets = improvedText
                          .split('\n')
                          .map((l) => l.replace(/^[•\-\*\s]+/, '').trim())
                          .filter(Boolean);
                        updateExperience(firstExp.id, { responsibilities: newBullets });
                      }
                    }
                  );
                }}
                leftIcon={<Wand2 className="w-3.5 h-3.5 text-emerald-400" />}
              >
                Rewrite Bullets
              </Button>
            </div>

            {/* 3. Polish Grammar & Tone */}
            <div className="p-4 rounded-2xl border border-app-border bg-app-card flex flex-col justify-between space-y-3">
              <div>
                <span className="text-xs font-bold text-app-text block">Correct Grammar & Passive Voice</span>
                <p className="text-[11px] text-app-muted mt-1 leading-relaxed">
                  Proofread resume descriptions for clean active voice and consistent punctuation.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  handleTriggerAiAction(
                    'correct-grammar',
                    'Correct Grammar & Tone',
                    resume.summary || '',
                    (newText) => updateSummary(newText)
                  )
                }
                leftIcon={<Wand2 className="w-3.5 h-3.5 text-emerald-400" />}
              >
                Proofread Resume
              </Button>
            </div>

            {/* 4. Action Verbs Generator */}
            <div className="p-4 rounded-2xl border border-app-border bg-app-card flex flex-col justify-between space-y-3">
              <div>
                <span className="text-xs font-bold text-app-text block">Suggest Engineering Action Verbs</span>
                <p className="text-[11px] text-app-muted mt-1 leading-relaxed">
                  Discover top technical action verbs to replace passive phrases like "worked on" or "helped with".
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  handleTriggerAiAction(
                    'suggest-action-verbs',
                    'Action Verbs Recommendation',
                    (resume.personal?.headline || '') + ' Software Development',
                    null
                  )
                }
                leftIcon={<Wand2 className="w-3.5 h-3.5 text-emerald-400" />}
              >
                View Action Verbs
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* AI Review & Diff Approval Modal */}
      <AiReviewModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        actionTitle={aiModalData.actionTitle}
        originalText={aiModalData.originalText}
        improvedText={aiModalData.improvedText}
        explanation={aiModalData.explanation}
        isLoading={aiModalData.isLoading}
        error={aiModalData.error}
        onApply={aiModalData.onApply}
      />
    </div>
  );
};
