import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Code2,
  BrainCircuit,
  CheckCircle2,
  Layers,
  Sparkles,
  Play,
  Filter,
  BookOpen,
  HelpCircle,
  AlertTriangle,
  Lightbulb,
  Copy,
  Check,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import { useInterviewStore } from '../../stores/useInterviewStore';
import { interviewService } from '../../services/interviewService';
import { cn } from '../../utils/cn';

// Canonical Filter Roles
const FILTER_ROLES = [
  { id: 'all', label: 'All Roles' },
  { id: 'Software Engineer', label: 'Software Engineer' },
  { id: 'Java Developer', label: 'Java Developer' },
  { id: 'Python Developer', label: 'Python Developer' },
  { id: 'Frontend Developer', label: 'Frontend Developer' },
  { id: 'Backend Developer', label: 'Backend Developer' },
  { id: 'Full Stack Developer', label: 'Full Stack Developer' },
  { id: 'System Architect', label: 'System Architect' },
  { id: 'DevOps & Cloud Engineer', label: 'DevOps & Cloud' },
  { id: 'Project Manager / Scrum Master', label: 'Project Manager / Scrum' },
  { id: 'HR & Leadership', label: 'HR & Behavioral' },
  { id: 'Data Engineer / Analyst', label: 'Data Engineer / SQL' },
  { id: 'QA & Test Engineer', label: 'QA & Testing' },
];

// Canonical Programming Languages & Stacks
const FILTER_LANGUAGES = [
  { id: 'all', label: 'All Stacks' },
  { id: 'Java', label: 'Java' },
  { id: 'Python', label: 'Python' },
  { id: 'JavaScript', label: 'JavaScript' },
  { id: 'TypeScript', label: 'TypeScript' },
  { id: 'React', label: 'React' },
  { id: 'SQL & Databases', label: 'SQL & DB' },
  { id: 'C++', label: 'C++' },
  { id: 'C', label: 'C' },
  { id: 'Go', label: 'Go' },
  { id: 'System Architecture', label: 'System Design' },
  { id: 'DevOps & Cloud', label: 'DevOps' },
  { id: 'Data Structures & Algorithms', label: 'DSA' },
  { id: 'Agile & Management', label: 'Agile' },
  { id: 'Behavioral & STAR', label: 'STAR / HR' },
];

// Interview Rounds
const FILTER_ROUNDS = [
  { id: 'all', label: 'All Rounds' },
  { id: '1', label: 'Round 1: Foundations' },
  { id: '2', label: 'Round 2: Advanced Core' },
  { id: '3', label: 'Round 3: System Design' },
  { id: '4', label: 'Round 4: Project Deep Dive' },
  { id: '5', label: 'Round 5: HR & Behavioral' },
  { id: '6', label: 'Round 6: Project Mgmt' },
];

