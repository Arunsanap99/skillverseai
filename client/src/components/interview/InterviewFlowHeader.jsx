import React from 'react';
import { ArrowLeft, Check } from 'lucide-react';

const FLOW_STEPS = [
  { step: 1, stage: 'configure', label: 'Configuration' },
  { step: 2, stage: 'device-check', label: 'Device Check' },
];

/**
 * Shared setup navigation and interactive 2-step progression bar
 * used across InterviewConfiguration and DeviceCheckModal.
 */
export const InterviewFlowHeader = ({
  currentStep = 1,
  onBack,
  backLabel = 'Back',
  onNavigateStage,
  onExit,
}) => {
  return (
    <div className="space-y-5">
      {/* Top Utility Row */}
      <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 py-1.5 px-2 -ml-2 rounded-lg hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-white/[0.05] transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{backLabel}</span>
        </button>

        <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
          AI Mock Interview
        </span>

        <button
          type="button"
          onClick={onExit}
          className="py-1.5 px-2 -mr-2 rounded-lg hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-white/[0.05] transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          Exit
        </button>
      </div>

      {/* Interactive Progress Stepper */}
      <nav aria-label="Interview setup steps" className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
        {FLOW_STEPS.map((item, idx) => {
          const isCompleted = item.step < currentStep;
          const isCurrent = item.step === currentStep;

          return (
            <React.Fragment key={item.stage}>
              {idx > 0 && (
                <span className="text-slate-300 dark:text-slate-700 select-none" aria-hidden="true">
                  /
                </span>
              )}

              {isCompleted && typeof onNavigateStage === 'function' ? (
                <button
                  type="button"
                  onClick={() => onNavigateStage(item.stage)}
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-emerald-700 dark:text-emerald-400 font-medium hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              ) : (
                <div
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold transition-colors ${
                    isCurrent
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-2xs'
                      : 'text-slate-500 dark:text-slate-400 font-medium'
                  }`}
                >
                  <span className="tabular-nums opacity-80">{item.step}.</span>
                  <span>{item.label}</span>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </nav>
    </div>
  );
};

export default InterviewFlowHeader;
