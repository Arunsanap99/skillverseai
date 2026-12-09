import React, { useState, useRef, useEffect } from 'react';
import {
  FileText,
  Sparkles,
  ArrowRight,
  Layers,
  FolderOpen,
  Zap,
  LayoutGrid,
  ShieldCheck,
  Mail,
  Phone,
  MapPin,
  Link2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  ChevronDown,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useResumeStore } from '../../../stores/useResumeStore';
import { cn } from '../../../utils/cn';

const HERO_PROFILES = [
  {
    id: 'fullstack',
    tab: 'Full-Stack',
    name: 'Arjun Mehta',
    role: 'Full-Stack Developer',
    photo: '/avatars/arjun-mehta.jpg',
    bio: 'Passionate developer with experience in building scalable web applications using React, Node.js and MongoDB.',
    email: 'arjun.mehta@email.com',
    phone: '+91 98765 43210',
    location: 'Bengaluru, India',
    linkedin: 'linkedin.com/in/arjunmehta',
    experienceTitle: 'Software Developer Intern',
    company: 'TechNova',
    period: 'May 2024 – Jul 2024',
    bullets: [
      'Built and shipped key features in a React + Node.js application.',
      'Improved API performance, reducing response time by 30%.',
    ],
    projectTitle: 'TaskFlow – Productivity Web App',
    projectBullets: [
      'A full-stack task management app with authentication and real-time updates.',
      'Tech: React, Node.js, MongoDB, Socket.io',
    ],
    degree: 'B.Tech in Computer Science',
    institution: 'IIT Hyderabad',
    eduYears: '2021 – 2025',
    skills: ['React', 'Node.js', 'MongoDB', 'TypeScript', 'Express', 'Git'],
  },
  {
    id: 'aiml',
    tab: 'AI / ML',
    name: 'Priya Nair',
    role: 'Machine Learning Engineer',
    photo: '/avatars/priya-sharma.jpg',
    bio: 'Applied ML engineer focused on RAG pipelines, transformer fine-tuning, and low-latency quantized GPU inference.',
    email: 'priya.nair@email.com',
    phone: '+91 98204 51190',
    location: 'Hyderabad, India',
    linkedin: 'linkedin.com/in/priyanair-ai',
    experienceTitle: 'Applied AI Engineer Intern',
    company: 'CogniScale AI',
    period: 'Jan 2024 – Jun 2024',
    bullets: [
      'Built hybrid BM25 + dense vector RAG pipeline reaching 94% retrieval accuracy.',
      'Quantized 7B open-weights LLM with 4-bit AWQ, cutting GPU cost by 52%.',
    ],
    projectTitle: 'VeriRAG – Citation Guardrails Engine',
    projectBullets: [
      'Real-time grounded claim verifier with confidence scoring for LLM outputs.',
      'Tech: Python, PyTorch, vLLM, FastAPI, Qdrant',
    ],
    degree: 'M.Tech in Artificial Intelligence',
    institution: 'IIT Madras',
    eduYears: '2022 – 2024',
    skills: ['Python', 'PyTorch', 'vLLM', 'LangChain', 'FastAPI', 'Docker'],
  },
  {
    id: 'fresher',
    tab: 'Fresher',
    name: 'Rohan Kulkarni',
    role: 'Computer Science Graduate',
    photo: '/avatars/rohan-verma.jpg',
    bio: 'CS undergraduate with strong DSA foundations (350+ solved problems) and practical experience in React, Java, and SQL.',
    email: 'rohan.k@email.com',
    phone: '+91 97654 22108',
    location: 'Pune, India',
    linkedin: 'linkedin.com/in/rohankulkarni',
    experienceTitle: 'Software Engineering Intern',
    company: 'Apex CodeWorks',
    period: 'Dec 2024 – Mar 2025',
    bullets: [
      'Engineered REST API endpoints and Jest test suites with 85%+ branch coverage.',
      'Optimized React assessment dashboard views, cutting load latency by 28%.',
    ],
    projectTitle: 'AlgoViz – Interactive DSA Studio',
    projectBullets: [
      'Real-time visualizer for Dijkstra, A*, and AVL trees using HTML5 Canvas.',
      'Tech: React, JavaScript, Canvas API, Tailwind CSS',
    ],
    degree: 'B.Tech in Computer Engineering',
    institution: 'VIT Vellore',
    eduYears: '2022 – 2026',
    skills: ['Java', 'C++', 'React', 'SQL', 'DSA', 'Git'],
  },
];

