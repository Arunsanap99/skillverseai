import React, { useMemo, useState } from 'react';
import { Code2, ArrowRight, Search, X, CheckCircle2, Sparkles, LayoutGrid, AlignLeft } from 'lucide-react';
import { DSA_TOPICS } from '../../data/dsaTopicsData';
import { useCodingPlatformStore } from '../../stores/useCodingPlatformStore';
import { QuestionsWorkspaceView } from './QuestionsWorkspaceView';
import { cn } from '../../utils/cn';

/**
 * High-Contrast, Vibrant Color Themes for Algorithmic Topics
 * Ensures beautiful, saturated, readable colored topics in both White/Light and Dark themes.
 */
const TOPIC_COLOR_THEMES = {
  blue: {
    pill: 'bg-blue-50/90 hover:bg-blue-100 text-blue-700 border-blue-200/90 dark:bg-blue-500/10 dark:hover:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/30',
    inline: 'text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-semibold',
    inlineCount: 'text-blue-600/80 dark:text-blue-400/80 font-mono',
    count: 'text-blue-600 dark:text-blue-400 font-bold',
    dot: 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]',
    badge: 'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-500/10 dark:text-blue-300 dark:border-blue-500/30',
    active: 'bg-blue-600 text-white font-bold shadow-[0_0_12px_rgba(37,99,235,0.4)] border-transparent',
    accentBorder: 'hover:border-blue-500/50',
    accentHoverText: 'group-hover:text-blue-600 dark:group-hover:text-blue-400',
  },
  purple: {
    pill: 'bg-purple-50/90 hover:bg-purple-100 text-purple-700 border-purple-200/90 dark:bg-purple-500/10 dark:hover:bg-purple-500/20 dark:text-purple-300 dark:border-purple-500/30',
    inline: 'text-purple-700 hover:text-purple-800 dark:text-purple-400 dark:hover:text-purple-300 font-semibold',
    inlineCount: 'text-purple-600/80 dark:text-purple-400/80 font-mono',
    count: 'text-purple-600 dark:text-purple-400 font-bold',
    dot: 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]',
    badge: 'bg-purple-50 text-purple-700 border-purple-200/80 dark:bg-purple-500/10 dark:text-purple-300 dark:border-purple-500/30',
    active: 'bg-purple-600 text-white font-bold shadow-[0_0_12px_rgba(147,51,234,0.4)] border-transparent',
    accentBorder: 'hover:border-purple-500/50',
    accentHoverText: 'group-hover:text-purple-600 dark:group-hover:text-purple-400',
  },
  emerald: {
    pill: 'bg-emerald-50/90 hover:bg-emerald-100 text-emerald-700 border-emerald-200/90 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30',
    inline: 'text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 font-semibold',
    inlineCount: 'text-emerald-600/80 dark:text-emerald-400/80 font-mono',
    count: 'text-emerald-600 dark:text-emerald-400 font-bold',
    dot: 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30',
    active: 'bg-emerald-600 text-white font-bold shadow-[0_0_12px_rgba(16,185,129,0.4)] border-transparent',
    accentBorder: 'hover:border-emerald-500/50',
    accentHoverText: 'group-hover:text-emerald-600 dark:group-hover:text-emerald-400',
  },
  rose: {
    pill: 'bg-rose-50/90 hover:bg-rose-100 text-rose-700 border-rose-200/90 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30',
    inline: 'text-rose-700 hover:text-rose-800 dark:text-rose-400 dark:hover:text-rose-300 font-semibold',
    inlineCount: 'text-rose-600/80 dark:text-rose-400/80 font-mono',
    count: 'text-rose-600 dark:text-rose-400 font-bold',
    dot: 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]',
    badge: 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/30',
    active: 'bg-rose-600 text-white font-bold shadow-[0_0_12px_rgba(225,29,72,0.4)] border-transparent',
    accentBorder: 'hover:border-rose-500/50',
    accentHoverText: 'group-hover:text-rose-600 dark:group-hover:text-rose-400',
  },
  amber: {
    pill: 'bg-amber-50/90 hover:bg-amber-100 text-amber-800 border-amber-200/90 dark:bg-amber-500/10 dark:hover:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30',
    inline: 'text-amber-800 hover:text-amber-900 dark:text-amber-300 dark:hover:text-amber-200 font-semibold',
    inlineCount: 'text-amber-700/80 dark:text-amber-400/80 font-mono',
    count: 'text-amber-700 dark:text-amber-400 font-bold',
    dot: 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]',
    badge: 'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30',
    active: 'bg-amber-500 text-slate-950 font-bold shadow-[0_0_12px_rgba(245,158,11,0.4)] border-transparent',
    accentBorder: 'hover:border-amber-500/50',
    accentHoverText: 'group-hover:text-amber-600 dark:group-hover:text-amber-400',
  },
  sky: {
    pill: 'bg-sky-50/90 hover:bg-sky-100 text-sky-800 border-sky-200/90 dark:bg-sky-500/10 dark:hover:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/30',
    inline: 'text-sky-800 hover:text-sky-900 dark:text-sky-400 dark:hover:text-sky-300 font-semibold',
    inlineCount: 'text-sky-700/80 dark:text-sky-400/80 font-mono',
    count: 'text-sky-700 dark:text-sky-400 font-bold',
    dot: 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]',
    badge: 'bg-sky-50 text-sky-800 border-sky-200/80 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-500/30',
    active: 'bg-sky-600 text-white font-bold shadow-[0_0_12px_rgba(14,165,233,0.4)] border-transparent',
    accentBorder: 'hover:border-sky-500/50',
    accentHoverText: 'group-hover:text-sky-600 dark:group-hover:text-sky-400',
  },
  cyan: {
    pill: 'bg-cyan-50/90 hover:bg-cyan-100 text-cyan-800 border-cyan-200/90 dark:bg-cyan-500/10 dark:hover:bg-cyan-500/20 dark:text-cyan-300 dark:border-cyan-500/30',
    inline: 'text-cyan-800 hover:text-cyan-900 dark:text-cyan-400 dark:hover:text-cyan-300 font-semibold',
    inlineCount: 'text-cyan-700/80 dark:text-cyan-400/80 font-mono',
    count: 'text-cyan-700 dark:text-cyan-400 font-bold',
    dot: 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]',
    badge: 'bg-cyan-50 text-cyan-800 border-cyan-200/80 dark:bg-cyan-500/10 dark:text-cyan-300 dark:border-cyan-500/30',
    active: 'bg-cyan-600 text-white font-bold shadow-[0_0_12px_rgba(6,182,212,0.4)] border-transparent',
    accentBorder: 'hover:border-cyan-500/50',
    accentHoverText: 'group-hover:text-cyan-600 dark:group-hover:text-cyan-400',
  },
  indigo: {
    pill: 'bg-indigo-50/90 hover:bg-indigo-100 text-indigo-700 border-indigo-200/90 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/30',
    inline: 'text-indigo-700 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 font-semibold',
    inlineCount: 'text-indigo-600/80 dark:text-indigo-400/80 font-mono',
    count: 'text-indigo-600 dark:text-indigo-400 font-bold',
    dot: 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-500/10 dark:text-indigo-300 dark:border-indigo-500/30',
    active: 'bg-indigo-600 text-white font-bold shadow-[0_0_12px_rgba(79,70,229,0.4)] border-transparent',
    accentBorder: 'hover:border-indigo-500/50',
    accentHoverText: 'group-hover:text-indigo-600 dark:group-hover:text-indigo-400',
  },
  orange: {
    pill: 'bg-orange-50/90 hover:bg-orange-100 text-orange-800 border-orange-200/90 dark:bg-orange-500/10 dark:hover:bg-orange-500/20 dark:text-orange-300 dark:border-orange-500/30',
    inline: 'text-orange-800 hover:text-orange-900 dark:text-orange-400 dark:hover:text-orange-300 font-semibold',
    inlineCount: 'text-orange-700/80 dark:text-orange-400/80 font-mono',
    count: 'text-orange-700 dark:text-orange-400 font-bold',
    dot: 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]',
    badge: 'bg-orange-50 text-orange-800 border-orange-200/80 dark:bg-orange-500/10 dark:text-orange-300 dark:border-orange-500/30',
    active: 'bg-orange-600 text-white font-bold shadow-[0_0_12px_rgba(234,88,12,0.4)] border-transparent',
    accentBorder: 'hover:border-orange-500/50',
    accentHoverText: 'group-hover:text-orange-600 dark:group-hover:text-orange-400',
  },
  teal: {
    pill: 'bg-teal-50/90 hover:bg-teal-100 text-teal-800 border-teal-200/90 dark:bg-teal-500/10 dark:hover:bg-teal-500/20 dark:text-teal-300 dark:border-teal-500/30',
    inline: 'text-teal-800 hover:text-teal-900 dark:text-teal-400 dark:hover:text-teal-300 font-semibold',
    inlineCount: 'text-teal-700/80 dark:text-teal-400/80 font-mono',
    count: 'text-teal-700 dark:text-teal-400 font-bold',
    dot: 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]',
    badge: 'bg-teal-50 text-teal-800 border-teal-200/80 dark:bg-teal-500/10 dark:text-teal-300 dark:border-teal-500/30',
    active: 'bg-teal-600 text-white font-bold shadow-[0_0_12px_rgba(13,148,136,0.4)] border-transparent',
    accentBorder: 'hover:border-teal-500/50',
    accentHoverText: 'group-hover:text-teal-600 dark:group-hover:text-teal-400',
  },
  fuchsia: {
    pill: 'bg-fuchsia-50/90 hover:bg-fuchsia-100 text-fuchsia-700 border-fuchsia-200/90 dark:bg-fuchsia-500/10 dark:hover:bg-fuchsia-500/20 dark:text-fuchsia-300 dark:border-fuchsia-500/30',
    inline: 'text-fuchsia-700 hover:text-fuchsia-800 dark:text-fuchsia-400 dark:hover:text-fuchsia-300 font-semibold',
    inlineCount: 'text-fuchsia-600/80 dark:text-fuchsia-400/80 font-mono',
    count: 'text-fuchsia-600 dark:text-fuchsia-400 font-bold',
    dot: 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]',
    badge: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200/80 dark:bg-fuchsia-500/10 dark:text-fuchsia-300 dark:border-fuchsia-500/30',
    active: 'bg-fuchsia-600 text-white font-bold shadow-[0_0_12px_rgba(192,38,211,0.4)] border-transparent',
    accentBorder: 'hover:border-fuchsia-500/50',
    accentHoverText: 'group-hover:text-fuchsia-600 dark:group-hover:text-fuchsia-400',
  },
  violet: {
    pill: 'bg-violet-50/90 hover:bg-violet-100 text-violet-700 border-violet-200/90 dark:bg-violet-500/10 dark:hover:bg-violet-500/20 dark:text-violet-300 dark:border-violet-500/30',
    inline: 'text-violet-700 hover:text-violet-800 dark:text-violet-400 dark:hover:text-violet-300 font-semibold',
    inlineCount: 'text-violet-600/80 dark:text-violet-400/80 font-mono',
    count: 'text-violet-600 dark:text-violet-400 font-bold',
    dot: 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]',
    badge: 'bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-500/10 dark:text-violet-300 dark:border-violet-500/30',
    active: 'bg-violet-600 text-white font-bold shadow-[0_0_12px_rgba(124,58,237,0.4)] border-transparent',
    accentBorder: 'hover:border-violet-500/50',
    accentHoverText: 'group-hover:text-violet-600 dark:group-hover:text-violet-400',
  },
  lime: {
    pill: 'bg-lime-50/90 hover:bg-lime-100 text-lime-800 border-lime-200/90 dark:bg-lime-500/10 dark:hover:bg-lime-500/20 dark:text-lime-300 dark:border-lime-500/30',
    inline: 'text-lime-800 hover:text-lime-900 dark:text-lime-400 dark:hover:text-lime-300 font-semibold',
    inlineCount: 'text-lime-700/80 dark:text-lime-400/80 font-mono',
    count: 'text-lime-700 dark:text-lime-400 font-bold',
    dot: 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]',
    badge: 'bg-lime-50 text-lime-800 border-lime-200/80 dark:bg-lime-500/10 dark:text-lime-300 dark:border-lime-500/30',
    active: 'bg-lime-600 text-white font-bold shadow-[0_0_12px_rgba(101,163,13,0.4)] border-transparent',
    accentBorder: 'hover:border-lime-500/50',
    accentHoverText: 'group-hover:text-lime-600 dark:group-hover:text-lime-400',
  },
};

