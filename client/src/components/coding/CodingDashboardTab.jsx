import React, { useMemo, useState } from 'react';
import {
  Code2,
  CheckCircle2,
  Calendar,
  Star,
  RotateCcw,
  Flame,
  TrendingUp,
  ArrowRight,
  ExternalLink,
  Target,
  Shuffle,
  Award,
  Compass,
  Sparkles,
  Trophy,
  Layers,
  GitBranch,
  Zap,
} from 'lucide-react';
import { useCodingPlatformStore } from '../../stores/useCodingPlatformStore';
import { QuestionsWorkspaceView } from './QuestionsWorkspaceView';
import { NEETCODE_150_PROBLEMS, BLIND_75_PROBLEMS, NEETCODE_PATTERNS } from '../../data/neetcodeCatalog';
import { cn } from '../../utils/cn';
import { formatLocalDate } from '../../utils/dateUtils';

/**
 * Curated DSA Tracks definition for high-yield preparation
 * Each track features its own distinctive light-colored tint palette for a unique UI view in both light & dark modes.
 */
const CURATED_TRACKS = [
  {
    id: 'blind75',
    title: 'Blind 75 Sheet',
    category: 'Essential',
    desc: 'The iconic 75 problems covering core algorithmic patterns for technical interviews.',
    count: 75,
    icon: Compass,
    accentColor: '#10B981',
    badgeClasses: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
    cardBgClasses: 'bg-white dark:bg-[#11182B] hover:bg-slate-50 dark:hover:bg-[#151E35] border-slate-200/90 dark:border-[#24324E] hover:border-slate-300 dark:hover:border-emerald-500/30',
    iconBoxClasses: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
    titleClasses: 'group-hover:text-emerald-600 dark:group-hover:text-emerald-400',
    bottomLinkClasses: 'border-slate-100 dark:border-[#24324E] text-slate-500 dark:text-[#B4BFD6] group-hover:text-emerald-600 dark:group-hover:text-emerald-400',
    gradient: 'from-emerald-500/10 via-transparent to-transparent',
  },
  {
    id: 'neetcode150',
    title: 'NeetCode 150 Master',
    category: 'Comprehensive',
    desc: 'Structured progression covering Arrays, Two Pointers, Trees, Graphs, and DP.',
    count: 150,
    icon: Layers,
    accentColor: '#6366F1',
    badgeClasses: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25',
    cardBgClasses: 'bg-white dark:bg-[#11182B] hover:bg-slate-50 dark:hover:bg-[#151E35] border-slate-200/90 dark:border-[#24324E] hover:border-slate-300 dark:hover:border-indigo-500/30',
    iconBoxClasses: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20',
    titleClasses: 'group-hover:text-indigo-600 dark:group-hover:text-indigo-400',
    bottomLinkClasses: 'border-slate-100 dark:border-[#24324E] text-slate-500 dark:text-[#B4BFD6] group-hover:text-indigo-600 dark:group-hover:text-indigo-400',
    gradient: 'from-indigo-500/10 via-transparent to-transparent',
  },
  {
    id: 'top100',
    title: 'Top 100 Liked Questions',
    category: 'Community',
    desc: 'The highest-rated interview challenges with complete testcase suites.',
    count: 100,
    icon: Trophy,
    accentColor: '#F59E0B',
    badgeClasses: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25',
    cardBgClasses: 'bg-white dark:bg-[#11182B] hover:bg-slate-50 dark:hover:bg-[#151E35] border-slate-200/90 dark:border-[#24324E] hover:border-slate-300 dark:hover:border-amber-500/30',
    iconBoxClasses: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
    titleClasses: 'group-hover:text-amber-600 dark:group-hover:text-amber-400',
    bottomLinkClasses: 'border-slate-100 dark:border-[#24324E] text-slate-500 dark:text-[#B4BFD6] group-hover:text-amber-600 dark:group-hover:text-amber-400',
    gradient: 'from-amber-500/10 via-transparent to-transparent',
  },
  {
    id: 'faang2026',
    title: 'Campus High-Frequency',
    category: 'Placement',
    desc: 'Most frequently asked coding challenges across top software engineering drives.',
    count: 65,
    icon: Sparkles,
    accentColor: '#8B5CF6',
    badgeClasses: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25',
    cardBgClasses: 'bg-white dark:bg-[#11182B] hover:bg-slate-50 dark:hover:bg-[#151E35] border-slate-200/90 dark:border-[#24324E] hover:border-slate-300 dark:hover:border-purple-500/30',
    iconBoxClasses: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20',
    titleClasses: 'group-hover:text-purple-600 dark:group-hover:text-purple-400',
    bottomLinkClasses: 'border-slate-100 dark:border-[#24324E] text-slate-500 dark:text-[#B4BFD6] group-hover:text-purple-600 dark:group-hover:text-purple-400',
    gradient: 'from-purple-500/10 via-transparent to-transparent',
  },
  {
    id: 'dp_mastery',
    title: 'Dynamic Programming Sprint',
    category: 'Advanced',
    desc: 'Memoization, tabulation, knapsack, LCS, LIS, and grid state transitions.',
    count: 45,
    icon: Zap,
    accentColor: '#06B6D4',
    badgeClasses: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/25',
    cardBgClasses: 'bg-white dark:bg-[#11182B] hover:bg-slate-50 dark:hover:bg-[#151E35] border-slate-200/90 dark:border-[#24324E] hover:border-slate-300 dark:hover:border-cyan-500/30',
    iconBoxClasses: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20',
    titleClasses: 'group-hover:text-cyan-600 dark:group-hover:text-cyan-400',
    bottomLinkClasses: 'border-slate-100 dark:border-[#24324E] text-slate-500 dark:text-[#B4BFD6] group-hover:text-cyan-600 dark:group-hover:text-cyan-400',
    gradient: 'from-cyan-500/10 via-transparent to-transparent',
  },
  {
    id: 'graphs_trees',
    title: 'Graphs & Binary Trees',
    category: 'Algorithms',
    desc: 'BFS, DFS, Dijkstra, Union-Find, topological sort, and tree traversals.',
    count: 55,
    icon: GitBranch,
    accentColor: '#10B981',
    badgeClasses: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
    cardBgClasses: 'bg-white dark:bg-[#11182B] hover:bg-slate-50 dark:hover:bg-[#151E35] border-slate-200/90 dark:border-[#24324E] hover:border-slate-300 dark:hover:border-emerald-500/30',
    iconBoxClasses: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
    titleClasses: 'group-hover:text-emerald-600 dark:group-hover:text-emerald-400',
    bottomLinkClasses: 'border-slate-100 dark:border-[#24324E] text-slate-500 dark:text-[#B4BFD6] group-hover:text-emerald-600 dark:group-hover:text-emerald-400',
    gradient: 'from-emerald-500/10 via-transparent to-transparent',
  },
];

