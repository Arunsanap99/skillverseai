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
import { BrandLogo } from '../components/common/BrandLogo';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../stores/useAuthStore';

export const LandingPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, loginAsDemo } = useAuthStore();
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
    <div className="min-h-screen bg-[#0E1422] text-slate-100 selection:bg-indigo-500/30 selection:text-indigo-200 font-sans relative overflow-hidden">
      {/* Subtle Background Glow & Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f293d0f_1px,transparent_1px),linear-gradient(to_bottom,#1f293d0f_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[450px] bg-gradient-to-b from-indigo-600/15 via-emerald-500/5 to-transparent blur-3xl pointer-events-none rounded-full" />

      {/* 1. PUBLIC NAVBAR */}
      <header className="sticky top-0 z-50 w-full border-b border-[#303C50]/80 bg-[#0E1422]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo with Version Pill */}
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2 hover:opacity-95 transition-opacity">
              <BrandLogo size="md" />
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
              v2.0 Linear UI
            </span>
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-[#A8B5CA]">
            <button
              onClick={() => scrollToSection('features')}
              className="hover:text-slate-100 transition-colors cursor-pointer"
            >
              Platform Suite
            </button>
            <button
              onClick={() => scrollToSection('bento-grid')}
              className="hover:text-slate-100 transition-colors cursor-pointer"
            >
              Architecture
            </button>
            <button
              onClick={() => scrollToSection('pathway')}
              className="hover:text-slate-100 transition-colors cursor-pointer"
            >
              Career Pathway
            </button>
            <button
              onClick={() => scrollToSection('comparison')}
              className="hover:text-slate-100 transition-colors cursor-pointer"
            >
              Why SkillVerse
            </button>
          </nav>

          {/* Desktop Auth Actions */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/app/dashboard')}
                glow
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
                  className="text-[#A8B5CA] hover:text-slate-100"
                >
                  Sign In
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleLaunchDemo('student')}
                  className="border-slate-700 hover:border-slate-500 text-xs"
                >
                  Quick Demo
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/register')}
                  glow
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
            aria-label="Toggle Navigation Menu"
            className="md:hidden p-2 rounded-lg text-[#A8B5CA] hover:text-white hover:bg-slate-800/60 transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-[#303C50] bg-[#0F1420] px-4 pt-3 pb-5 space-y-3">
            <div className="flex flex-col space-y-2 text-sm font-medium text-[#A8B5CA]">
              <button
                onClick={() => scrollToSection('features')}
                className="text-left py-2 hover:text-white transition-colors"
              >
                Platform Suite
              </button>
              <button
                onClick={() => scrollToSection('bento-grid')}
                className="text-left py-2 hover:text-white transition-colors"
              >
                Architecture
              </button>
              <button
                onClick={() => scrollToSection('pathway')}
                className="text-left py-2 hover:text-white transition-colors"
              >
                Career Pathway
              </button>
              <button
                onClick={() => scrollToSection('comparison')}
                className="text-left py-2 hover:text-white transition-colors"
              >
                Why SkillVerse
              </button>
            </div>
            <div className="pt-3 border-t border-[#303C50] flex flex-col gap-2">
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
        <section id="hero" className="pt-10 pb-14 md:pt-24 md:pb-28">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5 sm:space-y-7">
            {/* Announcement Pill with subtle shine */}
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-slate-900/90 border border-slate-700/80 text-[11px] sm:text-xs font-medium text-slate-300 shadow-sm backdrop-blur-md hover:border-slate-600 transition-colors cursor-default max-w-full">
              <span className="flex h-2 w-2 relative shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="text-emerald-400 font-bold truncate">2027 Campus Hiring Active</span>
              <span className="hidden sm:inline text-slate-600">•</span>
              <span className="hidden sm:inline">Deterministic Skill Verification Engine</span>
              <ChevronRight className="w-3.5 h-3.5 text-[#A8B5CA] shrink-0" />
            </div>

            {/* Main Headline */}
            <h1 className="text-[28px] sm:text-6xl lg:text-7xl font-black tracking-tight text-white max-w-5xl mx-auto leading-[1.12] sm:leading-[1.08]">
              Build Verified Skills.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-indigo-300">
                Command Your Career.
              </span>{' '}
              Crack Placements.
            </h1>

            {/* Subtitle */}
            <p className="text-sm sm:text-lg text-[#A8B5CA] max-w-2xl mx-auto leading-relaxed font-normal">
              The unified intelligence platform for engineering students and institutions. Real Monaco DSA execution, voice-duplex mock interviews, ATS resume diagnostics, and college placement drive engines.
            </p>

            {/* Call To Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3.5 pt-1 sm:pt-2">
              <Button
                variant="primary"
                size="lg"
                onClick={() => navigate('/register')}
                className="w-full sm:w-auto h-10 sm:h-auto text-sm px-6 sm:px-7 py-2.5 sm:py-3 font-semibold shadow-lg shadow-indigo-600/25"
                glow
              >
                Start Free as Student
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => handleLaunchDemo('student')}
                className="w-full sm:w-auto text-sm px-7 py-3 font-semibold border-slate-700 hover:border-slate-500 bg-slate-900/40"
              >
                <Play className="w-3.5 h-3.5 mr-2 text-emerald-400 fill-emerald-400/20" />
                Instant Interactive Demo
              </Button>
            </div>

            {/* Trust Metrics Bar */}
            <div className="pt-10 flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-xs text-[#A8B5CA] border-t border-[#303C50]/80 max-w-3xl mx-auto">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="text-slate-200 font-bold">12,400+</span> Students Tracked
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="text-slate-200 font-bold">450+</span> Campus Drive Opportunities
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="text-slate-200 font-bold">98.2%</span> Verified Interview Match
              </div>
            </div>
          </div>

          {/* 3. INTERACTIVE BENTO SHOWCASE CANVAS */}
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-14">
            <div className="rounded-2xl border border-[#303C50] bg-[#161D2E]/90 shadow-2xl p-4 sm:p-6 backdrop-blur-xl relative overflow-hidden">
              {/* Window Controls Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-[#303C50] gap-3">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-rose-500/80" />
                    <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                    <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                  </div>
                  <span className="ml-3 font-mono text-[11px] text-[#A8B5CA]">
                    skillverse.ai/preview-console
                  </span>
                </div>

                {/* Interactive Feature Tabs */}
                <div className="flex items-center gap-1 bg-[#141A28] p-1 rounded-xl border border-[#303C50]">
                  <button
                    onClick={() => setActiveShowcaseTab('dsa')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                      activeShowcaseTab === 'dsa'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-[#A8B5CA] hover:text-slate-200'
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    Monaco DSA
                  </button>
                  <button
                    onClick={() => setActiveShowcaseTab('interview')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                      activeShowcaseTab === 'interview'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-[#A8B5CA] hover:text-slate-200'
                    }`}
                  >
                    <Target className="w-3.5 h-3.5" />
                    AI Mock Voice
                  </button>
                  <button
                    onClick={() => setActiveShowcaseTab('ats')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                      activeShowcaseTab === 'ats'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-[#A8B5CA] hover:text-slate-200'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    ATS Heuristics
                  </button>
                  <button
                    onClick={() => setActiveShowcaseTab('drives')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                      activeShowcaseTab === 'drives'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-[#A8B5CA] hover:text-slate-200'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    Drive Engine
                  </button>
                </div>
              </div>

              {/* TAB CONTENT: MONACO DSA */}
              {activeShowcaseTab === 'dsa' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-[#A8B5CA]">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-200">Problem #42: Trapping Rain Water</span>
                      <span className="px-2 py-0.5 rounded text-[10px] bg-rose-500/10 text-rose-400 font-bold border border-rose-500/20">
                        Hard
                      </span>
                    </div>
                    <span className="text-emerald-400 font-mono text-[11px]">Runtime: O(N) Time • O(1) Space</span>
                  </div>

                  {/* Code Mock Window */}
                  <div className="rounded-xl bg-[#080B11] border border-[#303C50] p-4 font-mono text-xs text-slate-300 leading-relaxed overflow-x-auto">
                    <p className="text-slate-500">// Two-pointer optimal barrier traversal</p>
                    <p>
                      <span className="text-indigo-400">function</span> <span className="text-teal-300">trap</span>(height: <span className="text-amber-300">number[]</span>): <span className="text-amber-300">number</span> {'{'}
                    </p>
                    <p className="pl-4">
                      <span className="text-indigo-400">let</span> left = 0, right = height.length - 1;
                    </p>
                    <p className="pl-4">
                      <span className="text-indigo-400">let</span> leftMax = 0, rightMax = 0, totalWater = 0;
                    </p>
                    <p className="pl-4 text-emerald-400">
                      while (left &lt; right) {'{'} ... {'}'}
                    </p>
                    <p className="pl-4">
                      <span className="text-indigo-400">return</span> totalWater;
                    </p>
                    <p>{'}'}</p>
                  </div>

                  {/* Testrunner status pill */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs">
                    <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>✓ 35 / 35 Test Cases Passed (42ms • Beats 96.4% of submissions)</span>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate('/app/learning/dsa-platform')}
                      className="text-xs py-1 h-7"
                    >
                      Open Monaco Editor
                    </Button>
                  </div>
                </div>
              )}

              {/* TAB CONTENT: AI MOCK INTERVIEW */}
              {activeShowcaseTab === 'interview' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-[#A8B5CA]">
                    <span className="font-bold text-slate-200">Google SWE System Design Simulation (Round 2)</span>
                    <span className="text-indigo-400 font-semibold">Voice Duplex Active</span>
                  </div>

                  <div className="p-4 rounded-xl bg-[#080B11] border border-[#303C50] space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center font-bold text-xs text-white">
                        AI
                      </div>
                      <div className="text-xs text-slate-300">
                        <span className="font-bold text-indigo-400">Interviewer: </span>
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

                    <div className="flex items-center justify-between text-[11px] text-[#A8B5CA] pt-1">
                      <span>Articulate Latency: <strong className="text-emerald-400">240ms</strong></span>
                      <span>System Architecture Rubric: <strong className="text-indigo-300">92 / 100</strong></span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs">
                    <span className="text-indigo-300">Simulate Google, Amazon, Microsoft, and FinTech technical rounds.</span>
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
                  <div className="flex items-center justify-between text-xs text-[#A8B5CA]">
                    <span className="font-bold text-slate-200">Alex_Chen_SWE_2027.pdf Heuristic Diagnostic</span>
                    <span className="text-emerald-400 font-bold text-sm">ATS Score: 94 / 100</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-[#080B11] border border-[#303C50] space-y-1">
                      <span className="text-[11px] text-[#A8B5CA]">Keyword Verification</span>
                      <div className="text-lg font-bold text-emerald-400">96% Matched</div>
                      <p className="text-[10px] text-slate-500">React, TypeScript, Go, Docker, Redis</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#080B11] border border-[#303C50] space-y-1">
                      <span className="text-[11px] text-[#A8B5CA]">Metric Impact Score</span>
                      <div className="text-lg font-bold text-indigo-400">9.2 / 10</div>
                      <p className="text-[10px] text-slate-500">Action verbs & quantifiable outcomes</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#080B11] border border-[#303C50] space-y-1">
                      <span className="text-[11px] text-[#A8B5CA]">Parser Safety</span>
                      <div className="text-lg font-bold text-teal-400">100% Vector</div>
                      <p className="text-[10px] text-slate-500">Single-column ATS friendly structure</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-teal-500/10 border border-teal-500/20 text-xs">
                    <span className="text-teal-300">Live PDF compilation with instant ATS gap warnings.</span>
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
                  <div className="flex items-center justify-between text-xs text-[#A8B5CA]">
                    <span className="font-bold text-slate-200">Campus Recruitment Rule Engine (Tier-1 Software Roles)</span>
                    <span className="text-emerald-400 font-bold">14 Companies Live</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-[#080B11] border border-[#303C50] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white">Google — University Graduate SWE</span>
                        <span className="text-emerald-400 font-bold">32.5 LPA</span>
                      </div>
                      <p className="text-[11px] text-[#A8B5CA]">Criteria: CGPA ≥ 8.0 • CS / IT / ECE • 0 Backlogs</p>
                      <div className="text-[10px] text-emerald-400 font-semibold">✓ You Meet All Deterministic Criteria</div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#080B11] border border-[#303C50] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white">Microsoft — SDE Full-Stack</span>
                        <span className="text-emerald-400 font-bold">26.0 LPA</span>
                      </div>
                      <p className="text-[11px] text-[#A8B5CA]">Criteria: CGPA ≥ 7.5 • All Engineering Branches</p>
                      <div className="text-[10px] text-emerald-400 font-semibold">✓ Eligible for Coding Round 1</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs">
                    <span className="text-emerald-300">Never miss a campus drive with deterministic rule verification.</span>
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
        <section id="bento-grid" className="py-24 border-t border-[#303C50]/80 bg-[#0B0F19]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest">
                System Architecture
              </span>
              <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
                Engineered for High-Stakes Career Results
              </h2>
              <p className="text-sm sm:text-base text-[#A8B5CA] leading-relaxed">
                Six integrated intelligence engines power the complete journey from first semester code practice to university campus placement day.
              </p>
            </div>

            {/* Asymmetrical Bento Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Card 1: 2-column Span - AI Career Trajectory */}
              <div className="md:col-span-2 rounded-2xl border border-[#303C50] bg-[#0E1422] p-7 space-y-5 hover:border-indigo-500/40 transition-all duration-300 relative overflow-hidden group">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                  <Compass className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-white">AI Career Advisor & Trajectory Intelligence</h3>
                  <p className="text-xs text-[#A8B5CA] max-w-xl leading-relaxed">
                    Maps your target roles (Full Stack, Backend, Systems, AI) against real-world tech requirements. Deterministically identifies missing prerequisite concepts and constructs weekly learning roadmaps.
                  </p>
                </div>
                {/* Visual graphic preview */}
                <div className="p-4 rounded-xl bg-[#090D16] border border-[#303C50]/80 grid grid-cols-3 gap-3 text-xs">
                  <div className="space-y-1">
                    <span className="text-slate-500 text-[10px]">Target Trajectory</span>
                    <div className="font-bold text-slate-200">Distributed Systems Engineer</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 text-[10px]">Verified Skill Score</span>
                    <div className="font-bold text-emerald-400">89% Match</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 text-[10px]">Next Milestone</span>
                    <div className="font-bold text-indigo-400">Raft Consensus Lab</div>
                  </div>
                </div>
              </div>

              {/* Card 2: 1-column Span - Monaco DSA Engine */}
              <div className="rounded-2xl border border-[#303C50] bg-[#0E1422] p-7 space-y-5 hover:border-emerald-500/40 transition-all duration-300 relative overflow-hidden group">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <Code2 className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-white">Monaco DSA Platform</h3>
                  <p className="text-xs text-[#A8B5CA] leading-relaxed">
                    Browser-based Monaco editor with real execution, time complexity verification, and 100+ curated algorithmic topics.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#090D16] border border-[#303C50]/80 font-mono text-[11px] text-emerald-400">
                  ✓ O(N log N) Heap Sort • Passed
                </div>
              </div>

              {/* Card 3: 1-column Span - Simulated Interviews */}
              <div className="rounded-2xl border border-[#303C50] bg-[#0E1422] p-7 space-y-5 hover:border-cyan-500/40 transition-all duration-300 relative overflow-hidden group">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                  <Target className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-white">Voice & Video Mock Interviews</h3>
                  <p className="text-xs text-[#A8B5CA] leading-relaxed">
                    Simulate real recruiter rounds with AI avatars, live coding execution, behavioral evaluation, and objective feedback.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#090D16] border border-[#303C50]/80 text-[11px] text-cyan-300">
                  Diagnostic Rubric: 88% System Design
                </div>
              </div>

              {/* Card 4: 2-column Span - Placement & Recruiter Portal */}
              <div className="md:col-span-2 rounded-2xl border border-[#303C50] bg-[#0E1422] p-7 space-y-5 hover:border-indigo-500/40 transition-all duration-300 relative overflow-hidden group">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                  <Building2 className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-white">Campus Placement & Verified Recruiter Portal</h3>
                  <p className="text-xs text-[#A8B5CA] max-w-xl leading-relaxed">
                    College placement coordinators manage drive cutoffs; recruiters search candidates verified by deterministic coding assessments and project metrics.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#090D16] border border-[#303C50]/80 grid grid-cols-3 gap-3 text-xs">
                  <div className="space-y-1">
                    <span className="text-slate-500 text-[10px]">Eligibility Engine</span>
                    <div className="font-bold text-emerald-400">CGPA + Branch + Backlogs</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 text-[10px]">Multi-Round Pipeline</span>
                    <div className="font-bold text-slate-200">OA → Tech 1 → HR → Offer</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 text-[10px]">Hiring Accuracy</span>
                    <div className="font-bold text-indigo-400">Zero Unverified Claims</div>
                  </div>
                </div>
              </div>

              {/* Card 5: 1-column Span - Portfolio Builder */}
              <div className="rounded-2xl border border-[#303C50] bg-[#0E1422] p-7 space-y-5 hover:border-amber-500/40 transition-all duration-300 relative overflow-hidden group">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                  <Globe className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-white">Verified Portfolio Builder</h3>
                  <p className="text-xs text-[#A8B5CA] leading-relaxed">
                    Host a high-converting public developer portfolio at a custom slug (<code className="text-indigo-400">/p/:slug</code>) with verified test metrics and badges.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#090D16] border border-[#303C50]/80 text-[11px] text-amber-300">
                  Custom Slug: /p/alex-chen-dev
                </div>
              </div>

              {/* Card 6: 2-column Span - RAG Study Assistant */}
              <div className="md:col-span-2 rounded-2xl border border-[#303C50] bg-[#0E1422] p-7 space-y-5 hover:border-teal-500/40 transition-all duration-300 relative overflow-hidden group">
                <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-white">RAG Course Study Assistant & Document Workspace</h3>
                  <p className="text-xs text-[#A8B5CA] max-w-xl leading-relaxed">
                    Upload syllabus textbooks, slides, and research papers. Ask deep technical questions with semantic vector citations and instant flashcard generation.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#090D16] border border-[#303C50]/80 flex items-center justify-between text-xs">
                  <span className="text-[#A8B5CA]">Source: Operating Systems Concepts (Silberschatz) • Section 7.4</span>
                  <span className="text-teal-400 font-bold">Citation Verified</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. STRUCTURED CAREER PATHWAY */}
        <section id="pathway" className="py-24 border-t border-[#303C50]/80 bg-[#0E1422]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest">
                Career Roadmap
              </span>
              <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
                The 4-Step Placement Readiness Pipeline
              </h2>
              <p className="text-sm sm:text-base text-[#A8B5CA] leading-relaxed">
                A verified step-by-step roadmap to take you from core programming fundamentals to top placement offers.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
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
                  className="p-6 rounded-2xl border border-[#303C50] bg-[#161D2E] space-y-4 hover:border-slate-700 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <span className="text-xs font-black font-mono px-2 py-1 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      Phase {item.step}
                    </span>
                    <h4 className="text-base font-bold text-white leading-tight">{item.title}</h4>
                    <p className="text-xs text-[#A8B5CA] leading-relaxed">{item.desc}</p>
                  </div>
                  <div className="pt-2 flex items-center gap-1.5 text-xs text-emerald-400 font-semibold">
                    <span>Verified Milestone</span>
                    <Check className="w-3.5 h-3.5" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. COMPARISON MATRIX (WHY SKILLVERSE AI) */}
        <section id="comparison" className="py-24 border-t border-[#303C50]/80 bg-[#0B0F19]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center space-y-3">
              <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest">
                The Distinction
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                Why SkillVerse AI Outperforms Generic Tools
              </h2>
            </div>

            <div className="rounded-2xl border border-[#303C50] bg-[#161D2E] overflow-hidden">
              <div className="grid grid-cols-12 p-4 text-xs font-bold text-[#A8B5CA] uppercase tracking-wider border-b border-[#303C50] bg-slate-900/50">
                <div className="col-span-5">Feature Matrix</div>
                <div className="col-span-4 text-emerald-400">SkillVerse AI</div>
                <div className="col-span-3 text-slate-500">Generic Problem Banks</div>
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
                  className="grid grid-cols-12 p-4 text-xs border-b border-[#303C50]/60 last:border-0 hover:bg-slate-800/20 transition-colors items-center"
                >
                  <div className="col-span-5 font-semibold text-slate-200">{row.feat}</div>
                  <div className="col-span-4 text-emerald-400 font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{row.sv}</span>
                  </div>
                  <div className="col-span-3 text-slate-500">{row.other}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. HIGH-IMPACT FINAL CTA */}
        <section className="py-24 border-t border-[#303C50]/80 bg-gradient-to-b from-[#0B0F19] to-[#0A0E17] relative overflow-hidden">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-7 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Free Student Registration Open</span>
            </div>

            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Ready to Accelerate Your Career Trajectory?
            </h2>

            <p className="text-sm sm:text-base text-[#A8B5CA] max-w-xl mx-auto leading-relaxed">
              Join thousands of engineering students mastering verified coding skills and preparing for Tier-1 company campus drives.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
              <Button
                variant="primary"
                size="lg"
                onClick={() => navigate('/register')}
                className="w-full sm:w-auto text-sm px-8 py-3.5 font-bold shadow-lg shadow-indigo-600/30"
                glow
              >
                Create Student Account
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => handleLaunchDemo('student')}
                className="w-full sm:w-auto text-sm px-8 py-3.5 border-slate-700 hover:border-slate-500"
              >
                Launch Instant Demo
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* 8. FOOTER */}
      <footer className="border-t border-[#303C50]/80 bg-[#1B2436] py-12 text-slate-500 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <BrandLogo size="sm" />
              <span className="text-[#A8B5CA] font-medium">SkillVerse AI</span>
            </div>

            <div className="flex items-center gap-2 text-emerald-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              All Platform Services & Placement APIs Operational (99.98% Uptime)
            </div>

            <div className="text-slate-500">
              © {new Date().getFullYear()} SkillVerse AI. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