export const MockInterviewQuestionSlides = () => {
  const { config, updateConfig, setStage, startInterviewSession } = useInterviewStore();

  const [selectedRole, setSelectedRole] = useState('all');
  const [selectedLanguage, setSelectedLanguage] = useState('all');
  const [selectedRound, setSelectedRound] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');

  const [questions, setQuestions] = useState([]);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(13901);
  const [activeTab, setActiveTab] = useState('expected'); // 'expected' | 'rubric' | 'followup' | 'explanation'
  const [copied, setCopied] = useState(false);

  // Fetch questions from bank based on current filters
  const fetchQuestions = useCallback(async () => {
    try {
      setIsLoading(true);
      const params = {
        limit: 100,
        page: 1,
      };
      if (selectedRole !== 'all') params.role = selectedRole;
      if (selectedLanguage !== 'all') params.language = selectedLanguage;
      if (selectedRound !== 'all') params.round = selectedRound;
      if (selectedDifficulty !== 'all') params.difficulty = selectedDifficulty;

      const res = await interviewService.getQuestionsBank(params);
      if (res?.data?.questions && res.data.questions.length > 0) {
        setQuestions(res.data.questions);
        setTotalCount(res.data.total || res.data.questions.length);
        setCurrentSlideIndex(0);
      } else {
        // Fallback curated questions if offline or zero matches
        setQuestions(getCuratedSlideFallback(selectedRole, selectedLanguage));
        setTotalCount(getCuratedSlideFallback(selectedRole, selectedLanguage).length);
        setCurrentSlideIndex(0);
      }
    } catch (err) {
      console.warn('Error fetching question slides, using fallback:', err);
      setQuestions(getCuratedSlideFallback(selectedRole, selectedLanguage));
      setCurrentSlideIndex(0);
    } finally {
      setIsLoading(false);
    }
  }, [selectedRole, selectedLanguage, selectedRound, selectedDifficulty]);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  const currentQuestion = useMemo(() => {
    return questions[currentSlideIndex] || questions[0] || null;
  }, [questions, currentSlideIndex]);

  const handleNextSlide = () => {
    if (questions.length === 0) return;
    setCurrentSlideIndex((prev) => (prev + 1) % questions.length);
    setActiveTab('expected');
  };

  const handlePrevSlide = () => {
    if (questions.length === 0) return;
    setCurrentSlideIndex((prev) => (prev - 1 + questions.length) % questions.length);
    setActiveTab('expected');
  };

  const handleCopyQuestion = () => {
    if (!currentQuestion) return;
    navigator.clipboard.writeText(currentQuestion.question);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePracticeInRoom = () => {
    if (!currentQuestion) return;
    // Map selected question into active interview configuration
    updateConfig({
      role: currentQuestion.roleSlug || 'software-engineer',
      roleTitle: currentQuestion.role || 'Software Engineer',
      technology: currentQuestion.programmingLanguage || currentQuestion.technology || 'Java',
      difficulty: currentQuestion.difficulty || 'Medium',
      jobDescription: `Target question focus: ${currentQuestion.question}`,
    });
    setStage('device-check');
  };

  const getDifficultyBadge = (diff = '') => {
    const d = diff.toLowerCase();
    if (d.includes('easy') || d.includes('basic')) {
      return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
    }
    if (d.includes('advanced') || d.includes('hard')) {
      return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20';
    }
    return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20';
  };

  return (
    <div className="rounded-2xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-5 sm:p-7 space-y-6 shadow-sm">
      {/* 1. Header Bar with stats and slide indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#DCE3EE] dark:border-[#303C50]">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <BrainCircuit className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Mock Interview Question Slides & Bank
            </h2>
            <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              13,901 Curated Questions
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-[#B4BFD6] mt-1">
            Questions classified and sorted by <strong className="text-slate-700 dark:text-[#A8B5CA]">Engineering Role</strong> and <strong className="text-slate-700 dark:text-[#A8B5CA]">Programming Language</strong> across Rounds 1 to 6.
          </p>
        </div>

        {/* Slide Counter & Arrows */}
        <div className="flex items-center gap-3 self-end sm:self-auto">
          <span className="text-xs font-mono font-bold text-slate-600 dark:text-[#B4BFD6]">
            Slide <span className="text-emerald-600 dark:text-emerald-400">{questions.length > 0 ? currentSlideIndex + 1 : 0}</span> of {questions.length}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrevSlide}
              disabled={questions.length <= 1}
              className="p-2 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-[#F5F7FB] dark:bg-[#0E1422] hover:bg-slate-100 dark:hover:bg-[#222E45] disabled:opacity-40 text-slate-700 dark:text-[#A8B5CA] transition-colors cursor-pointer"
              title="Previous Question Slide"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNextSlide}
              disabled={questions.length <= 1}
              className="p-2 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-[#F5F7FB] dark:bg-[#0E1422] hover:bg-slate-100 dark:hover:bg-[#222E45] disabled:opacity-40 text-slate-700 dark:text-[#A8B5CA] transition-colors cursor-pointer"
              title="Next Question Slide"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Interactive Filters (Role, Programming Language, Round, Difficulty) */}
      <div className="space-y-3">
        {/* Role Filter Tabs */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#B4BFD6] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-emerald-500" />
              <span>Target Role Classification</span>
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              {selectedRole === 'all' ? 'Showing all engineering roles' : selectedRole}
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin">
            {FILTER_ROLES.map((r) => {
              const active = selectedRole === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedRole(r.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer',
                    active
                      ? 'bg-emerald-500 text-slate-950 font-bold shadow-xs'
                      : 'border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/70 dark:bg-[#0E1422] text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Programming Language / Tech Stack Filter Tabs */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#B4BFD6] flex items-center gap-1.5">
              <Code2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>Programming Language & Stack</span>
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              {selectedLanguage === 'all' ? 'All Languages & Stacks' : selectedLanguage}
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin">
            {FILTER_LANGUAGES.map((l) => {
              const active = selectedLanguage === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setSelectedLanguage(l.id)}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer',
                    active
                      ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40 font-bold'
                      : 'border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#0E1422] text-slate-600 dark:text-[#B4BFD6] hover:border-slate-300 dark:hover:border-slate-700'
                  )}
                >
                  {l.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Round & Difficulty Selectors */}
        <div className="flex items-center gap-3 pt-1 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-[#B4BFD6] font-medium">Round:</span>
            <select
              value={selectedRound}
              onChange={(e) => setSelectedRound(e.target.value)}
              className="text-xs py-1 px-2.5 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-[#F5F7FB] dark:bg-[#0E1422] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-emerald-500"
            >
              {FILTER_ROUNDS.map((rnd) => (
                <option key={rnd.id} value={rnd.id}>
                  {rnd.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-[#B4BFD6] font-medium">Difficulty:</span>
            <select
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              className="text-xs py-1 px-2.5 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-[#F5F7FB] dark:bg-[#0E1422] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-emerald-500"
            >
              <option value="all">All Difficulties</option>
              <option value="Basic">Basic / Easy</option>
              <option value="Intermediate">Intermediate / Medium</option>
              <option value="Advanced">Advanced / Hard</option>
            </select>
          </div>

          {(selectedRole !== 'all' || selectedLanguage !== 'all' || selectedRound !== 'all' || selectedDifficulty !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSelectedRole('all');
                setSelectedLanguage('all');
                setSelectedRound('all');
                setSelectedDifficulty('all');
              }}
              className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer ml-auto"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      </div>

      {/* 3. The Active Question Slide */}
      {isLoading ? (
        <div className="p-12 text-center border border-dashed border-[#DCE3EE] dark:border-[#303C50] rounded-2xl">
          <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">Loading categorized questions from database...</p>
        </div>
      ) : currentQuestion ? (
        <div className="relative rounded-2xl border-2 border-emerald-500/25 bg-gradient-to-b from-emerald-500/[0.03] to-transparent dark:from-emerald-500/[0.06] p-5 sm:p-7 space-y-5 transition-all">
          {/* Metadata badges row */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-md bg-slate-900 text-white dark:bg-white dark:text-slate-950">
                {currentQuestion.roundName || `Round ${currentQuestion.roundOrder || 1}`}
              </span>

              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                {currentQuestion.role}
              </span>

              <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 flex items-center gap-1">
                <Code2 className="w-3 h-3" />
                {currentQuestion.programmingLanguage || currentQuestion.technology}
              </span>

              <span className={cn('text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md border', getDifficultyBadge(currentQuestion.difficulty))}>
                {currentQuestion.difficulty || 'Intermediate'}
              </span>

              <span className="text-[10px] font-mono text-slate-400 dark:text-[#77869D]">
                ID: {currentQuestion.questionId}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCopyQuestion}
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 transition-colors cursor-pointer px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-[#222E45]"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          {/* Primary Question Text */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#B4BFD6] block font-mono">
              Question #{currentSlideIndex + 1}
            </span>
            <h3 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
              {currentQuestion.question}
            </h3>
            {currentQuestion.topic && (
              <span className="text-xs text-slate-500 dark:text-[#B4BFD6] block">
                Topic Domain: <span className="font-semibold text-slate-700 dark:text-[#A8B5CA]">{currentQuestion.topic}</span>
              </span>
            )}
          </div>

          {/* Slide Content Segmented Tabs */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0E1422] border border-[#DCE3EE] dark:border-[#303C50] overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab('expected')}
                className={cn(
                  'px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5',
                  activeTab === 'expected'
                    ? 'bg-white dark:bg-[#161D2E] text-slate-950 dark:text-[#F8FAFC] shadow-xs font-bold'
                    : 'text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>Expected Answer</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('rubric')}
                className={cn(
                  'px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5',
                  activeTab === 'rubric'
                    ? 'bg-white dark:bg-[#161D2E] text-slate-950 dark:text-[#F8FAFC] shadow-xs font-bold'
                    : 'text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                <span>Evaluation Rubric</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('followup')}
                className={cn(
                  'px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5',
                  activeTab === 'followup'
                    ? 'bg-white dark:bg-[#161D2E] text-slate-950 dark:text-[#F8FAFC] shadow-xs font-bold'
                    : 'text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <HelpCircle className="w-3.5 h-3.5 text-blue-500" />
                <span>Adaptive Follow-Ups</span>
              </button>

              {currentQuestion.detailedExplanation && (
                <button
                  type="button"
                  onClick={() => setActiveTab('explanation')}
                  className={cn(
                    'px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5',
                    activeTab === 'explanation'
                      ? 'bg-white dark:bg-[#161D2E] text-slate-950 dark:text-[#F8FAFC] shadow-xs font-bold'
                      : 'text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  <BookOpen className="w-3.5 h-3.5 text-purple-500" />
                  <span>Deep Explanation</span>
                </button>
              )}
            </div>

            {/* Tab Body */}
            <div className="rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white/70 dark:bg-[#0E1422]/70 p-4">
              {activeTab === 'expected' && (
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block font-mono">
                    Model Benchmark Solution
                  </span>
                  <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                    {currentQuestion.expectedAnswer || 'No benchmark answer recorded.'}
                  </p>
                </div>
              )}

              {activeTab === 'rubric' && (
                <div className="space-y-2.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 block font-mono">
                    Interviewer Scoring Rubric (FAANG Benchmark)
                  </span>
                  <div className="space-y-1.5">
                    {(currentQuestion.evaluationCriteria || [
                      'Technical accuracy, depth, and edge-case handling',
                      'Structured communication and thought process',
                      'Awareness of operational trade-offs and complexity',
                    ]).map((pt, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-[#A8B5CA]">
                        <span className="w-4 h-4 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{pt}</span>
                      </div>
                    ))}
                  </div>

                  {currentQuestion.commonMistakes && currentQuestion.commonMistakes.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-[#DCE3EE] dark:border-[#303C50] space-y-1">
                      <span className="text-[11px] font-bold text-rose-500 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        Common Pitfalls to Avoid:
                      </span>
                      {currentQuestion.commonMistakes.map((m, i) => (
                        <p key={i} className="text-[11px] text-slate-500 dark:text-[#B4BFD6] pl-4">
                          • {m}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'followup' && (
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 block font-mono">
                    Dynamic Adaptive Follow-Up Probes
                  </span>
                  <div className="space-y-2">
                    {(currentQuestion.followUpQuestions || [
                      'Can you elaborate on edge cases and failure modes?',
                      'How does this approach scale under high load?',
                    ]).map((f, idx) => (
                      <div key={idx} className="p-2.5 rounded-lg border border-blue-500/20 bg-blue-500/[0.04] text-xs text-slate-800 dark:text-slate-200 flex items-start gap-2">
                        <span className="text-blue-500 font-bold font-mono">Q{idx + 1}:</span>
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'explanation' && (
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 block font-mono">
                    Detailed Architectural Context
                  </span>
                  <p className="text-xs text-slate-700 dark:text-[#A8B5CA] leading-relaxed whitespace-pre-line">
                    {currentQuestion.detailedExplanation || currentQuestion.expectedAnswer}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Action Row */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-[#DCE3EE] dark:border-[#303C50]">
            {/* Quick slide progress indicator */}
            <div className="flex-1 max-w-xs h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-200"
                style={{
                  width: `${Math.round(((currentSlideIndex + 1) / questions.length) * 100)}%`,
                }}
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevSlide}
                className="px-3.5 py-2 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#0E1422] text-xs font-semibold text-slate-700 dark:text-[#A8B5CA] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev Slide</span>
              </button>

              <button
                type="button"
                onClick={handleNextSlide}
                className="px-3.5 py-2 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#0E1422] text-xs font-semibold text-slate-700 dark:text-[#A8B5CA] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <span>Next Slide</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handlePracticeInRoom}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Practice In Live Room</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-8 text-center border border-dashed border-[#DCE3EE] dark:border-[#303C50] rounded-2xl space-y-2">
          <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
            No questions matched the active filters for <strong>{selectedRole}</strong> with stack <strong>{selectedLanguage}</strong>.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedRole('all');
              setSelectedLanguage('all');
              setSelectedRound('all');
              setSelectedDifficulty('all');
            }}
            className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
          >
            Clear all filters to view all 13,901 questions
          </button>
        </div>
      )}
    </div>
  );
};

// Fallback curated questions for offline resilience
function getCuratedSlideFallback(role = 'all', lang = 'all') {
  return [
    {
      questionId: 'SV-TR1-COMM-00001',
      roundName: 'Technical Round 1 - Common Foundations',
      roundOrder: 1,
      role: role !== 'all' ? role : 'Software Engineer',
      roleSlug: 'software-engineer',
      programmingLanguage: lang !== 'all' ? lang : 'Java',
      difficulty: 'Basic',
      question: 'What are the four core pillars of Object-Oriented Programming (OOP) and how do they interact in large production systems?',
      expectedAnswer: 'Encapsulation, Abstraction, Inheritance, and Polymorphism. Encapsulation protects state; abstraction hides complexity; inheritance fosters reuse; and polymorphism enables dynamic dispatch.',
      detailedExplanation: 'In high-scale software, encapsulation prevents concurrent mutation bugs. Abstraction allows swapping implementations (e.g. database adapters) without affecting caller services.',
      evaluationCriteria: [
        'Clear conceptual definitions of all 4 pillars',
        'Practical real-world code architectural example for each',
        'Comparison of abstract classes vs interfaces in polymorphism',
      ],
      followUpQuestions: [
        'Why is composition often favored over inheritance in modern architecture?',
        'How does polymorphism work under the hood in dynamic vs static dispatch?',
      ],
      commonMistakes: [
        'Confusing abstraction with encapsulation',
        'Failing to give concrete code architecture examples',
      ],
    },
    {
      questionId: 'SV-TR2-00001',
      roundName: 'Technical Round 2 - Advanced Engineering',
      roundOrder: 2,
      role: role !== 'all' ? role : 'Java Developer',
      roleSlug: 'java-developer',
      programmingLanguage: lang !== 'all' ? lang : 'Java',
      difficulty: 'Advanced',
      question: 'How do JVM memory areas (Heap, Metaspace, Stack) operate, and how does Garbage Collection (G1GC / ZGC) minimize stop-the-world pauses?',
      expectedAnswer: 'Heap holds object instances split into Eden, Survivor, and Tenured spaces. Metaspace stores class metadata in native memory. Thread stacks store frame pointers and primitives. G1GC divides heap into equal regions and prioritizes regions with the most garbage.',
      detailedExplanation: 'ZGC uses load barriers and colored pointers to perform concurrent marking and relocation with sub-millisecond pause times regardless of heap size.',
      evaluationCriteria: [
        'Accurate breakdown of Young vs Tenured generations and Metaspace',
        'Explanation of marking, sweeping, and compacting phases',
        'Understanding of GC pause trade-offs and memory fragmentation',
      ],
      followUpQuestions: [
        'What flags would you calibrate to diagnose an OutOfMemoryError: Metaspace?',
        'How does the Java Memory Model guarantee happens-before semantics?',
      ],
      commonMistakes: [
        'Confusing PermGen (removed in Java 8) with Metaspace',
        'Claiming stack memory is collected by the GC',
      ],
    },
    {
      questionId: 'SV-TR3-00001',
      roundName: 'Round 3 - System Design & Distributed Systems',
      roundOrder: 3,
      role: role !== 'all' ? role : 'System Architect',
      roleSlug: 'system-architect',
      programmingLanguage: 'System Architecture',
      difficulty: 'Advanced',
      question: 'How would you architect a distributed rate limiter that handles 500,000 requests per second across multi-region edge gateways?',
      expectedAnswer: 'Use Token Bucket or Sliding Window Counter implemented on distributed Redis clusters or Envoy edge proxies. Mitigate latency using local in-memory token batching with asynchronous sync to Redis via Lua scripts.',
      detailedExplanation: 'To prevent global latency bottlenecks, edge clusters allocate quotas locally from a centralized token coordinator, balancing strict enforcement with high availability.',
      evaluationCriteria: [
        'Clear algorithm comparison: Token Bucket, Leaky Bucket, Sliding Window Log vs Counter',
        'Distributed synchronization strategy and failure mode handling (fail-open vs fail-close)',
        'Redis Lua script atomicity or local batching trade-offs',
      ],
      followUpQuestions: [
        'How do you prevent race conditions when multiple nodes decrement tokens concurrently?',
        'What is your fallback strategy if the centralized Redis cluster becomes partitioned?',
      ],
      commonMistakes: [
        'Proposing naive database increments for 500k RPS',
        'Neglecting network round-trip time across global regions',
      ],
    },
    {
      questionId: 'SV-TR5-00001',
      roundName: 'Round 5 - HR, Managerial & Behavioral (STAR)',
      roundOrder: 5,
      role: role !== 'all' ? role : 'HR & Leadership',
      roleSlug: 'hr-leadership',
      programmingLanguage: 'Behavioral & STAR',
      difficulty: 'Intermediate',
      question: 'Describe a situation where a critical production outage occurred and team members disagreed on the immediate remediation strategy. How did you resolve the deadlock?',
      expectedAnswer: 'Structure the response with STAR: Situation (outage impact), Task (immediate mitigation priority), Action (objective log verification, consensus-building on rollback vs hotfix), and quantifiable Result (restored SLA and blameless postmortem).',
      detailedExplanation: 'Focuses on intellectual humility, reliance on empirical metrics rather than emotional consensus, and structured ownership under pressure.',
      evaluationCriteria: [
        'Strict adherence to STAR structure with measurable outcomes',
        'Demonstration of engineering composure and blameless culture',
        'Continuous improvement through root-cause analysis (5 Whys)',
      ],
      followUpQuestions: [
        'What safeguards or alert runbooks did you put in place to ensure this failure mode never recurs?',
        'How do you balance urgency vs thoroughness during active P0 incidents?',
      ],
      commonMistakes: [
        'Assigning blame to individual engineers',
        'Failing to specify measurable recovery time or preventative fixes',
      ],
    },
  ];
}

export default MockInterviewQuestionSlides;
