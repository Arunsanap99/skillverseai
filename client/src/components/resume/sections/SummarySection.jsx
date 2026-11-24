import React from 'react';
import { FileText } from 'lucide-react';
import { SectionContainer } from './SectionContainer';
import { useResumeStore } from '../../../stores/useResumeStore';
import {
  getEditorTextareaClasses,
  getEditorLabelClasses,
} from '../../../utils/resumeEditorStyles';
import { cn } from '../../../utils/cn';

export const SummarySection = ({ onMoveUp, onMoveDown }) => {
  const { resume, updateSummary, toggleSectionVisibility } = useResumeStore();
  const editorStyle = useResumeStore((state) => state.editorStyle) || 'smooth';
  const isRetro = editorStyle === 'retro';

  const summary = resume.summary || '';
  const isVisible = resume.sectionVisibility?.summary ?? true;

  const wordCount = summary.trim() ? summary.trim().split(/\s+/).length : 0;
  const textareaClasses = getEditorTextareaClasses(isRetro);
  const labelClasses = getEditorLabelClasses(isRetro);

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
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs mb-1">
          <label className={labelClasses}>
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
            {wordCount} words {wordCount >= 40 && <span className={isRetro ? 'font-bold text-slate-950 ml-1' : 'text-emerald-500 ml-1'}>✓ Good length</span>}
          </span>
        </div>

        <textarea
          rows={4}
          value={summary}
          onChange={(e) => updateSummary(e.target.value)}
          placeholder="e.g. Results-driven Software Engineer with hands-on experience architecting scalable distributed web applications and high-throughput APIs. Proven track record in performance optimization, responsive design, and production delivery..."
          className={textareaClasses}
        />
      </div>
    </SectionContainer>
  );
};
