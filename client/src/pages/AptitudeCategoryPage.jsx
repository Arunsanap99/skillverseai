import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Search,
  ArrowLeft,
  Calculator,
  Brain,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Play,
  CheckCircle2,
  Clock,
  ChevronRight,
  ShieldCheck,
  RotateCcw,
} from 'lucide-react';
import { aptitudeService } from '../services/aptitudeService';
import { LoadingState } from '../components/common/LoadingState';

const CATEGORY_META = {
  quant: {
    title: 'Quantitative Aptitude',
    icon: Calculator,
    description: '30 Core Arithmetic, Algebra, Geometry, and Data Interpretation Topics',
    groups: [{ id: 'all', label: 'All Topics' }],
  },
  logical: {
    title: 'Logical Reasoning',
    icon: Brain,
    description: '50 Reasoning Topics across Core Logical, Advanced Puzzles, and Non-Verbal Figures',
    groups: [
      { id: 'all', label: 'All Topics (50)' },
      { id: 'core', label: 'Core Logical (30)' },
      { id: 'advanced-logical', label: 'Advanced Logical (10)' },
      { id: 'advanced-nonverbal', label: 'Non-Verbal Figures (10)' },
    ],
  },
  verbal: {
    title: 'Verbal Ability',
    icon: BookOpen,
    description: '25 Grammar, Reading Comprehension, Error Spotting, and Vocabulary Topics',
    groups: [{ id: 'all', label: 'All Topics' }],
  },
};

const DIFFICULTY_CONFIG = [
  {
    difficulty: 'easy',
    label: 'Easy',
    color: 'emerald',
    badge: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/20',
    btnClass: 'bg-emerald-600 hover:bg-emerald-500 text-white',
    description: 'Foundational concepts and direct formulas',
  },
  {
    difficulty: 'medium',
    label: 'Medium',
    color: 'amber',
    badge: 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/20',
    btnClass: 'bg-amber-600 hover:bg-amber-500 text-white',
    description: 'Standard campus test questions with multi-step logic',
  },
  {
    difficulty: 'hard',
    label: 'Hard',
    color: 'rose',
    badge: 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/20',
    btnClass: 'bg-rose-600 hover:bg-rose-500 text-white',
    description: 'Advanced placement & competitive-tier problem solving',
  },
];

