import React, { useEffect, useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Link } from 'react-router-dom';
import { ArrowUpRight, X, Brain, Briefcase, Code2, Compass, UserRound, PanelsTopLeft, Building2, RefreshCw, CalendarDays } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useDashboardStore } from '../stores/useDashboardStore';
import { practiceStats, subscribeToPractice } from '../services/dashboardService';
import { recruitmentService } from '../services/recruitmentService';
import { jobMatchingApi } from '../services/jobMatchingService';
import { formatLocalDate } from '../utils/dateUtils';
import {
  useSkillioCapabilities,
  registerScreenDataProvider,
  unregisterScreenDataProvider,
} from '../services/skillioCapabilityRegistry';
import { WelcomeBanner } from '../components/dashboard/WelcomeBanner';
import { TodayLearningPlan } from '../components/dashboard/TodayLearningPlan';
import { WeeklyProgress } from '../components/dashboard/WeeklyProgress';
import { DashboardTools } from '../components/dashboard/DashboardTools';
import { UpcomingEventsList } from '../components/dashboard/UpcomingEventsList';

const activeStages = new Set([
  'applied', 'assessment', 'assessment_scheduled', 'assessment_completed', 'interview_scheduled',
  'interview', 'interviewing', 'interview_completed', 'offer_received',
]);
const stage = (app) => (app.normalizedStatus || app.status || '').toLowerCase().replaceAll(' ', '_');

function usePlacementUpdates() {
  const [jobs, setJobs] = useState({});
  const [refresh, setRefresh] = useState(0);
  const [today, setToday] = useState(() => formatLocalDate(new Date()));

  useEffect(() => {
    let disposed = false;
    let busy = false;
    async function load() {
      setToday(formatLocalDate(new Date()));
      if (document.hidden || busy) return;
      busy = true;
      setJobs((prev) => ({ ...prev, loading: true }));
      const [overview, tracker] = await Promise.allSettled([
        recruitmentService.getOverview(), jobMatchingApi.listApplicationsDetailed(),
      ]);
      busy = false;
      if (disposed) return;
      const stats = !overview.value?.offline && overview.value?.stats;
      const applications = tracker.value?.applications?.filter((app) => activeStages.has(stage(app)));
      const counts = tracker.value?.progressSummary?.byStatus;
      const activeCount = counts
        ? Object.entries(counts).reduce((sum, [key, n]) => sum + (activeStages.has(key) ? n : 0), 0)
        : applications?.length;
      setJobs((prev) => ({
        ...prev, loading: false, stale: !applications, unavailable: !stats,
        ...(stats && { stats }),
        ...(applications && { applications, activeCount, updated: new Date() }),
      }));
    }

    load();
    const interval = window.setInterval(load, 60000);
    document.addEventListener('visibilitychange', load);
    return () => {
      disposed = true;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', load);
    };
  }, [refresh]);

  return { ...jobs, today, refresh: () => setRefresh((n) => n + 1) };
}

function Preparation({ stats, milestones }) {
  const goals = [
    { title: 'DSA problems', icon: Code2, path: '/app/learning/dsa-platform', count: stats.solved, target: 150 },
    { title: 'Aptitude tests', icon: Brain, path: '/app/placement/aptitude', count: stats.tests, target: 10 },
    ...milestones.map((m) => ({ title: m.title, icon: Compass, path: '/app/learning/career-advisor', count: m.progress, target: 100 })),
  ];

  return (
    <nav aria-label="Preparation goals">
      {goals.map(({ title, icon: Icon, path, count, target }) => (
        <Link key={title} to={path} className="group flex items-center gap-3 pt-3 lg:pt-4">
          <span className="grid size-10 lg:max-xl:size-8 shrink-0 place-items-center rounded-xl bg-app-hover text-purple-primary">
            <Icon className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-sm">
              <span className="min-w-0 break-words font-medium group-hover:text-purple-primary">{title}</span>
              <span className="text-xs tabular-nums text-app-muted">
                {path.endsWith('/aptitude') && stats.average !== null && `${stats.average}% average · `}
                {target === 100 ? count + '%' : `${count} / ${target}`}
              </span>
            </div>
            <div role="progressbar" aria-label={title} aria-valuemax={target} aria-valuenow={Math.min(count, target)} className="mt-2 h-1.5 overflow-hidden rounded-full bg-app-input">
              <div className={`h-full rounded-full transition-all duration-300 ${count >= target ? 'bg-emerald-500' : 'bg-gradient-to-r from-primary to-purple-primary'}`} style={{ width: Math.min(100, count * 100 / target) + '%' }} />
            </div>
          </div>
          <ArrowUpRight className="size-4 shrink-0 text-app-muted group-hover:text-purple-primary" />
        </Link>
      ))}
    </nav>
  );
}

