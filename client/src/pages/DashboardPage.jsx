import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Brain, ArrowRight, Briefcase, Code2 } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { usePreferencesStore } from '../stores/usePreferencesStore';
import { useDashboardStore } from '../stores/useDashboardStore';
import { QUICK_ACTIONS_CONFIG } from '../config/quickActions';
import { recruitmentService } from '../services/recruitmentService';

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

  const [recruitmentStats, setRecruitmentStats] = useState({ activeJobs: 0, totalCompanies: 0 });

  useEffect(() => {
    initRealtime(user?.id);
    recruitmentService.getOverview().then((ov) => {
      if (ov?.stats) setRecruitmentStats(ov.stats);
    });
  }, [user?.id, initRealtime]);

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-200">
      {/* 1. Welcome Banner */}
      <WelcomeBanner
        userName={user?.name || 'Student'}
        streak={streak?.current ?? 0}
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

        {/* Right Column: DSA, Aptitude, Recruitment & Upcoming Events (Span 4) */}
        <div className="lg:col-span-4 space-y-5">
          {/* DSA & Coding Practice Card */}
          <Card
            variant="interactive"
            onClick={() => navigate('/app/learning/dsa-platform')}
            className="p-5 space-y-3 group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Code2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-[#F4F6FC]">
                    DSA &amp; Coding
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6]">Blind 75 &amp; NeetCode 150</p>
                </div>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                {metrics?.dsaSolved ?? 0} Solved
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-[#B4BFD6] leading-relaxed">
              Pattern-wise coding sheets, company-tagged problems, and integrated Monaco code workspace.
            </p>
            <div className="pt-2 border-t border-slate-200/70 dark:border-[#24324E] flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-[#748BFF]">
              <span>Open DSA Workspace</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Card>

          {/* Aptitude Practice Featured Card */}
          <Card
            variant="interactive"
            onClick={() => navigate('/app/placement/aptitude')}
            className="p-5 space-y-3 group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Brain className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-[#F4F6FC]">
                    Aptitude Practice
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6]">Placement Assessment Portal</p>
                </div>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-[#748BFF] border border-indigo-500/30">
                105 Topics
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-[#B4BFD6] leading-relaxed">
              Quantitative, Logical Reasoning &amp; Verbal Ability with timed 15-question assessments.
            </p>
            <div className="pt-2 border-t border-slate-200/70 dark:border-[#24324E] flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-[#748BFF]">
              <span>Start Practicing</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Card>

          {/* Live Global Recruitment Card */}
          <Card
            variant="interactive"
            onClick={() => navigate('/app/recruitment')}
            className="p-5 space-y-3 group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-[#F4F6FC]">Global Recruitment</h3>
                  <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6]">Live ATS Openings</p>
                </div>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-300 border border-blue-500/30">
                {recruitmentStats.activeJobs || 0} Jobs
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-[#B4BFD6] leading-relaxed">
              Explore {recruitmentStats.totalCompanies || 0} hiring companies across fresher, internship, remote, and experienced roles.
            </p>
            <div className="pt-2 border-t border-slate-200/70 dark:border-[#24324E] flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-[#748BFF]">
              <span>Explore Recruitment</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Card>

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
