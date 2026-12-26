import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Code2,
  BrainCircuit,
  Mic,
  MessageSquareText,
  FileText,
  Compass,
  Menu,
  X,
  ChevronDown,
  Lock,
  Check,
} from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../stores/useAuthStore';
import { usePageSeo } from '../hooks/usePageSeo';

const MODULES = [
  {
    num: '01',
    id: 'study',
    title: 'AI Study Assistant',
    category: 'Learning',
    route: '/app/learning/study-assistant',
    icon: BookOpen,
    summary:
      'Upload PDFs and lecture notes to generate structured summaries, flashcards, quizzes, and grounded Q&A inside a single study workspace.',
    highlights: ['PDF & document ingestion', 'Smart notes & flashcards', 'Grounded AI chat'],
  },
  {
    num: '02',
    id: 'dsa',
    title: 'DSA Coding Platform',
    category: 'Practice',
    route: '/app/learning/dsa-platform',
    icon: Code2,
    summary:
      'Solve curated data structures and algorithms problems organized by topic and company pattern with synced progress tracking.',
    highlights: ['Integrated code editor', 'Topic-wise navigation', 'Account-scoped progress'],
  },
  {
    num: '03',
    id: 'aptitude',
    title: 'Aptitude Preparation',
    category: 'Practice',
    route: '/app/placement/aptitude',
    icon: BrainCircuit,
    summary:
      'Build speed across quantitative, logical reasoning, and verbal ability with timed tests, company sets, and full retake review.',
    highlights: ['Timed practice tests', 'Repeated question sets', 'Detailed answer review'],
  },
  {
    num: '04',
    id: 'interviews',
    title: 'AI Mock Interviews',
    category: 'Interviews',
    route: '/app/career/mock-interviews',
    icon: Mic,
    summary:
      'Rehearse technical and behavioral rounds with role blueprints, adaptive follow-up questions, coding panels, and structured feedback.',
    highlights: ['Role-aligned blueprints', 'Voice & chat rounds', 'Session evaluation'],
  },
  {
    num: '05',
    id: 'communication',
    title: 'Communication Coach',
    category: 'Communication',
    route: '/app/learning/communication-coach',
    icon: MessageSquareText,
    summary:
      'Refine speaking clarity, grammar, and interview phrasing through guided practice scripts and interactive feedback loops.',
    highlights: ['Practice scripts', 'Grammar analysis', 'Speaking assessment'],
  },
  {
    num: '06',
    id: 'resume',
    title: 'Resume Builder',
    category: 'Career',
    route: '/app/career/resume-builder',
    icon: FileText,
    summary:
      'Draft clean, ATS-ready resumes with guided sections, PDF export, job-description checks, and optional AI writing help.',
    highlights: ['Reusable templates', 'ATS & JD checks', 'PDF export'],
  },
  {
    num: '07',
    id: 'career',
    title: 'Career Advisor & Jobs',
    category: 'Career',
    route: '/app/learning/career-advisor',
    icon: Compass,
    summary:
      'Set target roles, follow structured preparation plans, and track saved opportunities and applications in one place.',
    highlights: ['Role preparation plans', 'Saved jobs & tracking', 'Unified profile sync'],
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Create one account',
    body: 'Register with email and password or Google Sign-In. Every account enters the same unified workspace.',
  },
  {
    num: '02',
    title: 'Pick your focus',
    body: 'Open Study Studio, DSA practice, aptitude sets, or career tools without jumping between separate apps.',
  },
  {
    num: '03',
    title: 'Practice with structure',
    body: 'Work through timed tests, coding problems, mock interview rounds, and communication prompts.',
  },
  {
    num: '04',
    title: 'Ship your applications',
    body: 'Tailor your resume to a job description and export a PDF for your next application.',
  },
];

const FAQS = [
  {
    question: 'What do I get with a SkillVerse AI account?',
    answer:
      'One login unlocks the unified dashboard along with Study Studio, DSA Coding Platform, Aptitude Preparation, AI Mock Interviews, Communication Coach, Resume Builder, and Career Advisor.',
  },
  {
    question: 'Are there separate portals or guest/demo logins?',
    answer:
      'No. SkillVerse AI uses a single common login and registration flow with email/password or Google Sign-In. Creating resumes, saving progress, and running AI tools always require authentication.',
  },
  {
    question: 'Why is email verification required?',
    answer:
      'We send a verification link when you register to confirm that the email address belongs to you.',
  },
  {
    question: 'Are the previews on this page interactive tools?',
    answer:
      'No. Every dashboard and module preview on this landing page is a static visual mockup. Sign in to access live features and your personal records.',
  },
  {
    question: 'How is my workspace isolated?',
    answer:
      'Private APIs enforce Firebase ID token verification and resource ownership checks, backed by owner-scoped Firestore security rules.',
  },
];

