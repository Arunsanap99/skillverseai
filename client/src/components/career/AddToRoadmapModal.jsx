import React, { useState } from 'react';
import {
  MapPin,
  Calendar,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  X,
  ArrowRight,
  BookOpen,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { useCareerAdvisorStore } from '../../stores/useCareerAdvisorStore';
import { cn } from '../../utils/cn';

export const AddToRoadmapModal = () => {
  const {
    roadmapModalMilestone,
    closeAddToRoadmapModal,
    confirmAddToRoadmap,
    actionPlanRoleId,
  } = useCareerAdvisorStore();

  const [isSuccess, setIsSuccess] = useState(false);

  if (!roadmapModalMilestone) return null;

  const milestone = roadmapModalMilestone;
  const taskCount = milestone.tasks?.length || 0;
  const completedTaskCount = milestone.tasks?.filter((t) => t.completed).length || 0;

  const handleConfirm = () => {
    confirmAddToRoadmap(milestone);
    setIsSuccess(true);
    setTimeout(() => {
      setIsSuccess(false);
      closeAddToRoadmapModal();
    }, 1400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg bg-white dark:bg-[#1C2639] border border-[#DCE3EE] dark:border-[#303C50] rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#1C2639]/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                Add to Learning Roadmap
              </h3>
              <p className="text-xs text-slate-500 dark:text-app-muted">
                Target Role: <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{actionPlanRoleId}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeAddToRoadmapModal}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {isSuccess ? (
            <div className="py-8 flex flex-col items-center justify-center text-center space-y-3 animate-in zoom-in-95 duration-200">
              <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-300 dark:border-emerald-500/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">Milestone Added!</h4>
              <p className="text-xs text-slate-600 dark:text-zinc-300 max-w-sm">
                Successfully added <span className="text-emerald-600 dark:text-emerald-400 font-semibold">"{milestone.title}"</span> into your active Learning Roadmap.
              </p>
            </div>
          ) : (
            <>
              {/* Milestone Brief Card */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#1C2639] border border-[#DCE3EE] dark:border-[#303C50] space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded bg-emerald-500/10 dark:bg-emerald-500/15 border border-[#DCE3EE] dark:border-[#303C50]">
                      Career Milestone
                    </span>
                    <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-1.5 leading-snug">
                      {milestone.title}
                    </h4>
                  </div>
                  <span
                    className={cn(
                      'text-[10px] font-semibold px-2 py-0.5 rounded-full border',
                      milestone.priority === 'High'
                        ? 'bg-rose-100 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300'
                        : 'bg-amber-100 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300'
                    )}
                  >
                    {milestone.priority} Priority
                  </span>
                </div>

                <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                  {milestone.description}
                </p>

                {/* Meta details */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#DCE3EE] dark:border-[#303C50]/80 text-xs text-slate-500 dark:text-zinc-400">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Duration: <strong className="text-slate-800 dark:text-zinc-200">{milestone.estimatedDuration}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Tasks: <strong className="text-slate-800 dark:text-zinc-200">{completedTaskCount}/{taskCount} Done</strong></span>
                  </div>
                </div>

                {/* Skills tags */}
                {milestone.relatedSkills?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {milestone.relatedSkills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/10 dark:bg-[#1C2639] border border-[#DCE3EE] dark:border-[#303C50] text-emerald-700 dark:text-emerald-400"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Notice Prompt */}
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-500/5 dark:bg-emerald-500/5 border border-[#DCE3EE] dark:border-[#303C50] text-xs text-slate-700 dark:text-zinc-300">
                <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed">
                  Connecting this milestone to your <strong>Learning Roadmap</strong> syncs this sprint with your daily study schedule and trackable dashboard milestones without duplicating databases.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={closeAddToRoadmapModal}
                  className="text-xs text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleConfirm}
                  leftIcon={<ArrowRight className="w-4 h-4" />}
                  className="text-xs bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold shadow-md shadow-emerald-500/20"
                >
                  Confirm & Add to Roadmap
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
