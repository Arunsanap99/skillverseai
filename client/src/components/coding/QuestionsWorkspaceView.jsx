import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  Search,
  Check,
  Bookmark,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Shuffle,
  X,
  Tag,
  Building2,
  Sparkles,
} from 'lucide-react';
import { CompanyLogo } from './CompanyLogo';
import { useCodingPlatformStore } from '../../stores/useCodingPlatformStore';
import { cn } from '../../utils/cn';

/**
 * Tier-1 top tech company priority list for display ranking
 */
const TOP_TECH_TIER = [
  'google', 'amazon', 'meta', 'facebook', 'microsoft', 'apple', 'netflix', 'uber',
  'bloomberg', 'nvidia', 'adobe', 'airbnb', 'stripe', 'spotify', 'twitter', 'x',
  'linkedin', 'oracle', 'cisco', 'goldman sachs', 'salesforce', 'atlassian', 'bytedance'
];

export const getDisplayCompanies = (companies = []) => {
  if (!companies || companies.length === 0) return [];
  return [...companies].sort((a, b) => {
    const aNorm = a.toLowerCase().trim();
    const bNorm = b.toLowerCase().trim();
    const aIdx = TOP_TECH_TIER.indexOf(aNorm);
    const bIdx = TOP_TECH_TIER.indexOf(bNorm);
    if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
    if (aIdx !== -1) return -1;
    if (bIdx !== -1) return 1;
    return a.localeCompare(b);
  });
};

/**
 * MiniCompanyBadge
 * Micro company badge matching authentic real-world brand marks:
 * Full Light & Dark theme support.
 */
