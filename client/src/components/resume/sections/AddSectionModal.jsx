import React, { useState } from 'react';
import {
  X,
  Plus,
  Compass,
  Newspaper,
  BookOpen,
  FolderPlus,
  Eye,
  Trophy,
} from 'lucide-react';
import { Button } from '../../ui/Button';
import { useResumeStore } from '../../../stores/useResumeStore';
import { getEditorInputClasses } from '../../../utils/resumeEditorStyles';
import { cn } from '../../../utils/cn';

export const AddSectionModal = ({ isOpen, onClose, onSelect }) => {
  const { resume, toggleSectionVisibility, addCustomSection } = useResumeStore();
  const editorStyle = useResumeStore((state) => state.editorStyle) || 'smooth';
  const isRetro = editorStyle === 'retro';

  const [customTitle, setCustomTitle] = useState('');

  if (!isOpen) return null;

  const visibility = resume.sectionVisibility || {};

  const presetHiddenSections = [
    {
      key: 'courses',
      label: 'Relevant Coursework',
      icon: BookOpen,
      hidden: !visibility.courses,
    },
    {
      key: 'extracurricular',
      label: 'Extracurricular Activities',
      icon: Compass,
      hidden: !visibility.extracurricular,
    },
    {
      key: 'publications',
      label: 'Publications & Research',
      icon: Newspaper,
      hidden: !visibility.publications,
    },
    {
      key: 'achievements',
      label: 'Honors & Achievements',
      icon: Trophy,
      hidden: !visibility.achievements,
    },
  ].filter((item) => item.hidden);

  const handleEnablePreset = (key) => {
    toggleSectionVisibility(key);
    onSelect?.(key);
    onClose();
  };

  const handleCreateCustom = (e) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    addCustomSection(customTitle.trim());
    onSelect?.(useResumeStore.getState().resume.sectionOrder.at(-1));
    setCustomTitle('');
    onClose();
  };

  const inputClasses = getEditorInputClasses(isRetro);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className={cn(
          'w-full max-w-md overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 transition-all',
          isRetro
            ? 'border-4 border-slate-900 dark:border-white bg-amber-50 dark:bg-[#1C2639] shadow-[6px_6px_0px_0px_#0f172a] dark:shadow-[6px_6px_0px_0px_#ffffff] rounded-none'
            : 'rounded-2xl bg-app-card border border-app-border shadow-2xl'
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={cn(
            'flex items-center justify-between p-4',
            isRetro
              ? 'border-b-2 border-slate-900 dark:border-white bg-amber-200/60 dark:bg-slate-800'
              : 'border-b border-app-border bg-app-navbar/50'
          )}
        >
          <div className="flex items-center gap-2">
            <div
              className={cn(
                'w-7 h-7 flex items-center justify-center',
                isRetro
                  ? 'border border-slate-900 bg-amber-300 text-slate-950 font-mono shadow-[1px_1px_0px_0px_#0f172a]'
                  : 'rounded-lg bg-emerald-500/10 text-emerald-400'
              )}
            >
              <Plus className="w-4 h-4" />
            </div>
            <h3
              className={cn(
                'text-sm font-bold',
                isRetro ? 'font-mono uppercase text-[#0F172A] dark:text-[#F8FAFC] tracking-wider' : 'text-app-text'
              )}
            >
              Add Resume Section
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={cn(
              'p-1 cursor-pointer transition-colors',
              isRetro
                ? 'border border-slate-900 bg-white dark:bg-slate-800 text-[#0F172A] dark:text-[#F8FAFC] shadow-[1px_1px_0px_0px_#0f172a] hover:bg-rose-50 hover:text-rose-600'
                : 'rounded-md text-app-muted hover:text-app-text hover:bg-app-hover'
            )}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Preset Inactive Sections */}
          {presetHiddenSections.length > 0 && (
            <div className="space-y-2">
              <label
                className={cn(
                  'text-xs font-semibold block',
                  isRetro ? 'font-mono uppercase text-[#0F172A] dark:text-[#F8FAFC] text-[11px]' : 'text-app-muted'
                )}
              >
                Enable Standard Section
              </label>
              <div className="space-y-1.5">
                {presetHiddenSections.map((sec) => {
                  const Icon = sec.icon;
                  return (
                    <button
                      key={sec.key}
                      type="button"
                      onClick={() => handleEnablePreset(sec.key)}
                      className={cn(
                        'w-full flex items-center justify-between p-2.5 transition-colors text-left cursor-pointer group',
                        isRetro
                          ? 'border-2 border-slate-900 dark:border-white bg-white dark:bg-slate-800 shadow-[2px_2px_0px_0px_#0f172a] hover:bg-amber-100 dark:hover:bg-slate-700 active:translate-x-[1px] active:translate-y-[1px]'
                          : 'rounded-xl bg-app-bg hover:bg-app-hover border border-app-border'
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className={isRetro ? 'w-4 h-4 text-[#0F172A] dark:text-[#F8FAFC]' : 'w-4 h-4 text-emerald-400'} />
                        <span
                          className={cn(
                            'text-xs font-bold',
                            isRetro
                              ? 'font-mono uppercase text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-indigo-600'
                              : 'text-app-text group-hover:text-emerald-400'
                          )}
                        >
                          {sec.label}
                        </span>
                      </div>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 text-[11px] font-semibold',
                          isRetro ? 'font-mono text-indigo-700 dark:text-indigo-400' : 'text-emerald-400'
                        )}
                      >
                        <Eye className="w-3 h-3" /> Show
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Create Custom Section */}
          <form
            onSubmit={handleCreateCustom}
            className={cn(
              'space-y-2 pt-2',
              isRetro ? 'border-t-2 border-slate-900/40 dark:border-white/30' : 'border-t border-app-border'
            )}
          >
            <label
              className={cn(
                'text-xs font-semibold flex items-center gap-1',
                isRetro ? 'font-mono uppercase text-[#0F172A] dark:text-[#F8FAFC] text-[11px]' : 'text-app-muted'
              )}
            >
              <FolderPlus className="w-3.5 h-3.5 text-indigo-500" /> Create Custom Section
            </label>
            <div className="space-y-2">
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g. Open Source, Volunteering, Patents, Languages"
                className={inputClasses}
              />
              <Button
                type="submit"
                variant={isRetro ? 'retro-indigo' : 'primary'}
                size="sm"
                className="w-full"
                disabled={!customTitle.trim()}
                leftIcon={<Plus className="w-3.5 h-3.5" />}
              >
                Create Section
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