/**
 * Curated color palette mapping for each topic
 * Ensures distinct, rich colors without repetitive adjacent colors.
 */
const TOPIC_EXACT_COLORS = {
  array: 'blue',
  string: 'purple',
  'hash-table': 'emerald',
  math: 'amber',
  'dynamic-programming': 'rose',
  sorting: 'sky',
  greedy: 'orange',
  'depth-first-search': 'indigo',
  'binary-search': 'cyan',
  'breadth-first-search': 'violet',
  matrix: 'teal',
  tree: 'emerald',
  'two-pointers': 'blue',
  'bit-manipulation': 'fuchsia',
  'prefix-sum': 'lime',
  'heap-priority-queue': 'rose',
  database: 'cyan',
  simulation: 'amber',
  counting: 'purple',
  stack: 'indigo',
  'binary-tree': 'emerald',
  'graph-theory': 'violet',
  'sliding-window': 'orange',
  design: 'teal',
  enumeration: 'sky',
  backtracking: 'rose',
  'union-find': 'amber',
  'linked-list': 'blue',
  'monotonic-stack': 'fuchsia',
  'ordered-set': 'purple',
  'number-theory': 'lime',
  'segment-tree': 'indigo',
  trie: 'teal',
  'divide-and-conquer': 'orange',
  graph: 'violet',
  queue: 'cyan',
  recursion: 'rose',
  combinatorics: 'amber',
  'binary-search-tree': 'emerald',
  bitmask: 'fuchsia',
  memoization: 'rose',
  'hash-function': 'teal',
  geometry: 'amber',
  'string-matching': 'purple',
  'topological-sort': 'indigo',
  'binary-indexed-tree': 'lime',
  'shortest-path': 'rose',
  'rolling-hash': 'cyan',
  'game-theory': 'orange',
  'data-stream': 'blue',
  interactive: 'emerald',
  brainteaser: 'amber',
  'monotonic-queue': 'fuchsia',
  'doubly-linked-list': 'blue',
  'merge-sort': 'sky',
  randomized: 'purple',
  'counting-sort': 'lime',
  iterator: 'teal',
  'sweep-line': 'orange',
  'bucket-sort': 'cyan',
  'suffix-array': 'indigo',
  quickselect: 'rose',
  'minimum-spanning-tree': 'emerald',
  'probability-and-statistics': 'amber',
  concurrency: 'violet',
  shell: 'sky',
  'line-sweep': 'orange',
  'reservoir-sampling': 'purple',
  'radix-sort': 'cyan',
  'eulerian-circuit': 'amber',
  sort: 'sky',
  'strongly-connected-component': 'violet',
  'biconnected-component': 'indigo',
  'rejection-sampling': 'fuchsia',
};

