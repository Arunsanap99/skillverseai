import React, { useMemo } from 'react';
import { CheckCircle2, Circle, Layers, RotateCcw, X, XCircle } from 'lucide-react';
import { GlobalLoader } from '../common/GlobalLoader';

const PIPELINE_STEPS = [
  { id: 'researching', label: 'Researching', stages: ['queued', 'preparing_source'] },
  { id: 'planning', label: 'Planning Chapters', stages: ['generating_plan'] },
  { id: 'scripting', label: 'Writing Script', stages: ['planning_scenes'] },
  { id: 'voice', label: 'Generating Voice', stages: ['generating_narration'] },
  { id: 'visuals', label: 'Creating Visuals', stages: ['rendering_animations'] },
  { id: 'rendering', label: 'Rendering Video', stages: ['composing_video'] },
  { id: 'ready', label: 'Ready', stages: ['validating_output', 'ready'] },
];

const STAGE_LABELS = {
  queued: 'Queued in generation pipeline',
  preparing_source: 'Researching verified topic & academic sources',
  generating_plan: 'Planning curriculum & chapter outline',
  planning_scenes: 'Writing teacher script & storyboard scenes',
  generating_narration: 'Generating natural AI teacher narration',
  rendering_animations: 'Creating progressive blackboard visuals',
  composing_video: 'Rendering synchronized MP4 video',
  validating_output: 'Validating audio, captions & video output',
  processing: 'Processing video lesson',
  failed: 'Video generation failed',
  cancelled: 'Video generation cancelled',
};

function resolveActiveStepIndex(stage, status) {
  const key = String(stage || status || 'queued').toLowerCase();
  const idx = PIPELINE_STEPS.findIndex((s) => s.stages.includes(key));
  return idx >= 0 ? idx : 0;
}

function computeReliableEta(job, progress) {
  if (!job?.startedAt || progress < 10 || progress >= 99) return '';
  const elapsedMs = Date.now() - new Date(job.startedAt).getTime();
  if (!Number.isFinite(elapsedMs) || elapsedMs < 3000) return '';
  const totalEstMs = (elapsedMs / progress) * 100;
  const remSec = Math.max(2, Math.round((totalEstMs - elapsedMs) / 1000));
  if (remSec > 600) return '';
  return remSec >= 60 ? `~${Math.ceil(remSec / 60)}m left` : `~${remSec}s left`;
}

