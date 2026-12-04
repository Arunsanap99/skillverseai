import React, { useEffect, useState, useRef } from 'react';
import { motion, MotionConfig } from 'framer-motion';
import {
  Briefcase,
  BookOpen,
  Code2,
  FileText,
  Users,
  Calendar,
  CalendarDays,
  ArrowRight,
  ChevronRight,
  Clock,
  History,
  Check,
  Sparkles,
  Layers,
  Zap,
  Mic,
  Video,
  PhoneOff,
  Bell,
  Target,
  ShieldCheck,
} from 'lucide-react';
import { collection, getCountFromServer } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { api } from '../../services/api';
import { PRIMARY_ROLES, CORE_SUBJECTS, SKILL_CATEGORIES } from '../../data/interviewCatalogData';
import { INTERVIEWER_PERSONAS } from '../../data/interviewerPersonas';
import { useInterviewStore } from '../../stores/useInterviewStore';

const TOTAL_CATALOG_SKILLS = new Set(
  (Array.isArray(SKILL_CATEGORIES) ? SKILL_CATEGORIES : []).flatMap((c) => c.items || c.skills || [])
).size;

const HERO_ROTATING_PHRASES = [
  'Interview with confidence.',
  'Master your technical skills.',
  'Prepare for your dream role.',
  'Improve with every interview.',
  'Turn knowledge into opportunity.',
];

const HERO_TYPEWRITER_TIMING = {
  typeMs: 65,
  backspaceMs: 35,
  pauseCompleteMs: 2200,
  nextPhraseDelayMs: 350,
};

function useHeroTypewriter(phrases = HERO_ROTATING_PHRASES) {
  const [prefersReduced, setPrefersReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [charCount, setCharCount] = useState(() => (phrases[0] ? phrases[0].length : 0));
  const [phase, setPhase] = useState('pausing'); // 'typing' | 'pausing' | 'deleting' | 'waiting'

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setPrefersReduced(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (prefersReduced || !Array.isArray(phrases) || phrases.length === 0) {
      return undefined;
    }

    const currentPhrase = phrases[phraseIndex] || '';
    let timerId = null;

    if (phase === 'typing') {
      if (charCount < currentPhrase.length) {
        timerId = setTimeout(() => {
          setCharCount((c) => c + 1);
        }, HERO_TYPEWRITER_TIMING.typeMs);
      } else {
        setPhase('pausing');
      }
    } else if (phase === 'pausing') {
      timerId = setTimeout(() => {
        setPhase('deleting');
      }, HERO_TYPEWRITER_TIMING.pauseCompleteMs);
    } else if (phase === 'deleting') {
      if (charCount > 0) {
        timerId = setTimeout(() => {
          setCharCount((c) => c - 1);
        }, HERO_TYPEWRITER_TIMING.backspaceMs);
      } else {
        setPhase('waiting');
      }
    } else if (phase === 'waiting') {
      timerId = setTimeout(() => {
        setPhraseIndex((idx) => (idx + 1) % phrases.length);
        setCharCount(0);
        setPhase('typing');
      }, HERO_TYPEWRITER_TIMING.nextPhraseDelayMs);
    }

    return () => {
      if (timerId !== null) clearTimeout(timerId);
    };
  }, [prefersReduced, phrases, phraseIndex, charCount, phase]);

  const activePhrase = phrases[phraseIndex] || '';
  const visibleText = prefersReduced ? phrases[0] || '' : activePhrase.slice(0, charCount);

  return {
    visibleText,
    prefersReduced,
    fullCurrentPhrase: activePhrase,
  };
}

const TRACK_MAP = {
  role: 'role',
  core: 'core',
  skill: 'skill',
  resume: 'resume',
  hr: 'role',
};

/* ─── Count-Up Metric Hook ────────────────────────────────────────────────── */
function useAnimatedCount(target) {
  const [display, setDisplay] = useState(typeof target === 'number' ? target : 0);
  const prevRef = useRef(0);

  useEffect(() => {
    if (typeof target !== 'number' || Number.isNaN(target)) return undefined;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(target);
      prevRef.current = target;
      return undefined;
    }

    const startVal = prevRef.current;
    const diff = target - startVal;
    if (diff === 0) return undefined;

    const duration = 650;
    let rafId = 0;
    const startTime = performance.now();

    const step = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(startVal + diff * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        prevRef.current = target;
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target]);

  return display;
}

