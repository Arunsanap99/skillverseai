import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  UserCheck,
  Users,
  Compass,
  Briefcase,
  Sparkles,
  RefreshCw,
  Database,
  Gauge,
  Clock,
  HelpCircle,
  Globe2,
  MessageSquarePlus,
} from 'lucide-react';
import { getDb } from '../../services/firebase';
const loadFs = () => Promise.all([getDb(), import('firebase/firestore')]);
import { useInterviewStore } from '../../stores/useInterviewStore';
import { QuestionSourceSelector } from './QuestionSourceSelector';
import {
  InterviewConfigShell,
  ConfigSectionCard,
  DifficultySelector,
  InterviewPreferencesCard,
  SessionOverviewCard,
  MobileStickyContinueBar,
  computeDynamicEstimate,
  normalizeDifficultyValue,
  normalizeDurationValue,
  LANGUAGE_OPTIONS,
} from './InterviewConfigPrimitives';

const HR_ROUNDS = [
  {
    id: 'intro-general',
    title: 'Introduction & General HR',
    description: 'Basic HR questions about your background, strengths, and role alignment.',
    icon: UserCheck,
  },
  {
    id: 'behavioral',
    title: 'Behavioral Interview',
    description: 'Experience-based questions to understand your past actions, mindset, and STAR depth.',
    icon: Users,
  },
  {
    id: 'situational',
    title: 'Situational Interview',
    description: 'Hypothetical workplace scenarios to assess judgment and decision-making.',
    icon: Compass,
  },
  {
    id: 'career-professional',
    title: 'Career & Professional',
    description: 'Questions about your career goals, learning approach, and long-term aspirations.',
    icon: Briefcase,
  },
];

