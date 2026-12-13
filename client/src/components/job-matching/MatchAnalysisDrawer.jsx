import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  X,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ExternalLink,
  BookOpen,
  FileText,
  ArrowRight,
  ShieldCheck,
  Search,
  Mic,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { CompanyResearchModal } from '../recruitment/CompanyResearchModal';
import { CoverLetterModal, InterviewPrepModal } from './JobActionsModals';

export const MatchAnalysisDrawer = ({ match, onClose, onTrackApplication }) => {
  const navigate = useNavigate();
  const [showCompanyResearch, setShowCompanyResearch] = useState(false);
  const [showCoverLetter, setShowCoverLetter] = useState(false);
  const [showInterviewPrep, setShowInterviewPrep] = useState(false);

  if (!match) return null;
  const { job, matchScore, matchBand, eligibilityStatus, aiGuidance, comparison, subScores, matchedSkills, missingMandatorySkills, missingPreferredSkills, transferableSkills, experienceGap, reasons, challenges, unknownRequirements, dataConfidence, skillGapRoadmap, resumeOptimization } = match;

  return createPortal(
    <div
      className="fixed inset-0 z-[999] flex justify-end bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Match Analysis"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl h-full bg-white dark:bg-[#11182B] border-l border-slate-200 dark:border-[#24324E] flex flex-col shadow-2xl">
        <div className="px-4 py-3 sm:px-5 sm:py-4 border-b border-slate-200 dark:border-[#24324E] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/15 text-indigo-600 dark:text-[#8DA2FF] border border-indigo-500/30">
                {matchScore}% · {matchBand}
              </span>
              <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                {eligibilityStatus}
              </span>
              {aiGuidance && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  aiGuidance === 'Apply Now'
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                    : aiGuidance === 'Eligibility Requirements Not Met'
                      ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
                      : 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30'
                }`}>
                  {aiGuidance}
                </span>
              )}
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-[#F4F6FC] truncate mt-1">
              {job.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#B4BFD6] truncate">
              {job.company} · {job.location}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close analysis"
            className="p-2.5 sm:p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#151E35] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5 sm:w-4 sm:h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 sm:space-y-5">
          {/* Sub-scores */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { label: 'Skills', val: subScores?.skillScore ?? 0 },
              { label: 'Experience', val: subScores?.experienceScore ?? 0 },
              { label: 'Projects', val: subScores?.projectScore ?? 0 },
              { label: 'Role Fit', val: subScores?.roleScore ?? 0 },
            ].map((s) => (
              <div
                key={s.label}
                className="p-3 rounded-xl border border-slate-200 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#151E35]"
              >
                <span className="text-[11px] text-slate-500 dark:text-[#B4BFD6]">{s.label}</span>
                <p className="text-lg font-bold font-mono text-slate-900 dark:text-[#F4F6FC]">{s.val}%</p>
              </div>
            ))}
          </div>

          {/* Requirements vs Candidate Qualifications */}
          {comparison && (
            <div className="p-3 rounded-xl border border-slate-200 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#151E35] grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div>
                <span className="text-slate-500 dark:text-[#94A3B8]">Skills</span>
                <p className="font-semibold text-slate-900 dark:text-[#F4F6FC]">
                  {comparison.matchedSkillsCount}/{comparison.requiredSkillsCount || 0} matched
                </p>
              </div>
              <div>
                <span className="text-slate-500 dark:text-[#94A3B8]">Experience</span>
                <p className="font-semibold text-slate-900 dark:text-[#F4F6FC]">
                  {comparison.candidateExperience}y vs {comparison.minExperience !== null && comparison.minExperience !== undefined ? `${comparison.minExperience}+y` : 'Any'}
                </p>
              </div>
              <div>
                <span className="text-slate-500 dark:text-[#94A3B8]">Projects</span>
                <p className="font-semibold text-slate-900 dark:text-[#F4F6FC]">{comparison.candidateProjectsCount} listed</p>
              </div>
              <div>
                <span className="text-slate-500 dark:text-[#94A3B8]">Education</span>
                <p className="font-semibold text-slate-900 dark:text-[#F4F6FC]">{comparison.candidateEducationCount} entries</p>
              </div>
            </div>
          )}

          {/* Why Recommended & Challenges */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#B4BFD6]">
              Explainable Match Breakdown
            </h3>
            <div className="p-3.5 rounded-xl border border-emerald-500/25 bg-emerald-500/5 space-y-1.5">
              {reasons.map((r, idx) => (
                <p key={idx} className="text-xs text-slate-700 dark:text-slate-200 flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{r}</span>
                </p>
              ))}
            </div>
            {(challenges.length > 0 || experienceGap) && (
              <div className="p-3.5 rounded-xl border border-amber-500/25 bg-amber-500/5 space-y-1.5">
                {experienceGap && (
                  <p className="text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>Experience Gap: {experienceGap}</span>
                  </p>
                )}
                {challenges.map((c, idx) => (
                  <p key={idx} className="text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{c}</span>
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* Skills Breakdown */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#B4BFD6]">
              Skills Alignment
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {matchedSkills.map((s) => (
                <span
                  key={`m-${s}`}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25"
                >
                  ✓ {s}
                </span>
              ))}
              {transferableSkills.map((t) => (
                <span
                  key={`t-${t.required}`}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-indigo-500/10 text-indigo-600 dark:text-[#8DA2FF] border border-indigo-500/25"
                >
                  ⇄ {t.candidateHas} → {t.required}
                </span>
              ))}
              {missingMandatorySkills.map((s) => (
                <span
                  key={`mm-${s}`}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25"
                >
                  Missing: {s}
                </span>
              ))}
              {missingPreferredSkills.map((s) => (
                <span
                  key={`mp-${s}`}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-[#151E35] text-slate-600 dark:text-[#B4BFD6] border border-slate-200 dark:border-[#24324E]"
                >
                  Preferred: {s}
                </span>
              ))}
              {matchedSkills.length === 0 &&
                transferableSkills.length === 0 &&
                missingMandatorySkills.length === 0 &&
                missingPreferredSkills.length === 0 && (
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                    No explicit technical skill tags were extracted from this job description. Upload your resume to see full skill alignment.
                  </p>
                )}
            </div>
          </div>

          {/* Skill Gap Roadmap */}
          {skillGapRoadmap?.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#B4BFD6] flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                Skill Gap Learning Roadmap
              </h3>
              <div className="space-y-2">
                {skillGapRoadmap.map((item) => (
                  <div
                    key={item.skill}
                    className="p-3 rounded-xl border border-slate-200 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#151E35] flex items-start justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-[#F4F6FC]">{item.skill}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-300">
                          {item.priority}
                        </span>
                        <span className="text-[10px] font-mono text-indigo-600 dark:text-[#8DA2FF]">
                          ~{item.estimatedDuration}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6]">{item.recommendedPractice}</p>
                      {item.topics?.length > 0 && (
                        <p className="text-[10px] text-slate-400">Topics: {item.topics.join(' · ')}</p>
                      )}
                    </div>
                    <Link
                      to={item.moduleLink}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-[#8DA2FF] hover:underline shrink-0"
                    >
                      {item.moduleLabel} <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Resume Optimization & AI Skill Suggestions */}
          {resumeOptimization && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#B4BFD6] flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-emerald-500" />
                  AI Resume Skill Suggestions ({resumeOptimization.keywordCoveragePct}% Coverage)
                </h3>
                {resumeOptimization.projectedBoostPct > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                    +{resumeOptimization.projectedBoostPct}% Potential Match
                  </span>
                )}
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#151E35] space-y-2.5">
                {resumeOptimization.suggestedSkillsToAdd?.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                      Skills to learn &amp; add to your resume for this role:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {resumeOptimization.suggestedSkillsToAdd.map((item) => (
                        <span
                          key={item.skill}
                          title={item.reason}
                          className={`px-2 py-1 rounded-lg text-[11px] font-medium border ${
                            item.priority === 'High Impact'
                              ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30'
                              : 'bg-indigo-500/10 text-indigo-700 dark:text-[#8DA2FF] border-indigo-500/25'
                          }`}
                        >
                          + {item.skill} · {item.priority}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                <div className="space-y-1">
                  {resumeOptimization.suggestions.map((s, idx) => (
                    <p key={idx} className="text-xs text-slate-600 dark:text-[#B4BFD6]">
                      • {s}
                    </p>
                  ))}
                </div>
                {resumeOptimization.projectIdeas?.length > 0 && (
                  <div className="pt-1 border-t border-slate-200/70 dark:border-[#24324E] space-y-1">
                    <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                      Recommended Project Ideas:
                    </p>
                    {resumeOptimization.projectIdeas.map((idea, idx) => (
                      <p key={idx} className="text-xs text-slate-600 dark:text-[#B4BFD6]">
                        → {idea}
                      </p>
                    ))}
                  </div>
                )}
                <div className="pt-2 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowCompanyResearch(true)}
                    className="h-8 text-xs gap-1.5"
                  >
                    <Search className="w-3.5 h-3.5" /> Research Company
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      onClose?.();
                      navigate(resumeOptimization.resumeBuilderUrl || '/app/career/resume-builder/edit', {
                        state: { targetJob: job, match },
                      });
                    }}
                    className="h-8 text-xs gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5" /> Optimize & ATS
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowCoverLetter(true)}
                    className="h-8 text-xs gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Cover Letter
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowInterviewPrep(true)}
                    className="h-8 text-xs gap-1.5 text-emerald-600 dark:text-emerald-400"
                  >
                    <Mic className="w-3.5 h-3.5" /> Interview Prep
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Data Confidence & Disclaimer */}
          <div className="p-3 rounded-xl border border-slate-200/80 dark:border-[#24324E] text-[11px] text-slate-500 dark:text-[#94A3B8] flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
            <div>
              <p>
                Data Confidence: <strong>{dataConfidence}%</strong>. Compatibility scores estimate role fit and do not guarantee hiring outcomes.
              </p>
              {unknownRequirements?.length > 0 && (
                <p className="mt-1">Unknown JD fields: {unknownRequirements.join(' · ')}</p>
              )}
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-[#24324E] flex items-center justify-between gap-2 bg-slate-50/80 dark:bg-[#0E1629]">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onTrackApplication?.(match, 'Saved')}
            className="text-xs"
          >
            Save to Tracker
          </Button>
          {job.applicationUrl ? (
            <a
              href={job.applicationUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                if (!job.originalApplyUrl && /hiredoor\.in/i.test(job.applicationUrl)) {
                  toast.info('HireDoor subscription or login may be required on HireDoor.');
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
            >
              <span>Apply Now</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            <span className="text-xs text-slate-400">Application Link Unavailable</span>
          )}
        </div>
      </div>
      <CompanyResearchModal
        open={showCompanyResearch}
        companyId={job.companyId || ''}
        companyName={job.company || job.companyName || ''}
        onClose={() => setShowCompanyResearch(false)}
      />
      <CoverLetterModal
        open={showCoverLetter}
        job={job}
        onClose={() => setShowCoverLetter(false)}
      />
      <InterviewPrepModal
        open={showInterviewPrep}
        job={job}
        onClose={() => setShowInterviewPrep(false)}
      />
    </div>,
    document.body
  );
};
