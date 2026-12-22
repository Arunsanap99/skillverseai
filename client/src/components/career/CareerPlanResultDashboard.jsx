import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  Circle,
  Clock,
  Briefcase,
  Target,
  BookOpen,
  Code2,
  Calendar,
  Layers,
  ChevronRight,
  ChevronDown,
  Building2,
  Award,
  Zap,
  ExternalLink,
  Download,
  Copy,
  MessageSquare,
  FileText,
  Compass,
  TrendingUp,
  Brain,
  Terminal,
  BookmarkCheck,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { MermaidRenderer } from './MermaidRenderer';
import { useCareerAdvisorStore } from '../../stores/useCareerAdvisorStore';
import { cn } from '../../utils/cn';

/**
 * Safely normalizes values that might be arrays, strings, or objects into arrays
 */
const toArray = (val, fallback = []) => {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string' && val.trim()) {
    if (val.includes('\n')) {
      return val
        .split('\n')
        .map((s) => s.trim().replace(/^[-*•\d.]+\s*/, ''))
        .filter(Boolean);
    }
    if (val.includes(';') && !val.includes('&')) {
      return val
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return [val.trim()];
  }
  if (val && typeof val === 'object' && val !== null) {
    const values = Object.values(val).filter((v) => typeof v === 'string' || (typeof v === 'object' && v !== null));
    if (values.length > 0) return values;
  }
  return fallback;
};

/**
 * SkillVerse AI — Executive 8-Tab AI Career Plan Result Dashboard
 *
 * Full-scale production visualization of Groq-generated career trajectories:
 * 1. Overview (Career direction, suitability, demonstrated vs self-reported assessment, milestones)
 * 2. Skill Matrix (P0/P1/P2 priorities, required vs demonstrated proficiencies, prerequisites)
 * 3. Learning Roadmap (Sequential phases, interactive task checkboxes, learning outcomes)
 * 4. Visual Career Path (Interactive Mermaid.js flowchart with zoom, SVG export)
 * 5. Project Portfolio (Beginner, Intermediate, Advanced full-stack/AI implementations)
 * 6. DSA & Coding Preparation (Topic progression, problem targets, technical interview topics)
 * 7. Technical & Behavioral Interview Prep (Core concepts, target companies, STAR behavioral)
 * 8. Daily & Weekly Schedule (Time allocation, practice vs build balance, revision cadence)
 */