const MiniCompanyBadge = ({ companyName }) => {
  const norm = (companyName || '').toLowerCase().trim();
  const letter = (companyName || '?')[0].toUpperCase();

  // Amazon: Black 'a' with smile arrow on white tile
  if (norm === 'amazon') {
    return (
      <div
        title="Amazon"
        className="w-6 h-6 rounded-md bg-white border border-slate-200/90 dark:border-[#24324E] flex flex-col items-center justify-center p-0.5 flex-shrink-0 shadow-2xs"
      >
        <span className="font-bold text-slate-900 text-xs font-sans tracking-tighter leading-none">
          a
        </span>
        <svg viewBox="0 0 40 10" className="w-3 h-1 -mt-0.5">
          <path
            d="M 4 2 Q 20 9 36 3"
            fill="none"
            stroke="#FF9900"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  // Google: 'G' emblem
  if (norm === 'google') {
    return (
      <div
        title="Google"
        className="w-6 h-6 rounded-md bg-white border border-slate-200/90 dark:border-[#24324E] flex items-center justify-center p-0.5 flex-shrink-0 shadow-2xs font-bold text-xs"
      >
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5">
          <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z" />
          <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.14-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
        </svg>
      </div>
    );
  }

  // Meta / Facebook: Meta infinity loop
  if (norm === 'meta' || norm === 'facebook') {
    return (
      <div
        title={companyName}
        className="w-6 h-6 rounded-md bg-[#0081FB] text-white flex items-center justify-center flex-shrink-0 shadow-2xs p-0.5"
      >
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="white">
          <path d="M16.98 6c-1.65 0-3.08.79-4.98 2.87C10.1 6.79 8.67 6 7.02 6 3.6 6 1 8.79 1 12.35 1 15.8 3.5 18 6.8 18c1.8 0 3.37-.88 5.2-3.05 1.83 2.17 3.4 3.05 5.2 3.05 3.3 0 5.8-2.2 5.8-5.65C23 8.79 20.4 6 16.98 6zm-10.18 9.9c-2.12 0-3.8-1.57-3.8-3.55 0-2.07 1.7-3.65 3.82-3.65 1.25 0 2.37.64 3.82 2.39-1.42 1.94-2.58 4.81-3.84 4.81zm10.38 0c-1.26 0-2.42-2.87-3.84-4.81 1.45-1.75 2.57-2.39 3.82-2.39 2.12 0 3.82 1.58 3.82 3.65 0 1.98-1.68 3.55-3.8 3.55z" />
        </svg>
      </div>
    );
  }

  // Microsoft: 4-color grid
  if (norm === 'microsoft') {
    return (
      <div
        title="Microsoft"
        className="w-6 h-6 rounded-md bg-white border border-slate-200/90 dark:border-[#24324E] flex items-center justify-center p-1 flex-shrink-0 shadow-2xs"
      >
        <div className="grid grid-cols-2 gap-0.5 w-3 h-3">
          <div className="bg-[#F25022]" />
          <div className="bg-[#7FBA00]" />
          <div className="bg-[#00A4EF]" />
          <div className="bg-[#FFB900]" />
        </div>
      </div>
    );
  }

  // Apple: Monochrome mark
  if (norm === 'apple') {
    return (
      <div
        title="Apple"
        className="w-6 h-6 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center flex-shrink-0 shadow-2xs text-[11px]"
      >
        <span></span>
      </div>
    );
  }

  // Netflix: Red N
  if (norm === 'netflix') {
    return (
      <div
        title="Netflix"
        className="w-6 h-6 rounded-md bg-black text-[#E50914] flex items-center justify-center flex-shrink-0 shadow-2xs font-extrabold text-xs font-sans"
      >
        <span>N</span>
      </div>
    );
  }

  // Uber
  if (norm === 'uber') {
    return (
      <div
        title="Uber"
        className="w-6 h-6 rounded-md bg-black text-white flex items-center justify-center flex-shrink-0 shadow-2xs font-bold text-[9px] font-sans"
      >
        <span>U</span>
      </div>
    );
  }

  // Adobe: Red A
  if (norm === 'adobe') {
    return (
      <div
        title="Adobe"
        className="w-6 h-6 rounded-md bg-[#eb1000] text-white flex items-center justify-center flex-shrink-0 shadow-2xs font-black text-xs font-sans"
      >
        <span>A</span>
      </div>
    );
  }

  // Airbnb: Coral
  if (norm === 'airbnb') {
    return (
      <div
        title="Airbnb"
        className="w-6 h-6 rounded-md bg-[#FF5A5F] text-white flex items-center justify-center flex-shrink-0 shadow-2xs font-bold text-xs"
      >
        <svg viewBox="0 0 32 32" className="w-3.5 h-3.5" fill="white">
          <path d="M16 1c-4.4 0-8 3.6-8 8 0 4.2 3.6 9.6 8 16 4.4-6.4 8-11.8 8-16 0-4.4-3.6-8-8-8zm0 12c-2.2 0-4-1.8-4-4s1.8-4 4-4 4 1.8 4 4-1.8 4-4 4z" />
        </svg>
      </div>
    );
  }

  // Nvidia: Green NV
  if (norm === 'nvidia') {
    return (
      <div
        title="Nvidia"
        className="w-6 h-6 rounded-md bg-black border border-[#76B900]/40 text-[#76B900] flex items-center justify-center flex-shrink-0 shadow-2xs font-mono font-bold text-[9px]"
      >
        <span>NV</span>
      </div>
    );
  }

  // Twitter / X
  if (norm === 'twitter' || norm === 'x') {
    return (
      <div
        title="Twitter / X"
        className="w-6 h-6 rounded-md bg-black text-white flex items-center justify-center flex-shrink-0 shadow-2xs font-bold text-[10px]"
      >
        <span>𝕏</span>
      </div>
    );
  }

  // Bloomberg
  if (norm === 'bloomberg') {
    return (
      <div
        title="Bloomberg"
        className="w-6 h-6 rounded-md bg-black text-white flex items-center justify-center flex-shrink-0 shadow-2xs font-serif font-bold text-[11px]"
      >
        <span>B</span>
      </div>
    );
  }

  // Stripe
  if (norm === 'stripe') {
    return (
      <div
        title="Stripe"
        className="w-6 h-6 rounded-md bg-[#635BFF] text-white flex items-center justify-center flex-shrink-0 shadow-2xs font-serif font-black text-xs"
      >
        <span>S</span>
      </div>
    );
  }

  // Dynamic Tint for all other companies (avoids identical boring monochrome tiles)
  const colors = [
    'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/25',
    'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/25',
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/25',
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/25',
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/25',
    'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/25',
  ];
  const charCode = norm.charCodeAt(0) || 65;
  const colorClass = colors[charCode % colors.length];

  return (
    <div
      title={companyName}
      className={cn(
        'w-6 h-6 rounded-md border flex items-center justify-center font-sans font-semibold text-[10px] flex-shrink-0 shadow-2xs',
        colorClass
      )}
    >
      {letter}
    </div>
  );
};

/**
 * ProblemStatusDropdown
 * Provides 1-click cycling (Not Started ➔ Attempting ➔ Solved)
 * AND a dropdown menu to directly choose any status with instant cloud sync.
 */
const ProblemStatusDropdown = ({ probId, isSolved, isAttempting, onCycle, onSetStatus }) => {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div className="relative inline-flex items-center justify-center" ref={dropdownRef}>
      <div className="inline-flex items-center rounded-lg shadow-2xs border border-slate-200/90 dark:border-[#24324E] overflow-hidden">
          {/* Main status button: click cycles status */}
        <button
          type="button"
          onClick={() => onCycle && onCycle(probId)}
          title="Click to cycle: Not Started ➔ Attempting ➔ Solved"
          className={cn(
            'px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap',
            isSolved
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/25'
              : isAttempting
                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400 hover:bg-amber-500/25'
                : 'bg-slate-100 dark:bg-[#151E35] text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/80 dark:hover:bg-[#1A2540]'
          )}
        >
          {isSolved ? (
            <>
              <Check className="w-3 h-3 stroke-[3]" />
              <span>Solved</span>
            </>
          ) : isAttempting ? (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              <span>Attempting</span>
            </>
          ) : (
            <span>Not Started</span>
          )}
        </button>

        {/* Dropdown toggle chevron */}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          title="Change status directly"
          className={cn(
            'px-1.5 py-1.5 border-l border-slate-200/90 dark:border-[#24324E] text-xs transition-colors cursor-pointer',
            isSolved
              ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/30'
              : isAttempting
                ? 'bg-amber-500/20 text-amber-700 dark:text-amber-400 hover:bg-amber-500/30'
                : 'bg-slate-100 dark:bg-[#151E35] text-slate-400 hover:text-slate-700 dark:hover:text-white'
          )}
        >
          <ChevronDown className={cn('w-3 h-3 transition-transform', open && 'rotate-180')} />
        </button>
      </div>

      {/* Dropdown popover */}
      {open && (
        <div className="absolute right-0 top-full mt-1 w-36 rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] shadow-lg py-1 z-30 animate-in fade-in zoom-in-95 duration-100">
          <button
            type="button"
            onClick={() => {
              onSetStatus && onSetStatus(probId, 'not_started');
              setOpen(false);
            }}
            className="w-full text-left px-3 py-1.5 text-xs text-slate-700 dark:text-[#A8B5CA] hover:bg-slate-100 dark:hover:bg-[#1A2540] flex items-center gap-2 cursor-pointer font-medium"
          >
            <span className="w-2 h-2 rounded-full border border-slate-400 bg-transparent" />
            <span>Not Started</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSetStatus && onSetStatus(probId, 'attempting');
              setOpen(false);
            }}
            className="w-full text-left px-3 py-1.5 text-xs text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10 flex items-center gap-2 cursor-pointer font-medium"
          >
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <span>Attempting</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSetStatus && onSetStatus(probId, 'solved');
              setOpen(false);
            }}
            className="w-full text-left px-3 py-1.5 text-xs text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 flex items-center gap-2 cursor-pointer font-medium"
          >
            <Check className="w-3 h-3 stroke-[2.5]" />
            <span>Solved</span>
          </button>
        </div>
      )}
    </div>
  );
};

