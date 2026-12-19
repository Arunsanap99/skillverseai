import React from 'react';
import { RotateCcw, Sparkles, XCircle } from 'lucide-react';

/**
 * Reusable 96x100px three-card loader for Flashcard AI generation.
 * Pure React + CSS keyframes; no external animation libraries, glow, or particles.
 */
export function FlashcardGenerationLoader({
  topic = 'Flashcards',
  stage = 'Analyzing topic & source context…',
  error = '',
  onCancel,
  onRetry,
}) {
  const isError = Boolean(error);

  return (
    <div
      className="w-full py-8 px-6 rounded-2xl border border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#11182B] flex flex-col items-center justify-center text-center select-none"
      role="status"
      aria-live="polite"
      data-testid="flashcard-generation-loader"
    >
      <style>{`
        @keyframes sv-fc-rear-left {
          0%, 100% { transform: translate(-6px, 4px) rotate(-5deg); }
          50% { transform: translate(-15px, 2px) rotate(-11deg); }
        }
        @keyframes sv-fc-rear-right {
          0%, 100% { transform: translate(6px, 2px) rotate(5deg); }
          50% { transform: translate(15px, 0px) rotate(11deg); }
        }
        @keyframes sv-fc-front-lift {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        .sv-fc-left-anim { animation: sv-fc-rear-left 3.4s ease-in-out infinite; }
        .sv-fc-right-anim { animation: sv-fc-rear-right 3.4s ease-in-out infinite; }
        .sv-fc-front-anim { animation: sv-fc-front-lift 3.4s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .sv-fc-left-anim,
          .sv-fc-right-anim,
          .sv-fc-front-anim {
            animation: none !important;
          }
        }
      `}</style>

      {/* 96x100px Logo with three 58x76px overlapping flashcards (9px rounded corners) */}
      <div
        className="relative w-[96px] h-[100px] mb-3.5 flex items-center justify-center shrink-0"
        aria-hidden="true"
        data-testid="flashcard-loader-logo"
      >
        {/* Rear Left Card (Dark Violet) */}
        <div
          className={`absolute w-[58px] h-[76px] rounded-[9px] bg-[#DDD6FE] dark:bg-[#28213F] border border-[#C4B5FD] dark:border-[#3D3163] ${
            !isError ? 'sv-fc-left-anim' : ''
          }`}
        />

        {/* Rear Right Card (Medium Violet) */}
        <div
          className={`absolute w-[58px] h-[76px] rounded-[9px] bg-[#C4B5FD] dark:bg-[#4C3596] border border-[#A78BFA] dark:border-[#6D4AFF]/60 ${
            !isError ? 'sv-fc-right-anim' : ''
          }`}
        />

        {/* Front Card (Light Purple / SkillVerse Violet) */}
        <div
          className={`relative w-[58px] h-[76px] rounded-[9px] ${
            isError
              ? 'bg-rose-100 dark:bg-rose-950/60 border border-rose-400'
              : 'bg-[#EDE9FE] dark:bg-[#6D4AFF] border border-[#A78BFA] dark:border-[#B6A3FF]/70'
          } flex flex-col items-center justify-center gap-2 px-2.5 ${!isError ? 'sv-fc-front-anim' : ''}`}
        >
          <Sparkles className={`w-4 h-4 ${isError ? 'text-rose-500' : 'text-[#6D4AFF] dark:text-[#F5F3FF]'}`} />
          <div className="w-full space-y-1.5">
            <span className={`block h-1 w-full rounded-full ${isError ? 'bg-rose-400/70' : 'bg-[#6D4AFF]/70 dark:bg-[#E9E2FF]'}`} />
            <span className={`block h-1 w-4/5 mx-auto rounded-full ${isError ? 'bg-rose-300/70' : 'bg-[#8B5CF6]/55 dark:bg-[#C4B5FD]'}`} />
          </div>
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

export default FlashcardGenerationLoader;
