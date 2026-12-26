import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Check,
  Search,
  X,
  Plus,
  RefreshCw,
  AlertCircle,
  Code2,
  Database,
  Gauge,
  Clock,
  HelpCircle,
  Globe2,
  MessageSquarePlus,
  Terminal,
} from 'lucide-react';
import { getDb } from '../../services/firebase';
const loadFs = () => Promise.all([getDb(), import('firebase/firestore')]);
import { useInterviewStore } from '../../stores/useInterviewStore';
import { SKILL_CATEGORIES, PRIMARY_ROLES } from '../../data/interviewCatalogData';
import { resolveSkillVisual } from './SkillBadge';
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

const MAX_SKILLS = 4;
const MIN_SKILLS = 1;

export const SkillBasedConfiguration = () => {
  const { config = {}, updateConfig, setStage } = useInterviewStore();

  const [categories, setCategories] = useState([]);
  const [isLoadingSkills, setIsLoadingSkills] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategoryId, setActiveCategoryId] = useState('all');
  const [customSkill, setCustomSkill] = useState('');
  const [isNavigating, setIsNavigating] = useState(false);

  // Initialize Skill-Based state cleanly on first visit; preserve across back navigation
  useEffect(() => {
    if (!config.skillBasedInitialized) {
      updateConfig({
        selectedTechnologies: [],
        codingRound: false,
        skillBasedInitialized: true,
      });
    }
  }, [config.skillBasedInitialized, updateConfig]);

  // Load skills from Firestore merged with SKILL_CATEGORIES + role tech maps
  const loadSkillsCatalog = useCallback(async () => {
    setIsLoadingSkills(true);
    setLoadError('');

    const categoryMap = new Map();
    SKILL_CATEGORIES.forEach((cat) => {
      categoryMap.set(cat.id, {
        id: cat.id,
        name: cat.name,
        items: new Set(cat.items || []),
      });
    });

    const roleCatToSkillCat = {
      languages: 'languages',
      frameworks: 'backend',
      styling: 'frontend',
      databases: 'databases',
      tools: 'devops',
      testing: 'testing',
      cloud: 'cloud',
    };
    PRIMARY_ROLES.forEach((r) => {
      if (r.technologies && typeof r.technologies === 'object') {
        Object.entries(r.technologies).forEach(([k, list]) => {
          const targetId = roleCatToSkillCat[k];
          if (targetId && categoryMap.has(targetId) && Array.isArray(list)) {
            list.forEach((s) => categoryMap.get(targetId).items.add(s));
          }
        });
      }
    });

    try {
      const [db, { collection, getDocs, limit, query }] = await loadFs();
      if (db) {
        try {
          const skillsSnap = await getDocs(query(collection(db, 'interviewSkills'), limit(200)));
          if (!skillsSnap.empty) {
            skillsSnap.forEach((docSnap) => {
              const d = docSnap.data() || {};
              const skillName = d.name || d.skill || d.title;
              const catId = d.categoryId || 'languages';
              const catName = d.categoryName || d.category || 'Technical Skills';
              if (skillName) {
                if (!categoryMap.has(catId)) {
                  categoryMap.set(catId, { id: catId, name: catName, items: new Set() });
                }
                categoryMap.get(catId).items.add(skillName);
              }
            });
          }
        } catch (_) {
          // Continue with interviewQuestions check / fallback catalog
        }

        try {
          await getDocs(query(collection(db, 'interviewQuestions'), limit(1)));
        } catch (_) {
          setLoadError('Unable to sync live Firestore skills right now. Showing verified local catalog.');
        }
      }
    } catch (_) {
      setLoadError('Network notice while loading skills from Firestore. Cached catalog is ready.');
    } finally {
      const seenGlobal = new Set();
      const normalized = Array.from(categoryMap.values())
        .map((cat) => {
          const uniqueItems = [];
          cat.items.forEach((item) => {
            const clean = String(item).trim();
            const key = clean.toLowerCase();
            if (clean && !seenGlobal.has(key)) {
              seenGlobal.add(key);
              uniqueItems.push(clean);
            }
          });
          return { id: cat.id, name: cat.name, items: uniqueItems };
        })
        .filter((c) => c.items.length > 0);

      setCategories(normalized);
      setIsLoadingSkills(false);
    }
  }, []);

  useEffect(() => {
    loadSkillsCatalog();
  }, [loadSkillsCatalog]);

  const totalCatalogCount = useMemo(
    () => categories.reduce((sum, c) => sum + c.items.length, 0),
    [categories]
  );

  const selectedSkills = useMemo(() => {
    const raw = Array.isArray(config.selectedTechnologies) ? config.selectedTechnologies : [];
    return Array.from(new Set(raw)).slice(0, MAX_SKILLS);
  }, [config.selectedTechnologies]);

  const atMaxSkills = selectedSkills.length >= MAX_SKILLS;

  const handleToggleSkill = (skill) => {
    const exists = selectedSkills.includes(skill);
    if (exists) {
      updateConfig({
        selectedTechnologies: selectedSkills.filter((s) => s !== skill),
        skillBasedInitialized: true,
      });
      return;
    }
    if (selectedSkills.length >= MAX_SKILLS) return;
    updateConfig({
      selectedTechnologies: [...selectedSkills, skill],
      skillBasedInitialized: true,
    });
  };

  const handleAddCustomSkill = (e) => {
    e.preventDefault();
    const clean = customSkill.trim();
    if (!clean || atMaxSkills) return;
    if (!selectedSkills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      updateConfig({
        selectedTechnologies: [...selectedSkills, clean],
        skillBasedInitialized: true,
      });
    }
    setCustomSkill('');
  };

  const visibleSkills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const pool = [];
    categories
      .filter((c) => activeCategoryId === 'all' || c.id === activeCategoryId)
      .forEach((cat) => {
        cat.items.forEach((skill) => {
          if (!q || skill.toLowerCase().includes(q)) {
            pool.push({ skill, category: cat.id });
          }
        });
      });
    return pool;
  }, [categories, activeCategoryId, searchQuery]);

  const difficulty = normalizeDifficultyValue(config.difficulty);
  const language = LANGUAGE_OPTIONS.includes(config.language) ? config.language : 'English';
  const duration = normalizeDurationValue(config.duration || 40);
  const codingEnabled = Boolean(config.codingRound);
  const followUpsEnabled = config.adaptiveFollowUps !== undefined ? Boolean(config.adaptiveFollowUps) : true;

  const estimate = useMemo(
    () =>
      computeDynamicEstimate({
        durationMinutes: duration,
        codingEnabled,
        followUpsEnabled,
      }),
    [duration, codingEnabled, followUpsEnabled]
  );

  useEffect(() => {
    if (config.questionCount !== estimate.totalQuestions) {
      updateConfig({ questionCount: estimate.totalQuestions });
    }
  }, [estimate.totalQuestions, config.questionCount, updateConfig]);

  const durationRecommendation = useMemo(() => {
    if (selectedSkills.length >= 3 && duration < 40) {
      return `With ${selectedSkills.length} skills selected, 40–60 minutes is recommended for balanced coverage.`;
    }
    return '';
  }, [selectedSkills.length, duration]);

  const validationHint = useMemo(() => {
    if (selectedSkills.length < MIN_SKILLS) {
      return `Select at least ${MIN_SKILLS} skill to continue (up to ${MAX_SKILLS}).`;
    }
    return '';
  }, [selectedSkills.length]);

  const canContinue = !validationHint && !isNavigating;

  const handleNext = () => {
    if (!canContinue) return;
    setIsNavigating(true);
    updateConfig({
      track: 'skill',
      interviewType: 'Technical',
      selectedTechnologies: selectedSkills,
      difficulty,
      language,
      duration: estimate.durationMinutes,
      codingRound: codingEnabled,
      codingSource: codingEnabled ? 'dsaProblems' : null,
      adaptiveFollowUps: followUpsEnabled,
      questionCount: estimate.totalQuestions,
      deduplicateQuestions: true,
      balanceSkills: true,
    });
    setStage('interviewer-select');
  };

  const summaryRows = [
    {
      label: `Selected Skills (${selectedSkills.length}/${MAX_SKILLS})`,
      value: selectedSkills.length > 0 ? `${selectedSkills.length} selected` : 'None yet',
      chips: selectedSkills,
      icon: Code2,
    },
    {
      label: 'Question Source',
      value: config.questionSource === 'ai-generated' ? 'AI Generated' : 'Question Bank',
      icon: Database,
    },
    { label: 'Difficulty Level', value: difficulty, icon: Gauge },
    { label: 'Duration', value: `${estimate.durationMinutes} min`, icon: Clock },
    { label: 'Estimated Questions', value: String(estimate.totalQuestions), icon: HelpCircle },
    { label: 'Language', value: language, icon: Globe2 },
    { label: 'Follow-ups', value: followUpsEnabled ? 'Enabled' : 'Disabled', icon: MessageSquarePlus },
    {
      label: 'Coding Question',
      value: codingEnabled ? `Included (~${estimate.estimatedCoding})` : 'Not Included',
      icon: Terminal,
    },
  ];

  const banner = loadError ? (
    <div
      role="status"
      className="px-4 py-3 rounded-xl border border-amber-200/90 dark:border-amber-700/40 bg-amber-50/80 dark:bg-amber-950/25 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-300"
    >
      <div className="flex items-center gap-2">
        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{loadError}</span>
      </div>
      <button
        type="button"
        onClick={loadSkillsCatalog}
        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer"
      >
        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Retry Sync</span>
      </button>
    </div>
  ) : null;

  const leftColumn = (
    <>
      {/* 01. SELECT UP TO 4 SKILLS */}
      <ConfigSectionCard
        step="01"
        title="Select Skills"
        subtitle={`Choose up to ${MAX_SKILLS} skills from ${totalCatalogCount || '150+'} technologies for a focused technical interview.`}
        rightSlot={
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border tabular-nums ${
                atMaxSkills
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-200/80 dark:border-blue-400/25'
              }`}
            >
              Selected {selectedSkills.length}/{MAX_SKILLS}
            </span>
            {selectedSkills.length > 0 && (
              <button
                type="button"
                onClick={() => updateConfig({ selectedTechnologies: [], skillBasedInitialized: true })}
                className="min-h-[36px] px-2.5 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] text-xs font-semibold text-[#64748B] dark:text-[#A8B5CA] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        }
      >
        {/* Wrapping Category Filter Pills */}
        <div
          role="tablist"
          aria-label="Filter skills by category"
          className="flex flex-wrap gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategoryId === 'all'}
            onClick={() => setActiveCategoryId('all')}
            className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              activeCategoryId === 'all'
                ? 'bg-blue-600 dark:bg-[#5064F5] text-white border-blue-600 dark:border-[#6685FF]'
                : 'bg-slate-50 dark:bg-[#192234]/60 text-slate-700 dark:text-[#B4BFD6] border-[#DCE3EE] dark:border-[#303C50] hover:border-blue-400/60 dark:hover:border-[#526B99]/60 dark:hover:bg-[#202C42]'
            }`}
          >
            All Skills
          </button>
          {categories.map((cat) => {
            const active = activeCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategoryId(cat.id)}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-600 dark:bg-[#5064F5] text-white border-blue-600 dark:border-[#6685FF] font-semibold'
                    : 'bg-slate-50 dark:bg-[#192234]/60 text-slate-700 dark:text-[#B4BFD6] border-[#DCE3EE] dark:border-[#303C50] hover:border-blue-400/60 dark:hover:border-[#526B99]/60 dark:hover:bg-[#202C42]'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {/* Search + Custom Skill Row */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="relative sm:col-span-7">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skills (e.g., Java, React, SQL, Docker)..."
              aria-label="Search technology skills"
              className="w-full min-h-[44px] pl-10 pr-9 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/75 dark:bg-[#0E1422] text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <form onSubmit={handleAddCustomSkill} className="sm:col-span-5 flex gap-2">
            <input
              type="text"
              value={customSkill}
              disabled={atMaxSkills}
              onChange={(e) => setCustomSkill(e.target.value)}
              placeholder={atMaxSkills ? 'Max 4 skills reached' : 'Add custom skill...'}
              aria-label="Add custom skill"
              className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#0E1422] text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder-slate-400 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            />
            <button
              type="submit"
              disabled={!customSkill.trim() || atMaxSkills}
              className="min-h-[44px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-45 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </form>
        </div>

        {/* Skill Cards Grid */}
        {isLoadingSkills ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div
                key={idx}
                className="h-10 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-100/70 dark:bg-[#192234] animate-pulse"
              />
            ))}
          </div>
        ) : visibleSkills.length === 0 ? (
          <p className="py-6 text-center text-xs sm:text-sm text-slate-500 dark:text-[#B4BFD6] rounded-xl bg-slate-50 dark:bg-[#192234]/50 border border-slate-200/75 dark:border-[#303C50]">
            No skills match &ldquo;{searchQuery}&rdquo; in this category.
          </p>
        ) : (
          <div className="max-h-52 overflow-y-auto overscroll-contain pr-0.5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2">
            {visibleSkills.map(({ skill, category }) => {
              const isSelected = selectedSkills.includes(skill);
              const isDisabled = !isSelected && atMaxSkills;
              const visual = resolveSkillVisual(skill, category);
              const Icon = visual.icon;
              return (
                <button
                  key={skill}
                  type="button"
                  aria-pressed={isSelected}
                  disabled={isDisabled}
                  onClick={() => handleToggleSkill(skill)}
                  className={`relative min-h-[42px] px-2.5 py-2 rounded-xl border text-left flex items-center justify-between gap-1.5 transition-all duration-150 motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-[#6685FF] ${
                    isSelected
                      ? 'border-blue-600 dark:border-[#6685FF] bg-blue-50/85 dark:bg-[#192234] text-slate-900 dark:text-[#F4F6FC] ring-1 ring-blue-500/20 dark:ring-[#6685FF]/25 cursor-pointer'
                      : isDisabled
                      ? 'border-[#DCE3EE] dark:border-[#303C50]/70 bg-slate-100/70 dark:bg-[#151C2C] text-slate-400 dark:text-[#B4BFD6]/70 opacity-60 cursor-not-allowed'
                      : 'border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/60 dark:bg-[#192234]/55 text-slate-800 dark:text-[#F4F6FC] hover:border-blue-400/65 dark:hover:border-[#526B99]/65 hover:bg-white dark:hover:bg-[#202C42] cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${isDisabled ? 'text-slate-400' : visual.iconColor}`} aria-hidden="true" />
                    <span className="text-xs font-semibold truncate">{skill}</span>
                  </div>
                  <span
                    aria-hidden="true"
                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-blue-600 dark:bg-[#5064F5] border-blue-600 dark:border-[#6685FF] text-white'
                        : 'border-slate-300 dark:border-[#303C50] bg-white dark:bg-[#151C2C]'
                    }`}
                  >
                    {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Selected Skills Chips Bar */}
        {selectedSkills.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-[#303C50] flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-[#B4BFD6]">
              Selected ({selectedSkills.length}/{MAX_SKILLS}):
            </span>
            {selectedSkills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-200 border border-blue-200/90 dark:border-blue-400/30"
              >
                <span>{skill}</span>
                <button
                  type="button"
                  onClick={() => handleToggleSkill(skill)}
                  aria-label={`Remove ${skill}`}
                  className="p-0.5 rounded-full hover:bg-blue-200/60 dark:hover:bg-blue-400/20 cursor-pointer"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </span>
            ))}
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

      {/* 04. INTERVIEW PREFERENCES (Duration, Language, Follow-ups, Optional Coding) */}
      <InterviewPreferencesCard
        stepNumber="04"
        title="Interview Preferences"
        subtitle="Set session duration, interview language, follow-ups, and optional coding problems."
        duration={duration}
        onDurationChange={(mins) => updateConfig({ duration: mins })}
        language={language}
        onLanguageChange={(lang) => updateConfig({ language: lang })}
        followUpsEnabled={followUpsEnabled}
        onFollowUpsChange={(next) => updateConfig({ adaptiveFollowUps: next })}
        showCodingToggle
        codingEnabled={codingEnabled}
        onCodingChange={(next) => updateConfig({ codingRound: next })}
        estimatedCodingCount={estimate.estimatedCoding}
      />
    </>
  );

  const overviewCard = (
    <SessionOverviewCard
      trackLabel="Skill-Based"
      rows={summaryRows}
      durationMinutes={estimate.durationMinutes}
      estimatedQuestions={estimate.totalQuestions}
      estimatedCoding={estimate.estimatedCoding}
      codingEnabled={codingEnabled}
      advisoryNote={durationRecommendation}
      validationHint={validationHint}
      canContinue={canContinue}
      isBusy={isNavigating}
      onContinue={handleNext}
    />
  );

  const mobileStickyAction = (
    <MobileStickyContinueBar
      durationMinutes={estimate.durationMinutes}
      estimatedQuestions={estimate.totalQuestions}
      validationHint={validationHint}
      canContinue={canContinue}
      isBusy={isNavigating}
      onContinue={handleNext}
    />
  );

  return (
    <InterviewConfigShell
      title="Skill-Based Interview Configuration"
      subtitle="Select up to 4 skills, pick question preferences, and prepare a targeted technical session."
      trackBadge="Skill-Based Interview"
      backLabel="Back"
      onBack={() => setStage('dashboard')}
      banner={banner}
      leftColumn={leftColumn}
      overviewCard={overviewCard}
      mobileStickyAction={mobileStickyAction}
    />
  );
};

export default SkillBasedConfiguration;
