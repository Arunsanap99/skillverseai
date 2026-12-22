import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  MapPin,
  RefreshCw,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Target,
  ListTodo,
  BookOpen,
  ArrowUpRight,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { CAREER_ROLES } from '../../data/careerRolesData';
import { useCareerAdvisorStore } from '../../stores/useCareerAdvisorStore';
import { cn } from '../../utils/cn';

export const CareerActionPlanTab = () => {
  const {
    actionPlanRoleId,
    setActionPlanRoleId,
    getCurrentActionPlan,
    toggleActionPlanTask,
    updateMilestoneStatus,
    regenerateActionPlan,
    openAddToRoadmapModal,
  } = useCareerAdvisorStore();

  const [expandedMilestones, setExpandedMilestones] = useState({
    0: true,
    1: true,
  });
  const [planDurationDays, setPlanDurationDays] = useState(90);

  const toggleExpand = (idx) => {
    setExpandedMilestones((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const milestones = getCurrentActionPlan();

  const totalMilestones = milestones.length;
  const completedMilestones = milestones.filter((m) => m.status === 'Completed').length;
  
  let totalTasks = 0;
  let completedTasks = 0;
  milestones.forEach((m) => {
    totalTasks += m.tasks?.length || 0;
    completedTasks += m.tasks?.filter((t) => t.completed).length || 0;
  });

  const progressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const currentRoleObj = CAREER_ROLES.find((r) => r.id === actionPlanRoleId) || {
    id: actionPlanRoleId,
    title: actionPlanRoleId
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' '),
    category: 'Engineering',
  };

  return (
    <div className="space-y-4 pb-4 animate-in fade-in duration-200">
      {/* 1. Header & Role Selector */}
      <section className="bg-app-card border border-app-border rounded-2xl p-6 sm:p-7 shadow-sm dark:shadow-none">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold tracking-normal text-emerald-600 dark:text-emerald-400 px-2.5 py-0.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-app-border">
                Structured Trajectory
              </span>
              <span className="text-xs text-app-muted font-medium">
                {currentRoleObj.category} Domain
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-app-text tracking-tight">
              Career Action Plan: {currentRoleObj.title}
            </h2>
            <p className="text-xs sm:text-sm text-app-muted max-w-3xl leading-relaxed">
              Deterministic milestone checklist tailored to bridge verified skill gaps and placement criteria.
            </p>
            <div className="flex flex-wrap items-center gap-1.5 pt-2">
              <span className="text-[11px] text-app-muted mr-1">Roadmap horizon:</span>
              {[30, 90, 180, 365].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setPlanDurationDays(days)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors',
                    planDurationDays === days
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-app-input text-app-muted border-app-border hover:bg-app-hover'
                  )}
                >
                  {days}d
                </button>
              ))}
              {totalMilestones > 0 && (
                <span className="text-[11px] text-purple-primary font-medium ml-1">
                  ≈ {Math.max(1, Math.round(planDurationDays / totalMilestones))} days / milestone
                </span>
              )}
            </div>
          </div>

          {/* Role Selector & Reset CTA */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-100 dark:bg-app-card border border-app-border rounded-2xl px-3.5 py-2">
              <Target className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <select
                value={actionPlanRoleId}
                onChange={(e) => setActionPlanRoleId(e.target.value)}
                className="bg-transparent text-xs font-bold text-app-text focus:outline-none cursor-pointer pr-2"
              >
                {CAREER_ROLES.map((role) => (
                  <option key={role.id} value={role.id} className="bg-app-card text-app-text">
                    {role.title}
                  </option>
                ))}
              </select>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => regenerateActionPlan(actionPlanRoleId)}
              leftIcon={<RefreshCw className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
              className="border-slate-300 dark:border-app-border hover:bg-slate-100 dark:hover:bg-white/5 text-app-muted text-xs rounded-xl bg-slate-50 dark:bg-transparent shadow-xs"
              title="Reset tasks to default template"
            >
              Reset Plan
            </Button>
          </div>
        </div>

        {/* Overall Progress Gauge */}
        <div className="mt-6 pt-5 border-t border-app-border grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <div className="md:col-span-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-app-text">
                Action Plan Completion Velocity
              </span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {completedTasks} of {totalTasks} Tasks Done ({progressPct}%)
              </span>
            </div>
            <div className="w-full h-3 bg-slate-100 dark:bg-app-card rounded-full overflow-hidden border border-app-border p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-500 shadow-sm shadow-emerald-500/20"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between md:justify-end gap-3 text-xs bg-app-input px-4 py-2.5 rounded-2xl border border-app-border shadow-xs">
            <div>
              <p className="text-[11px] text-app-muted font-medium">Milestones Done</p>
              <p className="text-base font-semibold text-app-text tabular-nums">
                {completedMilestones} <span className="text-slate-400 dark:text-zinc-500 text-xs font-normal">/ {totalMilestones}</span>
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-app-border flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Milestones List */}
      <div className="space-y-4">
        {milestones.map((milestone, idx) => {
          const isExpanded = !!expandedMilestones[idx];
          const mTasks = milestone.tasks || [];
          const mCompletedCount = mTasks.filter((t) => t.completed).length;
          const isAllCompleted = mTasks.length > 0 && mCompletedCount === mTasks.length;

          return (
            <div
              key={milestone.id}
              className={cn(
                'bg-app-card border rounded-2xl transition-all duration-200 overflow-hidden shadow-sm',
                isAllCompleted
                  ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50/20 bg-app-card'
                  : 'border-app-border hover:border-emerald-500/30 dark:hover:border-emerald-500/40'
              )}
            >
              {/* Milestone Header Strip */}
              <div
                onClick={() => toggleExpand(idx)}
                className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <div
                    className={cn(
                      'w-9 h-9 rounded-2xl font-semibold flex items-center justify-center text-xs flex-shrink-0 mt-0.5 border',
                      isAllCompleted
                        ? 'bg-emerald-100 dark:bg-emerald-500/20 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-400 shadow-xs'
                        : milestone.status === 'In Progress'
                        ? 'bg-emerald-500/10 dark:bg-emerald-500/15 border-emerald-500/30 dark:border-app-border text-emerald-600 dark:text-emerald-400 shadow-xs'
                        : 'bg-slate-100 dark:bg-app-card border-slate-300 dark:border-app-border text-app-muted'
                    )}
                  >
                    {isAllCompleted ? <CheckCircle2 className="w-5 h-5" /> : idx + 1}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-app-text tracking-tight">
                        {milestone.title}
                      </h3>

                      {/* Status badge */}
                      <span
                        className={cn(
                          'text-[11px] font-bold px-2.5 py-0.5 rounded-full border',
                          isAllCompleted
                            ? 'bg-emerald-100 dark:bg-emerald-500/20 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                            : milestone.status === 'In Progress'
                            ? 'bg-emerald-500/10 dark:bg-emerald-500/15 border-emerald-500/30 dark:border-app-border text-emerald-600 dark:text-emerald-400'
                            : 'bg-slate-100 dark:bg-zinc-800 border-slate-300 dark:border-app-border text-app-muted'
                        )}
                      >
                        {milestone.status}
                      </span>

                      {/* Priority badge */}
                      <span
                        className={cn(
                          'text-[11px] font-bold px-2 py-0.5 rounded-md border',
                          milestone.priority === 'High'
                            ? 'bg-rose-100 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/35 text-rose-700 dark:text-rose-300'
                            : 'bg-amber-100 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/35 text-amber-700 dark:text-amber-300'
                        )}
                      >
                        {milestone.priority} Priority
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-app-muted leading-relaxed max-w-3xl">
                      {milestone.description}
                    </p>
                  </div>
                </div>

                {/* Right controls */}
                <div className="flex items-center gap-3 self-end md:self-auto flex-shrink-0">
                  <div className="flex items-center gap-1.5 text-xs text-app-muted font-medium">
                    <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{milestone.estimatedDuration}</span>
                  </div>

                  <div className="text-xs text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/5 dark:bg-app-card px-3 py-1.5 rounded-xl border border-app-border tabular-nums shadow-xs">
                    {mCompletedCount}/{mTasks.length} Tasks
                  </div>

                  <button
                    type="button"
                    aria-label="Toggle details"
                    aria-expanded={isExpanded}
                    className="w-8 h-8 rounded-xl bg-app-input hover:bg-app-hover flex items-center justify-center text-slate-700 dark:text-emerald-400 transition-colors"
                  >
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Collapsible Content */}
              {isExpanded && (
                <div className="p-4 sm:p-5 border-t border-app-border bg-app-bg space-y-4">
                  {/* Related Skills Tags */}
                  {milestone.relatedSkills?.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-[11px] font-bold text-app-muted">Related Skills:</span>
                      {milestone.relatedSkills.map((skill, sIdx) => (
                        <span
                          key={sIdx}
                          className="text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-emerald-500/10 dark:bg-app-card border border-app-border text-emerald-700 dark:text-app-muted"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Tasks Checklist */}
                  <div className="space-y-2.5 pt-1">
                    <h4 className="text-sm font-semibold tracking-tight text-app-muted flex items-center gap-2">
                      <ListTodo className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      Tasks
                    </h4>

                    <div className="space-y-2">
                      {mTasks.map((task) => (
                        <div
                          key={task.id}
                          onClick={() => toggleActionPlanTask(actionPlanRoleId, milestone.id, task.id)}
                          className={cn(
                            'flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer shadow-xs',
                            task.completed
                              ? 'bg-emerald-50 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-500/35 text-app-muted'
                              : 'bg-app-card border-app-border hover:border-emerald-500/30 dark:hover:border-emerald-500/50 text-app-text'
                          )}
                        >
                          <button
                            type="button"
                            className="flex-shrink-0"
                            aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                          >
                            {task.completed ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
                            ) : (
                              <Circle className="w-5 h-5 text-slate-400 dark:text-zinc-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors" />
                            )}
                          </button>
                          <span
                            className={cn(
                              'text-xs sm:text-sm leading-normal flex-1 font-medium',
                              task.completed && 'line-through text-app-muted decoration-app-muted'
                            )}
                          >
                            {task.title}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Recommended Resources */}
                  {milestone.resources?.length > 0 && (
                    <div className="pt-2 space-y-2.5">
                      <h4 className="text-sm font-semibold tracking-tight text-app-muted flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        Resources and practice
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {milestone.resources.map((res, rIdx) => (
                          <a
                            key={rIdx}
                            href={res.url}
                            target={res.url.startsWith('/') ? '_self' : '_blank'}
                            rel="noreferrer"
                            className="flex items-center justify-between p-3 rounded-2xl bg-app-card border border-app-border hover:border-emerald-500/30 dark:hover:border-emerald-500/50 hover:bg-emerald-500/5 dark:hover:bg-white/5 transition-all text-xs text-app-text group shadow-xs"
                          >
                            <span className="truncate pr-2 font-semibold">{res.title}</span>
                            <ArrowUpRight className="w-4 h-4 text-emerald-600 dark:text-emerald-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform flex-shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Bottom Actions Bar */}
                  <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-app-border">
                    {/* Status Changer */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-app-muted font-medium">Status</span>
                      {['Not Started', 'In Progress', 'Completed'].map((st) => (
                        <button
                          key={st}
                          aria-pressed={milestone.status === st}
                          type="button"
                          onClick={() => updateMilestoneStatus(actionPlanRoleId, milestone.id, st)}
                          className={cn(
                            'px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer',
                            milestone.status === st
                              ? 'bg-indigo-600 text-white hover:bg-indigo-500 font-bold shadow-xs'
                              : 'bg-app-card text-app-muted hover:text-slate-900 dark:hover:text-white border border-app-border'
                          )}
                        >
                          {st}
                        </button>
                      ))}
                    </div>

                    {/* Add to Learning Roadmap Button (Task 3) */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openAddToRoadmapModal(milestone)}
                      leftIcon={<MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
                      className="border-app-border bg-app-card text-app-text hover:bg-app-hover text-sm font-medium rounded-lg"
                    >
                      Add to roadmap
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
