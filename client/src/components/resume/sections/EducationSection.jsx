import React, { useState } from 'react';
import { GraduationCap, Plus, Trash2, ChevronDown } from 'lucide-react';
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

export const EducationSection = ({ onMoveUp, onMoveDown }) => {
  const { resume, addEducation, updateEducation, deleteEducation, toggleSectionVisibility } =
    useResumeStore();
  const editorStyle = useResumeStore((state) => state.editorStyle) || 'smooth';
  const isRetro = editorStyle === 'retro';

  const educationList = resume.education || [];
  const isVisible = resume.sectionVisibility?.education ?? true;

  const [expandedIds, setExpandedIds] = useState(() =>
    educationList.length > 0 ? [educationList[0].id] : []
  );

  const toggleExpand = (id) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const collapseItem = (id) => {
    setExpandedIds((prev) => prev.filter((x) => x !== id));
  };

  const inputClasses = getEditorInputClasses(isRetro);
  const textareaClasses = getEditorTextareaClasses(isRetro);
  const labelClasses = getEditorLabelClasses(isRetro);

  return (
    <SectionContainer
      id="education"
      title="Education & Academics"
      subtitle="Degrees, colleges, universities, and academic milestones."
      icon={GraduationCap}
      count={educationList.length}
      isVisible={isVisible}
      onToggleVisibility={() => toggleSectionVisibility('education')}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
    >
      <div className="space-y-4">
        {educationList.map((edu, index) => {
          const isExpanded = expandedIds.includes(edu.id);
          return (
            <div
              key={edu.id}
              className={getEditorItemCardClasses(isRetro)}
            >
              {/* Header: Click to Open, Double Click to Close */}
              <div
                onClick={() => toggleExpand(edu.id)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  collapseItem(edu.id);
                }}
                className={cn(
                  'p-3.5 sm:p-4 flex items-center justify-between gap-3 cursor-pointer select-none transition-colors',
                  isRetro
                    ? 'hover:bg-amber-50/20 dark:hover:bg-[#222E45]'
                    : 'hover:bg-slate-50/80 dark:hover:bg-[#222E45]'
                )}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'text-[10px] font-mono font-bold px-2 py-0.5',
                        isRetro
                          ? 'border border-slate-900 bg-amber-200 text-slate-950 shadow-[1px_1px_0px_0px_#0f172a]'
                          : 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 rounded-md border border-emerald-200/50 dark:border-emerald-500/20'
                      )}
                    >
                      #{index + 1}
                    </span>
                    <h4
                      className={cn(
                        'text-xs sm:text-sm font-bold truncate',
                        isRetro ? 'font-mono text-[#0F172A] dark:text-[#F8FAFC] uppercase' : 'text-[#0F172A] dark:text-[#F8FAFC]'
                      )}
                    >
                      {edu.degree || 'Degree / Diploma'}
                    </h4>
                    {edu.institution && (
                      <span className="text-xs text-slate-500 truncate hidden sm:inline">
                        • {edu.institution}
                      </span>
                    )}
                  </div>
                  {!isExpanded && (edu.fieldOfStudy || edu.startDate) && (
                    <p className="text-[11px] text-slate-400 mt-1 truncate">
                      {[edu.fieldOfStudy, edu.startDate ? `${edu.startDate} – ${edu.endDate || 'Present'}` : null].filter(Boolean).join(' • ')}
                    </p>
                  )}
                </div>

                <div
                  className="flex items-center gap-1.5 flex-shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => deleteEducation(edu.id)}
                    className={cn(
                      'p-1.5 rounded-lg transition-colors cursor-pointer',
                      isRetro
                        ? 'border border-slate-900 bg-white dark:bg-slate-800 text-rose-600 shadow-[1px_1px_0px_0px_#0f172a] hover:bg-rose-50'
                        : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10'
                    )}
                    title="Delete education record"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  <div
                    onClick={() => toggleExpand(edu.id)}
                    title={isExpanded ? 'Collapse entry' : 'Expand entry'}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 cursor-pointer"
                  >
                    <ChevronDown
                      className={cn(
                        'w-4 h-4 transition-transform duration-200',
                        isExpanded
                          ? isRetro
                            ? 'rotate-180 text-[#0F172A] dark:text-[#F8FAFC]'
                            : 'rotate-180 text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400'
                      )}
                    />
                  </div>
                </div>
              </div>

              {isExpanded && (
                <div
                  className={cn(
                    'p-4 pt-3 space-y-4 animate-in fade-in duration-150',
                    isRetro
                      ? 'border-t-2 border-slate-900 dark:border-white bg-amber-50/10 dark:bg-[#0E1422]/40'
                      : 'border-t border-slate-200/70 dark:border-[#303C50]'
                  )}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Institution */}
                    <div>
                      <label className={labelClasses}>
                        Institution / University <span className="text-indigo-500 font-bold">*</span>
                      </label>
                      <input
                        type="text"
                        value={edu.institution || ''}
                        onChange={(e) => updateEducation(edu.id, { institution: e.target.value })}
                        placeholder="e.g. National Institute of Technology (NIT)"
                        className={inputClasses}
                      />
                    </div>

                    {/* Degree */}
                    <div>
                      <label className={labelClasses}>
                        Degree / Diploma <span className="text-indigo-500 font-bold">*</span>
                      </label>
                      <input
                        type="text"
                        value={edu.degree || ''}
                        onChange={(e) => updateEducation(edu.id, { degree: e.target.value })}
                        placeholder="e.g. Bachelor of Technology (B.Tech)"
                        className={inputClasses}
                      />
                    </div>

                    {/* Field of Study */}
                    <div>
                      <label className={labelClasses}>
                        Field of Study / Major
                      </label>
                      <input
                        type="text"
                        value={edu.fieldOfStudy || ''}
                        onChange={(e) => updateEducation(edu.id, { fieldOfStudy: e.target.value })}
                        placeholder="e.g. Computer Science & Engineering"
                        className={inputClasses}
                      />
                    </div>

                    {/* Location */}
                    <div>
                      <label className={labelClasses}>
                        Location
                      </label>
                      <input
                        type="text"
                        value={edu.location || ''}
                        onChange={(e) => updateEducation(edu.id, { location: e.target.value })}
                        placeholder="e.g. Bengaluru, India"
                        className={inputClasses}
                      />
                    </div>

                    {/* Dates */}
                    <div>
                      <label className={labelClasses}>
                        Start Date
                      </label>
                      <input
                        type="text"
                        value={edu.startDate || ''}
                        onChange={(e) => updateEducation(edu.id, { startDate: e.target.value })}
                        placeholder="e.g. Aug 2022"
                        className={inputClasses}
                      />
                    </div>

                    <div>
                      <label className={labelClasses}>
                        End Date (or Expected)
                      </label>
                      <input
                        type="text"
                        value={edu.endDate || ''}
                        onChange={(e) => updateEducation(edu.id, { endDate: e.target.value })}
                        placeholder="e.g. May 2026"
                        className={inputClasses}
                      />
                    </div>

                    {/* CGPA / Score */}
                    <div className="sm:col-span-2">
                      <label className={labelClasses}>
                        Grade / CGPA / Percentage
                      </label>
                      <input
                        type="text"
                        value={edu.score || ''}
                        onChange={(e) => updateEducation(edu.id, { score: e.target.value })}
                        placeholder="e.g. 8.92 / 10.0 CGPA or 95.4%"
                        className={inputClasses}
                      />
                    </div>

                    {/* Description */}
                    <div className="sm:col-span-2">
                      <label className={labelClasses}>
                        Academic Honors, Key Courses, or Highlights
                      </label>
                      <textarea
                        rows={2}
                        value={edu.description || ''}
                        onChange={(e) => updateEducation(edu.id, { description: e.target.value })}
                        placeholder="e.g. Dean's Honor List, Core coursework: Distributed Systems, Algorithms, Database Internals..."
                        className={textareaClasses}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Add Entry Button */}
        <Button
          type="button"
          onClick={() => addEducation()}
          variant={isRetro ? 'retro-indigo' : 'secondary'}
          size="sm"
          className="w-full"
          leftIcon={<Plus className="w-3.5 h-3.5" />}
        >
          Add Education Entry
        </Button>
      </div>
    </SectionContainer>
  );
};
