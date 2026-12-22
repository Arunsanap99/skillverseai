import { Button } from '../ui/Button';
import React, { useState } from 'react';
import { GlobalLoader } from '../common/GlobalLoader';
import {
  FolderOpen,
  Play,
  FileText,
  Layers,
  CalendarClock,
  BarChart3,
  Globe2,
  ArrowRight,
  Flame,
  Check,
  BookOpen,
  Target,
  CheckCircle2,
  Circle,
  GraduationCap,
  Clock,
  Loader2,
} from 'lucide-react';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function formatClock(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export const StudyDashboardView = ({
  dashboard = {},
  courses = [],
  tracker = {},
  plans = [],
  subjects = [],
  videoLessons = [],
  videoJobs = [],
  onSwitchView,
  onOpenVideoLesson,
  onTogglePlanTask,
}) => {
  const stats = dashboard?.stats || {};
  const m = tracker?.metrics || {};
  const today = new Date();
  const activityDates = new Set(
    [...(dashboard?.recentActivity || []), ...(tracker?.recentActivity || [])]
      .filter((item) => item?.createdAt)
      .map((item) => new Date(item.createdAt))
      .filter((date) => date <= today)
      .map((date) => date.toDateString())
  );
  const week = DAYS.map((_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (today.getDay() + 6) % 7 + index);
    return date;
  });
  const cursor = new Date(today);
  if (!activityDates.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1);
  let streakDays = 0;
  while (activityDates.has(cursor.toDateString())) {
    streakDays++;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Real progress metrics
  const lessonPct = m.totalLessons ? Math.round((m.completedLessons / m.totalLessons) * 100) : 0;
  const quizPct = m.quizAveragePct || 0;
  const flashcardPct = m.totalCards ? Math.round((m.knownCards / m.totalCards) * 100) : 0;
  const notesScore = Math.min(100, (stats.savedNotes || m.savedNotes || 0) * 20);
  const overallPct = Math.round(
    [lessonPct, quizPct, flashcardPct, notesScore].reduce((a, b) => a + b, 0) / 4
  );
  const studyHours = (((stats.totalStudySeconds || m.totalStudySeconds || 0) / 3600)).toFixed(1);

  // Weekly goals from active study plan or real milestones
  const activePlan = plans[0] || null;
  const weeklyTasks = (activePlan?.tasks || []).slice(0, 5);
  const completedWeekly = weeklyTasks.filter((t) => t.completed).length;
  const [localChecks, setLocalChecks] = useState({});

  const primaryCards = [
    {
      id: 'workspace',
      title: 'Study Workspace',
      desc: 'Upload, read, highlight and chat with your study material.',
      icon: FolderOpen,
      iconBg: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
    },
    {
      id: 'videos',
      title: 'AI Video Teacher',
      desc: 'Watch AI-generated video lessons with whiteboard teaching.',
      icon: Play,
      iconBg: 'bg-rose-50 text-rose-500 dark:bg-rose-500/15 dark:text-rose-400',
    },
    {
      id: 'notes',
      title: 'Smart Notes Studio',
      desc: 'Generate, edit and organize high-quality study notes.',
      icon: FileText,
      iconBg: 'bg-amber-50 text-amber-500 dark:bg-amber-500/15 dark:text-amber-400',
    },
  ];

  const secondaryCards = [
    {
      id: 'quiz_flashcards',
      title: 'Quiz & Flashcards',
      desc: 'Practice with AI quizzes and revise using smart flashcards.',
      icon: Layers,
      iconBg: 'bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400',
    },
    {
      id: 'courses',
      title: 'Courses',
      desc: 'Explore structured courses and AI lesson content.',
      icon: GraduationCap,
      iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    },
    {
      id: 'planner',
      title: 'Study Planner',
      desc: 'Create study plans, set goals and stay consistent.',
      icon: CalendarClock,
      iconBg: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400',
    },
    {
      id: 'analytics',
      title: 'Learning Analytics',
      desc: 'Track your progress, accuracy and topic-wise performance.',
      icon: BarChart3,
      iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
    },
    {
      id: 'research',
      title: 'Deep Research',
      desc: 'Search web and papers for trusted, cited answers.',
      icon: Globe2,
      iconBg: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400',
    },
  ];

  // Combine real active/queued video jobs + real rendered video lessons (zero dummy data)
  const activeVideoJobs = (videoJobs || [])
    .filter((j) => j.status !== 'ready' && j.status !== 'cancelled')
    .slice(0, 2)
    .map((j) => ({
      id: j.id,
      title: j.lessonTitle || 'AI Blackboard Lesson',
      meta: `${j.language || 'English'} • ${j.progress || 0}%`,
      duration: 'Rendering',
      status: j.status === 'failed' ? 'Failed' : 'Processing',
      isJob: true,
    }));

  const recentRealVideos = [
    ...activeVideoJobs,
    ...(videoLessons || []).slice(0, 3).map((v) => ({
      id: v.id,
      title: v.title || 'AI Blackboard Lesson',
      meta: `${v.language || 'English'} • ${v.renderPreset === 'quality' ? '24 FPS' : '12 FPS'}`,
      duration: formatClock(v.durationSec || 0),
      status: v.completed ? 'Watched' : 'Ready',
      isJob: false,
    })),
  ].slice(0, 3);

  // Continue learning items from real courses or documents
  const continueItems = courses.length > 0
    ? courses.slice(0, 2).map((c) => {
      const tot = (c.chapters || []).reduce((s, ch) => s + (ch.lessons || []).length, 0) || 1;
      const done = (c.chapters || []).reduce((s, ch) => s + (ch.lessons || []).filter((l) => l.completed).length, 0);
      const pct = Math.round((done / tot) * 100);
      return {
        id: c.id,
        badge: (c.title || 'CS').slice(0, 2).toUpperCase(),
        title: c.title,
        subtitle: `Progress: ${done}/${tot} lessons`,
        pct,
        targetView: 'courses',
      };
    })
    : (dashboard?.continueLearning || []).slice(0, 2).map((item) => ({
      id: item.documentId,
      badge: (item.subject || 'DOC').slice(0, 2).toUpperCase(),
      title: item.title,
      subtitle: `Last studied: Page ${item.lastPage || 1}`,
      pct: Math.min(100, (item.lastPage || 1) * 15),
      targetView: 'workspace',
    }));

  const radius = 44;
  const circ = 2 * Math.PI * radius;
  const strokeOffset = circ - (overallPct / 100) * circ;

  return (
    <div className="space-y-3 md:space-y-5">
      <section aria-labelledby="studio-title" className="grid items-center gap-2 rounded-2xl bg-app-card p-3 ring-1 ring-app-border md:gap-6 md:p-5 md:grid-cols-[1fr_17rem] lg:grid-cols-[minmax(0,1fr)_minmax(12rem,0.65fr)_19rem] xl:px-9 xl:py-8">
        <div className="min-w-0 max-md:flex max-md:items-center max-md:justify-between max-md:gap-2">
          <h1 id="studio-title" className="text-lg md:text-[28px] font-semibold leading-tight tracking-[-0.04em] text-app-text xl:text-[32px]">Study Studio</h1>
          <p className="hidden md:block mt-2 max-w-md text-sm leading-relaxed text-app-muted">
            Turn your PDFs into study notes, quizzes and flashcards.
          </p>
          <Button className="md:mt-5 max-md:px-3 max-md:text-xs" onClick={() => onSwitchView?.('workspace')}>
            <span className="md:hidden">Open PDF</span><span className="hidden md:inline">Open PDF workspace</span> <ArrowRight className="size-4" />
          </Button>
        </div>

        <svg aria-hidden="true" viewBox="0 0 300 166" fill="none" className="hidden w-full max-w-[300px] justify-self-center lg:block">
          <ellipse cx="146" cy="142" rx="105" ry="10" fill="#6366F1" opacity=".1" />
          <path d="M11 101C-4 31 125 7 222 43S284 138 197 140" className="stroke-indigo-300 dark:stroke-indigo-700" strokeWidth="1.5" strokeDasharray="3 6" strokeLinecap="round" />
          <g stroke="#3730A3" strokeWidth="2" strokeLinejoin="round">
            <path d="M52 99L164 73L229 102V118L116 148L52 117Q42 110 52 99Z" fill="#4F46E5" />
            <path d="M53 99L117 128L229 102L163 73Z" fill="#818CF8" />
            <path d="M117 131L226 105V115L117 143Q113 137 117 131Z" fill="#E0E7FF" />
            <path d="M56 85L164 60L231 87V101L118 130L56 102Q47 94 56 85Z" fill="#A5B4FC" />
            <path d="M118 116L229 89V98L118 126Z" fill="#FFF" />
            <path d="M59 85L165 57L231 87L118 115Z" fill="#C7D2FE" />
            <path d="M146 109L160 106V126L153 124L146 130Z" fill="#FBBF24" />
            <path d="M89 66L154 46L175 43L214 75L142 96L97 85Z" fill="#4338CA"/>
            <path d="M89 62L154 45L175 39L214 71V77L143 96L89 71Z" fill="#E0E7FF" />
            <path d="M89 62Q119 50 144 78L143 92Q119 68 89 66Z" fill="#EEF2FF" />
            <path d="M143 92Q150 66 192 60L214 71Q173 69 143 92Z" fill="#F8FAFF" />
            <path d="M143 92Q133 58 86 57L96 13Q135 16 149 44Z" fill="#F5F7FF" />
            <path d="M143 92Q151 58 208 53L196 10Q161 15 149 44Z" fill="white" />
          </g>
          <g stroke="#A5B4FC" strokeWidth="3" strokeLinecap="round">
            <path d="M105 27Q122 30 137 44M103 37Q119 39 136 53M101 46Q114 48 124 55M159 47Q171 34 188 30M158 57Q172 43 192 40"/>
          </g>
          <path d="M158 47Q171 34 188 30" stroke="#FBBF24" strokeWidth="6" opacity=".7" />
          <path d="M52 33Q54 47 66 48Q54 50 52 63Q50 50 38 48Q50 47 52 33ZM248 77Q249 87 259 89Q249 90 248 101Q246 90 237 89Q246 87 248 77Z" fill="#818CF8" />
          <path d="M231 19V37M222 28H240" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
        </svg>

        <div className="border-t border-app-border pt-2 text-sm md:text-base md:border-l md:border-t-0 md:pl-6 md:pt-0 xl:pl-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 title="Consecutive study days in your recent activity" className="inline-flex items-center gap-2 font-semibold tracking-tight text-app-text">
              <Flame className="size-5 fill-orange-400 text-orange-500" aria-hidden="true" />
              {streakDays}-day streak
            </h2>
            <span className="text-xs text-app-muted">This week</span>
          </div>
          <ol className="mt-2 md:mt-4 grid grid-cols-7 gap-1">
            {DAYS.map((day, index) => {
              const date = week[index];
              const active = activityDates.has(date.toDateString());
              const current = date.toDateString() === today.toDateString();
              return (
                <li key={day} aria-current={current ? 'date' : undefined} className="flex flex-col items-center gap-1 md:gap-2">
                  <span className={current ? 'text-xs font-semibold text-purple-primary' : 'text-xs text-app-muted'}>{day}</span>
                  <span className={`grid size-7 place-items-center rounded-full text-xs font-medium tabular-nums ${
                    active ? 'bg-primary text-white' : current ? 'bg-app-hover text-purple-primary ring-1 ring-inset ring-purple-primary' : 'bg-app-input text-app-muted'
                  }`}>
                    {active ? <><Check aria-hidden="true" className="size-4" /><span className="sr-only">{date.getDate()}, studied</span></> : date.getDate()}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Uniform 4-Per-Row Feature Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 auto-rows-fr">
        {[...primaryCards, ...secondaryCards].map((fc) => {
          const Icon = fc.icon;
          return (
            <button
              key={fc.id}
              type="button"
              onClick={() => onSwitchView?.(fc.id)}
              className="group h-full text-left rounded-2xl bg-app-card border border-app-border p-4 xl:p-5 hover:border-[#6D4AFF]/50 transition-colors cursor-pointer flex items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${fc.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#111827] dark:text-white truncate">{fc.title}</div>
                  <p className="text-xs text-[#6B7280] dark:text-[#B4BFD6] leading-relaxed mt-0.5">{fc.desc}</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#9CA3AF] group-hover:text-purple-primary shrink-0 transition-colors" />
            </button>
          );
        })}
      </div>

      {/* Bottom 3-Column Section: Continue Learning | Study Progress | Recent AI Video Lessons */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.9fr_1.2fr] gap-4 items-stretch">
        {/* Continue Learning */}
        <div className="rounded-2xl bg-app-card border border-app-border p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#111827] dark:text-white">
              <BookOpen className="w-4 h-4 text-purple-primary" />
              <span>Continue Learning</span>
            </div>
            <button
              type="button"
              onClick={() => onSwitchView?.(courses.length > 0 ? 'courses' : 'workspace')}
              className="text-[11px] font-bold text-purple-primary hover:underline cursor-pointer inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          {continueItems.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <p className="text-xs text-[#6B7280] dark:text-[#B4BFD6]">No active reading or course sessions yet.</p>
              <button
                type="button"
                onClick={() => onSwitchView?.('workspace')}
                className="text-xs font-bold text-purple-primary hover:underline cursor-pointer"
              >
                Upload a PDF to start →
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {continueItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onSwitchView?.(item.targetView)}
                  className="p-3 rounded-xl border border-[#ECEEF8] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#161E32] flex items-center gap-3 cursor-pointer hover:border-[#6D4AFF]/40"
                >
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#EDE9FE] to-[#DDD6FE] dark:from-indigo-500/20 dark:to-violet-500/20 flex items-center justify-center text-xs font-extrabold text-purple-primary shrink-0">
                    {item.badge}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-[#111827] dark:text-white truncate">{item.title}</div>
                    <div className="flex items-center justify-between text-[11px] text-app-muted mt-0.5">
                      <span className="truncate">{item.subtitle}</span>
                      <span className="font-bold text-[#111827] dark:text-white ml-2">{item.pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#E5E7EB] dark:bg-[#0B1020] mt-1.5 overflow-hidden">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${item.pct}%` }} />
                    </div>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-[#EDE9FE] dark:bg-[#6D4AFF]/20 text-purple-primary flex items-center justify-center shrink-0">
                    <Play className="w-3.5 h-3.5 fill-current" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Study Progress */}
        <div className="rounded-2xl bg-app-card border border-app-border p-5 flex flex-col gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-[#111827] dark:text-white">
              <BarChart3 className="w-4 h-4 text-purple-primary" />
              <span>Study Progress</span>
            </div>
            <p className="text-[11px] text-app-muted mt-0.5">Your learning at a glance.</p>
          </div>
          <div className="flex items-center justify-between gap-5 my-auto">
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 112 112">
                <circle cx="56" cy="56" r={radius} stroke="#EDE9FE" strokeWidth="10" fill="none" className="dark:stroke-[#1E293B]" />
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  stroke="#7C3AED"
                  strokeWidth="10"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={circ}
                  strokeDashoffset={strokeOffset}
                />
              </svg>
              <div className="absolute text-center tabular-nums leading-tight">
                <div className="text-xl font-extrabold text-[#111827] dark:text-white">{overallPct}%</div>
                <div className="text-[10px] text-app-muted mt-0.5">Overall<br />Progress</div>
              </div>
            </div>

            <div className="flex-1 space-y-3 text-xs tabular-nums">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-4 h-4 text-purple-primary shrink-0" />
                <div>
                  <div className="text-sm font-extrabold text-[#111827] dark:text-white leading-none">{m.completedLessons || 0}</div>
                  <div className="text-[10px] text-app-muted mt-0.5">Lessons Completed</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Target className="w-4 h-4 text-purple-primary shrink-0" />
                <div>
                  <div className="text-sm font-extrabold text-[#111827] dark:text-white leading-none">{subjects.length}</div>
                  <div className="text-[10px] text-app-muted mt-0.5">Active Subjects</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-purple-primary shrink-0" />
                <div>
                  <div className="text-sm font-extrabold text-[#111827] dark:text-white leading-none">{studyHours} hrs</div>
                  <div className="text-[10px] text-app-muted mt-0.5">Total Study Time</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Recent AI Video Lessons (Real data only) */}
        <div className="rounded-2xl bg-app-card border border-app-border p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#111827] dark:text-white">
              <Play className="w-4 h-4 text-purple-primary" />
              <span>Recent AI Video Lessons</span>
            </div>
            <button
              type="button"
              onClick={() => onSwitchView?.('videos')}
              className="text-[11px] font-bold text-purple-primary hover:underline cursor-pointer inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          {recentRealVideos.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <p className="text-xs text-[#6B7280] dark:text-[#B4BFD6]">No AI video lessons generated yet.</p>
              <button
                type="button"
                onClick={() => onSwitchView?.('videos')}
                className="text-xs font-bold text-purple-primary hover:underline cursor-pointer"
              >
                Generate your first AI lesson →
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentRealVideos.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => (v.isJob ? onSwitchView?.('videos') : onOpenVideoLesson?.(v.id))}
                  className="w-full text-left p-2.5 rounded-xl border border-[#ECEEF8] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#161E32] flex items-center justify-between gap-2.5 hover:border-[#6D4AFF]/40 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-14 h-9 rounded-lg bg-[#6D4AFF]/15 text-purple-primary dark:text-[#C4B5FD] flex flex-col items-center justify-center shrink-0 tabular-nums">
                      {v.status === 'Processing' ? <GlobalLoader variant="button" inline /> : <Play className="w-3.5 h-3.5 fill-current" />}
                      <span className="text-[9px] font-bold leading-none mt-0.5">{v.duration}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#111827] dark:text-white truncate">{v.title}</div>
                      <div className="text-[10px] text-app-muted truncate">{v.meta}</div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${v.status === 'Watched' || v.status === 'Ready'
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : v.status === 'Failed'
                        ? 'bg-rose-500/15 text-rose-400'
                        : 'bg-[#6D4AFF]/15 text-purple-primary dark:text-[#C4B5FD]'
                      }`}
                  >
                    {v.status}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Real Active Study Plan Goals (shown when user has a plan) */}
      {weeklyTasks.length > 0 && (
        <div className="rounded-2xl bg-app-card border border-app-border p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-[#111827] dark:text-white">
              <Target className="w-4 h-4 text-purple-primary" />
              <span>This Week Goal</span>
            </div>
            <span className="text-[11px] font-semibold text-app-muted">
              {completedWeekly} of {weeklyTasks.length} Completed
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-[#EDE9FE] dark:bg-[#161E32] overflow-hidden">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${Math.round((completedWeekly / weeklyTasks.length) * 100)}%` }}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-1">
            {weeklyTasks.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onTogglePlanTask?.(activePlan.id, t)}
                className="flex items-center gap-2 text-xs text-[#374151] dark:text-[#CBD5E1] cursor-pointer text-left p-2 rounded-xl bg-[#FAF9FF] dark:bg-[#161E32] border border-[#ECEEF8] dark:border-[#24324E]"
              >
                {t.completed ? (
                  <CheckCircle2 className="w-4 h-4 text-purple-primary shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-[#9CA3AF] shrink-0" />
                )}
                <span className={`truncate ${t.completed ? 'line-through text-[#9CA3AF]' : ''}`}>{t.title}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