/**
 * QuestionsWorkspaceView
 * Beautiful, clean, modern LeetCode-style problem list matching user reference:
 * - Columns: # | Title | Difficulty | COMPANIES | LINK | STATUS
 * - Interactive STATUS button: [ Not Started ] -> [ Solved ] with instant cloud sync
 * - Dedicated LINK [↗] column
 * - Quick search, filters, pagination, and full Light & Dark mode support
 */
export const QuestionsWorkspaceView = ({
  title,
  subtitle,
  type = 'topic', // 'topic' | 'company' | 'solved' | 'saved' | 'in_progress' | 'neetcode'
  backLabel,
  onBack,
  allQuestions = [],
  patterns = [],
  initialDifficultyFilter = 'All',
  initialStatusFilter = 'All',
}) => {
  const solvedMap = useCodingPlatformStore((s) => s.solvedMap || {});
  const attemptingMap = useCodingPlatformStore((s) => s.attemptingMap || {});
  const bookmarkedMap = useCodingPlatformStore((s) => s.bookmarkedMap || {});
  const toggleSolved = useCodingPlatformStore((s) => s.toggleSolved);
  const setProblemStatus = useCodingPlatformStore((s) => s.setProblemStatus);
  const cycleProblemStatus = useCodingPlatformStore((s) => s.cycleProblemStatus);
  const toggleBookmark = useCodingPlatformStore((s) => s.toggleBookmark);
  const openProblemSolver = useCodingPlatformStore((s) => s.openProblemSolver);

  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState(initialDifficultyFilter);
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [patternFilter, setPatternFilter] = useState('All');
  const [sortBy, setSortBy] = useState('default');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  useEffect(() => {
    setPatternFilter('All');
    setCurrentPage(1);
  }, [title]);

  // Real-time computed progress
  const stats = useMemo(() => {
    let easy = 0, medium = 0, hard = 0;
    let solved = 0, attempting = 0, easySolved = 0, mediumSolved = 0, hardSolved = 0;

    allQuestions.forEach((p) => {
      const isSolved = !!solvedMap[p.id];
      const isAttempting = !!attemptingMap[p.id];
      if (isSolved) solved++;
      if (isAttempting) attempting++;

      if (p.difficulty === 'Easy') {
        easy++;
        if (isSolved) easySolved++;
      } else if (p.difficulty === 'Medium') {
        medium++;
        if (isSolved) mediumSolved++;
      } else if (p.difficulty === 'Hard') {
        hard++;
        if (isSolved) hardSolved++;
      }
    });

    const total = allQuestions.length || 1;
    const percent = Math.round((solved / total) * 100);

    return { total: allQuestions.length, solved, attempting, percent, easy, easySolved, medium, mediumSolved, hard, hardSolved };
  }, [allQuestions, solvedMap, attemptingMap]);

  // Filter & sort questions
  const filteredQuestions = useMemo(() => {
    return allQuestions
      .filter((p) => {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchTitle = (p.title || '').toLowerCase().includes(q);
          const matchId = String(p.id).includes(q);
          const matchTopic = (p.topics || []).some((t) => t.toLowerCase().includes(q));
          const matchPattern = (p.pattern || '').toLowerCase().includes(q);
          const matchCompany = (p.companies || []).some((c) => c.toLowerCase().includes(q));
          if (!matchTitle && !matchId && !matchTopic && !matchPattern && !matchCompany) return false;
        }

        if (patternFilter !== 'All' && p.pattern !== patternFilter) return false;
        if (difficultyFilter !== 'All' && p.difficulty !== difficultyFilter) return false;
        if (statusFilter === 'Solved' && !solvedMap[p.id]) return false;
        if (statusFilter === 'Attempting' && !attemptingMap[p.id]) return false;
        if (statusFilter === 'NotStarted' && (solvedMap[p.id] || attemptingMap[p.id])) return false;
        if (statusFilter === 'Bookmarked' && !bookmarkedMap[p.id]) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'companies_desc') {
          return (b.companies?.length || 0) - (a.companies?.length || 0);
        }
        if (sortBy === 'diff_asc') {
          const o = { Easy: 1, Medium: 2, Hard: 3 };
          return (o[a.difficulty] || 2) - (o[b.difficulty] || 2);
        }
        if (sortBy === 'diff_desc') {
          const o = { Easy: 1, Medium: 2, Hard: 3 };
          return (o[b.difficulty] || 2) - (o[a.difficulty] || 2);
        }
        if (sortBy === 'title_asc') {
          return a.title.localeCompare(b.title);
        }
        if (sortBy === 'id_asc') {
          return a.id - b.id;
        }
        if (type === 'neetcode' && a.order && b.order) {
          return a.order - b.order;
        }
        return (parseFloat(b.frequency) || 0) - (parseFloat(a.frequency) || 0);
      });
  }, [allQuestions, searchQuery, difficultyFilter, statusFilter, patternFilter, sortBy, type, solvedMap, attemptingMap, bookmarkedMap]);

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / pageSize));
  const paginatedList = filteredQuestions.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  // "Pick One" random problem helper
  const handlePickRandom = () => {
    if (!filteredQuestions.length) return;
    const randomIndex = Math.floor(Math.random() * filteredQuestions.length);
    const randomProblem = filteredQuestions[randomIndex];
    if (randomProblem?.link) {
      window.open(randomProblem.link, '_blank');
    }
  };

  return (
    <div className="space-y-3.5 animate-in fade-in duration-150 w-full max-w-[1920px] mx-auto">
      {/* 1. Header Banner */}
      <div className="p-3.5 sm:p-4 rounded-2xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] shadow-xs space-y-2.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-[#B4BFD6] dark:hover:text-white transition-colors cursor-pointer group"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
          <span>Back to {backLabel || (type === 'company' ? 'Companies Directory' : type === 'topic' ? 'Topics Directory' : 'Dashboard')}</span>
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-0.5">
          <div className="flex items-center gap-3">
            {type === 'company' ? (
              <CompanyLogo name={title} className="w-10 h-10 rounded-xl shadow-xs" />
            ) : type === 'solved' ? (
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/25 shadow-xs flex-shrink-0">
                <Check className="w-5 h-5 stroke-[2.5]" />
              </div>
            ) : type === 'saved' ? (
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/25 shadow-xs flex-shrink-0">
                <Bookmark className="w-5 h-5" />
              </div>
            ) : type === 'in_progress' ? (
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center border border-cyan-500/25 shadow-xs flex-shrink-0">
                <Shuffle className="w-5 h-5" />
              </div>
            ) : (
              <div className="w-10 h-10 rounded-xl bg-[#5064F5]/10 text-[#5064F5] dark:text-[#748BFF] flex items-center justify-center border border-[#5064F5]/20 shadow-xs flex-shrink-0">
                <Tag className="w-5 h-5" />
              </div>
            )}
            <div>
              <h1
                style={{ fontFamily: "'Poppins', 'Inter', sans-serif" }}
                className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F4F6FC] tracking-[-0.02em]"
              >
                {title}
              </h1>
              <p className="text-xs text-slate-500 dark:text-[#B4BFD6] mt-0.5 font-sans">
                {allQuestions.length.toLocaleString()} Questions &bull; {subtitle || (type === 'company' ? 'Technical Interview Practice' : 'Data Structures & Algorithms')}
              </p>
            </div>
          </div>

          {/* Inline Difficulty Badges */}
          <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-sans tabular-nums self-start sm:self-auto flex-wrap">
            <span className="text-slate-500 dark:text-[#B4BFD6] mr-1 font-medium">
              Solved: <strong className="text-[#5064F5] dark:text-[#748BFF] font-bold">{stats.solved}</strong> / {stats.total} ({stats.percent}%)
            </span>
            {stats.attempting > 0 && (
              <span className="px-2 py-0.5 rounded-md font-semibold text-[11px] bg-amber-50 dark:bg-amber-500/10 text-[#B45309] dark:text-[#FFC01E] border border-amber-200/60 dark:border-amber-500/20">
                Attempting: {stats.attempting}
              </span>
            )}
            <span className="px-2 py-0.5 rounded-md font-semibold text-[11px] bg-emerald-50 dark:bg-emerald-500/10 text-[#008A70] dark:text-[#00B8A3] border border-emerald-200/60 dark:border-emerald-500/20">
              Easy: {stats.easySolved}/{stats.easy}
            </span>
            <span className="px-2 py-0.5 rounded-md font-semibold text-[11px] bg-amber-50 dark:bg-amber-500/10 text-[#B45309] dark:text-[#FFC01E] border border-amber-200/60 dark:border-amber-500/20">
              Med: {stats.mediumSolved}/{stats.medium}
            </span>
            <span className="px-2 py-0.5 rounded-md font-semibold text-[11px] bg-rose-50 dark:bg-rose-500/10 text-[#BE123C] dark:text-[#FF375F] border border-rose-200/60 dark:border-rose-500/20">
              Hard: {stats.hardSolved}/{stats.hard}
            </span>
          </div>
        </div>

        {/* Minimal Progress Bar */}
        <div className="w-full h-1.5 bg-slate-100 dark:bg-[#151E35] rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#5064F5] to-[#748BFF] transition-all duration-300 rounded-full"
            style={{ width: `${Math.max(stats.percent, stats.solved > 0 ? 2 : 0)}%` }}
          />
        </div>
      </div>

      {/* 2. Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
        {/* Search */}
        <div className="relative w-full lg:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 dark:text-[#77869D]" />
          <input
            type="text"
            placeholder="Search questions or companies..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-white dark:bg-[#11182B] border border-slate-200/90 dark:border-[#24324E] rounded-xl pl-9 pr-7 py-2 text-xs text-slate-900 dark:text-[#F4F6FC] placeholder:text-slate-400 focus:outline-none focus:border-[#5064F5] transition-colors shadow-2xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Pills & Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Difficulty Filter */}
          <div className="flex items-center bg-slate-100 dark:bg-[#11182B] border border-slate-200/90 dark:border-[#24324E] rounded-xl p-1 text-[11px] sm:text-xs overflow-x-auto no-scrollbar max-w-full">
            {['All', 'Easy', 'Medium', 'Hard'].map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => {
                  setDifficultyFilter(diff);
                  setCurrentPage(1);
                }}
                className={cn(
                  'px-2.5 sm:px-3 py-1 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap',
                  difficultyFilter === diff
                    ? diff === 'Easy'
                      ? 'bg-white dark:bg-emerald-500/20 text-[#008A70] dark:text-[#00B8A3] font-bold shadow-2xs'
                      : diff === 'Medium'
                        ? 'bg-white dark:bg-amber-500/20 text-[#B45309] dark:text-[#FFC01E] font-bold shadow-2xs'
                        : diff === 'Hard'
                          ? 'bg-white dark:bg-rose-500/20 text-[#BE123C] dark:text-[#FF375F] font-bold shadow-2xs'
                          : 'bg-[#5064F5] text-white font-bold shadow-2xs'
                    : 'text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white'
                )}
              >
                {diff}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <div className="flex items-center bg-slate-100 dark:bg-[#11182B] border border-slate-200/90 dark:border-[#24324E] rounded-xl p-1 text-[11px] sm:text-xs overflow-x-auto no-scrollbar max-w-full">
            {[
              { id: 'All', label: 'All' },
              { id: 'NotStarted', label: 'Not Started' },
              { id: 'Attempting', label: 'Attempting' },
              { id: 'Solved', label: 'Solved' },
              { id: 'Bookmarked', label: '★' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setStatusFilter(s.id);
                  setCurrentPage(1);
                }}
                className={cn(
                  'px-2 sm:px-3 py-1 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap',
                  statusFilter === s.id
                    ? 'bg-[#5064F5] text-white font-bold shadow-2xs'
                    : 'text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white'
                )}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Sort Dropdown + Pick Random Grouped Together */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="flex-1 sm:flex-initial bg-white dark:bg-[#11182B] border border-slate-200/90 dark:border-[#24324E] rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-[#A8B5CA] focus:outline-none focus:border-[#5064F5] cursor-pointer font-medium shadow-2xs"
            >
              <option value="default">Most Frequent</option>
              <option value="companies_desc">Most Companies</option>
              <option value="diff_asc">Difficulty: Easy → Hard</option>
              <option value="diff_desc">Difficulty: Hard → Easy</option>
              <option value="title_asc">Title: A → Z</option>
              <option value="id_asc">ID: Ascending</option>
            </select>

            <button
              type="button"
              onClick={handlePickRandom}
              title="Pick a random problem"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] hover:bg-slate-50 dark:hover:bg-[#1A2540] text-slate-700 dark:text-[#A8B5CA] hover:text-[#5064F5] dark:hover:text-[#748BFF] text-xs font-semibold transition-colors cursor-pointer shadow-2xs shrink-0 whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Pick One</span>
            </button>
          </div>
        </div>
      </div>

      {/* Optional Curated Pattern Filter Strip (e.g., NeetCode 18 Core Patterns) */}
      {patterns.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1.5 px-2.5 rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] shadow-2xs">
          <button
            type="button"
            onClick={() => {
              setPatternFilter('All');
              setCurrentPage(1);
            }}
            className={cn(
              'px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0',
              patternFilter === 'All'
                ? 'bg-[#5064F5] text-white shadow-2xs'
                : 'text-slate-600 dark:text-[#B4BFD6] hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#151E35]'
            )}
          >
            All Patterns ({allQuestions.length})
          </button>
          {patterns.map((pat) => {
            const count = allQuestions.filter((q) => q.pattern === pat).length;
            if (!count) return null;
            const active = patternFilter === pat;
            return (
              <button
                key={pat}
                type="button"
                onClick={() => {
                  setPatternFilter(pat);
                  setCurrentPage(1);
                }}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0',
                  active
                    ? 'bg-[#5064F5] text-white shadow-2xs'
                    : 'text-slate-600 dark:text-[#B4BFD6] hover:text-[#5064F5] dark:hover:text-[#748BFF] hover:bg-slate-100 dark:hover:bg-[#151E35]'
                )}
              >
                {pat} <span className={cn('ml-0.5 text-[10px]', active ? 'text-white/80' : 'text-slate-400')}>({count})</span>
              </button>
            );
          })}
        </div>
      )}

      {/* 3. Mobile Card List (< md) + Desktop Full Table (md+) */}
      {allQuestions.length === 0 ? (
        <div className="py-16 text-center space-y-2 text-slate-500 bg-white dark:bg-[#11182B] rounded-xl border border-slate-200/90 dark:border-[#24324E] shadow-xs">
          <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">No questions currently indexed for {title}</p>
          <p className="text-xs">Explore other top companies and topics from the directory.</p>
        </div>
      ) : filteredQuestions.length === 0 ? (
        <div className="py-12 text-center space-y-2 text-slate-500 bg-white dark:bg-[#11182B] rounded-xl border border-slate-200/90 dark:border-[#24324E] shadow-xs">
          <p className="text-xs">No questions match your current search or filters.</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setDifficultyFilter('All');
              setStatusFilter('All');
            }}
            className="text-xs text-[#5064F5] dark:text-[#748BFF] hover:underline cursor-pointer font-medium"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Android / Mobile Individual Separate Problem Cards */}
          <div className="md:hidden space-y-2.5">
            {paginatedList.map((prob) => {
              const isSolved = !!solvedMap[prob.id];
              const isAttempting = !!attemptingMap[prob.id];
              const isBookmarked = !!bookmarkedMap[prob.id];

              return (
                <div
                  key={prob.id}
                  className="rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] hover:border-[#5064F5]/45 p-3.5 shadow-2xs transition-all space-y-2.5"
                >
                  {/* Top Row: ID Pill + Question Title + Bookmark + External Link */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => toggleBookmark && toggleBookmark(prob.id)}
                        title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Problem'}
                        className={cn(
                          'p-1 -ml-1 rounded-lg text-slate-300 dark:text-slate-600 hover:text-amber-500 transition-colors cursor-pointer shrink-0 mt-0.5',
                          isBookmarked && 'text-amber-500 dark:text-amber-400'
                        )}
                      >
                        <Bookmark className={cn('w-3.5 h-3.5', isBookmarked && 'fill-amber-500')} />
                      </button>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-[#151E35] border border-slate-200/90/90 dark:border-[#24324E] text-[10.5px] font-semibold tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                            #{prob.id}
                          </span>
                          {prob.difficulty === 'Easy' && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-[#008A70] dark:text-[#00B8A3] border border-emerald-200/60 dark:border-emerald-500/20">
                              Easy
                            </span>
                          )}
                          {prob.difficulty === 'Medium' && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-amber-50 dark:bg-amber-500/10 text-[#B45309] dark:text-[#FFC01E] border border-amber-200/60 dark:border-amber-500/20">
                              Medium
                            </span>
                          )}
                          {prob.difficulty === 'Hard' && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-rose-50 dark:bg-rose-500/10 text-[#BE123C] dark:text-[#FF375F] border border-rose-200/60 dark:border-rose-500/20">
                              Hard
                            </span>
                          )}
                        </div>

                        <a
                          href={prob.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontFamily: "'Inter', sans-serif" }}
                          className={cn(
                            'text-[14px] font-semibold tracking-[-0.01em] leading-snug text-[#0F172A] dark:text-[#F4F6FC] hover:text-[#5064F5] dark:hover:text-[#748BFF] transition-colors block',
                            isSolved && 'text-slate-400 dark:text-[#77869D] line-through font-normal'
                          )}
                        >
                          {prob.title}
                        </a>
                      </div>
                    </div>

                    <a
                      href={prob.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open on LeetCode"
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200/90 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-slate-400 hover:text-[#5064F5] dark:hover:text-[#748BFF] shrink-0 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  {/* Topic Tags */}
                  {prob.topics && prob.topics.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pl-6">
                      {prob.topics.slice(0, 3).map((t, i) => (
                        <span
                          key={i}
                          className="text-[10.5px] font-medium text-slate-600 dark:text-[#B4BFD6] bg-slate-50 dark:bg-[#151E35] px-2 py-0.5 rounded-md border border-slate-200/90/80 dark:border-[#24324E]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Footer Divider: Companies + Status Selector */}
                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100 dark:border-[#24324E]/80">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {prob.companies && prob.companies.length > 0 ? (
                        <>
                          {getDisplayCompanies(prob.companies).slice(0, 3).map((compName, cIdx) => (
                            <MiniCompanyBadge key={cIdx} companyName={compName} />
                          ))}
                          {prob.companies.length > 3 && (
                            <span className="text-[10.5px] font-medium tabular-nums text-slate-500 dark:text-[#94A3B8] ml-0.5">
                              +{prob.companies.length - 3} more
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-[11px] text-slate-400 dark:text-[#77869D]">Core DSA</span>
                      )}
                    </div>

                    <ProblemStatusDropdown
                      probId={prob.id}
                      isSolved={isSolved}
                      isAttempting={isAttempting}
                      onCycle={cycleProblemStatus}
                      onSetStatus={setProblemStatus}
                    />
                  </div>
                </div>
              );
            })}

            {/* Mobile Pagination Card */}
            {totalPages > 1 && (
              <div className="rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] px-3.5 py-2.5 flex items-center justify-between text-xs shadow-2xs">
                <span className="text-slate-500 dark:text-[#B4BFD6] text-[11px] tabular-nums">
                  Page <strong className="text-[#0F172A] dark:text-[#F4F6FC]">{currentPage}</strong> / {totalPages} ({filteredQuestions.length.toLocaleString()})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-2.5 py-1 rounded-lg border border-slate-200/90 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-slate-700 dark:text-[#A8B5CA] disabled:opacity-40 text-xs font-semibold"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-2.5 py-1 rounded-lg bg-[#5064F5] text-white disabled:opacity-40 text-xs font-semibold"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Desktop Table Layout Container */}
          <div className="hidden md:block border border-slate-200/90 dark:border-[#24324E] rounded-2xl overflow-hidden bg-white dark:bg-[#11182B] shadow-xs">
            <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse table-fixed">
              <thead>
                <tr className="border-b border-slate-200/90 dark:border-[#24324E] text-xs font-semibold text-slate-500 dark:text-[#B4BFD6] bg-slate-50/80 dark:bg-[#151E35] divide-x divide-slate-200/80 dark:divide-[#24324E]">
                  <th className="py-3 px-3 w-[52px] text-center">#</th>
                  <th className="py-3 px-3 w-[38%]">Title</th>
                  <th className="py-3 px-3 w-[13%] text-left font-medium">Difficulty</th>
                  {/* Matching User Reference: COMPANIES | LINK | STATUS */}
                  <th className="py-3 px-3 w-[22%] text-left font-medium hidden sm:table-cell">Companies</th>
                  <th className="py-3 px-3 w-[9%] text-center hidden sm:table-cell">Link</th>
                  <th className="py-3 px-3 w-[18%] text-center">Status</th>
                </tr>
              </thead>
              <tbody className="text-xs divide-y divide-slate-100 dark:divide-white/5">
                {paginatedList.map((prob, idx) => {
                  const isSolved = !!solvedMap[prob.id];
                  const isAttempting = !!attemptingMap[prob.id];
                  const isBookmarked = !!bookmarkedMap[prob.id];
                  const isEven = idx % 2 === 0;

                  return (
                    <tr
                      key={prob.id}
                      className={cn(
                        'group transition-colors divide-x divide-slate-100/80 dark:divide-[#24324E]',
                        isEven ? 'bg-transparent' : 'bg-slate-50/40 dark:bg-white/[0.015]',
                        'hover:bg-slate-50/80 dark:hover:bg-[#1A2540]'
                      )}
                    >
                      {/* Column 1: # Index & Bookmark */}
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => toggleBookmark && toggleBookmark(prob.id)}
                            title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Problem'}
                            className={cn(
                              'p-1 rounded-md text-slate-300 dark:text-slate-600 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-colors cursor-pointer',
                              isBookmarked && 'text-amber-500 dark:text-amber-400'
                            )}
                          >
                            <Bookmark
                              className={cn('w-3.5 h-3.5', isBookmarked && 'fill-amber-500')}
                            />
                          </button>
                          <span className="font-mono text-slate-400 dark:text-[#77869D] text-xs">
                            {prob.id}
                          </span>
                        </div>
                      </td>

                      {/* Column 2: Problem Title & Micro Topic Badges */}
                      <td className="py-3 px-3 min-w-0 pr-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <a
                            href={prob.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={cn(
                              'text-left font-semibold text-slate-900 dark:text-[#F4F6FC] hover:text-emerald-500 dark:hover:text-emerald-400 transition-colors cursor-pointer',
                              isSolved && 'text-slate-400 dark:text-[#77869D] line-through font-normal'
                            )}
                          >
                            {prob.title}
                          </a>

                          {prob.topics?.slice(0, 2).map((t, i) => (
                            <span
                              key={i}
                              className="text-[10px] text-slate-500 dark:text-[#B4BFD6] bg-slate-100 dark:bg-[#151E35] px-2 py-0.5 rounded-full border border-slate-200/60 dark:border-[#24324E] font-normal"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Column 3: Difficulty Badge */}
                      <td className="py-3 px-3 text-left">
                        {prob.difficulty === 'Easy' && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-500/10 text-[#008A70] dark:text-[#00B8A3] border border-emerald-200/60 dark:border-emerald-500/20">
                            Easy
                          </span>
                        )}
                        {prob.difficulty === 'Medium' && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-500/10 text-[#B45309] dark:text-[#FFC01E] border border-amber-200/60 dark:border-amber-500/20">
                            Medium
                          </span>
                        )}
                        {prob.difficulty === 'Hard' && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 dark:bg-rose-500/10 text-[#BE123C] dark:text-[#FF375F] border border-rose-200/60 dark:border-rose-500/20">
                            Hard
                          </span>
                        )}
                      </td>

                      {/* Column 4: Companies Badges */}
                      <td className="py-3 px-3 hidden sm:table-cell">
                        {prob.companies && prob.companies.length > 0 ? (
                          <div
                            className="flex items-center gap-1 flex-wrap"
                            title={`Asked by ${prob.companies.length} companies:\n${prob.companies.join(', ')}`}
                          >
                            {getDisplayCompanies(prob.companies).slice(0, 3).map((compName, cIdx) => (
                              <MiniCompanyBadge key={cIdx} companyName={compName} />
                            ))}
                            {prob.companies.length > 3 && (
                              <span
                                className="px-1.5 h-6 rounded-md bg-slate-100 dark:bg-[#151E35] border border-slate-200/90 dark:border-[#24324E] flex items-center justify-center font-mono font-bold text-[10px] text-slate-600 dark:text-[#B4BFD6] cursor-pointer shadow-2xs hover:border-emerald-400 hover:text-emerald-400 transition-colors"
                                title={`All ${prob.companies.length} companies:\n${prob.companies.join(', ')}`}
                              >
                                +{prob.companies.length - 3}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-600 text-xs font-mono">—</span>
                        )}
                      </td>

                      {/* Column 5: Problem Link */}
                      <td className="py-3 px-3 text-center hidden sm:table-cell">
                        <div className="flex items-center justify-center">
                          <a
                            href={prob.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open on LeetCode"
                            className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-slate-200/90 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-slate-400 hover:text-emerald-400 hover:border-emerald-500/30 transition-all cursor-pointer shadow-2xs"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </td>

                      {/* Column 6: Interactive STATUS Button Pill with Cycle & Dropdown */}
                      <td className="py-3 px-3 text-center">
                        <ProblemStatusDropdown
                          probId={prob.id}
                          isSolved={isSolved}
                          isAttempting={isAttempting}
                          onCycle={cycleProblemStatus}
                          onSetStatus={setProblemStatus}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* 4. Pagination */}
          {totalPages > 1 && (
            <div className="px-4 py-3 bg-slate-50/60 dark:bg-white/[0.015] border-t border-slate-200/90 dark:border-[#24324E] flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-[#B4BFD6] font-mono">
                Showing {(currentPage - 1) * pageSize + 1} to{' '}
                {Math.min(currentPage * pageSize, filteredQuestions.length)} of{' '}
                {filteredQuestions.length.toLocaleString()} questions
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-2.5 py-1 rounded-lg border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] text-slate-700 dark:text-[#A8B5CA] hover:bg-slate-100 dark:hover:bg-[#1A2540] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs font-semibold shadow-2xs transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5 inline mr-0.5" />
                  Prev
                </button>

                <div className="hidden sm:flex items-center gap-1 mx-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum = i + 1;
                    if (totalPages > 5 && currentPage > 3) {
                      pageNum = currentPage - 3 + i;
                      if (pageNum > totalPages) pageNum = totalPages - (4 - i);
                    }
                    const isActive = pageNum === currentPage;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setCurrentPage(pageNum)}
                        className={cn(
                          'w-7 h-7 rounded-lg text-xs font-sans tabular-nums transition-colors cursor-pointer',
                          isActive
                            ? 'bg-[#5064F5] text-white font-bold shadow-xs'
                            : 'hover:bg-slate-100 dark:hover:bg-[#1A2540] text-slate-600 dark:text-[#B4BFD6]'
                        )}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-2.5 py-1 rounded-lg border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] text-slate-700 dark:text-[#A8B5CA] hover:bg-slate-100 dark:hover:bg-[#1A2540] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs font-semibold shadow-2xs transition-colors"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5 inline ml-0.5" />
                </button>
              </div>
            </div>
          )}
          </div>
        </div>
      )}
    </div>
  );
};

export default QuestionsWorkspaceView;
