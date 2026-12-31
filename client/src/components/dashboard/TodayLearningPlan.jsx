import React, { useState } from 'react';
import {
  Check, Code2, Brain, Video, ArrowUpRight, Cloud,
  Clock,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';

const suggestions = [
  { title: 'Solve an array problem', category: 'DSA Practice', duration: '20 mins', icon: Code2, color: 'bg-app-hover text-purple-primary' },
  { title: 'Take an aptitude test', category: 'Aptitude', duration: '15 mins', icon: Brain, color: 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300' },
  { title: 'Practice a mock interview', category: 'Mock Interview', duration: '30 mins', icon: Video, color: 'bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300' },
];

const destinations = {
  'DSA Practice': '/app/learning/dsa-platform',
  'Aptitude': '/app/placement/aptitude',
  'Mock Interview': '/app/career/mock-interviews',
  'Resume Polish': '/app/career/resume-builder',
  'Course Study': '/app/learning/study-assistant',
  'Learning Roadmap': '/app/learning/career-advisor',
};

export const TodayLearningPlan = ({
  tasks = [],
  onToggleTask,
  onAddTask,
  onDeleteTask,
  syncStatus,
}) => {
  const [filter, setFilter] = useState('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('DSA Practice');
  const [newDuration, setNewDuration] = useState('30 mins');

  const completedCount = tasks.filter((t) => t.completed).length;
  const totalCount = tasks.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const filteredTasks = tasks.filter((t) => {
    if (filter === 'pending') return !t.completed;
    if (filter === 'completed') return t.completed;
    return true;
  });

  const handleCreateTask = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddTask({
      title: newTitle.trim(),
      category: newCategory,
      duration: newDuration,
      deadline: 'Today',
      priority: 'high',
    });
    setFilter('all');
    setNewTitle('');
    setIsAddModalOpen(false);
  };

  return (
    <Dialog.Root open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
      <section className="min-w-0 space-y-3 lg:space-y-[clamp(4px,3svh-14px,16px)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold tracking-tight">Today&apos;s plan</h2>
          <Dialog.Trigger asChild>
            <Button variant="secondary" size="sm" className="gap-1.5 rounded-[10px] bg-app-hover px-2.5 text-purple-primary hover:bg-indigo-100 dark:hover:bg-indigo-400/20"><Plus className="w-4 h-4" /> Add task</Button>
          </Dialog.Trigger>
        </div>
        {!totalCount && <>
          <p className="text-sm leading-relaxed text-app-muted">Start now or use + to add a task.</p>
          <div className="space-y-2">
            {suggestions.map(({ icon: Icon, color, ...task }) => (
              <div key={task.title} className="flex items-center gap-2 rounded-xl border border-transparent p-2 -mx-2 transition-colors hover:border-app-border hover:bg-app-input/55">
                <Link to={destinations[task.category]} className="group flex min-w-0 flex-1 items-center gap-3">
                  <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl lg:max-xl:size-8', color)}><Icon className="size-5" /></span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium group-hover:text-purple-primary xl:text-[15px]">{task.title}</span>
                    <span className="mt-1 flex items-center gap-1.5 text-xs text-app-muted"><Clock className="size-3" />{task.duration}</span>
                  </span>
                  <ArrowUpRight className="ml-auto hidden size-4 shrink-0 text-app-muted group-hover:text-purple-primary xl:block" />
                </Link>
                <button type="button" onClick={() => { setFilter('all'); onAddTask(task); }}
                  title="Add to plan" aria-label={'Add ' + task.title} className="grid size-11 shrink-0 place-items-center rounded-full border border-app-border bg-app-input md:size-9 text-app-muted transition-colors hover:border-purple-secondary/50 hover:bg-app-hover hover:text-purple-primary">
                  <Plus className="size-4" />
                </button>
              </div>
            ))}
          </div>
        </>}
        {totalCount > 0 && <>
          <p className="flex justify-between text-sm tabular-nums text-app-muted">
            {completedCount} of {totalCount} done
            <span className="font-medium text-app-text">{progressPercent}%</span>
          </p>
          <div role="progressbar" aria-label="Tasks completed" aria-valuenow={completedCount} aria-valuemax={totalCount} className="h-2 overflow-hidden rounded-full bg-app-input">
            <div
              className="bg-emerald-500 h-full rounded-full motion-safe:transition-[width] motion-safe:duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1">
            {[
              { id: 'all', label: `All (${totalCount})` },
              { id: 'pending', label: `Pending (${totalCount - completedCount})` },
              { id: 'completed', label: `Completed (${completedCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={cn(
                  'px-2 py-2 rounded-md text-xs font-medium transition-all cursor-pointer',
                  filter === tab.id
                    ? 'bg-app-hover text-purple-primary font-semibold'
                    : 'text-app-muted hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1A2540]'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            {filteredTasks.length === 0 ? (
              <p className="py-3 text-sm text-app-muted">No tasks in this view.</p>
            ) : (
              filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className="group flex items-center justify-between gap-3 border-b border-app-border py-3 last:border-0"
                >
                  <button
                    type="button"
                    aria-pressed={task.completed}
                    onClick={() => onToggleTask(task.id)}
                    className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer text-left select-none"
                  >
                    <div
                      className={cn(
                        'size-5 rounded-md border flex items-center justify-center shrink-0 transition-colors',
                        task.completed
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'border-slate-300 dark:border-[#2D3748] bg-slate-50 dark:bg-[#11182B] text-transparent group-hover:border-indigo-500'
                      )}
                    >
                      <Check className="size-3.5" />
                    </div>

                    <div className="min-w-0">
                      <p
                        className={cn(
                          'text-sm font-medium [overflow-wrap:anywhere]',
                          task.completed ? 'line-through text-app-muted' : 'text-[#0F172A] dark:text-[#F8FAFC]'
                        )}
                      >
                        {task.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-app-muted">
                        <span className="font-medium">
                          {task.category}
                        </span>
                        <span className="flex min-w-0 items-center gap-1 [overflow-wrap:anywhere]">
                          <Clock className="w-2.5 h-2.5" />
                          {task.duration}
                        </span>
                      </div>
                    </div>
                  </button>

                  {destinations[task.category] && !task.completed && (
                    <Link to={destinations[task.category]} aria-label={'Open ' + task.category}
                      className="grid size-9 shrink-0 place-items-center rounded-lg text-purple-primary hover:bg-app-hover">
                      <ArrowUpRight className="size-[18px]" />
                    </Link>
                  )}
                  <button
                    type="button"
                    aria-label={`Remove ${task.title}`}
                    onClick={() => onDeleteTask(task.id)}
                    className="p-2 rounded-lg text-app-muted hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300 transition-colors"
                    title="Remove task"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </>}
        {totalCount > 0 && <p className="flex items-center gap-1.5 text-xs text-app-muted" role="status">
          {syncStatus === 'Synced' && <Cloud className="size-4 text-emerald-600 dark:text-emerald-400" />}
          {syncStatus === 'Synced' ? 'Plan synced' : syncStatus === 'Unsaved' ? 'Plan not saved' : 'Saved on this device'}
        </p>}
      </section>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[1100] bg-slate-950/60" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 m-auto z-[1101] h-fit max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-xl bg-app-card text-app-text p-5 shadow-xl space-y-4"
        >
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-[#24324E]">
            <Dialog.Title className="text-base font-semibold">New task</Dialog.Title>
            <button
              type="button"
              aria-label="Close new task"
              onClick={() => setIsAddModalOpen(false)}
              className="text-slate-400 dark:text-[#8B949E] hover:text-slate-700 dark:hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleCreateTask} className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="new-task-title" className="text-sm font-medium text-app-text">Task Title</label>
              <input
                id="new-task-title"
                type="text"
                placeholder="Practice binary search"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
                className="w-full bg-app-input border border-app-border rounded-lg px-3 py-2 text-sm text-app-text placeholder:text-app-muted focus:border-indigo-500"
              />
            </div>

            <div className="grid grid-cols-1 min-[425px]:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="new-task-category" className="text-sm font-medium text-app-text">Category</label>
                <select
                  id="new-task-category"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full bg-app-input border border-app-border rounded-lg px-3 py-2 text-sm text-app-text placeholder:text-app-muted focus:border-indigo-500"
                >
                  <option value="DSA Practice">DSA Practice</option>
                  <option value="Aptitude">Aptitude</option>
                  <option value="Mock Interview">Mock Interview</option>
                  <option value="Resume Polish">Resume Polish</option>
                  <option value="Course Study">Course Study</option>
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="new-task-duration" className="text-sm font-medium text-app-text">Duration</label>
                <input
                  id="new-task-duration"
                  type="text"
                  placeholder="e.g. 30 mins"
                  value={newDuration}
                  onChange={(e) => setNewDuration(e.target.value)}
                  className="w-full bg-app-input border border-app-border rounded-lg px-3 py-2 text-sm text-app-text placeholder:text-app-muted focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-[#24324E]">
              <Button
                variant="ghost"
                size="sm"
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-[13px] text-app-muted"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                type="submit"
                className="text-[13px]"
              >
                Create Task
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default TodayLearningPlan;
