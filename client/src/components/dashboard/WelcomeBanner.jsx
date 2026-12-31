import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen, Briefcase, CalendarDays, ChevronLeft, ChevronRight, Code2,
  Brain, ClipboardList, Flame, Mic, PanelsTopLeft, Pause, Play, Video,
} from 'lucide-react';
import { Button } from '../ui/Button';

const slides = [
  {
    image: 'coding',
    src: '/dashboard/coding-hero.jpg?v=2',
    title: 'Coding & Placement',
    description: 'Solve coding problems and rehearse your next interview.',
    actions: [
      ['Practice DSA', Code2, '/app/learning/dsa-platform'],
      ['Mock interview', Video, '/app/career/mock-interviews'],
    ],
  },
  {
    image: 'study',
    src: '/dashboard/study-hero.jpg?v=2',
    title: 'AI Study Studio',
    description: 'Turn your PDFs into notes, quizzes and a study plan.',
    actions: [
      ['Open studio', BookOpen, '/app/learning/study-assistant'],
      ['Study planner', CalendarDays, '/app/learning/study-assistant?view=planner'],
    ],
  },
  {
    image: 'career',
    src: '/dashboard/career-hero.jpg?v=2',
    title: 'Career & Portfolio',
    description: 'Showcase your projects and find jobs that fit your skills.',
    actions: [
      ['Match jobs', Briefcase, '/app/career/job-matching'],
    ],
  },
  {
    image: 'aptitude',
    src: '/dashboard/aptitude-hero.jpg?v=2',
    title: 'Aptitude Practice',
    description: 'Try a timed test or review frequently asked questions.',
    actions: [
      ['Practice tests', Brain, '/app/placement/aptitude'],
      ['Top questions', ClipboardList, '/app/placement/aptitude/most-repeated'],
    ],
  },
  {
    image: 'interview',
    src: '/dashboard/interview-hero.jpg',
    title: 'Mock Interviews',
    description: 'Rehearse interview answers and practice speaking clearly.',
    actions: [
      ['Mock interview', Video, '/app/career/mock-interviews'],
      ['Voice coach', Mic, '/app/learning/communication-coach'],
    ],
  },
];

const control = 'grid size-7 sm:size-8 shrink-0 place-items-center rounded-full text-slate-700 hover:bg-slate-900/10 dark:text-white/90 dark:hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-indigo-500 transition-colors';

