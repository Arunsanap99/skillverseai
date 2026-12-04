import React from 'react';
import { Globe, Plus, Trash2, Languages } from 'lucide-react';
import { SectionContainer } from './SectionContainer';
import { Button } from '../../ui/Button';
import { useResumeStore } from '../../../stores/useResumeStore';
import {
  getEditorInputClasses,
  getEditorItemCardClasses,
  getEditorLabelClasses,
} from '../../../utils/resumeEditorStyles';
import { cn } from '../../../utils/cn';

const PROFICIENCY_LEVELS = [
  'Native / Bilingual',
  'Fluent',
  'Advanced (C1/C2)',
  'Intermediate (B1/B2)',
  'Beginner (A1/A2)',
];

const POPULAR_LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Hindi', 'Mandarin'];

export const LanguagesSection = ({ onMoveUp, onMoveDown }) => {
  const { resume, addLanguage, updateLanguage, deleteLanguage, toggleSectionVisibility } =
    useResumeStore();

  const editorStyle = useResumeStore((state) => state.editorStyle) || 'smooth';
  const isRetro = editorStyle === 'retro';

  const languages = resume.languages || [];
  const isVisible = resume.sectionVisibility?.languages ?? true;

  const handleAddQuick = (name) => {
    addLanguage({ name, proficiency: 'Fluent' });
  };

  const inputClasses = getEditorInputClasses(isRetro);
  const labelClasses = getEditorLabelClasses(isRetro);

  return (
    <SectionContainer
      id="languages"
      title="Languages"
      subtitle="Spoken and written languages with fluency levels"
      icon={Globe}
      count={languages.length}
      isVisible={isVisible}
      onToggleVisibility={() => toggleSectionVisibility('languages')}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
      defaultExpanded={false}
    >
      <div className="space-y-4">
        {languages.length === 0 ? (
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
                  : 'rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20'
              )}
            >
              <Languages className="w-6 h-6" />
            </div>

            <div className="max-w-md mx-auto space-y-1">
              <h3 className={cn('text-sm font-bold', isRetro ? 'font-mono uppercase text-[#0F172A] dark:text-[#F8FAFC]' : 'text-[#0F172A] dark:text-[#F8FAFC]')}>
                Add Languages You Speak
              </h3>
              <p className={cn('text-xs leading-relaxed font-normal', isRetro ? 'font-mono text-[#64748B] dark:text-[#A8B5CA]' : 'text-slate-500 dark:text-[#B4BFD6]')}>
                Multilingual proficiency is highly valued in global, remote, and distributed teams.
              </p>
            </div>

            {/* Quick Add Presets */}
            <div className="space-y-2 pt-1">
              <span className={cn('text-[11px] font-semibold uppercase tracking-wider block', isRetro ? 'font-mono text-[#0F172A] dark:text-[#F8FAFC]' : 'text-slate-400')}>
                Quick Add:
              </span>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {POPULAR_LANGUAGES.map((langName) => (
                  <button
                    key={langName}
                    type="button"
                    onClick={() => handleAddQuick(langName)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer group transition-all',
                      isRetro
                        ? 'border-2 border-slate-900 bg-white dark:bg-slate-800 text-[#0F172A] dark:text-[#F8FAFC] font-mono shadow-[2px_2px_0px_0px_#0f172a] hover:bg-amber-100 active:translate-x-[1px] active:translate-y-[1px]'
                        : 'rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#1B2436] hover:bg-teal-50 dark:hover:bg-teal-500/10 hover:border-teal-300 text-slate-700 dark:text-[#A8B5CA] hover:text-teal-600 shadow-2xs'
                    )}
                  >
                    <Plus className="w-3 h-3 text-teal-500" />
                    <span>{langName}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="button"
                onClick={() => addLanguage({ name: '', proficiency: 'Intermediate (B1/B2)' })}
                variant={isRetro ? 'retro-indigo' : 'primary'}
                leftIcon={<Plus className="w-4 h-4" />}
              >
                Add Custom Language
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {languages.map((lang, index) => (
              <div
                key={lang.id}
                className={cn(getEditorItemCardClasses(isRetro), 'p-3.5 sm:p-4 space-y-3')}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={cn(
                        'text-[10px] font-mono font-bold px-2 py-0.5',
                        isRetro
                          ? 'border border-slate-900 bg-amber-200 text-slate-950 shadow-[1px_1px_0px_0px_#0f172a]'
                          : 'text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-500/10 rounded-md border border-teal-200/50'
                      )}
                    >
                      #{index + 1}
                    </span>
                    <span className={cn('text-xs sm:text-sm font-bold truncate', isRetro ? 'font-mono text-[#0F172A] dark:text-[#F8FAFC] uppercase' : 'text-[#0F172A] dark:text-[#F8FAFC]')}>
                      {lang.name || 'New Language'}
                    </span>
                    {lang.proficiency && (
                      <span className="text-xs text-slate-500 hidden sm:inline">• {lang.proficiency}</span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteLanguage(lang.id)}
                    className={cn(
                      'p-1.5 rounded-lg transition-colors cursor-pointer',
                      isRetro
                        ? 'border border-slate-900 bg-white dark:bg-slate-800 text-rose-600 shadow-[1px_1px_0px_0px_#0f172a] hover:bg-rose-50'
                        : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10'
                    )}
                    title="Delete language"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className={labelClasses}>
                      Language Name <span className="text-indigo-500 font-bold">*</span>
                    </label>
                    <input
                      type="text"
                      value={lang.name || ''}
                      onChange={(e) => updateLanguage(lang.id, { name: e.target.value })}
                      placeholder="e.g. English, Spanish, German, Hindi"
                      className={inputClasses}
                    />
                  </div>

                  <div>
                    <label className={labelClasses}>
                      Proficiency Level
                    </label>
                    <select
                      value={lang.proficiency || 'Intermediate (B1/B2)'}
                      onChange={(e) => updateLanguage(lang.id, { proficiency: e.target.value })}
                      className={cn(
                        'w-full cursor-pointer font-medium',
                        isRetro
                          ? 'bg-white dark:bg-[#161D2E] border-2 border-slate-900 dark:border-white shadow-[2px_2px_0px_0px_#0f172a] rounded-none h-9 px-3 text-xs sm:text-[13px] font-mono text-[#0F172A] dark:text-[#F8FAFC]'
                          : 'bg-slate-50/70 dark:bg-[#0E1422] border border-[#DCE3EE] dark:border-[#303C50] hover:border-slate-300 dark:hover:border-white/[0.18] focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 rounded-lg h-9 px-3 text-xs sm:text-[13px] text-[#0F172A] dark:text-[#F8FAFC]'
                      )}
                    >
                      {PROFICIENCY_LEVELS.map((level) => (
                        <option key={level} value={level}>
                          {level}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}

            <Button
              type="button"
              onClick={() => addLanguage({ name: '', proficiency: 'Intermediate (B1/B2)' })}
              variant={isRetro ? 'retro-indigo' : 'secondary'}
              size="sm"
              className="w-full"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Add Language
            </Button>
          </div>
        )}
      </div>
    </SectionContainer>
  );
};
