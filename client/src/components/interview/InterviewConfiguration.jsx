import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Check,
  Search,
  X,
  Plus,
  ChevronDown,
  Briefcase,
  Layers,
  Gauge,
  Globe2,
  Clock,
  HelpCircle,
  MessageSquarePlus,
  Code2,
  Database,
} from 'lucide-react';
import { getDb, auth } from '../../services/firebase';
const loadFs = () => Promise.all([getDb(), import('firebase/firestore')]);
import { useInterviewStore } from '../../stores/useInterviewStore';
import {
  PRIMARY_ROLES,
  INTERVIEW_SECTORS,
} from '../../data/interviewCatalogData';
import { CoreSubjectConfiguration } from './CoreSubjectConfiguration';
import { SkillBasedConfiguration } from './SkillBasedConfiguration';
import { ResumeBasedConfiguration } from './ResumeBasedConfiguration';
import { HRBehavioralConfiguration } from './HRBehavioralConfiguration';
import { resolveSkillVisual } from './SkillBadge';
import { QuestionSourceSelector } from './QuestionSourceSelector';
import {
  InterviewConfigShell,
  ConfigSectionCard,
  InterviewPreferencesCard,
  SessionOverviewCard,
  MobileStickyContinueBar,
  computeDynamicEstimate,
  normalizeDifficultyValue,
  normalizeDurationValue,
  LANGUAGE_OPTIONS,
} from './InterviewConfigPrimitives';

const POPULAR_TECHNOLOGIES = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Rust', 'SQL',
  'React', 'Next.js', 'Node.js', 'Express.js', 'Spring Boot', 'Django', 'FastAPI', 'NestJS',
  'PostgreSQL', 'MongoDB', 'MySQL', 'Redis', 'Firebase',
  'Docker', 'Kubernetes', 'AWS', 'Git', 'Linux', 'REST APIs', 'GraphQL', 'Tailwind CSS',
  'Kafka', 'Microservices', 'Jest', 'Playwright', 'CI/CD Pipelines',
];

const formatCategoryLabel = (key = '') =>
  String(key)
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

const getEssentialSkillsForRole = (roleObj) => {
  if (!roleObj) return [];
  const techMap = roleObj.technologies;
  if (techMap && typeof techMap === 'object' && !Array.isArray(techMap)) {
    const picks = [];
    for (const cat of ['languages', 'frameworks', 'databases', 'cloud', 'tools']) {
      if (Array.isArray(techMap[cat])) {
        techMap[cat].slice(0, 2).forEach((s) => {
          if (!picks.includes(s)) picks.push(s);
        });
      }
    }
    if (picks.length > 0) return picks.slice(0, 5);
    const all = Object.values(techMap).flat().filter(Boolean);
    return Array.from(new Set(all)).slice(0, 5);
  }
  if (Array.isArray(roleObj.skills)) {
    return Array.from(new Set(roleObj.skills)).slice(0, 5);
  }
  return [];
};

/**
 * Viewport-safe, searchable Role Select Dropdown grouped by verified sectors.
 */
