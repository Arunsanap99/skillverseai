import '../styles/practice.css';
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calculator,
  Brain,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  Clock,
  RotateCcw,
  ChartColumn,
  CheckCircle2,
  Sparkles,
  FileText,
} from 'lucide-react';
import { aptitudeService } from '../services/aptitudeService';
import { LoadingState } from '../components/common/LoadingState';
import {
  useSkillioCapabilities,
  registerScreenDataProvider,
  unregisterScreenDataProvider,
} from '../services/skillioCapabilityRegistry';

const CATEGORY_ICONS = {
  quant: Calculator,
  logical: Brain,
  verbal: BookOpen,
};

const CATEGORY_STYLES = {
  quant: {
    icon: 'bg-amber-100/90 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300',
    pill: 'bg-amber-100/80 text-amber-800 border-amber-200/80 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/25',
    hover: 'hover:border-amber-300/80 dark:hover:border-amber-400/40',
    tags: ['Arithmetic', 'Algebra', 'Geometry', 'Data Interpretation'],
  },
  logical: {
    icon: 'bg-purple-100/90 text-purple-700 dark:bg-purple-400/15 dark:text-purple-300',
    pill: 'bg-purple-100/80 text-purple-800 border-purple-200/80 dark:bg-purple-400/10 dark:text-purple-300 dark:border-purple-400/25',
    hover: 'hover:border-purple-300/80 dark:hover:border-purple-400/40',
    tags: ['Analytical Thinking', 'Seating Puzzles', 'Series', 'Patterns'],
  },
  verbal: {
    icon: 'bg-emerald-100/90 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300',
    pill: 'bg-emerald-100/80 text-emerald-800 border-emerald-200/80 dark:bg-emerald-400/10 dark:text-emerald-300 dark:border-emerald-400/25',
    hover: 'hover:border-emerald-300/80 dark:hover:border-emerald-400/40',
    tags: ['Vocabulary', 'Comprehension', 'Grammar', 'Sentence Correction'],
  },
};

const DEFAULT_CATEGORY_STYLE = {
  icon: 'bg-sky-100/90 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300',
  pill: 'bg-sky-100/80 text-sky-800 border-sky-200/80 dark:bg-sky-400/10 dark:text-sky-300 dark:border-sky-400/25',
  hover: 'hover:border-sky-300/80 dark:hover:border-sky-400/40',
  tags: [],
};

const COMPANY_CHIPS = ['TCS', 'Infosys', 'Accenture', 'Wipro', 'Amazon', 'More'];

