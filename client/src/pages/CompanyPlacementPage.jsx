import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Clock,
  Award,
  ShieldCheck,
  CheckCircle2,
  Play,
  RotateCcw,
  Code2,
  Brain,
  Layers,
  ChevronRight,
  Flame,
  FileText,
  AlertCircle,
} from 'lucide-react';
import { aptitudeService } from '../services/aptitudeService';
import { LoadingState } from '../components/common/LoadingState';

const COMPANY_THEMES = {
  kody: {
    name: 'Kody Technolab',
    badge: 'Enterprise Mobility & AI Development',
    gradient: 'from-purple-600 via-indigo-600 to-blue-600',
    accentBg: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
    iconBg: 'bg-gradient-to-tr from-purple-600 to-indigo-600 text-white',
    description:
      'Premier campus recruitment assessments for Kody Technolab. Features rigorous aptitude & CS technical MCQs, followed by high-impact practical coding problems tested against real-world test cases.',
  },
  aress: {
    name: 'Aress Software',
    badge: 'Global Software Solutions & Digital Transformation',
    gradient: 'from-blue-600 via-cyan-600 to-indigo-600',
    accentBg: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
    iconBg: 'bg-gradient-to-tr from-blue-600 to-cyan-600 text-white',
    description:
      'Standard placement assessments for Aress Software & Technologies. Covers Quantitative Aptitude, Logical Reasoning, and Core Computer Science MCQs with verified step-by-step solutions.',
  },
};

