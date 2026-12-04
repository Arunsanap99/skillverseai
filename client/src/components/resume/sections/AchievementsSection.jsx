import React, { useState } from 'react';
import {
  Trophy,
  Plus,
  Trash2,
  ChevronDown,
  Award,
  Building2,
  Calendar,
} from 'lucide-react';
import { SectionContainer } from './SectionContainer';
import { Button } from '../../ui/Button';
import { useResumeStore } from '../../../stores/useResumeStore';
import {
  getEditorInputClasses,
  getEditorTextareaClasses,
  getEditorItemCardClasses,
  getEditorLabelClasses,
} from '../../../utils/resumeEditorStyles';
import { cn } from '../../../utils/cn';

const PRESET_SUGGESTIONS = [
  {
    title: '1st Place National Hackathon Winner',
    issuer: 'Smart India Hackathon',
    desc: 'Led a team of 4 to design an offline disaster-resilience mesh network out of 1,200+ competing teams.',
  },
  {
    title: 'LeetCode Knight (2,050+ Rating)',
    issuer: 'LeetCode',
    desc: 'Ranked top 2.5% globally among 450,000+ active competitive programmers with 700+ solved problems.',
  },
  {
    title: "Dean's Academic Merit Honor List",
    issuer: 'University Academic Senate',
    desc: 'Awarded for maintaining a cumulative GPA > 9.0/10.0 across all consecutive undergraduate semesters.',
  },
  {
    title: 'Google Summer of Code Contributor',
    issuer: 'Open Source Initiative',
    desc: 'Engineered high-throughput async telemetry pipeline reducing CPU overhead by 28%.',
  },
];