export const CareerPlanResultDashboard = ({ plan, onBack }) => {
  const [activePlanTab, setActivePlanTab] = useState('overview');
  const [expandedPhases, setExpandedPhases] = useState({ 0: true });
  const [copiedLink, setCopiedLink] = useState(false);
  const [flowchartViewMode, setFlowchartViewMode] = useState('map');
  const [selectedPhase, setSelectedPhase] = useState(null);
  const [skillFilter, setSkillFilter] = useState('ALL');
  const togglePlanTask = useCareerAdvisorStore((s) => s.togglePlanTask);
  const setActiveTab = useCareerAdvisorStore((s) => s.setActiveTab);

  if (!plan) return null;

  const generated = plan.generatedPlan || {};
  const overview = generated.careerOverview || {};
  const assessment = generated.careerAssessment || {};
  
  // Normalize skills into a categorized map
  const rawSkills = toArray(generated.requiredSkills);
  const skillsByCategory = {};
  if (rawSkills.length > 0) {
    if (typeof rawSkills[0] === 'object' && rawSkills[0]?.name) {
      rawSkills.forEach((skill) => {
        const cat = skill.category || 'Core Technical Skills';
        if (!skillsByCategory[cat]) skillsByCategory[cat] = [];
        skillsByCategory[cat].push(skill);
      });
    } else {
      skillsByCategory['Core Technical Skills'] = rawSkills.map((s, idx) => {
        if (typeof s === 'object' && s !== null) {
          return {
            name: s.name || s.title || `Skill ${idx + 1}`,
            priority: s.priority || (idx < 3 ? 'P0' : idx < 7 ? 'P1' : 'P2'),
            targetProficiency: s.targetProficiency || 'Proficient',
            recommendedActivities: s.recommendedActivities || s.description || '',
          };
        }
        return {
          name: String(s),
          priority: idx < 3 ? 'P0' : idx < 7 ? 'P1' : 'P2',
          targetProficiency: 'Proficient',
          recommendedActivities: 'Master fundamental and advanced interview applications',
        };
      });
    }
  } else if (generated.requiredSkills && typeof generated.requiredSkills === 'object' && !Array.isArray(generated.requiredSkills)) {
    Object.entries(generated.requiredSkills).forEach(([cat, list]) => {
      skillsByCategory[cat] = toArray(list).map((item, idx) => {
        if (typeof item === 'object' && item !== null) {
          return item;
        }
        return {
          name: String(item),
          priority: idx === 0 ? 'P0' : 'P1',
          targetProficiency: 'Proficient',
        };
      });
    });
  }

  // Normalize phases
  const rawRoadmap = generated.learningRoadmap;
  const phases = toArray(Array.isArray(rawRoadmap) ? rawRoadmap : rawRoadmap?.phases);

  // Normalize projects
  const rawProjects = generated.projectRecommendations;
  const projects = toArray(Array.isArray(rawProjects) ? rawProjects : rawProjects?.projects);

  // Compact Mermaid Flowchart representation
  const compactMermaid = useMemo(() => {
    const lines = ['flowchart LR'];
    const goalTitle = (overview.careerTitle || 'Career Goal').replace(/["\\]/g, '').slice(0, 24);
    lines.push(`    Start["🎯 ${goalTitle}"]`);
    phases.forEach((p, idx) => {
      const id = `P${idx + 1}`;
      const title = (p.title || `Phase ${idx + 1}`).replace(/["\\]/g, '').slice(0, 24);
      lines.push(`    ${id}["P${idx + 1}: ${title}"]`);
      if (idx === 0) lines.push(`    Start --> ${id}`);
      else lines.push(`    P${idx} --> ${id}`);
    });
    if (phases.length > 0) {
      lines.push(`    P${phases.length} --> Goal["🚀 Placement Ready"]`);
    }
    return lines.join('\n');
  }, [phases, overview.careerTitle]);

  // Normalize milestones
  const rawMilestones = generated.careerMilestones;
  const milestones = toArray(
    Array.isArray(rawMilestones) ? rawMilestones : rawMilestones?.milestones,
    toArray(overview.keyCareerMilestones).map((m, idx) => ({
      id: `m${idx + 1}`,
      title: m,
      targetWeeks: `Phase ${idx + 1}`,
      completed: false,
    }))
  );

  const dsaPrep = generated.dsaPreparation || {};
  const interviewPrep = generated.interviewPreparation || {};
  const schedule = generated.dailyWeeklyPlan || {};
  const mermaidDiagram = plan.mermaidDiagram || generated.mermaidRoadmap || '';

  // Safe assessments arrays
  const technicalStrengths = toArray(assessment.technicalStrengths, [
    'Programming fundamentals & algorithmic logic',
    'Hands-on web engineering stack',
    'Commitment to continuous structured learning',
  ]);

  const knowledgeGaps = toArray(assessment.knowledgeGaps, [
    'High-scale distributed system architectures',
    'Advanced dynamic programming & graph traversal',
    'Cloud infrastructure & CI/CD deployment pipelines',
  ]);

  const areasForImprovement = toArray(assessment.areasRequiringImprovement || assessment.areasForImprovement);
  const dsaImportantTopics = toArray(dsaPrep.importantTopics);
  const interviewSubjects = toArray(interviewPrep.technicalSubjects, [
    'Object-Oriented Design & Clean Architecture Principles',
    'Database Management Systems (ACID, Indexing, Transactions)',
    'Computer Networks (HTTP/3, TCP/IP, WebSocket, CDN, DNS)',
    'Operating Systems (Concurrency, Virtual Memory, Deadlocks)',
    'System Design & Microservice Scalability Basics',
  ]);

  const behavioralQuestions = toArray(
    interviewPrep.behavioralQuestions || interviewPrep.behavioralPreparation,
    [
      'Tell me about a challenging technical hurdle you resolved independently.',
      'Describe a scenario where you negotiated trade-offs between speed and code quality.',
      'How do you stay abreast of rapid advancements in developer tooling & AI?',
    ]
  );

  // Calculate task counts
  let totalTasks = 0;
  let completedTasks = 0;
  phases.forEach((p) => {
    toArray(p.tasks).forEach((t) => {
      totalTasks++;
      if (typeof t === 'object' && t.completed) completedTasks++;
    });
  });

  const progressPercent =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : plan.progress || 0;

  const togglePhase = (idx) => {
    setExpandedPhases((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText([overview.careerTitle || plan.title, overview.careerDescription, ...phases.map((phase, i) => (i + 1) + '. ' + phase.title)].filter(Boolean).join('\n'));
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (e) {
      console.warn('Share error:', e);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const match = overview.roleMatchScore ?? assessment.matchScore ?? plan.matchScore;
  const roleMatchPct = Number.isFinite(match) && match >= 0 && match <= 100 ? Math.round(match) : null;

  const path = phases.map(phase => {
    const tasks = toArray(phase.tasks);
    const done = tasks.filter(task => task?.completed).length;
    return { ...phase, tasks, done, complete: tasks.length > 0 && done === tasks.length };
  });
  const nextPhase = path.findIndex(phase => !phase.complete);
  const phaseIndex = selectedPhase ?? (nextPhase < 0 ? path.length - 1 : nextPhase);
  const stage = path[phaseIndex];

  const PLAN_TABS = [
    { id: 'overview', label: 'Overview', icon: Compass },
    phases.length > 0 && { id: 'roadmap', label: 'Roadmap', icon: BookOpen, badge: phases.length },
    Object.values(skillsByCategory).some(list => list.length) && { id: 'skills', label: 'Skills', icon: Award },
    Object.keys(schedule).length > 0 && { id: 'schedule', label: 'Schedule', icon: Calendar },
    projects.length > 0 && { id: 'projects', label: 'Projects', icon: Code2, badge: projects.length },
    Object.keys(dsaPrep).length > 0 && { id: 'dsa', label: 'Coding', icon: Terminal },
    Object.keys(interviewPrep).length > 0 && { id: 'interview', label: 'Interviews', icon: Building2 },
    (mermaidDiagram || phases.length > 0) && { id: 'mermaid', label: 'Path diagram', icon: Layers },
  ].filter(Boolean);

  return (
    <div className="career-result space-y-4" data-section={activePlanTab}>
      {/* 1. Executive Career Plan Header */}
      <div className="plan-cover p-4 sm:p-5 rounded-2xl bg-app-card border border-app-border shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:shadow-none">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-3 min-w-0 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium text-app-muted hover:text-app-text bg-app-input border border-app-border hover:border-indigo-400/60 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to builder</span>
              </button>

              {plan.createdAt && Number.isFinite(Date.parse(plan.createdAt)) && (
                <span className="text-xs text-app-muted">Created {new Date(plan.createdAt).toLocaleDateString()}</span>
              )}
            </div>

            <div className="space-y-1.5">
              <h1 className="text-xl sm:text-2xl lg:text-[26px] font-bold text-app-text tracking-tight leading-tight">
                {overview.careerTitle || plan.title || 'Personalized Career Plan'}
              </h1>
              <p className="text-xs sm:text-sm text-app-muted leading-relaxed">
                {overview.careerDescription || plan.originalPrompt}
              </p>
            </div>

            {/* Quick Metadata Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs tabular-nums">
              {(overview.estimatedTimeline || plan.timeline) && (
                <span className="inline-flex items-center gap-1.5 text-app-muted">
                  <Clock className="size-4" /> {overview.estimatedTimeline || plan.timeline}
                </span>
              )}

              {totalTasks > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50/90 border border-amber-200/80 text-amber-800 dark:bg-amber-500/10 dark:border-amber-500/25 dark:text-amber-300 font-semibold">
                  <Zap className="w-3 h-3" />
                  <span>{totalTasks} Milestones</span>
                </span>
              )}


            </div>
          </div>

          <svg aria-hidden="true" className="plan-contours" viewBox="0 0 560 240" fill="none">
            {Array.from({ length: 14 }, (_, index) => (
              <path key={index} d="M0 260 C160 260 128 105 244 135 S360 15 560 32"
                stroke="currentColor" transform={`translate(${index * 4} ${index * 6 - 42})`} />
            ))}
          </svg>
          <div className="flex flex-col gap-4 min-w-0 lg:pl-6 lg:border-l lg:border-app-border lg:w-[22rem] shrink-0">
            <div className="w-full space-y-2">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className="text-app-text font-semibold">Roadmap progress</span>
                <strong className="text-purple-primary text-base">{progressPercent}%</strong>
              </div>
              <div role="progressbar" aria-label="Roadmap progress" aria-valuenow={progressPercent} className="w-full h-1.5 bg-app-input rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p className="text-xs text-app-muted tabular-nums">
                {completedTasks} of {totalTasks} milestones complete
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full print:hidden">
              <button
                type="button"
                onClick={handlePrint}
                className="flex-auto whitespace-nowrap inline-flex items-center justify-center gap-1.5 h-10 px-2 rounded-lg text-xs font-medium border border-app-border bg-app-card text-app-text hover:border-indigo-400/60 hover:bg-app-hover transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Print / PDF</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center justify-center size-9 rounded-lg text-xs font-medium border border-app-border bg-app-card text-app-text hover:border-indigo-400/60 hover:bg-app-hover transition-colors cursor-pointer shrink-0"
                title="Copy plan summary" aria-label={copiedLink ? "Copied" : "Copy plan summary"}
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('coach')}
                className="flex-auto whitespace-nowrap inline-flex items-center justify-center gap-1.5 h-10 px-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-[0_2px_10px_rgba(99,102,241,0.3)] transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Coach</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Seamless 8-Tab Navigation Bar */}
      <div className="plan-nav flex flex-wrap items-center gap-1 print:hidden">
        {PLAN_TABS.length > 1 && PLAN_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activePlanTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              aria-label={tab.label}
              aria-pressed={isActive}
              onClick={() => setActivePlanTab(tab.id)}
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer whitespace-nowrap flex-shrink-0',
                isActive
                  ? 'bg-app-hover text-purple-primary font-semibold'
                  : 'text-app-muted hover:text-app-text hover:bg-app-hover'
              )}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
              {typeof tab.badge === 'number' && (
                <span
                  className={cn(
                    'px-1.5 py-0.5 rounded-full text-[11px] leading-none tabular-nums font-semibold',
                    isActive
                      ? 'bg-indigo-500/10 text-purple-primary'
                      : 'bg-app-input text-app-muted'
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 3. Tab Contents */}
      <div className="space-y-5">
        {/* TAB 1: EXECUTIVE OVERVIEW */}
        {activePlanTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start animate-in fade-in duration-150">
            {/* Left Col: Suitability & Assessment */}
            <div className="space-y-5 min-w-0">
              {/* Career Suitability Explanation */}
              <div className="p-4 sm:p-5 rounded-2xl bg-app-card border border-app-border shadow-[0_1px_2px_rgba(15,23,42,0.035)] dark:shadow-none space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-[15px] font-semibold text-app-text flex items-center gap-2">
                    <Target className="w-4 h-4 text-indigo-500" />
                    How this role fits you
                  </h3>
                  {roleMatchPct !== null && <span className="shrink-0 text-sm font-medium text-purple-primary">{roleMatchPct}% match</span>}
                </div>
                <p className="text-xs sm:text-sm text-app-muted leading-relaxed">
                  {overview.careerSuitabilityExplanation ||
                    'This career path is calibrated against your technical background, target companies, and daily learning availability.'}
                </p>

                <div className="space-y-2.5 text-xs">
                  {technicalStrengths[0] && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/70 dark:border-white/[0.06] bg-slate-50/80 dark:bg-white/[0.03] px-3.5 py-2.5 text-app-text">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span className="font-medium leading-snug">{technicalStrengths[0]}</span>
                    </div>
                  )}
                  {knowledgeGaps[0] && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/70 dark:border-white/[0.06] bg-slate-50/80 dark:bg-white/[0.03] px-3.5 py-2.5 text-app-text">
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <span className="font-medium leading-snug">{knowledgeGaps[0]}</span>
                    </div>
                  )}
                  <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/70 dark:border-white/[0.06] bg-slate-50/80 dark:bg-white/[0.03] px-3.5 py-2.5 text-app-text">
                    <Zap className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <span className="font-medium leading-snug">{areasForImprovement[0] || 'High alignment with structured weekly milestones'}</span>
                  </div>
                </div>
              </div>

              {/* Technical Assessment Analysis */}
              <div className="p-4 sm:p-5 rounded-2xl bg-app-card border border-app-border shadow-[0_1px_2px_rgba(15,23,42,0.035)] dark:shadow-none space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-[15px] font-semibold text-app-text flex items-center gap-2">
                    <Brain className="w-4 h-4 text-purple-500" />
                    Profile &amp; Competency Audit
                  </h3>
                  <span className="text-[11px] text-app-muted">
                    Skills assessment
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Existing Strengths */}
                  <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-2">
                    <h4 className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 uppercase tracking-wider">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Demonstrated Strengths
                    </h4>
                    <ul className="space-y-1.5 text-xs text-app-muted">
                      {technicalStrengths.map((str, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-emerald-500 mt-0.5">•</span>
                          <span>{str}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Knowledge Gaps */}
                  <div className="p-4 rounded-xl bg-rose-500/5 border border-rose-500/20 space-y-2">
                    <h4 className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 flex items-center gap-1.5 uppercase tracking-wider">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Critical Knowledge Gaps
                    </h4>
                    <ul className="space-y-1.5 text-xs text-app-muted">
                      {knowledgeGaps.map((gap, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-rose-500 mt-0.5">•</span>
                          <span>{gap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {areasForImprovement.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-app-input border border-app-border text-xs text-app-muted">
                    <strong className="text-app-text">Recommended Growth Area: </strong>
                    {areasForImprovement.join(' • ')}
                  </div>
                )}
              </div>
            </div>

            {/* Right Col: Key Milestones */}
            <div className="min-w-0">
              <div className="p-4 sm:p-5 rounded-2xl bg-app-card border border-app-border shadow-[0_1px_2px_rgba(15,23,42,0.035)] dark:shadow-none space-y-4">
                <div>
                  <h3 className="text-sm sm:text-[15px] font-semibold text-app-text flex items-center gap-2">
                    <BookmarkCheck className="w-4 h-4 text-indigo-500" />
                    Key Career Milestones
                  </h3>
                  <p className="text-xs text-app-muted mt-0.5">Critical targets for role readiness</p>
                </div>

                <div className="relative space-y-1">
                  <div aria-hidden="true" className="absolute left-[7px] top-3 bottom-3 w-px bg-slate-200 dark:bg-[#24324E]" />
                  {(milestones.length ? milestones : [
                    { title: 'Solidify Core Fundamentals', targetDate: 'Month 1', criteria: 'Complete syntax and core language idioms' },
                    { title: 'Solve 150+ Curated DSA Questions', targetDate: 'Month 3', criteria: 'Arrays, Strings, Trees, and Dynamic Programming' },
                    { title: 'Build Full-Stack Production System', targetDate: 'Month 4', criteria: 'De-novo architecture with database and auth' },
                    { title: 'Complete 10+ Technical Mock Interviews', targetDate: 'Month 5', criteria: 'System design and coding rounds' },
                    { title: 'Resume Finalization & Placement Outreach', targetDate: 'Month 6', criteria: 'ATS score > 85 and active referrals' },
                  ]).map((m, idx) => (
                    <div
                      key={idx}
                      className="relative flex items-start justify-between gap-3 py-2.5"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="relative z-10 mt-0.5 size-4 rounded-[5px] border-2 border-slate-300 dark:border-slate-600 bg-app-card shrink-0" aria-hidden="true" />
                        <div className="min-w-0">
                          <span className="block text-xs sm:text-[13px] font-semibold text-app-text leading-snug">
                            {m.title}
                          </span>
                          <span className="block text-[11px] text-app-muted mt-0.5 leading-snug">
                            {m.criteria || m.description || 'Target milestone for career readiness'}
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-purple-200/70 bg-purple-50/90 dark:border-purple-500/30 dark:bg-purple-500/15 px-2.5 py-0.5 text-[11px] tabular-nums text-purple-700 dark:text-purple-300 font-semibold">
                        {m.targetWeeks || m.targetDate || `Phase ${idx + 1}`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SKILL MATRIX */}
        {activePlanTab === 'skills' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div className="p-4 sm:p-5 rounded-2xl bg-app-card border border-app-border shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-app-text flex items-center gap-2">
                    <Award className="w-4 h-4 text-emerald-500" />
                    Skills to develop
                  </h3>
                  <p className="text-xs text-app-muted">
                    Prioritized breakdown of technical domains, expected proficiency, and learning activities
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex flex-wrap gap-2">
                    {['ALL', 'P0', 'P1', 'P2'].map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setSkillFilter(f)}
                        className={cn(
                          'px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums transition-all cursor-pointer',
                          skillFilter === f
                            ? 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-xs'
                            : 'text-app-muted hover:text-slate-900 dark:hover:text-white'
                        )}
                      >
                        {f === 'ALL' ? 'All Skills' : `${f} Priority`}
                      </button>
                    ))}
                  </div>
                  <div className="hidden sm:flex items-center gap-2 text-[11px] tabular-nums">
                    <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-bold">
                      P0: Mandatory
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-bold">
                      P1: Core
                    </span>
                    <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 font-bold">
                      P2: Competitive
                    </span>
                  </div>
                </div>
              </div>

              {/* Render categorized skills */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {Object.entries(skillsByCategory).map(([categoryKey, skillList]) => {
                  if (!Array.isArray(skillList) || skillList.length === 0) return null;
                  const filteredSkills = skillList.filter(
                    (s) => skillFilter === 'ALL' || (s.priority || 'P1') === skillFilter
                  );
                  if (filteredSkills.length === 0) return null;

                  const catTitle = categoryKey
                    .replace(/([A-Z])/g, ' $1')
                    .replace(/^./, (str) => str.toUpperCase());

                  return (
                    <div
                      key={categoryKey}
                      className="p-4 rounded-xl border border-app-border bg-slate-50/50 dark:bg-app-input space-y-3"
                    >
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tabular-nums tracking-wider flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        {catTitle} ({filteredSkills.length})
                      </h4>

                      <div className="space-y-2.5">
                        {filteredSkills.map((skill, sIdx) => {
                          const priority = skill.priority || 'P1';
                          const priBadge =
                            priority === 'P0'
                              ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                              : priority === 'P1'
                              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                              : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20';
                          const activity = skill.recommendedActivities || skill.recommendedLearningActivities || '';

                          return (
                            <div
                              key={sIdx}
                              className="p-3 rounded-lg bg-app-card border border-app-border space-y-1.5 shadow-2xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-app-text">
                                  {skill.name || skill.skillName || skill.title}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <span className={cn('text-[11px] tabular-nums px-1.5 py-0.2 rounded border font-bold', priBadge)}>
                                    {priority}
                                  </span>
                                  <span className="text-[11px] tabular-nums text-app-muted">
                                    Target: {skill.targetProficiency || 'Advanced'}
                                  </span>
                                </div>
                              </div>

                              {activity && (
                                <p className="text-[11px] text-app-muted leading-snug">
                                  {activity}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: ACTION ROADMAP */}
        {activePlanTab === 'roadmap' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            {/* Roadmap Toolbar: Expand/Collapse All & Progress */}
            <div className="p-4 rounded-2xl bg-app-card border border-app-border shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold text-xs">
                  {phases.length}
                </div>
                <div>
                  <h4 className="text-sm font-medium text-app-text">
                    Learning roadmap
                  </h4>
                  <p className="text-[11px] text-app-muted">
                    {completedTasks} of {totalTasks} total tasks completed ({progressPercent}%)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const allOpen = {};
                    phases.forEach((_, idx) => (allOpen[idx] = true));
                    setExpandedPhases(allOpen);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-app-border text-xs font-semibold hover:bg-slate-100 dark:hover:bg-app-hover transition-colors cursor-pointer"
                >
                  Expand All
                </button>
                <button
                  type="button"
                  onClick={() => setExpandedPhases({})}
                  className="px-3 py-1.5 rounded-xl border border-app-border text-xs font-semibold hover:bg-slate-100 dark:hover:bg-app-hover transition-colors cursor-pointer"
                >
                  Collapse All
                </button>
              </div>
            </div>

            {phases.map((phase, pIdx) => {
              const isExpanded = !!expandedPhases[pIdx];
              const phaseTasks = toArray(phase.tasks);
              const completedInPhase = phaseTasks.filter((t) => typeof t === 'object' && t.completed).length;
              const learningObjectives = toArray(phase.learningObjectives);

              return (
                <div
                  key={pIdx}
                  className="plan-phase rounded-2xl border border-app-border bg-app-card overflow-hidden"
                >
                  {/* Phase Header */}
                  <div
                    role="button" tabIndex={0} aria-expanded={isExpanded}
                    onKeyDown={event => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        togglePhase(pIdx);
                      }
                    }}
                    onClick={() => togglePhase(pIdx)}
                    className="p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer select-none hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center tabular-nums font-bold text-xs flex-shrink-0">
                        {String(pIdx + 1).padStart(2, '0')}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-bold text-app-text">
                            {phase.title}
                          </h4>
                          <span className="text-[11px] tabular-nums px-2 py-0.5 rounded-full bg-slate-100 dark:bg-app-input text-purple-600 dark:text-purple-400 font-semibold border border-app-border">
                            {phase.duration || '4 Weeks'}
                          </span>
                        </div>
                        <p className="text-xs text-app-muted break-words mt-0.5">
                          {phase.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="text-xs tabular-nums text-slate-400 hidden sm:inline">
                        {completedInPhase}/{phaseTasks.length} Done
                      </span>
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {/* Expanded Phase Content */}
                  {isExpanded && (
                    <div className="p-4 sm:p-5 pt-0 border-t border-slate-100 dark:border-app-border space-y-4">
                      {/* Objectives */}
                      {learningObjectives.length > 0 && (
                        <div className="space-y-1.5 pt-3">
                          <h5 className="text-[11px] tabular-nums font-bold uppercase tracking-wider text-app-muted">
                            Learning Objectives:
                          </h5>
                          <div className="flex flex-wrap gap-1.5">
                            {learningObjectives.map((obj, i) => (
                              <span
                                key={i}
                                className="px-2.5 py-1 rounded-lg text-xs bg-slate-100 dark:bg-app-input border border-app-border text-app-muted"
                              >
                                {obj}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Interactive Task Checklist */}
                      <div className="space-y-2">
                        <h5 className="text-[11px] tabular-nums font-bold uppercase tracking-wider text-app-muted">
                          Action Items & Milestones ({phaseTasks.length}):
                        </h5>

                        <div className="space-y-2">
                          {phaseTasks.map((task, tIdx) => {
                            const isDone = typeof task === 'object' ? !!task.completed : false;
                            const taskText = typeof task === 'object' ? task.text || task.title : task;

                            return (
                              <div
                                key={tIdx}
                                onClick={() => togglePlanTask(pIdx, tIdx)}
                                className={cn(
                                  'flex items-start gap-2.5 p-2.5 rounded-xl border text-xs transition-all cursor-pointer select-none',
                                  isDone
                                    ? 'bg-emerald-500/5 border-emerald-500/30 text-emerald-800 dark:text-emerald-300 line-through'
                                    : 'bg-slate-50 dark:bg-app-input border-app-border text-slate-800 dark:text-slate-200 hover:border-emerald-500/40'
                                )}
                              >
                                {isDone ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                                ) : (
                                  <Circle className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                                )}
                                <span className="leading-snug">{taskText}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Completion Criteria */}
                      {phase.completionCriteria && (
                        <div className="p-3 rounded-xl bg-purple-500/5 border border-purple-500/20 text-xs text-purple-700 dark:text-purple-300">
                          <strong className="font-bold">Phase Exit Criteria: </strong>
                          {phase.completionCriteria}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 4: VISUAL CAREER PATH (MERMAID) */}
        {activePlanTab === 'mermaid' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            {stage && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3>Learning path</h3>
                <div className="flex flex-wrap gap-2">
                  {['map', ...(mermaidDiagram ? ['deep'] : []), 'compact'].map(mode => (
                    <button key={mode} type="button" aria-pressed={flowchartViewMode === mode}
                      onClick={() => setFlowchartViewMode(mode)}
                      className="rounded-lg border border-app-border px-3 py-2 text-sm font-medium text-app-muted hover:bg-app-hover aria-pressed:border-indigo-400 aria-pressed:bg-indigo-500/10 aria-pressed:text-purple-primary">
                      {{ map: 'Phase map', deep: 'Detailed diagram', compact: 'Milestones' }[mode]}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {stage && flowchartViewMode === 'map' ? (
              <div className="plan-map rounded-2xl border border-app-border bg-app-card p-4 sm:p-6">
                <ol aria-label="Learning phases" className="phase-route">
                  {path.map((item, index) => (
                    <li key={index}>
                      <button type="button" aria-pressed={phaseIndex === index} onClick={() => setSelectedPhase(index)}
                        className="phase-stop" data-complete={item.complete}>
                        <span className="phase-pin">{item.complete ? <Check aria-label="Completed" className="size-5" /> : String(index + 1).padStart(2, '0')}</span>
                        <span className="font-semibold">{item.title || `Phase ${index + 1}`}</span>
                        <span className="text-xs text-app-muted">{[item.duration, item.tasks.length ? `${item.done}/${item.tasks.length} tasks` : null].filter(Boolean).join(' · ')}</span>
                      </button>
                    </li>
                  ))}
                </ol>
                <section className="mt-5 grid gap-5 border-t border-app-border pt-5 md:grid-cols-[2fr_3fr]" aria-live="polite">
                  <div>
                    <span className="text-sm font-medium text-purple-primary">Phase {phaseIndex + 1} of {path.length}
                      {stage.complete ? ' · Complete' : phaseIndex === nextPhase ? ' · Up next' : ''}
                    </span>
                    <h2 className="mt-1">{stage.title}</h2>
                    <p className="mt-2 text-app-muted">{stage.description}</p>
                    {stage.completionCriteria && (
                      <div className="mt-4 rounded-xl bg-app-input p-4">
                        <h4 className="flex items-center gap-2"><Target className="size-4 text-purple-primary" />Checkpoint</h4>
                        <p className="mt-1 text-app-muted">{stage.completionCriteria}</p>
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    {stage.tasks.length > 0 && <h4>Practice tasks</h4>}
                    {stage.tasks.map((task, index) => (
                      <label key={index} className="flex cursor-pointer items-start gap-3 rounded-xl border border-app-border p-3 hover:bg-app-hover">
                        <input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={!!task?.completed}
                          onChange={() => { setSelectedPhase(phaseIndex); togglePlanTask(phaseIndex, index); }} />
                        <span className={task?.completed ? 'text-app-muted line-through' : ''}>{typeof task === 'string' ? task : task.text || task.title}</span>
                      </label>
                    ))}
                    {!stage.tasks.length && toArray(stage.learningObjectives || stage.topics).map((goal, i) => <p key={i}>{goal}</p>)}
                    {phaseIndex + 1 < path.length && <button type="button" onClick={() => setSelectedPhase(phaseIndex + 1)}
                      className="inline-flex items-center gap-1 py-2 font-medium text-purple-primary">Next phase <ChevronRight className="size-4" /></button>}
                  </div>
                </section>
              </div>
            ) : (
            <MermaidRenderer
              chartCode={mermaidDiagram && flowchartViewMode !== 'compact' ? mermaidDiagram : compactMermaid}
              title={`${overview.careerTitle || 'Career Trajectory'}`}
              minimal={false}
            />
            )}
          </div>
        )}

        {/* TAB 5: PROJECT PORTFOLIO */}
        {activePlanTab === 'projects' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {projects.map((proj, pIdx) => {
              const diffBadge =
                proj.difficulty === 'Beginner'
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                  : proj.difficulty === 'Advanced'
                  ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                  : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20';

              return (
                <div
                  key={pIdx}
                  className="plan-project p-4 sm:p-5 rounded-2xl border border-app-border bg-app-card flex flex-col gap-3"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn('text-[11px] tabular-nums px-2 py-0.5 rounded border font-bold', diffBadge)}>
                        {proj.difficulty || `Project ${pIdx + 1}`}
                      </span>
                      <span className="text-[11px] tabular-nums text-slate-400">
                        {proj.estimatedDuration}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-app-text">
                      {proj.projectName || proj.name || proj.title || 'Core Engineering Project'}
                    </h4>

                    <p className="text-xs text-app-muted break-words leading-relaxed">
                      {proj.description}
                    </p>

                    {/* Features to Implement if present */}
                    {toArray(proj.featuresToImplement).length > 0 && (
                      <div className="space-y-1 pt-1">
                        <span className="text-[11px] tabular-nums uppercase tracking-wider text-slate-400 font-bold">Deliverables</span>
                        <ul className="space-y-0.5 text-[11px] text-app-muted">
                          {toArray(proj.featuresToImplement).map((feat, fIdx) => (
                            <li key={fIdx} className="flex items-start gap-1.5">
                              <span className="text-emerald-500 font-bold">•</span>
                              <span className="break-words">{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Tech Stack Pills */}
                    {toArray(proj.technologies).length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {toArray(proj.technologies).map((tech, tIdx) => (
                          <span
                            key={tIdx}
                            className="px-2 py-0.5 rounded bg-slate-100 dark:bg-app-input text-[11px] tabular-nums text-app-muted border border-app-border"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  {proj.portfolioValue && <div className="mt-auto border-t border-app-border pt-3 text-sm leading-6 text-app-muted"><strong className="block text-app-text">Portfolio value</strong> {proj.portfolioValue}</div>}
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 6: DSA & CODING PREPARATION */}
        {activePlanTab === 'dsa' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div className="p-4 sm:p-5 rounded-2xl bg-app-card border border-app-border shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-app-text flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-emerald-500" />
                    Coding practice
                  </h3>
                  <p className="text-xs text-app-muted">
                    Work through these topics in order.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 text-xs tabular-nums font-bold">
                    Target: {dsaPrep.dailyPracticeTarget || dsaPrep.dailyPracticeTargets || '2-3 problems/day'}
                  </span>
                </div>
              </div>

              {/* Recommended Topics Order */}
              {dsaImportantTopics.length > 0 && (
                <div className="space-y-2 pt-2">
                  <h4 className="text-xs font-bold text-app-muted uppercase tabular-nums tracking-wider">
                    Practice order
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {dsaImportantTopics.map((topic, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-app-input border border-app-border flex items-center gap-2.5 text-xs text-slate-800 dark:text-slate-200"
                      >
                        <span className="w-5 h-5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 tabular-nums font-bold flex items-center justify-center text-[11px]">
                          {idx + 1}
                        </span>
                        <span className="font-semibold">{topic}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Technical Interview Prep Advice */}
              {dsaPrep.technicalInterviewPrep && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-app-input border border-app-border space-y-1 text-xs">
                  <strong className="text-app-text font-bold">Execution Strategy:</strong>
                  <p className="text-app-muted leading-relaxed">
                    {dsaPrep.technicalInterviewPrep}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 7: INTERVIEW PREPARATION */}
        {activePlanTab === 'interview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 items-start gap-4">
            {/* Technical Subjects */}
            <div className="p-4 sm:p-5 rounded-2xl bg-app-card border border-app-border shadow-xs space-y-3">
              <h3 className="text-sm font-semibold text-app-text flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-500" />
                Technical topics
              </h3>
              <ul className="space-y-2 text-xs text-app-muted">
                {interviewSubjects.flatMap(subject => String(subject).split(/,\s+(?![^()]*\))/)).map((subj, idx) => (
                  <li key={idx} className="flex items-start gap-2 p-2 rounded-lg bg-slate-50 dark:bg-app-input">
                    <span className="text-blue-500 font-bold">•</span>
                    <span>{subj}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Behavioral & STAR Guide */}
            <div className="p-4 sm:p-5 rounded-2xl bg-app-card border border-app-border shadow-xs space-y-3">
              <h3 className="text-sm font-semibold text-app-text flex items-center gap-2">
                <Award className="w-4 h-4 text-purple-500" />
                Behavioral questions
              </h3>
              <div className="p-3.5 rounded-xl bg-purple-500/5 border border-purple-500/20 text-xs text-purple-800 dark:text-purple-300 leading-relaxed space-y-1">
                <strong className="font-bold">Structure your answer</strong>
                <p>
                  Structure every behavioral story using Situation, Task, Action, and Result with quantifiable metrics.
                </p>
              </div>

              <div className="space-y-2 pt-1 text-xs">
                {behavioralQuestions.map((q, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-slate-50 dark:bg-app-input border border-app-border">
                    <span className="text-slate-800 dark:text-slate-200 font-medium">{q}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 8: WEEKLY SCHEDULE */}
        {activePlanTab === 'schedule' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div className="p-4 sm:p-5 rounded-2xl bg-app-card border border-app-border shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-app-text flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-emerald-500" />
                  Study schedule
                </h3>
                {schedule.practiceTimeAllocation && (
                  <span className="text-xs tabular-nums px-3 py-1 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 font-bold">
                    {schedule.practiceTimeAllocation}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-app-input border border-app-border space-y-3">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tabular-nums tracking-wider flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-blue-500" />
                    Daily routine
                  </h4>
                  {Array.isArray(schedule.dailySchedule) ? (
                    <div className="space-y-2.5">
                      {schedule.dailySchedule.map((slot, sIdx) => (
                        <div
                          key={sIdx}
                          className="plan-slot space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                            <span className="font-semibold text-app-text">{slot.activity || slot.title}</span>
                            <span className="text-[11px] tabular-nums px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold">
                              {slot.timeSlot}
                            </span>
                          </div>
                          {slot.focus && <p className="text-[11px] text-app-muted">Focus: {slot.focus}</p>}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-app-muted leading-relaxed">
                      {schedule.dailySchedule || 'Allocate 60% of daily time to hands-on coding and projects, 30% to DSA problem solving, and 10% to documentation and revision.'}
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-app-input border border-app-border space-y-3">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tabular-nums tracking-wider flex items-center gap-2">
                    <Target className="w-3.5 h-3.5 text-emerald-500" />
                    Weekly goals
                  </h4>
                  {Array.isArray(schedule.weeklyGoals) ? (
                    <ul className="space-y-2">
                      {schedule.weeklyGoals.map((g, gIdx) => (
                        <li key={gIdx} className="flex items-start gap-2 p-2.5 rounded-lg bg-app-card border border-app-border text-xs text-app-muted">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                          <span>{g}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-app-muted leading-relaxed">
                      {schedule.weeklyGoals || 'Complete 1 core feature in portfolio project, solve 14 curated LeetCode DSA questions, and attend 1 peer mock interview.'}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CareerPlanResultDashboard;
