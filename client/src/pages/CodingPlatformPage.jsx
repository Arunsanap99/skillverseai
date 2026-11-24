import React, { useEffect, useMemo } from 'react';
import {
  Code2,
  Terminal,
  Briefcase,
  Flame,
  CheckCircle2,
} from 'lucide-react';
import { useCodingPlatformStore } from '../stores/useCodingPlatformStore';
import { CodingDashboardTab } from '../components/coding/CodingDashboardTab';
import { TopicWisePracticeTab } from '../components/coding/TopicWisePracticeTab';
import { CompanyWiseQuestionsTab } from '../components/coding/CompanyWiseQuestionsTab';
import { cn } from '../utils/cn';
import { formatLocalDate } from '../utils/dateUtils';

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

  return (
    <div className="pb-16 animate-in fade-in duration-150 max-w-[1920px] mx-auto">
      {/* Sleek, Modern Executive DSA Navbar — Tabs on Left, Telemetry Badges on Right with Individual Borders */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pt-1">
        {/* Left: Section Navigation Options (Each with its Own Border) */}
        <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
          {/* Option 1: Dashboard (Individual Border) */}
          <button
            type="button"
            onClick={() => handleTabSwitch('dashboard')}
            className={cn(
              'flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer font-sans shadow-2xs border',
              activeTab === 'dashboard'
                ? 'bg-indigo-600 border-indigo-500 text-white shadow-xs'
                : 'bg-white dark:bg-[#0C101A] border-slate-200/90 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/[0.04]'
            )}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>

          {/* Option 2: Companies (Individual Border) */}
          <button
            type="button"
            onClick={() => handleTabSwitch('companies')}
            className={cn(
              'flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer font-sans shadow-2xs border',
              activeTab === 'companies'
                ? 'bg-indigo-600 border-indigo-500 text-white shadow-xs'
                : 'bg-white dark:bg-[#0C101A] border-slate-200/90 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/[0.04]'
            )}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Companies</span>
          </button>

          {/* Option 3: Topics (Individual Border) */}
          <button
            type="button"
            onClick={() => handleTabSwitch('topics')}
            className={cn(
              'flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer font-sans shadow-2xs border',
              activeTab === 'topics'
                ? 'bg-indigo-600 border-indigo-500 text-white shadow-xs'
                : 'bg-white dark:bg-[#0C101A] border-slate-200/90 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/[0.04]'
            )}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Topics</span>
          </button>
        </div>

        {/* Right: Three Telemetry Badges (Each with its Own Border) */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0C101A] border border-slate-200/90 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 text-xs font-mono font-medium shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>{(problems.length || 3392).toLocaleString()} Problems</span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0C101A] border border-slate-200/90 dark:border-white/[0.08] text-amber-600 dark:text-amber-400 text-xs font-mono font-medium shadow-2xs">
            <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500/25" />
            <span>{streakCount} {streakCount === 1 ? 'day' : 'days'}</span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0C101A] border border-slate-200/90 dark:border-white/[0.08] text-emerald-600 dark:text-emerald-400 text-xs font-mono font-medium shadow-2xs">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{solvedCount} solved</span>
          </div>
        </div>
      </div>

      {/* Active Practice Module */}
      <main className="transition-all duration-150">
        {activeTab === 'dashboard' && <CodingDashboardTab />}
        {activeTab === 'companies' && <CompanyWiseQuestionsTab />}
        {activeTab === 'topics' && <TopicWisePracticeTab />}
      </main>
    </div>
  );
};

export default CodingPlatformPage;
