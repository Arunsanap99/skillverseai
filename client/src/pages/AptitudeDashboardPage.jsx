import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calculator,
  Brain,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Award,
  RotateCcw,
  Flame,
  Sparkles,
  Building2,
  Play,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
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
    gradient: 'from-amber-500/10 via-orange-500/5 to-transparent',
    border: 'hover:border-amber-400/60 dark:hover:border-amber-500/50',
    iconBg: 'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-200/70 dark:border-amber-500/30',
    badge: 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200/60 dark:border-amber-500/20',
  },
  logical: {
    gradient: 'from-indigo-500/10 via-purple-500/5 to-transparent',
    border: 'hover:border-indigo-400/60 dark:hover:border-[#748BFF]',
    iconBg: 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-[#748BFF] border-indigo-200/70 dark:border-indigo-500/30',
    badge: 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-[#748BFF] border-indigo-200/60 dark:border-indigo-500/20',
  },
  verbal: {
    gradient: 'from-emerald-500/10 via-teal-500/5 to-transparent',
    border: 'hover:border-emerald-400/60 dark:hover:border-emerald-500/50',
    iconBg: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-500/30',
    badge: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200/60 dark:border-emerald-500/20',
  },
};

export const AptitudeDashboardPage = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [companyStats, setCompanyStats] = useState({ testsCount: 25, questionsCount: 424 });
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

  if (loading) {
    return <LoadingState message="Loading Aptitude Practice portal..." />;
  }

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-200 max-w-7xl mx-auto">
      {/* 1. Header Hero Banner — Unified with WelcomeBanner & Card */}
      <Card className="p-5 sm:p-6 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-medium bg-indigo-500/10 text-indigo-600 dark:text-[#748BFF] border border-indigo-500/20">
              <Award className="w-3.5 h-3.5" />
              <span>Campus Placement Assessments</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-[#F4F6FC]">
              Aptitude &amp; Technical Reasoning
            </h1>
            <p className="text-xs text-slate-500 dark:text-[#B4BFD6] leading-relaxed font-normal">
              Structured preparation covering Quantitative Aptitude, Logical Reasoning, and Verbal Ability with 15-question benchmark assessments, 30-minute timers, and zero negative marking.
            </p>
          </div>

          {/* Quick Metrics Cards */}
          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="px-4 py-3 rounded-xl bg-slate-50/80 dark:bg-[#151E35] border border-slate-200/90 dark:border-[#24324E] text-center">
              <span className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F4F6FC] block font-mono">
                {totalTopics || 105}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-[#B4BFD6] font-medium">Topics</span>
            </div>
            <div className="px-4 py-3 rounded-xl bg-slate-50/80 dark:bg-[#151E35] border border-slate-200/90 dark:border-[#24324E] text-center">
              <span className="text-xl sm:text-2xl font-bold text-indigo-600 dark:text-[#748BFF] block font-mono">
                {totalTests || 315}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-[#B4BFD6] font-medium">Timed Tests</span>
            </div>
            <div className="px-4 py-3 rounded-xl bg-slate-50/80 dark:bg-[#151E35] border border-slate-200/90 dark:border-[#24324E] text-center">
              <span className="text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400 block font-mono">
                {(totalQuestions || 4725).toLocaleString()}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-[#B4BFD6] font-medium">Questions</span>
            </div>
          </div>
        </div>

        {/* Feature Highlights Banner */}
        <div className="mt-5 pt-4 border-t border-slate-200/70 dark:border-[#24324E] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-600 dark:text-[#B4BFD6]">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-500 dark:text-[#748BFF] shrink-0" />
            <span>30-Minute Timer • 15 Fixed Questions</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Zero Negative Marking • 15 Total Marks</span>
          </div>
          <div className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-purple-500 shrink-0" />
            <span>Unlimited Retakes • Detailed Explanations</span>
          </div>
        </div>
      </Card>

      {/* 2. Featured Premier Module: Most Repeated Company Questions Card */}
      <Card
        variant="interactive"
        onClick={() => navigate('/app/placement/aptitude/most-repeated')}
        className="group p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-6"
      >
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-indigo-600 dark:bg-[#5064F5] text-white flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
            <Flame className="w-6 h-6" />
          </div>

          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-indigo-500/10 text-indigo-600 dark:text-[#748BFF] border border-indigo-500/20">
                PYQ &amp; Company Benchmark
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono text-slate-500 dark:text-[#B4BFD6] border border-slate-200/90 dark:border-[#24324E]">
                TCS NQT • TCS Ninja • Kody • Aress
              </span>
            </div>

            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-[#F4F6FC] tracking-tight group-hover:text-indigo-600 dark:group-hover:text-[#748BFF] transition-colors">
              Most Repeated Company Questions
            </h2>

            <p className="text-xs text-slate-500 dark:text-[#B4BFD6] leading-relaxed max-w-2xl font-normal">
              High-frequency previous year questions and authentic placement assessments curated from top hiring companies (TCS NQT, TCS Ninja, Kody Technolab, Aress Software, etc.).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="hidden lg:block text-right">
            <div className="text-base font-bold font-mono text-slate-900 dark:text-[#F4F6FC]">
              {companyStats.testsCount} Tests
            </div>
            <div className="text-[11px] text-slate-500 dark:text-[#B4BFD6] font-mono">
              {companyStats.questionsCount} Questions
            </div>
          </div>

          <button
            type="button"
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 dark:bg-[#5064F5] dark:hover:bg-[#748BFF] text-white text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer transition-all"
          >
            <span>Explore Tests</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </Card>

      {/* 3. Three Category Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {categories.map((cat) => {
          const Icon = CATEGORY_ICONS[cat.id] || Brain;
          const style = CATEGORY_STYLES[cat.id] || CATEGORY_STYLES.quant;

          return (
            <Card
              key={cat.id}
              variant="interactive"
              onClick={() => navigate(`/app/placement/aptitude/${cat.id}`)}
              className={`group p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden ${style.border}`}
            >
              <div className={`absolute top-0 right-0 w-36 h-36 rounded-full bg-gradient-to-br ${style.gradient} pointer-events-none`} />

              <div className="space-y-4 relative z-10">
                <div className="flex items-center justify-between">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center border shadow-2xs group-hover:scale-105 transition-transform ${style.iconBg}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className={`text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg border ${style.badge}`}>
                    {cat.topicCount} Topics
                  </span>
                </div>

                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-[#F4F6FC] tracking-tight group-hover:text-indigo-600 dark:group-hover:text-[#748BFF] transition-colors">
                    {cat.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-[#B4BFD6] mt-1.5 leading-relaxed">
                    {cat.description}
                  </p>
                </div>

                {/* Subgroup Badges */}
                {cat.subgroups && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {cat.subgroups.map((sub, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded text-[10px] font-medium text-slate-600 dark:text-[#B4BFD6] bg-slate-50/80 dark:bg-[#151E35] border border-slate-200/90 dark:border-[#24324E]"
                      >
                        {sub}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Bottom Card Footer */}
              <div className="mt-5 pt-3.5 border-t border-slate-200/70 dark:border-[#24324E] flex items-center justify-between relative z-10">
                <div className="text-xs text-slate-500 dark:text-[#B4BFD6]">
                  <strong className="text-slate-900 dark:text-[#F4F6FC] font-mono">{cat.testCount}</strong> Tests •{' '}
                  <strong className="text-slate-900 dark:text-[#F4F6FC] font-mono">{cat.questionCount}</strong> Qs
                </div>
                <div className="flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-[#748BFF] group-hover:translate-x-1 transition-transform">
                  <span>Explore Topics</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default AptitudeDashboardPage;
