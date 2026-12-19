import React, { useEffect, useMemo } from 'react';
import {
  Code2,
  Terminal,
  Briefcase,
  Flame,
  CheckCircle2,
  Layers,
} from 'lucide-react';
import { useCodingPlatformStore } from '../stores/useCodingPlatformStore';
import { CodingDashboardTab } from '../components/coding/CodingDashboardTab';
import { TopicWisePracticeTab } from '../components/coding/TopicWisePracticeTab';
import { CompanyWiseQuestionsTab } from '../components/coding/CompanyWiseQuestionsTab';
import { QuestionsWorkspaceView } from '../components/coding/QuestionsWorkspaceView';
import { NEETCODE_150_PROBLEMS, NEETCODE_PATTERNS } from '../data/neetcodeCatalog';
import { cn } from '../utils/cn';
import { formatLocalDate } from '../utils/dateUtils';
import { useSkillioCapabilities } from '../services/skillioCapabilityRegistry';

/**
 * SkillVerse AI — Executive DSA & Coding Interview Platform
 * Clean, modern SaaS-grade interface without awkward stacked navbars.
 */
export const CodingPlatformPage = () => {
  const activeTab = useCodingPlatformStore((s) => s.activeTab);
  const setActiveTab = useCodingPlatformStore((s) => s.setActiveTab);
  const setSelectedCompanyDetail = useCodingPlatformStore((s) => s.setSelectedCompanyDetail);
  const setSelectedTopicDetail = useCodingPlatformStore((s) => s.setSelectedTopicDetail);
  const problems = useCodingPlatformStore((s) => s.problems || []);
  const solvedMap = useCodingPlatformStore((s) => s.solvedMap || {});
  const initRealtime = useCodingPlatformStore((s) => s.initRealtime);

  const solvedCount = Object.keys(solvedMap).length;

  // Real consecutive streak calculation (0 if no problems solved)
  const streakCount = useMemo(() => {
    if (!solvedMap || Object.keys(solvedMap).length === 0) return 0;
    const now = new Date();
    const todayStr = formatLocalDate(now);

    const dates = new Set();
    Object.values(solvedMap).forEach((val) => {
      if (typeof val === 'string' && val.length === 10) {
        dates.add(val);
      } else if (val) {
        dates.add(formatLocalDate(val));
      }
    });

    if (dates.size === 0) return 0;

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = formatLocalDate(yesterday);

    let streak = 0;
    let checkDate = dates.has(todayStr)
      ? new Date(now)
      : dates.has(yesterdayStr)
      ? new Date(yesterday)
      : null;

    if (!checkDate) return 0;

    while (true) {
      const s = formatLocalDate(checkDate);
      if (dates.has(s)) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  }, [solvedMap]);

  useEffect(() => {
    initRealtime();
  }, [initRealtime]);

  const handleTabSwitch = (tab) => {
    setActiveTab(tab);
    if (setSelectedCompanyDetail) setSelectedCompanyDetail(null);
    if (setSelectedTopicDetail) setSelectedTopicDetail(null);
  };

  useSkillioCapabilities('dsa_platform', {
    switch_tab: (tab) => {
      const target = String(tab || 'problems').toLowerCase();
      handleTabSwitch(target);
      return true;
    },
    open_problem: (problemName) => {
      handleTabSwitch('problems');
      const q = String(problemName || '').trim().toLowerCase();
      const match =
        problems.find((p) => String(p.title || '').toLowerCase() === q) ||
        problems.find((p) => String(p.title || '').toLowerCase().includes(q)) ||
        NEETCODE_150_PROBLEMS.find((p) => String(p.title || '').toLowerCase().includes(q));
      if (match) {
        useCodingPlatformStore.getState().openProblemSolver?.(match);
        return true;
      }
      return false;
    },
  });

  return (
    <div className="pb-16 animate-in fade-in duration-150 max-w-[1920px] mx-auto">
      {/* Sleek, Modern Executive DSA Navbar — Tabs on Left, Telemetry Badges on Right with Individual Borders */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 mb-4 sm:mb-5 pt-1">
        {/* Left: Section Navigation Options (Each with its Own Border) */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 flex-wrap">
          {/* Option 1: Dashboard (Individual Border) */}
          <button
            type="button"
            onClick={() => handleTabSwitch('dashboard')}
            className={cn(
              'flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer font-sans shadow-2xs border whitespace-nowrap',
              activeTab === 'dashboard'
                ? 'bg-primary border-primary text-primary-foreground shadow-xs'
                : 'bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E] text-slate-700 dark:text-[#A8B5CA] hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-[#1A2540]'
            )}
          >
            <Terminal className="w-3.5 h-3.5 shrink-0" />
            <span>Dashboard</span>
          </button>

          {/* Option 2: Companies (Individual Border) */}
          <button
            type="button"
            onClick={() => handleTabSwitch('companies')}
            className={cn(
              'flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer font-sans shadow-2xs border whitespace-nowrap',
              activeTab === 'companies'
                ? 'bg-primary border-primary text-primary-foreground shadow-xs'
                : 'bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E] text-slate-700 dark:text-[#A8B5CA] hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-[#1A2540]'
            )}
          >
            <Briefcase className="w-3.5 h-3.5 shrink-0" />
            <span>Companies</span>
          </button>

          {/* Option 3: Topics (Individual Border) */}
          <button
            type="button"
            onClick={() => handleTabSwitch('topics')}
            className={cn(
              'flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer font-sans shadow-2xs border whitespace-nowrap',
              activeTab === 'topics'
                ? 'bg-primary border-primary text-primary-foreground shadow-xs'
                : 'bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E] text-slate-700 dark:text-[#A8B5CA] hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-[#1A2540]'
            )}
          >
            <Code2 className="w-3.5 h-3.5 shrink-0" />
            <span>Topics</span>
          </button>

          {/* Option 4: NeetCode 150 (Official Curated 150 Sheet) */}
          <button
            type="button"
            onClick={() => handleTabSwitch('neetcode150')}
            className={cn(
              'flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer font-sans shadow-2xs border whitespace-nowrap',
              activeTab === 'neetcode150'
                ? 'bg-primary border-primary text-primary-foreground shadow-xs'
                : 'bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E] text-slate-700 dark:text-[#A8B5CA] hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-[#1A2540]'
            )}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>NeetCode 150</span>
          </button>
        </div>

        {/* Right: Three Telemetry Badges (Single Clean Row on Mobile & Desktop) */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-white dark:bg-[#11182B] border border-slate-200/90 dark:border-[#24324E] text-slate-700 dark:text-[#A8B5CA] text-[11px] sm:text-xs font-mono font-medium shadow-2xs whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span>{(problems.length || 3392).toLocaleString()} Problems</span>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-white dark:bg-[#11182B] border border-slate-200/90 dark:border-[#24324E] text-amber-800 dark:text-amber-400 text-[11px] sm:text-xs font-mono font-medium shadow-2xs whitespace-nowrap">
            <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500/25 shrink-0" />
            <span>{streakCount} {streakCount === 1 ? 'day' : 'days'}</span>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-white dark:bg-[#11182B] border border-slate-200/90 dark:border-[#24324E] text-emerald-800 dark:text-emerald-400 text-[11px] sm:text-xs font-mono font-medium shadow-2xs whitespace-nowrap">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{solvedCount} solved</span>
          </div>
        </div>
      </div>

      {/* Active Practice Module */}
      <main className="transition-all duration-150">
        {activeTab === 'dashboard' && <CodingDashboardTab />}
        {activeTab === 'companies' && <CompanyWiseQuestionsTab />}
        {activeTab === 'topics' && <TopicWisePracticeTab />}
        {activeTab === 'neetcode150' && (
          <QuestionsWorkspaceView
            title="NeetCode 150 Roadmap"
            subtitle="Official 150 high-yield interview questions across 18 core patterns"
            type="neetcode"
            backLabel="Dashboard"
            onBack={() => handleTabSwitch('dashboard')}
            allQuestions={NEETCODE_150_PROBLEMS}
            patterns={NEETCODE_PATTERNS}
          />
        )}
      </main>
    </div>
  );
};

export default CodingPlatformPage;
