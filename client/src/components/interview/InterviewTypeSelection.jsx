import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Code2,
  BookOpen,
  FileText,
  Check,
} from 'lucide-react';
import { useInterviewStore } from '../../stores/useInterviewStore';

const INTERVIEW_TYPES = [
  {
    id: 'role',
    title: 'Role-Based Interview',
    description: 'Practice interviews tailored to your target engineering job role and responsibilities.',
    badge: '31 Roles',
    icon: Briefcase,
  },
  {
    id: 'skill',
    title: 'Skill-Based Interview',
    description: 'Focus on specific programming languages, frameworks, and technical stacks.',
    badge: 'Custom Tech Stack',
    icon: Code2,
  },
  {
    id: 'core',
    title: 'Core Subject Interview',
    description: 'Practice essential computer science subjects, algorithms, and systems concepts.',
    badge: '9 CS Disciplines',
    icon: BookOpen,
  },
  {
    id: 'resume',
    title: 'Resume-Based Interview',
    description: 'Get interviewed based on your uploaded resume, projects, and technical background.',
    badge: '3 Continuous Rounds',
    icon: FileText,
  },
];

/**
 * SkillVerse AI — Screen 2: Interview Type Selection
 *
 * Clean 2x2 track selection grid with clear visual hierarchy,
 * active selection indicator, and neutral typography.
 */
export const InterviewTypeSelection = () => {
  const { config = {}, setStage, selectInterviewType } = useInterviewStore();
  const activeTrack = config.track;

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
    <div className="w-full min-h-[calc(100vh-5rem)] py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1080px] mx-auto space-y-8">
        {/* Navigation & Header */}
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setStage('dashboard')}
            className="inline-flex items-center gap-1.5 py-1.5 px-2 -ml-2 rounded-lg text-xs sm:text-[13px] font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-white/[0.05] transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </button>

          <div className="space-y-1.5">
            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.02em] text-slate-900 dark:text-white leading-snug">
              Choose Your Interview Type
            </h1>
            <p className="text-[14px] sm:text-[15px] text-slate-600 dark:text-slate-400">
              Select how you would like to practice for your next technical interview.
            </p>
          </div>
        </div>

        {/* 2x2 Track Selection Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          {INTERVIEW_TYPES.map((type) => {
            const IconComponent = type.icon;
            const isActive = activeTrack === type.id;

            return (
              <button
                key={type.id}
                type="button"
                onClick={() => handleSelectType(type.id)}
                className={`group relative flex flex-col justify-between p-6 min-h-[172px] text-left rounded-2xl border transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#07090E] ${
                  isActive
                    ? 'border-indigo-600/80 dark:border-indigo-500/70 bg-white dark:bg-[#0B0F17] ring-1 ring-indigo-600/20 dark:ring-indigo-500/20 shadow-xs'
                    : 'border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] hover:bg-slate-50/70 dark:hover:bg-white/[0.02] hover:border-slate-300 dark:hover:border-white/[0.16] shadow-2xs'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${
                        isActive
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border-indigo-200/60 dark:border-indigo-800/40'
                      }`}
                    >
                      <IconComponent className="w-5 h-5 stroke-[1.8]" aria-hidden="true" />
                    </div>

                    <div className="flex items-center gap-2">
                      {isActive && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/40">
                          <Check className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
                          <span>Last Used</span>
                        </span>
                      )}
                      <span className="text-[11px] font-medium px-2.5 py-1 rounded-md bg-slate-100 dark:bg-white/[0.05] text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08]">
                        {type.badge}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h2 className="text-[17px] sm:text-[18px] font-semibold text-slate-900 dark:text-white tracking-tight">
                      {type.title}
                    </h2>
                    <p className="text-[14px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      {type.description}
                    </p>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-end">
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-700 group-hover:text-indigo-600 dark:text-slate-300 dark:group-hover:text-indigo-400 transition-colors duration-150">
                    <span>Configure Track</span>
                    <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-0.5 transition-transform duration-150" aria-hidden="true" />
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
