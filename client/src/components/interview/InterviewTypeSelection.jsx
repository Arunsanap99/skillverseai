import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Code2,
  BookOpen,
  FileText,
} from 'lucide-react';
import { useInterviewStore } from '../../stores/useInterviewStore';

/**
 * SkillVerse AI — Screen 2: Interview Type Selection (Executive UI)
 *
 * Implements a clean, 4-card selection interface:
 * - Desktop: 2 columns × 2 rows
 * - Tablet: 2 columns
 * - Mobile: 1 column
 * - Cards: Role-Based, Skill-Based, Core Subject, Resume-Based
 * - 14px badges, 22px padding, subtle hover effect
 */
export const InterviewTypeSelection = () => {
  const { setStage, selectInterviewType } = useInterviewStore();

  const interviewTypes = [
    {
      id: 'role',
      title: 'Role-Based Interview',
      description: 'Practice interviews tailored to your target engineering job role.',
      badge: '31 Roles Available',
      icon: Briefcase,
      accent: 'indigo',
    },
    {
      id: 'skill',
      title: 'Skill-Based Interview',
      description: 'Focus on specific technologies, frameworks, and technical stacks.',
      badge: 'Custom Tech Stack',
      icon: Code2,
      accent: 'blue',
    },
    {
      id: 'core',
      title: 'Core Subject Interview',
      description: 'Practice essential computer science subjects, algorithms, and systems.',
      badge: '9 CS Disciplines',
      icon: BookOpen,
      accent: 'purple',
    },
    {
      id: 'resume',
      title: 'Resume-Based Interview',
      description: 'Get interviewed based on your uploaded resume, projects, and background.',
      badge: '3 Continuous Rounds',
      icon: FileText,
      accent: 'emerald',
    },
  ];

  const handleSelectType = (typeId) => {
    if (selectInterviewType) {
      selectInterviewType(typeId);
    } else {
      useInterviewStore.setState((state) => ({
        config: { ...state.config, track: typeId },
        stage: 'configure',
      }));
    }
  };

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1120px] mx-auto space-y-8">
        {/* Navigation & Header */}
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setStage('dashboard')}
            className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-[500] text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </button>

          <div>
            <h1 className="text-[28px] sm:text-[32px] font-[700] tracking-tight text-slate-900 dark:text-white leading-snug">
              Choose Your Interview Type
            </h1>
            <p className="text-[14px] sm:text-[15px] text-slate-600 dark:text-slate-400 mt-1">
              Select how you would like to practice for your next technical interview.
            </p>
          </div>
        </div>

        {/* Exactly 4 Cards in 2x2 Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          {interviewTypes.map((type) => {
            const IconComponent = type.icon;
            return (
              <button
                key={type.id}
                type="button"
                onClick={() => handleSelectType(type.id)}
                className="group relative flex flex-col justify-between p-[24px] min-h-[160px] text-left rounded-[14px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] hover:bg-slate-50/70 dark:hover:bg-white/[0.02] hover:border-slate-300 dark:hover:border-white/[0.18] transition-all duration-150 cursor-pointer shadow-2xs hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-[#0B0F17]"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-[10px] bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-200/50 dark:border-indigo-800/40 shrink-0">
                      <IconComponent className="w-5 h-5 stroke-[1.8]" />
                    </div>
                    <span className="text-[11px] font-[600] px-2.5 py-1 rounded-[6px] bg-slate-100 dark:bg-white/[0.05] text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08]">
                      {type.badge}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-[17px] sm:text-[18px] font-[650] text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {type.title}
                    </h2>
                    <p className="text-[14px] text-slate-600 dark:text-slate-400 mt-1 leading-[1.5]">
                      {type.description}
                    </p>
                  </div>
                </div>

                <div className="pt-4 mt-2 border-t border-slate-100 dark:border-white/[0.04] flex items-center justify-end">
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-[650] text-slate-500 group-hover:text-indigo-600 dark:text-slate-400 dark:group-hover:text-indigo-400 transition-colors">
                    <span>Configure Track</span>
                    <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform duration-150" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default InterviewTypeSelection;
