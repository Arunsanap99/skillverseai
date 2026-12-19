import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Code2, Flame, Video } from 'lucide-react';
import { Button } from '../ui/Button';
import { DashboardLandscape } from './DashboardLandscape';

export const WelcomeBanner = ({ userName, today, streak }) => {
  const navigate = useNavigate();
  const date = new Date(today + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <section className="relative isolate overflow-hidden rounded-2xl bg-[#E9EEFF] dark:bg-[#191F40] sm:rounded-[22px] lg:flex lg:min-h-[clamp(148px,25svh,260px)] lg:items-center">
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[clamp(125px,31vw,235px)] overflow-hidden md:inset-y-0 md:left-auto md:h-full md:w-[60%] lg:max-w-[52%] lg:aspect-[5/1] lg:w-auto">
        <DashboardLandscape />
        <div className="absolute inset-0 bg-gradient-to-b from-[#E9EEFF] to-transparent to-35% dark:from-[#191F40] md:bg-gradient-to-r md:via-[#E9EEFF]/75 md:via-20% md:to-60% dark:md:via-[#191F40]/75" />
      </div>
      <div className="px-4 pb-[clamp(125px,31vw,235px)] pt-5 min-[380px]:px-6 sm:px-8 md:w-[62%] md:py-8 lg:px-[3vw] lg:py-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-medium text-slate-600 dark:text-indigo-100">
          <span className="inline-flex items-center gap-2">
            <CalendarDays className="size-4 text-purple-primary" />{date}
          </span>
          {streak > 0 && <span className="inline-flex items-center gap-1.5">
            <Flame className="size-4 fill-orange-400 text-orange-500" />{streak}-day streak
          </span>}
        </div>
        <h1 className="mt-2 text-[clamp(1.65rem,3vw,2.5rem)] lg:text-[clamp(28px,4.7svh,44px)] font-semibold leading-[1.16] tracking-[-0.045em] text-app-text [overflow-wrap:anywhere]">
          {greeting}, {userName.trim().split(/\s+/)[0]}
        </h1>
        <div className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:gap-3 lg:mt-[clamp(12px,5svh-18px,28px)]">
          <Button onClick={() => navigate('/app/learning/dsa-platform')} className="min-h-11 rounded-[10px] px-1 text-xs min-[380px]:text-[13px] sm:px-5 sm:text-sm">
            <Code2 className="size-4" />Practice DSA
          </Button>
          <Button onClick={() => navigate('/app/career/mock-interviews')} variant="secondary" className="min-h-11 rounded-[10px] bg-white px-1 text-xs shadow-sm hover:bg-indigo-50 min-[380px]:text-[13px] sm:px-5 sm:text-sm dark:bg-white/10 dark:hover:bg-white/15">
            <Video className="size-4" />Mock interview
          </Button>
        </div>
      </div>
    </section>
  );
};

export default WelcomeBanner;