export const CodingDashboardTab = () => {
  const {
    problems = [],
    solvedMap = {},
    attemptingMap = {},
    bookmarkedMap = {},
    setActiveTab,
    setSelectedCompanyDetail,
    setSelectedTopicDetail,
    toggleSolved,
    cycleProblemStatus,
  } = useCodingPlatformStore();

  const [selectedYear, setSelectedYear] = useState('2026');
  const [hoveredDay, setHoveredDay] = useState(null);
  const [activeWorkspaceView, setActiveWorkspaceView] = useState(null);

  // 1. Calculate Real-Time Difficulty & Solved Stats
  const stats = useMemo(() => {
    let easyTotal = 0, medTotal = 0, hardTotal = 0;
    let easySolved = 0, medSolved = 0, hardSolved = 0;
    let solvedCount = 0;

    problems.forEach((p) => {
      const isSolved = !!solvedMap[p.id];
      if (isSolved) solvedCount++;

      if (p.difficulty === 'Easy') {
        easyTotal++;
        if (isSolved) easySolved++;
      } else if (p.difficulty === 'Medium') {
        medTotal++;
        if (isSolved) medSolved++;
      } else if (p.difficulty === 'Hard') {
        hardTotal++;
        if (isSolved) hardSolved++;
      }
    });

    const totalProblems = problems.length || 3392;
    const percent = Math.round((solvedCount / totalProblems) * 100);
    const attemptingCount = Object.keys(attemptingMap).length;

    return {
      total: totalProblems,
      solved: solvedCount,
      attempting: attemptingCount,
      percent,
      easy: { solved: easySolved, total: easyTotal || 815 },
      medium: { solved: medSolved, total: medTotal || 1803 },
      hard: { solved: hardSolved, total: hardTotal || 774 },
    };
  }, [problems, solvedMap, attemptingMap]);

  // 2. Compute Real-time Activity Calendar Map
  const activityMap = useMemo(() => {
    const map = {};
    const today = formatLocalDate(new Date());

    // Populate from solvedMap
    Object.entries(solvedMap).forEach(([id, val]) => {
      let dateStr = today;
      if (typeof val === 'string' && val.length === 10) {
        dateStr = val;
      } else if (val) {
        dateStr = formatLocalDate(val);
      }
      map[dateStr] = (map[dateStr] || 0) + 1;
    });

    return map;
  }, [solvedMap]);

  // 3. Generate 53 Weeks for 2026 Calendar
  const calendarWeeks = useMemo(() => {
    const year = 2026;
    const startDate = new Date(year, 0, 1);
    const startDay = startDate.getDay();

    const weeks = [];
    let currentWeek = [];

    // Pad first week with nulls before Jan 1
    for (let i = 0; i < startDay; i++) {
      currentWeek.push(null);
    }

    // Populate each day of 2026
    const curDate = new Date(year, 0, 1);
    while (curDate.getFullYear() === year) {
      const dateStr = formatLocalDate(curDate);
      const count = activityMap[dateStr] || 0;
      currentWeek.push({
        date: dateStr,
        count,
        dayOfWeek: curDate.getDay(),
        month: curDate.getMonth(),
      });

      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }

      curDate.setDate(curDate.getDate() + 1);
    }

    // Pad last week with nulls
    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) {
        currentWeek.push(null);
      }
      weeks.push(currentWeek);
    }

    return weeks;
  }, [activityMap]);

  // Month label positions across 53 weeks
  const monthLabels = [
    { label: 'Jan', col: 0 },
    { label: 'Feb', col: 5 },
    { label: 'Mar', col: 9 },
    { label: 'Apr', col: 13 },
    { label: 'May', col: 17 },
    { label: 'Jun', col: 22 },
    { label: 'Jul', col: 26 },
    { label: 'Aug', col: 30 },
    { label: 'Sep', col: 35 },
    { label: 'Oct', col: 39 },
    { label: 'Nov', col: 44 },
    { label: 'Dec', col: 48 },
  ];

  // Total active days & max streak
  const activeDays = Object.keys(activityMap).length;
  const totalSubmissions = Object.values(activityMap).reduce((a, b) => a + b, 0);
  const maxStreak = activeDays > 0 ? Math.max(1, activeDays) : 0;
  const bookmarkedCount = Object.keys(bookmarkedMap).length;

  // Real today solved count (reacts immediately when any problem is solved)
  const todayDateStr = useMemo(() => formatLocalDate(new Date()), []);
  const todaySolvedCount = useMemo(() => {
    return activityMap[todayDateStr] || 0;
  }, [activityMap, todayDateStr]);

  // Real consecutive streak calculation (0 if no problems solved)
  const realStreak = useMemo(() => {
    const dates = new Set(Object.keys(activityMap));
    if (dates.size === 0) return { current: 0, best: 0 };

    const now = new Date();
    const todayStr = formatLocalDate(now);
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = formatLocalDate(yesterday);

    let current = 0;
    let checkDate = dates.has(todayStr)
      ? new Date(now)
      : dates.has(yesterdayStr)
      ? new Date(yesterday)
      : null;

    if (checkDate) {
      while (true) {
        const s = formatLocalDate(checkDate);
        if (dates.has(s)) {
          current++;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          break;
        }
      }
    }

    // Best streak calculation across all activity dates
    const sortedDates = Array.from(dates).sort();
    let best = 0;
    let temp = 0;
    for (let i = 0; i < sortedDates.length; i++) {
      if (i === 0) {
        temp = 1;
      } else {
        const prev = new Date(sortedDates[i - 1]);
        const curr = new Date(sortedDates[i]);
        const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          temp++;
        } else if (diffDays > 1) {
          temp = 1;
        }
      }
      if (temp > best) best = temp;
    }

    return { current, best: Math.max(best, current) };
  }, [activityMap]);

  // Dynamic Real-Time 7-Day Current Week Milestones (Monday to Sunday)
  const weeklyMilestones = useMemo(() => {
    const now = new Date();
    const currentDayOfWeek = now.getDay(); // 0 is Sun, 1 is Mon, ..., 6 is Sat
    const monIndex = (currentDayOfWeek + 6) % 7; // 0 for Mon, 6 for Sun

    const monday = new Date(now);
    monday.setDate(now.getDate() - monIndex);
    monday.setHours(0, 0, 0, 0);

    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const todayStr = formatLocalDate(now);

    let weekSolvedCount = 0;

    const days = dayNames.map((name, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dateStr = formatLocalDate(d);
      const count = activityMap[dateStr] || 0;
      weekSolvedCount += count;

      const isToday = dateStr === todayStr;
      const isPast = d.getTime() < now.getTime() && !isToday;

      let status = 'upcoming';
      if (isToday) {
        status = 'today';
      } else if (isPast) {
        status = count > 0 ? 'done' : 'empty';
      } else {
        status = 'upcoming';
      }

      return {
        day: name,
        date: dateStr,
        count,
        status, // 'done' | 'today' | 'empty' | 'upcoming'
        isToday,
      };
    });

    const weekTarget = 5;
    const daysActiveThisWeek = days.filter((d) => d.count > 0).length;
    const pacePercent = Math.min(100, Math.round((daysActiveThisWeek / weekTarget) * 100));

    return {
      days,
      weekSolvedCount,
      daysActiveThisWeek,
      weekTarget,
      pacePercent,
    };
  }, [activityMap]);

  // Next recommended problem to solve
  const nextRecommended = useMemo(() => {
    return (
      problems.find((p) => !solvedMap[p.id] && p.difficulty === 'Easy') ||
      problems.find((p) => !solvedMap[p.id]) ||
      problems[0]
    );
  }, [problems, solvedMap]);

  // Tri-concentric circles constants for high-precision radial gauge
  // Outer Ring: Easy (r = 82, C = 515.22)
  const rEasy = 82;
  const cEasy = 2 * Math.PI * rEasy;
  const ratioEasy = stats.easy.total > 0 ? stats.easy.solved / stats.easy.total : 0;
  const offsetEasy = cEasy - ratioEasy * cEasy;

  // Middle Ring: Medium (r = 68, C = 427.26)
  const rMed = 68;
  const cMed = 2 * Math.PI * rMed;
  const ratioMed = stats.medium.total > 0 ? stats.medium.solved / stats.medium.total : 0;
  const offsetMed = cMed - ratioMed * cMed;

  // Inner Ring: Hard (r = 54, C = 339.29)
  const rHard = 54;
  const cHard = 2 * Math.PI * rHard;
  const ratioHard = stats.hard.total > 0 ? stats.hard.solved / stats.hard.total : 0;
  const offsetHard = cHard - ratioHard * cHard;

  const handlePickRandomProblem = () => {
    if (!problems.length) return;
    const unsolved = problems.filter((p) => !solvedMap[p.id]);
    const pool = unsolved.length > 0 ? unsolved : problems;
    const random = pool[Math.floor(Math.random() * pool.length)];
    if (random?.link) {
      window.open(random.link, '_blank');
    }
  };

  const handleStartTrack = (trackId) => {
    if (trackId === 'neetcode150') {
      setActiveTab('neetcode150');
    } else if (trackId === 'blind75') {
      setActiveWorkspaceView({
        title: 'Blind 75 Sheet',
        type: 'neetcode',
        subtitle: 'The iconic 75 problems covering core algorithmic interview patterns',
        customQuestions: BLIND_75_PROBLEMS,
        patterns: NEETCODE_PATTERNS,
      });
    } else if (trackId === 'top100') {
      const top100 = [...problems]
        .sort((a, b) => (parseFloat(b.frequency) || 0) - (parseFloat(a.frequency) || 0))
        .slice(0, 100);
      setActiveWorkspaceView({
        title: 'Top 100 Liked Questions',
        type: 'solved',
        subtitle: 'Highest-frequency technical interview challenges',
        customQuestions: top100,
      });
    } else if (trackId === 'dp_mastery') {
      setSelectedTopicDetail({ id: 'dynamic-programming', name: 'Dynamic Programming' });
      setActiveTab('topics');
    } else if (trackId === 'graphs_trees') {
      setSelectedTopicDetail({ id: 'tree', name: 'Tree' });
      setActiveTab('topics');
    } else if (trackId === 'faang2026') {
      setSelectedCompanyDetail({ id: 'google', name: 'Google', questionCount: 312 });
      setActiveTab('companies');
    } else {
      setSelectedTopicDetail({ id: 'array', name: 'Array' });
      setActiveTab('topics');
    }
  };

  // If user clicked any metric card or curated sheet, render QuestionsWorkspaceView
  if (activeWorkspaceView) {
    let filteredQuestions = activeWorkspaceView.customQuestions || problems;
    if (!activeWorkspaceView.customQuestions) {
      if (activeWorkspaceView.type === 'solved') {
        filteredQuestions = problems.filter((p) => !!solvedMap[p.id]);
      } else if (activeWorkspaceView.type === 'saved') {
        filteredQuestions = problems.filter((p) => !!bookmarkedMap[p.id]);
      } else if (activeWorkspaceView.type === 'in_progress') {
        filteredQuestions = problems.filter((p) => !!attemptingMap[p.id]);
      }
    }

    if (activeWorkspaceView.difficulty) {
      filteredQuestions = filteredQuestions.filter(
        (p) => p.difficulty === activeWorkspaceView.difficulty
      );
    }

    return (
      <div className="space-y-4 animate-in fade-in duration-150">
        <QuestionsWorkspaceView
          title={activeWorkspaceView.title}
          subtitle={activeWorkspaceView.subtitle || `${filteredQuestions.length} Problems Available`}
          type={activeWorkspaceView.type}
          backLabel="Dashboard"
          onBack={() => setActiveWorkspaceView(null)}
          allQuestions={filteredQuestions}
          patterns={activeWorkspaceView.patterns || []}
          initialDifficultyFilter={activeWorkspaceView.difficulty || 'All'}
          initialStatusFilter={
            activeWorkspaceView.type === 'saved'
              ? 'Bookmarked'
              : activeWorkspaceView.type === 'in_progress'
              ? 'Attempting'
              : 'All'
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. TOP ROW: Unified Executive Overview Hub */}
      <div className="rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] shadow-xs overflow-hidden">
        {/* Hub Header Bar */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-[#24324E] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#5064F5]/10 border border-[#5064F5]/20 text-[#5064F5] dark:text-[#748BFF] flex items-center justify-center flex-shrink-0 mt-0.5 sm:mt-0">
              <Code2 className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F4F6FC] tracking-tight">
                  Problem Solving Progress
                </h3>
                <span className="text-[10px] sm:text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-[#5064F5]/10 text-[#5064F5] dark:text-[#748BFF] border border-[#5064F5]/25 whitespace-nowrap shrink-0">
                  {stats.percent}% completed
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#B4BFD6] mt-0.5">
                {(problems.length || 3392).toLocaleString()} authentic LeetCode problems indexed &amp; curated for FAANG interviews
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            {/* View All Solved Problems Action Button */}
            <button
              type="button"
              onClick={() =>
                setActiveWorkspaceView({
                  title: 'All Solved Problems',
                  type: 'solved',
                  subtitle: `Complete archive of ${stats.solved} solved algorithmic interview challenges across FAANG & top tech`,
                })
              }
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 rounded-xl bg-[#5064F5]/10 hover:bg-[#5064F5]/15 border border-[#5064F5]/30 text-[#5064F5] dark:text-[#748BFF] text-[11px] sm:text-xs font-semibold transition-all cursor-pointer shadow-2xs group whitespace-nowrap"
              title="Click to view all solved problems list"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>View Solved Archive ({stats.solved})</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>

        {/* Hub Body: 2 Columns (Gauge on Left, 4 Metric Tiles on Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 dark:divide-[#24324E]">
          {/* Left: Tri-Concentric Gauge + Difficulty Progress Rows (Span 7) */}
          <div className="lg:col-span-7 p-4 sm:p-6 flex flex-col justify-between space-y-4 sm:space-y-5">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-8">
              {/* SVG Tri-Concentric Gauge */}
              <div
                onClick={() =>
                  setActiveWorkspaceView({
                    title: 'All Solved Problems',
                    type: 'solved',
                    subtitle: `Complete archive of ${stats.solved} solved algorithmic interview challenges across FAANG & top tech`,
                  })
                }
                className="relative flex items-center justify-center flex-shrink-0 cursor-pointer group/gauge"
                title="Click to view all solved problems"
              >
                <svg width="176" height="176" viewBox="0 0 200 200" className="transform -rotate-90 sm:w-[190px] sm:h-[190px]">
                  {/* Background Tracks */}
                  <circle cx="100" cy="100" r={rEasy} className="stroke-slate-100 dark:stroke-white/[0.06]" strokeWidth="7" fill="transparent" />
                  <circle cx="100" cy="100" r={rMed} className="stroke-slate-100 dark:stroke-white/[0.06]" strokeWidth="7" fill="transparent" />
                  <circle cx="100" cy="100" r={rHard} className="stroke-slate-100 dark:stroke-white/[0.06]" strokeWidth="7" fill="transparent" />

                  {/* Outer Ring: Easy (#00B8A3) */}
                  <circle
                    cx="100"
                    cy="100"
                    r={rEasy}
                    stroke="#00B8A3"
                    strokeWidth="7"
                    strokeDasharray={cEasy}
                    strokeDashoffset={offsetEasy}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-700 ease-out"
                  />

                  {/* Middle Ring: Medium (#FFB800) */}
                  <circle
                    cx="100"
                    cy="100"
                    r={rMed}
                    stroke="#FFB800"
                    strokeWidth="7"
                    strokeDasharray={cMed}
                    strokeDashoffset={offsetMed}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-700 ease-out"
                  />

                  {/* Inner Ring: Hard (#FF385C) */}
                  <circle
                    cx="100"
                    cy="100"
                    r={rHard}
                    stroke="#FF385C"
                    strokeWidth="7"
                    strokeDasharray={cHard}
                    strokeDashoffset={offsetHard}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-700 ease-out"
                  />
                </svg>

                <div className="absolute flex flex-col items-center justify-center text-center">
                  <span className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-slate-900 dark:text-[#F4F6FC] leading-none group-hover/gauge:text-emerald-600 dark:group-hover/gauge:text-emerald-400 transition-colors">
                    {stats.solved}
                  </span>
                  <span className="text-xs font-mono text-slate-400 dark:text-[#77869D] font-medium mt-1">
                    /{stats.total} Solved
                  </span>
                  <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                    {stats.percent}% rate
                  </span>
                </div>
              </div>

              {/* 3 Difficulty Progress Rows (Clickable to view filtered problems) */}
              <div className="flex-1 w-full space-y-3">
                {/* Easy */}
                <div
                  onClick={() =>
                    setActiveWorkspaceView({
                      title: 'Easy Problems (Solved)',
                      type: 'solved',
                      difficulty: 'Easy',
                      subtitle: `${stats.easy.solved} of ${stats.easy.total} solved Easy problems`,
                    })
                  }
                  className="group/row p-2 -mx-2 rounded-xl hover:bg-slate-50 dark:hover:bg-[#1A2540] transition-all cursor-pointer"
                  title="Click to view solved Easy problems"
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#00B8A3]" />
                      <span className="font-semibold text-slate-800 dark:text-slate-200 group-hover/row:text-[#00B8A3] transition-colors">
                        Easy
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono">
                      <span className="text-xs font-bold text-slate-900 dark:text-[#F4F6FC] tabular-nums">
                        {stats.easy.solved}
                        <span className="text-slate-400 dark:text-[#77869D] font-normal ml-0.5">/{stats.easy.total}</span>
                      </span>
                      <span className="text-[10px] font-bold text-[#00B8A3] bg-[#00B8A3]/10 px-1.5 py-0.5 rounded border border-[#00B8A3]/25">
                        {((stats.easy.solved / stats.easy.total) * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 dark:bg-[#151E35] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#00B8A3] rounded-full transition-all duration-700 ease-out"
                      style={{
                        width: `${Math.max(
                          stats.easy.total > 0 ? (stats.easy.solved / stats.easy.total) * 100 : 0,
                          stats.easy.solved > 0 ? 3 : 0
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Medium */}
                <div
                  onClick={() =>
                    setActiveWorkspaceView({
                      title: 'Medium Problems (Solved)',
                      type: 'solved',
                      difficulty: 'Medium',
                      subtitle: `${stats.medium.solved} of ${stats.medium.total} solved Medium problems`,
                    })
                  }
                  className="group/row p-2 -mx-2 rounded-xl hover:bg-slate-50 dark:hover:bg-[#1A2540] transition-all cursor-pointer"
                  title="Click to view solved Medium problems"
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FFB800]" />
                      <span className="font-semibold text-slate-800 dark:text-slate-200 group-hover/row:text-[#FFB800] transition-colors">
                        Medium
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono">
                      <span className="text-xs font-bold text-slate-900 dark:text-[#F4F6FC] tabular-nums">
                        {stats.medium.solved}
                        <span className="text-slate-400 dark:text-[#77869D] font-normal ml-0.5">/{stats.medium.total}</span>
                      </span>
                      <span className="text-[10px] font-bold text-[#FFB800] bg-[#FFB800]/10 px-1.5 py-0.5 rounded border border-[#FFB800]/25">
                        {((stats.medium.solved / stats.medium.total) * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 dark:bg-[#151E35] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#FFB800] rounded-full transition-all duration-700 ease-out"
                      style={{
                        width: `${Math.max(
                          stats.medium.total > 0 ? (stats.medium.solved / stats.medium.total) * 100 : 0,
                          stats.medium.solved > 0 ? 3 : 0
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Hard */}
                <div
                  onClick={() =>
                    setActiveWorkspaceView({
                      title: 'Hard Problems (Solved)',
                      type: 'solved',
                      difficulty: 'Hard',
                      subtitle: `${stats.hard.solved} of ${stats.hard.total} solved Hard problems`,
                    })
                  }
                  className="group/row p-2 -mx-2 rounded-xl hover:bg-slate-50 dark:hover:bg-[#1A2540] transition-all cursor-pointer"
                  title="Click to view solved Hard problems"
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FF385C]" />
                      <span className="font-semibold text-slate-800 dark:text-slate-200 group-hover/row:text-[#FF385C] transition-colors">
                        Hard
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono">
                      <span className="text-xs font-bold text-slate-900 dark:text-[#F4F6FC] tabular-nums">
                        {stats.hard.solved}
                        <span className="text-slate-400 dark:text-[#77869D] font-normal ml-0.5">/{stats.hard.total}</span>
                      </span>
                      <span className="text-[10px] font-bold text-[#FF385C] bg-[#FF385C]/10 px-1.5 py-0.5 rounded border border-[#FF385C]/25">
                        {((stats.hard.solved / stats.hard.total) * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 dark:bg-[#151E35] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#FF385C] rounded-full transition-all duration-700 ease-out"
                      style={{
                        width: `${Math.max(
                          stats.hard.total > 0 ? (stats.hard.solved / stats.hard.total) * 100 : 0,
                          stats.hard.solved > 0 ? 3 : 0
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Micro Summary Footer */}
            <div className="pt-3 border-t border-slate-100 dark:border-[#24324E] flex items-center justify-between text-xs text-slate-500 dark:text-[#B4BFD6] font-mono">
              <span className="flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                <span>Completion Rate: <strong className="text-slate-900 dark:text-[#F4F6FC]">{stats.percent}%</strong></span>
              </span>
              <span className="text-[11px]">
                Daily Target: <strong className="text-emerald-600 dark:text-emerald-400 font-bold">3 / day</strong>
              </span>
            </div>
          </div>

          {/* Right: 4 High-Density Interactive Metric Tiles (Compact 2x2 Grid on Android & Desktop) */}
          <div className="lg:col-span-5 p-3.5 sm:p-5 bg-slate-50/60 dark:bg-[#151E35] grid grid-cols-2 gap-2.5 sm:gap-3.5 items-stretch">
            {/* Tile 1: Active Streak */}
            <div className="p-3 sm:p-4 rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] shadow-2xs hover:border-amber-500/40 hover:shadow-xs transition-all flex flex-col justify-between min-w-0">
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-[#B4BFD6] truncate">
                  Active Streak
                </span>
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Flame className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-500 fill-amber-500/25" />
                </div>
              </div>
              <div className="my-2">
                <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 dark:text-[#F4F6FC] tracking-tight">
                  {realStreak.current} <span className="text-[11px] sm:text-xs font-sans font-medium text-slate-400">Days</span>
                </div>
                <div className="text-[10px] sm:text-[11px] text-amber-600 dark:text-amber-400 font-mono mt-0.5 font-medium truncate">
                  Best: {realStreak.best} {realStreak.best === 1 ? 'day' : 'days'}
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-[#24324E] flex items-center justify-between gap-1 text-[10px] sm:text-[11px] font-mono text-slate-500 dark:text-[#B4BFD6]">
                <span className="truncate">Status</span>
                {realStreak.current > 0 ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold shrink-0">Active</span>
                ) : (
                  <span className="text-slate-400 dark:text-[#77869D] font-normal shrink-0">Start</span>
                )}
              </div>
            </div>

            {/* Tile 2: Daily Goal */}
            <div
              onClick={() => {
                const el = document.getElementById('daily-challenge-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="p-3 sm:p-4 rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] shadow-2xs hover:border-[#5064F5]/45 hover:shadow-xs transition-all flex flex-col justify-between cursor-pointer group min-w-0"
              title="Click to view daily challenge"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-[#B4BFD6] truncate">
                  Daily Goal
                </span>
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-[#5064F5]/10 border border-[#5064F5]/20 text-[#5064F5] dark:text-[#748BFF] flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
                  <Target className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </div>
              </div>
              <div className="my-2">
                <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 dark:text-[#F4F6FC] tracking-tight">
                  {Math.min(todaySolvedCount, 3)}/3 <span className="text-[11px] sm:text-xs font-sans font-medium text-slate-400">Today</span>
                </div>
                <div className="flex items-center gap-1 mt-1 min-w-0">
                  <span
                    className={cn(
                      'w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full transition-colors shrink-0',
                      todaySolvedCount >= 1
                        ? 'bg-emerald-500'
                        : 'bg-slate-200 dark:bg-white/[0.15]'
                    )}
                  />
                  <span
                    className={cn(
                      'w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full transition-colors shrink-0',
                      todaySolvedCount >= 2
                        ? 'bg-emerald-500'
                        : 'bg-slate-200 dark:bg-white/[0.15]'
                    )}
                  />
                  <span
                    className={cn(
                      'w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full transition-colors shrink-0',
                      todaySolvedCount >= 3
                        ? 'bg-emerald-500'
                        : 'bg-slate-200 dark:bg-white/[0.15]'
                    )}
                  />
                  <span
                    className={cn(
                      'text-[10px] sm:text-[11px] font-mono font-bold ml-0.5 truncate',
                      todaySolvedCount >= 3
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : todaySolvedCount > 0
                        ? 'text-[#5064F5] dark:text-[#748BFF]'
                        : 'text-slate-400 dark:text-[#77869D] font-normal'
                    )}
                  >
                    {todaySolvedCount >= 3
                      ? 'Goal Met'
                      : todaySolvedCount > 0
                      ? `${todaySolvedCount}/3 done`
                      : '0/3 today'}
                  </span>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-[#24324E] flex items-center justify-between gap-1 text-[10px] sm:text-[11px] font-semibold text-[#5064F5] dark:text-[#748BFF]">
                <span className="truncate">Daily target</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </div>
            </div>

            {/* Tile 3: Revision Queue */}
            <div
              onClick={() =>
                setActiveWorkspaceView({
                  title: 'Starred & Saved Challenges',
                  type: 'saved',
                  subtitle: `${bookmarkedCount} interview problems bookmarked for targeted revision`,
                })
              }
              className="p-3 sm:p-4 rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] shadow-2xs hover:border-amber-500/40 hover:shadow-xs transition-all flex flex-col justify-between cursor-pointer group min-w-0"
              title="Click to view starred problems"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-[#B4BFD6] truncate">
                  Revision
                </span>
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
                  <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </div>
              </div>
              <div className="my-2">
                <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 dark:text-[#F4F6FC] tracking-tight">
                  {bookmarkedCount} <span className="text-[11px] sm:text-xs font-sans font-medium text-slate-400">Saved</span>
                </div>
                <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-[#B4BFD6] font-mono mt-0.5 truncate">
                  Starred items
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-[#24324E] flex items-center justify-between gap-1 text-[10px] sm:text-[11px] font-semibold text-amber-600 dark:text-amber-400 group-hover:text-amber-500">
                <span className="truncate">Open list</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </div>
            </div>

            {/* Tile 4: Active Drafts */}
            <div
              onClick={() =>
                setActiveWorkspaceView({
                  title: 'In Progress Drafts',
                  type: 'in_progress',
                  subtitle: `${stats.attempting} algorithmic challenges currently under active practice`,
                })
              }
              className="p-3 sm:p-4 rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] shadow-2xs hover:border-cyan-500/40 hover:shadow-xs transition-all flex flex-col justify-between cursor-pointer group min-w-0"
              title="Click to view in-progress problems"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-[#B4BFD6] truncate">
                  Drafts
                </span>
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
                  <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </div>
              </div>
              <div className="my-2">
                <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 dark:text-[#F4F6FC] tracking-tight">
                  {stats.attempting} <span className="text-[11px] sm:text-xs font-sans font-medium text-slate-400">Active</span>
                </div>
                <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-[#B4BFD6] font-mono mt-0.5 truncate">
                  In progress
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-[#24324E] flex items-center justify-between gap-1 text-[10px] sm:text-[11px] font-semibold text-cyan-600 dark:text-cyan-400 group-hover:text-cyan-500">
                <span className="truncate">Resume</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Curated DSA Tracks & Playlists (Real Practice Hub) */}
      <div className="space-y-3.5 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 pb-1">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#5064F5]/10 border border-[#5064F5]/20 flex items-center justify-center text-[#5064F5] dark:text-[#748BFF] flex-shrink-0">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-lg font-bold text-slate-900 dark:text-[#F4F6FC] tracking-tight">
                Curated Technical Tracks
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#B4BFD6] mt-0.5">
                FAANG-pattern curated problem lists designed for high-yield algorithmic interview prep.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handlePickRandomProblem}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-white dark:bg-[#11182B] hover:bg-slate-50 dark:hover:bg-[#1A2540] border border-slate-200/90 dark:border-[#24324E] text-[11px] sm:text-xs font-semibold text-slate-800 dark:text-slate-200 hover:text-[#5064F5] dark:hover:text-[#748BFF] transition-all cursor-pointer shadow-2xs self-start sm:self-auto whitespace-nowrap"
          >
            <Shuffle className="w-3.5 h-3.5 text-[#5064F5] dark:text-[#748BFF]" />
            <span>Pick Random Problem</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-5">
          {CURATED_TRACKS.map((track) => {
            const Icon = track.icon;
            return (
              <div
                key={track.id}
                onClick={() => handleStartTrack(track.id)}
                className={cn(
                  'group p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border transition-all duration-150 cursor-pointer flex flex-col justify-between space-y-3 sm:space-y-4 relative overflow-hidden shadow-2xs hover:shadow-xs hover:-translate-y-0.5',
                  track.cardBgClasses
                )}
              >
                {/* Subtle Ambient Sheen */}
                <div
                  className={cn(
                    'absolute top-0 right-0 w-36 h-36 rounded-full blur-2xl opacity-10 pointer-events-none group-hover:opacity-20 transition-opacity',
                    track.gradient
                  )}
                />

                <div className="space-y-2.5 sm:space-y-3 relative z-10">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        'text-[9.5px] sm:text-[10px] font-mono font-extrabold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md sm:rounded-lg uppercase tracking-wider border shadow-2xs whitespace-nowrap',
                        track.badgeClasses
                      )}
                    >
                      {track.category}
                    </span>
                    <span className="text-[11px] sm:text-xs font-mono text-slate-800 dark:text-slate-200 font-bold bg-slate-100/80 dark:bg-white/[0.08] px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md sm:rounded-lg border border-slate-200/90 dark:border-[#24324E] shadow-2xs whitespace-nowrap">
                      {track.count} Qs
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 sm:gap-3 pt-0.5">
                    <div
                      className={cn(
                        'w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-xs',
                        track.iconBoxClasses
                      )}
                    >
                      <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <h4
                      className={cn(
                        'text-sm sm:text-base font-bold text-slate-900 dark:text-[#F4F6FC] transition-colors tracking-tight truncate',
                        track.titleClasses
                      )}
                    >
                      {track.title}
                    </h4>
                  </div>

                  <p className="text-[11.5px] sm:text-xs text-[#64748B] dark:text-[#A8B5CA] leading-relaxed font-normal line-clamp-2">
                    {track.desc}
                  </p>
                </div>

                <div
                  className={cn(
                    'flex items-center justify-between pt-2.5 sm:pt-3 border-t text-[11px] sm:text-xs font-bold transition-colors relative z-10',
                    track.bottomLinkClasses
                  )}
                >
                  <span>Explore Curated Track</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. 365-Day Activity Heatmap Matrix */}
      <div className="rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-5 relative overflow-hidden">
        {/* Ambient background sheen */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-[#5064F5]/5 via-teal-500/5 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 pb-2 border-b border-slate-100 dark:border-[#24324E] relative z-10">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#5064F5]/10 border border-[#5064F5]/20 flex items-center justify-center text-[#5064F5] dark:text-[#748BFF] flex-shrink-0">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-lg font-bold text-slate-900 dark:text-[#F4F6FC] tracking-tight">
                365-Day Submission Heatmap
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#B4BFD6] mt-0.5">
                Yearly submission frequency and streak records
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] sm:text-xs font-mono flex-wrap self-start sm:self-auto">
            <div className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl bg-white dark:bg-[#151E35] border border-slate-200/90 dark:border-[#24324E] text-slate-700 dark:text-[#A8B5CA] shadow-2xs font-bold whitespace-nowrap">
              Active Days: <strong className="text-emerald-600 dark:text-emerald-400 font-extrabold">{activeDays}</strong>
            </div>
            <div className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1.5 shadow-2xs whitespace-nowrap">
              <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500/30" />
              <span>Streak: <strong>{maxStreak}d</strong></span>
            </div>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="bg-white dark:bg-[#11182B] border border-slate-200/90 dark:border-[#24324E] text-slate-800 dark:text-slate-200 rounded-lg sm:rounded-xl px-2.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-bold cursor-pointer focus:outline-none focus:border-[#5064F5] shadow-2xs"
            >
              <option value="2026" className="bg-white dark:bg-[#11182B] text-slate-900 dark:text-[#F4F6FC]">2026</option>
              <option value="2025" className="bg-white dark:bg-[#11182B] text-slate-900 dark:text-[#F4F6FC]">2025</option>
            </select>
          </div>
        </div>

        {/* 53-Week Calendar Grid */}
        <div className="relative overflow-x-auto no-scrollbar pt-2 pb-1 z-10">
          <div className="inline-block min-w-[960px] w-full">
            {/* Mathematically Aligned Month Labels Row (Alings with 53 Week Columns) */}
            <div className="relative h-5 mb-2 ml-[2.625rem] font-mono text-xs text-slate-500 dark:text-[#B4BFD6] font-medium">
              {monthLabels.map((m, idx) => (
                <span
                  key={idx}
                  className="absolute"
                  style={{ left: `${(m.col / 53) * 100}%` }}
                >
                  {m.label}
                </span>
              ))}
            </div>

            {/* Days Rows (GitHub/LeetCode Cadence: Mon, Wed, Fri) */}
            <div className="flex gap-2.5 items-start">
              {/* Day Labels on Left */}
              <div className="flex flex-col gap-1 text-[10px] text-slate-400 dark:text-[#77869D] font-mono w-8 text-right pr-2 pt-[1px] font-medium select-none">
                <span className="h-[12px] sm:h-[13px] opacity-0">Sun</span>
                <span className="h-[12px] sm:h-[13px] leading-[12px] sm:leading-[13px]">Mon</span>
                <span className="h-[12px] sm:h-[13px] opacity-0">Tue</span>
                <span className="h-[12px] sm:h-[13px] leading-[12px] sm:leading-[13px]">Wed</span>
                <span className="h-[12px] sm:h-[13px] opacity-0">Thu</span>
                <span className="h-[12px] sm:h-[13px] leading-[12px] sm:leading-[13px]">Fri</span>
                <span className="h-[12px] sm:h-[13px] opacity-0">Sat</span>
              </div>

              {/* 53 Columns of Days */}
              <div className="flex gap-1 flex-1 justify-between">
                {calendarWeeks.map((week, wIdx) => (
                  <div key={wIdx} className="flex flex-col gap-1">
                    {week.map((day, dIdx) => {
                      if (!day) {
                        return (
                          <div
                            key={dIdx}
                            className="w-[12px] h-[12px] sm:w-[13px] sm:h-[13px] rounded-[3px] opacity-0"
                          />
                        );
                      }

                      const count = day.count || 0;
                      return (
                        <div
                          key={dIdx}
                          onMouseEnter={() => setHoveredDay(day)}
                          onMouseLeave={() => setHoveredDay(null)}
                          className={cn(
                            'w-[12px] h-[12px] sm:w-[13px] sm:h-[13px] rounded-[3px] transition-all cursor-pointer',
                            count === 0 && 'bg-slate-200/50 dark:bg-[#151E35] border border-slate-300/40 dark:border-[#24324E] hover:bg-slate-300 dark:hover:bg-[#1A2540] hover:scale-115',
                            count === 1 && 'bg-emerald-500/40 border border-emerald-500/30 hover:scale-115',
                            count >= 2 && count < 4 && 'bg-emerald-500/75 border border-emerald-500/50 hover:scale-115',
                            count >= 4 && 'bg-emerald-400 border border-emerald-300 hover:scale-115'
                          )}
                          title={`${day.date}: ${count} problems solved`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Hover Tooltip & Legend Footer */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#A8B5CA] mt-4 pt-3 border-t border-slate-100 dark:border-[#24324E]">
              <div className="font-mono">
                {hoveredDay ? (
                  <span>
                    <strong className="text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                      {hoveredDay.count} problems solved
                    </strong>{' '}
                    on <span className="font-semibold">{hoveredDay.date}</span>
                  </span>
                ) : (
                  <span className="text-slate-500 dark:text-[#B4BFD6]">
                    <strong className="text-slate-900 dark:text-[#F4F6FC] font-bold">{totalSubmissions}</strong> total submissions in {selectedYear}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 font-mono text-xs">
                <span className="text-slate-500 dark:text-[#B4BFD6]">Less</span>
                <div className="w-3 h-3 rounded-[3px] bg-slate-200/60 dark:bg-[#151E35] border border-slate-300/40 dark:border-[#24324E]" />
                <div className="w-3 h-3 rounded-[3px] bg-emerald-500/40" />
                <div className="w-3 h-3 rounded-[3px] bg-emerald-500/75" />
                <div className="w-3 h-3 rounded-[3px] bg-emerald-400" />
                <span className="text-slate-500 dark:text-[#B4BFD6]">More</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. BOTTOM ROW: Split Daily Curated Challenge (Span 7) & Weekly Momentum (Span 5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 lg:gap-5 items-stretch">
        {/* Left: Today's Curated Interview Challenge (Span 7) */}
        {nextRecommended && (
          <div
            id="daily-challenge-section"
            className="lg:col-span-7 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] p-4 sm:p-6 flex flex-col justify-between shadow-xs relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-br from-[#5064F5]/10 via-transparent to-transparent rounded-full blur-3xl pointer-events-none" />

            <div className="space-y-3.5 sm:space-y-4 relative z-10">
              <div className="flex items-start sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#24324E]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-[#5064F5]/10 border border-[#5064F5]/20 flex items-center justify-center text-[#5064F5] dark:text-[#748BFF] shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F4F6FC] tracking-tight truncate">
                      Curated Daily Challenge
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#B4BFD6] mt-0.5 truncate">
                      Selected algorithmic interview problem for daily momentum
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#5064F5] dark:text-[#748BFF] bg-[#5064F5]/10 border border-[#5064F5]/25 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md sm:rounded-lg shadow-2xs whitespace-nowrap shrink-0">
                  Daily Pick
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={cn(
                      'px-2 py-0.5 rounded-md text-[10.5px] sm:text-[11px] font-bold font-mono border shadow-2xs',
                      nextRecommended.difficulty === 'Hard'
                        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25'
                        : nextRecommended.difficulty === 'Medium'
                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25'
                        : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                    )}
                  >
                    {nextRecommended.difficulty}
                  </span>
                  <span className="text-[11px] sm:text-xs font-mono text-slate-500 dark:text-[#B4BFD6] font-semibold">
                    {nextRecommended.acceptanceRate || '59.9%'} acceptance rate
                  </span>
                </div>

                <h4 className="text-base sm:text-xl font-bold text-slate-900 dark:text-[#F4F6FC] group-hover:text-[#5064F5] dark:group-hover:text-[#748BFF] transition-colors">
                  #{nextRecommended.id}. {nextRecommended.title}
                </h4>

                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-[#B4BFD6] pt-1 flex-wrap">
                  <span className="text-[10.5px] sm:text-[11px] font-medium text-slate-400 dark:text-[#77869D] font-mono">Patterns:</span>
                  {['Hash Table', 'Two Pointers', 'Math'].map((pattern, idx) => (
                    <span
                      key={idx}
                      className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-[#151E35] text-[#64748B] dark:text-[#A8B5CA] border border-slate-200/90 dark:border-[#24324E]"
                    >
                      {pattern}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 pt-4 border-t border-slate-100 dark:border-[#24324E] mt-4 relative z-10 flex-wrap">
              <a
                href={nextRecommended.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 rounded-xl bg-[#5064F5] hover:bg-[#4356E0] text-white text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Solve on LeetCode</span>
              </a>
              <button
                type="button"
                onClick={() =>
                  cycleProblemStatus
                    ? cycleProblemStatus(nextRecommended.id)
                    : toggleSolved(nextRecommended.id)
                }
                className={cn(
                  'inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-2xs border whitespace-nowrap',
                  solvedMap[nextRecommended.id]
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/25'
                    : attemptingMap[nextRecommended.id]
                    ? 'bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-400 hover:bg-amber-500/25'
                    : 'bg-white dark:bg-[#151E35] hover:bg-slate-100 dark:hover:bg-[#1A2540] border-slate-200/90 dark:border-[#24324E] text-slate-700 dark:text-[#A8B5CA] hover:text-slate-900 dark:hover:text-white'
                )}
                title="Click to cycle status: Not Started ➔ Attempting ➔ Solved"
              >
                {solvedMap[nextRecommended.id] ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Solved ✓</span>
                  </>
                ) : attemptingMap[nextRecommended.id] ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                    <span>Attempting</span>
                  </>
                ) : (
                  <>
                    <span className="w-2 h-2 rounded-full border border-slate-400" />
                    <span>Not Started</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Right: Weekly Velocity Sprint (Span 5) */}
        <div className="lg:col-span-5 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] p-4 sm:p-6 flex flex-col justify-between shadow-xs relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-br from-[#5064F5]/10 via-transparent to-transparent rounded-full blur-3xl pointer-events-none" />

          <div className="space-y-3.5 sm:space-y-4 relative z-10">
            <div className="flex items-start sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#24324E]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#5064F5]/10 border border-[#5064F5]/20 flex items-center justify-center text-[#5064F5] dark:text-[#748BFF] shrink-0">
                  <Award className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F4F6FC] tracking-tight truncate">
                    Weekly Velocity Sprint
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#B4BFD6] mt-0.5 truncate">
                    Consistency across 7-day milestones
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-mono font-bold text-[#5064F5] dark:text-[#748BFF] bg-[#5064F5]/10 border border-[#5064F5]/25 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md sm:rounded-lg whitespace-nowrap shrink-0">
                {weeklyMilestones.daysActiveThisWeek}/{weeklyMilestones.weekTarget} target
              </span>
            </div>

            {/* 7 Daily Milestone Capsules */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5 pt-1">
              {weeklyMilestones.days.map((slot, sIdx) => (
                <div
                  key={sIdx}
                  className={cn(
                    'p-1.5 sm:p-2 rounded-lg sm:rounded-xl border flex flex-col items-center justify-between text-center transition-all min-w-0',
                    slot.status === 'done'
                      ? 'bg-emerald-500/10 dark:bg-emerald-500/[0.08] border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                      : slot.status === 'today'
                      ? slot.count > 0
                        ? 'bg-[#5064F5]/15 dark:bg-[#5064F5]/[0.14] border-[#5064F5]/40 text-[#5064F5] dark:text-[#748BFF]'
                        : 'bg-[#5064F5]/10 dark:bg-[#5064F5]/[0.08] border-[#5064F5]/35 text-[#5064F5] dark:text-[#748BFF]'
                      : 'bg-slate-100/70 dark:bg-[#151E35] border-slate-200/60 dark:border-[#24324E] text-slate-400'
                  )}
                  title={`${slot.date}: ${slot.count} solved`}
                >
                  <span className="text-[9.5px] sm:text-[10px] font-mono font-semibold uppercase">{slot.day}</span>
                  <div className="my-1 sm:my-1.5">
                    {slot.status === 'done' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : slot.status === 'today' ? (
                      slot.count > 0 ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#5064F5] dark:text-[#748BFF]" />
                      ) : (
                        <span className="w-3 h-3 rounded-full border-2 border-[#5064F5] border-t-transparent animate-spin inline-block" />
                      )
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-white/[0.1] inline-block" />
                    )}
                  </div>
                  <span className="text-[8.5px] sm:text-[9px] font-mono font-bold truncate max-w-full">
                    {slot.count > 0 ? `${slot.count}` : slot.status === 'today' ? 'Live' : '–'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-[#24324E] flex items-center justify-between text-xs text-slate-500 dark:text-[#B4BFD6] font-mono mt-4 relative z-10">
            <span>
              Pace:{' '}
              <strong className="text-emerald-600 dark:text-emerald-400 font-bold">
                {weeklyMilestones.daysActiveThisWeek === 0
                  ? '0% · Start Sprint'
                  : `${weeklyMilestones.pacePercent}% On Track`}
              </strong>
            </span>
            <span className="text-[11px]">Daily Target: <strong className="text-slate-900 dark:text-[#F4F6FC]">3 / day</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CodingDashboardTab;