export function VideoGenerationLoader({
  job,
  onCancel,
  onRetry,
  onDismiss,
  onContinueBackground,
  className = '',
}) {
  const status = String(job?.status || 'processing').toLowerCase();
  const stage = String(job?.stage || status).toLowerCase();
  const isFailed = status === 'failed';
  const isCancelled = status === 'cancelled';
  const isTerminal = isFailed || isCancelled;
  const progress = Math.min(100, Math.max(0, Number(job?.progress ?? 0)));
  const activeStepIdx = resolveActiveStepIndex(stage, status);
  const stageText = STAGE_LABELS[stage] || stage.replace(/_/g, ' ');
  const heading = job?.lessonTitle || (isFailed ? 'Generation Failed' : isCancelled ? 'Generation Cancelled' : 'Generating AI Lesson');
  const errorDetail = job?.error || job?.errorMessage || '';
  const etaText = useMemo(() => (isTerminal ? '' : computeReliableEta(job, progress)), [job, progress, isTerminal]);
  const chapters = Array.isArray(job?.chapters) ? job.chapters.slice(0, 5) : [];

  return (
    <div
      className={`w-full min-h-[260px] max-h-[54vh] rounded-xl bg-gradient-to-br from-[#F8F7FF] via-white to-[#F3F0FF] dark:from-[#16122E] dark:via-[#11182B] dark:to-[#0E1424] border border-[#6D4AFF]/30 flex flex-col justify-between p-4 sm:p-5 select-none overflow-y-auto ${className}`}
      role="status"
      aria-live="polite"
      data-testid="video-generation-loader"
      data-status={status}
    >
      {/* Top: 56px Animated SkillVerseLoader + Topic + Progress */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {!isTerminal ? (
            <GlobalLoader variant="ai" showMessage={false} className="!py-0 shrink-0" />
          ) : (
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${isFailed ? 'bg-rose-500/15 text-rose-500' : 'bg-slate-500/15 text-slate-400'}`}>
              <XCircle className="w-7 h-7" />
            </div>
          )}
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-[#111827] dark:text-white truncate">{heading}</h3>
            <p className={`text-xs mt-0.5 truncate ${isFailed ? 'text-rose-500' : 'text-[#6B7280] dark:text-[#A5B4FC]'}`}>
              {isFailed && errorDetail ? errorDetail : stageText}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-xs font-bold">
          {etaText && (
            <span className="px-2 py-0.5 rounded-md bg-[#6D4AFF]/10 text-[#6D4AFF] dark:text-[#C4B5FD] text-[11px]">
              {etaText}
            </span>
          )}
          <span className="px-2.5 py-0.5 rounded-full bg-[#6D4AFF]/15 text-[#6D4AFF] dark:text-[#C4B5FD] tabular-nums">
            {progress}%
          </span>
        </div>
      </div>

      {/* Animated Progress Bar */}
      <div className="w-full h-1.5 rounded-full bg-[#E6E8F5] dark:bg-[#1E293B] overflow-hidden my-2.5">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            isFailed ? 'bg-rose-500' : 'bg-gradient-to-r from-[#6D4AFF] via-[#8B5CF6] to-[#14B8A6]'
          }`}
          style={{ width: `${Math.max(4, progress)}%` }}
        />
      </div>

      {/* 7-Stage Visual Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5 my-1">
        {PIPELINE_STEPS.map((st, idx) => {
          const isDone = !isTerminal && (idx < activeStepIdx || progress >= 100);
          const isCurrent = !isTerminal && idx === activeStepIdx && progress < 100;
          return (
            <div
              key={st.id}
              className={`px-2 py-1.5 rounded-lg border text-[10.5px] font-semibold flex items-center gap-1.5 transition-colors ${
                isDone
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : isCurrent
                    ? 'border-[#6D4AFF] bg-[#6D4AFF]/15 text-[#6D4AFF] dark:text-white animate-pulse'
                    : 'border-[#E6E8F5] dark:border-[#24324E] bg-white/50 dark:bg-[#0F172A]/40 text-[#94A3B8]'
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              ) : (
                <Circle className={`w-3 h-3 shrink-0 ${isCurrent ? 'text-[#6D4AFF] fill-[#6D4AFF]/40' : ''}`} />
              )}
              <span className="truncate">{st.label}</span>
            </div>
          );
        })}
      </div>

      {/* Dynamic Chapter Preview Chips */}
      {chapters.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 mt-2">
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#6B7280] dark:text-[#94A3B8]">
            <Layers className="w-3 h-3" /> Chapters:
          </span>
          {chapters.map((ch, i) => (
            <span
              key={i}
              className="px-2 py-0.5 rounded-md bg-white/80 dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#24324E] text-[10px] text-[#374151] dark:text-[#CBD5E1] truncate max-w-[165px]"
            >
              {i + 1}. {ch}
            </span>
          ))}
        </div>
      )}

      {/* Action Controls: Cancel, Continue in Background, Retry */}
      <div className="flex flex-wrap items-center justify-end gap-2 pt-2.5 mt-2 border-t border-[#E6E8F5]/80 dark:border-[#24324E]">
        {!isTerminal && onContinueBackground && (
          <button
            type="button"
            onClick={onContinueBackground}
            className="px-3 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#303C50] bg-white dark:bg-[#161E32] text-xs font-semibold text-[#111827] dark:text-white hover:border-[#6D4AFF] cursor-pointer"
          >
            Continue in Background
          </button>
        )}
        {!isTerminal && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-500/40 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" /> Cancel
          </button>
        )}
        {isTerminal && onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="px-3.5 py-1.5 rounded-lg bg-[#6D4AFF] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Retry
          </button>
        )}
        {isTerminal && onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="px-3 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#303C50] text-xs font-semibold text-[#6B7280] dark:text-[#CBD5E1] cursor-pointer"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}

export default VideoGenerationLoader;
