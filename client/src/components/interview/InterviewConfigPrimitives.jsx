import React, { useState, useRef, useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  Check,
  ChevronDown,
  Globe2,
  SlidersHorizontal,
  AlertCircle,
  ClipboardList,
  HelpCircle,
  BarChart3,
} from 'lucide-react';
import { InterviewFlowHeader } from './InterviewFlowHeader';

export const DURATION_PRESETS = [20, 30, 40, 60];
export const LANGUAGE_OPTIONS = ['English', 'Hindi', 'Marathi'];

export const DIFFICULTY_OPTIONS = [
  { value: 'Easy', hint: 'Fundamentals', bars: 1 },
  { value: 'Medium', hint: 'Practical & trade-offs', bars: 2 },
  { value: 'Difficult', hint: 'Deep architecture', bars: 3 },
];

export const normalizeDifficultyValue = (rawDifficulty = 'Medium') => {
  if (rawDifficulty === 'Basic') return 'Easy';
  if (rawDifficulty === 'Intermediate' || rawDifficulty === 'Mixed' || rawDifficulty === 'AI Mode') {
    return 'Medium';
  }
  if (rawDifficulty === 'Advanced') return 'Difficult';
  return ['Easy', 'Medium', 'Difficult'].includes(rawDifficulty) ? rawDifficulty : 'Medium';
};

export const normalizeDurationValue = (rawDuration = 40) => {
  const num = Number(rawDuration);
  if (Number.isNaN(num) || num <= 0) return 40;
  return Math.max(20, Math.min(120, Math.round(num)));
};

export const computeDynamicEstimate = ({
  durationMinutes = 40,
  codingEnabled = false,
  followUpsEnabled = true,
}) => {
  const validDuration = normalizeDurationValue(durationMinutes);
  const totalQuestions = Math.max(1, Math.round(validDuration / 2));
  const estimatedCoding = codingEnabled
    ? Math.max(1, Math.min(4, Math.floor(totalQuestions * 0.2)))
    : 0;
  const estimatedTheory = Math.max(1, totalQuestions - estimatedCoding);

  return {
    durationMinutes: validDuration,
    totalQuestions,
    estimatedTheory,
    estimatedCoding,
    followUpsEnabled: Boolean(followUpsEnabled),
  };
};

/**
 * Unified compact shell for all 5 AI Mock Interview Configuration pages.
 * Balanced ~70%/30% desktop proportions with minimal vertical scroll.
 */
