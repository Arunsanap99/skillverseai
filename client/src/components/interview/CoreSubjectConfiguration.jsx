import React, { useState, useMemo, useEffect } from 'react';
import {
  Check,
  AlertCircle,
  BookOpen,
  Cpu,
  Database,
  Network,
  Boxes,
  Layers,
  Code,
  Gauge,
  Clock,
  HelpCircle,
  Globe2,
  MessageSquarePlus,
  Loader2,
} from 'lucide-react';
import { getDb } from '../../services/firebase';
const loadFs = () => Promise.all([getDb(), import('firebase/firestore')]);
import { useInterviewStore } from '../../stores/useInterviewStore';
import { CORE_SUBJECTS } from '../../data/interviewCatalogData';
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

const EXTRA_CORE_SUBJECTS = [
  {
    id: 'theory-of-computation',
    name: 'Theory of Computation',
    description: 'Automata, formal languages, computability, and complexity.',
    topics: ['DFA & NFA', 'Regular Expressions', 'Context-Free Grammars', 'Turing Machines & Decidability'],
  },
  {
    id: 'compiler-design',
    name: 'Compiler Design',
    description: 'Lexical analysis, parsing, optimization, and code generation.',
    topics: ['Lexical Analysis', 'Top-Down & Bottom-Up Parsing', 'Syntax-Directed Translation', 'Code Optimization'],
  },
];

// Crisp, non-truncated titles & descriptions matching approved reference cards
const SUBJECT_DISPLAY_OVERRIDES = {
  dsa: {
    name: 'Data Structures & Algorithms',
    description: 'Arrays, linked lists, trees, graphs, sorting, and algorithm design.',
  },
  oop: {
    name: 'Object-Oriented Programming (OOP)',
    description: 'Encapsulation, inheritance, polymorphism, and design patterns.',
  },
  dbms: {
    name: 'Database Management Systems (DBMS)',
    description: 'ACID properties, normalization, indexing, and transaction management.',
  },
  os: {
    name: 'Operating Systems',
    description: 'Process management, scheduling, virtual memory, and deadlocks.',
  },
  networks: {
    name: 'Computer Networks',
    description: 'OSI & TCP/IP layers, routing, DNS, HTTP/HTTPS, and security.',
  },
  sql: {
    name: 'SQL & Query Optimization',
    description: 'SQL queries, joins, aggregations, indexes, and query optimization.',
  },
  'system-design': {
    name: 'System Design',
    description: 'Scalability, load balancing, caching, sharding, and high-level design.',
  },
  'software-engineering': {
    name: 'Software Engineering',
    description: 'SDLC, Agile, requirements, testing, and code quality.',
  },
  'computer-architecture': {
    name: 'Computer Architecture',
    description: 'CPU architecture, instruction sets, pipelining, and memory hierarchy.',
  },
  'distributed-systems': {
    name: 'Distributed Systems',
    description: 'Consensus (Raft/Paxos), replication, consistency, and fault tolerance.',
  },
  'web-fundamentals': {
    name: 'Web Fundamentals',
    description: 'DOM, rendering, events, cookies, sessions, and web security.',
  },
  'programming-fundamentals': {
    name: 'Programming Fundamentals',
    description: 'Variables, conditionals, loops, functions, and recursion.',
  },
  'theory-of-computation': {
    name: 'Theory of Computation',
    description: 'Automata, formal languages, computability, and complexity.',
  },
  'compiler-design': {
    name: 'Compiler Design',
    description: 'Lexical analysis, parsing, optimization, and code generation.',
  },
};

const DsaNodesIcon = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="5.5" r="2.2" />
    <circle cx="6.5" cy="17.5" r="2.2" />
    <circle cx="17.5" cy="17.5" r="2.2" />
    <path d="M12 7.7V11.5M12 11.5L7.6 15.6M12 11.5L16.4 15.6" />
  </svg>
);

