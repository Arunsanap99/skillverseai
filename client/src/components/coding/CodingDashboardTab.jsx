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
    cardBgClasses: 'bg-white dark:bg-[#0C101A] hover:bg-slate-50 dark:hover:bg-[#101524] border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-emerald-500/30',
    iconBoxClasses: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
    titleClasses: 'group-hover:text-emerald-600 dark:group-hover:text-emerald-400',
    bottomLinkClasses: 'border-slate-100 dark:border-white/[0.06] text-slate-500 dark:text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400',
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
    cardBgClasses: 'bg-white dark:bg-[#0C101A] hover:bg-slate-50 dark:hover:bg-[#101524] border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-indigo-500/30',
    iconBoxClasses: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20',
    titleClasses: 'group-hover:text-indigo-600 dark:group-hover:text-indigo-400',
    bottomLinkClasses: 'border-slate-100 dark:border-white/[0.06] text-slate-500 dark:text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400',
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
    cardBgClasses: 'bg-white dark:bg-[#0C101A] hover:bg-slate-50 dark:hover:bg-[#101524] border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-amber-500/30',
    iconBoxClasses: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
    titleClasses: 'group-hover:text-amber-600 dark:group-hover:text-amber-400',
    bottomLinkClasses: 'border-slate-100 dark:border-white/[0.06] text-slate-500 dark:text-slate-400 group-hover:text-amber-600 dark:group-hover:text-amber-400',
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
    cardBgClasses: 'bg-white dark:bg-[#0C101A] hover:bg-slate-50 dark:hover:bg-[#101524] border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-purple-500/30',
    iconBoxClasses: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20',
    titleClasses: 'group-hover:text-purple-600 dark:group-hover:text-purple-400',
    bottomLinkClasses: 'border-slate-100 dark:border-white/[0.06] text-slate-500 dark:text-slate-400 group-hover:text-purple-600 dark:group-hover:text-purple-400',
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
    cardBgClasses: 'bg-white dark:bg-[#0C101A] hover:bg-slate-50 dark:hover:bg-[#101524] border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-cyan-500/30',
    iconBoxClasses: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20',
    titleClasses: 'group-hover:text-cyan-600 dark:group-hover:text-cyan-400',
    bottomLinkClasses: 'border-slate-100 dark:border-white/[0.06] text-slate-500 dark:text-slate-400 group-hover:text-cyan-600 dark:group-hover:text-cyan-400',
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
    cardBgClasses: 'bg-white dark:bg-[#0C101A] hover:bg-slate-50 dark:hover:bg-[#101524] border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-emerald-500/30',
    iconBoxClasses: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
    titleClasses: 'group-hover:text-emerald-600 dark:group-hover:text-emerald-400',
    bottomLinkClasses: 'border-slate-100 dark:border-white/[0.06] text-slate-500 dark:text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400',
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
    if (trackId === 'dp_mastery') {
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

  // If user clicked any metric card (Total Solved, Saved, In Progress, or Difficulty Row), render QuestionsWorkspaceView
  if (activeWorkspaceView) {
    let filteredQuestions = problems;
    if (activeWorkspaceView.type === 'solved') {
      filteredQuestions = problems.filter((p) => !!solvedMap[p.id]);
    } else if (activeWorkspaceView.type === 'saved') {
      filteredQuestions = problems.filter((p) => !!bookmarkedMap[p.id]);
    } else if (activeWorkspaceView.type === 'in_progress') {
      filteredQuestions = problems.filter((p) => !!attemptingMap[p.id]);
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
      <div className="rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] shadow-xs overflow-hidden">
        {/* Hub Header Bar */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
              <Code2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                Problem Solving Progress
                <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                  {stats.percent}% completed
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {(problems.length || 3392).toLocaleString()} authentic LeetCode problems indexed & curated for FAANG interviews
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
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
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold transition-all cursor-pointer shadow-2xs group"
              title="Click to view all solved problems list"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>View Solved Archive ({stats.solved})</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>

        {/* Hub Body: 2 Columns (Gauge on Left, 4 Metric Tiles on Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 dark:divide-white/[0.06]">
          {/* Left: Tri-Concentric Gauge + Difficulty Progress Rows (Span 7) */}
          <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between space-y-5">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 sm:gap-8">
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
                <svg width="190" height="190" viewBox="0 0 200 200" className="transform -rotate-90">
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
                  <span className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-slate-900 dark:text-white leading-none group-hover/gauge:text-emerald-600 dark:group-hover/gauge:text-emerald-400 transition-colors">
                    {stats.solved}
                  </span>
                  <span className="text-xs font-mono text-slate-400 dark:text-slate-500 font-medium mt-1">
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
                  className="group/row p-2 -mx-2 rounded-xl hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-all cursor-pointer"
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
                      <span className="text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                        {stats.easy.solved}
                        <span className="text-slate-400 dark:text-slate-500 font-normal ml-0.5">/{stats.easy.total}</span>
                      </span>
                      <span className="text-[10px] font-bold text-[#00B8A3] bg-[#00B8A3]/10 px-1.5 py-0.5 rounded border border-[#00B8A3]/25">
                        {((stats.easy.solved / stats.easy.total) * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 dark:bg-white/[0.06] rounded-full overflow-hidden">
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
                  className="group/row p-2 -mx-2 rounded-xl hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-all cursor-pointer"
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
                      <span className="text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                        {stats.medium.solved}
                        <span className="text-slate-400 dark:text-slate-500 font-normal ml-0.5">/{stats.medium.total}</span>
                      </span>
                      <span className="text-[10px] font-bold text-[#FFB800] bg-[#FFB800]/10 px-1.5 py-0.5 rounded border border-[#FFB800]/25">
                        {((stats.medium.solved / stats.medium.total) * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 dark:bg-white/[0.06] rounded-full overflow-hidden">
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
                  className="group/row p-2 -mx-2 rounded-xl hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-all cursor-pointer"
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
                      <span className="text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                        {stats.hard.solved}
                        <span className="text-slate-400 dark:text-slate-500 font-normal ml-0.5">/{stats.hard.total}</span>
                      </span>
                      <span className="text-[10px] font-bold text-[#FF385C] bg-[#FF385C]/10 px-1.5 py-0.5 rounded border border-[#FF385C]/25">
                        {((stats.hard.solved / stats.hard.total) * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 dark:bg-white/[0.06] rounded-full overflow-hidden">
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
            <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
              <span className="flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                <span>Completion Rate: <strong className="text-slate-900 dark:text-white">{stats.percent}%</strong></span>
              </span>
              <span className="text-[11px]">
                Daily Target: <strong className="text-emerald-600 dark:text-emerald-400 font-bold">3 / day</strong>
              </span>
            </div>
          </div>

          {/* Right: 4 High-Density Interactive Metric Tiles (Span 5) */}
          <div className="lg:col-span-5 p-5 sm:p-6 bg-slate-50/60 dark:bg-[#070A11] grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-stretch">
            {/* Tile 1: Active Streak */}
            <div className="p-4 rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-white dark:bg-[#0C101A] shadow-2xs hover:border-amber-500/40 hover:shadow-xs transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Active Streak
                </span>
                <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500/25" />
                </div>
              </div>
              <div className="my-2.5">
                <div className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-white tracking-tight">
                  {realStreak.current} <span className="text-xs font-sans font-medium text-slate-400">Days</span>
                </div>
                <div className="text-[11px] text-amber-600 dark:text-amber-400 font-mono mt-0.5 font-medium">
                  Record: {realStreak.best} {realStreak.best === 1 ? 'day' : 'days'}
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                <span>Consistency status</span>
                {realStreak.current > 0 ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">Active 🔥</span>
                ) : (
                  <span className="text-slate-400 dark:text-slate-500 font-normal">Start today</span>
                )}
              </div>
            </div>

            {/* Tile 2: Daily Goal */}
            <div
              onClick={() => {
                const el = document.getElementById('daily-challenge-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="p-4 rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-white dark:bg-[#0C101A] shadow-2xs hover:border-indigo-500/40 hover:shadow-xs transition-all flex flex-col justify-between cursor-pointer group"
              title="Click to view daily challenge"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Daily Goal
                </span>
                <div className="w-7 h-7 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Target className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="my-2.5">
                <div className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-white tracking-tight">
                  {Math.min(todaySolvedCount, 3)}/3 <span className="text-xs font-sans font-medium text-slate-400">Today</span>
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <span
                    className={cn(
                      'w-2 h-2 rounded-full transition-colors',
                      todaySolvedCount >= 1
                        ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.7)]'
                        : 'bg-slate-200 dark:bg-white/[0.15]'
                    )}
                  />
                  <span
                    className={cn(
                      'w-2 h-2 rounded-full transition-colors',
                      todaySolvedCount >= 2
                        ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.7)]'
                        : 'bg-slate-200 dark:bg-white/[0.15]'
                    )}
                  />
                  <span
                    className={cn(
                      'w-2 h-2 rounded-full transition-colors',
                      todaySolvedCount >= 3
                        ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.7)]'
                        : 'bg-slate-200 dark:bg-white/[0.15]'
                    )}
                  />
                  <span
                    className={cn(
                      'text-[11px] font-mono font-bold ml-1',
                      todaySolvedCount >= 3
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : todaySolvedCount > 0
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-400 dark:text-slate-500 font-normal'
                    )}
                  >
                    {todaySolvedCount >= 3
                      ? 'Goal Met ✓'
                      : todaySolvedCount > 0
                      ? `${todaySolvedCount} of 3 completed`
                      : '0 of 3 met today'}
                  </span>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 group-hover:text-indigo-500">
                <span>View daily target</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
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
              className="p-4 rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-white dark:bg-[#0C101A] shadow-2xs hover:border-amber-500/40 hover:shadow-xs transition-all flex flex-col justify-between cursor-pointer group"
              title="Click to view starred problems"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Revision Queue
                </span>
                <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Star className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="my-2.5">
                <div className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-white tracking-tight">
                  {bookmarkedCount} <span className="text-xs font-sans font-medium text-slate-400">Starred</span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                  Bookmarked for review
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[11px] font-semibold text-amber-600 dark:text-amber-400 group-hover:text-amber-500">
                <span>Open revision list</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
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
              className="p-4 rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-white dark:bg-[#0C101A] shadow-2xs hover:border-cyan-500/40 hover:shadow-xs transition-all flex flex-col justify-between cursor-pointer group"
              title="Click to view in-progress problems"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Active Drafts
                </span>
                <div className="w-7 h-7 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <RotateCcw className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="my-2.5">
                <div className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-white tracking-tight">
                  {stats.attempting} <span className="text-xs font-sans font-medium text-slate-400">Attempting</span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                  Unfinished submissions
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[11px] font-semibold text-cyan-600 dark:text-cyan-400 group-hover:text-cyan-500">
                <span>Resume practice</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Curated DSA Tracks & Playlists (Real Practice Hub) */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 flex-shrink-0">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                Curated Technical Tracks
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                FAANG-pattern curated problem lists designed for high-yield algorithmic interview prep.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handlePickRandomProblem}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100/90 dark:bg-[#0C101A] hover:bg-slate-200 dark:hover:bg-white/[0.06] border border-slate-200/90 dark:border-white/[0.08] text-xs font-semibold text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white transition-all cursor-pointer shadow-2xs self-start sm:self-auto"
          >
            <Shuffle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Pick Random Problem</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
          {CURATED_TRACKS.map((track) => {
            const Icon = track.icon;
            return (
              <div
                key={track.id}
                onClick={() => handleStartTrack(track.id)}
                className={cn(
                  'group p-5 sm:p-6 rounded-2xl border transition-all duration-150 cursor-pointer flex flex-col justify-between space-y-4 relative overflow-hidden shadow-2xs hover:shadow-xs hover:-translate-y-0.5',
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

                <div className="space-y-3 relative z-10">
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        'text-[10px] font-mono font-extrabold px-2.5 py-1 rounded-lg uppercase tracking-wider border shadow-2xs',
                        track.badgeClasses
                      )}
                    >
                      {track.category}
                    </span>
                    <span className="text-xs font-mono text-slate-800 dark:text-slate-200 font-bold bg-slate-100/80 dark:bg-white/[0.08] px-2.5 py-1 rounded-lg border border-slate-200/80 dark:border-white/[0.08] shadow-2xs">
                      {track.count} Problems
                    </span>
                  </div>

                  <div className="flex items-center gap-3 pt-0.5">
                    <div
                      className={cn(
                        'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-xs',
                        track.iconBoxClasses
                      )}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <h4
                      className={cn(
                        'text-base font-bold text-slate-900 dark:text-white transition-colors tracking-tight',
                        track.titleClasses
                      )}
                    >
                      {track.title}
                    </h4>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                    {track.desc}
                  </p>
                </div>

                <div
                  className={cn(
                    'flex items-center justify-between pt-3 border-t text-xs font-bold transition-colors relative z-10',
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
      <div className="rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] p-6 sm:p-7 shadow-xs space-y-5 relative overflow-hidden">
        {/* Ambient background sheen */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-emerald-500/5 via-teal-500/5 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-white/[0.06] relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 flex-shrink-0">
              <Flame className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                365-Day Submission Heatmap
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Yearly submission frequency and streak records
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs font-mono flex-wrap self-start sm:self-auto">
            <div className="px-3 py-1.5 rounded-xl bg-white dark:bg-white/[0.05] border border-slate-200/90 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 shadow-2xs font-bold">
              Active Days: <strong className="text-emerald-600 dark:text-emerald-400 font-extrabold">{activeDays}</strong>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1.5 shadow-2xs">
              <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500/30" />
              <span>Streak: <strong>{maxStreak}d</strong></span>
            </div>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="bg-white dark:bg-[#0C101A] border border-slate-200/90 dark:border-white/[0.08] text-slate-800 dark:text-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold cursor-pointer focus:outline-none focus:border-emerald-500 shadow-2xs"
            >
              <option value="2026" className="bg-white dark:bg-[#0C101A] text-slate-900 dark:text-white">2026</option>
              <option value="2025" className="bg-white dark:bg-[#0C101A] text-slate-900 dark:text-white">2025</option>
            </select>
          </div>
        </div>

        {/* 53-Week Calendar Grid */}
        <div className="relative overflow-x-auto no-scrollbar pt-2 pb-1 z-10">
          <div className="inline-block min-w-[960px] w-full">
            {/* Mathematically Aligned Month Labels Row (Alings with 53 Week Columns) */}
            <div className="relative h-5 mb-2 ml-[2.625rem] font-mono text-xs text-slate-500 dark:text-slate-400 font-medium">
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
              <div className="flex flex-col gap-1 text-[10px] text-slate-400 dark:text-slate-500 font-mono w-8 text-right pr-2 pt-[1px] font-medium select-none">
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
                            count === 0 && 'bg-slate-200/50 dark:bg-white/[0.06] border border-slate-300/40 dark:border-white/[0.04] hover:bg-slate-300 dark:hover:bg-white/[0.14] hover:scale-115',
                            count === 1 && 'bg-emerald-500/40 border border-emerald-500/30 shadow-[0_0_8px_rgba(16,185,129,0.25)] hover:scale-115',
                            count >= 2 && count < 4 && 'bg-emerald-500/75 border border-emerald-500/50 shadow-[0_0_10px_rgba(16,185,129,0.4)] hover:scale-115',
                            count >= 4 && 'bg-emerald-400 border border-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.7)] hover:scale-115'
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
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06]">
              <div className="font-mono">
                {hoveredDay ? (
                  <span>
                    <strong className="text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                      {hoveredDay.count} problems solved
                    </strong>{' '}
                    on <span className="font-semibold">{hoveredDay.date}</span>
                  </span>
                ) : (
                  <span className="text-slate-500 dark:text-slate-400">
                    <strong className="text-slate-900 dark:text-white font-bold">{totalSubmissions}</strong> total submissions in {selectedYear}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 font-mono text-xs">
                <span className="text-slate-500 dark:text-slate-400">Less</span>
                <div className="w-3 h-3 rounded-[3px] bg-slate-200/60 dark:bg-white/[0.06] border border-slate-300/40 dark:border-white/[0.04]" />
                <div className="w-3 h-3 rounded-[3px] bg-emerald-500/40 shadow-[0_0_6px_rgba(16,185,129,0.25)]" />
                <div className="w-3 h-3 rounded-[3px] bg-emerald-500/75 shadow-[0_0_8px_rgba(16,185,129,0.4)]" />
                <div className="w-3 h-3 rounded-[3px] bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.7)]" />
                <span className="text-slate-500 dark:text-slate-400">More</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. BOTTOM ROW: Split Daily Curated Challenge (Span 7) & Weekly Momentum (Span 5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
        {/* Left: Today's Curated Interview Challenge (Span 7) */}
        {nextRecommended && (
          <div
            id="daily-challenge-section"
            className="lg:col-span-7 rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] p-5 sm:p-6 flex flex-col justify-between shadow-xs relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-br from-emerald-500/10 via-transparent to-transparent rounded-full blur-3xl pointer-events-none" />

            <div className="space-y-4 relative z-10">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/[0.06]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                      Curated Daily Challenge
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Selected algorithmic interview problem for daily momentum
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-full shadow-2xs">
                  Daily Pick
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={cn(
                      'px-2.5 py-0.5 rounded-md text-[11px] font-bold font-mono border shadow-2xs',
                      nextRecommended.difficulty === 'Hard'
                        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25'
                        : nextRecommended.difficulty === 'Medium'
                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25'
                        : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                    )}
                  >
                    {nextRecommended.difficulty}
                  </span>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400 font-semibold">
                    {nextRecommended.acceptanceRate || '59.9%'} acceptance rate
                  </span>
                </div>

                <h4 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  #{nextRecommended.id}. {nextRecommended.title}
                </h4>

                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 pt-1 flex-wrap">
                  <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 font-mono">Core Patterns:</span>
                  {['Hash Table', 'Two Pointers', 'Math'].map((pattern, idx) => (
                    <span
                      key={idx}
                      className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.06]"
                    >
                      {pattern}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-4 border-t border-slate-100 dark:border-white/[0.06] mt-4 relative z-10 flex-wrap">
              <a
                href={nextRecommended.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 text-xs font-bold shadow-xs transition-all cursor-pointer hover:scale-[1.02]"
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
                  'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-2xs border',
                  solvedMap[nextRecommended.id]
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/25'
                    : attemptingMap[nextRecommended.id]
                    ? 'bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-400 hover:bg-amber-500/25'
                    : 'bg-white dark:bg-white/[0.05] hover:bg-slate-100 dark:hover:bg-white/[0.1] border-slate-200/90 dark:border-white/[0.1] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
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
        <div className="lg:col-span-5 rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] p-5 sm:p-6 flex flex-col justify-between shadow-xs relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-br from-indigo-500/10 via-transparent to-transparent rounded-full blur-3xl pointer-events-none" />

          <div className="space-y-4 relative z-10">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/[0.06]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                    Weekly Velocity Sprint
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Consistency tracker across 7-day milestones
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-full">
                {weeklyMilestones.daysActiveThisWeek}/{weeklyMilestones.weekTarget} target
              </span>
            </div>

            {/* 7 Daily Milestone Capsules */}
            <div className="grid grid-cols-7 gap-1.5 pt-1">
              {weeklyMilestones.days.map((slot, sIdx) => (
                <div
                  key={sIdx}
                  className={cn(
                    'p-2 rounded-xl border flex flex-col items-center justify-between text-center transition-all',
                    slot.status === 'done'
                      ? 'bg-emerald-500/10 dark:bg-emerald-500/[0.08] border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                      : slot.status === 'today'
                      ? slot.count > 0
                        ? 'bg-indigo-500/15 dark:bg-indigo-500/[0.12] border-indigo-500/40 text-indigo-700 dark:text-indigo-300'
                        : 'bg-indigo-500/10 dark:bg-indigo-500/[0.08] border-indigo-500/35 text-indigo-700 dark:text-indigo-300'
                      : 'bg-slate-100/70 dark:bg-white/[0.02] border-slate-200/60 dark:border-white/[0.04] text-slate-400'
                  )}
                  title={`${slot.date}: ${slot.count} solved`}
                >
                  <span className="text-[10px] font-mono font-semibold uppercase">{slot.day}</span>
                  <div className="my-1.5">
                    {slot.status === 'done' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : slot.status === 'today' ? (
                      slot.count > 0 ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      ) : (
                        <span className="w-3 h-3 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin inline-block" />
                      )
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-white/[0.1] inline-block" />
                    )}
                  </div>
                  <span className="text-[9px] font-mono font-bold truncate">
                    {slot.count > 0 ? `${slot.count}` : slot.status === 'today' ? 'Active' : '–'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono mt-4 relative z-10">
            <span>
              Pace:{' '}
              <strong className="text-emerald-600 dark:text-emerald-400 font-bold">
                {weeklyMilestones.daysActiveThisWeek === 0
                  ? '0% · Start Sprint'
                  : `${weeklyMilestones.pacePercent}% On Track`}
              </strong>
            </span>
            <span className="text-[11px]">Daily Target: <strong className="text-slate-900 dark:text-white">3 / day</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CodingDashboardTab;
