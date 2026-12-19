import React from 'react';
import { RotateCcw, XCircle } from 'lucide-react';

/**
 * Minimal animated stacked-card loader for Flashcard AI generation.
 * Uses lightweight CSS keyframes with reduced-motion, cancellation, and retry support.
 */
export function StackedCardLoader({
  topic = 'Flashcards',
  stage = 'Analyzing topic & source context…',
  error = '',
  onCancel,
  onRetry,
}) {
  const isError = Boolean(error);

  return (
    <div
      className="w-full py-10 px-6 rounded-2xl border border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#11182B] flex flex-col items-center justify-center text-center select-none"
      role="status"
      aria-live="polite"
      data-testid="stacked-card-loader"
    >
      <style>{`
        @keyframes sv-card-back {
          0%, 100% { transform: translate(-8px, 6px) rotate(-6deg); }
          50% { transform: translate(-4px, 3px) rotate(-3deg); }
        }
        @keyframes sv-card-mid {
          0%, 100% { transform: translate(6px, 3px) rotate(4deg); }
          50% { transform: translate(2px, 1px) rotate(2deg); }
        }
        @keyframes sv-card-front {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-5px); }
        }
        .sv-stack-back { animation: sv-card-back 2.2s ease-in-out infinite; }
        .sv-stack-mid { animation: sv-card-mid 2.2s ease-in-out infinite; }
        .sv-stack-front { animation: sv-card-front 2.2s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .sv-stack-back, .sv-stack-mid, .sv-stack-front { animation: none !important; }
        }
      `}</style>

      {/* Stacked Card Symbol */}
      <div className="relative w-16 h-20 mb-4 flex items-center justify-center" aria-hidden="true">
        <div
          className={`absolute w-12 h-16 rounded-xl border border-[#DDD6FE] dark:border-[#312C4C] bg-[#EDE9FE] dark:bg-[#1E243B] ${
            !isError ? 'sv-stack-back' : ''
          }`}
        />
        <div
          className={`absolute w-12 h-16 rounded-xl border border-[#C4B5FD] dark:border-[#4338CA]/60 bg-[#F5F3FF] dark:bg-[#232A45] ${
            !isError ? 'sv-stack-mid' : ''
          }`}
        />
        <div
          className={`relative w-12 h-16 rounded-xl border-2 ${
            isError
              ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/30'
              : 'border-[#6D4AFF] dark:border-[#A28BFA] bg-white dark:bg-[#28213F]'
          } flex flex-col items-center justify-center gap-1.5 px-2 ${!isError ? 'sv-stack-front' : ''}`}
        >
          <span className="w-6 h-1 rounded-full bg-[#6D4AFF]/70 dark:bg-[#A28BFA]" />
          <span className="w-4 h-1 rounded-full bg-[#C4B5FD] dark:bg-[#6D4AFF]/50" />
          <span className="w-5 h-1 rounded-full bg-[#DDD6FE] dark:bg-[#6D4AFF]/30" />
        </div>
      </div>

      <h4 className="text-sm font-bold text-[#111827] dark:text-[#F8F7FF] max-w-md truncate">
        {isError ? 'Flashcard Generation Failed' : `Building Deck: ${topic || 'Active Recall'}`}
      </h4>
      <p className={`text-xs mt-1 max-w-md ${isError ? 'text-rose-600 dark:text-rose-400' : 'text-[#6B7280] dark:text-[#9DA8BF]'}`}>
        {isError ? error : stage}
      </p>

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

export default StackedCardLoader;