/* ─── Custom Crisp SVG Illustrations (Light & Dark Contrast Safe) ─────────── */
const RoleIllustration = () => (
  <svg viewBox="0 0 88 72" fill="none" className="w-20 h-16 shrink-0" aria-hidden="true">
    <rect x="8" y="20" width="44" height="34" rx="6" className="fill-blue-500/10 stroke-blue-600 dark:stroke-[#748BFF]" strokeWidth="1.75" />
    <path d="M22 20V14C22 12.3431 23.3431 11 25 11H35C36.6569 11 38 12.3431 38 14V20" className="stroke-blue-600 dark:stroke-[#748BFF]" strokeWidth="1.75" />
    <path d="M8 32H52" className="stroke-blue-600/60 dark:stroke-[#748BFF]/60" strokeWidth="1.5" />
    <rect x="27" y="29" width="6" height="6" rx="1.5" className="fill-blue-600 dark:fill-[#748BFF]" />
    <rect x="46" y="24" width="32" height="38" rx="5" className="fill-white dark:fill-[#1B243C] stroke-blue-600 dark:stroke-[#748BFF]" strokeWidth="1.75" />
    <circle cx="62" cy="36" r="5" className="fill-blue-500/20 stroke-blue-600 dark:stroke-[#748BFF]" strokeWidth="1.5" />
    <path d="M54 49H70M56 54H68" className="stroke-blue-600/75 dark:stroke-[#B4BFD6]" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const CoreSubjectIllustration = () => (
  <svg viewBox="0 0 88 72" fill="none" className="w-20 h-16 shrink-0" aria-hidden="true">
    <path d="M44 22C36 17 22 17 12 20V56C22 53 36 53 44 58C52 53 66 53 76 56V20C66 17 52 17 44 22Z" className="fill-violet-500/10 stroke-violet-600 dark:stroke-violet-400" strokeWidth="1.75" strokeLinejoin="round" />
    <path d="M44 22V58" className="stroke-violet-600 dark:stroke-violet-400" strokeWidth="1.75" />
    <path d="M20 29H36M20 36H36M20 43H32" className="stroke-violet-600/70 dark:stroke-violet-300/80" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M52 29H68M52 36H68M52 43H64" className="stroke-violet-600/70 dark:stroke-violet-300/80" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M44 9V14M33 11L36 15M55 11L52 15" className="stroke-violet-500 dark:stroke-violet-400" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

const SkillIllustration = () => (
  <svg viewBox="0 0 88 72" fill="none" className="w-20 h-16 shrink-0" aria-hidden="true">
    <rect x="10" y="13" width="68" height="46" rx="7" className="fill-cyan-500/10 stroke-cyan-600 dark:stroke-cyan-400" strokeWidth="1.75" />
    <path d="M10 24H78" className="stroke-cyan-600/60 dark:stroke-cyan-400/60" strokeWidth="1.5" />
    <circle cx="18" cy="18.5" r="1.8" className="fill-rose-400" />
    <circle cx="24" cy="18.5" r="1.8" className="fill-amber-400" />
    <circle cx="30" cy="18.5" r="1.8" className="fill-emerald-400" />
    <path d="M32 35L24 41.5L32 48" className="stroke-cyan-600 dark:stroke-cyan-300" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M56 35L64 41.5L56 48" className="stroke-cyan-600 dark:stroke-cyan-300" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M47 33L41 50" className="stroke-blue-600 dark:stroke-[#748BFF]" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const ResumeIllustration = () => (
  <svg viewBox="0 0 88 72" fill="none" className="w-20 h-16 shrink-0" aria-hidden="true">
    <rect x="18" y="10" width="42" height="52" rx="6" className="fill-amber-500/10 stroke-amber-600 dark:stroke-amber-400" strokeWidth="1.75" />
    <circle cx="31" cy="23" r="4.5" className="fill-amber-500/25 stroke-amber-600 dark:stroke-amber-400" strokeWidth="1.5" />
    <path d="M40 21H52M40 26H49M26 35H52M26 42H48M26 49H42" className="stroke-amber-600/75 dark:stroke-amber-300/80" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="59" cy="44" r="11" className="fill-white dark:fill-[#1B243C] stroke-amber-600 dark:stroke-amber-400" strokeWidth="1.75" />
    <path d="M67 52L76 61" className="stroke-amber-600 dark:stroke-amber-400" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

const HRIllustration = () => (
  <svg viewBox="0 0 88 72" fill="none" className="w-20 h-16 shrink-0" aria-hidden="true">
    <path d="M12 20C12 16.6863 14.6863 14 18 14H46C49.3137 14 52 16.6863 52 20V38C52 41.3137 49.3137 44 46 44H27L18 52V44H18C14.6863 44 12 41.3137 12 38V20Z" className="fill-rose-500/10 stroke-rose-600 dark:stroke-rose-400" strokeWidth="1.75" strokeLinejoin="round" />
    <path d="M36 30C36 27.2386 38.2386 25 41 25H69C71.7614 25 74 27.2386 74 30V46C74 48.7614 71.7614 51 69 51H66V58L58 51H41C38.2386 51 36 48.7614 36 46V30Z" className="fill-white dark:fill-[#1B243C] stroke-rose-600 dark:stroke-rose-400" strokeWidth="1.75" strokeLinejoin="round" />
    <circle cx="48" cy="38" r="1.8" className="fill-rose-600 dark:fill-rose-400" />
    <circle cx="55" cy="38" r="1.8" className="fill-rose-600 dark:fill-rose-400" />
    <circle cx="62" cy="38" r="1.8" className="fill-rose-600 dark:fill-rose-400" />
  </svg>
);

const UpcomingIllustration = () => (
  <svg viewBox="0 0 88 72" fill="none" className="w-20 h-16 shrink-0" aria-hidden="true">
    <rect x="12" y="16" width="52" height="44" rx="7" className="fill-indigo-500/10 stroke-indigo-600 dark:stroke-[#748BFF]" strokeWidth="1.75" />
    <path d="M12 28H64M26 11V19M50 11V19" className="stroke-indigo-600 dark:stroke-[#748BFF]" strokeWidth="1.75" strokeLinecap="round" />
    <rect x="21" y="35" width="7" height="6" rx="1.5" className="fill-indigo-600/35 dark:fill-[#748BFF]/40" />
    <rect x="33" y="35" width="7" height="6" rx="1.5" className="fill-indigo-600/35 dark:fill-[#748BFF]/40" />
    <rect x="21" y="45" width="7" height="6" rx="1.5" className="fill-indigo-600/35 dark:fill-[#748BFF]/40" />
    <circle cx="64" cy="48" r="13" className="fill-white dark:fill-[#1B243C] stroke-indigo-600 dark:stroke-[#748BFF]" strokeWidth="1.75" />
    <path d="M64 42V48.5L68.5 51" className="stroke-indigo-600 dark:stroke-[#748BFF]" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const MODES = [
  {
    id: 'role',
    eyebrow: 'ROLE PRACTICE',
    title: 'Role-Based Interview',
    sub: 'Practice for a specific job role with tailored questions and real-world scenarios.',
    Illustration: RoleIllustration,
    footer: [
      { icon: Briefcase, text: 'Job Role' },
      { icon: Layers, text: 'Real Scenarios' },
    ],
    accent: {
      eyebrow: 'text-blue-600 dark:text-[#6685FF]',
      selectedBorder: 'border-blue-600 dark:border-[#6685FF] ring-1 ring-blue-500/25 dark:ring-[#6685FF]/30 bg-blue-50/40 dark:bg-[#192234]',
      hoverBorder: 'hover:border-blue-400/75 dark:hover:border-[#526B99]/70',
      tint: 'from-blue-500/[0.06] via-transparent to-transparent dark:from-[#536DFE]/[0.12]',
    },
  },
  {
    id: 'core',
    eyebrow: 'SUBJECT PRACTICE',
    title: 'Core Subject Interview',
    sub: 'Strengthen your fundamentals with in-depth, subject-focused interviews.',
    Illustration: CoreSubjectIllustration,
    footer: [
      { icon: Layers, text: 'Concepts' },
      { icon: ShieldCheck, text: 'In-Depth Qs' },
    ],
    accent: {
      eyebrow: 'text-violet-600 dark:text-violet-400',
      selectedBorder: 'border-violet-600 dark:border-violet-400 ring-1 ring-violet-500/25 bg-violet-50/40 dark:bg-[#192234]',
      hoverBorder: 'hover:border-violet-400/75 dark:hover:border-violet-400/65',
      tint: 'from-violet-500/[0.06] via-transparent to-transparent dark:from-violet-500/[0.12]',
    },
  },
  {
    id: 'skill',
    eyebrow: 'SKILL PRACTICE',
    title: 'Skill-Based Interview',
    sub: 'Get evaluated on specific technical or professional skills with targeted questions.',
    Illustration: SkillIllustration,
    footer: [
      { icon: Code2, text: 'Technical Skills' },
      { icon: Target, text: 'Skill Assessment' },
    ],
    accent: {
      eyebrow: 'text-cyan-600 dark:text-cyan-400',
      selectedBorder: 'border-cyan-600 dark:border-cyan-400 ring-1 ring-cyan-500/25 bg-cyan-50/40 dark:bg-[#192234]',
      hoverBorder: 'hover:border-cyan-400/75 dark:hover:border-cyan-400/65',
      tint: 'from-cyan-500/[0.06] via-transparent to-transparent dark:from-cyan-500/[0.12]',
    },
  },
  {
    id: 'resume',
    eyebrow: 'RESUME PRACTICE',
    title: 'Resume-Based Interview',
    sub: 'Practice with questions tailored to your resume, projects, and experiences.',
    Illustration: ResumeIllustration,
    footer: [
      { icon: FileText, text: 'Your Resume' },
      { icon: Briefcase, text: 'Experience' },
    ],
    accent: {
      eyebrow: 'text-amber-600 dark:text-amber-400',
      selectedBorder: 'border-amber-600 dark:border-amber-400 ring-1 ring-amber-500/25 bg-amber-50/40 dark:bg-[#192234]',
      hoverBorder: 'hover:border-amber-400/75 dark:hover:border-amber-400/65',
      tint: 'from-amber-500/[0.06] via-transparent to-transparent dark:from-amber-500/[0.12]',
    },
  },
  {
    id: 'hr',
    eyebrow: 'HR PRACTICE',
    title: 'HR & Behavioral Interview',
    sub: 'Prepare for common HR and behavioral questions to showcase your fit and mindset.',
    Illustration: HRIllustration,
    footer: [
      { icon: Users, text: 'HR Questions' },
      { icon: Layers, text: 'Situational Qs' },
    ],
    accent: {
      eyebrow: 'text-rose-600 dark:text-rose-400',
      selectedBorder: 'border-rose-600 dark:border-rose-400 ring-1 ring-rose-500/25 bg-rose-50/40 dark:bg-[#192234]',
      hoverBorder: 'hover:border-rose-400/75 dark:hover:border-rose-400/65',
      tint: 'from-rose-500/[0.06] via-transparent to-transparent dark:from-rose-500/[0.12]',
    },
  },
  {
    id: 'upcoming',
    eyebrow: 'SCHEDULING',
    title: 'Upcoming Interviews',
    sub: 'Schedule and manage your upcoming interview practice sessions.',
    Illustration: UpcomingIllustration,
    footer: [
      { icon: Calendar, text: 'Schedule' },
      { icon: Bell, text: 'Reminders' },
    ],
    accent: {
      eyebrow: 'text-indigo-600 dark:text-[#6685FF]',
      selectedBorder: 'border-indigo-600 dark:border-[#6685FF] ring-1 ring-indigo-500/25 dark:ring-[#6685FF]/30 bg-indigo-50/40 dark:bg-[#192234]',
      hoverBorder: 'hover:border-indigo-400/75 dark:hover:border-[#526B99]/65',
      tint: 'from-indigo-500/[0.06] via-transparent to-transparent dark:from-[#536DFE]/[0.12]',
    },
  },
];

const StatCard = ({ icon: Icon, value, label, accentClass, isPending = false }) => {
  const numericTarget = typeof value === 'number' ? value : 0;
  const animatedValue = useAnimatedCount(numericTarget);

  return (
    <div className="rounded-[14px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#151C2C] hover:border-blue-400/70 dark:hover:border-[#526B99] p-4 flex items-center gap-3.5 transition-all duration-200 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none min-w-0">
      <div
        className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${accentClass}`}
        aria-hidden="true"
      >
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <div className="text-[19px] sm:text-[21px] font-bold tracking-tight text-slate-900 dark:text-[#F4F6FC] tabular-nums leading-tight truncate">
          {isPending ? (
            <span className="inline-block w-14 h-5 rounded bg-slate-200 dark:bg-[#192234] animate-pulse align-middle" aria-label="Loading count" />
          ) : (
            animatedValue.toLocaleString()
          )}
        </div>
        <div className="text-xs font-medium text-slate-500 dark:text-[#B4BFD6] truncate mt-0.5">
          {label}
        </div>
      </div>
    </div>
  );
};

export const InterviewDashboard = () => {
  const { history = [], isLoading, fetchInitialData, setStage, selectInterviewType } = useInterviewStore();
  const [selected, setSelected] = useState('role');
  const [liveCounts, setLiveCounts] = useState({
    roles: PRIMARY_ROLES.length,
    subjects: CORE_SUBJECTS.length + 2,
    skills: TOTAL_CATALOG_SKILLS,
    questions: null,
    interviewers: INTERVIEWER_PERSONAS.length,
  });

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  // Fetch actual real-time Firestore & API counts
  useEffect(() => {
    let cancelled = false;
    const loadCounts = async () => {
      try {
        const [statsRes, qFallbackRes, rolesSnap, qSnap, sSnap] = await Promise.allSettled([
          api.get('/interviews/stats', { timeout: 8000 }),
          api.get('/interviews/questions', { params: { limit: 1 }, timeout: 6000 }),
          db ? getCountFromServer(collection(db, 'interviewRoles')) : Promise.resolve(null),
          db ? getCountFromServer(collection(db, 'interviewQuestions')) : Promise.resolve(null),
          db ? getCountFromServer(collection(db, 'interview_skills')) : Promise.resolve(null),
        ]);
        if (cancelled) return;

        const apiStats = statsRes.status === 'fulfilled' ? statsRes.value?.data?.data : null;
        const qFallbackTotal =
          qFallbackRes.status === 'fulfilled'
            ? qFallbackRes.value?.data?.data?.total ||
              qFallbackRes.value?.data?.total ||
              qFallbackRes.value?.data?.totalQuestions ||
              0
            : 0;
        const fsRoles = rolesSnap.status === 'fulfilled' ? rolesSnap.value?.data?.()?.count : null;
        const fsQuestions = qSnap.status === 'fulfilled' ? qSnap.value?.data?.()?.count : null;
        const fsSkills = sSnap.status === 'fulfilled' ? sSnap.value?.data?.()?.count : null;

        setLiveCounts((prev) => ({
          roles: Math.max(prev.roles, fsRoles || 0, apiStats?.roles || 0),
          subjects: Math.max(prev.subjects, apiStats?.subjects || 0),
          skills: Math.max(prev.skills, fsSkills || 0, apiStats?.skills || 0),
          questions:
            Math.max(apiStats?.questions || 0, fsQuestions || 0, qFallbackTotal || 0) ||
            prev.questions,
          interviewers: Math.max(prev.interviewers, apiStats?.interviewers || 0),
        }));
      } catch {
        // Retain verified catalog counts when offline
      }
    };
    loadCounts();
    return () => {
      cancelled = true;
    };
  }, []);

  const heroPanelLeft = INTERVIEWER_PERSONAS[2] || INTERVIEWER_PERSONAS[0];
  const heroPanelRight = INTERVIEWER_PERSONAS[0];
  const { visibleText: typedHeadline, prefersReduced: reduceHeroMotion, fullCurrentPhrase } =
    useHeroTypewriter(HERO_ROTATING_PHRASES);

  const hasHistory = Array.isArray(history) && history.length > 0;
  const activeMode = selected ? MODES.find((m) => m.id === selected) : null;

  const start = () => {
    if (!selected) return;
    if (selected === 'upcoming') {
      setStage('upcoming');
      return;
    }
    if (selected === 'hr') {
      useInterviewStore.setState((s) => ({
        config: { ...s.config, track: 'role', interviewType: 'HR', interviewModes: ['HR'] },
        stage: 'configure',
      }));
      return;
    }
    selectInterviewType(TRACK_MAP[selected] || selected);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="w-full min-h-[calc(100vh-4.5rem)] bg-[#F5F7FB] dark:bg-[#0E1422] text-slate-900 dark:text-[#F4F6FC] transition-colors duration-150">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
          {/* ════════════════════════════════════════════════════════════════
              1. SPLIT HERO SECTION
          ════════════════════════════════════════════════════════════════ */}
          <section aria-labelledby="interview-hero-title" className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center pt-1">
            {/* Left Copy & Animated Headline */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 space-y-4 min-w-0"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border border-blue-200/90 dark:border-[#303C50] bg-blue-50/80 dark:bg-[#151C2C] text-blue-700 dark:text-[#6685FF]">
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>AI-powered interview practice</span>
              </div>

              <div className="space-y-1.5">
                <h1
                  id="interview-hero-title"
                  className="text-[24px] sm:text-[40px] xl:text-[46px] font-bold tracking-[-0.025em] leading-[1.15] sm:leading-[1.12] text-slate-900 dark:text-[#F4F6FC]"
                >
                  Practice with purpose.
                  <span
                    className="block mt-0.5 min-h-[2.3em] sm:min-h-[2.3em] xl:min-h-[1.22em]"
                    aria-live="off"
                  >
                    <span className="sr-only">{fullCurrentPhrase}</span>
                    <span
                      aria-hidden="true"
                      className="bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-500 dark:from-[#536DFE] dark:via-[#748BFF] dark:to-[#9BB0FF] bg-clip-text text-transparent"
                    >
                      {typedHeadline}
                    </span>
                    {!reduceHeroMotion && (
                      <motion.span
                        aria-hidden="true"
                        animate={{ opacity: [1, 1, 0, 0] }}
                        transition={{
                          duration: 0.9,
                          repeat: Infinity,
                          times: [0, 0.49, 0.5, 1],
                          ease: 'linear',
                        }}
                        className="inline-block w-[2.5px] sm:w-[3px] h-[0.86em] ml-1 align-middle rounded-full bg-blue-600 dark:bg-[#748BFF]"
                      />
                    )}
                  </span>
                </h1>

                {/* Subtle Animated Accent Underline */}
                <motion.div
                  aria-hidden="true"
                  initial={{ scaleX: 0, opacity: 0 }}
                  animate={{ scaleX: 1, opacity: 1 }}
                  transition={{ duration: 0.55, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                  className="origin-left h-[3px] w-44 sm:w-64 rounded-full bg-gradient-to-r from-blue-600 via-blue-400 to-transparent dark:from-[#536DFE] dark:via-[#748BFF] dark:to-transparent"
                />
              </div>

              <p className="text-[14px] sm:text-[16px] text-slate-600 dark:text-[#B4BFD6] max-w-xl leading-relaxed">
                Experience realistic interviews, sharpen your skills, and get feedback that moves you forward.
              </p>
            </motion.div>

            {/* Right Visual Panel: Actual Interviewers + Subtle Floating + Audio Waveform */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 relative flex flex-col items-center lg:items-end"
            >
              {/* Floating Panel Summary Pill */}
              <div className="mb-3 inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white/95 dark:bg-[#151C2C] text-xs shadow-sm self-end">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-[#F4F6FC]">
                  <Users className="w-3.5 h-3.5 text-blue-600 dark:text-[#6685FF]" aria-hidden="true" />
                  <span>Your AI interview panel</span>
                </span>
                <span className="h-3.5 w-px bg-slate-200 dark:bg-[#34435E]" aria-hidden="true" />
                <span className="font-semibold text-blue-600 dark:text-[#6685FF] tabular-nums">
                  {liveCounts.interviewers} AI interviewers
                </span>
              </div>

              {/* Dual Live Interviewer Frames */}
              <div className="relative w-full max-w-[470px] flex items-center justify-center sm:justify-end gap-3.5">
                {/* Subtle Orbital Background Ring */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-4 rounded-full border border-blue-500/15 dark:border-[#6685FF]/20"
                />

                {/* Left Portrait Frame */}
                <motion.div
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="relative w-[48%] aspect-[4/3] rounded-2xl overflow-hidden border border-[#DCE3EE] dark:border-[#303C50] bg-slate-200 dark:bg-[#151C2C] shadow-md"
                >
                  <img
                    src={heroPanelLeft.avatarUrl}
                    alt={heroPanelLeft.name}
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-11 bg-gradient-to-t from-slate-950/75 to-transparent flex items-end justify-center pb-2 gap-1.5">
                    <span className="w-6 h-6 rounded-full bg-white/15 backdrop-blur-xs text-white flex items-center justify-center" aria-hidden="true">
                      <Mic className="w-3 h-3" />
                    </span>
                    <span className="w-6 h-6 rounded-full bg-white/15 backdrop-blur-xs text-white flex items-center justify-center" aria-hidden="true">
                      <Video className="w-3 h-3" />
                    </span>
                    <span className="w-6 h-6 rounded-full bg-rose-500/90 text-white flex items-center justify-center" aria-hidden="true">
                      <PhoneOff className="w-3 h-3" />
                    </span>
                  </div>
                </motion.div>

                {/* Right Portrait Frame (Offset Slightly Lower) */}
                <motion.div
                  animate={{ y: [0, 4, 0] }}
                  transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                  className="relative w-[48%] aspect-[4/3] translate-y-3 rounded-2xl overflow-hidden border border-[#DCE3EE] dark:border-[#303C50] bg-slate-200 dark:bg-[#151C2C] shadow-md"
                >
                  <img
                    src={heroPanelRight.avatarUrl}
                    alt={heroPanelRight.name}
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-11 bg-gradient-to-t from-slate-950/75 to-transparent flex items-end justify-center pb-2 gap-1.5">
                    <span className="w-6 h-6 rounded-full bg-white/15 backdrop-blur-xs text-white flex items-center justify-center" aria-hidden="true">
                      <Mic className="w-3 h-3" />
                    </span>
                    <span className="w-6 h-6 rounded-full bg-white/15 backdrop-blur-xs text-white flex items-center justify-center" aria-hidden="true">
                      <Video className="w-3 h-3" />
                    </span>
                    <span className="w-6 h-6 rounded-full bg-rose-500/90 text-white flex items-center justify-center" aria-hidden="true">
                      <PhoneOff className="w-3 h-3" />
                    </span>
                  </div>
                </motion.div>
              </div>

              {/* Subtle Decorative Audio Waveform */}
              <div
                aria-hidden="true"
                className="mt-5 self-start lg:self-center flex items-center gap-[3px] h-5 px-2"
              >
                {[3, 6, 11, 7, 14, 18, 10, 15, 8, 12, 6, 9, 4, 7, 3].map((h, i) => (
                  <motion.span
                    key={i}
                    animate={{ scaleY: [0.55, 1.15, 0.55] }}
                    transition={{
                      duration: 2.1,
                      repeat: Infinity,
                      ease: 'easeInOut',
                      delay: i * 0.08,
                    }}
                    style={{ height: `${h}px` }}
                    className="w-[2.5px] rounded-full bg-blue-500/55 dark:bg-[#748BFF]/70 origin-center"
                  />
                ))}
              </div>
            </motion.div>
          </section>

          {/* ════════════════════════════════════════════════════════════════
              2. FIVE EQUAL-SIZED STATISTICS METRIC CARDS
          ════════════════════════════════════════════════════════════════ */}
          <section aria-label="Platform interview catalog statistics">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
              <StatCard
                icon={Briefcase}
                value={liveCounts.roles}
                label="Roles"
                accentClass="bg-blue-50 dark:bg-[#192234] border-blue-200/80 dark:border-[#303C50] text-blue-600 dark:text-[#6685FF]"
              />
              <StatCard
                icon={Layers}
                value={liveCounts.subjects}
                label="Subjects"
                accentClass="bg-indigo-50 dark:bg-[#192234] border-indigo-200/80 dark:border-[#303C50] text-indigo-600 dark:text-indigo-300"
              />
              <StatCard
                icon={Zap}
                value={liveCounts.skills}
                label="Skills"
                accentClass="bg-violet-50 dark:bg-[#192234] border-violet-200/80 dark:border-[#303C50] text-violet-600 dark:text-violet-300"
              />
              <StatCard
                icon={FileText}
                value={liveCounts.questions}
                isPending={liveCounts.questions === null}
                label="Questions"
                accentClass="bg-cyan-50 dark:bg-[#192234] border-cyan-200/80 dark:border-[#303C50] text-cyan-600 dark:text-cyan-300"
              />
              <StatCard
                icon={Users}
                value={liveCounts.interviewers}
                label="AI Interviewers"
                accentClass="bg-emerald-50 dark:bg-[#192234] border-emerald-200/80 dark:border-[#303C50] text-emerald-600 dark:text-emerald-300"
              />
            </div>
          </section>

          {/* ════════════════════════════════════════════════════════════════
              3. SIX ILLUSTRATED INTERVIEW MODE CARDS + CONTINUE BAR
          ════════════════════════════════════════════════════════════════ */}
          <section aria-labelledby="modes-heading" className="space-y-5">
            <div className="space-y-1">
              <h2
                id="modes-heading"
                className="text-[20px] sm:text-[23px] font-bold tracking-[-0.02em] text-slate-900 dark:text-[#F4F6FC]"
              >
                Choose your practice mode
              </h2>
              <p className="text-xs sm:text-[13.5px] text-slate-600 dark:text-[#B4BFD6]">
                Select an interview mode that fits your goal and get started with a personalized practice session.
              </p>
            </div>

            <div
              role="radiogroup"
              aria-label="Interview practice modes"
              className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5"
            >
              {MODES.map((m) => {
                const isSelected = selected === m.id;
                const Illustration = m.Illustration;

                return (
                  <div
                    key={m.id}
                    role="radio"
                    tabIndex={0}
                    aria-checked={isSelected}
                    onClick={() => setSelected(m.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected(m.id);
                      }
                    }}
                    className={`group relative flex flex-col justify-between rounded-[15px] border p-5 text-left transition-all duration-200 cursor-pointer overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-[#6685FF] hover:-translate-y-0.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:shadow-none ${isSelected
                      ? m.accent.selectedBorder
                      : `border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#151C2C] ${m.accent.hoverBorder}`
                      }`}
                  >
                    {/* Subtle Accent Wash */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${m.accent.tint} opacity-75`}
                    />

                    {/* Top Selected Checkmark */}
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute top-3.5 right-3.5 z-10 w-6 h-6 rounded-full bg-blue-600 dark:bg-[#5064F5] text-white flex items-center justify-center shadow-xs"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                      </span>
                    )}

                    {/* Main Body: Text Left + Illustration Right */}
                    <div className="relative z-10 flex items-center justify-between gap-3 mb-4">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className={`text-[10.5px] font-bold uppercase tracking-[0.08em] ${m.accent.eyebrow}`}>
                          {m.eyebrow}
                        </div>
                        <h3 className="text-[16px] sm:text-[17px] font-bold text-slate-900 dark:text-[#F4F6FC] leading-snug">
                          {m.title}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-slate-600 dark:text-[#B4BFD6] leading-relaxed">
                          {m.sub}
                        </p>
                      </div>

                      <div className="transition-transform duration-200 group-hover:scale-105">
                        <Illustration />
                      </div>
                    </div>

                    {/* Footer Metadata Row */}
                    <div className="relative z-10 pt-3 border-t border-slate-100 dark:border-[#303C50]/80 flex items-center justify-between gap-2 text-[11.5px] text-slate-600 dark:text-[#B4BFD6]">
                      <div className="flex items-center gap-3 min-w-0 flex-wrap">
                        {m.footer.map((item, idx) => {
                          const FIcon = item.icon;
                          return (
                            <React.Fragment key={item.text}>
                              {idx > 0 && <span className="text-slate-300 dark:text-[#34435E]" aria-hidden="true">|</span>}
                              <span className="inline-flex items-center gap-1.5 truncate">
                                <FIcon className="w-3.5 h-3.5 text-slate-400 dark:text-[#B4BFD6] shrink-0" aria-hidden="true" />
                                <span>{item.text}</span>
                              </span>
                            </React.Fragment>
                          );
                        })}
                      </div>

                      {m.id === 'upcoming' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setStage('upcoming');
                          }}
                          className="inline-flex items-center gap-1.5 min-h-[32px] px-2.5 py-1 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#192234] hover:bg-blue-50 dark:hover:bg-[#202C42] text-[11px] font-semibold text-slate-700 dark:text-[#F4F6FC] cursor-pointer shrink-0 transition-colors"
                        >
                          <Calendar className="w-3 h-3" aria-hidden="true" />
                          <span>Schedule</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Common Bottom Selection & Continue Bar */}
            <div className="rounded-[15px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#151C2C] p-4 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:shadow-none">
              <div className="min-w-0 space-y-0.5">
                <div className="text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-[#F4F6FC] flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-500 dark:text-[#B4BFD6] font-normal">Selected mode:</span>
                  <span className="text-blue-600 dark:text-[#6685FF]">
                    {activeMode ? activeMode.title : 'None selected'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-[#B4BFD6] truncate">
                  {activeMode
                    ? activeMode.sub
                    : 'Choose one interview practice card above to continue.'}
                </p>
              </div>

              <button
                type="button"
                onClick={start}
                disabled={!selected}
                className={`min-h-[46px] px-6 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all duration-150 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-[#6685FF] ${selected
                  ? 'bg-blue-600 hover:bg-blue-700 bg-[#5064F5] hover:bg-[#4054E8] dark:bg-[#5064F5] dark:hover:bg-[#4054E8] text-white dark:text-[#F4F6FC] shadow-sm cursor-pointer active:scale-[0.99]'
                  : 'bg-slate-200 dark:bg-[#192234] text-slate-500 dark:text-[#B4BFD6] cursor-not-allowed'
                  }`}
              >
                {selected === 'upcoming' ? (
                  <>
                    <CalendarDays className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Open Scheduler</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    <span>Continue to Configuration</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </section>

          {/* ════════════════════════════════════════════════════════════════
              4. PAST SESSIONS HISTORY
          ════════════════════════════════════════════════════════════════ */}
          <section aria-labelledby="hist-h" className="space-y-4">
            <div className="flex items-baseline justify-between pb-3 border-b border-[#DCE3EE] dark:border-[#303C50]">
              <h2
                id="hist-h"
                className="text-[18px] sm:text-[20px] font-bold tracking-[-0.02em] text-slate-900 dark:text-[#F4F6FC]"
              >
                Past sessions
              </h2>
              {hasHistory && (
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-[#B4BFD6]">
                  {history.length}
                </span>
              )}
            </div>

            {isLoading && !hasHistory && (
              <div className="rounded-2xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#151C2C] divide-y divide-slate-100 dark:divide-[#303C50] overflow-hidden animate-pulse">
                {[0, 1].map((i) => (
                  <div key={i} className="p-5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-9 h-9 rounded-xl bg-slate-200 dark:bg-[#192234]" />
                      <div className="space-y-2">
                        <div className="h-3.5 w-40 rounded bg-slate-200 dark:bg-[#192234]" />
                        <div className="h-3 w-28 rounded bg-slate-100 dark:bg-[#192234]" />
                      </div>
                    </div>
                    <div className="h-8 w-24 rounded-lg bg-slate-200 dark:bg-[#192234]" />
                  </div>
                ))}
              </div>
            )}

            {!isLoading && !hasHistory && (
              <div className="rounded-2xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#151C2C] p-8 flex flex-col items-start gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#192234] text-slate-500 dark:text-[#B4BFD6]">
                  <History className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-[#F4F6FC]">
                    No sessions yet.
                  </p>
                  <p className="text-xs leading-relaxed max-w-sm text-slate-500 dark:text-[#B4BFD6]">
                    Complete a mock interview to review your answers with model explanations.
                  </p>
                </div>
              </div>
            )}

            {hasHistory && (
              <div className="rounded-2xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#151C2C] divide-y divide-slate-100 dark:divide-[#303C50] overflow-hidden">
                {history.slice(0, 8).map((item, idx) => {
                  const dateStr = item.completedAt
                    ? new Date(item.completedAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                    : 'Recent';

                  const roleName = item.config?.roleTitle || item.config?.role || 'Software Developer';
                  const trackTag =
                    item.config?.interviewType ||
                    (item.config?.track === 'skill'
                      ? 'Skill'
                      : item.config?.track === 'core'
                        ? 'Core CS'
                        : item.config?.track === 'resume'
                          ? 'Resume'
                          : 'Role');

                  const qCount =
                    (Array.isArray(item.questions) && item.questions.length) ||
                    (Array.isArray(item.transcripts) && item.transcripts.length) ||
                    null;

                  const openReport = () => {
                    if (typeof useInterviewStore.getState().viewReport === 'function') {
                      useInterviewStore.getState().viewReport(item);
                    } else {
                      useInterviewStore.setState({ activeReport: item, stage: 'report' });
                    }
                  };

                  return (
                    <div
                      key={item.interviewId || `h${idx}`}
                      className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-[#202C42]/60 transition-colors duration-150"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#192234] text-slate-600 dark:text-[#B4BFD6]">
                          <Briefcase className="w-4 h-4 stroke-[1.8]" aria-hidden="true" />
                        </div>

                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[14px] font-semibold text-slate-900 dark:text-[#F4F6FC] truncate">
                              {roleName}
                            </span>
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded border border-[#DCE3EE] dark:border-[#303C50] bg-slate-100 dark:bg-[#192234] text-slate-600 dark:text-[#B4BFD6]">
                              {trackTag}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-xs tabular-nums text-slate-500 dark:text-[#B4BFD6]">
                            <span className="inline-flex items-center gap-1.5">
                              <Calendar className="w-3 h-3" aria-hidden="true" />
                              {dateStr}
                            </span>
                            {item.durationMinutes && (
                              <span className="inline-flex items-center gap-1.5">
                                <Clock className="w-3 h-3" aria-hidden="true" />
                                {item.durationMinutes} min
                              </span>
                            )}
                            {qCount !== null && (
                              <span className="inline-flex items-center gap-1.5">
                                <BookOpen className="w-3 h-3" aria-hidden="true" />
                                {qCount} {qCount === 1 ? 'question' : 'questions'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={openReport}
                        className="self-start sm:self-auto inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#192234] hover:border-blue-500 dark:hover:border-[#526B99] text-xs font-medium text-slate-700 dark:text-[#F4F6FC] transition-colors duration-150 cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      >
                        <span>View report</span>
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </MotionConfig>
  );
};

export default InterviewDashboard;