const getTopicTheme = (topic) => {
  const tid = (topic?.id || '').toLowerCase();
  const exactColor = TOPIC_EXACT_COLORS[tid];
  if (exactColor && TOPIC_COLOR_THEMES[exactColor]) {
    return TOPIC_COLOR_THEMES[exactColor];
  }
  const fallback = (topic?.color || '').toLowerCase();
  return TOPIC_COLOR_THEMES[fallback] || TOPIC_COLOR_THEMES.blue;
};

export const TopicWisePracticeTab = () => {
  const {
    selectedTopicDetail,
    setSelectedTopicDetail,
    problems = [],
    solvedMap = {},
  } = useCodingPlatformStore();

  const [topicSearch, setTopicSearch] = useState('');
  const [showAllPills, setShowAllPills] = useState(false);
  const [viewMode, setViewMode] = useState('pills'); // 'pills' | 'flow'

  const top74Topics = useMemo(() => {
    return DSA_TOPICS.slice(0, 74);
  }, []);

  // Filter topics by search query
  const filteredTopics = useMemo(() => {
    if (!topicSearch.trim()) return top74Topics;
    const q = topicSearch.toLowerCase().trim();
    return top74Topics.filter((t) => t.name.toLowerCase().includes(q));
  }, [top74Topics, topicSearch]);

  // Compute solved count per topic
  const topicSolvedCounts = useMemo(() => {
    const counts = {};
    problems.forEach((p) => {
      if (solvedMap[p.id] && p.topics) {
        p.topics.forEach((t) => {
          const norm = t.toLowerCase();
          counts[norm] = (counts[norm] || 0) + 1;
        });
      }
    });
    return counts;
  }, [problems, solvedMap]);

  // Filter problems for selected topic
  const selectedTopicProblems = useMemo(() => {
    if (!selectedTopicDetail) return [];
    return problems.filter((p) =>
      p.topics?.some((t) => t.toLowerCase() === selectedTopicDetail.name.toLowerCase())
    );
  }, [problems, selectedTopicDetail]);

  // When a topic is clicked, render the Clean LeetCode-style Problem Table
  if (selectedTopicDetail) {
    return (
      <div className="space-y-3 animate-in fade-in duration-150">
        {/* Quick topic navigation pills with vibrant colors */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 pb-2 border-b border-slate-200/90 dark:border-white/[0.08]">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase font-mono mr-1 flex-shrink-0">
            TOPICS:
          </span>
          {top74Topics.slice(0, 24).map((t) => {
            const isActive = selectedTopicDetail.id === t.id;
            const theme = getTopicTheme(t);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTopicDetail(t)}
                className={cn(
                  'px-3 py-1 rounded-full text-xs transition-all cursor-pointer flex-shrink-0 font-medium border shadow-2xs',
                  isActive
                    ? theme.active
                    : theme.pill
                )}
              >
                {t.name}
              </button>
            );
          })}
        </div>

        <QuestionsWorkspaceView
          title={selectedTopicDetail.name}
          subtitle={`Curated questions covering ${selectedTopicDetail.name}`}
          type="topic"
          onBack={() => setSelectedTopicDetail(null)}
          allQuestions={selectedTopicProblems}
        />
      </div>
    );
  }

  const displayedPills = showAllPills ? filteredTopics : filteredTopics.slice(0, 32);

  return (
    <div className="space-y-4 animate-in fade-in duration-150">
      {/* 1. Header & Fast Topic Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Code2 className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
            Algorithmic Topics
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            74 curated topic domains covering core data structures and competitive programming
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View Mode Toggle: Pill Chips vs Inline Flow */}
          <div className="hidden sm:flex items-center bg-slate-100 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] rounded-xl p-0.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setViewMode('pills')}
              title="Colored Pill Badges"
              className={cn(
                'flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                viewMode === 'pills'
                  ? 'bg-white dark:bg-white/[0.1] text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              )}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Pills</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('flow')}
              title="Inline Text Flow"
              className={cn(
                'flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                viewMode === 'flow'
                  ? 'bg-white dark:bg-white/[0.1] text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              )}
            >
              <AlignLeft className="w-3.5 h-3.5" />
              <span>Flow</span>
            </button>
          </div>

          {/* Search input for topics */}
          <div className="relative w-full sm:w-60">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              value={topicSearch}
              onChange={(e) => setTopicSearch(e.target.value)}
              placeholder="Filter 74 topics..."
              className="w-full bg-white dark:bg-[#0C101A] border border-slate-200/90 dark:border-white/[0.08] rounded-xl pl-9 pr-8 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 transition-colors shadow-2xs"
            />
            {topicSearch && (
              <button
                type="button"
                onClick={() => setTopicSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. TOP COLORED TOPIC CLOUD (Vivid, distinct colored tags matching user request) */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-[#0C101A] border border-slate-200/90 dark:border-white/[0.08] shadow-xs space-y-3">
        <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-white/[0.04]">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Algorithmic Domains ({displayedPills.length})
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-400 font-semibold border border-slate-200/60 dark:border-white/[0.06]">
              {showAllPills ? 'Showing All 74' : 'Popular 32'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowAllPills(!showAllPills)}
            className="text-[11px] font-mono font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer flex items-center gap-1"
          >
            {showAllPills ? 'Show Top 32 Topics ↑' : 'Show All 74 Topics ↓'}
          </button>
        </div>

        {/* View Mode 1: Colored Pill Chips (Default modern SaaS badges) */}
        {viewMode === 'pills' && (
          <div className="flex flex-wrap gap-2 items-center pt-1">
            {displayedPills.map((topic) => {
              const solved = topicSolvedCounts[topic.name.toLowerCase()] || 0;
              const theme = getTopicTheme(topic);

              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => setSelectedTopicDetail(topic)}
                  className={cn(
                    'px-3 py-1.5 rounded-full border text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs group hover:-translate-y-0.5 hover:shadow-xs',
                    theme.pill
                  )}
                >
                  <span>{topic.name}</span>
                  <span className={cn('text-[10px] font-mono', theme.count)}>
                    ({topic.count})
                  </span>
                  {solved > 0 && (
                    <span
                      className={cn('w-2 h-2 rounded-full animate-pulse', theme.dot)}
                      title={`${solved} solved`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* View Mode 2: Inline Flow (Exact layout from user screenshot, with vibrant distinct colors!) */}
        {viewMode === 'flow' && (
          <div className="flex flex-wrap gap-x-3.5 gap-y-2 items-center pt-1 leading-relaxed text-xs">
            {displayedPills.map((topic) => {
              const solved = topicSolvedCounts[topic.name.toLowerCase()] || 0;
              const theme = getTopicTheme(topic);

              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => setSelectedTopicDetail(topic)}
                  className={cn(
                    'inline-flex items-center gap-1 transition-all cursor-pointer group hover:-translate-y-0.5 px-1 py-0.5 rounded hover:bg-slate-100/70 dark:hover:bg-white/[0.05]',
                    theme.inline
                  )}
                >
                  <span className="font-semibold group-hover:underline underline-offset-2">
                    {topic.name}
                  </span>
                  <span className={cn('text-[11px]', theme.inlineCount)}>
                    ({topic.count})
                  </span>
                  {solved > 0 && (
                    <span
                      className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] inline-block ml-0.5 animate-pulse"
                      title={`${solved} solved`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. "All Topics" 3-Column Grid */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300 tracking-wide uppercase font-mono">
            {topicSearch ? `Matching Topics (${filteredTopics.length})` : 'All Topics Directory'}
          </h2>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {filteredTopics.length} Domains
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredTopics.map((topic) => {
            const solved = topicSolvedCounts[topic.name.toLowerCase()] || 0;
            const percent = Math.min(100, Math.round((solved / topic.count) * 100));
            const theme = getTopicTheme(topic);

            return (
              <div
                key={topic.id}
                onClick={() => setSelectedTopicDetail(topic)}
                className={cn(
                  'group p-3.5 rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(0,0,0,0.08)] dark:hover:shadow-[0_12px_30px_rgba(0,0,0,0.5)] transition-all duration-200 cursor-pointer flex flex-col justify-between gap-3 shadow-xs',
                  theme.accentBorder
                )}
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span className={cn('text-[10px] font-mono font-bold px-2 py-0.5 rounded border', theme.badge)}>
                        {topic.category || 'DSA'}
                      </span>
                    </div>
                    <h4 className={cn('text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate transition-colors', theme.accentHoverText)}>
                      {topic.name}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                      {topic.count} problems
                    </p>
                  </div>

                  <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.06] flex items-center justify-center text-slate-400 group-hover:text-emerald-500 dark:group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all flex-shrink-0">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>

                {/* Real Live Progress Indicator */}
                <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-2 text-[10px] font-mono">
                  <span className={solved > 0 ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-400 dark:text-slate-500'}>
                    {solved > 0 ? `${solved} / ${topic.count} solved (${percent}%)` : 'Not started'}
                  </span>
                  <div className="w-16 h-1.5 bg-slate-100 dark:bg-white/[0.06] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 dark:bg-emerald-400 rounded-full transition-all duration-300"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default TopicWisePracticeTab;
