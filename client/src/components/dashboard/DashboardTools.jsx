import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Bell, Bookmark, Building, GraduationCap, School, Search, Sparkles, X, ClipboardList, UserPlus, Laptop, Briefcase,
} from 'lucide-react';
import { NAVIGATION_GROUPS } from '../../config/navigation';
import { useAIAssistantStore } from '../../stores/useAIAssistantStore';

const modules = Object.fromEntries(NAVIGATION_GROUPS.flatMap((group) => group.items.map((item) => [item.id, item])));
const directory = [
  ['Learning & practice', [
    modules['study-assistant'], modules['dsa-platform'], modules['aptitude-practice'],
    { name: 'Repeated questions', path: '/app/placement/aptitude/most-repeated', icon: ClipboardList },
    modules['mock-interviews'], modules['communication-coach'],
  ]],
  ['Career', [
    modules['career-advisor'], modules['resume-builder'], modules['project-workspace'], modules['portfolio-builder'],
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
];

// The same hand-drawn symbols work on the light and midnight backgrounds.
const shortcuts = [
  ['study-assistant', 'Study Studio', <g key="book">
    <path d="M4 13l21-5 21 5v28l-21 4-21-4Z" fill="#2563CE" />
    <path d="M6 9Q17 6 25 12Q33 6 44 9V37Q33 34 25 41Q17 34 6 37Z" fill="#83BCFF"/>
    <path d="M25 12Q33 6 44 9V37Q33 34 25 41Z" fill="#4787F7"/>
    <path d="M11 16q5-1 9 1m-9 5q5-1 9 1m10-6q4-2 9-1m-9 7 7-1" stroke="#F8FAFF" strokeWidth="2.3" strokeLinecap="round"/>
    <path d="M33 31l6-1v14l-3-2-3 3Z" fill="#FFC451" />
  </g>],
  ['aptitude-practice', 'Aptitude', <g key="blocks" transform="rotate(-9 25 25)">
    <rect x="6" y="6" width="38" height="39" rx="10" fill="#DA681B" />
    <rect x="6" y="4" width="38" height="38" rx="10" fill="#FFA23B" />
    <path d="M12 15h9m-4.5-4.5v9M29 15h9M13 27l7 7m-7 0 7-7m9 1h9m-9 5h9" stroke="#FFF" strokeWidth="2.8" strokeLinecap="round" />
  </g>],
  ['communication-coach', 'Speak', <g key="speak">
    <path d="M31 19C50 19 50 38 43 40l1 6-9-4c-21 3-25-23-4-23" fill="#0D9488" />
    <path d="M5 24C-2 1 36-4 37 17c1 12-9 17-21 15L6 38l2-10Z" fill="#2CC4B3"/>
    <path d="M11 18v3m6-9v14m6-11v8m6-6v3" stroke="white" strokeWidth="3" strokeLinecap="round" />
  </g>],
  ['resume-builder', 'Resume', <g key="resume">
    <rect x="6" y="7" width="30" height="39" rx="5" fill="#E77579" transform="rotate(-8 21 26)" />
    <path d="M18 4h15l10 10v23q0 5-5 5H18q-5 0-5-5V9q0-5 5-5" fill="#FF9885" />
    <path d="M33 4v6q0 4 4 4h6" fill="#FFD6CA" />
    <circle cx="23" cy="14" r="3.3" fill="white" />
    <path d="M18 21a5 4 0 0 1 10 0" fill="white"/>
    <path d="M20 27h16m-16 6h11" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
  </g>],
  ['project-workspace', 'Projects', <g key="folder">
    <path d="M4 13q0-5 5-5h10l6 6h15q5 0 5 5v17q0 5-5 5H9q-5 0-5-5Z" fill="#99570B"/>
    <rect x="8" y="15" width="33" height="18" rx="3" fill="#FFF2C2"/>
    <path d="M5 23q0-4 5-4h33q5 0 4 5l-3 14q-1 4-6 4H9q-5 0-5-5Z" fill="#FFBD38" />
    <path d="M20 27l-4 4 4 4m10-8 4 4-4 4" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/>
  </g>],
  ['career-advisor', 'Career advisor', <g key="compass">
    <circle cx="25" cy="26" r="21" fill="#5545B8"/><circle cx="25" cy="24" r="20" fill="#9479F6"/>
    <circle cx="25" cy="24" r="16" stroke="#D8CEFF" strokeWidth="1.8" fill="#7760E3"/>
    <path d="M36 13l-7 15-8-8Z" fill="#FFF"/><path d="M14 35l7-15 8 8Z" fill="#FFC96E"/>
    <circle cx="25" cy="24" r="2.4" fill="#443290"/>
  </g>],
  ['job-matching', 'Job matching', <g key="bag">
    <rect x="17" y="7" width="16" height="12" rx="4" stroke="#507DBC" strokeWidth="4" fill="none"/>
    <rect x="4" y="14" width="42" height="29" rx="6" fill="#3261B6" />
    <path d="M4 19q0-6 6-6h30q6 0 6 6v5q-19 10-42 0Z" fill="#619CEC"/>
    <rect x="21" y="25" width="8" height="8" rx="2" fill="#F9D474" />
  </g>],
];

function AllTools({ className }) {
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const groups = directory.map(([title, items]) => [title, items.filter((item) =>
    [item.name, item.path, item.description].join(' ').toLowerCase().includes(query))]);
  const showAssistant = 'ask skillio ai assistant'.includes(query);

  return (
    <Dialog.Root onOpenChange={() => setSearch('')}>
      <Dialog.Trigger className={className}>
        <span className="grid size-10 grid-cols-2 gap-1 p-1 text-app-muted sm:size-12 sm:gap-1.5 sm:p-1.5" aria-hidden="true">
          {[0,1,2,3].map((i) => <span key={i} className="rounded-[4px] border-[2.5px] border-current" />)}
        </span>
        All tools
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[1100] bg-slate-950/50 backdrop-blur-sm" />
        <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-[1101] m-auto flex h-fit max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-3xl flex-col rounded-2xl bg-app-card p-4 text-app-text shadow-xl sm:p-6">
          <div className="flex items-center justify-between">
            <Dialog.Title className="text-xl font-semibold tracking-tight">All tools</Dialog.Title>
            <Dialog.Close aria-label="Close tools" className="grid size-9 place-items-center rounded-lg hover:bg-app-hover"><X className="size-5" /></Dialog.Close>
          </div>
          <label className="my-3 flex items-center gap-3 rounded-xl bg-app-input px-3 focus-within:ring-2 focus-within:ring-purple-primary">
            <Search className="size-4 text-app-muted" />
            <input aria-label="Find a tool" placeholder="Find a tool" value={search} onChange={(e) => setSearch(e.target.value)}
              className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-app-muted" />
          </label>
          <div className="space-y-4 overflow-y-auto py-2">
            {showAssistant && <Dialog.Close asChild>
              <button type="button" onClick={() => useAIAssistantStore.setState({ isOpen: true, isMinimized: false })}
                className="flex items-center gap-2 rounded-lg bg-app-hover px-3 py-2 text-sm font-medium text-purple-primary">
                <Sparkles className="size-4" /> Ask Skillio
              </button>
            </Dialog.Close>}
            {groups.map(([title, items]) => items.length > 0 && (
              <section key={title}>
                <h3 className="mb-1 px-2 text-xs font-semibold uppercase tracking-wider text-app-muted">{title}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
                  {items.map(({ path, name, icon: Icon }) => (
                    <Link key={path} to={path} className="flex min-h-11 items-center gap-2.5 rounded-lg px-2 py-2 text-sm font-medium hover:bg-app-hover">
                      <Icon className="size-[18px] shrink-0 text-purple-primary" />{name}
                    </Link>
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
  const itemClass = 'flex min-w-0 flex-col items-center gap-2 rounded-xl py-2 text-center text-xs leading-4 font-medium text-app-text transition-colors hover:bg-app-card hover:text-purple-primary sm:text-[13px] xl:text-sm';
  return (
    <nav aria-label="Dashboard shortcuts" className="grid grid-cols-4 gap-y-2 py-4 md:grid-cols-8 md:py-5 lg:py-[clamp(3px,6svh-32px,30px)]">
      {shortcuts.map(([id, title, artwork]) => (
        <Link key={id} to={modules[id].path} className={itemClass} title={modules[id].name}>
          <svg aria-hidden="true" className="size-10 drop-shadow-sm sm:size-12" viewBox="0 0 50 50">{artwork}</svg>
          <span className="hidden min-[420px]:block md:hidden lg:block">{title}</span>
          <span className="min-[420px]:hidden md:block lg:hidden">{id === 'career-advisor' ? 'Career' : id === 'job-matching' ? 'Job fit' : title}</span>
        </Link>
      ))}
      <AllTools className={itemClass} />
    </nav>
  );
}