const PreviewChrome = ({ label, children }) => (
  <div
    aria-hidden="true"
    className="pointer-events-none select-none rounded-xl border border-slate-200/90 dark:border-[#2C3A57] bg-white dark:bg-[#0F172A] shadow-[0_24px_60px_-24px_rgba(15,23,42,0.16),0_4px_14px_-4px_rgba(15,23,42,0.06)] dark:shadow-black/40 overflow-hidden"
  >
    <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-200/90 dark:border-[#23304A] bg-[#F8FAFC] dark:bg-[#141E33]">
      <div className="flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
        <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
        <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
      </div>
      <span className="mx-2 min-w-0 truncate font-mono text-[10px] text-slate-500 dark:text-slate-400">{label}</span>
      <Lock className="w-3 h-3 text-slate-400 dark:text-slate-500" />
    </div>
    {children}
  </div>
);

const ModuleVisualSnippet = ({ id }) => {
  if (id === 'study') {
    return (
      <div className="rounded-lg border border-slate-200 dark:border-[#23304A] bg-slate-50/80 dark:bg-[#141E33] p-3.5 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
          <span>OPERATING_SYSTEMS.PDF</span>
          <span className="text-indigo-600 dark:text-indigo-400">NOTES + FLASHCARDS</span>
        </div>
        <div className="h-2 w-11/12 rounded bg-slate-200 dark:bg-slate-700/80" />
        <div className="h-2 w-4/5 rounded bg-indigo-500/25 dark:bg-indigo-400/25" />
        <div className="h-2 w-3/5 rounded bg-slate-200 dark:bg-slate-700/80" />
      </div>
    );
  }
  if (id === 'dsa') {
    return (
      <div className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 font-mono text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
        <div><span className="text-indigo-600 dark:text-indigo-400">if</span> (seen.has(target - n))</div>
        <div className="pl-3"><span className="text-emerald-700 dark:text-emerald-400">return</span> [seen.get(target - n), i];</div>
        <div className="text-slate-400 dark:text-slate-500 pt-1">{'// Time O(n) · Space O(n)'}</div>
      </div>
    );
  }
  if (id === 'aptitude') {
    return (
      <div className="rounded-lg border border-slate-200 dark:border-[#23304A] bg-slate-50/80 dark:bg-[#141E33] p-3 space-y-2.5">
        <div className="flex justify-between font-mono text-[10px] text-slate-500 dark:text-slate-400">
          <span>QUANTITATIVE</span>
          <span>TIMED SET</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono">
          {['A', 'B', 'C', 'D'].map((opt, idx) => (
            <div
              key={opt}
              className={`px-2.5 py-1.5 rounded border ${
                idx === 1
                  ? 'border-indigo-500/50 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-[#26324A] text-slate-500 dark:text-slate-400'
              }`}
            >
              Option {opt}
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (id === 'interviews') {
    return (
      <div className="space-y-2">
        <div className="rounded-lg border border-slate-200 dark:border-[#23304A] bg-slate-50/80 dark:bg-[#141E33] p-2.5 text-[11px] text-slate-600 dark:text-slate-300">
          Explain how you would secure an authenticated REST endpoint.
        </div>
        <div className="rounded-lg border border-indigo-500/25 bg-indigo-500/[0.07] p-2.5 text-[11px] text-slate-700 dark:text-indigo-100">
          Verify the token server-side, check role/ownership, and enforce rules.
        </div>
      </div>
    );
  }
  if (id === 'communication') {
    return (
      <div className="rounded-lg border border-slate-200 dark:border-[#23304A] bg-slate-50/80 dark:bg-[#141E33] p-3 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
          <span>SPEAKING SCRIPT</span>
          <span className="text-indigo-600 dark:text-indigo-400">GRAMMAR CHECK</span>
        </div>
        <div className="flex gap-1.5">
          {['Clarity', 'Tone', 'Structure'].map((pill) => (
            <span key={pill} className="px-2 py-0.5 rounded bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#26324A] text-[10px] font-medium text-slate-600 dark:text-slate-300">
              {pill}
            </span>
          ))}
        </div>
      </div>
    );
  }
  if (id === 'resume') {
    return (
      <div className="rounded-lg border border-slate-200 dark:border-[#23304A] bg-white dark:bg-[#0B1222] p-3.5 space-y-2">
        <div className="h-2.5 w-28 rounded bg-slate-900/80 dark:bg-slate-200/80" />
        <div className="h-1.5 w-48 rounded bg-slate-200 dark:bg-slate-700" />
        <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className="h-1.5 w-20 rounded bg-indigo-500/70" />
          <div className="h-1.5 w-full rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-1.5 w-5/6 rounded bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-lg border border-slate-200 dark:border-[#23304A] bg-slate-50/80 dark:bg-[#141E33] p-3 space-y-2">
      {['Target Role Plan', 'Saved Opportunities', 'Application Tracker'].map((row) => (
        <div key={row} className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
          <span>{row}</span>
          <span className="font-mono text-[10px] text-indigo-600 dark:text-indigo-400">SYNCED</span>
        </div>
      ))}
    </div>
  );
};

const ModulePreviewMock = ({ module }) => {
  const Icon = module.icon;
  return (
    <PreviewChrome label={`skillverse.ai${module.route}`}>
      <div className="p-5 sm:p-6 space-y-4 text-left">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
              Module {module.num} / {module.category}
            </span>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white tracking-tight">
              {module.title}
            </h3>
          </div>
          <div className="w-9 h-9 rounded-lg border border-slate-200 dark:border-[#2C3A57] bg-slate-50 dark:bg-[#162038] flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <Icon className="w-4 h-4" />
          </div>
        </div>

        <ModuleVisualSnippet id={module.id} />

        <p className="text-sm text-slate-600 dark:text-[#B4BFD6] leading-relaxed">
          {module.summary}
        </p>

        <div className="space-y-2 pt-1">
          {module.highlights.map((item) => (
            <div key={item} className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-200">
              <span className="w-4 h-4 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                <Check className="w-2.5 h-2.5" />
              </span>
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>
    </PreviewChrome>
  );
};

export const LandingPage = () => {
  usePageSeo({
    title: 'SkillVerse AI — Learn • Build • Grow • Get Placed',
    description:
      'AI-powered student learning and placement preparation platform with Study Studio, DSA coding practice, aptitude tests, AI mock interviews, resume builder, and career advisor.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    canonicalPath: '/',
  });
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { authInitialized, isAuthenticated } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeModuleId, setActiveModuleId] = useState(MODULES[0].id);
  const [openFaq, setOpenFaq] = useState(0);

  const isSignedIn = Boolean(authInitialized && isAuthenticated);
  const activeModule = MODULES.find((m) => m.id === activeModuleId) || MODULES[0];

  const scrollTo = (id) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  const openProtected = (route) => {
    if (isSignedIn) {
      navigate(route);
      return;
    }
    navigate('/login', { state: { from: { pathname: route } } });
  };

  return (
    <div id="home" className="min-h-screen bg-app-bg text-app-text font-sans overflow-x-clip">
      {/* 1. NAVBAR */}
      <header className="sticky top-0 z-50 border-b border-app-border bg-white dark:bg-app-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center hover:opacity-90 transition-opacity">
            <BrandLogo size="sm" />
          </Link>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-8 text-sm text-app-muted">
            <button type="button" onClick={() => scrollTo('home')} className="hover:text-app-text transition-colors cursor-pointer">
              Home
            </button>
            <button type="button" onClick={() => scrollTo('features')} className="hover:text-app-text transition-colors cursor-pointer">
              Features
            </button>
            <button type="button" onClick={() => scrollTo('how-it-works')} className="hover:text-app-text transition-colors cursor-pointer">
              How It Works
            </button>
            <button type="button" onClick={() => scrollTo('faq')} className="hover:text-app-text transition-colors cursor-pointer">
              FAQ
            </button>
          </nav>

          <div className="hidden lg:flex items-center gap-2.5">
            <ThemeToggle />
            {isSignedIn ? (
              <Button variant="primary" size="sm" onClick={() => navigate('/app/dashboard')}>
                Dashboard
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            ) : (
              <>
                <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
                  Login
                </Button>
                <Button variant="primary" size="sm" onClick={() => navigate('/register')}>
                  Get Started
                  <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              </>
            )}
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="p-2 rounded-lg text-app-muted hover:text-app-text hover:bg-app-hover transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-app-border bg-app-card px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-1 text-sm text-app-muted">
              <button type="button" onClick={() => scrollTo('home')} className="text-left py-2 hover:text-app-text">
                Home
              </button>
              <button type="button" onClick={() => scrollTo('features')} className="text-left py-2 hover:text-app-text">
                Features
              </button>
              <button type="button" onClick={() => scrollTo('how-it-works')} className="text-left py-2 hover:text-app-text">
                How It Works
              </button>
              <button type="button" onClick={() => scrollTo('faq')} className="text-left py-2 hover:text-app-text">
                FAQ
              </button>
            </div>
            <div className="pt-3 border-t border-app-border flex flex-col gap-2">
              {isSignedIn ? (
                <Button
                  variant="primary"
                  className="w-full justify-center"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/app/dashboard');
                  }}
                >
                  Open Dashboard
                </Button>
              ) : (
                <>
                  <Button
                    variant="primary"
                    className="w-full justify-center"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate('/register');
                    }}
                  >
                    Get Started
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-center"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate('/login');
                    }}
                  >
                    Login
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main>
        {/* 2. ASYMMETRIC EDITORIAL HERO */}
        <section className="border-b border-app-border bg-white py-12 dark:bg-app-bg sm:py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Left editorial column */}
              <div className="min-w-0 space-y-6 sm:space-y-7 lg:col-span-7">
                <h1 className="text-[clamp(2.15rem,5vw,4.25rem)] font-bold tracking-[-0.04em] leading-[1.08]">
                  From study notes
                  <span className="block text-indigo-600 dark:text-indigo-400">to interview day.</span>
                </h1>

                <p className="max-w-lg text-base leading-relaxed text-app-muted sm:text-lg">
                  Turn your notes into quizzes, practice coding problems and rehearse your answers in a mock interview. Pick up where you left off with one account.
                </p>

                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
                  {isSignedIn ? (
                    <>
                      <Button
                        variant="primary"
                        size="lg"
                        onClick={() => navigate('/app/dashboard')}
                        className="px-7 h-11 rounded-lg text-sm font-semibold active:scale-[0.98] transition-transform"
                      >
                        Open Dashboard
                        <ArrowRight className="w-4 h-4 ml-1.5" />
                      </Button>
                      <Button
                        variant="outline"
                        size="lg"
                        onClick={() => scrollTo('features')}
                        className="px-6 h-11 rounded-lg text-sm font-medium active:scale-[0.98] transition-transform"
                      >
                        Explore Features
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        variant="primary"
                        size="lg"
                        onClick={() => navigate('/register')}
                        className="px-7 h-11 rounded-lg text-sm font-semibold active:scale-[0.98] transition-transform"
                      >
                        Get Started
                        <ArrowRight className="w-4 h-4 ml-1.5" />
                      </Button>
                      <Button
                        variant="outline"
                        size="lg"
                        onClick={() => navigate('/login')}
                        className="px-7 h-11 rounded-lg text-sm font-semibold active:scale-[0.98] transition-transform"
                      >
                        Login
                      </Button>
                    </>
                  )}
                </div>

                {!isSignedIn && <button type="button" onClick={() => scrollTo('features')} className="inline-flex items-center gap-2 text-sm font-medium text-app-muted hover:text-app-text">
                  Explore all tools <ChevronDown size={16} />
                </button>}
              </div>

              {/* Right architectural preview column */}
              <div className="min-w-0 lg:col-span-5">
                <div className="relative">
                  <PreviewChrome label="workspace / overview">
                    <div className="p-5 space-y-4 text-left">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#23304A]">
                        <div>
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">
                            SkillVerse Workspace
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Everything connected to one login
                          </div>
                        </div>
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20">
                          PREVIEW
                        </span>
                      </div>

                      <div className="divide-y divide-slate-200/80 dark:divide-[#23304A]">
                        {[
                          { name: 'Study Studio', meta: 'PDFs · Notes · Flashcards', icon: BookOpen },
                          { name: 'DSA Platform', meta: 'Topic sets · Editor', icon: Code2 },
                          { name: 'Aptitude Prep', meta: 'Timed tests · Retakes', icon: BrainCircuit },
                          { name: 'Mock Interviews', meta: 'Voice & chat rounds', icon: Mic },
                          { name: 'Resume Builder', meta: 'Templates · ATS checks', icon: FileText },
                          { name: 'Career Advisor', meta: 'Role preparation plans', icon: Compass },
                        ].map((row) => {
                          const RowIcon = row.icon;
                          return (
                            <div key={row.name} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5 text-xs">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="w-6 h-6 rounded-md bg-slate-100 dark:bg-[#192640] text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                                  <RowIcon className="w-3.5 h-3.5" />
                                </span>
                                <span className="font-medium text-slate-900 dark:text-slate-100 truncate">{row.name}</span>
                              </div>
                              <span className="max-[420px]:w-full max-[420px]:pl-9 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">{row.meta}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </PreviewChrome>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. INTERACTIVE MODULE INDEX (Editorial split, not generic 4x2 box grid) */}
        <section id="features" className="scroll-mt-16 py-12 sm:py-20 border-b border-app-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7 sm:mb-12">
              <div className="max-w-xl space-y-2.5">
                <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em]">
                  Choose what to practice.
                </h2>
              </div>
              <p className="text-sm text-app-muted max-w-sm leading-relaxed">
                Select a tool to see how it works, then open it in your workspace.
              </p>
            </div>

            {/* Mobile horizontal snap-scroll module chips (native Android UX) */}
            <div
              role="tablist"
              aria-label="Modules"
              className="lg:hidden -mx-4 px-4 mb-5 flex items-center gap-2 overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {MODULES.map((mod) => {
                const active = mod.id === activeModuleId;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveModuleId(mod.id)}
                    className={`snap-start shrink-0 min-h-[40px] px-3.5 py-2 rounded-full text-xs font-medium transition-colors active:scale-[0.97] cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'border border-app-border bg-app-card text-app-muted'
                    }`}
                  >
                    <span className="font-mono mr-1.5 opacity-80">{mod.num}</span>
                    {mod.title.replace('AI ', '').replace(' Platform', '').replace(' Preparation', '')}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              {/* Desktop left index list */}
              <div className="hidden lg:block lg:col-span-6 divide-y divide-app-border border-y border-app-border">
                {MODULES.map((mod) => {
                  const active = mod.id === activeModuleId;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => setActiveModuleId(mod.id)}
                      className={`relative w-full flex items-center justify-between gap-4 py-3.5 px-3 text-left transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500 ${
                        active ? 'text-app-text bg-indigo-500/[0.04] dark:bg-indigo-500/[0.07]' : 'text-app-muted hover:text-app-text hover:bg-app-hover/40'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="active-module-bar"
                          transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                          className="absolute left-0 top-2 bottom-2 w-[2px] rounded-full bg-indigo-600 dark:bg-indigo-400"
                        />
                      )}
                      <div className="flex items-center gap-4 min-w-0">
                        <span
                          className={`font-mono text-xs shrink-0 ${
                            active ? 'text-indigo-600 dark:text-indigo-400 font-semibold' : 'text-app-muted/70'
                          }`}
                        >
                          {mod.num}
                        </span>
                        <span className={`text-base sm:text-lg tracking-tight truncate ${active ? 'font-semibold' : 'font-medium'}`}>
                          {mod.title}
                        </span>
                      </div>
                      <span className="hidden sm:inline-block font-mono text-[11px] uppercase tracking-wider text-app-muted shrink-0">
                        {mod.category}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Right live preview panel */}
              <div className="min-w-0 lg:col-span-6 lg:sticky lg:top-24 space-y-4">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeModule.id}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? {} : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                  >
                    <ModulePreviewMock module={activeModule} />
                  </motion.div>
                </AnimatePresence>

                <button
                  type="button"
                  onClick={() => openProtected(activeModule.route)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  {isSignedIn ? `Open ${activeModule.title}` : `Sign in to open ${activeModule.title}`}
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 4. ASYMMETRIC BENTO PRODUCT SHOWCASE */}
        <section id="showcase" className="scroll-mt-16 py-12 sm:py-20 border-b border-slate-200/80 dark:border-app-border bg-[#F3F5FA] dark:bg-[#0D1526]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7 sm:space-y-12">
            <div className="max-w-xl space-y-2.5">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em]">
                See a practice session in action.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 border-t border-app-border">
              {/* Wide coding/aptitude editorial column */}
              <div className="lg:col-span-7 py-10 lg:pr-12 lg:border-r lg:border-app-border flex flex-col justify-between gap-7">
                <div className="space-y-2.5">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">
                    Coding & Aptitude
                  </span>
                  <h3 className="text-2xl font-semibold tracking-tight">
                    Practice problems and timed tests side by side
                  </h3>
                  <p className="text-sm text-app-muted max-w-lg leading-relaxed">
                    Work through topic-grouped DSA problems with an embedded editor alongside timed quantitative, logical, and verbal aptitude drills.
                  </p>
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none select-none rounded-xl bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-mono text-xs leading-relaxed p-5 border border-slate-200 dark:border-slate-800/90 shadow-sm dark:shadow-none overflow-hidden"
                >
                  <div><span className="text-indigo-600 dark:text-indigo-400">const</span> solve = (nums, target) =&gt; {'{'}</div>
                  <div className="pl-4"><span className="text-indigo-600 dark:text-indigo-400">const</span> map = <span className="text-emerald-700 dark:text-emerald-400">new Map</span>();</div>
                  <div className="pl-4"><span className="text-indigo-600 dark:text-indigo-400">for</span> (<span className="text-indigo-600 dark:text-indigo-400">let</span> i = 0; i &lt; nums.length; i++) {'{'}</div>
                  <div className="pl-8"><span className="text-indigo-600 dark:text-indigo-400">const</span> need = target - nums[i];</div>
                  <div className="pl-8"><span className="text-indigo-600 dark:text-indigo-400">if</span> (map.has(need)) <span className="text-indigo-600 dark:text-indigo-400">return</span> [map.get(need), i];</div>
                  <div className="pl-8">map.set(nums[i], i);</div>
                  <div className="pl-4">{'}'}</div>
                  <div>{'}'};</div>
                </div>
              </div>

              {/* Interview transcript editorial column */}
              <div className="lg:col-span-5 py-10 lg:pl-12 border-t lg:border-t-0 border-app-border flex flex-col justify-between gap-7">
                <div className="space-y-2.5">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">
                    Mock Interviews
                  </span>
                  <h3 className="text-2xl font-semibold tracking-tight">
                    Structured follow-ups
                  </h3>
                  <p className="text-sm text-app-muted leading-relaxed">
                    Rehearse technical explanations and behavioral answers before the real conversation.
                  </p>
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none select-none space-y-4"
                >
                  <div className="pl-4 border-l-2 border-slate-300 dark:border-slate-700 text-xs text-app-muted leading-relaxed">
                    <span className="font-mono text-[10px] tracking-wider text-indigo-600 dark:text-indigo-400 block mb-1">PROMPT</span>
                    How would you isolate user records in a multi-tenant API?
                  </div>
                  <div className="pl-4 border-l-2 border-indigo-500 text-xs text-app-text leading-relaxed">
                    <span className="font-mono text-[10px] tracking-wider text-indigo-600 dark:text-indigo-400 block mb-1">RESPONSE</span>
                    Verify identity server-side from the token, then enforce owner checks in middleware and database rules.
                  </div>
                  <div className="pt-4 border-t border-app-border grid grid-cols-3 gap-3 text-[10px] font-mono text-app-muted">
                    <div className="space-y-1.5">
                      <span>CLARITY</span>
                      <div className="h-1 rounded-full bg-slate-200 dark:bg-[#23304A] overflow-hidden">
                        <div className="h-full w-4/5 rounded-full bg-indigo-500" />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <span>DEPTH</span>
                      <div className="h-1 rounded-full bg-slate-200 dark:bg-[#23304A] overflow-hidden">
                        <div className="h-full w-3/4 rounded-full bg-indigo-500" />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <span>STRUCTURE</span>
                      <div className="h-1 rounded-full bg-slate-200 dark:bg-[#23304A] overflow-hidden">
                        <div className="h-full w-5/6 rounded-full bg-indigo-500" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. HOW IT WORKS (Hairline strip, zero card soup) */}
        <section id="how-it-works" className="scroll-mt-16 py-12 sm:py-20 border-b border-app-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7 sm:space-y-12">
            <div className="max-w-xl space-y-2.5">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em]">
                Four steps from sign-up to ready.
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {WORKFLOW_STEPS.map((step) => (
                <div
                  key={step.num}
                  className="group pt-5 border-t border-app-border hover:border-indigo-500/60 transition-colors space-y-3"
                >
                  <span className="font-mono text-2xl font-medium text-indigo-600 dark:text-indigo-400">
                    {step.num}
                  </span>
                  <h3 className="text-base font-semibold tracking-tight group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors">
                    {step.title}
                  </h3>
                  <p className="text-sm text-app-muted leading-relaxed">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. FAQ */}
        <section id="faq" className="scroll-mt-16 py-12 sm:py-20 border-b border-app-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-4 space-y-2.5">
                <h2 className="text-3xl font-bold tracking-[-0.03em]">
                  Questions, answered directly.
                </h2>
              </div>

              <div className="lg:col-span-8 divide-y divide-app-border border-y border-app-border">
                {FAQS.map((item, idx) => {
                  const expanded = openFaq === idx;
                  return (
                    <div key={item.question}>
                      <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => setOpenFaq(expanded ? -1 : idx)}
                        className="w-full flex items-center justify-between gap-4 py-5 text-left text-sm sm:text-base font-medium text-app-text hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors cursor-pointer"
                      >
                        <span>{item.question}</span>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 text-app-muted transition-transform duration-200 ${
                            expanded ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {expanded && (
                          <motion.div
                            initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={prefersReducedMotion ? {} : { opacity: 0, height: 0 }}
                            transition={{ duration: 0.2, ease: 'easeOut' }}
                            className="overflow-hidden"
                          >
                            <p className="pb-5 text-sm text-app-muted leading-relaxed max-w-2xl">
                              {item.answer}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 7. OPEN FULL-BLEED FINAL CTA (no outer card box) */}
        <section className="relative py-12 sm:py-20 bg-gradient-to-br from-indigo-50/90 via-white to-slate-50/90 dark:from-indigo-500/[0.08] dark:via-transparent dark:to-transparent">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-10">
            <div className="max-w-3xl space-y-4">
              <h2 className="text-4xl sm:text-5xl font-bold tracking-[-0.035em] leading-[1.08] text-balance text-app-text">
                Ready for your next practice session?
              </h2>
              <p className="text-base text-app-muted max-w-xl leading-relaxed">
                Create your SkillVerse AI account with email or Google Sign-In to open your private dashboard.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              {isSignedIn ? (
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => navigate('/app/dashboard')}
                  className="px-8 h-12 rounded-lg font-semibold"
                >
                  Open Dashboard
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              ) : (
                <>
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => navigate('/register')}
                    className="px-8 h-12 rounded-lg font-semibold"
                  >
                    Get Started
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => navigate('/login')}
                    className="px-8 h-12 rounded-lg font-semibold"
                  >
                    Login
                  </Button>
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* 8. FOOTER */}
      <footer className="border-t border-slate-200/80 dark:border-app-border bg-white dark:bg-transparent py-12 text-sm text-app-muted">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-app-border">
            <div className="md:col-span-6 space-y-3">
              <BrandLogo size="md" />
              <p className="text-xs sm:text-sm max-w-sm leading-relaxed">
                Unified learning, coding practice, interview preparation, and career document tools.
              </p>
            </div>
            <div className="md:col-span-3 space-y-2.5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-app-text">Platform</div>
              <ul className="space-y-2 text-xs sm:text-sm">
                <li><button type="button" onClick={() => scrollTo('home')} className="hover:text-app-text cursor-pointer">Home</button></li>
                <li><button type="button" onClick={() => scrollTo('features')} className="hover:text-app-text cursor-pointer">Features</button></li>
                <li><button type="button" onClick={() => scrollTo('how-it-works')} className="hover:text-app-text cursor-pointer">How It Works</button></li>
                <li><button type="button" onClick={() => scrollTo('faq')} className="hover:text-app-text cursor-pointer">FAQ</button></li>
              </ul>
            </div>
            <div className="md:col-span-3 space-y-2.5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-app-text">Account</div>
              <ul className="space-y-2 text-xs sm:text-sm">
                {isSignedIn ? (
                  <li><Link to="/app/dashboard" className="hover:text-app-text">Dashboard</Link></li>
                ) : (
                  <>
                    <li><Link to="/login" className="hover:text-app-text">Login</Link></li>
                    <li><Link to="/register" className="hover:text-app-text">Get Started</Link></li>
                    <li><Link to="/forgot-password" className="hover:text-app-text">Reset Password</Link></li>
                  </>
                )}
              </ul>
            </div>
          </div>
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
            <span>© {new Date().getFullYear()} SkillVerse AI.</span>
            <span className="font-mono text-[11px]">Learn • Build • Grow • Get Placed</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
