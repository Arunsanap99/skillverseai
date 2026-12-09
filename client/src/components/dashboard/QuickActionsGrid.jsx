import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Code2,
  FileText,
  Target,
  Briefcase,
  Sparkles,
  UploadCloud,
  Brain,
  ArrowRight,
  Zap,
} from 'lucide-react';
import { Card } from '../ui/Card';

const actionIcons = {
  Code2,
  FileText,
  Target,
  Briefcase,
  Sparkles,
  UploadCloud,
  Brain,
};

export const QuickActionsGrid = ({ actions = [] }) => {
  const navigate = useNavigate();

  return (
    <Card className="p-5 space-y-3.5 border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] shadow-xs dashboard-card-hover">
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-[#24324E]">
        <h3 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
          <Zap className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
          Quick Launch Workspaces
        </h3>
        <span className="text-[10px] text-slate-400 dark:text-[#77869D] uppercase tracking-wider font-bold">
          Shortcuts
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {actions.map((act) => {
          const Icon = actionIcons[act.iconName] || Code2;

          return (
            <div
              key={act.id}
              onClick={() => navigate(act.path)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigate(act.path);
                }
              }}
              tabIndex={0}
              role="button"
              className="p-3 rounded-xl bg-slate-50/80 dark:bg-[#151E35] border border-slate-200/90 dark:border-[#24324E] hover:border-indigo-500/40 dark:hover:border-indigo-400/30 hover:-translate-y-[2px] hover:shadow-xs transition-all duration-200 ease-out cursor-pointer group flex flex-col justify-between shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 dark:text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-colors flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  {act.badge && (
                    <span className="text-[9px] font-mono font-bold text-indigo-600 dark:text-indigo-300 px-1.5 py-0.5 rounded bg-indigo-500/20 border border-indigo-500/30">
                      {act.badge}
                    </span>
                  )}
                </div>

                <div>
                  <h4 className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors leading-tight">
                    {act.title}
                  </h4>
                  <p className="text-[10px] text-slate-500 dark:text-[#B4BFD6] leading-tight mt-0.5 line-clamp-1">
                    {act.description}
                  </p>
                </div>
              </div>

              <div className="mt-2 pt-1.5 border-t border-slate-100 dark:border-[#24324E]/80 flex items-center justify-between text-[10px] text-indigo-500 dark:text-indigo-400 font-semibold">
                <span>Launch</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};

export default QuickActionsGrid;