const SqlDbIcon = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <ellipse cx="10.5" cy="5.5" rx="6.5" ry="2.5" />
    <path d="M4 5.5v9c0 1.38 2.91 2.5 6.5 2.5M4 10c0 1.38 2.91 2.5 6.5 2.5M17 5.5v5.5" />
    <rect x="11.5" y="13.5" width="10.5" height="6.5" rx="1.6" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.4" />
    <text x="16.75" y="18.1" textAnchor="middle" fill="currentColor" stroke="none" fontSize="5" fontWeight="700" fontFamily="sans-serif">SQL</text>
  </svg>
);

const SoftwareEngIcon = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
    <path d="M9.5 9.5L6.5 12l3 2.5M14.5 9.5l3 2.5-3 2.5M12.8 8.8l-1.6 6.4" />
  </svg>
);

const ArchitectureChipIcon = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="6" y="6" width="12" height="12" rx="2" />
    <rect x="9.5" y="9.5" width="5" height="5" rx="0.8" />
    <path d="M9 3v3M12 3v3M15 3v3M9 18v3M12 18v3M15 18v3M3 9h3M3 12h3M3 15h3M18 9h3M18 12h3M18 15h3" />
  </svg>
);

const DistributedMeshIcon = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="5.5" r="2.3" />
    <circle cx="6" cy="17.5" r="2.3" />
    <circle cx="18" cy="17.5" r="2.3" />
    <path d="M10.7 7.5L7.2 15.4M13.3 7.5l3.5 7.9M8.3 17.5h7.4" />
  </svg>
);

const WebWindowIcon = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="3" y="4" width="18" height="14.5" rx="2.2" />
    <path d="M3 8.5h18" />
    <path d="M13.5 12.2l5 2.4-2.1.8-.9 2.2-2-5.4z" fill="currentColor" fillOpacity="0.2" />
  </svg>
);

const AutomataIcon = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="6" cy="12" r="2.7" />
    <circle cx="18" cy="12" r="2.7" />
    <path d="M8.7 12h6.2M13 9.7L15.3 12 13 14.3" />
  </svg>
);

const CompilerGearIcon = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);

const SUBJECT_ICONS = {
  dsa: DsaNodesIcon,
  oop: Boxes,
  dbms: Database,
  os: Cpu,
  networks: Network,
  sql: SqlDbIcon,
  'system-design': Layers,
  'software-engineering': SoftwareEngIcon,
  'computer-architecture': ArchitectureChipIcon,
  'distributed-systems': DistributedMeshIcon,
  'web-fundamentals': WebWindowIcon,
  'programming-fundamentals': Code,
  'theory-of-computation': AutomataIcon,
  'compiler-design': CompilerGearIcon,
};

