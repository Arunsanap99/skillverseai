import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Code2,
  Target,
  ArrowRight,
  Flame,
} from 'lucide-react';
import { Button } from '../ui/Button';

export const WelcomeBanner = ({ userName = 'Alex', streak = 7 }) => {
  const navigate = useNavigate();

  return (
    <div className="rounded-2xl md:rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs dashboard-card-hover">
      {/* Left: User Status & Academic Info */}
      <div className="space-y-1">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Welcome back, {userName}
          </h1>
          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            <Flame className="w-3 h-3 fill-amber-400 text-amber-500" />
            {streak}-day streak
          </span>
        </div>

        <p className="text-xs text-slate-500 dark:text-[#8B949E] flex items-center gap-2 flex-wrap">
          <span>Computer Science & Engineering</span>
          <span>•</span>
          <span>Final Year (Semester 7)</span>
          <span>•</span>
          <span className="text-emerald-600 dark:text-emerald-400 font-medium">Placement Eligible</span>
        </p>
      </div>

      {/* Right: Quick Action Shortcuts (Android 2-col 44px buttons below md, desktop row at md+) */}
      <div className="grid grid-cols-2 md:flex items-center gap-2.5 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-[#DCE3EE] dark:border-[#303C50]">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/app/career/mock-interviews')}
          className="h-11 md:h-auto justify-center border-[#DCE3EE] dark:border-[#303C50] hover:border-slate-300 dark:hover:border-[#2D3748] bg-[#F5F7FB] dark:bg-[#0E1422] text-xs text-slate-600 dark:text-[#8B949E] hover:text-slate-900 dark:hover:text-white rounded-xl md:rounded-lg"
        >
          <Target className="w-3.5 h-3.5 mr-1.5 text-indigo-500 dark:text-indigo-400 shrink-0" />
          <span className="truncate">Mock Interview</span>
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={() => navigate('/app/learning/dsa-platform')}
          className="h-11 md:h-auto justify-center bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-3.5 rounded-xl md:rounded-lg"
        >
          <Code2 className="w-3.5 h-3.5 mr-1.5 shrink-0" />
          <span className="truncate">Practice DSA</span>
          <ArrowRight className="w-3.5 h-3.5 ml-1 shrink-0 hidden sm:inline" />
        </Button>
      </div>
    </div>
  );
};

export default WelcomeBanner;
