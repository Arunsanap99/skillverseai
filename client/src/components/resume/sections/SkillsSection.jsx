import React, { useState } from 'react';
import { Code2, Plus, X, Trash2 } from 'lucide-react';
import { SectionContainer } from './SectionContainer';
import { Button } from '../../ui/Button';
import { useResumeStore } from '../../../stores/useResumeStore';
import {
  getEditorInputClasses,
  getEditorItemCardClasses,
  getEditorLabelClasses,
} from '../../../utils/resumeEditorStyles';
import { cn } from '../../../utils/cn';

export const SkillsSection = ({ onMoveUp, onMoveDown }) => {
  const {
    resume,
    addSkillCategory,
    updateSkillCategoryName,
    deleteSkillCategory,
    addSkillToCategory,
    removeSkillFromCategory,
    toggleSectionVisibility,
  } = useResumeStore();

  const editorStyle = useResumeStore((state) => state.editorStyle) || 'smooth';
  const isRetro = editorStyle === 'retro';

  const skillCategories = resume.skills || [];
  const isVisible = resume.sectionVisibility?.skills ?? true;

  const [newSkillInput, setNewSkillInput] = useState({});

  const handleAddSkill = (catId) => {
    const text = newSkillInput[catId]?.trim();
    if (!text) return;
    addSkillToCategory(catId, text);
    setNewSkillInput((prev) => ({ ...prev, [catId]: '' }));
  };

  const handleKeyDown = (e, catId) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddSkill(catId);
    }
  };

  const totalSkillCount = skillCategories.reduce(
    (sum, cat) => sum + (cat.skills?.length || 0),
    0
  );

  const inputClasses = getEditorInputClasses(isRetro);
  const labelClasses = getEditorLabelClasses(isRetro);

  return (
    <SectionContainer
      id="skills"
      title="Skills & Tech Stack"
      subtitle="Categorize competencies, languages, frameworks, and developer tools."
      icon={Code2}
      count={totalSkillCount}
      isVisible={isVisible}
      onToggleVisibility={() => toggleSectionVisibility('skills')}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
    >
      <div className="space-y-4">
        {skillCategories.map((cat) => (
          <div
            key={cat.id}
            className={cn(getEditorItemCardClasses(isRetro), 'p-4 space-y-3')}
          >
            {/* Category Name & Delete Button */}
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={cat.category || ''}
                onChange={(e) => updateSkillCategoryName(cat.id, e.target.value)}
                placeholder="Category Name (e.g. Languages, Frameworks, Databases)"
                className={cn(
                  'bg-transparent text-xs font-bold px-1 py-0.5 max-w-sm w-full transition-colors focus:outline-none',
                  isRetro
                    ? 'border-b-2 border-slate-900 dark:border-white font-mono uppercase text-[#0F172A] dark:text-[#F8FAFC]'
                    : 'text-slate-800 dark:text-slate-200 border-b border-transparent hover:border-slate-300 dark:hover:border-white/20 focus:border-indigo-500'
                )}
              />

              <button
                type="button"
                onClick={() => deleteSkillCategory(cat.id)}
                className={cn(
                  'p-1.5 rounded-lg transition-colors cursor-pointer',
                  isRetro
                    ? 'border border-slate-900 bg-white dark:bg-slate-800 text-rose-600 shadow-[1px_1px_0px_0px_#0f172a] hover:bg-rose-50'
                    : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10'
                )}
                title="Delete this skill category"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Skills Pills */}
            <div
              className={cn(
                'flex flex-wrap gap-1.5 min-h-[38px] p-2.5 transition-all',
                isRetro
                  ? 'border-2 border-slate-900 dark:border-white bg-amber-50/20 dark:bg-[#161D2E]/60'
                  : 'rounded-lg bg-white/70 dark:bg-[#1B2436] border border-slate-200/70 dark:border-[#303C50]'
              )}
            >
              {(cat.skills || []).map((skill, sIdx) => (
                <span
                  key={sIdx}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium',
                    isRetro
                      ? 'border-2 border-slate-900 dark:border-white bg-amber-100 dark:bg-slate-800 text-[#0F172A] dark:text-[#F8FAFC] font-mono shadow-[1px_1px_0px_0px_#0f172a]'
                      : 'rounded-md bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-500/25 shadow-2xs'
                  )}
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() => removeSkillFromCategory(cat.id, sIdx)}
                    className="p-0.5 rounded text-indigo-400 hover:text-rose-500 transition-colors cursor-pointer"
                    title={`Remove ${skill}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {(!cat.skills || cat.skills.length === 0) && (
                <span className={cn('text-[11px] italic px-2 py-0.5', isRetro ? 'font-mono text-slate-500' : 'text-slate-400')}>
                  No skills added yet. Type below and press Enter.
                </span>
              )}
            </div>

            {/* Quick Add Skill Input */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newSkillInput[cat.id] || ''}
                onChange={(e) =>
                  setNewSkillInput((prev) => ({ ...prev, [cat.id]: e.target.value }))
                }
                onKeyDown={(e) => handleKeyDown(e, cat.id)}
                placeholder="Add skill (e.g. React.js, Docker, TypeScript) and press Enter"
                className={inputClasses}
              />
              <Button
                type="button"
                variant={isRetro ? 'retro-indigo' : 'primary'}
                size="sm"
                onClick={() => handleAddSkill(cat.id)}
                leftIcon={<Plus className="w-3.5 h-3.5" />}
              >
                Add
              </Button>
            </div>
          </div>
        ))}

        {/* Add Skill Category Button */}
        <Button
          type="button"
          onClick={() => addSkillCategory('New Category')}
          variant={isRetro ? 'retro-indigo' : 'secondary'}
          size="sm"
          className="w-full"
          leftIcon={<Plus className="w-3.5 h-3.5" />}
        >
          Add Skill Category
        </Button>
      </div>
    </SectionContainer>
  );
};
