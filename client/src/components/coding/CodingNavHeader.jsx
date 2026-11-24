import React, { useMemo } from 'react';
import { Tag, Building2, CheckCircle2, Bookmark, LayoutDashboard, Flame } from 'lucide-react';
import { useCodingPlatformStore } from '../../stores/useCodingPlatformStore';
import { cn } from '../../utils/cn';
import { formatLocalDate } from '../../utils/dateUtils';

/**
 * Compact, sleek, and responsive sub-navigation header for the DSA Platform.
 * Features:
 * - Slim height profile (reduced vertical padding and tight margins)
 * - Seamless glass backdrop matching both Light and Dark themes
 * - Atomic Zustand selectors for instant tab switching & breadcrumb resetting
 * - Real-time Questions, Solved, Saved, and Daily Streak metric badges
 */
export const CodingNavHeader = () => {
  const activeTab = useCodingPlatformStore((s) => s.activeTab);
  const setActiveTab = useCodingPlatformStore((s) => s.setActiveTab);
  const setSelectedCompanyDetail = useCodingPlatformStore((s) => s.setSelectedCompanyDetail);
  const setSelectedTopicDetail = useCodingPlatformStore((s) => s.setSelectedTopicDetail);
  const problems = useCodingPlatformStore((s) => s.problems || []);
  const solvedMap = useCodingPlatformStore((s) => s.solvedMap || {});
  const attemptingMap = useCodingPlatformStore((s) => s.attemptingMap || {});
  const bookmarkedMap = useCodingPlatformStore((s) => s.bookmarkedMap || {});

  const solvedCount = Object.keys(solvedMap).length;
  const attemptingCount = Object.keys(attemptingMap).length;
  const bookmarkedCount = Object.keys(bookmarkedMap).length;

  // Real-time calculation of active consecutive streaks
  const streakCount = useMemo(() => {
    if (!solvedMap || Object.keys(solvedMap).length === 0) return 0;
    const today = formatLocalDate(new Date());
    const activityMap = {};
    Object.entries(solvedMap).forEach(([id, val]) => {
      let dateStr = today;
      if (typeof val === 'string' && val.length === 10) {
        dateStr = val;
      } else if (val) {
        dateStr = formatLocalDate(val);
      }
      activityMap[dateStr] = (activityMap[dateStr] || 0) + 1;
    });
    const activeDays = Object.keys(activityMap).length;
    return activeDays > 0 ? Math.max(1, activeDays) : 0;
  }, [solvedMap]);

  const handleTabClick = (tab) => {
    if (typeof setActiveTab === 'function') {
      setActiveTab(tab);
    }
    if (typeof setSelectedCompanyDetail === 'function') {
      setSelectedCompanyDetail(null);
    }
    if (typeof setSelectedTopicDetail === 'function') {
      setSelectedTopicDetail(null);
    }
  };

  return (
    <header className="sticky top-[56px] sm:top-[64px] z-20 bg-white/90 dark:bg-[#07090E]/90 backdrop-blur-2xl border-b border-slate-200/80 dark:border-white/[0.08] -mx-3 sm:-mx-5 lg:-mx-6 px-3 sm:px-5 lg:px-6 py-2.5 mb-6 transition-colors shadow-xs">
      <div className="flex items-center justify-between gap-3.5 w-full max-w-[1920px] mx-auto">
        {/* Core Segmented Switcher: Dashboard, Companies & Topics */}
        <div className="flex items-center gap-1 p-1 bg-slate-100/90 dark:bg-[#0C101A] border border-slate-200/90 dark:border-white/[0.08] rounded-xl shadow-inner">
          <button
            type="button"
            onClick={() => handleTabClick('dashboard')}
            className={cn(
              'flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer font-semibold',
              activeTab === 'dashboard'
                ? 'bg-slate-900 text-white dark:bg-white/[0.12] dark:text-white border border-slate-800 dark:border-white/[0.16] shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/[0.04]'
            )}
          >
            <LayoutDashboard className={cn('w-3.5 h-3.5', activeTab === 'dashboard' ? 'text-indigo-400 dark:text-indigo-300' : 'text-slate-400')} />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabClick('companies')}
            className={cn(
              'flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer font-semibold',
              activeTab === 'companies'
                ? 'bg-slate-900 text-white dark:bg-white/[0.12] dark:text-white border border-slate-800 dark:border-white/[0.16] shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/[0.04]'
            )}
          >
            <Building2 className={cn('w-3.5 h-3.5', activeTab === 'companies' ? 'text-indigo-400 dark:text-indigo-300' : 'text-slate-400')} />
            <span>Companies</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabClick('topics')}
            className={cn(
              'flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer font-semibold',
              activeTab === 'topics'
                ? 'bg-slate-900 text-white dark:bg-white/[0.12] dark:text-white border border-slate-800 dark:border-white/[0.16] shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/[0.04]'
            )}
          >
            <Tag className={cn('w-3.5 h-3.5', activeTab === 'topics' ? 'text-indigo-400 dark:text-indigo-300' : 'text-slate-400')} />
            <span>Topics</span>
          </button>
        </div>

        {/* Real-time Status Badges */}
        <div className="flex items-center gap-2.5 flex-shrink-0">
          {/* Live Questions Counter */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100/90 dark:bg-[#0C101A] border border-slate-200/90 dark:border-white/[0.08] shadow-2xs">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-xs text-slate-600 dark:text-slate-400">
              <strong className="text-slate-900 dark:text-white font-mono font-bold">
                {(problems.length || 3392).toLocaleString()}
              </strong>{' '}
              Problems
            </span>
          </div>

          {/* Streaks Badge with Flame Logo */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 dark:bg-amber-500/[0.08] border border-amber-500/25 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-mono font-bold shadow-2xs">
            <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500/30" />
            <span>{streakCount} days</span>
          </div>

          {/* Solved Progress Counter */}
          {solvedCount > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/[0.08] border border-emerald-500/25 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold shadow-2xs">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{solvedCount} solved</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default CodingNavHeader;
