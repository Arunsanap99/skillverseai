import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Binary,
  Globe,
  Layers,
  Cpu,
  Building2,
  CheckCircle2,
  ArrowRight,
  Compass,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';

const milestoneIcons = {
  Binary,
  Globe,
  Layers,
  Cpu,
  Building2,
};

export const LearningRoadmap = ({ milestones = [] }) => {
  const navigate = useNavigate();

  return (
    <Card className="p-5 space-y-4 border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] shadow-xs dashboard-card-hover">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#24324E]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 dark:text-indigo-400 flex items-center justify-center">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">Curriculum Career Roadmap</h3>
            <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">Deterministic progression from foundations to company placement</p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/app/learning/dsa-platform')}
          className="border-slate-200/90 dark:border-[#24324E] hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50 dark:bg-[#11182B]/40 text-xs text-slate-700 dark:text-slate-200"
        >
          View Full Plan
          <ArrowRight className="w-3.5 h-3.5 ml-1 text-indigo-500 dark:text-indigo-400" />
        </Button>
      </div>

      {/* Desktop Horizontal Stepper */}
      <div className="hidden lg:block pt-3 pb-2">
        <div className="grid grid-cols-5 gap-3 relative">
          <div className="absolute top-6 left-8 right-8 h-0.5 bg-slate-200 dark:bg-slate-800 z-0" />

          {milestones.map((m) => {
            const Icon = milestoneIcons[m.icon] || Layers;
            const isCompleted = m.status === 'completed';
            const isInProgress = m.status === 'in-progress';

            return (
              <div
                key={m.id}
                onClick={() => navigate('/app/learning/dsa-platform')}
                className="relative z-10 flex flex-col items-center text-center group cursor-pointer"
              >
                <div
                  className={cn(
                    'w-12 h-12 rounded-2xl flex items-center justify-center border-2 transition-all duration-200 shadow-md',
                    isCompleted
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 shadow-emerald-500/10'
                      : isInProgress
                      ? 'border-indigo-500 bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 ring-4 ring-indigo-500/10'
                      : 'border-slate-200/90 dark:border-[#24324E] bg-slate-50/80 dark:bg-[#151E35] text-slate-400 dark:text-[#77869D] group-hover:border-slate-300 dark:group-hover:border-slate-700'
                  )}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <div className="mt-2.5 space-y-1 max-w-[130px]">
                  <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {m.title}
                  </p>
                  <div className="flex items-center justify-center gap-1">
                    <span
                      className={cn(
                        'text-[10px] font-semibold px-2 py-0.5 rounded-full border',
                        isCompleted
                          ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                          : isInProgress
                          ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20'
                          : 'text-slate-500 dark:text-[#B4BFD6] bg-slate-100 dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]'
                      )}
                    >
                      {isCompleted ? '✓ Done' : isInProgress ? `${m.progress || 60}% Active` : 'Locked'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile/Tablet Vertical View */}
      <div className="lg:hidden space-y-2">
        {milestones.map((m) => {
          const Icon = milestoneIcons[m.icon] || Layers;
          const isCompleted = m.status === 'completed';
          const isInProgress = m.status === 'in-progress';

          return (
            <div
              key={m.id}
              onClick={() => navigate('/app/learning/dsa-platform')}
              className="p-3 rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-slate-50/80 dark:bg-[#151E35] flex items-center justify-between gap-3 cursor-pointer shadow-2xs"
            >
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    'w-9 h-9 rounded-xl flex items-center justify-center border shrink-0',
                    isCompleted
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500 dark:text-emerald-400'
                      : isInProgress
                      ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-500 dark:text-indigo-400'
                      : 'border-slate-200/90 dark:border-[#24324E] bg-slate-100 dark:bg-[#11182B] text-slate-400 dark:text-[#77869D]'
                  )}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">{m.title}</h4>
                  <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6]">{m.category || 'Core Skill'}</p>
                </div>
              </div>

              <span
                className={cn(
                  'text-[10px] font-semibold px-2 py-0.5 rounded-full border',
                  isCompleted
                    ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                    : isInProgress
                    ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20'
                    : 'text-slate-500 dark:text-[#B4BFD6] bg-slate-100 dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]'
                )}
              >
                {isCompleted ? '✓ Verified' : isInProgress ? `${m.progress || 60}%` : 'Upcoming'}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
};

export default LearningRoadmap;
