import React from 'react';
import { ArrowLeft, Check } from 'lucide-react';

const FLOW_STEPS = [
  { id: 1, label: 'Configuration' },
  { id: 2, label: 'Interviewer' },
  { id: 3, label: 'System check' },
];

/**
 * Shared setup top navigation header with crisp 3-step stepper across
 * interview configuration, interviewer selection, and system check.
 */
export const InterviewFlowHeader = ({
  currentStep = 1,
  onBack,
  backLabel = 'Back',
  badgeLabel = 'AI Mock Interview',
  showRightBadge = true,
  hideBackButton = false,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#DCE3EE] dark:border-[#303C50]">
      {!hideBackButton ? (
        <button
          type="button"
          onClick={onBack}
          className="group inline-flex items-center gap-2 min-h-[44px] sm:min-h-[38px] px-3.5 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] text-xs sm:text-[13px] font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-[#222E45] hover:border-[#5064F5]/50 dark:hover:border-[#809AFF]/50 transition-colors duration-150 cursor-pointer shadow-2xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5] shrink-0"
        >
          <ArrowLeft
            className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-0.5 motion-reduce:transform-none"
            aria-hidden="true"
          />
          <span>{backLabel}</span>
        </button>
      ) : (
        <div className="hidden lg:block w-36 shrink-0" aria-hidden="true" />
      )}

      {/* 3-Step Flow Stepper */}
      <nav
        aria-label="Interview setup progress"
        className="order-3 lg:order-2 w-full lg:w-auto flex items-center justify-center py-0.5 min-w-0"
      >
        <ol className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-3 min-w-0 max-w-full">
          {FLOW_STEPS.map((step, idx) => {
            const isCompleted = currentStep > step.id;
            const isCurrent = currentStep === step.id;
            return (
              <React.Fragment key={step.id}>
                <li className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <span
                    className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full text-[10px] sm:text-[11px] font-bold flex items-center justify-center border transition-colors tabular-nums ${
                      isCompleted
                        ? 'bg-[#EAF0FF] dark:bg-[#202D4B] border-[#5064F5]/45 dark:border-[#809AFF]/45 text-[#5064F5] dark:text-[#809AFF]'
                        : isCurrent
                        ? 'bg-[#5064F5] border-[#5064F5] text-white shadow-2xs'
                        : 'bg-white dark:bg-[#161D2E] border-[#DCE3EE] dark:border-[#303C50] text-[#64748B] dark:text-[#A8B5CA]'
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.5]" aria-hidden="true" />
                    ) : (
                      step.id
                    )}
                  </span>
                  <span
                    className={`text-[11px] sm:text-[13px] whitespace-nowrap ${
                      isCurrent
                        ? 'font-semibold text-[#5064F5] dark:text-[#809AFF]'
                        : isCompleted
                        ? 'font-medium text-[#0F172A] dark:text-[#F8FAFC]'
                        : 'font-medium text-[#64748B] dark:text-[#A8B5CA]'
                    }`}
                  >
                    {step.label}
                  </span>
                </li>
                {idx < FLOW_STEPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`h-px w-3 sm:w-10 lg:w-12 shrink-0 transition-colors ${
                      currentStep > step.id
                        ? 'bg-[#5064F5]/65 dark:bg-[#809AFF]/55'
                        : 'bg-[#DCE3EE] dark:bg-[#303C50]'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </ol>
      </nav>

      {/* Right Context Badge / Spacer for Centered Stepper */}
      {showRightBadge ? (
        <div className="order-2 lg:order-3 hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border border-blue-200/80 dark:border-[#809AFF]/30 bg-blue-50/70 dark:bg-[#202D4B] text-[#5064F5] dark:text-[#809AFF] shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-[#5064F5] dark:bg-[#809AFF]" aria-hidden="true" />
          <span>{badgeLabel}</span>
        </div>
      ) : (
        <div className="order-2 lg:order-3 hidden lg:block w-36 shrink-0" aria-hidden="true" />
      )}
    </div>
  );
};

export default InterviewFlowHeader;
