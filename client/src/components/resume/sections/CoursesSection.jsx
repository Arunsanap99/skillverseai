import React, { useState } from 'react';
import { BookOpen, Plus, Trash2, ChevronDown } from 'lucide-react';
import { SectionContainer } from './SectionContainer';
import { Button } from '../../ui/Button';
import { useResumeStore } from '../../../stores/useResumeStore';
import {
  getEditorInputClasses,
  getEditorItemCardClasses,
  getEditorLabelClasses,
} from '../../../utils/resumeEditorStyles';
import { cn } from '../../../utils/cn';

export const CoursesSection = ({ onMoveUp, onMoveDown }) => {
  const { resume, addCourse, updateCourse, deleteCourse, toggleSectionVisibility } =
    useResumeStore();

  const editorStyle = useResumeStore((state) => state.editorStyle) || 'smooth';
  const isRetro = editorStyle === 'retro';

  const courses = resume.courses || [];
  const isVisible = resume.sectionVisibility?.courses ?? true;
  const [expandedIds, setExpandedIds] = useState(() => courses.map((c) => c.id));

  const toggleExpand = (id) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const collapseItem = (id) => {
    setExpandedIds((prev) => prev.filter((i) => i !== id));
  };

  const inputClasses = getEditorInputClasses(isRetro);
  const labelClasses = getEditorLabelClasses(isRetro);

  return (
    <SectionContainer
      id="courses"
      title="Relevant Coursework"
      subtitle="Online specializations, academic courses, and verified bootcamps"
      icon={BookOpen}
      count={courses.length}
      isVisible={isVisible}
      onToggleVisibility={() => toggleSectionVisibility('courses')}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
      defaultExpanded={false}
    >
      <div className="space-y-3.5">
        {courses.map((crs, index) => {
          const isItemOpen = expandedIds.includes(crs.id);
          return (
            <div
              key={crs.id}
              className={getEditorItemCardClasses(isRetro)}
            >
              <div
                onClick={() => toggleExpand(crs.id)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  collapseItem(crs.id);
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
                    {crs.title || `Course #${index + 1}`}
                  </span>
                  <span className={cn('text-[11px] block truncate mt-0.5', isRetro ? 'font-mono text-slate-500' : 'text-slate-500 dark:text-[#B4BFD6]')}>
                    {[crs.institution, crs.date].filter(Boolean).join(' • ') || 'Click to edit details'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => deleteCourse(crs.id)}
                    className={cn(
                      'p-1.5 rounded-lg transition-colors cursor-pointer',
                      isRetro
                        ? 'border border-slate-900 bg-white dark:bg-slate-800 text-rose-600 shadow-[1px_1px_0px_0px_#0f172a] hover:bg-rose-50'
                        : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10'
                    )}
                    title="Delete course"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <div
                    onClick={() => toggleExpand(crs.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
                  >
                    <ChevronDown
                      className={cn(
                        'w-4 h-4 transition-transform duration-200',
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
                        Course / Subject Title <span className="text-indigo-500 font-bold">*</span>
                      </label>
                      <input
                        type="text"
                        value={crs.title || ''}
                        onChange={(e) => updateCourse(crs.id, { title: e.target.value })}
                        placeholder="e.g. Distributed Systems & Cloud Computing / Deep Learning"
                        className={inputClasses}
                      />
                    </div>

                    <div>
                      <label className={labelClasses}>
                        Institution / Provider
                      </label>
                      <input
                        type="text"
                        value={crs.institution || ''}
                        onChange={(e) => updateCourse(crs.id, { institution: e.target.value })}
                        placeholder="e.g. Stanford Online / DeepLearning.AI"
                        className={inputClasses}
                      />
                    </div>

                    <div>
                      <label className={labelClasses}>
                        Completion Date
                      </label>
                      <input
                        type="text"
                        value={crs.date || ''}
                        onChange={(e) => updateCourse(crs.id, { date: e.target.value })}
                        placeholder="e.g. Oct 2024"
                        className={inputClasses}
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
          onClick={() => addCourse()}
          variant={isRetro ? 'retro-indigo' : 'secondary'}
          size="sm"
          className="w-full"
          leftIcon={<Plus className="w-3.5 h-3.5" />}
        >
          Add Coursework
        </Button>
      </div>
    </SectionContainer>
  );
};
