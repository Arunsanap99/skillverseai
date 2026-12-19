import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Code2,
  BookOpen,
  GraduationCap,
  MessageSquareQuote,
  FileText,
  Target,
  Briefcase,
  Wrench,
  Globe,
  Award,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Menu,
  X,
  Zap,
  Flame,
  BrainCircuit,
  TrendingUp,
  Cpu,
  Layers,
  ChevronRight,
  Play,
  Terminal,
  Activity,
  Check,
  Copy,
  Users,
  Compass,
  Building2,
  ExternalLink,
  Laptop,
} from 'lucide-react';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { BrandLogo } from '../components/common/BrandLogo';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../stores/useAuthStore';

export const LandingPage = () => {
  const navigate = useNavigate();
  const { authInitialized, isAuthenticated, loginAsDemo } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeShowcaseTab, setActiveShowcaseTab] = useState('dsa'); // 'dsa' | 'interview' | 'ats' | 'drives'

  const scrollToSection = (id) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleLaunchDemo = (role = 'student') => {
    loginAsDemo(role);
    navigate('/app/dashboard');
  };

  return (
    <div className="min-h-screen bg-app-bg text-app-text font-sans relative overflow-x-clip">
      {/* 1. PUBLIC NAVBAR */}
      <header className="sticky top-0 z-50 w-full border-b border-app-border bg-app-navbar backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center hover:opacity-95 transition-opacity">
            <BrandLogo size="md" />
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-7 text-[13px] font-medium text-app-muted">
            <button
              onClick={() => scrollToSection('features')}
              className="hover:text-app-text transition-colors cursor-pointer"
            >
              Preview
            </button>
            <button
              onClick={() => scrollToSection('bento-grid')}
              className="hover:text-app-text transition-colors cursor-pointer"
            >
              Features
            </button>
            <button
              onClick={() => scrollToSection('pathway')}
              className="hover:text-app-text transition-colors cursor-pointer"
            >
              Career Pathway
            </button>
            <button
              onClick={() => scrollToSection('comparison')}
              className="hover:text-app-text transition-colors cursor-pointer"
            >
              Why SkillVerse
            </button>
          </nav>

          <ThemeToggle className="ml-auto lg:hidden" />
          {/* Desktop Auth Actions */}
          <div className="hidden lg:flex items-center gap-2">
            <ThemeToggle />
            {authInitialized && isAuthenticated ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/app/dashboard')}
              >
                Go to Portal
                <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Button>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/login')}
                  className="text-app-muted hover:text-app-text"
                >
                  Sign In
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleLaunchDemo('student')}
                  className="border-app-border hover:border-indigo-500 text-xs"
                >
                  Quick Demo
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/register')}
                >
                  Get Started
                  <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle Navigation Menu"
            className="lg:hidden p-2 rounded-lg text-app-muted hover:text-app-text hover:bg-app-hover transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-app-border bg-app-card px-4 pt-3 pb-5 space-y-3">
            <div className="flex flex-col space-y-2 text-sm font-medium text-app-muted">
              <button
                onClick={() => scrollToSection('features')}
                className="text-left py-2 hover:text-app-text transition-colors"
              >
                Preview
              </button>
              <button
                onClick={() => scrollToSection('bento-grid')}
                className="text-left py-2 hover:text-app-text transition-colors"
              >
              Features
              </button>
              <button
                onClick={() => scrollToSection('pathway')}
                className="text-left py-2 hover:text-app-text transition-colors"
              >
                Career Pathway
              </button>
              <button
                onClick={() => scrollToSection('comparison')}
                className="text-left py-2 hover:text-app-text transition-colors"
              >
                Why SkillVerse
              </button>
            </div>
            <div className="pt-3 border-t border-app-border flex flex-col gap-2">
              <Button
                variant="primary"
                className="w-full justify-center"
                onClick={() => handleLaunchDemo('student')}
              >
                Explore Live Demo
              </Button>
              <Button
                variant="outline"
                className="w-full justify-center"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/login');
                }}
              >
                Sign In
              </Button>
            </div>
          </div>
        )}
      </header>

      <main className="relative z-10">
        {/* 2. HERO SECTION */}
        <section id="hero" className="pt-12 pb-14 md:pt-20 md:pb-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5 sm:space-y-7">
            <h1 className="text-[clamp(2rem,7.5vw,4.5rem)] font-bold tracking-[-0.045em] leading-[1.08] text-balance">
              Build your skills.
              <span className="block text-purple-primary">Prepare for placements.</span>
            </h1>
            <p className="text-base sm:text-lg text-app-muted max-w-xl mx-auto leading-relaxed text-balance">
              Practice coding, rehearse interviews and tailor your resume to the jobs you want.
            </p>

            {/* Call To Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3.5 pt-1 sm:pt-2">
              <Button
                variant="primary"
                size="lg"
                onClick={() => navigate('/register')}
                className="w-full sm:w-auto h-12 text-sm px-7"
              >
                Get started
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => handleLaunchDemo('student')}
                className="w-full sm:w-auto h-12 text-sm px-7 font-semibold"
              >
                <Play className="w-3.5 h-3.5 text-purple-primary" />
                Try the demo
              </Button>
            </div>

          </div>

          <div id="features" className="scroll-mt-24 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 md:mt-14">
            <div className="rounded-2xl border border-app-border bg-app-card shadow-xl shadow-slate-900/5 p-4 sm:p-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-4 mb-4 border-b border-app-border gap-3">
                <h2 className="text-lg font-semibold tracking-tight">Explore the workspace</h2>

                {/* Interactive Feature Tabs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 bg-app-input p-1 rounded-xl">
                  <button
                    aria-pressed={activeShowcaseTab === 'dsa'}
                    onClick={() => setActiveShowcaseTab('dsa')}
                    className={`px-1 sm:px-3 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                      activeShowcaseTab === 'dsa'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-app-muted hover:text-app-text'
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    Coding
                  </button>
                  <button
                    aria-pressed={activeShowcaseTab === 'interview'}
                    onClick={() => setActiveShowcaseTab('interview')}
                    className={`px-1 sm:px-3 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                      activeShowcaseTab === 'interview'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-app-muted hover:text-app-text'
                    }`}
                  >
                    <Target className="w-3.5 h-3.5" />
                    Interviews
                  </button>
                  <button
                    aria-pressed={activeShowcaseTab === 'ats'}
                    onClick={() => setActiveShowcaseTab('ats')}
                    className={`px-1 sm:px-3 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                      activeShowcaseTab === 'ats'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-app-muted hover:text-app-text'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Resume
                  </button>
                  <button
                    aria-pressed={activeShowcaseTab === 'drives'}
                    onClick={() => setActiveShowcaseTab('drives')}
                    className={`px-1 sm:px-3 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                      activeShowcaseTab === 'drives'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-app-muted hover:text-app-text'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    Placements
                  </button>
                </div>
              </div>

              {/* TAB CONTENT: MONACO DSA */}
              {activeShowcaseTab === 'dsa' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2 items-center justify-between text-xs text-app-muted">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-app-text">Trapping Rain Water</span>
                      <span className="px-2 py-0.5 rounded text-xs bg-rose-500/10 text-rose-700 dark:text-rose-300 font-bold border border-rose-500/20">
                        Hard
                      </span>
                    </div>
                    <span className="text-emerald-700 dark:text-emerald-300 font-mono text-[11px]">O(n) time · O(1) space</span>
                  </div>

                  {/* Code and example output */}
                  <div className="grid md:grid-cols-[1.2fr_1fr] gap-3">
                    <div className="order-last md:order-first min-w-0 rounded-xl bg-app-input border border-app-border p-4 font-mono text-xs sm:text-[13px] text-app-text leading-relaxed overflow-x-auto">
                      <p className="text-app-muted">// Start at opposite ends</p>
                      <p>
                        <span className="text-purple-primary">function</span> <span className="text-teal-700 dark:text-teal-300">trap</span>(height: <span className="text-amber-700 dark:text-amber-300">number[]</span>): <span className="text-amber-700 dark:text-amber-300">number</span> {'{'}
                      </p>
                      <p className="pl-4">
                        <span className="text-purple-primary">let</span> left = 0, right = height.length - 1;
                      </p>
                      <p className="pl-4">
                        <span className="text-purple-primary">let</span> leftMax = 0, rightMax = 0, totalWater = 0;
                      </p>
                      <p className="pl-4 text-emerald-700 dark:text-emerald-300">
                        while (left &lt; right) {'{'} ... {'}'}
                      </p>
                      <p className="pl-4">
                        <span className="text-purple-primary">return</span> totalWater;
                      </p>
                      <p>{'}'}</p>
                    </div>
                    <figure className="flex flex-col justify-center gap-3 rounded-xl bg-app-input border border-app-border p-4">
                      <figcaption className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-app-muted">
                        <span>Example output</span>
                        <span className="text-purple-primary font-semibold">6 units of water</span>
                      </figcaption>
                      <svg viewBox="0 0 300 91" className="w-full max-h-28" role="img" aria-label="Six units of water trapped across three dips between columns">
                        {[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1].map((height, i) => {
                          const water = [0, 0, 1, 0, 1, 2, 1, 0, 0, 1, 0, 0][i];
                          return (
                            <g key={i} transform={`translate(${i * 25 + 2}, 0)`}>
                              {height > 0 && <rect y={70 - height * 22} width="21" height={height * 22} rx="3" className="fill-slate-400 dark:fill-slate-500" />}
                              {water > 0 && <rect y={70 - (height + water) * 22} width="21" height={water * 22} rx="3" className="fill-indigo-600 dark:fill-indigo-400" />}
                              <text x="10.5" y="86" textAnchor="middle" fontSize="11" fill="currentColor">{height}</text>
                            </g>
                          );
                        })}
                      </svg>
                    </figure>
                  </div>

                  {/* Testrunner status pill */}
                  <div className="flex flex-wrap gap-3 items-center justify-between p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs">
                    <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>35 of 35 test cases passed in 42 ms</span>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate('/app/learning/dsa-platform')}
                      className="text-xs py-1 h-7"
                    >
                      Practice coding
                    </Button>
                  </div>
                </div>
              )}

              {/* TAB CONTENT: AI MOCK INTERVIEW */}
              {activeShowcaseTab === 'interview' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2 items-center justify-between text-xs text-app-muted">
                    <span className="font-bold text-app-text">Google SWE System Design Simulation (Round 2)</span>
                    <span className="text-purple-primary font-semibold">Voice Duplex Active</span>
                  </div>

                  <div className="p-4 rounded-xl bg-app-input border border-app-border space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center font-bold text-xs text-white">
                        AI
                      </div>
                      <div className="text-xs text-app-text">
                        <span className="font-bold text-purple-primary">Interviewer: </span>
                        "How would you handle cache stampedes when 50,000 concurrent clients request an expired key?"
                      </div>
                    </div>

                    {/* Audio Waveform Mockup */}
                    <div className="h-10 bg-indigo-950/20 rounded-lg border border-indigo-500/20 flex items-center justify-center gap-1 px-4">
                      {[30, 60, 40, 85, 95, 45, 70, 90, 50, 35, 80, 65, 40, 85, 75, 45, 90, 60].map((h, i) => (
                        <div
                          key={i}
                          style={{ height: `${h}%` }}
                          className="w-1.5 bg-indigo-400 rounded-full animate-pulse"
                        />
                      ))}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-app-muted pt-1">
                      <span>Articulate Latency: <strong className="text-emerald-700 dark:text-emerald-300">240ms</strong></span>
                      <span>System Architecture Rubric: <strong className="text-purple-primary">92 / 100</strong></span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs">
                    <span className="text-purple-primary">Simulate Google, Amazon, Microsoft, and FinTech technical rounds.</span>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate('/app/career/mock-interviews')}
                      className="text-xs py-1 h-7"
                    >
                      Start Mock Simulation
                    </Button>
                  </div>
                </div>
              )}

              {/* TAB CONTENT: ATS HEURISTICS */}
              {activeShowcaseTab === 'ats' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2 items-center justify-between text-xs text-app-muted">
                    <span className="font-bold text-app-text">Alex_Chen_SWE_2027.pdf Heuristic Diagnostic</span>
                    <span className="text-emerald-700 dark:text-emerald-300 font-bold text-sm">ATS Score: 94 / 100</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-app-input border border-app-border space-y-1">
                      <span className="text-[11px] text-app-muted">Keyword Verification</span>
                      <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300">96% Matched</div>
                      <p className="text-xs text-app-muted">React, TypeScript, Go, Docker, Redis</p>
                    </div>
                    <div className="p-3 rounded-xl bg-app-input border border-app-border space-y-1">
                      <span className="text-[11px] text-app-muted">Metric Impact Score</span>
                      <div className="text-lg font-bold text-purple-primary">9.2 / 10</div>
                      <p className="text-xs text-app-muted">Action verbs & quantifiable outcomes</p>
                    </div>
                    <div className="p-3 rounded-xl bg-app-input border border-app-border space-y-1">
                      <span className="text-[11px] text-app-muted">Parser Safety</span>
                      <div className="text-lg font-bold text-teal-700 dark:text-teal-300">100% Vector</div>
                      <p className="text-xs text-app-muted">Single-column ATS friendly structure</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-teal-500/10 border border-teal-500/20 text-xs">
                    <span className="text-teal-700 dark:text-teal-300">Live PDF compilation with instant ATS gap warnings.</span>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate('/app/career/resume-builder')}
                      className="text-xs py-1 h-7"
                    >
                      Build ATS Resume
                    </Button>
                  </div>
                </div>
              )}

              {/* TAB CONTENT: DRIVE ENGINE */}
              {activeShowcaseTab === 'drives' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2 items-center justify-between text-xs text-app-muted">
                    <span className="font-bold text-app-text">Campus Recruitment Rule Engine (Tier-1 Software Roles)</span>
                    <span className="text-emerald-700 dark:text-emerald-300 font-bold">14 Companies Live</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-app-input border border-app-border space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-app-text">Google — University Graduate SWE</span>
                        <span className="text-emerald-700 dark:text-emerald-300 font-bold">32.5 LPA</span>
                      </div>
                      <p className="text-[11px] text-app-muted">Criteria: CGPA ≥ 8.0 • CS / IT / ECE • 0 Backlogs</p>
                      <div className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold">✓ You Meet All Deterministic Criteria</div>
                    </div>

                    <div className="p-3 rounded-xl bg-app-input border border-app-border space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-app-text">Microsoft — SDE Full-Stack</span>
                        <span className="text-emerald-700 dark:text-emerald-300 font-bold">26.0 LPA</span>
                      </div>
                      <p className="text-[11px] text-app-muted">Criteria: CGPA ≥ 7.5 • All Engineering Branches</p>
                      <div className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold">✓ Eligible for Coding Round 1</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs">
                    <span className="text-emerald-700 dark:text-emerald-300">Never miss a campus drive with deterministic rule verification.</span>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate('/app/placement/dashboard')}
                      className="text-xs py-1 h-7"
                    >
                      View Placement Drives
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 4. BENTO GRID ARCHITECTURE (LINEAR / VERCEL STYLE) */}
        <section id="bento-grid" className="py-14 sm:py-20 scroll-mt-16 border-t border-app-border bg-app-bg">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <span className="text-xs font-bold text-purple-primary uppercase tracking-widest">
                System Architecture
              </span>
              <h2 className="text-3xl sm:text-5xl font-bold text-app-text tracking-tight">
                Engineered for High-Stakes Career Results
              </h2>
              <p className="text-sm sm:text-base text-app-muted leading-relaxed">
                Six integrated intelligence engines power the complete journey from first semester code practice to university campus placement day.
              </p>
            </div>

            {/* Asymmetrical Bento Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Card 1: 2-column Span - AI Career Trajectory */}
              <div className="md:col-span-2 rounded-2xl border border-app-border bg-app-card p-5 sm:p-7 space-y-5 hover:border-indigo-500/40 transition-all duration-300 relative overflow-hidden group">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-purple-primary">
                  <Compass className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-app-text">AI Career Advisor & Trajectory Intelligence</h3>
                  <p className="text-xs text-app-muted max-w-xl leading-relaxed">
                    Maps your target roles (Full Stack, Backend, Systems, AI) against real-world tech requirements. Deterministically identifies missing prerequisite concepts and constructs weekly learning roadmaps.
                  </p>
                </div>
                {/* Visual graphic preview */}
                <div className="p-4 rounded-xl bg-app-input border border-app-border grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="space-y-1">
                    <span className="text-app-muted text-xs">Target Trajectory</span>
                    <div className="font-bold text-app-text">Distributed Systems Engineer</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-app-muted text-xs">Verified Skill Score</span>
                    <div className="font-bold text-emerald-700 dark:text-emerald-300">89% Match</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-app-muted text-xs">Next Milestone</span>
                    <div className="font-bold text-purple-primary">Raft Consensus Lab</div>
                  </div>
                </div>
              </div>

              {/* Card 2: 1-column Span - Monaco DSA Engine */}
              <div className="rounded-2xl border border-app-border bg-app-card p-5 sm:p-7 space-y-5 hover:border-emerald-500/40 transition-all duration-300 relative overflow-hidden group">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-700 dark:text-emerald-300">
                  <Code2 className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-app-text">Monaco DSA Platform</h3>
                  <p className="text-xs text-app-muted leading-relaxed">
                    Browser-based Monaco editor with real execution, time complexity verification, and 100+ curated algorithmic topics.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-app-input border border-app-border font-mono text-[11px] text-emerald-700 dark:text-emerald-300">
                  ✓ O(N log N) Heap Sort • Passed
                </div>
              </div>

              {/* Card 3: 1-column Span - Simulated Interviews */}
              <div className="rounded-2xl border border-app-border bg-app-card p-5 sm:p-7 space-y-5 hover:border-cyan-500/40 transition-all duration-300 relative overflow-hidden group">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-700 dark:text-cyan-300">
                  <Target className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-app-text">Voice & Video Mock Interviews</h3>
                  <p className="text-xs text-app-muted leading-relaxed">
                    Simulate real recruiter rounds with AI avatars, live coding execution, behavioral evaluation, and objective feedback.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-app-input border border-app-border text-[11px] text-cyan-700 dark:text-cyan-300">
                  Diagnostic Rubric: 88% System Design
                </div>
              </div>

              {/* Card 4: 2-column Span - Placement & Recruiter Portal */}
              <div className="md:col-span-2 rounded-2xl border border-app-border bg-app-card p-5 sm:p-7 space-y-5 hover:border-indigo-500/40 transition-all duration-300 relative overflow-hidden group">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-purple-primary">
                  <Building2 className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-app-text">Campus Placement & Verified Recruiter Portal</h3>
                  <p className="text-xs text-app-muted max-w-xl leading-relaxed">
                    College placement coordinators manage drive cutoffs; recruiters search candidates verified by deterministic coding assessments and project metrics.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-app-input border border-app-border grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="space-y-1">
                    <span className="text-app-muted text-xs">Eligibility Engine</span>
                    <div className="font-bold text-emerald-700 dark:text-emerald-300">CGPA + Branch + Backlogs</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-app-muted text-xs">Multi-Round Pipeline</span>
                    <div className="font-bold text-app-text">OA → Tech 1 → HR → Offer</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-app-muted text-xs">Hiring Accuracy</span>
                    <div className="font-bold text-purple-primary">Zero Unverified Claims</div>
                  </div>
                </div>
              </div>

              {/* Card 5: 1-column Span - Portfolio Builder */}
              <div className="rounded-2xl border border-app-border bg-app-card p-5 sm:p-7 space-y-5 hover:border-amber-500/40 transition-all duration-300 relative overflow-hidden group">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-700 dark:text-amber-300">
                  <Globe className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-app-text">Verified Portfolio Builder</h3>
                  <p className="text-xs text-app-muted leading-relaxed">
                    Host a high-converting public developer portfolio at a custom slug (<code className="text-purple-primary">/p/:slug</code>) with verified test metrics and badges.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-app-input border border-app-border text-[11px] text-amber-700 dark:text-amber-300">
                  Custom Slug: /p/alex-chen-dev
                </div>
              </div>

              {/* Card 6: 2-column Span - RAG Study Assistant */}
              <div className="md:col-span-2 rounded-2xl border border-app-border bg-app-card p-5 sm:p-7 space-y-5 hover:border-teal-500/40 transition-all duration-300 relative overflow-hidden group">
                <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-700 dark:text-teal-300">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-app-text">RAG Study Studio & Document Workspace</h3>
                  <p className="text-xs text-app-muted max-w-xl leading-relaxed">
                    Upload syllabus textbooks, slides, and research papers. Ask deep technical questions with semantic vector citations and instant flashcard generation.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-app-input border border-app-border flex items-center justify-between text-xs">
                  <span className="text-app-muted">Source: Operating Systems Concepts (Silberschatz) • Section 7.4</span>
                  <span className="text-teal-700 dark:text-teal-300 font-bold">Citation Verified</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. STRUCTURED CAREER PATHWAY */}
        <section id="pathway" className="py-14 sm:py-20 scroll-mt-16 border-t border-app-border bg-app-bg">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-widest">
                Career Roadmap
              </span>
              <h2 className="text-3xl sm:text-5xl font-bold text-app-text tracking-tight">
                The 4-Step Placement Readiness Pipeline
              </h2>
              <p className="text-sm sm:text-base text-app-muted leading-relaxed">
                A verified step-by-step roadmap to take you from core programming fundamentals to top placement offers.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  step: '01',
                  title: 'Profile & Diagnostic Ingestion',
                  desc: 'Sync branch, CGPA, target dream companies, and pass initial DSA baseline benchmark.',
                },
                {
                  step: '02',
                  title: 'Curriculum & DSA Mastery',
                  desc: 'Solve curated LeetCode Medium/Hard challenges and build verified portfolio projects.',
                },
                {
                  step: '03',
                  title: 'AI Mock Interviews & ATS Polish',
                  desc: 'Run audio duplex mock interviews, fine-tune speech clarity, and optimize your resume.',
                },
                {
                  step: '04',
                  title: 'Campus Drives & Placement Day',
                  desc: 'Evaluate placement eligibility, pass online assessments, and receive confirmed offer letters.',
                },
              ].map((item, idx) => (
                <div
                  key={item.step}
                  className="p-6 rounded-2xl border border-app-border bg-app-card space-y-4 hover:border-indigo-400 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <span className="text-xs font-bold font-mono px-2 py-1 rounded bg-indigo-500/10 text-purple-primary border border-indigo-500/20">
                      Phase {item.step}
                    </span>
                    <h4 className="text-base font-bold text-app-text leading-tight">{item.title}</h4>
                    <p className="text-xs text-app-muted leading-relaxed">{item.desc}</p>
                  </div>
                  <div className="pt-2 flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
                    <span>Verified Milestone</span>
                    <Check className="w-3.5 h-3.5" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. COMPARISON MATRIX (WHY SKILLVERSE AI) */}
        <section id="comparison" className="py-14 sm:py-20 scroll-mt-16 border-t border-app-border bg-app-bg">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center space-y-3">
              <span className="text-xs font-bold text-purple-primary uppercase tracking-widest">
                The Distinction
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold text-app-text tracking-tight">
                Why SkillVerse AI Outperforms Generic Tools
              </h2>
            </div>

            <div className="rounded-2xl border border-app-border bg-app-card overflow-hidden">
              <div className="hidden sm:grid sm:grid-cols-12 gap-2 p-3 sm:p-4 text-xs break-words font-bold text-app-muted uppercase tracking-wider border-b border-app-border bg-app-input">
                <div className="col-span-5">Feature Matrix</div>
                <div className="col-span-4 text-emerald-700 dark:text-emerald-300">SkillVerse AI</div>
                <div className="col-span-3 text-app-muted">Generic Problem Banks</div>
              </div>

              {[
                {
                  feat: 'Hiring Verification & Integrity',
                  sv: 'Deterministic code test runs + verified skill score',
                  other: 'Self-reported checkmarks',
                },
                {
                  feat: 'Campus Drive Eligibility Rules',
                  sv: 'Automated CGPA, branch & backlog evaluation',
                  other: 'Manual spreadsheet tracking',
                },
                {
                  feat: 'Mock Interview Voice Duplex',
                  sv: 'Real-time audio + live coding + latency feedback',
                  other: 'Static text prompts',
                },
                {
                  feat: 'ATS Heuristic Scoring',
                  sv: 'Vector PDF generation & recruiter keyword heuristics',
                  other: 'Basic generic resume templates',
                },
                {
                  feat: 'Institutional Multi-Tenant Analytics',
                  sv: 'Live batch readiness metrics for college placement cells',
                  other: 'None (Consumer single-player only)',
                },
              ].map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-4 text-sm break-words border-b border-app-border last:border-0 hover:bg-app-hover transition-colors items-center"
                >
                  <div className="sm:col-span-5 font-semibold text-app-text">{row.feat}</div>
                  <div className="sm:col-span-4 min-w-0 text-emerald-700 dark:text-emerald-300 font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />
                    <span className="min-w-0"><span className="sm:hidden">SkillVerse · </span>{row.sv}</span>
                  </div>
                  <div className="sm:col-span-3 text-app-muted"><span className="sm:hidden">Problem banks · </span>{row.other}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. HIGH-IMPACT FINAL CTA */}
        <section className="py-14 sm:py-20 scroll-mt-16 border-t border-app-border bg-app-bg relative overflow-hidden">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-7 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-purple-primary text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Free Student Registration Open</span>
            </div>

            <h2 className="text-3xl sm:text-5xl font-bold text-app-text tracking-tight">
              Ready for your first practice session?
            </h2>

            <p className="text-sm sm:text-base text-app-muted max-w-xl mx-auto leading-relaxed">
              Create a student account or take a look around with a demo profile.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
              <Button
                variant="primary"
                size="lg"
                onClick={() => navigate('/register')}
                className="w-full sm:w-auto text-sm px-8 py-3.5 font-bold"
              >
                Create Student Account
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => handleLaunchDemo('student')}
                className="w-full sm:w-auto text-sm px-8 py-3.5 border-app-border hover:border-indigo-500"
              >
                Launch Instant Demo
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* 8. FOOTER */}
      <footer className="border-t border-app-border bg-app-input py-12 text-app-muted text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <BrandLogo size="sm" />
            <div className="text-app-muted">
              © {new Date().getFullYear()} SkillVerse AI. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
