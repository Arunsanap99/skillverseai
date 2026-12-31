import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Bell, Bookmark, Building, GraduationCap, School, Search, Sparkles, X, ClipboardList, UserPlus, Laptop, Briefcase, LayoutGrid, BookOpen, Brain, Mic, FileText, Compass,
} from 'lucide-react';
import { NAVIGATION_GROUPS } from '../../config/navigation';

const modules = Object.fromEntries(NAVIGATION_GROUPS.flatMap((group) => group.items.map((item) => [item.id, item])));
const directory = [
  ['Learning & practice', [
    modules['study-assistant'], modules['dsa-platform'], modules['aptitude-practice'],
    { name: 'Repeated questions', path: '/app/placement/aptitude/most-repeated', icon: ClipboardList },
    modules['mock-interviews'], modules['communication-coach'],
  ]],
  ['Career', [
    modules['resume-builder'], modules['career-advisor'],
    modules['job-matching'], { name: 'Campus placements', path: '/app/placement/dashboard', icon: School },
  ]],
  ['Recruitment', [
    modules.recruitment, { name: 'Explore jobs', path: '/app/recruitment/jobs', icon: Search },
    { name: 'Companies', path: '/app/recruitment/companies', icon: Building },
    { name: 'Saved jobs', path: '/app/recruitment/saved', icon: Bookmark },
    { name: 'Internships', path: '/app/recruitment/internships', icon: GraduationCap },
    { name: 'Fresher jobs', path: '/app/recruitment/fresher', icon: UserPlus },
    { name: 'Experienced roles', path: '/app/recruitment/experienced', icon: Briefcase },
    { name: 'Remote jobs', path: '/app/recruitment/remote', icon: Laptop }, modules['recruiter-portal'],
  ]],
  ['Personal', [
    modules['student-profile'], { name: 'Notifications', path: '/app/system/notifications', icon: Bell },
    modules.settings, modules['help-support'],
  ]],
  ['Coming soon', [modules['project-workspace'], modules['portfolio-builder']]],
];

