import React, { useState } from 'react';
import { Compass, Plus, Trash2, ChevronDown } from 'lucide-react';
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

export const ExtracurricularSection = ({ onMoveUp, onMoveDown }) => {
  const { resume, addExtracurricular, updateExtracurricular, deleteExtracurricular, toggleSectionVisibility } =
    useResumeStore();

  const editorStyle = useResumeStore((state) => state.editorStyle) || 'smooth';
  const isRetro = editorStyle === 'retro';

  const activities = resume.extracurricular || [];
  const isVisible = resume.sectionVisibility?.extracurricular ?? false;
  const [expandedIds, setExpandedIds] = useState(() => activities.map((a) => a.id));

  const toggleExpand = (id) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const collapseItem = (id) => {
    setExpandedIds((prev) => prev.filter((i) => i !== id));
  };

  const inputClasses = getEditorInputClasses(isRetro);
  const textareaClasses = getEditorTextareaClasses(isRetro);
  const labelClasses = getEditorLabelClasses(isRetro);

  return (
    <SectionContainer
      id="extracurricular"
      title="Extracurricular & Leadership"
      subtitle="Clubs, hackathon organizing, volunteer work, and community impact"
      icon={Compass}
      count={activities.length}
      isVisible={isVisible}
      onToggleVisibility={() => toggleSectionVisibility('extracurricular')}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
      defaultExpanded={false}
    >
      <div className="space-y-3.5">
        {activities.map((act, index) => {
          const isItemOpen = expandedIds.includes(act.id);
          return (
            <div
              key={act.id}
              className={getEditorItemCardClasses(isRetro)}
            >
              <div
                onClick={() => toggleExpand(act.id)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  collapseItem(act.id);
                }}
                title="Click to toggle • Double-click to close"
                className={cn(
                  'p-3.5 sm:p-4 flex items-center justify-between gap-3 cursor-pointer select-none transition-colors',
                  isRetro
                    ? 'hover:bg-amber-50/20 dark:hover:bg-[#222E45]'
                    : 'hover:bg-slate-50/80 dark:hover:bg-[#222E45]'
                )}
              >
                <div className="min-w-0">
                  <span
                    className={cn(
                      'text-xs sm:text-sm font-bold block truncate',
                      isRetro ? 'font-mono uppercase text-[#0F172A] dark:text-[#F8FAFC]' : 'text-[#0F172A] dark:text-[#F8FAFC]'
                    )}
                  >
                    {act.role || `Activity #${index + 1}`}
                  </span>
                  <span className={cn('text-[11px] block truncate mt-0.5', isRetro ? 'font-mono text-slate-500' : 'text-slate-500 dark:text-[#B4BFD6]')}>
                    {[act.organization, act.date].filter(Boolean).join(' • ') || 'Click to edit details'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => deleteExtracurricular(act.id)}
                    className={cn(
                      'p-1.5 rounded-lg transition-colors cursor-pointer',
                      isRetro
                        ? 'border border-slate-900 bg-white dark:bg-slate-800 text-rose-600 shadow-[1px_1px_0px_0px_#0f172a] hover:bg-rose-50'
                        : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10'
                    )}
                    title="Delete activity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <div
                    onClick={() => toggleExpand(act.id)}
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
                    <div>
                      <label className={labelClasses}>
                        Role / Position <span className="text-indigo-500 font-bold">*</span>
                      </label>
                      <input
                        type="text"
                        value={act.role || ''}
                        onChange={(e) => updateExtracurricular(act.id, { role: e.target.value })}
                        placeholder="e.g. Lead Technical Coordinator / Club President"
                        className={inputClasses}
                      />
                    </div>

                    <div>
                      <label className={labelClasses}>
                        Club / Organization
                      </label>
                      <input
                        type="text"
                        value={act.organization || ''}
                        onChange={(e) => updateExtracurricular(act.id, { organization: e.target.value })}
                        placeholder="e.g. Google Developer Student Club / ACM Student Chapter"
                        className={inputClasses}
                      />
                    </div>

                    <div>
                      <label className={labelClasses}>
                        Duration / Date
                      </label>
                      <input
                        type="text"
                        value={act.date || ''}
                        onChange={(e) => updateExtracurricular(act.id, { date: e.target.value })}
                        placeholder="e.g. Aug 2024 - Present"
                        className={inputClasses}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className={labelClasses}>
                        Key Contributions & Impact
                      </label>
                      <textarea
                        rows={2}
                        value={act.description || ''}
                        onChange={(e) => updateExtracurricular(act.id, { description: e.target.value })}
                        placeholder="e.g. Organized 24-hour national hackathon with 600+ participants..."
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
          onClick={() => addExtracurricular()}
          variant={isRetro ? 'retro-indigo' : 'secondary'}
          size="sm"
          className="w-full"
          leftIcon={<Plus className="w-3.5 h-3.5" />}
        >
          Add Leadership / Activity
        </Button>
      </div>
    </SectionContainer>
  );
};
