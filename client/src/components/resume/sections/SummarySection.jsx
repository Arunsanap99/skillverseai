import React, { useRef } from 'react';
import { FileText, Bold, Italic, Underline } from 'lucide-react';
import { SectionContainer } from './SectionContainer';
import { useResumeStore } from '../../../stores/useResumeStore';
import {
  getEditorTextareaClasses,
  getEditorLabelClasses,
} from '../../../utils/resumeEditorStyles';
import { wrapTextareaSelection } from '../../../utils/resumeRichText';
import { cn } from '../../../utils/cn';

export const SummarySection = ({ onMoveUp, onMoveDown }) => {
  const { resume, updateSummary, toggleSectionVisibility } = useResumeStore();
  const editorStyle = useResumeStore((state) => state.editorStyle) || 'smooth';
  const isRetro = editorStyle === 'retro';
  const textareaRef = useRef(null);

  const summary = resume.summary || '';
  const isVisible = resume.sectionVisibility?.summary ?? true;

  const wordCount = summary.trim() ? summary.trim().split(/\s+/).length : 0;
  const textareaClasses = getEditorTextareaClasses(isRetro, 'min-h-[260px]');
  const labelClasses = getEditorLabelClasses(isRetro);

  const applyFormat = (marker) => {
    wrapTextareaSelection(textareaRef.current, summary, marker, updateSummary);
  };

  return (
    <SectionContainer
      id="summary"
      title="Professional Summary"
      subtitle="Brief, high-impact summary tailored for your target engineering role."
      icon={FileText}
      isVisible={isVisible}
      onToggleVisibility={() => toggleSectionVisibility('summary')}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
    >
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <label className={cn(labelClasses, 'mb-0')}>
            Professional Pitch / Executive Summary
          </label>
          <span
            className={cn(
              'font-mono font-medium',
              isRetro
                ? 'text-[10px] border border-slate-900 bg-amber-200 text-slate-900 px-1.5 py-0.5 shadow-[1px_1px_0px_0px_#0f172a]'
                : 'text-[11px] text-slate-400'
            )}
          >
            {wordCount} words{' '}
            {wordCount >= 40 && (
              <span className={isRetro ? 'font-bold text-slate-950 ml-1' : 'text-emerald-500 ml-1'}>
                ✓ Good length
              </span>
            )}
          </span>
        </div>

        {/* Rich Text Formatting Toolbar: Bold / Italic / Underline */}
        <div className="flex items-center gap-1 p-1 rounded-lg border border-slate-200 dark:border-[#26334A] bg-slate-50/70 dark:bg-[#0B1222] w-fit">
          <button
            type="button"
            onClick={() => applyFormat('**')}
            title="Bold selected text (**text**)"
            className="w-7 h-7 rounded-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-[#1B2436] hover:text-indigo-600 transition-colors cursor-pointer"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => applyFormat('*')}
            title="Italic selected text (*text*)"
            className="w-7 h-7 rounded-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-[#1B2436] hover:text-indigo-600 transition-colors cursor-pointer"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => applyFormat('__')}
            title="Underline selected text (__text__)"
            className="w-7 h-7 rounded-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-[#1B2436] hover:text-indigo-600 transition-colors cursor-pointer"
          >
            <Underline className="w-3.5 h-3.5" />
          </button>
        </div>

        <textarea
          ref={textareaRef}
          rows={10}
          value={summary}
          onChange={(e) => updateSummary(e.target.value)}
          placeholder="e.g. Results-driven Software Engineer with hands-on experience architecting scalable distributed web applications and high-throughput APIs. Proven track record in performance optimization, responsive design, and production delivery..."
          className={textareaClasses}
        />
      </div>
    </SectionContainer>
  );
};