function Applications({ jobs }) {
  const { applications, loading, stale, updated, stats, unavailable } = jobs;
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Dialog.Title className="mr-auto text-lg font-semibold tracking-tight">Active applications</Dialog.Title>
        <button type="button" onClick={jobs.refresh} disabled={loading} aria-label="Refresh applications"
          className="rounded-lg p-2 text-app-muted hover:bg-app-hover hover:text-purple-primary">
          <RefreshCw className={loading ? 'size-4 motion-safe:animate-spin' : 'size-4'} />
        </button>
        <Dialog.Close aria-label="Close applications" className="rounded-lg p-2 hover:bg-app-hover"><X className="size-4" /></Dialog.Close>
      </div>
      {applications?.length ? (
        <ul className="divide-y divide-app-border">
          {applications.slice(0, 3).map((app) => (
            <li className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm" key={app.jobId}>
              <div className="min-w-0 break-words">
                <p className="font-medium">{app.jobTitle || app.title || 'Application'}</p>
                <p className="text-xs text-app-muted">{app.company || app.companyName}</p>
              </div>
              <span className="text-xs font-medium capitalize text-purple-primary">{stage(app).replaceAll('_', ' ')}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm leading-relaxed text-app-muted">
          {jobs.activeCount ? 'See your applications in job matching.' : applications ? 'Jobs you mark as applied will appear here.' : stale ? 'Could not load your applications.' : 'Checking applications…'}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <Link className="inline-flex items-center gap-1 font-medium text-purple-primary hover:underline" to="/app/career/job-matching">
          {jobs.activeCount ? `View all (${jobs.activeCount})` : 'Find a match'} <ArrowUpRight className="size-4" />
        </Link>
        <span className="text-xs text-app-muted" role="status">
          {stale ? 'Updates paused' : updated && 'Updated ' + updated.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
      <Link to="/app/recruitment" className="flex items-center gap-2 border-t border-app-border pt-4 text-sm font-medium hover:text-purple-primary">
        <Briefcase className="size-4 text-purple-primary" />
        {stats && !unavailable ? `${stats.activeJobs} open roles at ${stats.totalCompanies} companies` : 'Browse openings'}
        <ArrowUpRight className="ml-auto size-4 shrink-0 text-app-muted" />
      </Link>
    </section>
  );
}

const panel = 'min-w-0 rounded-2xl border border-app-border bg-app-card p-4 shadow-sm transition-colors hover:border-purple-secondary/35 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.045),0_10px_28px_-14px_rgba(4,8,20,0.7)] xl:p-5';

function Dashboard({ uid, name }) {
  const { tasks, milestones, events, syncStatus, addTask, toggleTask, deleteTask, toggleReminder } = useDashboardStore();
  const [practice, setPractice] = useState({});
  const [retry, retryPractice] = useState(0);
  const jobs = usePlacementUpdates();
  const stats = useMemo(() => practiceStats(practice, tasks, jobs.today), [practice, tasks, jobs.today]);

  useEffect(() => {
    setPractice((prev) => ({ ...prev, partial: false }));
    return subscribeToPractice(uid, (data) => setPractice((prev) => ({ ...prev, ...data })));
  }, [uid, retry]);

  useEffect(() => {
    registerScreenDataProvider('dashboard', () => ({
      dsaSolved: stats.solved,
      assessmentAvgScore: stats.average,
      activeApplications: jobs.activeCount ?? null,
      streak: stats.streak,
      tasksCount: tasks.length,
      pendingTasks: tasks.filter((t) => !t.completed).map((t) => t.title),
      activeJobs: jobs.stats?.activeJobs ?? null,
      totalCompanies: jobs.stats?.totalCompanies ?? null,
    }));
    return () => unregisterScreenDataProvider('dashboard');
  }, [stats, tasks, jobs.stats, jobs.activeCount]);

  useSkillioCapabilities('dashboard', {
    add_task: (title) => {
      const text = String(title || '').trim();
      if (!text) return false;
      addTask({ title: text });
      return true;
    },
    toggle_task: (titleOrId) => {
      const q = String(titleOrId || '').trim().toLowerCase();
      const match = q && tasks.find((t) => String(t.id) === q || t.title.toLowerCase().includes(q));
      if (!match) return false;
      toggleTask(match.id);
      return true;
    },
  });

  return (
    <div className="min-w-0 pb-6 lg:pb-3">
      <WelcomeBanner userName={name} today={jobs.today} streak={stats.streak} />
      <DashboardTools />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-[1.08fr_1fr_0.95fr] xl:gap-5">
        <div className={panel}>
          <TodayLearningPlan tasks={tasks} syncStatus={syncStatus} onToggleTask={toggleTask}
            onAddTask={addTask} onDeleteTask={deleteTask} />
        </div>
        <div className={panel}>
          <WeeklyProgress stats={stats} today={jobs.today} partial={practice.partial} onRetry={() => retryPractice((n) => n + 1)}>
            <Preparation stats={stats} milestones={milestones} />
          </WeeklyProgress>
        </div>
        <section className={panel + ' md:col-span-2 lg:col-span-1'}>
          <div className="flex flex-wrap items-center justify-between gap-1">
            <h2 className="text-lg font-semibold tracking-tight">Career hub</h2>
            <Dialog.Root>
              <Dialog.Trigger className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-1 text-[13px] font-medium text-purple-primary hover:bg-app-hover">
                Applications {jobs.activeCount != null && <span className="rounded-md bg-app-hover px-1.5">{jobs.activeCount}</span>}
                <ArrowUpRight className="size-4" />
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-[1100] bg-slate-950/50 backdrop-blur-sm" />
                <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-[1101] m-auto h-fit max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-2xl bg-app-card p-5 text-app-text shadow-xl">
                  <Applications jobs={jobs} />
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          </div>
          <div className="my-1 grid grid-cols-1 gap-x-6 sm:grid-cols-2 lg:grid-cols-1">
            {[
              ['Student profile', 'Details and skills', UserRound, '/app/learning/student-profile'],
              ['Campus placements', 'Drives and eligibility', CalendarDays, '/app/placement/dashboard'],
              ['Company directory', 'Explore employers', Building2, '/app/recruitment/companies'],
            ].map(([title, detail, Icon, path]) => (
              <Link key={path} to={path} className="group -mx-2 flex min-w-0 items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-app-hover">
                <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-app-input text-app-muted group-hover:bg-app-hover group-hover:text-purple-primary">
                  <Icon className="size-5" />
                </span>
                <span>
                  <span className="block text-sm font-medium group-hover:text-purple-primary">{title}</span>
                  <span className="mt-0.5 block text-xs text-app-muted lg:max-xl:hidden">{detail}</span>
                </span>
                <ArrowUpRight className="ml-auto size-4 shrink-0 text-app-muted group-hover:text-purple-primary" />
              </Link>
            ))}
          </div>
          <div className="mt-3 border-t border-app-border pt-3">
            <Link to="/app/recruitment/jobs" className="group flex min-h-10 w-full items-center gap-2.5 rounded-xl border border-app-border bg-app-input/70 px-3.5 text-sm font-medium text-purple-primary transition-colors hover:border-purple-secondary/45 hover:bg-app-hover focus-visible:outline-offset-2">
              <Briefcase className="size-4 shrink-0" />
              <span>{jobs.stats && !jobs.unavailable ? `${jobs.stats.activeJobs} open roles` : 'Explore jobs'}</span>
              <ArrowUpRight className="ml-auto size-4 shrink-0 opacity-80 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
          {!!events.length && <div className="mt-3 border-t border-app-border pt-5">
            <UpcomingEventsList events={events} onToggleReminder={toggleReminder} />
          </div>}
        </section>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const uid = user?.id || user?.uid;
  const ready = useDashboardStore((state) => uid && state.activeUserId === uid);
  return ready ? <Dashboard key={uid} uid={uid} name={user.displayName || user.name || 'Student'} /> : null;
}

export default DashboardPage;