export const CoreSubjectConfiguration = () => {
  const { config = {}, updateConfig, setStage } = useInterviewStore();

  const [subjects, setSubjects] = useState([]);
  const [subjectsLoading, setSubjectsLoading] = useState(true);
  const [subjectsError, setSubjectsError] = useState('');

  const [subjectTopics, setSubjectTopics] = useState([]);
  const [topicsLoading, setTopicsLoading] = useState(false);

  // Enforce theory-only for Core Subject interviews; preserve user choices across navigation
  useEffect(() => {
    if (!config.coreSubjectInitialized) {
      updateConfig({
        selectedCoreSubjects: Array.isArray(config.selectedCoreSubjects) && config.selectedCoreSubjects.length === 1
          ? config.selectedCoreSubjects
          : ['dsa'],
        selectedCoreTopics: [],
        coreTopicMode: 'entire',
        codingRound: false,
        coreSubjectInitialized: true,
      });
    } else if (config.codingRound) {
      updateConfig({ codingRound: false });
    }
  }, [config.coreSubjectInitialized, config.codingRound, config.selectedCoreSubjects, updateConfig]);

  // Load core subjects from Firestore (coreSubjects / interviewCoreSubjects) merged with catalog
  useEffect(() => {
    let cancelled = false;
    const loadSubjects = async () => {
      setSubjectsLoading(true);
      setSubjectsError('');

      const mergedMap = new Map();
      [...CORE_SUBJECTS, ...EXTRA_CORE_SUBJECTS].forEach((subj) => {
        const displayOverride = SUBJECT_DISPLAY_OVERRIDES[subj.id];
        mergedMap.set(subj.id, displayOverride ? { ...subj, ...displayOverride } : subj);
      });

      try {
        const [db, { collection, getDocs }] = await loadFs();
      if (db) {
          for (const colName of ['coreSubjects', 'interviewCoreSubjects']) {
            try {
              const snap = await getDocs(collection(db, colName));
              if (!snap.empty) {
                snap.forEach((docSnap) => {
                  const data = docSnap.data() || {};
                  const id = data.id || docSnap.id;
                  const existing = mergedMap.get(id) || {};
                  const displayOverride = SUBJECT_DISPLAY_OVERRIDES[id] || {};
                  mergedMap.set(id, {
                    ...existing,
                    id,
                    name: displayOverride.name || data.name || data.title || existing.name || id,
                    description: displayOverride.description || existing.description || data.description || '',
                    topics:
                      Array.isArray(data.topics) && data.topics.length > 0
                        ? data.topics
                        : existing.topics || [],
                  });
                });
              }
            } catch (_) {
              // Collection may not exist in all environments
            }
          }
        }
      } catch (_) {
        if (!cancelled) {
          setSubjectsError('Unable to reach Firestore right now. Showing verified core subjects.');
        }
      } finally {
        if (!cancelled) {
          setSubjects(Array.from(mergedMap.values()));
          setSubjectsLoading(false);
        }
      }
    };
    loadSubjects();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedSubjectId =
    Array.isArray(config.selectedCoreSubjects) && config.selectedCoreSubjects.length > 0
      ? config.selectedCoreSubjects[0]
      : null;

  const selectedSubjectObj = useMemo(
    () => subjects.find((s) => s.id === selectedSubjectId) || subjects[0] || null,
    [subjects, selectedSubjectId]
  );

  // Load relevant topics dynamically from Firestore for selected subject
  useEffect(() => {
    let cancelled = false;
    const loadTopics = async () => {
      if (!selectedSubjectObj) {
        setSubjectTopics([]);
        return;
      }
      setTopicsLoading(true);
      const topicSet = new Set(Array.isArray(selectedSubjectObj.topics) ? selectedSubjectObj.topics : []);

      try {
        const [db, { collection, getDocs, query, where, limit }] = await loadFs();
        if (db) {
          const qRef = collection(db, 'interviewQuestions');
          const queries = [
            query(qRef, where('roleSlug', '==', selectedSubjectObj.id), limit(40)),
            query(qRef, where('subject', '==', selectedSubjectObj.name), limit(40)),
            query(qRef, where('category', '==', selectedSubjectObj.name), limit(40)),
          ];
          const results = await Promise.allSettled(queries.map((q) => getDocs(q)));
          results.forEach((res) => {
            if (res.status === 'fulfilled' && !res.value.empty) {
              res.value.forEach((docSnap) => {
                const d = docSnap.data() || {};
                if (typeof d.topic === 'string' && d.topic.trim()) topicSet.add(d.topic.trim());
                if (Array.isArray(d.topics)) {
                  d.topics.forEach((t) => {
                    if (typeof t === 'string' && t.trim()) topicSet.add(t.trim());
                  });
                }
              });
            }
          });
        }
      } catch (_) {
        // Use subject default topics gracefully
      } finally {
        if (!cancelled) {
          setSubjectTopics(Array.from(topicSet));
          setTopicsLoading(false);
        }
      }
    };
    loadTopics();
    return () => {
      cancelled = true;
    };
  }, [selectedSubjectObj]);

  const topicMode = config.coreTopicMode === 'specific' ? 'specific' : 'entire';
  const selectedTopics = Array.isArray(config.selectedCoreTopics) ? config.selectedCoreTopics : [];

  const difficulty = normalizeDifficultyValue(config.difficulty);
  const language = LANGUAGE_OPTIONS.includes(config.language) ? config.language : 'English';
  const duration = normalizeDurationValue(config.duration || 30);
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

  const handleSelectSubject = (subj) => {
    updateConfig({
      selectedCoreSubjects: [subj.id], // Single selection enforced
      selectedCoreTopics: [],
      coreTopicMode: 'entire',
      codingRound: false,
      coreSubjectInitialized: true,
    });
  };

  const handleToggleTopic = (topic) => {
    const exists = selectedTopics.includes(topic);
    const updated = exists ? selectedTopics.filter((t) => t !== topic) : [...selectedTopics, topic];
    updateConfig({ selectedCoreTopics: updated });
  };

  const validationHint = useMemo(() => {
    if (!selectedSubjectObj) return 'Select one core computer science subject to continue.';
    if (topicMode === 'specific' && selectedTopics.length === 0) {
      return 'Select at least 1 topic or switch to Entire Subject.';
    }
    return '';
  }, [selectedSubjectObj, topicMode, selectedTopics.length]);

  const canContinue = !validationHint;

  const handleNext = () => {
    if (!canContinue) return;
    updateConfig({
      track: 'core',
      interviewType: 'Technical',
      codingRound: false,
      difficulty,
      language,
      duration: estimate.durationMinutes,
      adaptiveFollowUps: followUpsEnabled,
      questionCount: estimate.totalQuestions,
      selectedCoreSubjects: [selectedSubjectObj.id],
      selectedCoreTopics: topicMode === 'entire' ? [] : selectedTopics,
    });
    setStage('interviewer-select');
  };

  const summaryRows = [
    {
      label: 'Core Subject',
      value: selectedSubjectObj?.name || 'Select a subject',
      icon: BookOpen,
    },
    {
      label: 'Topic Coverage',
      value: topicMode === 'entire' ? 'Entire Subject' : `${selectedTopics.length} Topics`,
      chips: topicMode === 'specific' ? selectedTopics : [],
      icon: Layers,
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
    { label: 'Follow-up Questions', value: followUpsEnabled ? 'Enabled' : 'Disabled', icon: MessageSquarePlus },
  ];

  const banner = subjectsError ? (
    <div
      role="status"
      className="px-4 py-3 rounded-xl border border-amber-200/90 dark:border-amber-700/40 bg-amber-50/80 dark:bg-amber-950/25 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300"
    >
      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>{subjectsError}</span>
    </div>
  ) : null;

  const leftColumn = (
    <>
      {/* 01. CHOOSE A CORE SUBJECT (SINGLE SELECTION) */}
      <ConfigSectionCard
        step="01"
        title="Choose a Core Subject"
        subtitle="Select one primary computer science subject for your theory assessment."
        rightSlot={
          !subjectsLoading && subjects.length > 0 && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 dark:bg-[#1E2A4A] text-blue-700 dark:text-[#748BFF] border border-blue-200/80 dark:border-[#344A7A] shrink-0 tabular-nums">
              {subjects.length} {subjects.length === 1 ? 'Subject' : 'Subjects'}
            </span>
          )
        }
      >
        {subjectsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="h-28 rounded-xl border border-[#DCE3EE] dark:border-[#34435E] bg-slate-100/70 dark:bg-[#1B243C] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div
            role="radiogroup"
            aria-label="Core computer science subjects"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
          >
            {subjects.map((subj) => {
              const Icon = SUBJECT_ICONS[subj.id] || BookOpen;
              const isSelected = selectedSubjectObj?.id === subj.id;
              return (
                <button
                  key={subj.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleSelectSubject(subj)}
                  className={`relative h-full text-left p-3.5 rounded-xl border transition-all duration-150 motion-reduce:transition-none cursor-pointer flex flex-col justify-start gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-[#748BFF] ${
                    isSelected
                      ? 'border-blue-600 dark:border-[#4E6BFF] bg-blue-50/90 dark:bg-gradient-to-br dark:from-[#202E57] dark:to-[#17213F] shadow-[0_0_0_1px_rgba(37,99,235,0.18)] dark:shadow-[0_0_22px_rgba(78,107,255,0.18),inset_0_1px_0_rgba(255,255,255,0.06)]'
                      : 'border-[#DCE3EE] dark:border-[#2C3A57] bg-white dark:bg-[#172036]/90 hover:border-blue-400/70 dark:hover:border-[#4B6191] hover:bg-slate-50/90 dark:hover:bg-[#1B2641]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <span
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-blue-600/12 dark:bg-[#2A3B6A] text-blue-600 dark:text-[#748BFF] border-blue-300/80 dark:border-[#4E6BFF]/50'
                            : 'bg-slate-50 dark:bg-[#1E2945] text-blue-600 dark:text-[#6883FF] border-[#DCE3EE] dark:border-[#2E3C5C]'
                        }`}
                        aria-hidden="true"
                      >
                        <Icon className="w-[18px] h-[18px]" />
                      </span>
                      <span className="text-[13px] sm:text-[13.5px] font-semibold text-slate-900 dark:text-[#F4F6FC] leading-[1.28] break-words">
                        {subj.name}
                      </span>
                    </div>

                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="w-5 h-5 rounded-full bg-blue-600 dark:bg-[#4E6BFF] text-white flex items-center justify-center shrink-0 shadow-xs"
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </div>

                  <p className="text-[11.5px] text-slate-600 dark:text-[#9EADCA] leading-[1.42]">
                    {subj.description}
                  </p>
                </button>
              );
            })}
          </div>
        )}

        {/* Topic Coverage Controls */}
        {selectedSubjectObj && (
          <div className="pt-3 border-t border-slate-100 dark:border-[#303C50] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Topic Coverage — {selectedSubjectObj.name}
              </span>
              <div
                role="radiogroup"
                aria-label="Topic coverage mode"
                className="choice-buttons inline-flex"
              >
                {[
                  { id: 'entire', label: 'Entire Subject' },
                  { id: 'specific', label: 'Specific Topics' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={topicMode === opt.id}
                    onClick={() => updateConfig({ coreTopicMode: opt.id })}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      topicMode === opt.id
                        ? 'bg-white dark:bg-blue-600 text-blue-700 dark:text-[#F8FAFC] shadow-2xs'
                        : 'text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {topicMode === 'specific' && (
              <div className="p-3 rounded-xl bg-slate-50/90 dark:bg-[#192234]/60 border border-[#DCE3EE] dark:border-[#303C50]">
                {topicsLoading ? (
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-[#B4BFD6] py-1">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    <span>Loading subject topics...</span>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {subjectTopics.map((topic) => {
                      const active = selectedTopics.includes(topic);
                      return (
                        <button
                          key={topic}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleToggleTopic(topic)}
                          className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                            active
                              ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                              : 'bg-white dark:bg-[#151C2C] text-slate-700 dark:text-slate-200 border-[#DCE3EE] dark:border-[#303C50] hover:border-blue-400/60'
                          }`}
                        >
                          {active && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                          <span>{topic}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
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

      {/* 04. INTERVIEW PREFERENCES (NO Coding Challenges in Core Subject) */}
      <InterviewPreferencesCard
        stepNumber="04"
        title="Interview Preferences"
        subtitle="Configure session duration, interview language, and follow-up probing."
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
      trackLabel="Core Subject"
      rows={summaryRows}
      durationMinutes={estimate.durationMinutes}
      estimatedQuestions={estimate.totalQuestions}
      codingEnabled={false}
      validationHint={validationHint}
      canContinue={canContinue}
      onContinue={handleNext}
    />
  );

  const mobileStickyAction = (
    <MobileStickyContinueBar
      durationMinutes={estimate.durationMinutes}
      estimatedQuestions={estimate.totalQuestions}
      validationHint={validationHint}
      canContinue={canContinue}
      onContinue={handleNext}
    />
  );

  return (
    <InterviewConfigShell
      title="Core Subject Interview"
      subtitle="Assess your computer science fundamentals with a focused, theory-driven interview."
      trackBadge="Core Subject"
      backLabel="Back"
      onBack={() => setStage('dashboard')}
      banner={banner}
      leftColumn={leftColumn}
      overviewCard={overviewCard}
      mobileStickyAction={mobileStickyAction}
    />
  );
};

export default CoreSubjectConfiguration;