const shortcuts = [
  ['study-assistant', 'Study Studio', BookOpen, 'bg-blue-100 text-blue-700 dark:bg-blue-400/15 dark:text-blue-300'],
  ['aptitude-practice', 'Aptitude', Brain, 'bg-orange-100 text-orange-700 dark:bg-orange-400/15 dark:text-orange-300'],
  ['communication-coach', 'Speaking', Mic, 'bg-teal-100 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300'],
  ['resume-builder', 'Resume', FileText, 'bg-rose-100 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300'],
  ['recruitment', 'Jobs', Search, 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300'],
  ['career-advisor', 'Career advisor', Compass, 'bg-violet-100 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300'],
  ['job-matching', 'Job matching', Briefcase, 'bg-sky-100 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300'],
];

export function AllTools({ className, children, current }) {
  const { pathname } = useLocation();
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const groups = directory.map(([title, items]) => [title, items.filter(Boolean).filter((item) =>
    [item.name, item.path, item.description].join(' ').toLowerCase().includes(query))]);
  const showAssistant = 'ask skillio ai assistant'.includes(query);

  return (
    <Dialog.Root onOpenChange={() => setSearch('')}>
      <Dialog.Trigger className={className} aria-current={current ? 'page' : undefined}>
        {children || <>
        <span className="grid size-8 shrink-0 place-items-center rounded-[10px] motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 bg-indigo-100 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-200" aria-hidden="true">
          <LayoutGrid className="size-5" />
        </span>
        All tools
        </>}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[1100] bg-slate-950/50 backdrop-blur-sm" />
        <Dialog.Content aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-[1101] mx-auto flex h-fit max-h-[88dvh] w-full max-w-2xl flex-col rounded-t-3xl bg-app-card px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-app-text shadow-xl sm:inset-0 sm:m-auto sm:w-[94%] sm:rounded-2xl sm:p-5">
          <div className="flex items-center justify-between">
            <Dialog.Title className="text-xl font-semibold tracking-tight">All tools</Dialog.Title>
            <Dialog.Close aria-label="Close tools" className="grid size-11 place-items-center rounded-full bg-app-hover"><X className="size-5" /></Dialog.Close>
          </div>
          <label className="my-3 flex items-center gap-3 rounded-xl bg-app-input px-3 focus-within:ring-2 focus-within:ring-purple-primary">
            <Search className="size-4 text-app-muted" />
            <input aria-label="Find a tool" placeholder="Find a tool" value={search} onChange={(e) => setSearch(e.target.value)}
              className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-app-muted" />
          </label>
          <div className="space-y-4 overflow-y-auto overscroll-contain py-1">
            {showAssistant && <Dialog.Close asChild>
              <button type="button" onClick={async () => {
                const { useAIAssistantStore } = await import('../../stores/useAIAssistantStore');
                useAIAssistantStore.setState({ isOpen: true, isMinimized: false });
              }}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-app-hover px-3 py-2 text-sm font-medium text-purple-primary">
                <Sparkles className="size-4" /> Ask Skillio
              </button>
            </Dialog.Close>}
            {groups.map(([title, items], index) => items.length > 0 && (
              <section key={title}>
                <h3 className="mb-2 text-sm font-semibold">{title}</h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {items.map(({ path, name, icon: Icon }) => (
                    <Dialog.Close asChild key={path}>
                      <Link to={path} aria-current={pathname === path ? 'page' : undefined}
                        className="flex min-h-14 min-w-0 items-center gap-2 rounded-xl border border-app-border px-2 py-2 text-[13px] font-medium leading-4 hover:bg-app-hover active:bg-app-hover aria-[current=page]:border-purple-primary aria-[current=page]:bg-app-hover">
                        <span className={`grid size-8 shrink-0 place-items-center rounded-[10px] ${['text-blue-700 bg-blue-500/10 dark:text-blue-300','text-violet-700 bg-violet-500/10 dark:text-violet-300','text-teal-700 bg-teal-500/10 dark:text-teal-300'][index] || 'text-app-muted bg-app-hover'}`}>
                          <Icon size={18} />
                        </span>
                        <span className="min-w-0 break-words">{name}</span>
                      </Link>
                    </Dialog.Close>
                  ))}
                </div>
              </section>
            ))}
            {!showAssistant && groups.every(([, items]) => !items.length) && <p role="status" className="py-6 text-center text-sm text-app-muted">No matching tools</p>}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function DashboardTools() {
  const itemClass = 'group flex min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-transparent bg-transparent px-1 py-2 text-center text-xs leading-4 font-medium text-app-text transition-all hover:border-purple-secondary/35 hover:bg-app-hover hover:text-purple-primary focus-visible:ring-2 focus-visible:ring-purple-primary sm:text-[13px] xl:flex-row xl:gap-2 xl:px-2.5 xl:py-2.5';
  return (
    <nav aria-label="Dashboard shortcuts" className="choice-buttons my-4 grid grid-cols-4 gap-1 rounded-2xl border border-app-border bg-app-card/95 p-1.5 shadow-sm dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04),0_8px_24px_-12px_rgba(4,8,20,0.65)] md:grid-cols-8 md:gap-1.5 xl:my-5">
      {shortcuts.map(([id, title, Icon, color]) => (
        <Link key={id} to={modules[id].path} className={itemClass} title={modules[id].name}>
          <span className={`grid size-8 shrink-0 place-items-center rounded-[10px] motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 ${color}`} aria-hidden="true">
            <Icon className="size-5" />
          </span>
          <span className="hidden min-[420px]:block md:hidden lg:block">{title}</span>
          <span className="min-[420px]:hidden md:block lg:hidden">{id === 'career-advisor' ? 'Career' : id === 'job-matching' ? 'Job fit' : id === 'study-assistant' ? 'Study' : title}</span>
        </Link>
      ))}
      <AllTools className={itemClass} />
    </nav>
  );
}