export const AchievementsSection = ({ onMoveUp, onMoveDown }) => {
  const { resume, addAchievement, updateAchievement, deleteAchievement, toggleSectionVisibility } =
    useResumeStore();

  const editorStyle = useResumeStore((state) => state.editorStyle) || 'smooth';
  const isRetro = editorStyle === 'retro';

  const achievements = resume.achievements || [];
  const isVisible = resume.sectionVisibility?.achievements ?? true;
  const [expandedIds, setExpandedIds] = useState(() => achievements.map((a) => a.id));

  const toggleExpand = (id) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const collapseItem = (id) => {
    setExpandedIds((prev) => prev.filter((i) => i !== id));
  };

  const handleAddPreset = (preset) => {
    addAchievement({
      title: preset.title,
      issuer: preset.issuer,
      date: '2025',
      description: preset.desc,
    });
  };

  const inputClasses = getEditorInputClasses(isRetro);
  const textareaClasses = getEditorTextareaClasses(isRetro);
  const labelClasses = getEditorLabelClasses(isRetro);

  return (
    <SectionContainer
      id="achievements"
      title="Key Honors & Achievements"
      subtitle="Competitions, hackathons, academic merit awards, and honors"
      icon={Trophy}
      count={achievements.length}
      isVisible={isVisible}
      onToggleVisibility={() => toggleSectionVisibility('achievements')}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
      defaultExpanded={false}
    >
      <div className="space-y-4">
        {/* Empty State with Quick Inspiration Presets */}
        {achievements.length === 0 ? (
          <div
            className={cn(
              'p-6 text-center space-y-4 transition-all',
              isRetro
                ? 'border-2 border-dashed border-slate-900 dark:border-white bg-amber-50/20'
                : 'rounded-2xl border border-dashed border-slate-300 dark:border-[#303C50] bg-slate-50/50 dark:bg-[#1B2436]'
            )}
          >
            <div
              className={cn(
                'w-12 h-12 flex items-center justify-center mx-auto shadow-2xs',
                isRetro
                  ? 'border-2 border-slate-900 bg-amber-200 text-slate-900'
                  : 'rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
              )}
            >
              <Award className="w-6 h-6" />
            </div>

            <div className="max-w-md mx-auto space-y-1">
              <h3 className={cn('text-sm font-bold', isRetro ? 'font-mono uppercase text-[#0F172A] dark:text-[#F8FAFC]' : 'text-[#0F172A] dark:text-[#F8FAFC]')}>
                Highlight Significant Milestones
              </h3>
              <p className={cn('text-xs leading-relaxed font-normal', isRetro ? 'font-mono text-[#64748B] dark:text-[#A8B5CA]' : 'text-slate-500 dark:text-[#B4BFD6]')}>
                Competitive awards, hackathons, and high ratings prove that your engineering skills perform under pressure.
              </p>
            </div>

            {/* Quick Add Presets */}
            <div className="space-y-2 pt-1">
              <span className={cn('text-[11px] font-semibold uppercase tracking-wider block', isRetro ? 'font-mono text-[#0F172A] dark:text-[#F8FAFC]' : 'text-slate-400')}>
                Common Engineering Honors:
              </span>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {PRESET_SUGGESTIONS.map((preset) => (
                  <button
                    key={preset.title}
                    type="button"
                    onClick={() => handleAddPreset(preset)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer group transition-all',
                      isRetro
                        ? 'border-2 border-slate-900 bg-white dark:bg-slate-800 text-[#0F172A] dark:text-[#F8FAFC] font-mono shadow-[2px_2px_0px_0px_#0f172a] hover:bg-amber-100 active:translate-x-[1px] active:translate-y-[1px]'
                        : 'rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#1B2436] hover:bg-indigo-50 dark:hover:bg-indigo-500/10 hover:border-indigo-300 text-slate-700 dark:text-[#A8B5CA] hover:text-indigo-600 shadow-2xs'
                    )}
                  >
                    <Plus className="w-3 h-3 text-indigo-500" />
                    <span>{preset.title.split('(')[0].trim()}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="button"
                onClick={() => addAchievement()}
                variant={isRetro ? 'retro-indigo' : 'primary'}
                leftIcon={<Plus className="w-4 h-4" />}
              >
                Add Custom Achievement
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {achievements.map((ach, index) => {
              const isItemOpen = expandedIds.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className={getEditorItemCardClasses(isRetro)}
                >
                  <div
                    onClick={() => toggleExpand(ach.id)}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      collapseItem(ach.id);
                    }}
                    className={cn(
                      'p-3.5 sm:p-4 flex items-center justify-between gap-3 cursor-pointer select-none transition-colors',
                      isRetro
                        ? 'hover:bg-amber-50/20 dark:hover:bg-[#222E45]'
                        : 'hover:bg-slate-50/80 dark:hover:bg-[#222E45]'
                    )}
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[10px] font-bold flex-shrink-0',
                          isRetro
                            ? 'border border-slate-900 bg-amber-200 text-slate-950 shadow-[1px_1px_0px_0px_#0f172a]'
                            : 'rounded-md bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-500/20'
                        )}
                      >
                        <Trophy className="w-3 h-3 text-amber-500" />
                        <span>#{index + 1}</span>
                      </span>

                      <div className="min-w-0">
                        <span
                          className={cn(
                            'text-xs sm:text-sm font-bold block truncate',
                            isRetro ? 'font-mono uppercase text-[#0F172A] dark:text-[#F8FAFC]' : 'text-[#0F172A] dark:text-[#F8FAFC]'
                          )}
                        >
                          {ach.title || `Achievement #${index + 1}`}
                        </span>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-[#B4BFD6] mt-0.5 truncate">
                          {ach.issuer && (
                            <span className="inline-flex items-center gap-1">
                              <Building2 className="w-3 h-3 text-slate-400" />
                              <span className="truncate">{ach.issuer}</span>
                            </span>
                          )}
                          {ach.issuer && ach.date && <span>•</span>}
                          {ach.date && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              <span>{ach.date}</span>
                            </span>
                          )}
                          {!ach.issuer && !ach.date && (
                            <span>Click to edit details</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => deleteAchievement(ach.id)}
                        className={cn(
                          'p-1.5 rounded-lg transition-colors cursor-pointer',
                          isRetro
                            ? 'border border-slate-900 bg-white dark:bg-slate-800 text-rose-600 shadow-[1px_1px_0px_0px_#0f172a] hover:bg-rose-50'
                            : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10'
                        )}
                        title="Delete achievement"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <div
                        onClick={() => toggleExpand(ach.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
                      >
                        <ChevronDown
                          className={cn(
                            'w-3.5 h-3.5 transition-transform duration-200',
                            isItemOpen
                              ? isRetro
                                ? 'rotate-180 text-[#0F172A] dark:text-[#F8FAFC]'
                                : 'rotate-180 text-indigo-600'
                              : 'text-slate-400'
                          )}
                        />
                      </div>
                    </div>
                  </div>

                  {isItemOpen && (
                    <div
                      className={cn(
                        'p-4 pt-3 space-y-3.5',
                        isRetro
                          ? 'border-t-2 border-slate-900 dark:border-white bg-amber-50/10 dark:bg-[#0E1422]/40'
                          : 'border-t border-slate-200/60 dark:border-[#303C50] bg-slate-50/40 dark:bg-[#161D2E]'
                      )}
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="sm:col-span-2">
                          <label className={labelClasses}>
                            Achievement / Award Title <span className="text-indigo-500 font-bold">*</span>
                          </label>
                          <input
                            type="text"
                            value={ach.title || ''}
                            onChange={(e) => updateAchievement(ach.id, { title: e.target.value })}
                            placeholder="e.g. 1st Place National Hackathon Winner"
                            className={inputClasses}
                          />
                        </div>

                        <div>
                          <label className={labelClasses}>
                            Awarding Organization / Platform
                          </label>
                          <input
                            type="text"
                            value={ach.issuer || ''}
                            onChange={(e) => updateAchievement(ach.id, { issuer: e.target.value })}
                            placeholder="e.g. Smart India Hackathon / LeetCode"
                            className={inputClasses}
                          />
                        </div>

                        <div>
                          <label className={labelClasses}>
                            Date Received
                          </label>
                          <input
                            type="text"
                            value={ach.date || ''}
                            onChange={(e) => updateAchievement(ach.id, { date: e.target.value })}
                            placeholder="e.g. May 2025"
                            className={inputClasses}
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className={labelClasses}>
                            Description / Significance
                          </label>
                          <textarea
                            rows={2}
                            value={ach.description || ''}
                            onChange={(e) => updateAchievement(ach.id, { description: e.target.value })}
                            placeholder="e.g. Ranked top 2.5% globally among 100,000+ competitors with 750+ problems solved."
                            className={textareaClasses}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <Button
              type="button"
              onClick={() => addAchievement()}
              variant={isRetro ? 'retro-indigo' : 'secondary'}
              size="sm"
              className="w-full"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Add Achievement
            </Button>
          </div>
        )}
      </div>
    </SectionContainer>
  );
};
