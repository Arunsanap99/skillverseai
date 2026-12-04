import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Compass,
  Briefcase,
  GraduationCap,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  ArrowRight,
  Target,
  Award,
  Code2,
  Clock,
  Layers,
  ChevronRight,
  FileText,
  Cpu,
  ShieldCheck,
  Edit3,
  BarChart2,
  Columns,
  Bot,
  MapPin,
  Building2,
  Zap,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { useCareerAdvisorStore } from '../../stores/useCareerAdvisorStore';
import { useStudentProfileStore } from '../../stores/useStudentProfileStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { cn } from '../../utils/cn';

export const CareerDashboardOverview = () => {
  const navigate = useNavigate();
  const authUser = useAuthStore((state) => state.user);
  const studentProfile = useStudentProfileStore();
  const {
    careerPreferences,
    getRecommendations,
    getReadinessMetrics,
    setActiveTab,
    openCareerDetails,
    openEditPreferences,
    setGapAnalysisTargetRoleId,
    setActionPlanRoleId,
    isAssessmentCompleted,
  } = useCareerAdvisorStore();

  const readiness = getReadinessMetrics();
  const recommendations = getRecommendations();
  const topRecommendations = recommendations.slice(0, 3);

  const personal = studentProfile.personalInfo || {};
  const education = studentProfile.education || {};
  const skills = studentProfile.skills || [];
  const verifiedSkills = skills.filter((s) => s.verified);

  const studentName = personal.fullName || authUser?.displayName || 'Vaishnavi Kumavat';
  const headline = personal.headline || 'Full-Stack Developer & Distributed Systems Engineer | Aspiring SDE @ Tier-1 Tech';

  // Group skills by category
  const categories = {};
  skills.forEach((s) => {
    const cat = s.category || 'Other';
    if (!categories[cat]) categories[cat] = 0;
    categories[cat]++;
  });

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* 1. Luxurious Hero Banner — Enlarged & Spacious with Dual Theme Support */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-100 via-white to-slate-50 dark:from-[#12161F] dark:via-[#12161F] dark:to-[#0E121A] border border-[#DCE3EE] dark:border-[#303C50] p-8 sm:p-10 lg:p-12 min-h-[260px] sm:min-h-[290px] shadow-sm dark:shadow-xl dark:shadow-black/40 transition-all flex flex-col justify-center">
        {/* Soft background ambient glows */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-500/5 dark:bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-96 h-96 bg-emerald-500/5 dark:bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8 lg:gap-12">
          {/* Left Text Block */}
          <div className="space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>AI Trajectory & Placement Intelligence</span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#0F172A] dark:text-[#F8FAFC] tracking-tight leading-tight">
              Welcome to Career Advisor,{' '}
              <span className="text-emerald-400">
                {studentName}
              </span>
            </h1>

            {/* Structured Headline & Context */}
            <div className="space-y-2 pt-0.5">
              <p className="text-sm sm:text-base font-semibold text-slate-800 dark:text-[#A8B5CA]/95 leading-relaxed">
                {headline}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300/80 leading-relaxed max-w-xl">
                Your verified technical competencies and academic credentials are continuously benchmarked against Tier-1 technology hiring expectations.
              </p>
            </div>

            {/* Quick status pill highlights */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-white/80 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5 shadow-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                {verifiedSkills.length} Verified Skills
              </span>
              <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-white/80 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 shadow-xs">
                <GraduationCap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Batch of {education.graduationYear || '2026'}
              </span>
              <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-white/80 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] text-emerald-400 flex items-center gap-1.5 shadow-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                {readiness.overallScore}% Placement Readiness
              </span>
            </div>
          </div>

          {/* Right Action Panel */}
          <div className="flex flex-col gap-3 sm:min-w-[260px] flex-shrink-0">
            <Button
              variant="primary"
              size="md"
              onClick={() => setActiveTab('recommendations')}
              rightIcon={<ArrowRight className="w-4 h-4" />}
              className="w-full justify-between bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm shadow-md shadow-emerald-500/20 rounded-xl py-3"
            >
              <span>11 Career Trajectories</span>
            </Button>

            <div className="grid grid-cols-2 gap-2.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveTab('gap-analysis')}
                leftIcon={<BarChart2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
                className="justify-center border-slate-300 dark:border-[#303C50] text-slate-700 dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-white/5 bg-white dark:bg-[#161D2E]/80 text-xs font-semibold rounded-xl shadow-xs"
              >
                Skill Gap
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveTab('coach')}
                leftIcon={<Bot className="w-3.5 h-3.5 text-emerald-400" />}
                className="justify-center border-slate-300 dark:border-[#303C50] text-slate-700 dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-white/5 bg-white dark:bg-[#161D2E]/80 text-xs font-semibold rounded-xl shadow-xs"
              >
                AI Coach
              </Button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setActiveTab('comparison')}
              leftIcon={<Columns className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
              className="w-full justify-center border-slate-300 dark:border-[#303C50] text-slate-700 dark:text-[#A8B5CA] hover:bg-slate-100 dark:hover:bg-white/5 bg-white/70 dark:bg-transparent text-xs rounded-xl shadow-xs"
            >
              Compare Career Paths
            </Button>
          </div>
        </div>
      </div>

      {/* 2. Key Metrics Grid: High Contrast & Readability with 3D Forward-Step Elevation */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Metric 1: Placement Readiness */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Placement Readiness Overview"
          className="career-interactive-card p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] shadow-sm dark:shadow-md dark:shadow-black/40 flex flex-col justify-between space-y-4 outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-default"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="card-icon-pop w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-[#64748B] dark:text-[#A8B5CA] uppercase tracking-wider">
                Placement Readiness
              </span>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300">
              Tier-1 Ready
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-black text-[#0F172A] dark:text-[#F8FAFC] tracking-tight font-mono">
                {readiness.overallScore}%
              </span>
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Above Placement Average
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-zinc-300 leading-normal">
              Objectively scored against verified skills, project implementations, and benchmark tests.
            </p>
          </div>

          {/* Segmented Milestone Bar */}
          <div className="space-y-2 pt-2 border-t border-[#DCE3EE] dark:border-[#303C50]/80">
            <div className="w-full h-2.5 bg-slate-100 dark:bg-[#161D2E] rounded-full overflow-hidden border border-[#DCE3EE] dark:border-[#303C50] p-0.5">
              <div
                className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full transition-all duration-500 shadow-sm shadow-emerald-400/30"
                style={{ width: `${readiness.overallScore}%` }}
              />
            </div>
            <div className="grid grid-cols-3 text-[10px] text-slate-500 dark:text-zinc-400 font-semibold text-center">
              <span className="text-emerald-600 dark:text-emerald-300 font-bold">✓ Foundations</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">✓ Tech Screening</span>
              <span className="text-slate-500 dark:text-zinc-400">Offer Qualified</span>
            </div>
          </div>
        </div>

        {/* Metric 2: Profile Completeness */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Profile Completeness Overview"
          className="career-interactive-card p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] shadow-sm dark:shadow-md dark:shadow-black/40 flex flex-col justify-between space-y-4 outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-default"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="card-icon-pop w-8 h-8 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-[#DCE3EE] dark:border-[#303C50] text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-[#64748B] dark:text-[#A8B5CA] uppercase tracking-wider">
                Profile Completeness
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 dark:bg-emerald-500/15 border border-[#DCE3EE] dark:border-[#303C50] px-2 py-0.5 rounded-full">
              {readiness.completedItems} / {readiness.totalItems} Items
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-black text-[#0F172A] dark:text-[#F8FAFC] tracking-tight font-mono">
                {readiness.completionPct}%
              </span>
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Placement Profile Strength
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-zinc-300 leading-normal">
              Complete catalog of your education, projects, certifications, and technical proficiencies.
            </p>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#DCE3EE] dark:border-[#303C50]/80">
            <div className="w-full h-2.5 bg-slate-100 dark:bg-[#161D2E] rounded-full overflow-hidden border border-[#DCE3EE] dark:border-[#303C50] p-0.5">
              <div
                className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full transition-all duration-500"
                style={{ width: `${readiness.completionPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className={cn('font-semibold', isAssessmentCompleted ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400')}>
                {isAssessmentCompleted ? '✓ Assessment Active' : '○ 8 Qs Assessment Pending'}
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-white font-bold flex items-center gap-1 cursor-pointer transition-colors"
              >
                View Checklist →
              </button>
            </div>
          </div>
        </div>

        {/* Metric 3: Academic Snapshot */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Academic Snapshot"
          className="career-interactive-card p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] shadow-sm dark:shadow-md dark:shadow-black/40 flex flex-col justify-between space-y-4 outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-default"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="card-icon-pop w-8 h-8 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                <GraduationCap className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-[#64748B] dark:text-[#A8B5CA] uppercase tracking-wider">
                Academic Snapshot
              </span>
            </div>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              Batch of {education.graduationYear || '2026'}
            </span>
          </div>

          {/* College & Degree cleanly separated */}
          <div className="space-y-1.5">
            <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
              {education.college || 'MET Bhujbal Knowledge City, Nashik'}
            </h4>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {education.degree || 'Bachelor of Technology (B.Tech)'}
            </p>
            <p className="text-xs text-slate-600 dark:text-zinc-300">
              {education.specialization || 'Computer Science & Engineering'}
            </p>
          </div>

          <div className="flex items-center justify-between pt-2.5 border-t border-[#DCE3EE] dark:border-[#303C50]/80 text-xs">
            <div>
              <span className="text-slate-500 dark:text-zinc-400 text-[11px]">Cumulative GPA: </span>
              <span className="font-black text-emerald-600 dark:text-emerald-400 font-mono text-sm ml-1">
                {education.cgpa || '7.95'} <span className="text-slate-400 dark:text-zinc-400 font-normal text-xs">/ {education.maxCgpa || '10.0'}</span>
              </span>
            </div>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-500/10 dark:bg-emerald-500/15 px-2.5 py-0.5 rounded-full border border-[#DCE3EE] dark:border-[#303C50]">
              Dean's Honor List
            </span>
          </div>
        </div>
      </div>

      {/* 3. Split Row: Top Career Recommendations & Target Preferences */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (Span 7): Top Career Recommendations */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                <Target className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <span>Top Recommended Career Trajectories</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Ranked using deterministic skill matrix and assessment alignment
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setActiveTab('recommendations')}
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-400 dark:hover:text-white text-xs"
            >
              See All 11 Roles
            </Button>
          </div>

          <div className="space-y-3.5">
            {topRecommendations.map((role) => (
              <div
                key={role.id}
                tabIndex={0}
                role="button"
                aria-label={`View details for ${role.title}`}
                onClick={() => openCareerDetails(role.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openCareerDetails(role.id);
                  }
                }}
                className="career-interactive-card group p-5 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] cursor-pointer shadow-sm dark:shadow-md dark:shadow-black/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                <div className="space-y-2.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-emerald-600 dark:group-hover:text-emerald-300 transition-colors">
                      {role.title}
                    </h3>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/10 dark:bg-emerald-500/15 border border-[#DCE3EE] dark:border-[#303C50] text-emerald-600 dark:text-emerald-400">
                      {role.sector}
                    </span>
                    {role.isTargetRole && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-500 dark:text-emerald-400" />
                        Target Role
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 dark:text-zinc-200 leading-relaxed">
                    {role.whyRecommended}
                  </p>

                  {/* Matching skills chip preview */}
                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">Skills:</span>
                    {role.matchingSkills.slice(0, 3).map((s, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-semibold px-2.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-1 shadow-xs"
                      >
                        <CheckCircle2 className="w-2.5 h-2.5 text-emerald-500 dark:text-emerald-400" />
                        {s.name}
                      </span>
                    ))}
                    {role.missingSkills.length > 0 && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                        +{role.missingSkills.length} to learn
                      </span>
                    )}
                  </div>
                </div>

                {/* Match Score & Action Buttons */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 flex-shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#DCE3EE] dark:border-[#303C50]/80">
                  <div className="card-icon-pop flex items-baseline gap-1 bg-emerald-500/5 dark:bg-[#161D2E] px-3 py-1 rounded-xl border border-[#DCE3EE] dark:border-[#303C50]">
                    <span className="text-xl font-black text-[#0F172A] dark:text-[#F8FAFC] font-mono">
                      {role.matchPercentage}%
                    </span>
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">Match</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setGapAnalysisTargetRoleId(role.id);
                        setActiveTab('gap-analysis');
                      }}
                      className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 font-bold hover:underline"
                    >
                      Skill Gap →
                    </button>
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold group-hover:translate-x-1 transition-transform flex items-center gap-0.5">
                      Blueprint <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column (Span 5): Target Preferences & Verified Competencies */}
        <div className="lg:col-span-5 space-y-5">
          {/* Target Role & Preferences Card */}
          <div
            tabIndex={0}
            role="region"
            aria-label="Target Roles and Preferences"
            className="career-interactive-card p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-4 shadow-sm dark:shadow-md dark:shadow-black/40 outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-default"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE3EE] dark:border-[#303C50]/80">
              <div className="flex items-center gap-2.5">
                <div className="card-icon-pop w-8 h-8 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-[#DCE3EE] dark:border-[#303C50] text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Briefcase className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">Target Roles & Preferences</h3>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={openEditPreferences}
                leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-400 dark:hover:text-white text-xs cursor-pointer"
              >
                Edit
              </Button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <span className="text-slate-500 dark:text-zinc-400 block mb-2 font-medium">Desired Engineering Roles:</span>
                <div className="flex flex-wrap gap-1.5">
                  {(careerPreferences.targetRoles || []).map((role, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-xl text-xs font-semibold bg-emerald-500/10 dark:bg-[#161D2E] text-emerald-700 dark:text-[#F8FAFC] border border-[#DCE3EE] dark:border-[#303C50] shadow-xs"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#DCE3EE] dark:border-[#303C50]/80">
                <div>
                  <span className="text-slate-500 dark:text-zinc-400 block text-[11px] flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    Preferred Locations
                  </span>
                  <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5 block">
                    {(careerPreferences.preferredLocations || []).slice(0, 3).join(', ')}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-zinc-400 block text-[11px] flex items-center gap-1">
                    <Building2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    Work Arrangement
                  </span>
                  <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5 block">
                    {careerPreferences.workMode || 'Hybrid / Remote'}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-[#DCE3EE] dark:border-[#303C50]/80 flex items-center justify-between">
                <span className="text-slate-500 dark:text-zinc-400 text-[11px]">Target Compensation Range:</span>
                <span className="font-black text-emerald-600 dark:text-emerald-400 font-mono text-sm">
                  {careerPreferences.expectedCtc ? careerPreferences.expectedCtc.split('(')[0] : '₹18 - 28 LPA'}
                </span>
              </div>
            </div>
          </div>

          {/* Technical Skills Category Meter */}
          <div
            tabIndex={0}
            role="region"
            aria-label="Verified Competencies"
            className="career-interactive-card p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-4 shadow-sm dark:shadow-md dark:shadow-black/40 outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-default"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE3EE] dark:border-[#303C50]/80">
              <div className="flex items-center gap-2.5">
                <div className="card-icon-pop w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Code2 className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">Verified Competencies</h3>
              </div>
              <span className="text-xs text-emerald-700 dark:text-emerald-400 font-mono font-bold bg-emerald-100 dark:bg-emerald-500/15 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-500/30">
                {verifiedSkills.length} of {skills.length} Verified
              </span>
            </div>

            <div className="space-y-3">
              {Object.entries(categories).map(([cat, count]) => {
                const catSkills = skills.filter((s) => (s.category || 'Other') === cat);
                const verifiedInCat = catSkills.filter((s) => s.verified).length;
                const pct = Math.round((verifiedInCat / Math.max(1, catSkills.length)) * 100);

                return (
                  <div key={cat} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-zinc-200">{cat}</span>
                      <span className="text-slate-500 dark:text-zinc-400 font-mono text-[11px]">
                        {verifiedInCat}/{count} verified ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 dark:bg-[#161D2E] rounded-full overflow-hidden border border-[#DCE3EE] dark:border-[#303C50]">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Recommended Next Actions: 4 Distinct High-Yield Cards */}
      <div className="space-y-4 pt-2">
        <h2 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <span>Recommended Next Actions for Placement Velocity</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Action 1: Career Assessment */}
          <div
            tabIndex={0}
            role="region"
            aria-label="Diagnostic Career Assessment Action"
            className="career-interactive-card p-5 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] flex flex-col justify-between space-y-4 shadow-sm dark:shadow-md dark:shadow-black/40 group outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-default"
          >
            <div className="space-y-2">
              <div className="card-icon-pop w-10 h-10 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-[#DCE3EE] dark:border-[#303C50] text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Compass className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-emerald-600 dark:group-hover:text-emerald-300 transition-colors">
                {isAssessmentCompleted ? 'Review Assessment' : '8-Question Diagnostic'}
              </h4>
              <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                {isAssessmentCompleted
                  ? 'Your answers are active. Retake anytime to realign recommendations with changing interests.'
                  : 'Pinpoint your technical domain preferences, programming style, and ideal engineering stack.'}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setActiveTab('assessment')}
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              className="w-full justify-between border-slate-300 dark:border-[#303C50] text-slate-700 dark:text-[#A8B5CA] hover:bg-slate-100 dark:hover:bg-white/5 bg-slate-50 dark:bg-transparent text-xs rounded-xl shadow-xs cursor-pointer"
            >
              {isAssessmentCompleted ? 'Retake Diagnostic' : 'Start Diagnostic'}
            </Button>
          </div>

          {/* Action 2: Practice DSA Coding */}
          <div
            tabIndex={0}
            role="region"
            aria-label="Monaco DSA Platform Action"
            className="career-interactive-card p-5 rounded-3xl bg-white dark:bg-[#161D2E] border border-slate-200/90 dark:border-sky-500/25 flex flex-col justify-between space-y-4 shadow-sm dark:shadow-md dark:shadow-black/40 group outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-default"
          >
            <div className="space-y-2">
              <div className="card-icon-pop w-10 h-10 rounded-2xl bg-sky-100 dark:bg-sky-500/20 border border-sky-200 dark:border-sky-500/35 text-sky-700 dark:text-sky-300 flex items-center justify-center">
                <Cpu className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-sky-700 dark:group-hover:text-sky-200 transition-colors">
                Monaco DSA Platform
              </h4>
              <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                Elevate algorithmic problem solving across 74 placement topics, curated sheets, and tier-1 company tracks.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/app/learning/dsa-platform')}
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              className="w-full justify-between border-slate-300 dark:border-sky-500/35 text-slate-700 dark:text-sky-200 hover:bg-slate-100 dark:hover:bg-sky-500/15 bg-slate-50 dark:bg-transparent text-xs rounded-xl shadow-xs cursor-pointer"
            >
              Solve DSA Problems
            </Button>
          </div>

          {/* Action 3: Build Resume */}
          <div
            tabIndex={0}
            role="region"
            aria-label="AI ATS Resume Builder Action"
            className="career-interactive-card p-5 rounded-3xl bg-white dark:bg-[#161D2E] border border-slate-200/90 dark:border-emerald-500/25 flex flex-col justify-between space-y-4 shadow-sm dark:shadow-md dark:shadow-black/40 group outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-default"
          >
            <div className="space-y-2">
              <div className="card-icon-pop w-10 h-10 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 border border-emerald-500/25 dark:border-emerald-500/35 text-emerald-400 flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-emerald-400 transition-colors">
                AI ATS Resume Builder
              </h4>
              <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                Import your verified student profile into professional A4 templates with deterministic ATS checks.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/app/career/resume-builder')}
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              className="w-full justify-between border-slate-300 dark:border-emerald-500/35 text-slate-700 dark:text-emerald-300 hover:bg-slate-100 dark:hover:bg-emerald-500/15 bg-slate-50 dark:bg-transparent text-xs rounded-xl shadow-xs cursor-pointer"
            >
              Open Resume Builder
            </Button>
          </div>

          {/* Action 4: AI Career Coach */}
          <div
            tabIndex={0}
            role="region"
            aria-label="AI Career Coach Action"
            className="career-interactive-card p-5 rounded-3xl bg-white dark:bg-[#161D2E] border border-slate-200/90 dark:border-emerald-500/25 flex flex-col justify-between space-y-4 shadow-sm dark:shadow-md dark:shadow-black/40 group outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-default"
          >
            <div className="space-y-2">
              <div className="card-icon-pop w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-200 dark:border-emerald-500/35 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-emerald-700 dark:group-hover:text-emerald-200 transition-colors">
                AI Career Coach
              </h4>
              <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                Ask tailored questions about placement rounds, projects, or internship readiness grounded on your profile.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setActiveTab('coach')}
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              className="w-full justify-between border-slate-300 dark:border-emerald-500/35 text-slate-700 dark:text-emerald-200 hover:bg-slate-100 dark:hover:bg-emerald-500/15 bg-slate-50 dark:bg-transparent text-xs rounded-xl shadow-xs cursor-pointer"
            >
              Chat with AI Coach
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
