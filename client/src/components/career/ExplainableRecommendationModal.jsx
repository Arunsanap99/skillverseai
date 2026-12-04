import React from 'react';
import {
  X,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  User,
  GraduationCap,
  FolderGit2,
  Target,
  ArrowRight,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { useCareerAdvisorStore } from '../../stores/useCareerAdvisorStore';

export const ExplainableRecommendationModal = () => {
  const {
    explainableModalRoleId,
    closeExplainableModal,
    getExplainableDetails,
    openCareerDetails,
  } = useCareerAdvisorStore();

  if (!explainableModalRoleId) return null;

  const details = getExplainableDetails(explainableModalRoleId);
  const {
    role,
    whyRecommended,
    matchedSkills,
    unmetSkills,
    assessmentInfluences,
    influencingProjects,
    missingInfo,
    academicAffiliation,
    targetAffirmation,
  } = details;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col bg-white dark:bg-[#1C2639] border border-[#DCE3EE] dark:border-[#303C50] rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#1C2639]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">Explainable AI Recommendation Attribution</h3>
              <p className="text-xs text-slate-500 dark:text-app-muted">Transparent breakdown of profile factors that generated this recommendation</p>
            </div>
          </div>
          <button
            onClick={closeExplainableModal}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar text-xs">
          {/* Target Role & Match Context */}
          <div className="p-4 rounded-2xl bg-emerald-500/5 dark:bg-[#1C2639] border border-[#DCE3EE] dark:border-[#303C50] space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-black text-[#0F172A] dark:text-[#F8FAFC]">{role.title}</h4>
              <Badge variant="brand" size="sm">{role.sector}</Badge>
            </div>
            <p className="text-xs text-slate-700 dark:text-[#A8B5CA]/90 leading-relaxed">
              {whyRecommended}
            </p>
          </div>

          {/* 1. Influencing Profile Factors */}
          <div className="space-y-3">
            <span className="text-[11px] uppercase font-bold text-emerald-600 dark:text-emerald-400 tracking-wider block">
              1. Profile Credentials That Influenced This Score:
            </span>

            <div className="space-y-2">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-app-input/50 border border-[#DCE3EE] dark:border-[#303C50]/80 flex items-start gap-2.5">
                <GraduationCap className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#0F172A] dark:text-[#F8FAFC] block">Academic Alignment:</strong>
                  <span className="text-slate-600 dark:text-app-muted">{academicAffiliation} — Curriculum includes relevant core systems and engineering coursework.</span>
                </div>
              </div>

              {influencingProjects.length > 0 && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-app-input/50 border border-[#DCE3EE] dark:border-[#303C50]/80 flex items-start gap-2.5">
                  <FolderGit2 className="w-4 h-4 text-pink-600 dark:text-pink-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#0F172A] dark:text-[#F8FAFC] block">Demonstrated Project Codebases:</strong>
                    <span className="text-slate-600 dark:text-app-muted">
                      {influencingProjects.map((p) => `"${p.title}" (${(p.technologies || []).join(', ')})`).join('; ')}
                    </span>
                  </div>
                </div>
              )}

              {assessmentInfluences.length > 0 && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-app-input/50 border border-[#DCE3EE] dark:border-[#303C50]/80 flex items-start gap-2.5">
                  <Target className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#0F172A] dark:text-[#F8FAFC] block">Career Assessment Preferences:</strong>
                    <span className="text-slate-600 dark:text-app-muted">
                      {assessmentInfluences.map((a) => `${a.question}: ${a.answer}`).join(' • ')}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 2. Matching Skills vs Unmet Requirements */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Matching */}
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 space-y-2">
              <span className="font-bold text-emerald-800 dark:text-emerald-300 block">
                Matching Skills Acquired ({matchedSkills.length}):
              </span>
              <ul className="space-y-1">
                {matchedSkills.map((s, idx) => (
                  <li key={idx} className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 flex-shrink-0" />
                    <span>{s.name} {s.verified && <span className="text-[10px] opacity-75">(Verified)</span>}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Unmet */}
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 space-y-2">
              <span className="font-bold text-amber-800 dark:text-amber-300 block">
                Requirements Remaining Unmet ({unmetSkills.length}):
              </span>
              <ul className="space-y-1">
                {unmetSkills.map((skillName, idx) => (
                  <li key={idx} className="flex items-center gap-1.5 text-amber-700 dark:text-amber-200">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 flex-shrink-0" />
                    <span>{skillName}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 3. Missing or Unverified Information */}
          {missingInfo.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-app-input/50 border border-[#DCE3EE] dark:border-[#303C50] space-y-1.5">
              <span className="font-bold text-emerald-600 dark:text-emerald-400 block text-[11px] uppercase tracking-wider">
                Missing Information or Verification Gaps:
              </span>
              <ul className="space-y-1 text-slate-600 dark:text-app-muted">
                {missingInfo.map((info, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">•</span>
                    <span>{info}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#1C2639]">
          <Button variant="ghost" size="sm" onClick={closeExplainableModal}>
            Close
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              closeExplainableModal();
              openCareerDetails(role.id);
            }}
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            className="bg-emerald-500 text-slate-950 font-bold"
          >
            Explore Role Blueprint
          </Button>
        </div>
      </div>
    </div>
  );
};
