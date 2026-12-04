import React, { useState } from 'react';
import { Newspaper, Plus, Trash2, ChevronDown } from 'lucide-react';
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

export const PublicationsSection = ({ onMoveUp, onMoveDown }) => {
  const { resume, addPublication, updatePublication, deletePublication, toggleSectionVisibility } =
    useResumeStore();

  const editorStyle = useResumeStore((state) => state.editorStyle) || 'smooth';
  const isRetro = editorStyle === 'retro';

  const publications = resume.publications || [];
  const isVisible = resume.sectionVisibility?.publications ?? false;
  const [expandedIds, setExpandedIds] = useState(() => publications.map((p) => p.id));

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
      id="publications"
      title="Publications & Research"
      subtitle="Peer-reviewed papers, conference proceedings, patents, and whitepapers"
      icon={Newspaper}
      count={publications.length}
      isVisible={isVisible}
      onToggleVisibility={() => toggleSectionVisibility('publications')}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
      defaultExpanded={false}
    >
      <div className="space-y-3.5">
        {publications.map((pub, index) => {
          const isItemOpen = expandedIds.includes(pub.id);
          return (
            <div
              key={pub.id}
              className={getEditorItemCardClasses(isRetro)}
            >
              <div
                onClick={() => toggleExpand(pub.id)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  collapseItem(pub.id);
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
                    {pub.title || `Paper #${index + 1}`}
                  </span>
                  <span className={cn('text-[11px] block truncate mt-0.5', isRetro ? 'font-mono text-slate-500' : 'text-slate-500 dark:text-[#B4BFD6]')}>
                    {[pub.publisher, pub.date].filter(Boolean).join(' • ') || 'Click to edit details'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => deletePublication(pub.id)}
                    className={cn(
                      'p-1.5 rounded-lg transition-colors cursor-pointer',
                      isRetro
                        ? 'border border-slate-900 bg-white dark:bg-slate-800 text-rose-600 shadow-[1px_1px_0px_0px_#0f172a] hover:bg-rose-50'
                        : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10'
                    )}
                    title="Delete publication"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <div
                    onClick={() => toggleExpand(pub.id)}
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
                        Publication / Paper Title <span className="text-indigo-500 font-bold">*</span>
                      </label>
                      <input
                        type="text"
                        value={pub.title || ''}
                        onChange={(e) => updatePublication(pub.id, { title: e.target.value })}
                        placeholder="e.g. Distributed Consensus in High-Throughput Stream Processors"
                        className={inputClasses}
                      />
                    </div>

                    <div>
                      <label className={labelClasses}>
                        Journal / Conference / Publisher
                      </label>
                      <input
                        type="text"
                        value={pub.publisher || ''}
                        onChange={(e) => updatePublication(pub.id, { publisher: e.target.value })}
                        placeholder="e.g. IEEE Transactions on Cloud Computing / ACM"
                        className={inputClasses}
                      />
                    </div>

                    <div>
                      <label className={labelClasses}>
                        Publication Date
                      </label>
                      <input
                        type="text"
                        value={pub.date || ''}
                        onChange={(e) => updatePublication(pub.id, { date: e.target.value })}
                        placeholder="e.g. Nov 2024"
                        className={inputClasses}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className={labelClasses}>
                        Publication URL / DOI
                      </label>
                      <input
                        type="url"
                        value={pub.url || ''}
                        onChange={(e) => updatePublication(pub.id, { url: e.target.value })}
                        placeholder="https://doi.org/10.1145/..."
                        className={inputClasses}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className={labelClasses}>
                        Abstract / Key Findings
                      </label>
                      <textarea
                        rows={2}
                        value={pub.description || ''}
                        onChange={(e) => updatePublication(pub.id, { description: e.target.value })}
                        placeholder="e.g. Demonstrated 42% latency reduction in dense retrieval indexing..."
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
          onClick={() => addPublication()}
          variant={isRetro ? 'retro-indigo' : 'secondary'}
          size="sm"
          className="w-full"
          leftIcon={<Plus className="w-3.5 h-3.5" />}
        >
          Add Publication
        </Button>
      </div>
    </SectionContainer>
  );
};
