import React from 'react';
import { ClipboardCheck, RotateCcw, XCircle } from 'lucide-react';

export const QUIZ_GENERATION_STAGES = [
  { id: 'topic_analysis', label: 'Topic Analysis' },
  { id: 'concept_selection', label: 'Concept Selection' },
  { id: 'question_generation', label: 'Question Generation' },
  { id: 'answer_verification', label: 'Answer Verification' },
  { id: 'quiz_preparation', label: 'Quiz Preparation' },
];

/**
 * Branded compact violet circular loader with centered clipboard icon,
 * 4-second orbital rotation, and three sequentially highlighted checklist rows.
 */
export function QuizGenerationLoader({
  topic = 'Quiz',
  stageId = 'topic_analysis',
  stageDetail = '',
  error = '',
  onCancel,
  onRetry,
}) {
  const isError = Boolean(error);
  const stageIdx = Math.max(0, QUIZ_GENERATION_STAGES.findIndex((s) => s.id === stageId));
  const activeStageLabel = QUIZ_GENERATION_STAGES[stageIdx]?.label || 'Topic Analysis';

  return (
    <div
      className="w-full py-7 px-6 rounded-2xl border border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#11182B] flex flex-col items-center justify-center text-center select-none"
      role="status"
      aria-live="polite"
      data-testid="quiz-generation-loader"
    >
      <style>{`
        @keyframes sv-qz-orbit {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes sv-qz-row-pulse {
          0%, 100% { opacity: 0.48; background-color: transparent; }
          35% { opacity: 1; background-color: rgba(109, 74, 255, 0.12); }
        }
        .sv-qz-orbit-anim {
          animation: sv-qz-orbit 4s linear infinite;
          transform-origin: 34px 34px;
        }
        .sv-qz-row-1 { animation: sv-qz-row-pulse 2.7s ease-in-out infinite 0s; }
        .sv-qz-row-2 { animation: sv-qz-row-pulse 2.7s ease-in-out infinite 0.9s; }
        .sv-qz-row-3 { animation: sv-qz-row-pulse 2.7s ease-in-out infinite 1.8s; }
        @media (prefers-reduced-motion: reduce) {
          .sv-qz-orbit-anim,
          .sv-qz-row-1,
          .sv-qz-row-2,
          .sv-qz-row-3 {
            animation: none !important;
          }
        }
      `}</style>

      {/* Compact Violet Circular Loader + Centered Clipboard Icon */}
      <div className="relative w-[68px] h-[68px] flex items-center justify-center mb-3 shrink-0">
        <svg
          width="68"
          height="68"
          viewBox="0 0 68 68"
          className={`w-[68px] h-[68px] ${!isError ? 'sv-qz-orbit-anim' : ''}`}
          aria-hidden="true"
        >
          <circle
            cx="34"
            cy="34"
            r="32"
            fill="none"
            className="stroke-[#DDD6FE] dark:stroke-[#2D2847]"
            strokeWidth="2"
          />
          <circle
            cx="34"
            cy="34"
            r="32"
            fill="none"
            stroke={isError ? '#FB7185' : '#A28BFA'}
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="58 144"
          />
        </svg>

        <div className="absolute w-[50px] h-[50px] rounded-full bg-[#EDE9FE] dark:bg-[#28213F] flex items-center justify-center">
          <ClipboardCheck className={`w-5 h-5 ${isError ? 'text-rose-500' : 'text-[#6D4AFF] dark:text-[#B6A3FF]'}`} />
        </div>
      </div>

      {/* Three Sequentially Animated Checklist Rows */}
      <div className="w-48 space-y-1 mb-3" aria-hidden="true">
        {['sv-qz-row-1', 'sv-qz-row-2', 'sv-qz-row-3'].map((cls, i) => (
          <div
            key={cls}
            className={`flex items-center gap-2 px-2 py-1 rounded-md border border-[#E6E8F5] dark:border-[#24324E] ${
              !isError ? cls : ''
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-sm bg-[#6D4AFF]/70 dark:bg-[#A28BFA] shrink-0" />
            <span className={`h-1.5 rounded-full bg-[#CBD5E1] dark:bg-[#334155] ${i === 0 ? 'w-28' : i === 1 ? 'w-24' : 'w-20'}`} />
          </div>
        ))}
      </div>

      <h4 className="text-sm font-bold text-[#111827] dark:text-[#F8F7FF] max-w-md truncate">
        {isError ? 'Quiz Generation Failed' : `Preparing Quiz: ${topic || 'Assessment'}`}
      </h4>
      <p className={`text-xs mt-1 max-w-md ${isError ? 'text-rose-600 dark:text-rose-400' : 'text-[#6B7280] dark:text-[#9DA8BF]'}`}>
        {isError ? error : stageDetail || activeStageLabel}
      </p>

      {/* Stage Pills */}
      {!isError && (
        <div className="flex flex-wrap items-center justify-center gap-1 mt-2.5">
          {QUIZ_GENERATION_STAGES.map((st, idx) => {
            const done = idx < stageIdx;
            const active = idx === stageIdx;
            return (
              <span
                key={st.id}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                  active
                    ? 'bg-[#6D4AFF] text-white'
                    : done
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : 'bg-[#EDE9FE]/60 dark:bg-[#161E32] text-[#6B7280] dark:text-[#94A3B8]'
                }`}
              >
                {st.label}
              </span>
            );
          })}
        </div>
      )}

      <div className="flex items-center gap-2 mt-4">
        {!isError && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-white dark:bg-[#161E32] text-xs font-semibold text-[#374151] dark:text-[#CBD5E1] hover:text-rose-500 cursor-pointer"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
        )}
        {isError && onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#6D4AFF] text-white text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default QuizGenerationLoader;