export const HRBehavioralConfiguration = () => {
  const { config = {}, updateConfig, setStage } = useInterviewStore();

  const [datasetLoading, setDatasetLoading] = useState(true);
  const [datasetError, setDatasetError] = useState('');
  const [isNavigating, setIsNavigating] = useState(false);

  // Enforce no coding challenges on HR & Behavioral + normalize single selected round
  useEffect(() => {
    const validIds = new Set(HR_ROUNDS.map((r) => r.id));
    const currentValid = Array.isArray(config.hrRounds)
      ? config.hrRounds.filter((id) => validIds.has(id))
      : [];
    const targetRound = currentValid[0] || 'behavioral';

    if (
      config.codingRound ||
      !Array.isArray(config.hrRounds) ||
      config.hrRounds.length !== 1 ||
      config.hrRounds[0] !== targetRound ||
      !config.hrRoundsConfirmed
    ) {
      updateConfig({
        codingRound: false,
        hrRounds: [targetRound],
        hrRoundsConfirmed: true,
      });
    }
  }, [config.codingRound, config.hrRounds, config.hrRoundsConfirmed, updateConfig]);

  // Verify Firestore HR question dataset availability cleanly
  const checkHRDataset = useCallback(async () => {
    setDatasetLoading(true);
    setDatasetError('');
    try {
      const [db, { collection, getDocs, limit, query, where }] = await loadFs();
      if (db) {
        const qRef = collection(db, 'interviewQuestions');
        const snap = await getDocs(query(qRef, where('interviewType', '==', 'HR'), limit(1)));
        if (snap.empty) {
          await getDocs(query(qRef, where('category', '==', 'HR'), limit(1)));
        }
      }
    } catch (_) {
      setDatasetError('Offline HR prompt bank active (1,000+ HR & behavioral prompts ready).');
    } finally {
      setDatasetLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHRDataset();
  }, [checkHRDataset]);

  const selectedRoundId = useMemo(() => {
    const validIds = new Set(HR_ROUNDS.map((r) => r.id));
    const first = Array.isArray(config.hrRounds) ? config.hrRounds.find((id) => validIds.has(id)) : null;
    return first || 'behavioral';
  }, [config.hrRounds]);

  const selectedRound = useMemo(
    () => HR_ROUNDS.find((r) => r.id === selectedRoundId) || HR_ROUNDS[1],
    [selectedRoundId]
  );

  const handleSelectRound = (roundId) => {
    updateConfig({
      hrRounds: [roundId], // Single selection enforced
      hrRoundsConfirmed: true,
      codingRound: false,
    });
  };

  const difficulty = normalizeDifficultyValue(config.difficulty);
  const language = LANGUAGE_OPTIONS.includes(config.language) ? config.language : 'English';
  const duration = normalizeDurationValue(config.duration || 40);
  const followUpsEnabled = config.adaptiveFollowUps !== undefined ? Boolean(config.adaptiveFollowUps) : true;

  const estimate = useMemo(
    () =>
      computeDynamicEstimate({
        durationMinutes: duration,
        codingEnabled: false,
        followUpsEnabled,
      }),
    [duration, followUpsEnabled]
  );

  useEffect(() => {
    if (config.questionCount !== estimate.totalQuestions) {
      updateConfig({ questionCount: estimate.totalQuestions });
    }
  }, [estimate.totalQuestions, config.questionCount, updateConfig]);

  const canContinue = Boolean(selectedRound?.id) && !isNavigating;

  const handleNext = () => {
    if (!canContinue) return;
    setIsNavigating(true);
    updateConfig({
      track: 'role',
      interviewType: 'HR',
      interviewModes: ['HR'],
      hrRounds: [selectedRound.id],
      hrRoundsConfirmed: true,
      codingRound: false,
      difficulty,
      language,
      duration: estimate.durationMinutes,
      adaptiveFollowUps: followUpsEnabled,
      questionCount: estimate.totalQuestions,
      starEvaluation: selectedRound.id === 'behavioral' || selectedRound.id === 'situational',
      deduplicateQuestions: true,
    });
    setStage('interviewer-select');
  };

  const summaryRows = [
    { label: 'Interview Type', value: 'HR & Behavioral', icon: Users },
    { label: 'Focus Area', value: selectedRound.title, icon: selectedRound.icon },
    {
      label: 'Question Source',
      value: config.questionSource === 'ai-generated' ? 'AI Generated' : 'Question Bank',
      icon: Database,
    },
    { label: 'Difficulty Level', value: difficulty, icon: Gauge },
    { label: 'Duration', value: `${estimate.durationMinutes} min`, icon: Clock },
    { label: 'Estimated Questions', value: String(estimate.totalQuestions), icon: HelpCircle },
    { label: 'Language', value: language, icon: Globe2 },
    { label: 'Follow-up Questions', value: followUpsEnabled ? 'Enabled' : 'Disabled', icon: MessageSquarePlus },
  ];

  const banner = datasetError ? (
    <div
      role="status"
      className="px-4 py-2.5 rounded-xl border border-blue-200/80 dark:border-blue-500/25 bg-blue-50/70 dark:bg-blue-950/25 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-800 dark:text-blue-300"
    >
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{datasetError}</span>
      </div>
      <button
        type="button"
        onClick={checkHRDataset}
        className="min-h-[34px] px-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
      >
        <RefreshCw className="w-3 h-3" aria-hidden="true" />
        <span>Sync Cloud</span>
      </button>
    </div>
  ) : null;

  const leftColumn = (
    <>
      {/* 01. HR & BEHAVIORAL FOCUS ROUND (SINGLE SELECTION) */}
      <ConfigSectionCard
        step="01"
        title="Choose an Interview Round"
        subtitle="Select one focus area for your HR & Behavioral interview session."
      >
        {datasetLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-24 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-100/70 dark:bg-[#192234] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div
            role="radiogroup"
            aria-label="HR interview focus round"
            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            {HR_ROUNDS.map((round) => {
              const Icon = round.icon;
              const isSelected = selectedRound.id === round.id;
              return (
                <button
                  key={round.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleSelectRound(round.id)}
                  className={`group relative text-left min-h-[82px] p-3.5 rounded-xl border transition-all duration-150 motion-reduce:transition-none cursor-pointer flex items-start gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-[#6685FF] ${
                    isSelected
                      ? 'border-blue-600 dark:border-[#6685FF] bg-blue-50/80 dark:bg-[#192234] ring-1 ring-blue-500/20 dark:ring-[#6685FF]/25'
                      : 'border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/60 dark:bg-[#192234]/55 hover:border-blue-400/65 dark:hover:border-[#526B99]/65 hover:bg-white dark:hover:bg-[#202C42]'
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-blue-600 dark:bg-[#5064F5] text-white border-blue-600 dark:border-[#6685FF]'
                        : 'bg-white dark:bg-[#151C2C] text-blue-600 dark:text-[#6685FF] border-[#DCE3EE] dark:border-[#303C50]'
                    }`}
                    aria-hidden="true"
                  >
                    <Icon className="w-4 h-4" />
                  </span>

                  <div className="min-w-0 flex-1 pr-6">
                    <div className="text-[13.5px] font-semibold text-slate-900 dark:text-[#F4F6FC] leading-snug">
                      {round.title}
                    </div>
                    <p className="text-[11.5px] text-slate-600 dark:text-[#B4BFD6] leading-snug mt-0.5">
                      {round.description}
                    </p>
                  </div>

                  <span
                    aria-hidden="true"
                    className={`absolute top-3.5 right-3.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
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
        )}
      </ConfigSectionCard>

      {/* 02. QUESTION SOURCE */}
      <QuestionSourceSelector
        stepNumber="02"
        value={config.questionSource || 'question-bank'}
        onChange={(val) => updateConfig({ questionSource: val })}
      />

      {/* 03. DIFFICULTY LEVEL */}
      <DifficultySelector
        stepNumber="03"
        value={difficulty}
        onChange={(val) => updateConfig({ difficulty: val })}
      />

      {/* 04. INTERVIEW PREFERENCES (NO Coding Challenges in HR & Behavioral) */}
      <InterviewPreferencesCard
        stepNumber="04"
        title="Interview Preferences"
        subtitle="Set session duration, interview language, and adaptive follow-up questions."
        duration={duration}
        onDurationChange={(mins) => updateConfig({ duration: mins })}
        language={language}
        onLanguageChange={(lang) => updateConfig({ language: lang })}
        followUpsEnabled={followUpsEnabled}
        onFollowUpsChange={(next) => updateConfig({ adaptiveFollowUps: next })}
        showCodingToggle={false}
      />
    </>
  );

  const overviewCard = (
    <SessionOverviewCard
      trackLabel="HR & Behavioral"
      rows={summaryRows}
      durationMinutes={estimate.durationMinutes}
      estimatedQuestions={estimate.totalQuestions}
      codingEnabled={false}
      canContinue={canContinue}
      isBusy={isNavigating}
      onContinue={handleNext}
    />
  );

  const mobileStickyAction = (
    <MobileStickyContinueBar
      durationMinutes={estimate.durationMinutes}
      estimatedQuestions={estimate.totalQuestions}
      canContinue={canContinue}
      isBusy={isNavigating}
      onContinue={handleNext}
    />
  );

  return (
    <InterviewConfigShell
      title="HR & Behavioral Interview Configuration"
      subtitle="Set up your HR & Behavioral interview by choosing the focus area, question source, difficulty, and pacing."
      trackBadge="HR & Behavioral"
      backLabel="Back"
      onBack={() => setStage('dashboard')}
      banner={banner}
      leftColumn={leftColumn}
      overviewCard={overviewCard}
      mobileStickyAction={mobileStickyAction}
    />
  );
};

export default HRBehavioralConfiguration;