export const AptitudeDashboardPage = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [companyStats, setCompanyStats] = useState({ testsCount: 0, questionsCount: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    registerScreenDataProvider('aptitude', () => ({
      categories: (categories || []).map((c) => c.title || c.name || c.id),
      companyTestsCount: companyStats?.testsCount ?? 0,
    }));
    return () => unregisterScreenDataProvider('aptitude');
  }, [categories, companyStats]);

  useSkillioCapabilities('aptitude', {
    open_category: (catName) => {
      const q = String(catName || '').trim().toLowerCase();
      const match = (categories || []).find(
        (c) => String(c.id || '').toLowerCase() === q || String(c.title || c.name || '').toLowerCase().includes(q)
      );
      if (match) {
        navigate(`/app/placement/aptitude/${match.id}`);
        return true;
      }
      if (q.includes('quant')) { navigate('/app/placement/aptitude/quant'); return true; }
      if (q.includes('logic')) { navigate('/app/placement/aptitude/logical'); return true; }
      if (q.includes('verb')) { navigate('/app/placement/aptitude/verbal'); return true; }
      if (q.includes('repeat')) { navigate('/app/placement/aptitude/most-repeated'); return true; }
      return false;
    },
  });

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const [cats, compData, repData] = await Promise.all([
          aptitudeService.getCategories(),
          aptitudeService.loadCompanyDataset(),
          aptitudeService.loadRepeatedDataset(),
        ]);
        setCategories(cats || []);

        const seen = new Set();
        let qCount = 0;
        let tCount = 0;
        [...(compData?.tests || []), ...(repData?.tests || [])].forEach((t) => {
          if (t && t.id && !seen.has(t.id)) {
            seen.add(t.id);
            tCount++;
            qCount += t.totalQuestions || t.questionCount || t.questionIds?.length || 15;
          }
        });
        if (tCount > 0) {
          setCompanyStats({
            testsCount: tCount,
            questionsCount: qCount,
          });
        }
      } catch (err) {
        console.error('Failed to load aptitude categories:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const totalTopics = categories.reduce((sum, c) => sum + (c.topicCount || 0), 0);
  const totalTests = categories.reduce((sum, c) => sum + (c.testCount || 0), 0);
  const totalQuestions = categories.reduce((sum, c) => sum + (c.questionCount || 0), 0);
  const topicsBreakdown = categories
    .map((c) => `${c.topicCount || 0} ${String(c.title || c.id || '').split(' ')[0]}`)
    .join(' · ');

  if (loading) {
    return <LoadingState message="Loading Aptitude Practice portal..." />;
  }

  return (
    <div className="practice-page mx-auto max-w-7xl space-y-6 pb-16">
      {/* Header + 3 Tinted KPI Cards */}
      <header className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between pb-5 border-b border-app-border">
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="text-xs font-medium text-app-muted mb-1.5">
            <span>Practice</span>
            <span className="mx-1.5 opacity-60">/</span>
            <span className="text-app-text">Aptitude</span>
          </nav>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-[30px] font-bold tracking-tight text-app-text leading-tight">
              Aptitude practice
            </h1>
            <Sparkles className="size-5 text-amber-400 shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-sm text-app-muted">
            Choose a subject, then pick a topic and difficulty to start practicing.
          </p>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 shrink-0">
          <div className="flex items-start gap-3 rounded-xl border border-slate-200/90 bg-slate-50/90 px-4 py-3.5 dark:border-sky-500/20 dark:bg-sky-500/[0.06] min-w-[160px]">
            <FileText className="size-5 text-sky-600 dark:text-sky-400 mt-0.5 shrink-0" />
            <div>
              <dd className="text-xl font-bold tabular-nums text-app-text leading-none">
                {totalTopics.toLocaleString()}
              </dd>
              <dt className="mt-1 text-xs font-medium text-app-text/80">Topics</dt>
              {topicsBreakdown && (
                <p className="mt-0.5 text-[11px] text-app-muted tabular-nums whitespace-nowrap">
                  {topicsBreakdown}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-indigo-200/80 bg-indigo-50/75 px-4 py-3.5 dark:border-indigo-500/25 dark:bg-indigo-500/[0.08] min-w-[140px]">
            <Clock className="size-5 text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" />
            <div>
              <dd className="text-xl font-bold tabular-nums text-app-text leading-none">
                {totalTests.toLocaleString()}
              </dd>
              <dt className="mt-1 text-xs font-medium text-app-text/80">Timed tests</dt>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/75 px-4 py-3.5 dark:border-emerald-500/25 dark:bg-emerald-500/[0.08] min-w-[145px]">
            <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
            <div>
              <dd className="text-xl font-bold tabular-nums text-app-text leading-none">
                {totalQuestions.toLocaleString()}
              </dd>
              <dt className="mt-1 text-xs font-medium text-app-text/80">Questions</dt>
            </div>
          </div>
        </dl>
      </header>

      {/* Practice by subject */}
      <section aria-labelledby="practice-subjects" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="practice-subjects" className="text-lg sm:text-xl font-semibold tracking-tight text-app-text">
            Practice by subject
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/80 bg-sky-50/80 px-3 py-1 text-sky-700 dark:border-sky-500/25 dark:bg-sky-500/10 dark:text-sky-300">
              <Clock className="size-3.5" /> 15 Qs · 30 min
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-3 py-1 text-indigo-700 dark:border-indigo-500/25 dark:bg-indigo-500/10 dark:text-indigo-300">
              <ShieldCheck className="size-3.5" /> No negative marking
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-3 py-1 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300">
              <RotateCcw className="size-3.5" /> Unlimited retakes
            </span>
          </div>
        </div>

        <div className={`grid gap-4 md:grid-cols-2 lg:gap-5 ${categories.length === 3 ? 'lg:grid-cols-3' : ''}`}>
          {categories.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.id] || ChartColumn;
            const style = CATEGORY_STYLES[cat.id] || DEFAULT_CATEGORY_STYLE;
            return (
              <Link
                key={cat.id}
                to={`/app/placement/aptitude/${cat.id}`}
                className={`action-card practice-card group flex min-w-0 flex-col rounded-2xl border border-app-border bg-app-card p-5 shadow-[0_1px_3px_rgb(15_23_42/0.04)] dark:shadow-none transition-all duration-150 ${style.hover} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500`}
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl ${style.icon}`}>
                      <Icon className="size-5" />
                    </span>
                    <h3 className="text-base font-semibold leading-snug tracking-tight text-app-text truncate">
                      {cat.title}
                    </h3>
                  </div>
                  <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${style.pill}`}>
                    {cat.topicCount} Topics · {cat.testCount} Tests
                  </span>
                </div>

                <p className="mt-3.5 text-sm leading-relaxed text-app-muted flex-1">
                  {cat.description}
                </p>

                {style.tags.length > 0 && (
                  <div className="mt-3.5 mb-4 flex flex-wrap gap-1.5">
                    {style.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-app-border bg-app-input/70 px-2 py-0.5 text-[11px] font-medium text-app-muted"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 border-t border-app-border/70 pt-3.5 text-[13px]">
                  <span className="font-semibold tabular-nums text-app-text">
                    {cat.questionCount?.toLocaleString()} Questions
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-700 dark:text-indigo-300">
                    View topics
                    <ArrowRight className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Company Placement Questions Banner */}
      <Link
        to="/app/placement/aptitude/most-repeated"
        className="action-card practice-feature group flex flex-col gap-4 rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/90 via-slate-50/70 to-indigo-50/60 p-5 sm:flex-row sm:items-center sm:px-6 dark:border-[#2F3E6A] dark:from-[#151F3B] dark:via-[#121A33] dark:to-[#172245] hover:border-indigo-400/70 transition-colors"
      >
        <div className="flex flex-1 items-center gap-4 min-w-0">
          <svg
            aria-hidden="true"
            viewBox="0 0 86 68"
            fill="none"
            className="w-14 shrink-0 text-indigo-600 dark:text-indigo-300 sm:w-[76px]"
          >
            <circle cx="43" cy="34" r="32" fill="currentColor" opacity=".08" />
            <path d="M6 58h74M14 55V32l17-6v29m24 0V26l17 6v23M31 55V17l12-7 12 7v38" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M37 55V44a6 6 0 0 1 12 0v11M19 37h6m-6 6h6m-6 6h6m36-12h6m-6 6h6m-6 6h6M37 31h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx="43" cy="22" r="4" stroke="currentColor" strokeWidth="2" />
            <path d="M65 7v10m-5-5h10M16 15v6m-3-3h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <div className="min-w-0 space-y-1.5">
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-app-text">
              Company placement questions
            </h2>
            <p className="text-xs sm:text-sm text-app-muted">
              {companyStats.testsCount
                ? `${companyStats.testsCount} tests · ${companyStats.questionsCount.toLocaleString()} questions · Curated tests from top tech companies and recruiters`
                : 'Curated tests from top tech companies and recruiters'}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {COMPANY_CHIPS.map((company) => (
                <span
                  key={company}
                  className="rounded-md border border-indigo-200/70 bg-white/80 px-2 py-0.5 text-[11px] font-medium text-app-text/80 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-200"
                >
                  {company}
                </span>
              ))}
            </div>
          </div>
        </div>
        <span className="practice-primary inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-sm group-hover:bg-indigo-700 transition-colors">
          Browse tests <ArrowRight className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
        </span>
      </Link>
    </div>
  );
};

export default AptitudeDashboardPage;
