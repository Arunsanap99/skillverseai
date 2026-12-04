import React, { useState, useEffect } from 'react';
import {
  Search,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Briefcase,
  Layers,
  HelpCircle,
  RotateCcw,
  RotateCw,
  Code,
  Server,
  Terminal,
  Cpu,
  Shield,
  Database,
  Cloud,
  Smartphone,
  X,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { useCareerAdvisorStore } from '../../stores/useCareerAdvisorStore';
import { cn } from '../../utils/cn';

// Helper to assign a signature icon to each career domain/role
const getRoleIcon = (roleId, sector) => {
  switch (roleId) {
    case 'full-stack-developer':
      return <Layers className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
    case 'backend-developer':
      return <Server className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />;
    case 'frontend-developer':
      return <Code className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
    case 'software-engineer':
      return <Terminal className="w-5 h-5 text-sky-600 dark:text-sky-400" />;
    case 'devops-engineer':
    case 'cloud-solutions-architect':
      return <Cloud className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />;
    case 'data-scientist':
    case 'data-analyst':
      return <Database className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
    case 'ai-ml-engineer':
      return <Cpu className="w-5 h-5 text-pink-600 dark:text-pink-400" />;
    case 'cybersecurity-analyst':
      return <Shield className="w-5 h-5 text-rose-600 dark:text-rose-400" />;
    case 'mobile-app-developer':
      return <Smartphone className="w-5 h-5 text-amber-600 dark:text-amber-400" />;
    default:
      if (sector === 'Security') return <Shield className="w-5 h-5 text-rose-600 dark:text-rose-400" />;
      if (sector === 'Data & AI') return <Cpu className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
      if (sector === 'Infrastructure & Cloud') return <Cloud className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />;
      return <Briefcase className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
  }
};

export const CareerRecommendationsTab = () => {
  const {
    getRecommendations,
    openCareerDetails,
    openExplainableModal,
    setActiveTab,
    setActionPlanRoleId,
    setGapAnalysisTargetRoleId,
    isAssessmentCompleted,
  } = useCareerAdvisorStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSector, setSelectedSector] = useState('All');
  const [poppedRoleId, setPoppedRoleId] = useState(null);

  const recommendations = getRecommendations();

  // Sectors list
  const sectors = [
    'All',
    'Web Development',
    'Software Development',
    'Data & AI',
    'Infrastructure & Cloud',
    'Security',
    'Design & Experience',
  ];

  // Filter recommendations
  const filteredRoles = recommendations.filter((role) => {
    const matchesSearch =
      role.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      role.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (role.requiredTechnicalSkills || []).some((s) =>
        s.toLowerCase().includes(searchQuery.toLowerCase())
      );

    const matchesSector =
      selectedSector === 'All' || role.sector === selectedSector;

    return matchesSearch && matchesSector;
  });

  // Find the currently popped-out floating role
  const poppedRole = recommendations.find((r) => r.id === poppedRoleId);

  // Close floating card on Escape key and prevent background scroll
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setPoppedRoleId(null);
      }
    };

    if (poppedRoleId) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [poppedRoleId]);

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200 relative">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-white/70 dark:bg-[#161D2E]/70 backdrop-blur-xl border border-[#DCE3EE] dark:border-[#303C50] shadow-sm dark:shadow-md">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>AI-Driven Career Trajectory Recommendations</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 mt-1 max-w-3xl leading-relaxed">
            Ranked using a transparent, deterministic matching model based on your verified skills, projects, and target role benchmarks.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Sector Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 custom-scrollbar">
          {sectors.map((sec) => (
            <button
              key={sec}
              onClick={() => setSelectedSector(sec)}
              className={cn(
                'px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer',
                selectedSector === sec
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20'
                  : 'bg-white/70 dark:bg-[#161D2E]/70 backdrop-blur-md text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 border border-[#DCE3EE] dark:border-[#303C50]'
              )}
            >
              {sec}
            </button>
          ))}
        </div>

        {/* Search input */}
        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search roles or skills..."
            className="w-full bg-white/70 dark:bg-[#161D2E]/70 backdrop-blur-md border border-[#DCE3EE] dark:border-[#303C50] rounded-xl pl-9 pr-3.5 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 shadow-xs"
          />
        </div>
      </div>

      {/* Grid: Always Stable & Clean (All Cards in Original Positions) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredRoles.map((role) => {
          const isSelected = poppedRoleId === role.id;

          const matchColor =
            role.matchPercentage >= 75
              ? 'text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/40 bg-emerald-50/90 dark:bg-emerald-950/50'
              : role.matchPercentage >= 50
              ? 'text-emerald-600 dark:text-emerald-400 border-[#DCE3EE] dark:border-[#303C50] bg-emerald-500/5 dark:bg-[#161D2E]'
              : 'text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/40 bg-amber-50/90 dark:bg-amber-950/50';

          return (
            <div
              key={role.id}
              tabIndex={0}
              role="button"
              aria-label={`View details for ${role.title}`}
              onClick={() => setPoppedRoleId(role.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setPoppedRoleId(role.id);
                }
              }}
              className={cn(
                'glass-card-career rounded-3xl p-6 transition-all duration-300 cursor-pointer flex flex-col justify-between gap-5 relative overflow-hidden group outline-none focus-visible:ring-2 focus-visible:ring-emerald-500',
                isSelected
                  ? 'ring-2 ring-emerald-500/30 shadow-lg shadow-emerald-500/20'
                  : 'hover:scale-[1.03] hover:-translate-y-1.5'
              )}
            >
              {/* Subtle ambient glass glow */}
              <div className="pointer-events-none absolute -top-20 -right-20 w-44 h-44 bg-gradient-to-br from-emerald-500/15 via-teal-500/5 to-transparent rounded-full blur-2xl group-hover:scale-125 transition-transform duration-500" />

              {/* Card Top Row: Sector, Target Role Tag, Match Score */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 border border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-center backdrop-blur-md shadow-xs group-hover:scale-110 transition-transform duration-300">
                    {getRoleIcon(role.id, role.sector)}
                  </div>
                  <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-md bg-emerald-500/10 dark:bg-emerald-500/15 border border-[#DCE3EE] dark:border-[#303C50] text-emerald-600 dark:text-emerald-400">
                    {role.sector}
                  </span>
                  {role.isTargetRole && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                      <CheckCircle2 className="w-2.5 h-2.5 text-emerald-500 dark:text-emerald-400" />
                      Target
                    </span>
                  )}
                </div>

                <div
                  className={cn(
                    'px-2.5 py-1 rounded-xl border text-xs font-mono font-bold shadow-xs',
                    matchColor
                  )}
                >
                  {role.matchPercentage}% Match
                </div>
              </div>

              {/* Center Hero: MAIN NAME Prominently Featured */}
              <div className="space-y-2 py-1">
                <h3 className="text-xl sm:text-2xl font-black text-[#0F172A] dark:text-[#F8FAFC] tracking-tight group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors leading-snug">
                  {role.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-zinc-300 flex items-center gap-2 font-medium">
                  <span>
                    Avg. CTC:{' '}
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      {role.averageStartingCtc}
                    </strong>
                  </span>
                  <span>•</span>
                  <span>
                    Demand:{' '}
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      {role.demandLevel}
                    </strong>
                  </span>
                </p>
              </div>

              {/* Bottom Action Prompt: Flip & Pop Out */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-200/60 dark:border-[#303C50] text-xs font-semibold text-emerald-600 dark:text-emerald-400 group-hover:text-emerald-700 dark:group-hover:text-white transition-colors">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Click to Flip & View Details</span>
                </span>
                <span className="p-1.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-[#DCE3EE] dark:border-[#303C50] group-hover:rotate-180 transition-transform duration-500 flex items-center justify-center shadow-xs">
                  <RotateCw className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                </span>
              </div>
            </div>
          );
        })}

        {filteredRoles.length === 0 && (
          <div className="col-span-full p-12 text-center rounded-3xl glass-card-career space-y-3">
            <Briefcase className="w-10 h-10 text-slate-400 dark:text-zinc-400 mx-auto" />
            <h4 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              No matching career paths found
            </h4>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Try resetting your sector filter or search keyword.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setSelectedSector('All');
              }}
              className="border-slate-300 dark:border-[#303C50] text-slate-700 dark:text-[#A8B5CA]"
            >
              Reset Filters
            </Button>
          </div>
        )}
      </div>

      {/* ========================================================
          FLOATING POPPED-OUT CARD MODAL OVERLAY
          All background cards remain in place without shifting
         ======================================================== */}
      {poppedRole && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Detailed career trajectory for ${poppedRole.title}`}
          onClick={() => setPoppedRoleId(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 sm:py-8 overflow-y-auto bg-slate-950/45 dark:bg-[#0E1422]/75 backdrop-blur-md animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl my-auto glass-card-career-enlarged animate-career-popout rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl overflow-hidden outline-none cursor-default max-h-[90vh] overflow-y-auto custom-scrollbar"
          >
            {/* Ambient specular glowing orbs inside floating card */}
            <div className="pointer-events-none absolute -top-32 -right-32 w-80 h-80 bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-transparent rounded-full blur-3xl" />
            <div className="pointer-events-none absolute -bottom-32 -left-32 w-80 h-80 bg-[radial-gradient(circle,rgba(16,185,129,0.1),transparent_70%)] rounded-full blur-3xl" />

            {/* Header: Role Title, Sector, Target Role, Avg CTC, Demand, Match & Controls */}
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 border-b border-[#DCE3EE] dark:border-[#303C50] relative">
              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-500/10/90 dark:bg-emerald-500/50/20 border border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-center backdrop-blur-md shadow-xs">
                    {getRoleIcon(poppedRole.id, poppedRole.sector)}
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                    {poppedRole.title}
                  </h3>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/15 border border-[#DCE3EE] dark:border-[#303C50] text-emerald-600 dark:text-emerald-400">
                    {poppedRole.sector}
                  </span>
                  {poppedRole.isTargetRole && (
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500 dark:text-emerald-400" />
                      Target Role
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 text-xs sm:text-sm text-slate-600 dark:text-zinc-300 pt-0.5">
                  <span>
                    Avg. Starting CTC:{' '}
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                      {poppedRole.averageStartingCtc}
                    </span>
                  </span>
                  <span>•</span>
                  <span>
                    Demand:{' '}
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                      {poppedRole.demandLevel}
                    </span>
                  </span>
                </div>
              </div>

              {/* Match Score Badge, Explain Score, & Close Buttons */}
              <div className="flex items-center md:items-end gap-3 flex-shrink-0">
                <div className="flex flex-col items-end gap-1.5">
                  <div
                    className={cn(
                      'px-4 py-1.5 rounded-2xl border text-center font-mono font-bold shadow-xs',
                      poppedRole.matchPercentage >= 75
                        ? 'text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/40 bg-emerald-50/90 dark:bg-emerald-950/50'
                        : poppedRole.matchPercentage >= 50
                        ? 'text-emerald-600 dark:text-emerald-400 border-[#DCE3EE] dark:border-[#303C50] bg-emerald-500/5 dark:bg-[#161D2E]'
                        : 'text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/40 bg-amber-50/90 dark:bg-amber-950/50'
                    )}
                  >
                    <div className="text-2xl leading-none font-black">
                      {poppedRole.matchPercentage}%
                    </div>
                    <div className="text-[9px] uppercase tracking-wider font-semibold opacity-90">
                      Match
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openExplainableModal(poppedRole.id);
                    }}
                    className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:text-emerald-400 dark:hover:text-white flex items-center gap-1 cursor-pointer font-semibold hover:underline"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Explain Score</span>
                  </button>
                </div>

                {/* Flip Back Button */}
                <button
                  type="button"
                  onClick={() => setPoppedRoleId(null)}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#161D2E] dark:hover:bg-[#1E293B] border border-slate-300 dark:border-[#303C50] text-slate-700 dark:text-[#A8B5CA] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                  title="Close and flip back"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Flip Back</span>
                </button>

                {/* Direct Close Icon Button */}
                <button
                  type="button"
                  onClick={() => setPoppedRoleId(null)}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#161D2E] dark:hover:bg-[#1E293B] border border-slate-300 dark:border-[#303C50] text-slate-500 dark:text-emerald-400 hover:text-slate-800 dark:hover:text-white transition-all cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Short Description */}
            <p className="text-xs sm:text-sm text-slate-700 dark:text-zinc-200 leading-relaxed">
              {poppedRole.description}
            </p>

            {/* Why Recommended Callout Container */}
            <div className="p-4 rounded-2xl bg-emerald-500/5 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] text-xs sm:text-sm text-slate-800 dark:text-[#F8FAFC] leading-relaxed backdrop-blur-md">
              <span className="font-bold text-emerald-600 dark:text-emerald-400 block mb-1">
                Why Recommended:
              </span>
              {poppedRole.whyRecommended}
            </div>

            {/* Skills Grid: Acquired vs Target Competencies */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-[#DCE3EE] dark:border-[#303C50] text-xs">
              {/* Matching Acquired Skills */}
              <div className="space-y-2">
                <span className="text-slate-600 dark:text-zinc-300 text-xs block font-bold">
                  Matching Acquired Skills ({poppedRole.matchingCount} of {poppedRole.totalRequiredCount}):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {poppedRole.matchingSkills.length > 0 ? (
                    poppedRole.matchingSkills.map((s, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-emerald-50/90 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/35 flex items-center gap-1.5 shadow-xs"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                        {s.name}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 dark:text-zinc-500 italic">
                      No direct matches recorded yet
                    </span>
                  )}
                </div>
              </div>

              {/* Target Competencies to Verify */}
              {poppedRole.missingSkills.length > 0 && (
                <div className="space-y-2">
                  <span className="text-slate-600 dark:text-zinc-300 text-xs block font-bold">
                    Target Competencies to Verify ({poppedRole.missingSkills.length}):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {poppedRole.missingSkills.map((skillName, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-amber-50/90 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/35 shadow-xs"
                      >
                        + {skillName}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Actions Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-[#DCE3EE] dark:border-[#303C50]">
              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setActionPlanRoleId(poppedRole.id);
                    setActiveTab('action-plan');
                    setPoppedRoleId(null);
                  }}
                  className="border-slate-300 dark:border-[#303C50] text-slate-700 dark:text-[#A8B5CA] hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl text-xs font-semibold"
                >
                  View Action Plan →
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPoppedRoleId(null)}
                  leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                  className="text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white text-xs"
                >
                  Flip Back
                </Button>
              </div>

              <Button
                size="sm"
                onClick={() => {
                  openCareerDetails(poppedRole.id);
                  setPoppedRoleId(null);
                }}
                rightIcon={<ArrowRight className="w-4 h-4" />}
                className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs font-bold shadow-md shadow-emerald-500/20 px-5 py-2.5 cursor-pointer"
              >
                <span>Explore Role Blueprint & Roadmap</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
