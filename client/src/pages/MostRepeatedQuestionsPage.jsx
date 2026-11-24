import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  Clock,
  ShieldCheck,
  Play,
  RotateCcw,
  CheckCircle2,
  Search,
  Building2,
  Flame,
  Eye,
} from 'lucide-react';
import { aptitudeService } from '../services/aptitudeService';
import { useAptitudeStore } from '../stores/useAptitudeStore';
import { LoadingState } from '../components/common/LoadingState';

const CATEGORY_BADGE_STYLES = {
  'Quantitative Aptitude': {
    badge: 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200/70 dark:border-amber-500/25',
    dot: 'bg-amber-500',
  },
  'Logical Reasoning': {
    badge: 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-200/70 dark:border-indigo-500/25',
    dot: 'bg-indigo-500',
  },
  'Verbal Ability': {
    badge: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-500/25',
    dot: 'bg-emerald-500',
  },
  'Verbal': {
    badge: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-500/25',
    dot: 'bg-emerald-500',
  },
  'Mixed': {
    badge: 'bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-200/70 dark:border-purple-500/25',
    dot: 'bg-purple-500',
  },
  'Full Exam Simulation': {
    badge: 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-200/70 dark:border-indigo-500/25',
    dot: 'bg-indigo-500',
  },
  'Coding': {
    badge: 'bg-cyan-50 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-200/70 dark:border-cyan-500/25',
    dot: 'bg-cyan-500',
  },
};