export const AptitudeCategoryPage = () => {
  const { categoryId } = useParams();
  const navigate = useNavigate();

  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [expandedTopicId, setExpandedTopicId] = useState(null);

  const prevCategoryRef = React.useRef(categoryId);

  const meta = CATEGORY_META[categoryId] || CATEGORY_META.quant;
  const Icon = meta.icon;

  useEffect(() => {
    let isCancelled = false;

    async function loadTopics() {
      // If category changed, reset filters immediately for this fetch
      const isCategoryChanged = prevCategoryRef.current !== categoryId;
      if (isCategoryChanged) {
        prevCategoryRef.current = categoryId;
        setSearchQuery('');
        setSelectedGroup('all');
        setExpandedTopicId(null);
      }

      const activeSearch = isCategoryChanged ? '' : searchQuery;
      const isGroupValid = meta.groups.some((g) => g.id === selectedGroup);
      const effectiveGroup =
        categoryId === 'logical' && !isCategoryChanged && isGroupValid ? selectedGroup : 'all';

      try {
        setLoading(true);
        let data = await aptitudeService.getTopics(categoryId, {
          search: activeSearch,
          group: effectiveGroup,
        });

        // Fail-safe: if search was empty but no topics returned, fetch all topics for category
        if ((!data || data.length === 0) && !activeSearch) {
          data = await aptitudeService.getTopics(categoryId, { search: '', group: 'all' });
        }

        if (!isCancelled) {
          setTopics(data || []);
          if (data && data.length > 0) {
            setExpandedTopicId((prev) => (prev && data.some((t) => t.id === prev) ? prev : data[0].id));
          }
        }
      } catch (err) {
        console.error('Failed to load topics:', err);
        if (!isCancelled) setTopics([]);
      } finally {
        if (!isCancelled) setLoading(false);
      }
    }

    loadTopics();

    return () => {
      isCancelled = true;
    };
  }, [categoryId, searchQuery, selectedGroup, meta]);

  const toggleTopicExpand = (topicId) => {
    setExpandedTopicId((prev) => (prev === topicId ? null : topicId));
  };

  const handleStartTest = (topic, difficulty) => {
    const testId = `${topic.id}-${difficulty}`;
    navigate(`/app/placement/aptitude/test/${testId}`);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200 max-w-7xl mx-auto">
      {/* 1. Header with Breadcrumb — Follows Dashboard Design Tokens */}
      <div className="rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-2 mb-2 text-xs">
            <Link
              to="/app/placement/aptitude"
              className="text-slate-500 dark:text-[#B4BFD6] hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 font-medium transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Aptitude Practice</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-[#B4BFD6]" />
            <span className="text-slate-900 dark:text-[#F4F6FC] font-semibold">{meta.title}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/70 dark:border-indigo-500/25 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
              <Icon className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-[#F4F6FC]">
                {meta.title}
              </h1>
              <p className="text-xs text-slate-500 dark:text-[#B4BFD6] mt-0.5">{meta.description}</p>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder={`Search in ${meta.title}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl bg-slate-50/80 dark:bg-[#151E35] border border-slate-200/90 dark:border-[#24324E] text-slate-900 dark:text-[#F4F6FC] placeholder:text-slate-400 dark:placeholder:text-[#8B949E] focus:outline-none focus:ring-1 focus:ring-indigo-500 shadow-2xs"
          />
        </div>
      </div>

      {/* Category Quick Navigation Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { id: 'quant', label: 'Quantitative Aptitude', count: '30 Topics · 90 Tests', icon: Calculator },
          { id: 'logical', label: 'Logical Reasoning', count: '50 Topics · 150 Tests', icon: Brain },
          { id: 'verbal', label: 'Verbal Ability', count: '25 Topics · 75 Tests', icon: BookOpen },
        ].map((c) => {
          const CIcon = c.icon;
          const isActive = categoryId === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedGroup('all');
                navigate(`/app/placement/aptitude/${c.id}`);
              }}
              className={`p-3.5 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                isActive
                  ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-500/10 ring-1 ring-indigo-500/30'
                  : 'border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] hover:border-slate-300 dark:hover:border-[#2D3748]'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-[#151E35] text-slate-500 dark:text-[#B4BFD6]'
                }`}
              >
                <CIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-[#F4F6FC] truncate">{c.label}</div>
                <div className="text-[11px] text-slate-500 dark:text-[#B4BFD6] font-mono">{c.count}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 2. Subgroup Tabs (Shown for Logical Reasoning) */}
      {meta.groups.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {meta.groups.map((grp) => (
            <button
              key={grp.id}
              type="button"
              onClick={() => setSelectedGroup(grp.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border shadow-2xs ${
                selectedGroup === grp.id
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                  : 'bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E] text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-[#2D3748]'
              }`}
            >
              {grp.label}
            </button>
          ))}
        </div>
      )}

      {/* 3. Topics Grid with In-Place Accordion */}
      {loading ? (
        <LoadingState message="Loading topics..." />
      ) : topics.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-slate-200/90 dark:border-[#24324E] bg-white/50 dark:bg-[#151E35] space-y-3">
          <p className="text-sm font-semibold text-slate-700 dark:text-[#A8B5CA]">
            No topics matched your search criteria.
          </p>
          <p className="text-xs text-slate-400">
            {searchQuery
              ? `No topics found matching "${searchQuery}". Clear your search to view all topics.`
              : 'Clear your filters to view all available topics.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedGroup('all');
            }}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
          >
            Clear Filters & Show All Topics
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {topics.map((topic, index) => {
            const isExpanded = expandedTopicId === topic.id;

            return (
              <div
                key={topic.id}
                className={`rounded-xl border transition-all duration-200 overflow-hidden bg-white dark:bg-[#11182B] shadow-xs ${
                  isExpanded
                    ? 'border-indigo-500/50 dark:border-indigo-500/40 ring-1 ring-indigo-500/20'
                    : 'border-slate-200/90 dark:border-[#24324E] hover:border-slate-300 dark:hover:border-[#2D3748]'
                }`}
              >
                {/* Topic Header Row */}
                <div
                  onClick={() => toggleTopicExpand(topic.id)}
                  className="p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer select-none group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-[#151E35] border border-slate-200/90 dark:border-[#24324E] text-slate-500 dark:text-[#B4BFD6] flex items-center justify-center text-xs font-mono font-bold shrink-0">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F4F6FC] group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
                          {topic.title}
                        </h3>
                        {topic.topicGroup && topic.topicGroup !== 'core' && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-200/60 dark:border-purple-500/20 capitalize">
                            {topic.topicGroup.replace('-', ' ')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-[#B4BFD6] mt-0.5 truncate">
                        3 difficulty tiers · 15 fixed questions each · 30-minute timer
                      </p>
                    </div>
                  </div>

                  {/* Difficulty Pills & Toggle Chevron */}
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="hidden sm:flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                        Easy
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                        Medium
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20">
                        Hard
                      </span>
                    </div>

                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-[#151E35] flex items-center justify-center text-slate-500 dark:text-[#B4BFD6] group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded Under Topic: 3 Unlocked Tests */}
                {isExpanded && (
                  <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-slate-200/60 dark:border-[#24324E] bg-slate-50/50 dark:bg-[#151E35]/50 animate-in fade-in duration-150 space-y-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-[#B4BFD6]">
                      <span>Available Unlocked Assessments:</span>
                      <span className="text-[11px] font-normal text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        All 3 difficulties unlocked · Start any directly
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {DIFFICULTY_CONFIG.map((tier) => (
                        <div
                          key={tier.difficulty}
                          className="p-4 rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] shadow-xs flex flex-col justify-between space-y-3 hover:border-slate-300 dark:hover:border-[#2D3748] transition-all"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span
                                className={`text-[11px] font-bold font-mono px-2 py-0.5 rounded border uppercase ${tier.badge}`}
                              >
                                {tier.label}
                              </span>
                              <span className="text-[11px] font-mono text-slate-500 dark:text-[#B4BFD6]">
                                15 Marks
                              </span>
                            </div>
                            <h4 className="text-xs font-bold text-slate-900 dark:text-[#F4F6FC] capitalize">
                              {topic.title} — {tier.label}
                            </h4>
                            <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6] leading-relaxed">
                              {tier.description}
                            </p>
                          </div>

                          <div className="pt-2 border-t border-slate-200/60 dark:border-[#24324E] flex items-center justify-between">
                            <div className="text-[10px] text-slate-500 dark:text-[#B4BFD6] space-y-0.5 font-mono">
                              <div>15 MCQs · 30 Mins</div>
                              <div>0 Negative Marking</div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleStartTest(topic, tier.difficulty)}
                              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold shadow-xs hover:scale-[1.02] active:scale-98 transition-all flex items-center gap-1.5 cursor-pointer ${tier.btnClass}`}
                            >
                              <Play className="w-3 h-3 fill-current" />
                              <span>Start Test</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AptitudeCategoryPage;
