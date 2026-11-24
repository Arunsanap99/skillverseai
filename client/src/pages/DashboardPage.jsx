import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Brain, ArrowRight } from 'lucide-react';
import { usePreferencesStore } from '../stores/usePreferencesStore';
import { useDashboardStore } from '../stores/useDashboardStore';
import { QUICK_ACTIONS_CONFIG } from '../config/quickActions';

// Modular Dashboard Components
import { WelcomeBanner } from '../components/dashboard/WelcomeBanner';
import { OverviewCards } from '../components/dashboard/OverviewCards';
import { TodayLearningPlan } from '../components/dashboard/TodayLearningPlan';
import { LearningRoadmap } from '../components/dashboard/LearningRoadmap';
import { QuickActionsGrid } from '../components/dashboard/QuickActionsGrid';
import { ActivityAnalyticsChart } from '../components/dashboard/ActivityAnalyticsChart';
import { UpcomingEventsList } from '../components/dashboard/UpcomingEventsList';

/**
 * SkillVerse AI — Real-Time Student Dashboard
 *
 * Synchronizes student metrics, daily learning tasks, curriculum milestones,
 * weekly analytics, and placement events in real time.
 * All changes persist automatically to Firebase and local storage.
 */
export const DashboardPage = () => {
  const navigate = useNavigate();
  const { user } = usePreferencesStore();
  const {
    metrics,
    milestones,
    tasks,
    streak,
    analytics,
    events,
    toggleTask,
    addTask,
    deleteTask,
    toggleReminder,
    initRealtime,
  } = useDashboardStore();

  useEffect(() => {
    initRealtime(user?.id);
  }, [user?.id, initRealtime]);

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-200">
      {/* 1. Welcome Banner */}
      <WelcomeBanner
        userName={user?.name || 'Student'}
        streak={streak?.current || 7}
      />

      {/* 2. Overview Metrics Cards (Real-time computed) */}
      <OverviewCards metrics={metrics} milestones={milestones} />

      {/* 3. Main Dashboard Responsive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Analytics, Roadmap, Today's Plan & Recent Activity (Span 8) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Weekly Activity Analytics (Recharts) */}
          <ActivityAnalyticsChart data={analytics} />

          {/* Curriculum Learning Roadmap */}
          <LearningRoadmap milestones={milestones} />

          {/* Today's Tasks (Live Interactive Checklist with Add & Delete) */}
          <TodayLearningPlan
            tasks={tasks}
            onToggleTask={toggleTask}
            onAddTask={addTask}
            onDeleteTask={deleteTask}
          />
        </div>

        {/* Right Column: Quick Actions & Upcoming Events (Span 4) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Aptitude Practice Featured Card */}
          <div
            onClick={() => navigate('/app/placement/aptitude')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigate('/app/placement/aptitude');
              }
            }}
            tabIndex={0}
            role="button"
            className="p-5 rounded-2xl border border-indigo-200/80 dark:border-indigo-500/25 bg-gradient-to-br from-indigo-500/10 via-white to-emerald-500/10 dark:from-[#0C101A] dark:via-[#0F1424] dark:to-[#0B1A18] shadow-xs hover:border-indigo-500/50 hover:shadow-md transition-all duration-200 cursor-pointer group space-y-3 relative overflow-hidden dashboard-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/50"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform shrink-0">
                  <Brain className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    Aptitude Practice
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Placement Assessment Portal</p>
                </div>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                105 Topics
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Quantitative, Logical Reasoning & Verbal Ability with timed 15-question assessments.
            </p>
            <div className="pt-2 border-t border-slate-200/60 dark:border-white/[0.08] flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              <span>Start Practicing</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Quick Actions Grid */}
          <QuickActionsGrid actions={QUICK_ACTIONS_CONFIG} />

          {/* Upcoming Placement & Assessment Events */}
          <UpcomingEventsList
            events={events}
            onToggleReminder={toggleReminder}
          />
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