export const MostRepeatedQuestionsPage = () => {
  const navigate = useNavigate();

  const [tests, setTests] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [attemptsMap, setAttemptsMap] = useState({});
  const [loading, setLoading] = useState(true);

  // Selected company: 'tcs' (TCS NQT first) | 'kody' | 'aress' | 'all'
  const [selectedCompany, setSelectedCompany] = useState('tcs');
  const [searchQuery, setSearchQuery] = useState('');

  const { isTestActive, currentTest, setTestResult, resetTestState } = useAptitudeStore();

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [compTests, compDataset, repeatedDataset, attemptsData] = await Promise.all([
          aptitudeService.getPlacementCompanyTests('all'),
          aptitudeService.loadCompanyDataset(),
          aptitudeService.loadRepeatedDataset(),
          aptitudeService.getAllAttemptsMap(),
        ]);

        const seen = new Set();
        const allTestsList = [];
        for (const t of [...(compTests || []), ...(repeatedDataset?.tests || []), ...(compDataset?.tests || [])]) {
          if (t && t.id && !seen.has(t.id)) {
            seen.add(t.id);
            allTestsList.push(t);
          }
        }

        const getTestCompanyLocal = (t) => {
          const id = (t.id || '').toLowerCase();
          const cId = (t.companyId || '').toLowerCase();
          const c = (t.company || t.companyBadge || '').toLowerCase();
          if (cId === 'kody' || c.includes('kody') || id.startsWith('kody-')) return 'kody';
          if (cId === 'aress' || c.includes('aress') || id.startsWith('aress-')) return 'aress';
          if (id.startsWith('tcs-ninja') || id === 'tcs-ninja-test-01') return 'tcs-ninja';
          return 'tcs';
        };

        const tcsNqtTests = allTestsList.filter((t) => getTestCompanyLocal(t) === 'tcs');
        const tcsNinjaTests = allTestsList.filter((t) => getTestCompanyLocal(t) === 'tcs-ninja');
        const kodyTests = allTestsList.filter((t) => getTestCompanyLocal(t) === 'kody');
        const aressTests = allTestsList.filter((t) => getTestCompanyLocal(t) === 'aress');

        const getQCount = (arr) =>
          arr.reduce((sum, t) => sum + (t.totalQuestions || t.questionCount || t.questionIds?.length || 0), 0);

        // Company profiles with real counts (TCS NQT and TCS Ninja separate)
        const compList = [
          {
            id: 'tcs',
            name: 'TCS NQT',
            fullName: 'Tata Consultancy Services',
            badge: 'TCS NQT Practice Series',
            questionCount: getQCount(tcsNqtTests) || 300,
            testCount: tcsNqtTests.length || 20,
          },
          {
            id: 'tcs-ninja',
            name: 'TCS Ninja',
            fullName: 'TCS Ninja Official Assessment',
            badge: 'Official Full Exam Paper',
            questionCount: getQCount(tcsNinjaTests) || 65,
            testCount: tcsNinjaTests.length || 1,
          },
          {
            id: 'kody',
            name: 'Kody',
            fullName: 'Kody Technolab',
            badge: 'Enterprise Mobility & AI',
            questionCount: getQCount(kodyTests) || 25,
            testCount: kodyTests.length || 2,
          },
          {
            id: 'aress',
            name: 'Aress',
            fullName: 'Aress Software',
            badge: 'Global Software Solutions',
            questionCount: getQCount(aressTests) || 34,
            testCount: aressTests.length || 2,
          },
        ];

        setTests(allTestsList);
        setCompanies(compList);
        setAttemptsMap(attemptsData || {});
      } catch (err) {
        console.error('Failed to load company tests data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Helper to determine test company
  const getTestCompany = (t) => {
    const id = (t.id || '').toLowerCase();
    const cId = (t.companyId || '').toLowerCase();
    const c = (t.company || t.companyBadge || '').toLowerCase();
    if (cId === 'kody' || c.includes('kody') || id.startsWith('kody-')) return 'kody';
    if (cId === 'aress' || c.includes('aress') || id.startsWith('aress-')) return 'aress';
    if (id.startsWith('tcs-ninja') || id === 'tcs-ninja-test-01') return 'tcs-ninja';
    return 'tcs';
  };

  // Filtered Tests based on selectedCompany and search query
  const filteredTests = useMemo(() => {
    return tests.filter((t) => {
      // Company filter
      if (selectedCompany !== 'all') {
        if (getTestCompany(t) !== selectedCompany) {
          return false;
        }
      }

      // Search Query filter
      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase();
        const matchTitle = (t.title || '').toLowerCase().includes(query);
        const matchCat = (t.categoryBadge || '').toLowerCase().includes(query);
        const matchCompany = (t.companyBadge || t.company || '').toLowerCase().includes(query);
        return matchTitle || matchCat || matchCompany;
      }

      return true;
    });
  }, [tests, selectedCompany, searchQuery]);

  // Dynamic question & test counts per company
  const companyCounts = useMemo(() => {
    const counts = {
      tcs: { t: 0, q: 0 },
      'tcs-ninja': { t: 0, q: 0 },
      kody: { t: 0, q: 0 },
      aress: { t: 0, q: 0 },
      all: { t: tests.length, q: 0 },
    };
    tests.forEach((t) => {
      const comp = getTestCompany(t);
      const q = t.totalQuestions || t.questionCount || t.questionIds?.length || 15;
      if (counts[comp]) {
        counts[comp].t++;
        counts[comp].q += q;
      }
      counts.all.q += q;
    });
    return counts;
  }, [tests]);

  // Overall completion statistics across all tests
  const stats = useMemo(() => {
    let completedCount = 0;
    let totalScore = 0;
    let scoredAttempts = 0;
    let totalQuestions = 0;

    tests.forEach((t) => {
      totalQuestions += (t.totalQuestions || t.questionCount || t.questionIds?.length || 15);
      const attempts = attemptsMap[t.id];
      if (attempts && attempts.length > 0) {
        completedCount++;
        totalScore += attempts[0].score || 0;
        scoredAttempts++;
      }
    });

    const avgScore = scoredAttempts > 0 ? Math.round((totalScore / (scoredAttempts * 15)) * 100) : 0;
    return {
      totalTests: tests.length || 25,
      totalQuestions: totalQuestions || 424,
      completed: completedCount,
      avgScore,
    };
  }, [tests, attemptsMap]);

  const handleStartTest = (testId) => {
    resetTestState();
    navigate(`/app/placement/aptitude/test/${testId}`);
  };

  const handleContinueTest = (testId) => {
    navigate(`/app/placement/aptitude/test/${testId}`);
  };

  const handleViewResult = (test, latestAttempt) => {
    setTestResult(latestAttempt);
    navigate(`/app/placement/aptitude/test/${test.id}`);
  };

  const selectedCompanyObj = companies.find((c) => c.id === selectedCompany);

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-200 max-w-7xl mx-auto">
      {/* 1. Header Hero Banner — Follows WelcomeBanner.jsx layout */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1C2436] bg-white dark:bg-[#111622] p-5 sm:p-6 shadow-xs relative overflow-hidden">
        <div className="relative z-10 space-y-4">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-2 text-xs">
            <Link
              to="/app/placement/aptitude"
              className="text-slate-500 dark:text-[#8B949E] hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 font-medium transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Aptitude Practice</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-[#8B949E]" />
            <span className="text-slate-900 dark:text-white font-semibold">Most Repeated Company Questions</span>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-medium bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                <Flame className="w-3.5 h-3.5 text-indigo-500" />
                <span>Placement Assessment Tests • TCS Ninja & Company Drives</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Most Repeated Company Questions
              </h1>
              <p className="text-xs text-slate-500 dark:text-[#8B949E] leading-relaxed font-normal">
                Authentic recruitment exam tests curated from top hiring companies (TCS NQT, TCS Ninja, Kody Technolab, Aress Software) with timed assessments, zero negative marking, and instant verified scorecards.
              </p>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-3 gap-3 shrink-0">
              <div className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#0A0D14] border border-slate-200 dark:border-[#1C2436] text-center">
                <span className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white block font-mono">
                  {stats.totalTests}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-[#8B949E] font-medium">Tests</span>
              </div>
              <div className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#0A0D14] border border-slate-200 dark:border-[#1C2436] text-center">
                <span className="text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400 block font-mono">
                  {stats.completed} / {stats.totalTests}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-[#8B949E] font-medium">Completed</span>
              </div>
              <div className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#0A0D14] border border-slate-200 dark:border-[#1C2436] text-center">
                <span className="text-xl sm:text-2xl font-bold text-indigo-600 dark:text-indigo-400 block font-mono">
                  {stats.avgScore}%
                </span>
                <span className="text-[11px] text-slate-500 dark:text-[#8B949E] font-medium">Avg Score</span>
              </div>
            </div>
          </div>

          {/* Guidelines Strip */}
          <div className="mt-4 pt-4 border-t border-slate-200/60 dark:border-[#1C2436] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-600 dark:text-[#8B949E]">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-500 shrink-0" />
              <span>Timed Simulations • Official Placement Exam</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Zero Negative Marking • Instant Scorecard</span>
            </div>
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-purple-500 shrink-0" />
              <span>Unlimited Retakes • Verified Step-by-Step Solutions</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Company Filter Tabs: Show TCS NQT First, then every uploaded company by name */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Company Tabs Row */}
        <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden py-0.5">
          {/* TCS NQT First */}
          <button
            type="button"
            onClick={() => setSelectedCompany('tcs')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all border cursor-pointer flex items-center gap-1.5 ${
              selectedCompany === 'tcs'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs font-semibold'
                : 'bg-white dark:bg-[#111622] border-slate-200 dark:border-[#1C2436] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <span>TCS NQT</span>
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded leading-none ${
                selectedCompany === 'tcs'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-slate-400'
              }`}
            >
              {companyCounts.tcs.q} Qs • {companyCounts.tcs.t} Tests
            </span>
          </button>

          {/* TCS Ninja */}
          <button
            type="button"
            onClick={() => setSelectedCompany('tcs-ninja')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all border cursor-pointer flex items-center gap-1.5 ${
              selectedCompany === 'tcs-ninja'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs font-semibold'
                : 'bg-white dark:bg-[#111622] border-slate-200 dark:border-[#1C2436] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <span>TCS Ninja</span>
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded leading-none ${
                selectedCompany === 'tcs-ninja'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-slate-400'
              }`}
            >
              {companyCounts['tcs-ninja']?.q || 65} Qs • {companyCounts['tcs-ninja']?.t || 1} Test
            </span>
          </button>

          {/* Uploaded Companies by Name */}
          <button
            type="button"
            onClick={() => setSelectedCompany('kody')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all border cursor-pointer flex items-center gap-1.5 ${
              selectedCompany === 'kody'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs font-semibold'
                : 'bg-white dark:bg-[#111622] border-slate-200 dark:border-[#1C2436] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <span>Kody</span>
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded leading-none ${
                selectedCompany === 'kody'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-slate-400'
              }`}
            >
              {companyCounts.kody.q} Qs • {companyCounts.kody.t} Tests
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedCompany('aress')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all border cursor-pointer flex items-center gap-1.5 ${
              selectedCompany === 'aress'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs font-semibold'
                : 'bg-white dark:bg-[#111622] border-slate-200 dark:border-[#1C2436] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <span>Aress</span>
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded leading-none ${
                selectedCompany === 'aress'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-slate-400'
              }`}
            >
              {companyCounts.aress.q} Qs • {companyCounts.aress.t} Tests
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedCompany('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all border cursor-pointer flex items-center gap-1.5 ${
              selectedCompany === 'all'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs font-semibold'
                : 'bg-white dark:bg-[#111622] border-slate-200 dark:border-[#1C2436] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <span>All Companies</span>
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded leading-none ${
                selectedCompany === 'all'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-slate-400'
              }`}
            >
              {companyCounts.all.q} Qs • {companyCounts.all.t} Tests
            </span>
          </button>
        </div>

        {/* Live Search Input */}
        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search assessment tests..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-white dark:bg-[#111622] border border-slate-200 dark:border-[#1C2436] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
          />
        </div>
      </div>

      {/* 3. Company Assessment Test Cards Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Building2 className="w-5 h-5 text-indigo-500" />
            <span>
              {selectedCompany === 'tcs'
                ? 'TCS NQT Placement Assessment Tests'
                : selectedCompany === 'tcs-ninja'
                ? 'TCS Ninja Official Assessment Test (All 65 Questions in One Test)'
                : selectedCompanyObj
                ? `${selectedCompanyObj.name} Placement Assessment Tests`
                : 'All Placement Assessment Tests'}
            </span>
          </h2>
          <span className="text-xs font-mono text-slate-400 dark:text-slate-500 hidden sm:inline">
            Timed Assessment Simulation
          </span>
        </div>

        {loading ? (
          <LoadingState message="Loading assessment tests..." />
        ) : filteredTests.length === 0 ? (
          <div className="p-12 text-center rounded-2xl border border-dashed border-slate-200/80 dark:border-white/[0.08] bg-white/50 dark:bg-white/[0.02] space-y-3">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              No tests found matching your search.
            </p>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
              >
                Clear Search
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredTests.map((test) => {
              const catBadge = test.categoryBadge || 'Placement Assessment';
              const catStyle = CATEGORY_BADGE_STYLES[catBadge] || CATEGORY_BADGE_STYLES['Full Exam Simulation'];
              const compBadge = test.companyBadge || (test.companyId === 'kody' ? 'Kody' : test.companyId === 'aress' ? 'Aress' : 'TCS Ninja');

              // Completion status logic
              const attempts = attemptsMap[test.id] || [];
              const hasCompleted = attempts.length > 0;
              const latestAttempt = hasCompleted ? attempts[0] : null;
              const isCurrentActive = isTestActive && currentTest?.id === test.id;

              let statusLabel = 'Not Started';
              let statusBadgeClass =
                'bg-slate-100 dark:bg-white/[0.04] text-slate-500 dark:text-slate-400 border-slate-200/80 dark:border-white/[0.08]';

              if (isCurrentActive) {
                statusLabel = 'In Progress';
                statusBadgeClass =
                  'bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-200/80 dark:border-blue-500/30';
              } else if (hasCompleted) {
                const isPassed = Boolean(latestAttempt.passed);
                const maxMarks = test.totalMarks || test.totalQuestions || test.questionCount || 15;
                statusLabel = `Score: ${latestAttempt.score}/${maxMarks} (${latestAttempt.percentage}%)`;
                statusBadgeClass = isPassed
                  ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                  : 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25';
              }

              return (
                <div
                  key={test.id}
                  className="rounded-2xl border border-slate-200 dark:border-[#1C2436] bg-white dark:bg-[#111622] hover:border-indigo-400 dark:hover:border-indigo-500/40 p-5 sm:p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-5 group"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[10px] font-mono font-medium border ${catStyle.badge}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${catStyle.dot}`} />
                        <span>{catBadge}</span>
                      </span>

                      {compBadge && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-slate-50 dark:bg-[#0A0D14] text-slate-600 dark:text-[#8B949E] border border-slate-200 dark:border-[#1C2436]">
                          {compBadge}
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors tracking-tight">
                        {test.title?.toLowerCase().startsWith('tcs') || test.title?.toLowerCase().startsWith('kody') || test.title?.toLowerCase().startsWith('aress')
                          ? test.title
                          : `TCS NQT — ${test.title}`}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-[#8B949E] mt-1.5 line-clamp-2 leading-relaxed">
                        {test.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#8B949E] font-mono pt-1">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {test.totalQuestions || test.questionCount || test.questionIds?.length || 15} Questions
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{test.durationMinutes || 30} Mins</span>
                      </span>
                    </div>

                    <div className="pt-1">
                      <div
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono border w-full justify-center ${statusBadgeClass}`}
                      >
                        {isCurrentActive ? (
                          <>
                            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                            <span>In Progress</span>
                          </>
                        ) : hasCompleted ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span className="truncate">{statusLabel}</span>
                          </>
                        ) : (
                          <span>Not Started</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 dark:border-white/[0.06]">
                    {isCurrentActive ? (
                      <button
                        type="button"
                        onClick={() => handleContinueTest(test.id)}
                        className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-xs hover:scale-[1.01] active:scale-98 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Continue Test</span>
                      </button>
                    ) : hasCompleted ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleViewResult(test, latestAttempt)}
                          className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs hover:scale-[1.01] active:scale-98 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Result</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartTest(test.id)}
                          className="p-2.5 rounded-xl border border-slate-200/80 dark:border-white/[0.1] bg-white dark:bg-[#0C101A] text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-50 dark:hover:bg-white/[0.05] transition-all cursor-pointer"
                          title="Retake Test"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleStartTest(test.id)}
                        className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs hover:scale-[1.01] active:scale-98 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Start Test</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default MostRepeatedQuestionsPage;