export const CompanyPlacementPage = () => {
  const { companyId } = useParams();
  const navigate = useNavigate();

  const [company, setCompany] = useState(null);
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attemptsMap, setAttemptsMap] = useState({});

  useEffect(() => {
    async function loadCompanyData() {
      try {
        setLoading(true);
        setError(null);

        const comp = await aptitudeService.getPlacementCompanyById(companyId);
        const compTests = await aptitudeService.getPlacementCompanyTests(companyId);

        setCompany(comp);
        setTests(compTests || []);

        // Load attempts for each test
        const attempts = {};
        for (const t of compTests || []) {
          try {
            const res = await aptitudeService.getTestAttempts(t.id);
            if (res?.attempts && res.attempts.length > 0) {
              attempts[t.id] = res.attempts;
            }
          } catch (e) {
            // Ignore attempt load error
          }
        }
        setAttemptsMap(attempts);
      } catch (err) {
        console.error('Failed to load company placement data:', err);
        setError('Failed to load company assessment details. Please try again.');
      } finally {
        setLoading(false);
      }
    }

    loadCompanyData();
  }, [companyId]);

  if (loading) {
    return <LoadingState message="Loading company placement assessments..." />;
  }

  const theme = COMPANY_THEMES[companyId] || {
    name: company?.name || 'Company Placement',
    badge: 'Campus Recruitment Drive',
    gradient: 'from-indigo-600 to-purple-600',
    accentBg: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
    iconBg: 'bg-indigo-600 text-white',
    description: company?.description || 'Company recruitment assessments and practice tests.',
  };

  const totalQuestions = tests.reduce((sum, t) => sum + (t.questionCount || 0), 0);

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-200 max-w-7xl mx-auto">
      {/* 1. Top Navigation Bar */}
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/app/placement/aptitude"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-[#8B949E] dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Aptitude Dashboard</span>
        </Link>

        <span className="text-[11px] font-mono text-slate-400 dark:text-[#77869D]">
          Placement Drive • {theme.name}
        </span>
      </div>

      {/* 2. Company Hero Banner */}
      <div className="rounded-2xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-6 sm:p-7 shadow-xs relative overflow-hidden">
        <div className={`absolute top-0 right-0 w-80 h-80 rounded-full bg-gradient-to-br ${theme.gradient} opacity-5 blur-2xl pointer-events-none`} />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3 max-w-3xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-mono font-bold border ${theme.accentBg}`}>
                <Building2 className="w-3.5 h-3.5" />
                <span>{theme.badge}</span>
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 font-medium">
                Verified Placement Dataset
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              {theme.name} Placement Assessments
            </h1>

            <p className="text-xs text-slate-600 dark:text-[#8B949E] leading-relaxed font-normal">
              {theme.description}
            </p>
          </div>

          {/* Metrics summary */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="px-4 py-3 rounded-xl bg-[#F5F7FB] dark:bg-[#0E1422] border border-[#DCE3EE] dark:border-[#303C50] text-center min-w-[90px]">
              <span className="text-2xl font-bold font-mono text-indigo-600 dark:text-indigo-400 block">
                {tests.length}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-[#8B949E] font-medium uppercase font-mono">
                Tests
              </span>
            </div>
            <div className="px-4 py-3 rounded-xl bg-[#F5F7FB] dark:bg-[#0E1422] border border-[#DCE3EE] dark:border-[#303C50] text-center min-w-[90px]">
              <span className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 block">
                {totalQuestions}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-[#8B949E] font-medium uppercase font-mono">
                Questions
              </span>
            </div>
          </div>
        </div>

        {/* Feature badges */}
        <div className="mt-6 pt-4 border-t border-slate-200/60 dark:border-[#303C50] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-600 dark:text-[#8B949E]">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-500 shrink-0" />
            <span>Timed Placement Simulations</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Real Recruitment Questions</span>
          </div>
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-purple-500 shrink-0" />
            <span>Step-by-Step Verified Solutions</span>
          </div>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 3. Assessments List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-500" />
            <span>Available Assessments ({tests.length})</span>
          </h2>
          <span className="text-xs text-slate-400 dark:text-[#8B949E] font-mono">
            Zero Negative Marking • Instant Scorecard
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {tests.map((test, idx) => {
            const isCoding = test.isCodingTest || test.topicId === 'coding-round';
            const attempts = attemptsMap[test.id] || [];
            const bestAttempt = attempts.length > 0
              ? attempts.reduce((max, a) => (a.percentage > max.percentage ? a : max), attempts[0])
              : null;

            return (
              <div
                key={test.id || idx}
                className="group rounded-2xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] hover:border-indigo-400 dark:hover:border-indigo-500/40 p-5 sm:p-6 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col md:flex-row md:items-center justify-between gap-6"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform ${
                      isCoding
                        ? 'bg-gradient-to-tr from-purple-600 to-indigo-600 text-white'
                        : 'bg-gradient-to-tr from-indigo-600 to-blue-600 text-white'
                    }`}
                  >
                    {isCoding ? <Code2 className="w-6 h-6" /> : <Brain className="w-6 h-6" />}
                  </div>

                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                        {isCoding ? 'Practical Coding Assessment' : 'MCQ Assessment'}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono text-slate-500 dark:text-[#8B949E] border border-[#DCE3EE] dark:border-[#303C50]">
                        {test.difficulty ? `${test.difficulty.toUpperCase()} Level` : 'Standard'}
                      </span>
                      {bestAttempt && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          Best: {bestAttempt.score}/{bestAttempt.totalMarks || test.totalMarks || test.questionCount} ({bestAttempt.percentage}%)
                        </span>
                      )}
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {test.title}
                    </h3>

                    <p className="text-xs text-slate-500 dark:text-[#8B949E] leading-relaxed max-w-2xl font-normal">
                      {test.description ||
                        (isCoding
                          ? 'Algorithmic problems tested on dynamic arrays, two-pointer techniques, greedy optimization, and simulation.'
                          : 'Comprehensive multiple-choice questions curated from recent campus placement rounds.')}
                    </p>

                    <div className="flex items-center gap-4 text-[11px] text-slate-500 dark:text-[#8B949E] font-mono pt-1">
                      <span>{test.questionCount} Questions</span>
                      <span>•</span>
                      <span>{test.durationMinutes || 30} Minutes</span>
                      <span>•</span>
                      <span>{test.totalMarks || test.questionCount} Total Marks</span>
                      <span>•</span>
                      <span>Pass: 70%</span>
                    </div>
                  </div>
                </div>

                {/* Right Action Button */}
                <div className="flex items-center gap-3 shrink-0">
                  {attempts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => navigate(`/app/placement/aptitude/test/${test.id}`)}
                      className="px-3.5 py-2 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] hover:bg-slate-50 dark:hover:bg-[#151C2C] text-xs font-semibold text-slate-700 dark:text-[#A8B5CA] transition-colors cursor-pointer"
                    >
                      View Review
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => navigate(`/app/placement/aptitude/test/${test.id}`)}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{attempts.length > 0 ? 'Retake Test' : 'Start Assessment'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CompanyPlacementPage;
