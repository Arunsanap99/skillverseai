import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Code2,
  FileText,
  Layers,
  Mic,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Sparkles,
  UserCheck,
  Video,
} from 'lucide-react';
import { useCareerAdvisorStore } from '../../stores/useCareerAdvisorStore';
import { useStudentProfileStore } from '../../stores/useStudentProfileStore';
import { useDashboardStore } from '../../stores/useDashboardStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { practiceStats, subscribeToPractice } from '../../services/dashboardService';
import { recruitmentService } from '../../services/recruitmentService';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  loadReadinessSnapshots,
  recordReadinessSnapshot,
  loadPersonalization,
  savePersonalization,
} from '../../services/careerAdvisorService';
import {
  createDefaultPersonalization,
  recordRecommendationFeedback,
  updatePersonalizationPreferences,
  rankRecommendationsWithFeedback,
  resetPersonalizationState,
} from '../../utils/careerPersonalizationEngine';
import {
  computeCareerDigitalTwin,
  computePredictiveIntelligence,
  SCENARIO_PRESETS,
  compareCareerScenarios,
  buildWeeklyMentorProposal,
  dedupeProposedTasks,
  computeReadinessTrends,
} from '../../utils/careerPredictiveEngine';
import { formatLocalDate } from '../../utils/dateUtils';
import { cn } from '../../utils/cn';

const WEIGHTS = [
  { id: 'technical', label: 'Technical Skills', weight: 30, link: '/app/learning/student-profile', cta: 'Verify skills' },
  { id: 'projects', label: 'Projects & Portfolio', weight: 20, link: '/app/career/portfolio-builder', cta: 'Portfolio builder' },
  { id: 'coding', label: 'Coding & Assessments', weight: 15, link: '/app/learning/dsa-platform', cta: 'DSA practice' },
  { id: 'resume', label: 'Resume Quality', weight: 15, link: '/app/career/resume-builder', cta: 'Resume builder' },
  { id: 'interview', label: 'Interview Prep', weight: 10, link: '/app/career/mock-interviews', cta: 'Mock interviews' },
  { id: 'communication', label: 'Communication', weight: 10, link: '/app/learning/communication-coach', cta: 'Voice coach' },
];

const statusStyle = {
  strong: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  developing: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  missing: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
};

