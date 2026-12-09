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
    <div className="rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs dashboard-card-hover">
      {/* Left: User Status & Academic Info */}
      <div className="space-y-1">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-[#F4F6FC]">
            Welcome back, {userName}
          </h1>
          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            <Flame className="w-3 h-3 fill-amber-400 text-amber-500" />
            {streak}-day streak
          </span>
        </div>

        <p className="text-xs text-slate-500 dark:text-[#B4BFD6] flex items-center gap-2 flex-wrap">
          <span>Placement Preparation Workspace</span>
          <span>•</span>
          <span>DSA, Aptitude &amp; Mock Interviews</span>
          <span>•</span>
          <span className="text-emerald-600 dark:text-emerald-400 font-medium">Real-time Synced</span>
        </p>
      </div>

      {/* Right: Quick Action Shortcuts */}
      <div className="grid grid-cols-2 md:flex items-center gap-2.5 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-slate-200/80 dark:border-[#24324E]">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/app/career/mock-interviews')}
          className="h-10 md:h-9 justify-center text-xs rounded-lg"
        >
          <Target className="w-3.5 h-3.5 mr-1.5 text-indigo-500 dark:text-[#748BFF] shrink-0" />
          <span className="truncate">Mock Interview</span>
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={() => navigate('/app/learning/dsa-platform')}
          className="h-10 md:h-9 justify-center text-xs font-semibold px-3.5 rounded-lg"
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