const HERO_FONTS = [
  { label: 'Inter', css: "'Inter', sans-serif" },
  { label: 'Playfair Display', css: "'Playfair Display', Georgia, serif" },
  { label: 'Merriweather', css: "'Merriweather', Georgia, serif" },
  { label: 'Roboto', css: "'Roboto', sans-serif" },
  { label: 'JetBrains Mono', css: "'JetBrains Mono', monospace" },
];

const HERO_FONT_SIZES = [14, 15, 16, 18];

const HERO_ACCENT_SWATCHES = [
  { hex: '#5064F5', label: 'SkillVerse Blue' },
  { hex: '#10B981', label: 'Emerald' },
  { hex: '#0284C7', label: 'Ocean Blue' },
  { hex: '#7C3AED', label: 'Violet' },
  { hex: '#0F172A', label: 'Slate Noir' },
  { hex: '#E11D48', label: 'Crimson Rose' },
];

const HERO_ROTATING_PHRASES = [
  'gets interviews fast.',
  'passes ATS filters.',
  'lands dream offers.',
  'stands out clearly.',
];

export const ResumeLandingHero = () => {
  const navigate = useNavigate();
  const { createNewResume, updateDesignSettings, setViewMode } = useResumeStore();

  const [activeIdx, setActiveIdx] = useState(0);
  const [fontName, setFontName] = useState('Inter');
  const [fontSizePx, setFontSizePx] = useState(16);
  const [alignment, setAlignment] = useState('left');
  const [boldFormat, setBoldFormat] = useState(true);
  const [accentColor, setAccentColor] = useState('#5064F5');
  const [colorMenuOpen, setColorMenuOpen] = useState(false);

  const [phraseIdx, setPhraseIdx] = useState(0);
  const [typedText, setTypedText] = useState(HERO_ROTATING_PHRASES[0]);
  const [typingPhase, setTypingPhase] = useState('holding'); // 'typing' | 'holding' | 'deleting'

  useEffect(() => {
    const targetPhrase = HERO_ROTATING_PHRASES[phraseIdx];
    let timer;

    if (typingPhase === 'holding') {
      timer = setTimeout(() => setTypingPhase('deleting'), 1800);
    } else if (typingPhase === 'deleting') {
      if (typedText.length > 0) {
        timer = setTimeout(() => {
          setTypedText((prev) => prev.slice(0, -1));
        }, 38);
      } else {
        setPhraseIdx((prev) => (prev + 1) % HERO_ROTATING_PHRASES.length);
        setTypingPhase('typing');
      }
    } else if (typingPhase === 'typing') {
      if (typedText.length < targetPhrase.length) {
        timer = setTimeout(() => {
          setTypedText(targetPhrase.slice(0, typedText.length + 1));
        }, 62);
      } else {
        setTypingPhase('holding');
      }
    }

    return () => clearTimeout(timer);
  }, [phraseIdx, typedText, typingPhase]);

  const colorMenuRef = useRef(null);
  const profile = HERO_PROFILES[activeIdx];
  const fontCss = HERO_FONTS.find((f) => f.label === fontName)?.css || HERO_FONTS[0].css;
  const textScale = fontSizePx / 16;

  useEffect(() => {
    const onDocClick = (e) => {
      if (colorMenuRef.current && !colorMenuRef.current.contains(e.target)) {
        setColorMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleStartBuilding = () => {
    createNewResume('My Resume');
    updateDesignSettings({
      fontFamily: fontName,
      accentColor,
      headerAlignment: alignment,
      fontSize: fontSizePx <= 14 ? 'small' : fontSizePx >= 18 ? 'large' : 'medium',
    });
    setViewMode('templates');
    navigate('/app/career/resume-builder/templates');
  };

  const handleExploreTemplates = () => {
    setViewMode('templates');
    navigate('/app/career/resume-builder/templates');
  };

  const handleMyResumes = () => {
    setViewMode('dashboard');
    navigate('/app/career/resume-builder/my-resumes');
  };

  return (
    <section className="relative pt-8 sm:pt-12 lg:pt-14 pb-16 sm:pb-20 overflow-hidden bg-[#F5F7FB] dark:bg-[#0E1422]">
      {/* Top Radial Blue Ambient Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_65%_38%,rgba(80,100,245,0.14),transparent_72%)] dark:bg-[radial-gradient(ellipse_75%_55%_at_68%_42%,rgba(80,100,245,0.22),transparent_72%)]"
      />

      {/* Ambient Blue Luminous Wave Ribbons along Lower Hero */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-44 sm:h-52 opacity-40 dark:opacity-85"
      >
        <defs>
          <linearGradient id="heroWaveGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#5064F5" stopOpacity="0" />
            <stop offset="35%" stopColor="#5064F5" stopOpacity="0.65" />
            <stop offset="70%" stopColor="#38BDF8" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#5064F5" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="heroWaveGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0" />
            <stop offset="50%" stopColor="#6B82FF" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M0,175 C260,115 480,220 760,155 C1020,95 1230,195 1440,145 L1440,240 L0,240 Z"
          fill="url(#heroWaveGrad2)"
          fillOpacity="0.16"
        />
        <path
          d="M0,175 C260,115 480,220 760,155 C1020,95 1230,195 1440,145"
          fill="none"
          stroke="url(#heroWaveGrad1)"
          strokeWidth="2.2"
        />
        <path
          d="M0,198 C300,235 540,125 830,175 C1100,220 1290,140 1440,170"
          fill="none"
          stroke="url(#heroWaveGrad2)"
          strokeWidth="1.5"
        />
        <path
          d="M0,218 C360,165 620,238 930,188 C1170,150 1320,210 1440,185"
          fill="none"
          stroke="url(#heroWaveGrad1)"
          strokeWidth="1"
          strokeOpacity="0.6"
        />
      </svg>

      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 xl:gap-12 items-center">
          {/* ── LEFT COLUMN: HEADLINE, CTAs & TRUST HIGHLIGHTS ── */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-6 space-y-4 sm:space-y-6 text-left"
          >
            {/* Top Interactive Badge — Existing Theme Rectangular-Rounded Token */}
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                document.getElementById('templates-preview')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="group inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] hover:border-[#5064F5]/55 text-[11px] sm:text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] shadow-2xs transition-all select-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5]/30"
            >
              <span className="w-5 h-5 rounded-lg bg-[#5064F5]/12 dark:bg-[#5064F5]/22 text-[#5064F5] dark:text-[#7B8CFF] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                <FileText className="w-3 h-3" aria-hidden="true" />
              </span>
              <span className="tracking-tight">AI Resume &amp; ATS Builder</span>
              <span className="px-1.5 py-0.5 rounded-md bg-[#5064F5]/10 dark:bg-[#5064F5]/20 text-[10px] font-bold text-[#5064F5] dark:text-[#748BFF]">
                95+ ATS
              </span>
            </motion.button>

            {/* Upgraded Geometric Sans-Serif Display Heading (Poppins / Inter matching SkillVerse Theme) */}
            <h1
              style={{ fontFamily: "'Poppins', 'Inter', sans-serif" }}
              className="font-bold tracking-[-0.025em] leading-[1.12] text-[28px] sm:text-[clamp(2.1rem,3.3vw,3.25rem)] text-[#0F172A] dark:text-[#F4F6FC]"
            >
              <span className="block">Build a resume that</span>
              <span
                aria-live="polite"
                className="block min-h-[1.15em] text-[#5064F5] dark:text-[#748BFF] whitespace-nowrap"
              >
                <span>{typedText}</span>
                <motion.span
                  aria-hidden="true"
                  animate={{ opacity: [1, 1, 0, 0] }}
                  transition={{ duration: 0.95, repeat: Infinity, ease: 'linear', times: [0, 0.5, 0.51, 1] }}
                  className="inline-block w-[2.5px] sm:w-[3px] h-[0.82em] bg-[#5064F5] dark:bg-[#748BFF] ml-1.5 align-[-0.08em] rounded-[1px]"
                />
              </span>
            </h1>

            {/* Concise Outcome-Focused Subheading */}
            <p className="text-[13px] sm:text-[15.5px] text-[#64748B] dark:text-[#B4BFD6] max-w-xl leading-[1.6]">
              Create an ATS-ready resume in minutes with smart AI phrasing, recruiter-tested templates, and instant live editing.
            </p>

            {/* Primary CTA Row — Single Aligned Compact Bar on Android Mobile, Editorial Row on Desktop */}
            <div className="flex flex-wrap items-center justify-start gap-1.5 sm:gap-2.5 pt-1">
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.15 }}
                onClick={handleStartBuilding}
                className="group inline-flex items-center justify-center gap-1 sm:gap-2 h-9 sm:h-11 px-2.5 sm:px-5 rounded-xl bg-[#5064F5] hover:bg-[#4356E0] text-white text-[11px] sm:text-sm font-semibold shadow-sm hover:shadow-[0_8px_20px_rgba(80,100,245,0.34)] transition-all cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>Build Resume</span>
                <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.15 }}
                onClick={handleExploreTemplates}
                className="inline-flex items-center justify-center gap-1 sm:gap-2 h-9 sm:h-11 px-2.5 sm:px-4 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] hover:border-[#5064F5]/60 hover:bg-slate-50 dark:hover:bg-[#1B243C] text-[#0F172A] dark:text-[#F4F6FC] text-[11px] sm:text-sm font-medium sm:font-semibold shadow-2xs transition-all cursor-pointer whitespace-nowrap"
              >
                <Layers className="w-3 h-3 sm:w-4 sm:h-4 text-[#5064F5] dark:text-[#748BFF] shrink-0" aria-hidden="true" />
                <span>Templates</span>
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.15 }}
                onClick={handleMyResumes}
                className="inline-flex items-center justify-center gap-1 sm:gap-2 h-9 sm:h-11 px-2.5 sm:px-4 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] hover:border-[#5064F5]/60 hover:bg-[#5064F5]/[0.05] dark:hover:bg-[#1B243C] text-[#5064F5] dark:text-[#748BFF] text-[11px] sm:text-sm font-medium sm:font-semibold shadow-2xs transition-all cursor-pointer whitespace-nowrap"
              >
                <FolderOpen className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>My Resumes</span>
              </motion.button>
            </div>

            {/* Compact Trust Highlights — Single Row on Mobile & Desktop */}
            <div className="pt-1 sm:pt-2 flex flex-wrap items-center justify-start gap-1.5 sm:gap-x-6 sm:gap-y-2.5 text-[11px] sm:text-xs text-[#64748B] dark:text-[#B4BFD6]">
              <div className="inline-flex items-center gap-1 sm:gap-1.5 px-2 py-1 sm:p-0 rounded-lg sm:rounded-none bg-white sm:bg-transparent dark:bg-[#161D2E] sm:dark:bg-transparent border border-[#DCE3EE] sm:border-0 dark:border-[#303C50]">
                <Zap className="w-3 h-3 sm:w-4 sm:h-4 text-[#5064F5] dark:text-[#748BFF] shrink-0" aria-hidden="true" />
                <span className="leading-tight font-medium whitespace-nowrap">
                  AI Bullet Writer
                </span>
              </div>
              <div className="inline-flex items-center gap-1 sm:gap-1.5 px-2 py-1 sm:p-0 rounded-lg sm:rounded-none bg-white sm:bg-transparent dark:bg-[#161D2E] sm:dark:bg-transparent border border-[#DCE3EE] sm:border-0 dark:border-[#303C50]">
                <LayoutGrid className="w-3 h-3 sm:w-4 sm:h-4 text-[#5064F5] dark:text-[#748BFF] shrink-0" aria-hidden="true" />
                <span className="leading-tight font-medium whitespace-nowrap">
                  ATS-Friendly
                </span>
              </div>
              <div className="inline-flex items-center gap-1 sm:gap-1.5 px-2 py-1 sm:p-0 rounded-lg sm:rounded-none bg-white sm:bg-transparent dark:bg-[#161D2E] sm:dark:bg-transparent border border-[#DCE3EE] sm:border-0 dark:border-[#303C50]">
                <ShieldCheck className="w-3 h-3 sm:w-4 sm:h-4 text-[#5064F5] dark:text-[#748BFF] shrink-0" aria-hidden="true" />
                <span className="leading-tight font-medium whitespace-nowrap">
                  Live Editor
                </span>
              </div>
            </div>

            {/* Social Proof Strip */}
            <div className="pt-0.5 flex items-center justify-start gap-2.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              <div className="flex -space-x-1.5" aria-hidden="true">
                <img src="/avatars/arjun-mehta.jpg" alt="" className="w-5 h-5 rounded-full object-cover ring-2 ring-[#F5F7FB] dark:ring-[#0E1422]" />
                <img src="/avatars/priya-sharma.jpg" alt="" className="w-5 h-5 rounded-full object-cover ring-2 ring-[#F5F7FB] dark:ring-[#0E1422]" />
                <img src="/avatars/rohan-verma.jpg" alt="" className="w-5 h-5 rounded-full object-cover ring-2 ring-[#F5F7FB] dark:ring-[#0E1422]" />
              </div>
              <span>
                Trusted by <strong className="font-semibold text-[#0F172A] dark:text-[#F4F6FC]">12,000+</strong> students &bull; <strong className="font-semibold text-[#5064F5] dark:text-[#748BFF]">4.9&#9733;</strong>
              </span>
            </div>
          </motion.div>

          {/* ── RIGHT COLUMN: LAYERED INTERACTIVE RESUME & TOOLBAR ── */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="lg:col-span-6 flex flex-col items-center relative pb-7"
          >
            {/* Role Starter Switcher Tabs — Existing Theme rounded-lg Style */}
            <div className="flex items-center justify-start sm:justify-center lg:justify-end gap-1.5 sm:gap-2 mb-4 w-full max-w-[590px] overflow-x-auto no-scrollbar" role="tablist" aria-label="Role Starter Previews">
              {HERO_PROFILES.map((item, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveIdx(idx)}
                    className={cn(
                      'px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer border whitespace-nowrap',
                      isActive
                        ? 'bg-[#5064F5] text-white border-[#5064F5] shadow-sm'
                        : 'bg-white dark:bg-[#161D2E] text-[#64748B] dark:text-[#B4BFD6] border-[#DCE3EE] dark:border-[#303C50] hover:border-[#5064F5]/50 hover:text-[#0F172A] dark:hover:text-[#F4F6FC]'
                    )}
                  >
                    {item.tab}
                  </button>
                );
              })}
            </div>

            {/* Layered Paper Stack Container */}
            <div className="relative w-full max-w-[590px]">
              {/* Back Paper Sheet 2 */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute inset-0 rounded-xl bg-white/55 dark:bg-slate-200/20 border border-white/30 transform -rotate-2 -translate-x-2 translate-y-1 pointer-events-none"
              />
              {/* Back Paper Sheet 1 */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute inset-0 rounded-xl bg-white/80 dark:bg-slate-100/35 border border-white/40 transform rotate-[1.4deg] translate-x-2 translate-y-1 pointer-events-none"
              />

              {/* Front Live White Resume Paper Card (Always Crisp White Paper in Both Themes) */}
              <div
                style={{ fontFamily: fontCss }}
                className="relative bg-white text-[#0F172A] rounded-xl border border-slate-200 shadow-[0_24px_55px_-12px_rgba(15,23,42,0.38)] p-5 sm:p-6 pb-10 overflow-hidden transition-all"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={profile.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                  >
                    {/* Header Grid: Candidate Photo + Name/Bio Left | Contact Details Right */}
                    <div className="grid grid-cols-12 gap-4 items-start pb-4 border-b border-slate-200/80">
                      <div
                        className={cn(
                          'col-span-12 sm:col-span-8 flex gap-3.5 items-start',
                          alignment === 'center' && 'sm:flex-col sm:items-center sm:text-center',
                          alignment === 'right' && 'sm:flex-row-reverse sm:text-right'
                        )}
                      >
                        <img
                          src={profile.photo}
                          alt={profile.name}
                          className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-lg object-cover object-top border border-slate-200 shrink-0 shadow-xs"
                        />
                        <div className="min-w-0 space-y-1">
                          <h2
                            style={{ fontSize: `${Math.round(20 * textScale)}px` }}
                            className={cn(
                              'leading-tight text-[#0F172A] tracking-tight',
                              boldFormat ? 'font-bold' : 'font-semibold'
                            )}
                          >
                            {profile.name}
                          </h2>
                          <p
                            style={{ fontSize: `${Math.round(12 * textScale)}px`, color: accentColor }}
                            className="font-semibold"
                          >
                            {profile.role}
                          </p>
                          <p
                            style={{ fontSize: `${Math.round(10 * textScale)}px` }}
                            className="text-slate-600 leading-snug"
                          >
                            {profile.bio}
                          </p>
                        </div>
                      </div>

                      <div
                        className={cn(
                          'col-span-12 sm:col-span-4 space-y-1.5 text-[10px] text-slate-600 pt-0.5',
                          alignment === 'center' && 'text-center',
                          alignment === 'right' && 'text-right'
                        )}
                      >
                        <div className="flex items-center gap-1.5 justify-start sm:justify-start">
                          <Mail className="w-3 h-3 shrink-0" style={{ color: accentColor }} />
                          <span className="truncate">{profile.email}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3 h-3 shrink-0" style={{ color: accentColor }} />
                          <span className="truncate">{profile.phone}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3 h-3 shrink-0" style={{ color: accentColor }} />
                          <span className="truncate">{profile.location}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Link2 className="w-3 h-3 shrink-0" style={{ color: accentColor }} />
                          <span className="truncate">{profile.linkedin}</span>
                        </div>
                      </div>
                    </div>

                    {/* Two-Column Document Body */}
                    <div
                      className={cn(
                        'grid grid-cols-12 gap-5 pt-4',
                        alignment === 'center' && 'text-center',
                        alignment === 'right' && 'text-right'
                      )}
                    >
                      {/* Left Main Column: Experience + Projects */}
                      <div className="col-span-12 sm:col-span-7 space-y-3.5">
                        <div>
                          <h3
                            style={{ color: accentColor, fontSize: `${Math.round(10 * textScale)}px` }}
                            className={cn(
                              'uppercase tracking-wider pb-1 border-b border-slate-200 mb-1.5',
                              boldFormat ? 'font-bold' : 'font-semibold'
                            )}
                          >
                            Experience
                          </h3>
                          <p
                            style={{ fontSize: `${Math.round(11 * textScale)}px` }}
                            className="font-bold text-[#0F172A]"
                          >
                            {profile.experienceTitle}{' '}
                            <span className="font-medium text-slate-500">– {profile.company}</span>
                          </p>
                          <p className="text-[9.5px] text-slate-500 mb-1">{profile.period}</p>
                          <ul
                            style={{ fontSize: `${Math.round(10 * textScale)}px` }}
                            className="list-disc pl-4 space-y-0.5 text-slate-600 text-left"
                          >
                            {profile.bullets.map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        </div>

                        <div>
                          <h3
                            style={{ color: accentColor, fontSize: `${Math.round(10 * textScale)}px` }}
                            className={cn(
                              'uppercase tracking-wider pb-1 border-b border-slate-200 mb-1.5',
                              boldFormat ? 'font-bold' : 'font-semibold'
                            )}
                          >
                            Projects
                          </h3>
                          <p
                            style={{ fontSize: `${Math.round(11 * textScale)}px` }}
                            className="font-bold text-[#0F172A] mb-0.5"
                          >
                            {profile.projectTitle}
                          </p>
                          <ul
                            style={{ fontSize: `${Math.round(10 * textScale)}px` }}
                            className="list-disc pl-4 space-y-0.5 text-slate-600 text-left"
                          >
                            {profile.projectBullets.map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Right Column: Education + Skills */}
                      <div className="col-span-12 sm:col-span-5 space-y-3.5">
                        <div>
                          <h3
                            style={{ color: accentColor, fontSize: `${Math.round(10 * textScale)}px` }}
                            className={cn(
                              'uppercase tracking-wider pb-1 border-b border-slate-200 mb-1.5',
                              boldFormat ? 'font-bold' : 'font-semibold'
                            )}
                          >
                            Education
                          </h3>
                          <p
                            style={{ fontSize: `${Math.round(11 * textScale)}px` }}
                            className="font-bold text-[#0F172A]"
                          >
                            {profile.degree}
                          </p>
                          <p className="text-[10px] text-slate-600">{profile.institution}</p>
                          <p className="text-[9.5px] text-slate-500">{profile.eduYears}</p>
                        </div>

                        <div>
                          <h3
                            style={{ color: accentColor, fontSize: `${Math.round(10 * textScale)}px` }}
                            className={cn(
                              'uppercase tracking-wider pb-1 border-b border-slate-200 mb-1.5',
                              boldFormat ? 'font-bold' : 'font-semibold'
                            )}
                          >
                            Skills
                          </h3>
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {profile.skills.map((skill) => (
                              <span
                                key={skill}
                                style={{
                                  backgroundColor: `${accentColor}14`,
                                  color: accentColor,
                                  borderColor: `${accentColor}30`,
                                }}
                                className="px-2 py-0.5 rounded-md text-[9.5px] font-semibold border"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Floating Live Style Customization Toolbar */}
              <div className="relative z-20 -mt-5 mx-auto w-fit max-w-full px-3 py-2 rounded-xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] shadow-[0_14px_34px_rgba(15,23,42,0.28)] flex flex-wrap items-center justify-center gap-2">
                {/* Font Family Selector */}
                <div className="flex items-center gap-1.5 px-2 h-8 rounded-lg bg-slate-100 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50]">
                  <span className="text-[11px] font-bold text-[#5064F5] select-none">TT</span>
                  <select
                    aria-label="Preview font family"
                    value={fontName}
                    onChange={(e) => setFontName(e.target.value)}
                    className="bg-transparent text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none cursor-pointer pr-1"
                  >
                    {HERO_FONTS.map((f) => (
                      <option key={f.label} value={f.label} className="bg-white dark:bg-[#161D2E] text-[#0F172A] dark:text-[#F8FAFC]">
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Font Size Selector */}
                <div className="flex items-center px-2 h-8 rounded-lg bg-slate-100 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50]">
                  <select
                    aria-label="Preview font size"
                    value={fontSizePx}
                    onChange={(e) => setFontSizePx(Number(e.target.value))}
                    className="bg-transparent text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none cursor-pointer"
                  >
                    {HERO_FONT_SIZES.map((sz) => (
                      <option key={sz} value={sz} className="bg-white dark:bg-[#161D2E] text-[#0F172A] dark:text-[#F8FAFC]">
                        {sz}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Alignment Toggle Buttons */}
                <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50]">
                  {[
                    { id: 'left', Icon: AlignLeft, label: 'Align left' },
                    { id: 'center', Icon: AlignCenter, label: 'Align center' },
                    { id: 'right', Icon: AlignRight, label: 'Align right' },
                  ].map(({ id, Icon, label }) => (
                    <button
                      key={id}
                      type="button"
                      aria-label={label}
                      aria-pressed={alignment === id}
                      onClick={() => setAlignment(id)}
                      className={cn(
                        'w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer',
                        alignment === id
                          ? 'bg-[#5064F5] text-white shadow-2xs'
                          : 'text-[#64748B] dark:text-[#A8B5CA] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                      )}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  ))}
                </div>

                {/* Formatting Weight Toggle */}
                <button
                  type="button"
                  aria-label="Toggle bold headings"
                  aria-pressed={boldFormat}
                  onClick={() => setBoldFormat((prev) => !prev)}
                  title="Toggle bold formatting"
                  className={cn(
                    'w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer',
                    boldFormat
                      ? 'bg-[#5064F5]/15 border-[#5064F5]/50 text-[#5064F5]'
                      : 'bg-slate-100 dark:bg-[#1B2436] border-[#DCE3EE] dark:border-[#303C50] text-[#64748B] dark:text-[#A8B5CA]'
                  )}
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>

                {/* Accent Color Picker Popover */}
                <div ref={colorMenuRef} className="relative">
                  <button
                    type="button"
                    aria-label="Change resume accent color"
                    onClick={() => setColorMenuOpen((o) => !o)}
                    className="flex items-center gap-1.5 px-2.5 h-8 rounded-lg bg-slate-100 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] hover:border-[#5064F5]/50 cursor-pointer transition-colors"
                  >
                    <span
                      style={{ borderBottomColor: accentColor }}
                      className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] border-b-2 leading-none pb-0.5"
                    >
                      A
                    </span>
                    <span
                      style={{ backgroundColor: accentColor }}
                      className="w-4 h-4 rounded-[4px] border border-white/25 shrink-0"
                    />
                    <ChevronDown className="w-3 h-3 text-[#64748B] dark:text-[#A8B5CA]" />
                  </button>

                  {colorMenuOpen && (
                    <div className="absolute right-0 bottom-full mb-2 p-2 rounded-xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] shadow-xl flex items-center gap-1.5 z-30">
                      {HERO_ACCENT_SWATCHES.map((swatch) => (
                        <button
                          key={swatch.hex}
                          type="button"
                          aria-label={swatch.label}
                          title={swatch.label}
                          onClick={() => {
                            setAccentColor(swatch.hex);
                            setColorMenuOpen(false);
                          }}
                          style={{ backgroundColor: swatch.hex }}
                          className={cn(
                            'w-6 h-6 rounded-md cursor-pointer transition-transform border border-white/20',
                            accentColor === swatch.hex
                              ? 'ring-2 ring-offset-2 ring-[#5064F5] scale-110'
                              : 'hover:scale-110'
                          )}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default ResumeLandingHero;
