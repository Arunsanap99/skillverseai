import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Briefcase,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Cpu,
  Layers,
  Code2,
  FolderGit2,
  FileText,
  Sparkles,
  ExternalLink,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  BarChart2,
  HelpCircle,
  ListTodo,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { useCareerAdvisorStore } from '../../stores/useCareerAdvisorStore';
import { CAREER_ROLES } from '../../data/careerRolesData';
import { cn } from '../../utils/cn';

export const CareerDetailsModal = () => {
  const navigate = useNavigate();
  const {
    selectedCareerId,
    isDetailsModalOpen,
    closeCareerDetails,
    getRecommendations,
    setActionPlanRoleId,
    setGapAnalysisTargetRoleId,
    setActiveTab,
    openExplainableModal,
  } = useCareerAdvisorStore();

  if (!isDetailsModalOpen) return null;

  // Retrieve calculated matching data for this role
  const recommendations = getRecommendations();
  const matchedRole = recommendations.find((r) => r.id === selectedCareerId) || CAREER_ROLES.find((r) => r.id === selectedCareerId) || CAREER_ROLES[0];

  const matchingSkillNames = new Set(
    (matchedRole.matchingSkills || []).map((s) => s.name.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-white dark:bg-[#1C2639] border border-[#DCE3EE] dark:border-[#303C50] rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between p-5 sm:p-6 border-b border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#1C2639]">
          <div className="space-y-1.5 min-w-0 pr-4">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="brand" size="sm">
                {matchedRole.sector}
              </Badge>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-[#DCE3EE] dark:border-[#303C50]">
                {matchedRole.badge}
              </span>
              {matchedRole.isTargetRole && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400">
                  Your Target Role
                </span>
              )}
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
              {matchedRole.title} Blueprint
            </h2>

            <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-zinc-300 flex-wrap">
              <span>Avg. Starting CTC: <strong className="text-emerald-600 dark:text-emerald-400">{matchedRole.averageStartingCtc}</strong></span>
              <span>•</span>
              <span>Hiring Demand: <strong className="text-emerald-600 dark:text-emerald-400">{matchedRole.demandLevel}</strong></span>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0">
            {/* Match score gauge */}
            <div className="px-3.5 py-1.5 rounded-2xl bg-emerald-500/10 dark:bg-[#1C2639] border border-[#DCE3EE] dark:border-[#303C50] text-center font-mono">
              <div className="text-xl font-black text-[#0F172A] dark:text-[#F8FAFC]">{matchedRole.matchPercentage}%</div>
              <div className="text-[9px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-bold">Match</div>
            </div>

            <button
              onClick={closeCareerDetails}
              className="p-2 rounded-xl text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-7 custom-scrollbar text-xs">
          {/* 1. Overview & Why Recommended */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Role Overview & Fit Rationale</span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-[#F8FAFC]/90 leading-relaxed">
              {matchedRole.description}
            </p>

            <div className="p-3.5 rounded-2xl bg-emerald-500/5 dark:bg-emerald-500/50/10 border border-[#DCE3EE] dark:border-[#303C50] space-y-1">
              <span className="font-bold text-emerald-600 dark:text-emerald-400 block text-xs">Why SkillVerse AI Recommends This:</span>
              <p className="text-xs text-slate-700 dark:text-[#A8B5CA]/90 leading-relaxed">
                {matchedRole.whyRecommended}
              </p>
            </div>
          </div>

          {/* 2. Core Responsibilities */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Daily Engineering Responsibilities</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(matchedRole.dailyResponsibilities || []).map((resp, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-[#1C2639] border border-[#DCE3EE] dark:border-[#303C50]/80 flex items-start gap-2.5"
                >
                  <span className="w-5 h-5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-mono text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="text-xs text-slate-700 dark:text-[#B4BFD6] leading-relaxed">{resp}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Required Technical Skills (Skill Gap Matrix) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                <Code2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Required Technical Skills & Competency Matrix</span>
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                {matchedRole.matchingCount || 0} of {matchedRole.totalRequiredCount || 0} Acquired
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(matchedRole.requiredTechnicalSkills || []).map((skillName, idx) => {
                const isAcquired = matchingSkillNames.has(skillName.toLowerCase());

                return (
                  <div
                    key={idx}
                    className={cn(
                      'p-3.5 rounded-2xl border flex items-center justify-between gap-3 shadow-xs',
                      isAcquired
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-500/35'
                        : 'bg-slate-50 dark:bg-[#1C2639] border-[#DCE3EE] dark:border-[#303C50]'
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isAcquired ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 flex-shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-amber-500 dark:text-amber-400 flex-shrink-0" />
                      )}
                      <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">{skillName}</span>
                    </div>

                    <span
                      className={cn(
                        'text-[10px] font-bold px-2.5 py-0.5 rounded-full flex-shrink-0 shadow-xs',
                        isAcquired
                          ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
                          : 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30'
                      )}
                    >
                      {isAcquired ? 'Acquired' : 'Target Gap'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. Tools Stack & Soft Skills */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#1C2639] border border-[#DCE3EE] dark:border-[#303C50] space-y-2.5">
              <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC] block text-xs">Primary Tools & Technologies Stack:</span>
              <div className="flex flex-wrap gap-1.5">
                {(matchedRole.primaryTools || []).map((tool, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-[#A8B5CA] border border-[#DCE3EE] dark:border-[#303C50]"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#1C2639] border border-[#DCE3EE] dark:border-[#303C50] space-y-2.5">
              <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC] block text-xs">Recommended Soft Skills:</span>
              <div className="flex flex-wrap gap-1.5">
                {(matchedRole.recommendedSoftSkills || []).map((soft, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-200 border border-blue-200 dark:border-blue-500/35"
                  >
                    {soft}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* 5. Beginner Learning Milestones Roadmap */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Recommended Learning Milestones</span>
            </h3>

            <div className="space-y-2.5">
              {(matchedRole.learningMilestones || []).map((m) => (
                <div
                  key={m.step}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-[#1C2639] border border-[#DCE3EE] dark:border-[#303C50] flex items-start gap-3.5"
                >
                  <div className="w-7 h-7 rounded-full bg-emerald-500 text-slate-950 font-bold font-mono text-xs font-bold flex items-center justify-center flex-shrink-0 shadow-xs">
                    {m.step}
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">{m.title}</h4>
                    <p className="text-xs text-slate-600 dark:text-zinc-300 mt-0.5 leading-relaxed">{m.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 6. Suggested Portfolio Projects */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Recommended Portfolio Projects to Build</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(matchedRole.suggestedProjects || []).map((proj, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-slate-50 dark:bg-[#1C2639] border border-[#DCE3EE] dark:border-[#303C50] space-y-2 shadow-xs"
                >
                  <h4 className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">{proj.title}</h4>
                  <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">{proj.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 7. Technical Interview Preparation Topics */}
          {matchedRole.interviewTopics && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Technical Interview Focus Areas</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1C2639] border border-[#DCE3EE] dark:border-[#303C50]/80 space-y-1.5">
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 block text-[11px] uppercase tracking-wider">
                    DSA Focus
                  </span>
                  <ul className="space-y-1 text-slate-600 dark:text-zinc-400">
                    {(matchedRole.interviewTopics.dsa || []).map((item, idx) => (
                      <li key={idx} className="flex items-center gap-1.5">
                        <span className="w-1 h-1 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1C2639] border border-[#DCE3EE] dark:border-[#303C50]/80 space-y-1.5">
                  <span className="font-bold text-blue-700 dark:text-blue-300 block text-[11px] uppercase tracking-wider">
                    System Design
                  </span>
                  <ul className="space-y-1 text-slate-600 dark:text-zinc-400">
                    {(matchedRole.interviewTopics.systemDesign || []).map((item, idx) => (
                      <li key={idx} className="flex items-center gap-1.5">
                        <span className="w-1 h-1 rounded-full bg-blue-600 dark:bg-blue-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1C2639] border border-[#DCE3EE] dark:border-[#303C50]/80 space-y-1.5">
                  <span className="font-bold text-emerald-700 dark:text-emerald-300 block text-[11px] uppercase tracking-wider">
                    Core CS & Paradigms
                  </span>
                  <ul className="space-y-1 text-slate-600 dark:text-zinc-400">
                    {(matchedRole.interviewTopics.coreCs || []).map((item, idx) => (
                      <li key={idx} className="flex items-center gap-1.5">
                        <span className="w-1 h-1 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* 8. SkillVerse Module Quick Jumps */}
          <div className="p-4 rounded-2xl bg-emerald-500/5 dark:bg-[#1C2639] border border-[#DCE3EE] dark:border-[#303C50] space-y-3">
            <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC] block text-xs">
              Prepare for This Role across SkillVerse Platforms:
            </span>
            <div className="flex flex-wrap gap-2.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  closeCareerDetails();
                  navigate('/app/learning/dsa');
                }}
                leftIcon={<Cpu className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
                className="border-slate-300 dark:border-[#303C50] text-slate-700 dark:text-[#A8B5CA] bg-white dark:bg-transparent shadow-xs"
              >
                Monaco DSA Practice
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  closeCareerDetails();
                  navigate('/app/career/mock-interviews');
                }}
                leftIcon={<Sparkles className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400" />}
                className="border-slate-300 dark:border-[#303C50] text-slate-700 dark:text-[#A8B5CA] bg-white dark:bg-transparent shadow-xs"
              >
                AI Mock Interview
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  closeCareerDetails();
                  navigate('/app/career/resume-builder');
                }}
                leftIcon={<FileText className="w-3.5 h-3.5 text-emerald-400" />}
                className="border-slate-300 dark:border-[#303C50] text-slate-700 dark:text-[#A8B5CA] bg-white dark:bg-transparent shadow-xs"
              >
                Tailor Resume in Resume Builder
              </Button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#1C2639]">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                closeCareerDetails();
                openExplainableModal(matchedRole.id);
              }}
              leftIcon={<HelpCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
              className="border-slate-300 dark:border-[#303C50] text-slate-700 dark:text-[#A8B5CA] hover:bg-slate-100 dark:hover:bg-white/5 text-xs bg-white dark:bg-transparent shadow-xs"
            >
              Explain Match Score
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                closeCareerDetails();
                setActionPlanRoleId(matchedRole.id);
                setActiveTab('action-plan');
              }}
              leftIcon={<ListTodo className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
              className="border-slate-300 dark:border-[#303C50] text-slate-700 dark:text-[#A8B5CA] hover:bg-slate-100 dark:hover:bg-white/5 text-xs bg-white dark:bg-transparent shadow-xs"
            >
              View Action Plan
            </Button>
          </div>

          <Button variant="primary" size="sm" onClick={closeCareerDetails}>
            Close Blueprint
          </Button>
        </div>
      </div>
    </div>
  );
};