export const CareerIntelligenceTab = () => {
  const studentProfile = useStudentProfileStore();
  const authUser = useAuthStore((state) => state.user);
  const uid = authUser?.uid || authUser?.id;
  const { tasks, milestones, addTask } = useDashboardStore();
  const [practice, setPractice] = useState({});
  const [scenarioId, setScenarioId] = useState(SCENARIO_PRESETS[0].id);
  const [mentorLang, setMentorLang] = useState('en');
  const [mentorProposal, setMentorProposal] = useState(null);
  const [proposalConfirmed, setProposalConfirmed] = useState(false);
  const [confirmMessage, setConfirmMessage] = useState('');
  const [historyState, setHistoryState] = useState({ loading: true, error: null, items: [] });
  const [personalization, setPersonalization] = useState(() => createDefaultPersonalization());
  const [prefDraft, setPrefDraft] = useState({ interests: '', preferredTech: '', learningStyle: 'hands-on' });
  const [rejectDraft, setRejectDraft] = useState({ id: null, reason: '' });
  const {
    careerPreferences,
    optionalPreferences,
    isAssessmentCompleted,
    getSkillGapAnalysis,
    getRecommendations,
    setActiveTab,
  } = useCareerAdvisorStore();

  useEffect(() => {
    if (!uid) return undefined;
    return subscribeToPractice(uid, (data) => setPractice((prev) => ({ ...prev, ...data })));
  }, [uid]);

  const liveStats = useMemo(
    () => practiceStats(practice, tasks, formatLocalDate(new Date())),
    [practice, tasks]
  );

  const [market, setMarket] = useState({ loading: true, offline: false, stats: null, hiringCompanies: [], recentJobs: [], updatedAt: null });
  const [sim, setSim] = useState({
    extraSkills: 0,
    extraProjects: 0,
    completeAssessment: false,
    resumeReady: false,
    mockInterviews: 0,
    commPractice: false,
  });

  const loadMarket = async () => {
    setMarket((prev) => ({ ...prev, loading: true }));
    const data = await recruitmentService.getOverview();
    setMarket({
      loading: false,
      offline: Boolean(data?.offline),
      stats: data?.offline ? null : data?.stats || null,
      hiringCompanies: Array.isArray(data?.hiringCompanies) ? data.hiringCompanies.slice(0, 6) : [],
      recentJobs: Array.isArray(data?.recentJobs) ? data.recentJobs.slice(0, 4) : [],
      updatedAt: new Date(),
    });
  };

  useEffect(() => {
    loadMarket();
  }, []);

  const skillGap = useMemo(() => getSkillGapAnalysis(), [getSkillGapAnalysis]);
  const topRec = useMemo(() => getRecommendations()?.[0] || null, [getRecommendations]);

  const skills = studentProfile.skills || [];
  const verifiedSkills = skills.filter((s) => s.verified);
  const projects = studentProfile.projects || [];
  const experiences = studentProfile.experiences || [];
  const education = studentProfile.education || {};
  const hasResumeEvidence = Boolean(
    studentProfile.resumeUrl || studentProfile.personalInfo?.summary || projects.length >= 2
  );
  const hasInterviewEvidence = Boolean(studentProfile.mockInterviewsCompleted > 0 || experiences.length > 0);
  const hasCommEvidence = Boolean(studentProfile.communicationScore > 0);

  const pillars = useMemo(() => {
    const techRaw = Math.min(100, Math.round((verifiedSkills.length / Math.max(1, 8)) * 100));
    const projRaw = Math.min(100, projects.length * 40);
    const codingRaw = isAssessmentCompleted ? 75 : skills.length > 0 ? 35 : 0;
    const resumeRaw = hasResumeEvidence ? 70 : 0;
    const interviewRaw = hasInterviewEvidence ? 70 : 0;
    const commRaw = hasCommEvidence ? Math.min(100, Number(studentProfile.communicationScore)) : 0;

    const evidenceMap = {
      technical: skills.length > 0,
      projects: projects.length > 0,
      coding: isAssessmentCompleted || skills.length > 0,
      resume: hasResumeEvidence,
      interview: hasInterviewEvidence,
      communication: hasCommEvidence,
    };

    const scoreMap = {
      technical: techRaw,
      projects: projRaw,
      coding: codingRaw,
      resume: resumeRaw,
      interview: interviewRaw,
      communication: commRaw,
    };

    return WEIGHTS.map((w) => {
      const score = scoreMap[w.id];
      const hasEvidence = evidenceMap[w.id];
      const status = !hasEvidence ? 'missing' : score >= 70 ? 'strong' : 'developing';
      return {
        ...w,
        score,
        weighted: Math.round((score * w.weight) / 100),
        hasEvidence,
        status,
      };
    });
  }, [verifiedSkills.length, skills.length, projects.length, isAssessmentCompleted, hasResumeEvidence, hasInterviewEvidence, hasCommEvidence, studentProfile.communicationScore]);

  const totalReadiness = pillars.reduce((sum, p) => sum + p.weighted, 0);

  const digitalTwin = useMemo(
    () =>
      computeCareerDigitalTwin({
        studentProfile,
        careerPreferences,
        isAssessmentCompleted,
        stats: liveStats,
        tasks,
        milestones,
        dailyHours: optionalPreferences?.dailyHours,
      }),
    [studentProfile, careerPreferences, isAssessmentCompleted, liveStats, tasks, milestones, optionalPreferences?.dailyHours]
  );

  const predictive = useMemo(
    () =>
      computePredictiveIntelligence({
        totalReadiness,
        targetReadiness: 80,
        skillGap,
        digitalTwin,
        tasks,
      }),
    [totalReadiness, skillGap, digitalTwin, tasks]
  );

  // Phase 3: Scenario Comparison
  const activePreset = useMemo(
    () => SCENARIO_PRESETS.find((p) => p.id === scenarioId) || SCENARIO_PRESETS[0],
    [scenarioId]
  );
  const scenarioResult = useMemo(
    () =>
      compareCareerScenarios({
        optionA: activePreset.optionA,
        optionB: activePreset.optionB,
        studentSkills: skills,
        dailyStudyHours: digitalTwin.dailyStudyHours,
      }),
    [activePreset, skills, digitalTwin.dailyStudyHours]
  );

  // Phase 5: Load & deduplicate daily readiness snapshot
  useEffect(() => {
    let active = true;
    const syncSnapshots = async () => {
      try {
        const existing = await loadReadinessSnapshots(uid);
        if (!active) return;
        const today = formatLocalDate(new Date());
        const updated = await recordReadinessSnapshot(uid, existing, {
          date: today,
          readiness: totalReadiness,
          verifiedSkills: digitalTwin.verifiedSkillCount,
          dsaSolved: digitalTwin.dsaSolved,
          tasksCompleted: digitalTwin.completedTasks,
        });
        if (!active) return;
        setHistoryState({ loading: false, error: null, items: updated });
      } catch (err) {
        if (!active) return;
        setHistoryState({ loading: false, error: err?.message || 'Failed to load history', items: [] });
      }
    };
    syncSnapshots();
    return () => { active = false; };
  }, [uid, totalReadiness, digitalTwin.verifiedSkillCount, digitalTwin.dsaSolved, digitalTwin.completedTasks]);

  const trends = useMemo(() => computeReadinessTrends(historyState.items), [historyState.items]);

  // V3 Phases 1 & 2: Load UID-scoped personalization & feedback
  useEffect(() => {
    let active = true;
    loadPersonalization(uid).then((data) => {
      if (!active) return;
      setPersonalization(data);
      setPrefDraft({
        interests: (data.interests || []).join(', '),
        preferredTech: (data.preferredTech || []).join(', '),
        learningStyle: data.learningStyle || 'hands-on',
      });
    });
    return () => { active = false; };
  }, [uid]);

  const rawRecommendations = useMemo(() => getRecommendations() || [], [getRecommendations]);
  const rankedRecommendations = useMemo(
    () => rankRecommendationsWithFeedback(rawRecommendations, personalization).slice(0, 4),
    [rawRecommendations, personalization]
  );

  const handleSavePrefs = async () => {
    const next = updatePersonalizationPreferences(personalization, prefDraft);
    setPersonalization(next);
    await savePersonalization(uid, next);
  };

  const handleFeedback = async (rec, vote, reason = '') => {
    const next = recordRecommendationFeedback(personalization, {
      id: rec.id,
      title: rec.title,
      tags: rec.requiredTechnicalSkills || [],
      vote,
      reason,
    });
    setPersonalization(next);
    setRejectDraft({ id: null, reason: '' });
    await savePersonalization(uid, next);
  };

  const handleResetPersonalization = async () => {
    const clean = resetPersonalizationState();
    setPersonalization(clean);
    setPrefDraft({ interests: '', preferredTech: '', learningStyle: 'hands-on' });
    setRejectDraft({ id: null, reason: '' });
    await savePersonalization(uid, clean);
  };

  const handleGenerateProposal = () => {
    setProposalConfirmed(false);
    setConfirmMessage('');
    setMentorProposal(buildWeeklyMentorProposal({ digitalTwin, predictive, language: mentorLang }));
  };

  const handleConfirmProposal = () => {
    if (!mentorProposal?.tasks?.length || !addTask || proposalConfirmed) return;
    const uniqueTasks = dedupeProposedTasks(mentorProposal.tasks, tasks);
    const skipped = mentorProposal.tasks.length - uniqueTasks.length;
    uniqueTasks.forEach((t) => {
      addTask({ title: t.title, category: t.category, duration: t.duration, priority: t.priority });
    });
    setProposalConfirmed(true);
    setConfirmMessage(
      uniqueTasks.length === 0
        ? 'All proposed tasks are already in your Study Planner. No duplicates added.'
        : skipped > 0
          ? `Added ${uniqueTasks.length} new task(s) to your Study Planner (${skipped} duplicate skipped).`
          : `Added ${uniqueTasks.length} task(s) to your Study Planner.`
    );
    setMentorProposal(null);
  };

  const projectedReadiness = useMemo(() => {
    const tech = Math.min(100, Math.round(((verifiedSkills.length + sim.extraSkills) / 8) * 100));
    const proj = Math.min(100, (projects.length + sim.extraProjects) * 40);
    const coding = isAssessmentCompleted || sim.completeAssessment ? 80 : skills.length > 0 ? 35 : 0;
    const resume = hasResumeEvidence || sim.resumeReady ? 85 : 0;
    const interview = Math.min(100, (hasInterviewEvidence ? 70 : 0) + sim.mockInterviews * 25);
    const comm = hasCommEvidence || sim.commPractice ? 75 : 0;
    return Math.min(
      100,
      Math.round(tech * 0.3 + proj * 0.2 + coding * 0.15 + resume * 0.15 + interview * 0.1 + comm * 0.1)
    );
  }, [verifiedSkills.length, projects.length, isAssessmentCompleted, hasResumeEvidence, hasInterviewEvidence, hasCommEvidence, skills.length, sim]);

  const risks = useMemo(() => {
    const list = [];
    if (!isAssessmentCompleted) {
      list.push({
        level: 'high',
        title: 'Career assessment not completed',
        detail: 'Recommendations rely on partial profile data until you finish the 8-question assessment.',
        action: () => setActiveTab('assessment'),
        cta: 'Take assessment',
      });
    }
    const missingCount = skillGap?.summary?.missingCount ?? skillGap?.missing?.length ?? 0;
    if (missingCount > 0) {
      list.push({
        level: missingCount >= 3 ? 'high' : 'medium',
        title: `${missingCount} required skill gap${missingCount > 1 ? 's' : ''} for ${skillGap?.targetRole?.title || 'target role'}`,
        detail: 'Close core missing competencies before applying to technical placement rounds.',
        action: () => setActiveTab('gap-analysis'),
        cta: 'View skill gaps',
      });
    }
    if (projects.length < 2) {
      list.push({
        level: 'medium',
        title: 'Limited project portfolio evidence',
        detail: `Only ${projects.length} project(s) documented. Aim for at least 2 deployed projects.`,
        to: '/app/career/portfolio-builder',
        cta: 'Add projects',
      });
    }
    if (!hasResumeEvidence) {
      list.push({
        level: 'medium',
        title: 'Missing resume evidence',
        detail: 'No summary or uploaded resume signal detected for ATS readiness scoring.',
        to: '/app/career/resume-builder',
        cta: 'Build resume',
      });
    }
    return list;
  }, [isAssessmentCompleted, skillGap, projects.length, hasResumeEvidence, setActiveTab]);

  return (
    <div className="space-y-4 pb-4">
      {/* Row 1: Weighted Job Readiness Score + Digital Twin */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-7 bg-app-card border border-app-border rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-app-text flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-purple-primary" />
                Weighted Job Readiness Score
              </h2>
              <p className="text-xs text-app-muted mt-0.5">
                Transparent breakdown distinguishing missing evidence from developing performance.
              </p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-semibold text-app-text tabular-nums">{totalReadiness}%</div>
              <span className="text-[11px] text-app-muted">Current weighted score</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {pillars.map((p) => (
              <div key={p.id} className="rounded-xl bg-app-input border border-app-border p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-app-text">
                    {p.label} <span className="text-app-muted">({p.weight}%)</span>
                  </span>
                  <span className={cn('text-[11px] font-medium px-2 py-0.5 rounded-full border', statusStyle[p.status])}>
                    {p.hasEvidence ? `${p.score}%` : 'No evidence'}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-app-card overflow-hidden">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all',
                      p.status === 'strong' ? 'bg-emerald-500' : p.status === 'developing' ? 'bg-indigo-500' : 'bg-rose-500/70'
                    )}
                    style={{ width: `${Math.max(p.hasEvidence ? 6 : 0, p.score)}%` }}
                  />
                </div>
                <Link to={p.link} className="inline-flex items-center gap-1 text-[11px] font-medium text-purple-primary hover:underline">
                  {p.cta} <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* AI Career Digital Twin */}
        <section className="lg:col-span-5 bg-app-card border border-app-border rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-app-text flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-purple-primary" />
              Career Digital Twin
            </h2>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-app-hover text-purple-primary">
              Live Snapshot
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            {[
              ['Primary Target', digitalTwin.targetRole],
              ['Top Match', topRec ? `${topRec.title} (${topRec.matchPercentage}%)` : 'Run assessment'],
              ['Education', digitalTwin.education],
              ['Verified Skills', `${digitalTwin.verifiedSkillCount} verified / ${digitalTwin.totalSkillCount} total`],
              ['DSA Solved', `${digitalTwin.dsaSolved} problem(s)`],
              ['Aptitude Avg', digitalTwin.aptitudeAverage !== null ? `${digitalTwin.aptitudeAverage}% (${digitalTwin.aptitudeTests} tests)` : `${digitalTwin.aptitudeTests} test(s)`],
              ['Milestones', `${digitalTwin.completedMilestones} / ${digitalTwin.totalMilestones} completed`],
              ['Study Pace', `${digitalTwin.dailyStudyHours} hrs/day · ${digitalTwin.streakDays}d streak`],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 py-1.5 border-b border-app-border last:border-0">
                <span className="text-app-muted">{label}</span>
                <span className="font-medium text-app-text text-right truncate max-w-[60%]">{value}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <Link to="/app/career/job-matching" className="flex items-center justify-center gap-1.5 rounded-xl bg-app-input border border-app-border px-3 py-2 text-xs font-medium text-app-text hover:bg-app-hover">
              <Briefcase className="w-3.5 h-3.5 text-purple-primary" /> Job Matching
            </Link>
            <Link to="/app/learning/study-assistant?view=planner" className="flex items-center justify-center gap-1.5 rounded-xl bg-app-input border border-app-border px-3 py-2 text-xs font-medium text-app-text hover:bg-app-hover">
              <Layers className="w-3.5 h-3.5 text-purple-primary" /> Study Planner
            </Link>
          </div>
        </section>
      </div>

      {/* Row 2: Predictive Career Intelligence (Time-to-Readiness, Stagnation & Next-Best Actions) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-5 bg-app-card border border-app-border rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-app-text flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-primary" />
                Predictive Readiness Forecast
              </h2>
              <p className="text-xs text-app-muted mt-0.5">{predictive.disclaimer}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-app-input border border-app-border p-3">
              <p className="text-app-muted">Est. time to 80%</p>
              <p className="text-xl font-semibold text-app-text tabular-nums mt-0.5">
                {predictive.estimatedWeeks === 0 ? 'Reached' : `${predictive.estimatedWeeks} wk`}
              </p>
              <p className="text-[11px] text-app-muted">+{predictive.weeklyPacePts} pts/wk pace</p>
            </div>
            <div className="rounded-xl bg-app-input border border-app-border p-3">
              <p className="text-app-muted">7-Day Tasks Done</p>
              <p className="text-xl font-semibold text-app-text tabular-nums mt-0.5">
                {predictive.recentCompletedTasks}
              </p>
              <p className="text-[11px] text-app-muted">{predictive.isStagnating ? 'Stagnation alert' : 'Active momentum'}</p>
            </div>
          </div>

          {predictive.isStagnating && (
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 text-xs text-amber-600 dark:text-amber-400">
              {predictive.stagnationReason}
            </div>
          )}

          {predictive.skillForecast.length > 0 && (
            <div className="space-y-1.5 text-xs">
              <p className="font-medium text-app-muted">Skill Improvement Forecast</p>
              {predictive.skillForecast.map((item) => (
                <div key={item.skill} className="flex items-center justify-between py-1 border-b border-app-border last:border-0">
                  <span className="text-app-text truncate pr-2">{item.skill}</span>
                  <span className="text-[11px] text-purple-primary shrink-0">~{item.estimatedWeeks} wk</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-7 bg-app-card border border-app-border rounded-2xl p-5 space-y-3">
          <h2 className="text-base font-semibold text-app-text flex items-center gap-2">
            <Code2 className="w-4 h-4 text-purple-primary" />
            Next-Best-Action Recommendations
          </h2>
          {predictive.nextActions.length === 0 ? (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-4 text-xs text-emerald-600 dark:text-emerald-400">
              Core readiness signals are in good shape. Keep practicing in DSA & Mock Interviews.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {predictive.nextActions.map((act) => (
                <div key={act.id} className="rounded-xl bg-app-input border border-app-border p-3 flex flex-col justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-app-text truncate">{act.title}</span>
                      <span className={cn(
                        'text-[11px] font-medium uppercase px-1.5 py-0.5 rounded shrink-0',
                        act.priority === 'high' ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400' : 'bg-indigo-500/15 text-purple-primary'
                      )}>
                        {act.priority}
                      </span>
                    </div>
                    <p className="text-[11px] text-app-muted">{act.reason}</p>
                  </div>
                  {act.to ? (
                    <Link to={act.to} className="inline-flex items-center gap-1 text-[11px] font-medium text-purple-primary hover:underline">
                      {act.cta} <ArrowUpRight className="w-3 h-3" />
                    </Link>
                  ) : (
                    <button type="button" onClick={() => setActiveTab(act.tab)} className="inline-flex items-center gap-1 text-[11px] font-medium text-purple-primary hover:underline text-left">
                      {act.cta} <ArrowUpRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Row 3: What-If Simulator + Risk Detection */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-6 bg-app-card border border-app-border rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-app-text flex items-center gap-2">
                <Sliders className="w-4 h-4 text-purple-primary" />
                What-If Career Simulator
              </h2>
              <p className="text-xs text-app-muted mt-0.5">
                Simulate milestones to see their exact impact on your readiness score.
              </p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-semibold text-purple-primary tabular-nums">{projectedReadiness}%</div>
              <span className="text-[11px] text-app-muted">
                {projectedReadiness - totalReadiness >= 0 ? '+' : ''}
                {projectedReadiness - totalReadiness} pts delta
              </span>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <label className="block space-y-1">
              <div className="flex justify-between">
                <span className="text-app-muted">Verify additional technical skills</span>
                <span className="font-semibold text-app-text">+{sim.extraSkills}</span>
              </div>
              <input
                type="range" min={0} max={6} value={sim.extraSkills}
                onChange={(e) => setSim((s) => ({ ...s, extraSkills: Number(e.target.value) }))}
                className="w-full"
              />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between">
                <span className="text-app-muted">Ship additional deployed projects</span>
                <span className="font-semibold text-app-text">+{sim.extraProjects}</span>
              </div>
              <input
                type="range" min={0} max={3} value={sim.extraProjects}
                onChange={(e) => setSim((s) => ({ ...s, extraProjects: Number(e.target.value) }))}
                className="w-full"
              />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between">
                <span className="text-app-muted">Complete mock interviews</span>
                <span className="font-semibold text-app-text">+{sim.mockInterviews}</span>
              </div>
              <input
                type="range" min={0} max={4} value={sim.mockInterviews}
                onChange={(e) => setSim((s) => ({ ...s, mockInterviews: Number(e.target.value) }))}
                className="w-full"
              />
            </label>
            <div className="flex flex-wrap gap-2 pt-1">
              {[
                ['completeAssessment', 'Finish Assessment'],
                ['resumeReady', 'Optimize Resume'],
                ['commPractice', 'Voice Coach Practice'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSim((s) => ({ ...s, [key]: !s[key] }))}
                  className={cn(
                    'px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors',
                    sim[key]
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-app-input text-app-muted border-app-border hover:bg-app-hover'
                  )}
                >
                  {sim[key] ? '✓ ' : '+ '}{label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Risk Detection */}
        <section className="lg:col-span-6 bg-app-card border border-app-border rounded-2xl p-5 space-y-3">
          <h2 className="text-base font-semibold text-app-text flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            Career Risk Detection
          </h2>
          {risks.length === 0 ? (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-4 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              No major career readiness risks detected based on your current profile data.
            </div>
          ) : (
            <div className="space-y-2.5">
              {risks.map((r, i) => (
                <div key={i} className="rounded-xl bg-app-input border border-app-border p-3 flex items-start justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        'text-[11px] font-medium uppercase px-1.5 py-0.5 rounded',
                        r.level === 'high' ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400' : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      )}>
                        {r.level}
                      </span>
                      <p className="text-xs font-semibold text-app-text truncate">{r.title}</p>
                    </div>
                    <p className="text-[11px] text-app-muted">{r.detail}</p>
                  </div>
                  {r.to ? (
                    <Link to={r.to} className="shrink-0 text-[11px] font-medium text-purple-primary hover:underline whitespace-nowrap">
                      {r.cta} →
                    </Link>
                  ) : (
                    <button type="button" onClick={r.action} className="shrink-0 text-[11px] font-medium text-purple-primary hover:underline whitespace-nowrap">
                      {r.cta} →
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Phase 3: Advanced Career Scenario Simulator */}
      <section className="bg-app-card border border-app-border rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-app-text">Advanced Career Scenario Simulator</h2>
            <p className="text-xs text-app-muted mt-0.5">{scenarioResult.uncertaintyNote}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SCENARIO_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setScenarioId(p.id)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors',
                  scenarioId === p.id
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-app-input text-app-muted border-app-border hover:bg-app-hover'
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {[scenarioResult.optionA, scenarioResult.optionB].map((opt) => (
            <div key={opt.name} className="rounded-xl bg-app-input border border-app-border p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-app-text">{opt.name}</h3>
                <span className="text-xs font-semibold text-purple-primary tabular-nums">{opt.overlapPct}% overlap</span>
              </div>
              <p className="text-[11px] text-app-muted">{opt.focus}</p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <p className="text-[11px] uppercase text-emerald-600 dark:text-emerald-400 font-medium">Matched ({opt.overlap.length})</p>
                  <p className="text-[11px] text-app-text">{opt.overlap.join(', ') || 'None yet'}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase text-rose-600 dark:text-rose-400 font-medium">Missing ({opt.missing.length})</p>
                  <p className="text-[11px] text-app-text">{opt.missing.join(', ') || 'None'}</p>
                </div>
              </div>
              <p className="text-[11px] text-app-muted pt-1 border-t border-app-border">
                Est. prep: <strong className="text-app-text">~{opt.estimatedWeeks} wk</strong> · {opt.recommendedAction}
              </p>
            </div>
          ))}
        </div>
        <p className="text-xs text-purple-primary font-medium">{scenarioResult.summary}</p>
      </section>

      {/* Phase 4: Confirmation-Gated Autonomous Weekly Mentor Proposal */}
      <section className="bg-app-card border border-app-border rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-app-text">Autonomous Weekly Action Plan Mentor</h2>
            <p className="text-xs text-app-muted mt-0.5">
              Previews personalized tasks from your Digital Twin. Nothing is added to your Study Planner without confirmation.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Mentor language"
              value={mentorLang}
              onChange={(e) => setMentorLang(e.target.value)}
              className="rounded-lg bg-app-input border border-app-border px-2.5 py-1.5 text-xs text-app-text"
            >
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="hinglish">Hinglish</option>
            </select>
            <button
              type="button"
              onClick={handleGenerateProposal}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 text-xs font-medium"
            >
              Preview Weekly Plan
            </button>
          </div>
        </div>

        {proposalConfirmed && confirmMessage && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3 text-xs text-emerald-600 dark:text-emerald-400">
            {confirmMessage}
          </div>
        )}

        {mentorProposal && (
          <div className="rounded-xl bg-app-input border border-app-border p-4 space-y-3">
            <p className="text-xs font-semibold text-app-text">{mentorProposal.headline}</p>
            <ul className="space-y-1.5 text-xs">
              {mentorProposal.tasks.map((t) => (
                <li key={t.id} className="flex items-start justify-between gap-2 py-1 border-b border-app-border last:border-0">
                  <div>
                    <span className="font-medium text-app-text">{t.title}</span>
                    <span className="block text-[11px] text-app-muted">{t.reason}</span>
                  </div>
                  <span className="text-[11px] text-purple-primary shrink-0">{t.duration} · {t.priority}</span>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setMentorProposal(null)}
                className="rounded-lg border border-app-border px-3 py-1.5 text-xs font-medium text-app-muted hover:bg-app-hover"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmProposal}
                className="rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 text-xs font-medium"
              >
                Confirm & Add to Study Planner
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Phase 5: Historical Career Analytics */}
      <section className="bg-app-card border border-app-border rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-app-text">Historical Career Readiness Trend</h2>
            <p className="text-xs text-app-muted mt-0.5">
              Daily deduplicated snapshots saved under your account ({trends.count} recorded).
            </p>
          </div>
          <div className="flex gap-2 text-xs">
            <span className="rounded-lg bg-app-input border border-app-border px-2.5 py-1 text-app-text">
              7d: <strong>{trends.delta7d === null ? '—' : `${trends.delta7d >= 0 ? '+' : ''}${trends.delta7d} pts`}</strong>
            </span>
            <span className="rounded-lg bg-app-input border border-app-border px-2.5 py-1 text-app-text">
              30d: <strong>{trends.delta30d === null ? '—' : `${trends.delta30d >= 0 ? '+' : ''}${trends.delta30d} pts`}</strong>
            </span>
            <span className="rounded-lg bg-app-input border border-app-border px-2.5 py-1 text-app-text">
              Consistency: <strong>{trends.consistencyPct}%</strong>
            </span>
          </div>
        </div>

        {historyState.loading ? (
          <div className="h-44 rounded-xl bg-app-input animate-pulse" />
        ) : historyState.error ? (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 p-3 text-xs text-rose-600 dark:text-rose-400">
            Could not load historical snapshots: {historyState.error}
          </div>
        ) : historyState.items.length === 0 ? (
          <div className="rounded-xl bg-app-input border border-app-border p-4 text-xs text-app-muted">
            No snapshots recorded yet. Your daily readiness score will accumulate here automatically.
          </div>
        ) : (
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={historyState.items} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--card-bg)',
                    borderColor: 'var(--border-color)',
                    fontSize: 12,
                  }}
                />
                <Line type="monotone" dataKey="readiness" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* V3 Phases 1 & 2: Adaptive Personalization & Feedback Learning */}
      <section className="bg-app-card border border-app-border rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-app-text">Adaptive Personalization & Feedback</h2>
            <p className="text-xs text-app-muted mt-0.5">
              Deterministic preference- and feedback-based re-ranking ({personalization.version}). Base AI model weights are unchanged.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetPersonalization}
            className="rounded-lg border border-app-border px-2.5 py-1 text-xs font-medium text-app-muted hover:bg-app-hover"
          >
            Reset Personalization
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
          <input
            type="text"
            aria-label="Career interests"
            placeholder="Interests (e.g. Web, AI, Cloud)"
            value={prefDraft.interests}
            onChange={(e) => setPrefDraft((d) => ({ ...d, interests: e.target.value }))}
            className="rounded-lg bg-app-input border border-app-border px-3 py-1.5 text-app-text"
          />
          <input
            type="text"
            aria-label="Preferred technologies"
            placeholder="Preferred tech (e.g. React, Python)"
            value={prefDraft.preferredTech}
            onChange={(e) => setPrefDraft((d) => ({ ...d, preferredTech: e.target.value }))}
            className="rounded-lg bg-app-input border border-app-border px-3 py-1.5 text-app-text"
          />
          <select
            aria-label="Learning style"
            value={prefDraft.learningStyle}
            onChange={(e) => setPrefDraft((d) => ({ ...d, learningStyle: e.target.value }))}
            className="rounded-lg bg-app-input border border-app-border px-2.5 py-1.5 text-app-text"
          >
            <option value="hands-on">Hands-on</option>
            <option value="structured">Structured</option>
            <option value="project-first">Project-first</option>
            <option value="dsa-first">DSA-first</option>
          </select>
          <button
            type="button"
            onClick={handleSavePrefs}
            className="rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 font-medium"
          >
            Save Preferences
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {rankedRecommendations.map((rec) => (
            <div key={rec.id} className="rounded-xl bg-app-input border border-app-border p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-app-text truncate">{rec.title}</span>
                <span className="text-purple-primary font-semibold tabular-nums shrink-0">
                  {rec.personalizedScore}%
                  {rec.delta !== 0 && (
                    <span className={cn('ml-1 text-[11px]', rec.delta > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400')}>
                      ({rec.delta > 0 ? '+' : ''}{rec.delta})
                    </span>
                  )}
                </span>
              </div>
              {rec.personalizationReasons?.length > 0 && (
                <p className="text-[11px] text-app-muted">{rec.personalizationReasons.join(' · ')}</p>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleFeedback(rec, 'helpful')}
                  className={cn(
                    'rounded-lg border px-2.5 py-1 text-[11px] font-medium',
                    rec.feedbackVote === 'helpful' || rec.feedbackVote === 'accepted'
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                      : 'border-app-border text-app-muted hover:bg-app-hover'
                  )}
                >
                  Helpful
                </button>
                <button
                  type="button"
                  onClick={() => setRejectDraft({ id: rec.id, reason: rec.feedbackReason || '' })}
                  className={cn(
                    'rounded-lg border px-2.5 py-1 text-[11px] font-medium',
                    rec.feedbackVote === 'not_helpful' || rec.feedbackVote === 'rejected'
                      ? 'bg-rose-500/15 border-rose-500/30 text-rose-600 dark:text-rose-400'
                      : 'border-app-border text-app-muted hover:bg-app-hover'
                  )}
                >
                  Not Helpful
                </button>
              </div>
              {rejectDraft.id === rec.id && (
                <div className="flex gap-1.5 pt-1">
                  <input
                    type="text"
                    placeholder="Optional reason..."
                    value={rejectDraft.reason}
                    onChange={(e) => setRejectDraft((d) => ({ ...d, reason: e.target.value }))}
                    className="flex-1 rounded-lg bg-app-card border border-app-border px-2 py-1 text-[11px] text-app-text"
                  />
                  <button
                    type="button"
                    onClick={() => handleFeedback(rec, 'not_helpful', rejectDraft.reason)}
                    className="rounded-lg bg-rose-600 text-white px-2.5 py-1 text-[11px] font-medium"
                  >
                    Save
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Row 3: Live Job Market Intelligence (Existing Recruitment Service) */}
      <section className="bg-app-card border border-app-border rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-app-text flex items-center gap-2">
              <Activity className="w-4 h-4 text-purple-primary" />
              Job Market Intelligence
            </h2>
            <p className="text-xs text-app-muted mt-0.5">
              Live data from SkillVerse Recruitment Hub. Unverified or offline data is shown honestly.
            </p>
          </div>
          <button
            type="button"
            onClick={loadMarket}
            disabled={market.loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-app-input border border-app-border px-3 py-1.5 text-xs font-medium text-app-text hover:bg-app-hover"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', market.loading && 'animate-spin')} />
            Refresh
          </button>
        </div>

        {market.offline || !market.stats ? (
          <div className="rounded-xl bg-app-input border border-app-border p-4 text-xs text-app-muted">
            Live recruitment metrics are currently unavailable (offline or backend unreachable). No synthetic job counts are shown.{' '}
            <Link to="/app/recruitment/jobs" className="text-purple-primary hover:underline font-medium">
              Open Jobs Board →
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                ['Active Jobs', market.stats.activeJobs ?? 0],
                ['Total Companies', market.stats.totalCompanies ?? 0],
                ['New Today', market.stats.newJobsToday ?? 0],
                ['Total Tracked', market.stats.totalJobs ?? 0],
              ].map(([label, val]) => (
                <div key={label} className="rounded-xl bg-app-input border border-app-border p-3">
                  <p className="text-[11px] text-app-muted">{label}</p>
                  <p className="text-xl font-semibold text-app-text tabular-nums mt-0.5">{val}</p>
                </div>
              ))}
            </div>
            {market.updatedAt && (
              <p className="text-[11px] text-app-muted">
                Source: SkillVerse Recruitment DB · Last updated {market.updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

export default CareerIntelligenceTab;