export const InterviewConfigShell = ({
  title,
  subtitle,
  trackBadge,
  backLabel = 'Back',
  onBack,
  banner = null,
  leftColumn,
  overviewCard,
  mobileStickyAction,
}) => {
  useEffect(() => {
    document.body.setAttribute('data-interview-sticky-bar', 'true');
    return () => {
      document.body.removeAttribute('data-interview-sticky-bar');
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="w-full min-h-[calc(100vh-4rem)] bg-[#F5F7FB] dark:bg-[#0E1422] text-slate-900 dark:text-[#F4F6FC] transition-colors duration-150">
        <div className="w-full max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-3 sm:pt-4 pb-24 md:pb-8 space-y-3.5 sm:space-y-4">
          <InterviewFlowHeader
            currentStep={1}
            backLabel={backLabel}
            onBack={onBack}
            badgeLabel={trackBadge || 'AI Mock Interview'}
          />

          {/* Compact Page Heading Row */}
          <header className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4">
            <h1 className="text-[20px] sm:text-[24px] font-bold tracking-[-0.02em] text-slate-900 dark:text-[#F4F6FC] leading-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs sm:text-[13px] text-slate-600 dark:text-[#B4BFD6] leading-snug">
                {subtitle}
              </p>
            )}
          </header>

          {banner}

          {/* Balanced Two-Column Layout: ~70% Config / ~30% Sticky Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_316px] xl:grid-cols-[minmax(0,7fr)_minmax(320px,3fr)] gap-4 lg:gap-5 items-start">
            <div className="min-w-0 space-y-3 sm:space-y-3.5">{leftColumn}</div>
            <div className="min-w-0 lg:sticky lg:top-20">{overviewCard}</div>
          </div>
        </div>

        {mobileStickyAction}
      </div>
    </MotionConfig>
  );
};

/**
 * Reusable Compact Numbered Section Card
 */
export const ConfigSectionCard = ({
  step = '01',
  title,
  subtitle,
  rightSlot = null,
  ariaLabelledBy,
  children,
  className = '',
}) => {
  const headingId =
    ariaLabelledBy || `section-${String(title || step).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <section
      aria-labelledby={headingId}
      className={`rounded-2xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#151C2C] p-3.5 sm:p-4 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
          <span
            aria-hidden="true"
            className="w-6 h-6 rounded-full bg-blue-50 dark:bg-[#5064F5]/20 border border-blue-200/90 dark:border-[#6685FF]/40 text-blue-600 dark:text-[#6685FF] text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums"
          >
            {step}
          </span>
          <div className="min-w-0 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h2
              id={headingId}
              className="text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-[#F4F6FC] leading-snug"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-[#B4BFD6] leading-snug">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {rightSlot && <div className="shrink-0 max-w-full">{rightSlot}</div>}
      </div>
      {children}
    </section>
  );
};

const DifficultyBars = ({ level = 2, active = false }) => (
  <span className="inline-flex items-end gap-[2px] h-3.5 shrink-0" aria-hidden="true">
    {[1, 2, 3].map((bar) => (
      <span
        key={bar}
        className={`w-[3px] rounded-full transition-colors ${
          bar === 1 ? 'h-1.5' : bar === 2 ? 'h-2.5' : 'h-3.5'
        } ${
          bar <= level
            ? active
              ? 'bg-blue-600 dark:bg-[#748BFF]'
              : 'bg-slate-400 dark:bg-[#B4BFD6]'
            : 'bg-slate-200 dark:bg-[#34435E]'
        }`}
      />
    ))}
  </span>
);

/**
 * Standardized Compact Difficulty Selector
 */
export const DifficultySelector = ({
  value = 'Medium',
  onChange,
  stepNumber = '03',
  compact = false,
}) => {
  const activeDiff = normalizeDifficultyValue(value);

  const inner = (
    <div
      role="radiogroup"
      aria-label="Difficulty Level"
      className="grid grid-cols-3 gap-2"
    >
      {DIFFICULTY_OPTIONS.map((opt) => {
        const isSelected = activeDiff === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onChange && onChange(opt.value)}
            className={`group relative text-left min-h-[44px] px-3 py-2 rounded-xl border transition-all duration-150 motion-reduce:transition-none cursor-pointer flex items-center justify-between gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-[#6685FF] ${
              isSelected
                ? 'border-blue-600 dark:border-[#6685FF] bg-blue-50/80 dark:bg-[#192234] ring-1 ring-blue-500/20 dark:ring-[#6685FF]/25'
                : 'border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/60 dark:bg-[#192234]/55 hover:border-blue-400/60 dark:hover:border-[#526B99]/60 hover:bg-white dark:hover:bg-[#202C42]'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <DifficultyBars level={opt.bars} active={isSelected} />
              <div className="min-w-0">
                <span
                  className={`block text-xs sm:text-[13px] font-semibold truncate ${
                    isSelected ? 'text-blue-700 dark:text-[#F4F6FC]' : 'text-slate-800 dark:text-[#F4F6FC]'
                  }`}
                >
                  {opt.value}
                </span>
                {!compact && (
                  <span className="hidden sm:block text-[10.5px] text-slate-500 dark:text-[#B4BFD6] leading-tight truncate">
                    {opt.hint}
                  </span>
                )}
              </div>
            </div>

            <span
              aria-hidden="true"
              className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                isSelected
                  ? 'border-blue-600 dark:border-[#6685FF] bg-blue-600 dark:bg-[#5064F5]'
                  : 'border-slate-300 dark:border-[#303C50] bg-white dark:bg-[#151C2C]'
              }`}
            >
              {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
            </span>
          </button>
        );
      })}
    </div>
  );

  if (compact) return inner;

  return (
    <ConfigSectionCard
      step={stepNumber}
      title="Difficulty"
      subtitle="Set the complexity of your interview questions."
      rightSlot={
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-[#192234] text-slate-700 dark:text-[#F4F6FC] border border-[#DCE3EE] dark:border-[#303C50]">
          <BarChart3 className="w-3 h-3 text-blue-600 dark:text-[#6685FF]" aria-hidden="true" />
          <span>{activeDiff}</span>
        </span>
      }
    >
      {inner}
    </ConfigSectionCard>
  );
};

/**
 * Standardized Duration Controls (20, 30, 40, 60 + Custom 20–120 minutes)
 */
export const DurationSelector = ({ duration = 40, onChange }) => {
  const validDuration = normalizeDurationValue(duration);
  const isPreset = DURATION_PRESETS.includes(validDuration);
  const [showCustom, setShowCustom] = useState(!isPreset);
  const [customInput, setCustomInput] = useState(String(validDuration));

  useEffect(() => {
    setCustomInput(String(validDuration));
    if (!DURATION_PRESETS.includes(validDuration)) {
      setShowCustom(true);
    }
  }, [validDuration]);

  const handlePresetClick = (mins) => {
    setShowCustom(false);
    onChange && onChange(mins);
  };

  const handleCustomInputChange = (e) => {
    const raw = e.target.value;
    setCustomInput(raw);
    const parsed = parseInt(raw, 10);
    if (!Number.isNaN(parsed) && parsed >= 20 && parsed <= 120) {
      onChange && onChange(parsed);
    }
  };

  const commitCustomBlur = () => {
    const clamped = normalizeDurationValue(customInput || validDuration);
    setCustomInput(String(clamped));
    onChange && onChange(clamped);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700 dark:text-[#F4F6FC] flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-[#6685FF]" aria-hidden="true" />
          <span>Duration</span>
        </span>
        <span className="text-[11px] font-semibold text-slate-500 dark:text-[#B4BFD6] tabular-nums">
          {validDuration} min
        </span>
      </div>

      <div
        role="radiogroup"
        aria-label="Interview duration"
        className="grid grid-cols-2 min-[400px]:grid-cols-3 sm:grid-cols-5 gap-2"
      >
        {DURATION_PRESETS.map((mins) => {
          const active = !showCustom && validDuration === mins;
          return (
            <button
              key={mins}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => handlePresetClick(mins)}
              className={`min-h-[42px] px-2 py-1.5 rounded-xl border text-xs font-semibold transition-all duration-150 cursor-pointer tabular-nums flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-[#6685FF] ${
                active
                  ? 'border-blue-600 dark:border-[#6685FF] bg-blue-50/80 dark:bg-[#192234] text-blue-700 dark:text-[#F4F6FC] ring-1 ring-blue-500/20 dark:ring-[#6685FF]/25'
                  : 'border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/70 dark:bg-[#192234]/55 text-slate-700 dark:text-[#B4BFD6] hover:border-blue-400/60 dark:hover:border-[#526B99]/60 hover:bg-white dark:hover:bg-[#202C42]'
              }`}
            >
              <span>{mins} min</span>
            </button>
          );
        })}

        <button
          type="button"
          role="radio"
          aria-checked={showCustom}
          onClick={() => setShowCustom(true)}
          className={`col-span-2 min-[400px]:col-span-1 min-h-[42px] px-2 py-1.5 rounded-xl border text-xs font-semibold transition-all duration-150 cursor-pointer flex items-center justify-center gap-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-[#6685FF] ${
            showCustom
              ? 'border-blue-600 dark:border-[#6685FF] bg-blue-50/80 dark:bg-[#192234] text-blue-700 dark:text-[#F4F6FC] ring-1 ring-blue-500/20 dark:ring-[#6685FF]/25'
              : 'border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/70 dark:bg-[#192234]/55 text-slate-700 dark:text-[#B4BFD6] hover:border-blue-400/60 dark:hover:border-[#526B99]/60 hover:bg-white dark:hover:bg-[#202C42]'
          }`}
        >
          <SlidersHorizontal className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>Custom</span>
        </button>
      </div>

      {showCustom && (
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <label
            htmlFor="custom-duration-minutes"
            className="text-xs font-medium text-slate-600 dark:text-[#B4BFD6]"
          >
            Custom minutes (20–120):
          </label>
          <input
            id="custom-duration-minutes"
            type="number"
            min={20}
            max={120}
            step={5}
            value={customInput}
            onChange={handleCustomInputChange}
            onBlur={commitCustomBlur}
            className="w-20 min-h-[38px] px-2.5 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#192234] text-xs font-semibold text-slate-900 dark:text-[#F4F6FC] tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-[#6685FF]"
          />
          <span className="text-xs text-slate-500 dark:text-[#B4BFD6]">min</span>
        </div>
      )}
    </div>
  );
};

/**
 * Standardized Accessible Language Selector (English, Hindi, Marathi)
 */
export const LanguageSelector = ({ value = 'English', onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const activeLanguage = LANGUAGE_OPTIONS.includes(value) ? value : 'English';

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative space-y-2">
      <label
        id="interview-language-label"
        className="text-xs font-semibold text-slate-700 dark:text-[#F4F6FC] flex items-center gap-1.5"
      >
        <Globe2 className="w-3.5 h-3.5 text-blue-600 dark:text-[#6685FF]" aria-hidden="true" />
        <span>Language</span>
      </label>

      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-labelledby="interview-language-label"
        onClick={() => setIsOpen((v) => !v)}
        className={`w-full min-h-[42px] px-3 rounded-xl border text-xs sm:text-[13px] font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-[#6685FF] ${
          isOpen
            ? 'border-blue-600 dark:border-[#6685FF] bg-white dark:bg-[#192234] ring-2 ring-blue-500/20'
            : 'border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/70 dark:bg-[#192234]/55 hover:border-blue-400/60 dark:hover:border-[#526B99]/60'
        }`}
      >
        <span className="truncate text-slate-900 dark:text-[#F4F6FC] font-semibold">
          {activeLanguage}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 dark:text-[#B4BFD6] shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-blue-600 dark:text-[#6685FF]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <ul
          role="listbox"
          aria-labelledby="interview-language-label"
          className="absolute left-0 right-0 bottom-full sm:bottom-auto sm:top-full mb-1.5 sm:mb-0 sm:mt-1.5 z-40 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#151C2C] shadow-lg overflow-hidden p-1.5 space-y-0.5 max-h-48 overflow-y-auto"
        >
          {LANGUAGE_OPTIONS.map((lang) => {
            const isSelected = activeLanguage === lang;
            return (
              <li key={lang} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange && onChange(lang);
                    setIsOpen(false);
                  }}
                  className={`w-full min-h-[38px] px-3 py-1.5 rounded-lg text-left text-xs sm:text-[13px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-[#192234] text-blue-700 dark:text-[#6685FF] font-semibold'
                      : 'text-slate-700 dark:text-[#F4F6FC] hover:bg-slate-100 dark:hover:bg-[#202C42] font-medium'
                  }`}
                >
                  <span>{lang}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 dark:text-[#6685FF]" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

/**
 * Compact Standardized Toggle Row
 */
export const ToggleControl = ({
  id,
  label,
  description,
  checked = false,
  onChange,
  statusText,
}) => (
  <div className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/70 dark:bg-[#192234]/55">
    <div className="min-w-0">
      <div className="flex items-center gap-2 flex-wrap">
        <span id={id} className="text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-[#F4F6FC]">
          {label}
        </span>
        {statusText && (
          <span
            className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-full ${
              checked
                ? 'bg-blue-100/90 dark:bg-[#5064F5]/20 text-blue-700 dark:text-[#6685FF]'
                : 'bg-slate-200/80 dark:bg-[#151C2C] text-slate-600 dark:text-[#B4BFD6]'
            }`}
          >
            {statusText}
          </span>
        )}
      </div>
      {description && (
        <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6] mt-0.5 leading-snug">
          {description}
        </p>
      )}
    </div>

    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={id}
      onClick={() => onChange && onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-[#6685FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#151C2C] ${
        checked ? 'bg-blue-600 dark:bg-[#5064F5]' : 'bg-slate-300 dark:bg-[#34435E]'
      }`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ease-out motion-reduce:transition-none ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

/**
 * Standardized Compact Interview Preferences Card
 */
export const InterviewPreferencesCard = ({
  stepNumber = '04',
  title = 'Interview Preferences',
  subtitle = 'Set duration, language, and interactive behavior.',
  includeDifficulty = false,
  difficulty = 'Medium',
  onDifficultyChange,
  duration = 40,
  onDurationChange,
  language = 'English',
  onLanguageChange,
  followUpsEnabled = true,
  onFollowUpsChange,
  showCodingToggle = false,
  codingEnabled = false,
  onCodingChange,
  estimatedCodingCount = 0,
}) => {
  return (
    <ConfigSectionCard step={stepNumber} title={title} subtitle={subtitle}>
      <div className="space-y-3">
        {includeDifficulty && (
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-[#F4F6FC] flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-blue-600 dark:text-[#6685FF]" aria-hidden="true" />
              <span>Difficulty Level</span>
            </span>
            <DifficultySelector
              compact
              value={difficulty}
              onChange={onDifficultyChange}
            />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
          <div className="md:col-span-8">
            <DurationSelector duration={duration} onChange={onDurationChange} />
          </div>
          <div className="md:col-span-4">
            <LanguageSelector value={language} onChange={onLanguageChange} />
          </div>
        </div>

        <div className={`grid grid-cols-1 ${showCodingToggle ? 'md:grid-cols-2' : ''} gap-2.5`}>
          <ToggleControl
            id="pref-followup-toggle"
            label="Follow-up Questions"
            statusText={followUpsEnabled ? 'On' : 'Off'}
            description="Contextual follow-ups based on your answers."
            checked={followUpsEnabled}
            onChange={onFollowUpsChange}
          />

          {showCodingToggle && (
            <ToggleControl
              id="pref-coding-toggle"
              label="Coding Questions"
              statusText={codingEnabled ? `On (~${estimatedCodingCount})` : 'Off'}
              description="Hands-on Monaco editor coding problems."
              checked={codingEnabled}
              onChange={onCodingChange}
            />
          )}
        </div>
      </div>
    </ConfigSectionCard>
  );
};

/**
 * Standardized Session Overview Card — zero duplicate metrics
 * (<dl> lists qualitative configuration + skills; metric tiles show Duration & Estimated Questions once)
 */
export const SessionOverviewCard = ({
  trackLabel,
  rows = [],
  durationMinutes = 40,
  estimatedQuestions = 20,
  estimatedCoding = 0,
  codingEnabled = false,
  validationHint = '',
  canContinue = true,
  isBusy = false,
  onContinue,
  ctaLabel = 'Continue to Interviewer',
  advisoryNote = '',
}) => {
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const filteredRows = rows.filter(
    (r) => !['Duration', 'Estimated Questions'].includes(r.label)
  );

  const metricsBlock = (
    <div className="grid grid-cols-2 gap-2">
      <div className="p-2.5 rounded-xl bg-blue-50/75 dark:bg-[#192234] border border-blue-200/75 dark:border-[#303C50] flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-white dark:bg-[#151C2C] border border-blue-200/80 dark:border-[#303C50] text-blue-600 dark:text-[#6685FF] flex items-center justify-center shrink-0">
          <Clock className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold text-slate-900 dark:text-[#F4F6FC] tabular-nums leading-tight">
            {durationMinutes} min
          </div>
          <div className="text-[11px] text-slate-500 dark:text-[#B4BFD6] leading-tight mt-0.5">
            Duration
          </div>
        </div>
      </div>

      <div className="p-2.5 rounded-xl bg-blue-50/75 dark:bg-[#192234] border border-blue-200/75 dark:border-[#303C50] flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-white dark:bg-[#151C2C] border border-blue-200/80 dark:border-[#303C50] text-blue-600 dark:text-[#6685FF] flex items-center justify-center shrink-0">
          <HelpCircle className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold text-slate-900 dark:text-[#F4F6FC] tabular-nums leading-tight">
            {estimatedQuestions}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-[#B4BFD6] leading-tight mt-0.5">
            {codingEnabled && estimatedCoding > 0
              ? `${estimatedQuestions - estimatedCoding} Theory · ${estimatedCoding} Code`
              : 'Est. Questions'}
          </div>
        </div>
      </div>
    </div>
  );

  const summaryList = (
    <dl className="divide-y divide-slate-100 dark:divide-[#303C50]/70 text-xs sm:text-[12.5px]">
      {filteredRows.map((row) => {
        const RowIcon = row.icon;
        return (
          <div key={row.label} className="py-2 first:pt-0 last:pb-0 space-y-1">
            <div className="flex items-start justify-between gap-2.5">
              <dt className="text-slate-500 dark:text-[#B4BFD6] flex items-center gap-1.5 shrink-0">
                {RowIcon && (
                  <RowIcon className="w-3.5 h-3.5 text-slate-400 dark:text-[#B4BFD6] shrink-0" aria-hidden="true" />
                )}
                <span>{row.label}</span>
              </dt>
              <dd className="font-semibold text-slate-900 dark:text-[#F4F6FC] text-right break-words min-w-0">
                {row.value}
              </dd>
            </div>
            {Array.isArray(row.chips) && row.chips.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-0.5">
                {row.chips.slice(0, 6).map((chip) => (
                  <span
                    key={chip}
                    className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-[#192234] border border-[#DCE3EE] dark:border-[#303C50] text-slate-700 dark:text-[#F4F6FC] max-w-full truncate"
                  >
                    {chip}
                  </span>
                ))}
                {row.chips.length > 6 && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-blue-50 dark:bg-[#5064F5]/20 text-blue-700 dark:text-[#6685FF]">
                    +{row.chips.length - 6} more
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}
    </dl>
  );

  return (
    <aside
      aria-label="Session Overview"
      className="rounded-2xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#151C2C] shadow-[0_2px_6px_rgba(15,23,42,0.04)] dark:shadow-none overflow-hidden"
    >
      {/* Mobile Expandable Accordion Header */}
      <button
        type="button"
        onClick={() => setMobileExpanded((prev) => !prev)}
        aria-expanded={mobileExpanded}
        className="w-full md:hidden min-h-[52px] px-4 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-slate-50 dark:hover:bg-[#202C42] transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-[#192234] border border-blue-200/80 dark:border-[#303C50] text-blue-600 dark:text-[#6685FF] flex items-center justify-center shrink-0">
            <ClipboardList className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 dark:text-[#F4F6FC] truncate">
              Session Overview
            </div>
            <div className="text-[11px] text-slate-500 dark:text-[#B4BFD6] tabular-nums truncate">
              {durationMinutes} min · {estimatedQuestions} questions · {trackLabel}
            </div>
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 dark:text-[#B4BFD6] shrink-0 transition-transform duration-150 ${
            mobileExpanded ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {/* Desktop / Tablet Header */}
      <div className="hidden md:flex items-center justify-between gap-2 p-4 pb-3 border-b border-slate-100 dark:border-[#303C50]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-[#192234] border border-blue-200/80 dark:border-[#303C50] text-blue-600 dark:text-[#6685FF] flex items-center justify-center shrink-0">
            <ClipboardList className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F4F6FC] leading-tight">
              Session Overview
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6]">
              Live configuration summary
            </p>
          </div>
        </div>
        {trackLabel && (
          <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-[#192234] text-blue-700 dark:text-[#6685FF] border border-blue-200/70 dark:border-[#303C50] shrink-0">
            {trackLabel}
          </span>
        )}
      </div>

      {/* Body */}
      <div className={`${mobileExpanded ? 'block border-t border-slate-100 dark:border-[#303C50]' : 'hidden'} md:block p-4 space-y-3`}>
        {summaryList}
        {metricsBlock}

        {advisoryNote && (
          <div className="p-2 rounded-xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-700/40 text-[11px] text-amber-800 dark:text-amber-300 leading-snug">
            {advisoryNote}
          </div>
        )}

        {validationHint && (
          <div
            role="status"
            className="p-2 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200/90 dark:border-amber-700/40 text-[11.5px] font-medium text-amber-800 dark:text-amber-300 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{validationHint}</span>
          </div>
        )}

        <div className="hidden md:block pt-0.5">
          <button
            type="button"
            disabled={!canContinue || isBusy}
            onClick={onContinue}
            className={`w-full min-h-[44px] px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-[#6685FF] ${
              canContinue && !isBusy
                ? 'bg-blue-600 hover:bg-blue-700 bg-[#5064F5] hover:bg-[#4054E8] dark:bg-[#5064F5] dark:hover:bg-[#4054E8] text-white dark:text-[#F4F6FC] shadow-sm cursor-pointer active:scale-[0.99]'
                : 'bg-slate-200/90 dark:bg-[#192234] border border-slate-300/70 dark:border-[#303C50] text-slate-500 dark:text-[#B4BFD6] cursor-not-allowed'
            }`}
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
};

export const MobileStickyContinueBar = ({
  durationMinutes = 40,
  estimatedQuestions = 20,
  validationHint = '',
  canContinue = true,
  isBusy = false,
  onContinue,
  ctaLabel = 'Continue to Interviewer',
}) => (
  <div className="md:hidden fixed inset-x-0 bottom-0 z-30 border-t border-[#DCE3EE] dark:border-[#303C50] bg-white/95 dark:bg-[#151C2C]/95 backdrop-blur-md px-3.5 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] shadow-[0_-4px_14px_rgba(15,23,42,0.06)] dark:shadow-none">
    <div className="max-w-lg mx-auto space-y-1.5">
      {validationHint && (
        <p role="status" className="text-[11px] font-medium text-amber-700 dark:text-amber-300 flex items-center gap-1.5 truncate">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{validationHint}</span>
        </p>
      )}
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="min-w-0 shrink-0">
          <div className="text-xs font-bold text-slate-900 dark:text-[#F4F6FC] tabular-nums">
            {durationMinutes} min · {estimatedQuestions} Qs
          </div>
          <div className="text-[10.5px] text-slate-500 dark:text-[#B4BFD6] hidden min-[370px]:block">
            Ready to pick interviewer
          </div>
        </div>
        <button
          type="button"
          disabled={!canContinue || isBusy}
          onClick={onContinue}
          className={`flex-1 min-w-0 min-h-[44px] px-3 sm:px-4 rounded-xl text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-[#6685FF] ${
            canContinue && !isBusy
              ? 'bg-blue-600 hover:bg-blue-700 bg-[#5064F5] hover:bg-[#4054E8] dark:bg-[#5064F5] dark:hover:bg-[#4054E8] text-white dark:text-[#F4F6FC] cursor-pointer active:scale-[0.99]'
              : 'bg-slate-200 dark:bg-[#192234] text-slate-500 dark:text-[#B4BFD6] cursor-not-allowed'
          }`}
        >
          <span className="truncate">{ctaLabel}</span>
          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </div>
  </div>
);
