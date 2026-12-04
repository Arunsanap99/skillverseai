import React, { useState } from 'react';
import {
  FolderPlus,
  Plus,
  Trash2,
  ChevronDown,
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

export const CustomSectionItem = ({ section, onMoveUp, onMoveDown }) => {
  const {
    resume,
    updateCustomSectionTitle,
    deleteCustomSection,
    addCustomSectionItem,
    updateCustomSectionItem,
    deleteCustomSectionItem,
    toggleSectionVisibility,
  } = useResumeStore();

  const editorStyle = useResumeStore((state) => state.editorStyle) || 'smooth';
  const isRetro = editorStyle === 'retro';

  const isVisible = resume.sectionVisibility?.[section.id] ?? true;
  const items = section.items || [];
  const [expandedIds, setExpandedIds] = useState(() => items.map((i) => i.id));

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
      id={section.id}
      title={section.title || 'Custom Section'}
      subtitle="Additional custom section entries"
      icon={FolderPlus}
      count={items.length}
      isVisible={isVisible}
      onToggleVisibility={() => toggleSectionVisibility(section.id)}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
      onDeleteCustom={() => deleteCustomSection(section.id)}
      defaultExpanded={true}
    >
      <div className="space-y-3.5">
        {/* Editable Section Header Name */}
        <div className="space-y-1">
          <label className={labelClasses}>
            Section Title
          </label>
          <input
            type="text"
            value={section.title || ''}
            onChange={(e) => updateCustomSectionTitle(section.id, e.target.value)}
            placeholder="e.g. Volunteer Work, Patents, Speaking Engagements"
            className={inputClasses}
          />
        </div>

        {/* Section Items */}
        {items.map((item, index) => {
          const isItemOpen = expandedIds.includes(item.id);
          return (
            <div
              key={item.id}
              className={getEditorItemCardClasses(isRetro)}
            >
              <div
                onClick={() => toggleExpand(item.id)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  collapseItem(item.id);
                }}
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
                    {item.title || `Entry #${index + 1}`}
                  </span>
                  <span className={cn('text-[11px] block truncate mt-0.5', isRetro ? 'font-mono text-slate-500' : 'text-slate-500 dark:text-[#B4BFD6]')}>
                    {[item.subtitle, item.date].filter(Boolean).join(' • ') || 'Click to edit details'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => deleteCustomSectionItem(section.id, item.id)}
                    className={cn(
                      'p-1.5 rounded-lg transition-colors cursor-pointer',
                      isRetro
                        ? 'border border-slate-900 bg-white dark:bg-slate-800 text-rose-600 shadow-[1px_1px_0px_0px_#0f172a] hover:bg-rose-50'
                        : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10'
                    )}
                    title="Delete item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <div
                    onClick={() => toggleExpand(item.id)}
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
                        Title / Name <span className="text-indigo-500 font-bold">*</span>
                      </label>
                      <input
                        type="text"
                        value={item.title || ''}
                        onChange={(e) =>
                          updateCustomSectionItem(section.id, item.id, { title: e.target.value })
                        }
                        placeholder="e.g. US Patent #1098231 / Lead Organizer"
                        className={inputClasses}
                      />
                    </div>

                    <div>
                      <label className={labelClasses}>
                        Organization / Subtitle
                      </label>
                      <input
                        type="text"
                        value={item.subtitle || ''}
                        onChange={(e) =>
                          updateCustomSectionItem(section.id, item.id, { subtitle: e.target.value })
                        }
                        placeholder="e.g. United States Patent Office / NGO"
                        className={inputClasses}
                      />
                    </div>

                    <div>
                      <label className={labelClasses}>
                        Date / Period
                      </label>
                      <input
                        type="text"
                        value={item.date || ''}
                        onChange={(e) =>
                          updateCustomSectionItem(section.id, item.id, { date: e.target.value })
                        }
                        placeholder="e.g. 2024 - 2025"
                        className={inputClasses}
                      />
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <label className={labelClasses}>
                        Description / Details
                      </label>
                      <textarea
                        rows={2}
                        value={item.description || ''}
                        onChange={(e) =>
                          updateCustomSectionItem(section.id, item.id, { description: e.target.value })
                        }
                        placeholder="Describe your contributions, key responsibilities, or impact..."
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
          onClick={() => addCustomSectionItem(section.id)}
          variant={isRetro ? 'retro-indigo' : 'secondary'}
          size="sm"
          className="w-full"
          leftIcon={<Plus className="w-3.5 h-3.5" />}
        >
          Add Custom Entry
        </Button>
      </div>
    </SectionContainer>
  );
};
