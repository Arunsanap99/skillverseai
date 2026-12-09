import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Plus,
  Trash2,
  X,
  ListTodo,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';

export const TodayLearningPlan = ({
  tasks = [],
  onToggleTask,
  onAddTask,
  onDeleteTask,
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
    setNewTitle('');
    setIsAddModalOpen(false);
  };

  return (
    <Card className="p-4 sm:p-5 rounded-2xl sm:rounded-xl space-y-4 border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] shadow-xs dashboard-card-hover">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#24324E]">
        <div className="space-y-0.5">
          <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Daily Tasks</h3>
          <p className="text-xs text-slate-500 dark:text-[#8B949E]">Curriculum exercises and problem sets</p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsAddModalOpen(true)}
            className="border-slate-200/90 dark:border-[#24324E] hover:border-slate-300 dark:hover:border-[#2D3748] bg-slate-50/80 dark:bg-[#151E35] text-xs py-1 h-8 sm:h-7 text-slate-600 dark:text-[#8B949E] hover:text-slate-900 dark:hover:text-white"
          >
            <Plus className="w-3 h-3 mr-1" />
            Add Task
          </Button>
          <span className="text-xs font-mono font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
            {completedCount}/{totalCount} ({progressPercent}%)
          </span>
        </div>
      </div>

      {/* Clean Progress Line */}
      <div className="w-full bg-slate-100 dark:bg-[#151E35] rounded-full h-1.5 overflow-hidden">
        <div
          className="bg-emerald-500 h-full rounded-full transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1">
        {[
          { id: 'all', label: `All (${totalCount})` },
          { id: 'pending', label: `Pending (${totalCount - completedCount})` },
          { id: 'completed', label: `Completed (${completedCount})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={cn(
              'px-2.5 py-1 rounded text-xs font-medium transition-all cursor-pointer',
              filter === tab.id
                ? 'bg-slate-200 dark:bg-[#1C2436] text-[#0F172A] dark:text-[#F8FAFC] font-semibold'
                : 'text-slate-500 dark:text-[#8B949E] hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1A2540]'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tasks List */}
      <div className="space-y-1.5">
        {filteredTasks.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 dark:text-[#8B949E]">
            No tasks in this view.
          </div>
        ) : (
          filteredTasks.map((task) => (
            <div
              key={task.id}
              className={cn(
                'group p-3 rounded-lg border flex items-center justify-between gap-3 transition-all',
                task.completed
                  ? 'bg-slate-50/50 dark:bg-[#151E35]/50 border-slate-200/60 dark:border-[#24324E]/60 opacity-60'
                  : 'bg-white dark:bg-[#151E35] border-slate-200/90 dark:border-[#24324E] hover:border-slate-300 dark:hover:border-[#2D3748] text-[#0F172A] dark:text-[#F8FAFC] shadow-2xs'
              )}
            >
              <div
                onClick={() => onToggleTask(task.id)}
                className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer select-none"
              >
                <div
                  className={cn(
                    'w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors',
                    task.completed
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-300 dark:border-[#2D3748] bg-slate-50 dark:bg-[#11182B] text-transparent group-hover:border-indigo-500'
                  )}
                >
                  <CheckCircle2 className="w-3 h-3" />
                </div>

                <div className="min-w-0">
                  <p
                    className={cn(
                      'text-xs font-medium truncate',
                      task.completed ? 'line-through text-slate-400 dark:text-[#8B949E]' : 'text-[#0F172A] dark:text-[#F8FAFC]'
                    )}
                  >
                    {task.title}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-500 dark:text-[#8B949E]">
                    <span className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-[#151E35] text-slate-600 dark:text-[#8B949E]">
                      {task.category}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5" />
                      {task.duration}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onDeleteTask(task.id)}
                className="p-1 rounded text-slate-400 dark:text-[#8B949E] hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"
                title="Remove task"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Add Task Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-[#24324E]">
              <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">New Task</h4>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 dark:text-[#8B949E] hover:text-slate-700 dark:hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-[#8B949E]">Task Title</label>
                <input
                  type="text"
                  placeholder="e.g. Implement Binary Search pattern"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                  className="w-full bg-slate-50/80 dark:bg-[#151E35] border border-slate-200/90 dark:border-[#24324E] rounded-lg px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400 dark:placeholder:text-[#8B949E]/50 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-600 dark:text-[#8B949E]">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full bg-slate-50/80 dark:bg-[#151E35] border border-slate-200/90 dark:border-[#24324E] rounded-lg px-2.5 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-indigo-500"
                  >
                    <option value="DSA Practice">DSA Practice</option>
                    <option value="Mock Interview">Mock Interview</option>
                    <option value="Resume Polish">Resume Polish</option>
                    <option value="Course Study">Course Study</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-600 dark:text-[#8B949E]">Duration</label>
                  <input
                    type="text"
                    placeholder="e.g. 30 mins"
                    value={newDuration}
                    onChange={(e) => setNewDuration(e.target.value)}
                    className="w-full bg-slate-50/80 dark:bg-[#151E35] border border-slate-200/90 dark:border-[#24324E] rounded-lg px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-[#24324E]">
                <Button
                  variant="ghost"
                  size="sm"
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="text-xs text-slate-600 dark:text-[#8B949E]"
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  type="submit"
                  className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white"
                >
                  Create Task
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Card>
  );
};

export default TodayLearningPlan;