const RoleSelectDropdown = ({
  value,
  rolesList,
  onChange,
  selectedRole,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [roleQuery, setRoleQuery] = useState('');
  const containerRef = useRef(null);
  const searchRef = useRef(null);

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
    const timer = setTimeout(() => searchRef.current?.focus(), 20);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen]);

  const sectorsWithRoles = useMemo(() => {
    const q = roleQuery.trim().toLowerCase();
    return INTERVIEW_SECTORS.map((sector) => {
      const roles = rolesList.filter((r) => {
        const matchesSector = r.sectorId ? r.sectorId === sector.id : r.sector === sector.name;
        if (!matchesSector) return false;
        if (!q) return true;
        return (
          r.name.toLowerCase().includes(q) ||
          (r.sector || '').toLowerCase().includes(q)
        );
      });
      return { ...sector, roles };
    }).filter((s) => s.roles.length > 0);
  }, [rolesList, roleQuery]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        id="target-job-role-select"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full min-h-[48px] px-3.5 sm:px-4 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
          isOpen
            ? 'border-blue-600 dark:border-blue-400 bg-white dark:bg-[#151C2C] ring-2 ring-blue-500/20'
            : 'border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/70 dark:bg-[#192234]/80 hover:border-blue-400/60 dark:hover:border-blue-500/40'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
          <span className="truncate font-semibold text-[#0F172A] dark:text-[#F8FAFC] text-sm sm:text-[15px]">
            {selectedRole?.name || 'Select Target Job Role'}
          </span>
          {selectedRole?.sector && (
            <span className="hidden sm:inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-md bg-white dark:bg-[#151C2C] text-[#64748B] dark:text-[#A8B5CA] border border-[#DCE3EE] dark:border-[#303C50] truncate shrink-0">
              {selectedRole.sector}
            </span>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-labelledby="target-job-role-label"
          className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#151C2C] shadow-xl overflow-hidden"
        >
          <div className="p-2 border-b border-slate-100 dark:border-[#303C50]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                ref={searchRef}
                type="text"
                value={roleQuery}
                onChange={(e) => setRoleQuery(e.target.value)}
                placeholder="Search roles..."
                aria-label="Filter job roles"
                className="w-full min-h-[40px] pl-8 pr-8 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-[#F5F7FB] dark:bg-[#0E1422] text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              />
              {roleQuery && (
                <button
                  type="button"
                  onClick={() => setRoleQuery('')}
                  aria-label="Clear role filter"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-[min(18rem,50vh)] overflow-y-auto overscroll-contain p-2 space-y-2.5">
            {sectorsWithRoles.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500 dark:text-[#B4BFD6]">
                No roles match &ldquo;{roleQuery}&rdquo;.
              </p>
            ) : (
              sectorsWithRoles.map((sector) => (
                <div key={sector.id} className="space-y-0.5">
                  <div className="px-2.5 py-1 flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 dark:text-[#77869D]">
                    <span className="truncate">{sector.name}</span>
                    <span className="tabular-nums shrink-0">{sector.roles.length}</span>
                  </div>
                  {sector.roles.map((role) => {
                    const isSelected = role.id === value;
                    return (
                      <button
                        key={role.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onChange(role);
                          setIsOpen(false);
                          setRoleQuery('');
                        }}
                        className={`w-full min-h-[42px] px-3 py-2 rounded-lg text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-200 font-semibold'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#202C42] font-medium'
                        }`}
                      >
                        <span className="truncate">{role.name}</span>
                        {isSelected && (
                          <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Standardized Compact Skill Tile — identical style & dimensions across Core and Additional grids.
 */
const RoleSkillCard = ({ skill, category, selected, onToggle }) => {
  const visual = resolveSkillVisual(skill, category);
  const Icon = visual.icon;
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onToggle(skill)}
      className={`group w-full min-h-[40px] px-2.5 py-1.5 rounded-xl border text-left flex items-center gap-2 transition-all duration-150 motion-reduce:transition-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-[#6685FF] ${
        selected
          ? 'border-blue-600 dark:border-[#6685FF] bg-blue-50/85 dark:bg-[#192234] text-slate-900 dark:text-[#F4F6FC] ring-1 ring-blue-500/20 dark:ring-[#6685FF]/25'
          : 'border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#151C2C] text-slate-700 dark:text-[#F4F6FC] hover:border-blue-400/65 dark:hover:border-[#526B99]/65 hover:bg-slate-50 dark:hover:bg-[#202C42]'
      }`}
    >
      <span
        className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
          selected
            ? 'bg-blue-600 dark:bg-[#5064F5] border-blue-600 dark:border-[#6685FF] text-white'
            : 'border-slate-300 dark:border-[#303C50] bg-slate-50 dark:bg-[#192234]'
        }`}
        aria-hidden="true"
      >
        {selected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
      </span>
      <Icon className={`w-3.5 h-3.5 shrink-0 ${visual.iconColor}`} aria-hidden="true" />
      <span className="text-xs font-medium leading-tight truncate">{skill}</span>
    </button>
  );
};

export const InterviewConfiguration = () => {
  const {
    config = {},
    roles: storeRoles = [],
    fetchInitialData,
    updateConfig,
    setStage,
  } = useInterviewStore();

  const track = config.track || 'role';

  const [firestoreRoles, setFirestoreRoles] = useState([]);
  const [rolesLoading, setRolesLoading] = useState(true);

  useEffect(() => {
    if (!Array.isArray(storeRoles) || storeRoles.length === 0) {
      fetchInitialData();
    }
    let cancelled = false;
    const loadFromFirestore = async () => {
      try {
        if (!auth?.currentUser?.uid) {
          setRolesLoading(false);
          return;
        }
        const [db, { collection, getDocs }] = await loadFs();
        if (!db) {
          setRolesLoading(false);
          return;
        }
        const snap = await getDocs(collection(db, 'interviewRoles'));
        if (!cancelled && !snap.empty) {
          setFirestoreRoles(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
      } catch (err) {
        console.warn('Firestore interviewRoles fetch fallback:', err?.message);
      } finally {
        if (!cancelled) setRolesLoading(false);
      }
    };
    loadFromFirestore();
    return () => {
      cancelled = true;
    };
  }, [storeRoles, fetchInitialData]);

  // Reconcile verified roles enriched with live Firestore + store technologies
  const rolesList = useMemo(() => {
    const storeById = new Map();
    const storeByName = new Map();
    if (Array.isArray(storeRoles)) {
      storeRoles.forEach((r) => {
        if (r?.id) storeById.set(r.id, r);
        if (r?.name) storeByName.set(r.name.toLowerCase().trim(), r);
      });
    }

    const firestoreById = new Map();
    if (Array.isArray(firestoreRoles)) {
      firestoreRoles.forEach((r) => {
        if (r?.id) firestoreById.set(r.id, r);
      });
    }

    return PRIMARY_ROLES.map((role) => {
      const storeMatch = storeById.get(role.id) || storeByName.get(role.name.toLowerCase().trim()) || {};
      const firestoreMatch = firestoreById.get(role.id) || {};
      return {
        ...role,
        ...storeMatch,
        ...firestoreMatch,
        name: role.name,
        sector: role.sector,
        sectorId: role.sectorId,
        technologies: firestoreMatch.technologies || storeMatch.technologies || role.technologies,
      };
    });
  }, [storeRoles, firestoreRoles]);

  const selectedRoleObj = useMemo(
    () => rolesList.find((r) => r.id === config.role) || rolesList[0] || PRIMARY_ROLES[0],
    [rolesList, config.role]
  );

  const groupedRoleSkills = useMemo(() => {
    const techMap = selectedRoleObj?.technologies;
    if (techMap && typeof techMap === 'object' && !Array.isArray(techMap)) {
      return Object.entries(techMap)
        .filter(([, list]) => Array.isArray(list) && list.length > 0)
        .map(([category, skills]) => ({
          category,
          label: formatCategoryLabel(category),
          skills: Array.from(new Set(skills)),
        }));
    }
    if (Array.isArray(selectedRoleObj?.skills) && selectedRoleObj.skills.length > 0) {
      return [{ category: 'core', label: 'Role Skills', skills: Array.from(new Set(selectedRoleObj.skills)) }];
    }
    return [];
  }, [selectedRoleObj]);

  const { coreRoleSkills, additionalRoleSkills, additionalCategories } = useMemo(() => {
    const coreCats = new Set(['languages', 'frameworks', 'core']);
    const coreList = [];
    const addList = [];

    groupedRoleSkills.forEach(({ category, skills }) => {
      skills.forEach((skill) => {
        if (coreCats.has(category)) {
          if (!coreList.some((x) => x.skill === skill)) coreList.push({ skill, category });
        } else if (!addList.some((x) => x.skill === skill) && !coreList.some((x) => x.skill === skill)) {
          addList.push({ skill, category });
        }
      });
    });

    if (coreList.length === 0 && addList.length > 0) {
      const splitIdx = Math.ceil(addList.length / 2);
      const cats = Array.from(new Set(addList.slice(splitIdx).map((x) => x.category)));
      return {
        coreRoleSkills: addList.slice(0, splitIdx),
        additionalRoleSkills: addList.slice(splitIdx),
        additionalCategories: cats,
      };
    }

    const knownSet = new Set([...coreList.map((x) => x.skill), ...addList.map((x) => x.skill)]);
    (config.selectedTechnologies || []).forEach((skill) => {
      if (!knownSet.has(skill)) {
        addList.push({ skill, category: 'tools' });
        knownSet.add(skill);
      }
    });

    const cats = Array.from(new Set(addList.map((x) => x.category)));
    return { coreRoleSkills: coreList, additionalRoleSkills: addList, additionalCategories: cats };
  }, [groupedRoleSkills, config.selectedTechnologies]);

  const allMappedRoleSkills = useMemo(
    () => Array.from(new Set([...coreRoleSkills.map((x) => x.skill), ...additionalRoleSkills.map((x) => x.skill)])),
    [coreRoleSkills, additionalRoleSkills]
  );

  // Preselect essentials only on initial non-HR role entry
  useEffect(() => {
    if (track === 'role' && config.interviewType !== 'HR' && !config.skillsInitialized && selectedRoleObj) {
      const essentials = getEssentialSkillsForRole(selectedRoleObj);
      updateConfig({
        role: selectedRoleObj.id,
        roleTitle: selectedRoleObj.name,
        selectedTechnologies: essentials,
        skillsInitialized: true,
      });
    }
  }, [track, config.interviewType, config.skillsInitialized, selectedRoleObj, updateConfig]);

  const difficulty = normalizeDifficultyValue(config.difficulty);
  const language = LANGUAGE_OPTIONS.includes(config.language) ? config.language : 'English';
  const duration = normalizeDurationValue(config.duration || 40);
  const codingEnabled = Boolean(config.codingRound);
  const followUpsEnabled = config.adaptiveFollowUps !== undefined ? Boolean(config.adaptiveFollowUps) : true;

  const [roleSkillQuery, setRoleSkillQuery] = useState('');
  const [roleSkillFilter, setRoleSkillFilter] = useState('all'); // 'all' | 'core' | 'additional' | 'selected'
  const [additionalCatFilter, setAdditionalCatFilter] = useState('all');
  const [showAddMoreSkills, setShowAddMoreSkills] = useState(false);
  const [customSkillInput, setCustomSkillInput] = useState('');

  const questionEstimate = useMemo(
    () =>
      computeDynamicEstimate({
        durationMinutes: duration,
        codingEnabled,
        followUpsEnabled,
      }),
    [duration, codingEnabled, followUpsEnabled]
  );

  // Sync calculated questionCount for non-HR role track
  useEffect(() => {
    if (
      track === 'role' &&
      config.interviewType !== 'HR' &&
      config.questionCount !== questionEstimate.totalQuestions
    ) {
      updateConfig({ questionCount: questionEstimate.totalQuestions });
    }
  }, [track, config.interviewType, questionEstimate.totalQuestions, config.questionCount, updateConfig]);

  const selectedSkillsList = useMemo(() => {
    const raw = Array.isArray(config.selectedTechnologies) ? config.selectedTechnologies : [];
    if (track === 'role') {
      const allowed = new Set(allMappedRoleSkills);
      return raw.filter((s) => allowed.has(s));
    }
    return raw;
  }, [config.selectedTechnologies, track, allMappedRoleSkills]);

  const handleToggleSkill = (skill) => {
    const current = Array.isArray(config.selectedTechnologies) ? config.selectedTechnologies : [];
    const exists = current.includes(skill);
    const updated = exists ? current.filter((s) => s !== skill) : [...current, skill];
    updateConfig({ selectedTechnologies: updated, skillsInitialized: true });
  };

  const handleAddCustomSkill = (rawSkill) => {
    const clean = String(rawSkill || '').trim();
    if (!clean) return;
    if (!selectedSkillsList.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      updateConfig({
        selectedTechnologies: [...selectedSkillsList, clean],
        skillsInitialized: true,
      });
    }
    setCustomSkillInput('');
  };

  const validationHint = useMemo(() => {
    if (!selectedRoleObj?.id) return 'Select a target job role to continue.';
    if (selectedSkillsList.length === 0) return 'Select at least 1 mapped skill to continue.';
    return '';
  }, [selectedRoleObj, selectedSkillsList.length]);

  const canContinue = !validationHint;

  const handleNext = () => {
    if (!canContinue) return;
    updateConfig({
      track: 'role',
      interviewType: 'Technical',
      role: selectedRoleObj?.id || config.role,
      roleTitle: selectedRoleObj?.name || config.roleTitle,
      selectedTechnologies: selectedSkillsList,
      difficulty,
      language,
      duration: questionEstimate.durationMinutes,
      codingRound: codingEnabled,
      codingSource: codingEnabled ? 'dsaProblems' : null,
      adaptiveFollowUps: followUpsEnabled,
      questionCount: questionEstimate.totalQuestions,
      deduplicateQuestions: true,
      balanceSkills: true,
    });
    setStage('interviewer-select');
  };

  // Sub-track delegation
  if (track === 'core') return <CoreSubjectConfiguration />;
  if (track === 'skill') return <SkillBasedConfiguration />;
  if (track === 'resume') return <ResumeBasedConfiguration />;
  if (track === 'hr' || config.interviewType === 'HR') return <HRBehavioralConfiguration />;

  const queryNorm = roleSkillQuery.trim().toLowerCase();
  const filterSkillItem = ({ skill }) => {
    if (queryNorm && !skill.toLowerCase().includes(queryNorm)) return false;
    if (roleSkillFilter === 'selected' && !selectedSkillsList.includes(skill)) return false;
    return true;
  };
  const visibleCore = roleSkillFilter === 'additional' ? [] : coreRoleSkills.filter(filterSkillItem);
  const visibleAdditional =
    roleSkillFilter === 'core'
      ? []
      : additionalRoleSkills.filter(
          (item) =>
            filterSkillItem(item) &&
            (additionalCatFilter === 'all' || item.category === additionalCatFilter)
        );

  const summaryRows = [
    { label: 'Role', value: selectedRoleObj?.name || 'Select Role', icon: Briefcase },
    {
      label: 'Selected Skills',
      value: `${selectedSkillsList.length} selected`,
      chips: selectedSkillsList,
      icon: Layers,
    },
    {
      label: 'Question Source',
      value: config.questionSource === 'ai-generated' ? 'AI Generated' : 'Question Bank',
      icon: Database,
    },
    { label: 'Difficulty Level', value: difficulty, icon: Gauge },
    { label: 'Duration', value: `${questionEstimate.durationMinutes} min`, icon: Clock },
    { label: 'Estimated Questions', value: String(questionEstimate.totalQuestions), icon: HelpCircle },
    { label: 'Language', value: language, icon: Globe2 },
    { label: 'Follow-up Questions', value: followUpsEnabled ? 'On' : 'Off', icon: MessageSquarePlus },
    {
      label: 'Coding Questions',
      value: codingEnabled ? `On (~${questionEstimate.estimatedCoding})` : 'Off',
      icon: Code2,
    },
  ];

  const leftColumn = (
    <>
      {/* 01. ROLE-BASED INTERVIEW & ROLE SELECTOR */}
      <ConfigSectionCard
        step="01"
        title="Job Role"
        subtitle="Choose your target job role from verified industry sectors."
        rightSlot={
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-400/25 tabular-nums">
            {rolesLoading && rolesList.length === 0
              ? 'Loading roles...'
              : `${rolesList.length} roles · ${INTERVIEW_SECTORS.length} sectors`}
          </span>
        }
      >
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-center">
          <div className="xl:col-span-7">
            <label id="target-job-role-label" htmlFor="target-job-role-select" className="sr-only">
              Target Job Role
            </label>
            <RoleSelectDropdown
              value={selectedRoleObj?.id}
              rolesList={rolesList}
              selectedRole={selectedRoleObj}
              onChange={(found) => {
                const essentials = getEssentialSkillsForRole(found);
                setRoleSkillQuery('');
                setRoleSkillFilter('all');
                setAdditionalCatFilter('all');
                updateConfig({
                  role: found.id,
                  roleTitle: found.name,
                  selectedTechnologies: essentials,
                  skillsInitialized: true,
                });
              }}
            />
          </div>
          {selectedRoleObj?.description && (
            <div className="xl:col-span-5 px-3.5 py-2.5 rounded-xl bg-slate-50/80 dark:bg-[#192234]/65 border border-slate-200/75 dark:border-[#303C50]">
              <p className="text-xs text-[#64748B] dark:text-[#A8B5CA] leading-relaxed line-clamp-2">
                {selectedRoleObj.description}
              </p>
            </div>
          )}
        </div>
      </ConfigSectionCard>

      {/* 02. ROLE-MAPPED SKILLS (CORE & ADDITIONAL) */}
      <ConfigSectionCard
        step="02"
        title="Select Skills"
        subtitle={`Customize core and complementary skills mapped for ${selectedRoleObj?.name || 'this role'}.`}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddMoreSkills((v) => !v)}
              className="min-h-[38px] px-3 rounded-lg border border-blue-200 dark:border-blue-500/35 bg-blue-50/80 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100/80 dark:hover:bg-blue-500/25 transition-colors cursor-pointer inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{showAddMoreSkills ? 'Done' : 'Add skills'}</span>
            </button>
            <button
              type="button"
              onClick={() => updateConfig({ selectedTechnologies: allMappedRoleSkills, skillsInitialized: true })}
              className="min-h-[38px] px-3 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#192234] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-400/60 transition-colors cursor-pointer"
            >
              Select all
            </button>
            <button
              type="button"
              disabled={selectedSkillsList.length === 0}
              onClick={() => updateConfig({ selectedTechnologies: [], skillsInitialized: true })}
              className="min-h-[38px] px-3 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] text-xs font-semibold text-slate-600 dark:text-[#B4BFD6] hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-40 cursor-pointer"
            >
              Clear
            </button>
          </div>
        }
      >
        {/* Search & Filter Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={roleSkillQuery}
              onChange={(e) => setRoleSkillQuery(e.target.value)}
              placeholder={`Search ${selectedRoleObj?.name || 'role'} skills...`}
              aria-label="Search mapped skills"
              className="w-full min-h-[44px] pl-10 pr-9 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/75 dark:bg-[#0E1422] text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            />
            {roleSkillQuery && (
              <button
                type="button"
                onClick={() => setRoleSkillQuery('')}
                aria-label="Clear skill search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filter role skills"
            className="choice-buttons flex flex-wrap items-center shrink-0"
          >
            {[
              { id: 'all', label: 'All' },
              { id: 'core', label: 'Core' },
              { id: 'additional', label: 'Additional' },
              { id: 'selected', label: `Selected (${selectedSkillsList.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={roleSkillFilter === tab.id}
                onClick={() => setRoleSkillFilter(tab.id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  roleSkillFilter === tab.id
                    ? 'bg-white dark:bg-blue-600 text-blue-700 dark:text-[#F8FAFC] shadow-2xs'
                    : 'text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Inline Add More Skills Bar */}
        {showAddMoreSkills && (
          <div className="p-3.5 rounded-xl bg-slate-50/90 dark:bg-[#192234]/70 border border-[#DCE3EE] dark:border-[#303C50] space-y-2.5">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="text"
                value={customSkillInput}
                onChange={(e) => setCustomSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomSkill(customSkillInput);
                  }
                }}
                placeholder="Type a custom skill (e.g., GraphQL, Kafka, Terraform)..."
                aria-label="Add custom skill"
                className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#0E1422] text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              />
              <button
                type="button"
                onClick={() => handleAddCustomSkill(customSkillInput)}
                disabled={!customSkillInput.trim()}
                className="min-h-[44px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold disabled:opacity-45 cursor-pointer"
              >
                Add Skill
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {POPULAR_TECHNOLOGIES.filter((s) => !selectedSkillsList.includes(s))
                .slice(0, 10)
                .map((tech) => (
                  <button
                    key={tech}
                    type="button"
                    onClick={() => handleToggleSkill(tech)}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg text-[11.5px] font-medium border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#151C2C] text-slate-700 dark:text-[#A8B5CA] hover:border-blue-400 cursor-pointer"
                  >
                    + {tech}
                  </button>
                ))}
            </div>
          </div>
        )}

        {(() => {
          if (visibleCore.length === 0 && visibleAdditional.length === 0) {
            return (
              <p className="py-5 text-center text-xs sm:text-sm text-slate-500 dark:text-[#B4BFD6] rounded-xl bg-slate-50 dark:bg-[#192234]/50 border border-slate-200/75 dark:border-[#303C50]">
                No skills match your current search or filter.
              </p>
            );
          }

          const renderSkillPanel = (title, hint, items, gridCols, extraHeader = null) => (
            <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-[#192234]/50 border border-[#DCE3EE] dark:border-[#303C50] space-y-2 h-full">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-[#F4F6FC]">{title}</h3>
                  <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6]">{hint}</p>
                </div>
                {extraHeader || (
                  <span className="text-[11px] font-semibold text-blue-600 dark:text-[#6685FF] tabular-nums">
                    {items.filter((x) => selectedSkillsList.includes(x.skill)).length}/{items.length}
                  </span>
                )}
              </div>
              <div className={`grid ${gridCols} gap-2 max-h-44 overflow-y-auto overscroll-contain pr-0.5`}>
                {items.map(({ skill, category }) => (
                  <RoleSkillCard
                    key={skill}
                    skill={skill}
                    category={category}
                    selected={selectedSkillsList.includes(skill)}
                    onToggle={handleToggleSkill}
                  />
                ))}
              </div>
            </div>
          );

          return (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
              {visibleCore.length > 0 && (
                <div className={visibleAdditional.length > 0 ? 'md:col-span-5' : 'md:col-span-12'}>
                  {renderSkillPanel(
                    'Core Skills',
                    'Essential skills for this role',
                    visibleCore,
                    visibleAdditional.length > 0
                      ? 'grid-cols-1 min-[380px]:grid-cols-2'
                      : 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4'
                  )}
                </div>
              )}

              {visibleAdditional.length > 0 && (
                <div className={visibleCore.length > 0 ? 'md:col-span-7' : 'md:col-span-12'}>
                  {renderSkillPanel(
                    'Additional Skills',
                    'Broaden your preparation',
                    visibleAdditional,
                    'grid-cols-1 min-[380px]:grid-cols-2 xl:grid-cols-3',
                    additionalCategories.length > 1 ? (
                      <select
                        aria-label="Filter additional skills by category"
                        value={additionalCatFilter}
                        onChange={(e) => setAdditionalCatFilter(e.target.value)}
                        className="min-h-[32px] px-2.5 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#151C2C] text-[11px] font-medium text-slate-700 dark:text-[#F4F6FC] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-[#6685FF]"
                      >
                        <option value="all">All Categories</option>
                        {additionalCategories.map((cat) => (
                          <option key={cat} value={cat}>
                            {formatCategoryLabel(cat)}
                          </option>
                        ))}
                      </select>
                    ) : null
                  )}
                </div>
              )}
            </div>
          );
        })()}
      </ConfigSectionCard>

      {/* 03. QUESTION SOURCE */}
      <QuestionSourceSelector
        stepNumber="03"
        value={config.questionSource || 'question-bank'}
        onChange={(val) => updateConfig({ questionSource: val })}
      />

      {/* 04. INTERVIEW SETTINGS (Difficulty, Duration, Language, Follow-ups, Coding) */}
      <InterviewPreferencesCard
        stepNumber="04"
        title="Interview Settings"
        subtitle="Configure difficulty, duration, language, and interview behavior."
        includeDifficulty
        difficulty={difficulty}
        onDifficultyChange={(val) => updateConfig({ difficulty: val })}
        duration={duration}
        onDurationChange={(mins) => updateConfig({ duration: mins })}
        language={language}
        onLanguageChange={(lang) => updateConfig({ language: lang })}
        followUpsEnabled={followUpsEnabled}
        onFollowUpsChange={(next) => updateConfig({ adaptiveFollowUps: next })}
        showCodingToggle
        codingEnabled={codingEnabled}
        onCodingChange={(next) => updateConfig({ codingRound: next })}
        estimatedCodingCount={questionEstimate.estimatedCoding}
      />
    </>
  );

  const overviewCard = (
    <SessionOverviewCard
      trackLabel="Role-Based"
      rows={summaryRows}
      durationMinutes={questionEstimate.durationMinutes}
      estimatedQuestions={questionEstimate.totalQuestions}
      estimatedCoding={questionEstimate.estimatedCoding}
      codingEnabled={codingEnabled}
      validationHint={validationHint}
      canContinue={canContinue}
      onContinue={handleNext}
    />
  );

  const mobileStickyAction = (
    <MobileStickyContinueBar
      durationMinutes={questionEstimate.durationMinutes}
      estimatedQuestions={questionEstimate.totalQuestions}
      validationHint={validationHint}
      canContinue={canContinue}
      onContinue={handleNext}
    />
  );

  return (
    <InterviewConfigShell
      title="Configure Role-Based Interview"
      subtitle="Set up your AI interview session by choosing the target role, mapped skills, and session preferences."
      trackBadge="Role-Based Interview"
      backLabel="Back"
      onBack={() => setStage('dashboard')}
      leftColumn={leftColumn}
      overviewCard={overviewCard}
      mobileStickyAction={mobileStickyAction}
    />
  );
};

export default InterviewConfiguration;
