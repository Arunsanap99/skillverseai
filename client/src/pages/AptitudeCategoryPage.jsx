import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Search,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Play,
  Clock,
  ShieldCheck,
  Layers,
} from 'lucide-react';
import { aptitudeService } from '../services/aptitudeService';
import { LoadingState } from '../components/common/LoadingState';

const SHORT_SUBJECTS = { quant: 'Quant', logical: 'Logical', verbal: 'Verbal' };

const LOGICAL_GROUPS = [
  { id: 'all', label: 'All topics' },
  { id: 'core', label: 'Core logical' },
  { id: 'advanced-logical', label: 'Advanced logical' },
  { id: 'advanced-nonverbal', label: 'Non-verbal figures' },
];

const DIFFICULTY_CONFIG = [
  {
    difficulty: 'easy',
    label: 'Easy',
    badge: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/20',
    description: 'Foundational concepts and direct formulas',
  },
  {
    difficulty: 'medium',
    label: 'Medium',
    badge: 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/20',
    description: 'Standard campus test questions with multi-step logic',
  },
  {
    difficulty: 'hard',
    label: 'Hard',
    badge: 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/20',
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

  const [categories, setCategories] = useState([]);
  const current = categories.find(c => c.id === categoryId);
  useEffect(() => {
    aptitudeService.getCategories().then(setCategories).catch(err => console.error('Failed to load subjects:', err));
  }, []);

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
      const isGroupValid = LOGICAL_GROUPS.some((g) => g.id === selectedGroup);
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
  }, [categoryId, searchQuery, selectedGroup]);

  const toggleTopicExpand = (topicId) => {
    setExpandedTopicId((prev) => (prev === topicId ? null : topicId));
  };

  const handleStartTest = (topic, difficulty) => {
    const testId = `${topic.id}-${difficulty}`;
    navigate(`/app/placement/aptitude/test/${testId}`);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-4 pb-24">
      <header className="space-y-3">
        <Link to="/app/placement/aptitude" className="inline-flex items-center gap-2 text-sm font-medium text-app-muted hover:text-app-text">
          <ArrowLeft className="size-4" /> Aptitude practice
        </Link>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <h1 className="text-[26px] sm:text-3xl font-semibold tracking-tight text-app-text">{current?.title || 'Practice topics'}</h1>
          <label className="relative md:w-80">
            <Search className="size-4 text-app-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input type="search" aria-label="Search topics" placeholder="Search topics" value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-3 py-2.5 text-sm rounded-xl bg-app-card border border-app-border text-app-text placeholder:text-app-muted focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          </label>
        </div>
      </header>
      <nav aria-label="Aptitude subjects" className="grid grid-cols-2 gap-x-2 border-b border-app-border sm:flex sm:gap-x-6">
        {categories.map(c => (
          <Link key={c.id} aria-label={c.title} to={`/app/placement/aptitude/${c.id}`} aria-current={categoryId === c.id ? 'page' : undefined}
            className={`flex min-h-12 items-center justify-center border-b-2 px-1 text-center text-[13px] sm:text-sm font-medium transition-colors ${categoryId === c.id ? 'border-indigo-600 text-indigo-700 dark:text-indigo-300 dark:border-indigo-400' : 'border-transparent text-app-muted hover:text-app-text'}`}>
            {categories.length === 3 ? (
              <>
                <span className="sm:hidden">{SHORT_SUBJECTS[c.id] || c.title}</span>
                <span className="hidden sm:inline">{c.title}</span>
              </>
            ) : c.title}
          </Link>
        ))}
      </nav>
      {categoryId === 'logical' && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {LOGICAL_GROUPS.map((grp) => (
            <button
              key={grp.id}
              type="button"
              aria-pressed={selectedGroup === grp.id}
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

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 aria-live="polite" className="text-lg font-semibold tracking-tight text-app-text">{loading ? 'Topics' : `${topics.length} ${topics.length === 1 ? 'topic' : 'topics'}`}</h2>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-app-muted">
          <span className="inline-flex items-center gap-1.5"><Clock className="size-4" />15 questions · 30 min</span>
          <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-4" />No negative marking</span>
        </div>
      </div>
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
        <div className="grid gap-y-1.5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-x-7 lg:grid-rows-[repeat(var(--topic-count),max-content)_1fr]"
          style={{ '--topic-count': topics.length }}>
          {topics.map((topic, index) => {
            const isExpanded = expandedTopicId === topic.id;
            return (
              <React.Fragment key={topic.id}>
                <button type="button" aria-expanded={isExpanded} onClick={() => toggleTopicExpand(topic.id)}
                  aria-controls={isExpanded ? `tests-${topic.id}` : undefined}
                  className={`group flex items-center gap-3 rounded-xl border px-3 py-2.5 lg:col-start-1 lg:self-start text-left text-app-text transition-colors sm:px-4 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 ${isExpanded
                    ? 'border-[var(--ring)] bg-indigo-50 dark:bg-app-hover'
                    : 'border-transparent bg-app-card hover:bg-app-hover hover:border-app-border'}`}>
                  <span className={`grid size-8 shrink-0 place-items-center rounded-lg text-[13px] font-semibold tabular-nums ${isExpanded
                    ? 'bg-[var(--primary)] text-white'
                    : 'bg-slate-100 text-app-muted dark:bg-[var(--surface-secondary)]'}`}>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-[15px] font-semibold leading-5 tracking-tight">{topic.title}</span>
                    {topic.topicGroup && topic.topicGroup !== 'core' && (
                      <span className="mt-1 block text-xs capitalize text-app-muted">{topic.topicGroup.replaceAll('-', ' ')}</span>
                    )}
                  </span>
                  <span className="hidden shrink-0 items-center gap-1.5 text-[13px] text-app-muted lg:flex">
                    <Layers className="size-3.5" />{DIFFICULTY_CONFIG.length} tests
                  </span>
                  {isExpanded ? <ChevronUp className="size-4 shrink-0 text-purple-primary lg:rotate-90" /> : <ChevronDown className="size-4 shrink-0 text-app-muted group-hover:text-app-text lg:-rotate-90" />}
                </button>
                {isExpanded && (
                  <div id={`tests-${topic.id}`} role="group" aria-label={`${topic.title} tests`} className="lg:col-start-2 lg:row-start-1 lg:row-end-[-1]">
                    <div className="overflow-hidden rounded-2xl border border-app-border bg-app-card shadow-sm lg:sticky lg:top-20">
                      <div className="hidden border-b border-app-border bg-indigo-50/60 px-6 py-5 dark:bg-app-hover lg:block">
                        <span className="text-xs font-semibold uppercase tracking-widest text-indigo-700 dark:text-indigo-300">Topic {String(index + 1).padStart(2, '0')}</span>
                        <h3 className="mt-1 text-2xl font-semibold tracking-tight text-app-text">{topic.title}</h3>
                        <p className="mt-1 text-sm text-app-muted">Choose a level to begin your timed test.</p>
                      </div>
                      {DIFFICULTY_CONFIG.map(tier => (
                        <div key={tier.difficulty} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 border-b border-app-border p-4 last:border-0 sm:px-6 sm:py-5">
                          <span className={`justify-self-start rounded-md border px-2 py-0.5 text-xs font-semibold ${tier.badge}`}>{tier.label}</span>
                          <p className="col-start-1 flex-1 text-[13px] leading-5 text-app-muted md:text-sm">{tier.description}</p>
                          <div className="col-start-2 row-start-1 row-span-2 flex flex-col-reverse items-center gap-1">
                            <span className="text-[13px] text-app-muted">15 marks</span>
                            <button type="button" aria-label={`Start ${tier.label} test for ${topic.title}`}
                              onClick={() => handleStartTest(topic, tier.difficulty)}
                              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-indigo-600 px-3 text-sm font-semibold text-white hover:bg-indigo-700">
                              <Play className="size-3 fill-current" /> Start test
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AptitudeCategoryPage;