export const WelcomeBanner = ({ userName, today, streak }) => {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const rotating = !paused && !hovered && !focused;
  const date = new Date(today + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  const time = now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!rotating) return;
    const timer = window.setTimeout(() => setIndex((index + 1) % slides.length), 2000);
    return () => window.clearTimeout(timer);
  }, [rotating, index]);

  return (
    <section
      aria-label="Featured tools"
      aria-roledescription="carousel"
      onPointerEnter={(event) => setHovered(event.pointerType === 'mouse')}
      onPointerLeave={() => setHovered(false)}
      onFocus={(event) => setFocused(event.target.matches(':focus-visible'))}
      onBlur={() => setFocused(false)}
      className="relative isolate grid overflow-hidden rounded-2xl border border-app-border bg-[#f4f6ff] px-3.5 py-3.5 text-slate-900 shadow-sm dark:bg-app-card dark:text-white dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06),0_12px_32px_-14px_rgba(4,8,20,0.75)] sm:px-7 md:min-h-[192px] md:py-5 lg:px-8 lg:py-[clamp(20px,3svh,32px)]"
    >
      {/* Full-bleed cross-fading hero background covering entire section */}
      {slides.map(({ image, src }, i) => (
        <div
          key={`bg-${image}`}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 -z-10 motion-safe:transition-opacity motion-safe:duration-500 ${i === index ? 'opacity-100' : 'opacity-0'}`}
        >
          <img
            src={src || `/dashboard/${image}.webp`}
            alt=""
            className="h-full w-full object-cover object-[75%_center] md:object-right"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#f4f6ff]/95 via-[#eef2ff]/90 md:via-[#eef2ff]/80 to-[#eef2ff]/30 md:to-[#eef2ff]/10 dark:from-[#0B1222]/95 dark:via-[#0F172A]/88 dark:md:via-[#0F172A]/72 dark:to-[#11182B]/18" />
          <div className="hidden dark:block absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-purple-secondary/45 to-transparent" />
        </div>
      ))}

      <div className="relative z-10 flex min-w-0 items-center justify-start">
        <div className="inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/75 px-3 py-1 text-[11.5px] sm:text-[12.5px] text-slate-600 backdrop-blur-md dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-300">
          <span className="max-w-full truncate font-medium text-slate-800 dark:text-white/95">{greeting}, {userName.trim().split(/\s+/)[0]}</span>
          <span aria-hidden="true" className="text-slate-400 dark:text-white/40">·</span>
          <span className="shrink-0">{date}</span>
          <span aria-hidden="true" className="hidden sm:inline text-slate-400 dark:text-white/40">·</span>
          <span className="hidden sm:inline shrink-0 tabular-nums">{time}</span>
          {streak > 0 && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-orange-100 px-2 py-1 font-medium text-orange-900 dark:bg-orange-950/80 dark:text-amber-200">
            <Flame className="size-3.5 sm:size-4 fill-orange-400 text-orange-500 dark:text-orange-400" />{streak}-day streak
          </span>}
        </div>
      </div>
      <div className="relative z-10 grid min-w-0" aria-live={rotating ? 'off' : 'polite'}>
        {slides.map(({ image, title, description, actions }, i) => (
          <div
            key={image}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${slides.length}`}
            aria-hidden={i !== index}
            className={`col-start-1 row-start-1 min-w-0 text-left motion-safe:transition-opacity motion-safe:duration-300 ${i === index ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
          >
            <div className="md:max-w-[65%]">
              <h1 className="mt-2 sm:mt-1 text-[clamp(1.4rem,2.65vw,2.25rem)] font-bold md:font-semibold leading-tight tracking-[-0.035em] text-slate-900 dark:text-white dark:drop-shadow-sm">{title}</h1>
              <p className="mt-1.5 max-w-[85%] text-[13px] leading-5 text-slate-700 dark:text-slate-200 sm:max-w-none sm:text-sm xl:text-[15px]">{description}</p>
              <div className="mt-3 sm:mt-4 flex flex-wrap items-center justify-start gap-2 sm:gap-2.5 lg:mt-4">
                {actions.map(([label, Icon, path], j) => (
                  <Button
                    key={path}
                    onClick={() => navigate(path)}
                    tabIndex={i === index ? 0 : -1}
                    variant={j ? 'secondary' : 'primary'}
                    className={`min-h-9 sm:min-h-10 gap-1.5 whitespace-nowrap rounded-xl px-2.5 min-[390px]:px-4 text-xs min-[390px]:text-[13px] sm:text-sm active:scale-[0.98] transition-all ${
                      j
                        ? 'bg-white/85 text-slate-800 border border-slate-300/80 backdrop-blur-md hover:bg-white dark:bg-white/[0.08] dark:text-white dark:border-white/15 dark:hover:bg-white/[0.14]'
                        : 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-md shadow-indigo-950/20 dark:shadow-[0_6px_22px_-6px_rgba(116,139,255,0.55)]'
                    }`}
                  >
                    <Icon className="hidden min-[360px]:block size-3.5 sm:size-4" />{label}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="relative z-10 mt-2 sm:mt-3 inline-flex items-center justify-self-end rounded-full border border-white/60 bg-white/55 px-1 py-0 shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-black/30 md:absolute md:right-5 md:bottom-5 md:mt-0 md:bg-white/90 dark:md:bg-slate-950/75">
        <button type="button" className={control} aria-label="Previous slide" onClick={() => setIndex((index + slides.length - 1) % slides.length)}>
          <ChevronLeft className="size-3.5 sm:size-4" />
        </button>
        {slides.map(({ title }, i) => (
          <button type="button" key={title} aria-label={'Show ' + title} aria-current={index === i || undefined}
            className="grid h-6 sm:h-8 w-4 sm:w-5 place-items-center rounded-full" onClick={() => setIndex(i)}>
            <span className={`h-1.5 rounded-full transition-all duration-300 ${index === i ? 'w-4 bg-indigo-600 dark:bg-indigo-400' : 'w-1.5 bg-slate-500/45 hover:bg-slate-600/70 dark:bg-white/35 dark:hover:bg-white/60'}`} />
          </button>
        ))}
        <button type="button" className={control} aria-label="Next slide" onClick={() => setIndex((index + 1) % slides.length)}>
          <ChevronRight className="size-3.5 sm:size-4" />
        </button>
        <span aria-hidden="true" className="mx-0.5 h-3.5 w-px bg-slate-400/40 dark:bg-white/15" />
        <button type="button" className={control} aria-label={paused ? 'Start slideshow' : 'Pause slideshow'} onClick={() => setPaused(!paused)}>
          {paused ? <Play className="size-3 fill-current" /> : <Pause className="size-3 fill-current" />}
        </button>
      </div>
    </section>
  );
};

export default WelcomeBanner;
