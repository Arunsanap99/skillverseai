import '../styles/practice.css';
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
    <div className="practice-page mx-auto max-w-7xl pb-16">
      <header className="mb-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[26px] font-semibold tracking-tight text-app-text sm:text-3xl">DSA practice</h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-medium tabular-nums text-app-muted">
            <span>{problems.length.toLocaleString()} problems</span>
            <span className="inline-flex items-center gap-1.5"><Flame className="size-4 text-amber-500" />{streakCount}-day streak</span>
            <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-4 text-emerald-500" />{solvedCount} solved</span>
          </div>
        </div>
        <nav aria-label="DSA practice" className="choice-buttons grid grid-cols-2 sm:flex sm:w-fit">
          {[
            ['dashboard', 'Dashboard', Terminal],
            ['companies', 'Companies', Briefcase],
            ['topics', 'Topics', Code2],
            ['neetcode150', 'NeetCode 150', Layers],
          ].map(([id, label, Icon]) => (
            <button key={id} type="button" aria-pressed={activeTab === id} onClick={() => handleTabSwitch(id)}
              className={cn(
                'flex min-h-10 items-center justify-center gap-2 rounded-lg px-2 text-[13px] font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 motion-safe:transition-colors sm:px-4',
                activeTab === id ? 'practice-primary bg-indigo-600 text-white' : 'text-app-muted hover:bg-app-hover hover:text-app-text'
              )}>
              <Icon className="size-4 shrink-0" />{label}
            </button>
          ))}
        </nav>
      </header>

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
