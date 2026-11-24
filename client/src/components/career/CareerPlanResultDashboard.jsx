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
  Share2,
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
  const [flowchartViewMode, setFlowchartViewMode] = useState('deep');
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
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (e) {
      console.warn('Share error:', e);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const PLAN_TABS = [
    { id: 'overview', label: 'Executive Overview', icon: Compass },
    { id: 'skills', label: 'Skill Matrix', icon: Award },
    { id: 'roadmap', label: 'Action Roadmap', icon: BookOpen, badge: phases.length },
    { id: 'mermaid', label: 'Visual Career Path', icon: Layers, highlight: true },
    { id: 'projects', label: 'Project Portfolio', icon: Code2, badge: projects.length },
    { id: 'dsa', label: 'DSA & Coding', icon: Terminal },
    { id: 'interview', label: 'Interview Preparation', icon: Building2 },
    { id: 'schedule', label: 'Weekly Schedule', icon: Calendar },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Executive Career Plan Header */}
      <div className="p-5 sm:p-7 rounded-3xl bg-white dark:bg-[#151c28] border border-slate-200 dark:border-white/[0.08] shadow-xs relative overflow-hidden">
        {/* Ambient Glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-purple-500/10 via-emerald-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 bg-slate-100 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Prompt Studio</span>
              </button>

              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <Sparkles className="w-3 h-3" />
                Groq AI Verified Plan
              </span>

              <span className="text-xs font-mono text-slate-400 dark:text-slate-500">
                Created {new Date(plan.createdAt || Date.now()).toLocaleDateString()}
              </span>
            </div>

            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                {overview.careerTitle || plan.title || 'Personalized Career Plan'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                {overview.careerDescription || plan.originalPrompt}
              </p>
            </div>

            {/* Quick Metrics Chips */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-mono">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.06] text-slate-700 dark:text-slate-300">
                <Clock className="w-3.5 h-3.5 text-blue-500" />
                <span>Timeline: <strong>{overview.estimatedTimeline || plan.timeline || '6 months'}</strong></span>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.06] text-slate-700 dark:text-slate-300">
                <Target className="w-3.5 h-3.5 text-purple-500" />
                <span>Target Level: <strong>{overview.targetExperienceLevel || plan.targetLevel || 'SDE-1'}</strong></span>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.06] text-slate-700 dark:text-slate-300">
                <Briefcase className="w-3.5 h-3.5 text-emerald-500" />
                <span>Target: <strong>{plan.careerGoal || 'Product Placement'}</strong></span>
              </div>
            </div>
          </div>

          {/* Progress & Action Controls */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-4 p-4 rounded-2xl bg-slate-50/80 dark:bg-[#1c2433] border border-slate-200/80 dark:border-white/[0.08] min-w-[260px]">
            <div className="w-full space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-500 dark:text-slate-400 font-semibold">Roadmap Progress</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">{progressPercent}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-200 dark:bg-white/[0.08] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-400 font-mono text-right">
                {completedTasks} of {totalTasks} milestones completed
              </p>
            </div>

            <div className="flex items-center gap-2 w-full pt-1">
              <button
                type="button"
                onClick={handlePrint}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#151c28] text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer shadow-2xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export PDF</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#151c28] text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer shadow-2xs"
                title="Copy Plan Link"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('coach')}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer shadow-[0_0_15px_rgba(16,185,129,0.3)]"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>AI Coach</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Seamless 8-Tab Navigation Bar */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1 border-b border-slate-200 dark:border-white/[0.08]">
        {PLAN_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activePlanTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActivePlanTab(tab.id)}
              className={cn(
                'flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap flex-shrink-0',
                isActive
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow-[0_0_15px_rgba(16,185,129,0.3)]'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.04]',
                tab.highlight && !isActive && 'border border-purple-500/30 text-purple-600 dark:text-purple-400'
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {typeof tab.badge === 'number' && (
                <span
                  className={cn(
                    'px-1.5 py-0.2 rounded-full text-[10px] font-mono',
                    isActive
                      ? 'bg-slate-950/20 text-slate-950 font-bold'
                      : 'bg-slate-200/80 dark:bg-white/[0.08] text-slate-600 dark:text-slate-400'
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
      <div className="space-y-6">
        {/* TAB 1: EXECUTIVE OVERVIEW */}
        {activePlanTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-150">
            {/* Left 2 Cols: Suitability & Assessment */}
            <div className="lg:col-span-2 space-y-6">
              {/* Career Suitability Explanation */}
              <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#151c28] border border-slate-200 dark:border-white/[0.08] shadow-xs space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Compass className="w-4 h-4 text-emerald-500" />
                  Why This Career Direction Fits You
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {overview.careerSuitabilityExplanation ||
                    'This career path is calibrated against your technical background, target companies, and daily learning availability.'}
                </p>
              </div>

              {/* Technical Assessment Analysis */}
              <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#151c28] border border-slate-200 dark:border-white/[0.08] shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Brain className="w-4 h-4 text-purple-500" />
                    Profile & Competency Audit
                  </h3>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    Self-Reported vs Demonstrated
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Existing Strengths */}
                  <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-2">
                    <h4 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 uppercase font-mono tracking-wider">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Demonstrated Strengths
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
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
                    <h4 className="text-xs font-bold text-rose-700 dark:text-rose-400 flex items-center gap-1.5 uppercase font-mono tracking-wider">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Critical Knowledge Gaps
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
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
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/[0.06] text-xs text-slate-600 dark:text-slate-400">
                    <strong className="text-slate-800 dark:text-slate-200">Recommended Growth Area: </strong>
                    {areasForImprovement.join(' • ')}
                  </div>
                )}
              </div>
            </div>

            {/* Right 1 Col: Key Milestones */}
            <div className="space-y-6">
              <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#151c28] border border-slate-200 dark:border-white/[0.08] shadow-xs space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BookmarkCheck className="w-4 h-4 text-blue-500" />
                  Key Career Milestones
                </h3>

                <div className="space-y-3">
                  {(milestones.length ? milestones : [
                    { title: 'Solidify Core Fundamentals', targetDate: 'Month 1', criteria: 'Complete syntax and core language idioms' },
                    { title: 'Solve 150+ Curated DSA Questions', targetDate: 'Month 3', criteria: 'Arrays, Strings, Trees, and Dynamic Programming' },
                    { title: 'Build Full-Stack Production System', targetDate: 'Month 4', criteria: 'De-novo architecture with database and auth' },
                    { title: 'Complete 10+ Technical Mock Interviews', targetDate: 'Month 5', criteria: 'System design and coding rounds' },
                    { title: 'Resume Finalization & Placement Outreach', targetDate: 'Month 6', criteria: 'ATS score > 85 and active referrals' },
                  ]).map((m, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/[0.06] space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          {m.title}
                        </span>
                        <span className="text-[10px] font-mono text-purple-600 dark:text-purple-400 font-semibold">
                          {m.targetWeeks || m.targetDate || `Phase ${idx + 1}`}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {m.criteria || m.description || 'Target milestone for career readiness'}
                      </p>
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
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#151c28] border border-slate-200 dark:border-white/[0.08] shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Award className="w-4 h-4 text-emerald-500" />
                    Required Competencies Matrix
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Prioritized breakdown of technical domains, expected proficiency, and learning activities
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.06]">
                    {['ALL', 'P0', 'P1', 'P2'].map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setSkillFilter(f)}
                        className={cn(
                          'px-2.5 py-1 rounded-lg text-xs font-bold font-mono transition-all cursor-pointer',
                          skillFilter === f
                            ? 'bg-emerald-500 text-slate-950 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        )}
                      >
                        {f === 'ALL' ? 'All Skills' : `${f} Priority`}
                      </button>
                    ))}
                  </div>
                  <div className="hidden sm:flex items-center gap-2 text-[10px] font-mono">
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
                      className="p-4 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/50 dark:bg-[#1c2433] space-y-3"
                    >
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase font-mono tracking-wider flex items-center gap-2">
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
                              className="p-3 rounded-lg bg-white dark:bg-[#151c28] border border-slate-200/80 dark:border-white/[0.06] space-y-1.5 shadow-2xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-900 dark:text-white">
                                  {skill.name || skill.skillName || skill.title}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <span className={cn('text-[10px] font-mono px-1.5 py-0.2 rounded border font-bold', priBadge)}>
                                    {priority}
                                  </span>
                                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                                    Target: {skill.targetProficiency || 'Advanced'}
                                  </span>
                                </div>
                              </div>

                              {activity && (
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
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
            <div className="p-4 rounded-2xl bg-white dark:bg-[#151c28] border border-slate-200 dark:border-white/[0.08] shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold text-xs">
                  {phases.length}
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    Sequential Engineering Milestones
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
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
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/[0.08] text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
                >
                  Expand All
                </button>
                <button
                  type="button"
                  onClick={() => setExpandedPhases({})}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/[0.08] text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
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
                  className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#151c28] shadow-xs overflow-hidden transition-all"
                >
                  {/* Phase Header */}
                  <div
                    onClick={() => togglePhase(pIdx)}
                    className="p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer select-none hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-mono font-bold text-xs flex-shrink-0">
                        P{pIdx + 1}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                            {phase.title}
                          </h4>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/[0.06] text-purple-600 dark:text-purple-400 font-semibold border border-slate-200/80 dark:border-white/[0.06]">
                            {phase.duration || '4 Weeks'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                          {phase.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="text-xs font-mono text-slate-400 hidden sm:inline">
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
                    <div className="p-4 sm:p-5 pt-0 border-t border-slate-100 dark:border-white/[0.04] space-y-4">
                      {/* Objectives */}
                      {learningObjectives.length > 0 && (
                        <div className="space-y-1.5 pt-3">
                          <h5 className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                            Learning Objectives:
                          </h5>
                          <div className="flex flex-wrap gap-1.5">
                            {learningObjectives.map((obj, i) => (
                              <span
                                key={i}
                                className="px-2.5 py-1 rounded-lg text-xs bg-slate-100 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/[0.06] text-slate-700 dark:text-slate-300"
                              >
                                {obj}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Interactive Task Checklist */}
                      <div className="space-y-2">
                        <h5 className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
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
                                    : 'bg-slate-50 dark:bg-white/[0.02] border-slate-200/80 dark:border-white/[0.06] text-slate-800 dark:text-slate-200 hover:border-emerald-500/40'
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
            {/* View Mode Switcher */}
            <div className="p-3.5 rounded-2xl bg-white dark:bg-[#151c28] border border-slate-200 dark:border-white/[0.08] shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-purple-500" />
                  Flowchart Architecture View:
                </span>
              </div>
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => setFlowchartViewMode('deep')}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer',
                    flowchartViewMode === 'deep'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  Deep Multi-Phase Architecture
                </button>
                <button
                  type="button"
                  onClick={() => setFlowchartViewMode('compact')}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer',
                    flowchartViewMode === 'compact'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  Streamlined Milestone Flow
                </button>
              </div>
            </div>

            <MermaidRenderer
              chartCode={flowchartViewMode === 'deep' ? mermaidDiagram : compactMermaid}
              title={`Visual Architecture: ${overview.careerTitle || 'Career Trajectory'}`}
              minimal={false}
            />
          </div>
        )}

        {/* TAB 5: PROJECT PORTFOLIO */}
        {activePlanTab === 'projects' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in duration-150">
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
                  className="p-5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#151c28] shadow-xs flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn('text-[10px] font-mono px-2 py-0.5 rounded border font-bold', diffBadge)}>
                        {proj.difficulty || 'Intermediate'}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {proj.estimatedDuration || '3 Weeks'}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {proj.projectName || proj.name || 'Core Engineering Project'}
                    </h4>

                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                      {proj.description}
                    </p>

                    {/* Features to Implement if present */}
                    {toArray(proj.featuresToImplement).length > 0 && (
                      <div className="space-y-1 pt-1">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">Key Deliverables:</span>
                        <ul className="space-y-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                          {toArray(proj.featuresToImplement).slice(0, 3).map((feat, fIdx) => (
                            <li key={fIdx} className="flex items-start gap-1.5">
                              <span className="text-emerald-500 font-bold">•</span>
                              <span className="line-clamp-1">{feat}</span>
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
                            className="px-2 py-0.5 rounded bg-slate-100 dark:bg-white/[0.04] text-[10px] font-mono text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.06]"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400">Portfolio Value</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                      {proj.portfolioValue || 'High Impact'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 6: DSA & CODING PREPARATION */}
        {activePlanTab === 'dsa' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#151c28] border border-slate-200 dark:border-white/[0.08] shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-emerald-500" />
                    Data Structures & Problem-Solving Track
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Targeted practice regimen calibrated for product engineering coding rounds
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 text-xs font-mono font-bold">
                    Target: {dsaPrep.dailyPracticeTarget || dsaPrep.dailyPracticeTargets || '2-3 problems/day'}
                  </span>
                </div>
              </div>

              {/* Recommended Topics Order */}
              {dsaImportantTopics.length > 0 && (
                <div className="space-y-2 pt-2">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase font-mono tracking-wider">
                    Recommended Sequence of Domains:
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {dsaImportantTopics.map((topic, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/[0.06] flex items-center gap-2.5 text-xs text-slate-800 dark:text-slate-200"
                      >
                        <span className="w-5 h-5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono font-bold flex items-center justify-center text-[10px]">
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
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/[0.06] space-y-1 text-xs">
                  <strong className="text-slate-900 dark:text-white font-bold">Execution Strategy:</strong>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {dsaPrep.technicalInterviewPrep}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 7: INTERVIEW PREPARATION */}
        {activePlanTab === 'interview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in duration-150">
            {/* Technical Subjects */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#151c28] border border-slate-200 dark:border-white/[0.08] shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-500" />
                Frequently Assessed Core Subjects
              </h3>
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {interviewSubjects.map((subj, idx) => (
                  <li key={idx} className="flex items-start gap-2 p-2 rounded-lg bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-blue-500 font-bold">•</span>
                    <span>{subj}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Behavioral & STAR Guide */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#151c28] border border-slate-200 dark:border-white/[0.08] shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-purple-500" />
                Behavioral & HR Interview Mastery
              </h3>
              <div className="p-3.5 rounded-xl bg-purple-500/5 border border-purple-500/20 text-xs text-purple-800 dark:text-purple-300 leading-relaxed space-y-1">
                <strong className="font-bold">STAR Framework Blueprint:</strong>
                <p>
                  Structure every behavioral story using Situation, Task, Action, and Result with quantifiable metrics.
                </p>
              </div>

              <div className="space-y-2 pt-1 text-xs">
                {behavioralQuestions.map((q, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/[0.06]">
                    <span className="text-slate-800 dark:text-slate-200 font-medium">"{q}"</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 8: WEEKLY SCHEDULE */}
        {activePlanTab === 'schedule' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#151c28] border border-slate-200 dark:border-white/[0.08] shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-emerald-500" />
                  Structured Daily & Weekly Routine
                </h3>
                {schedule.practiceTimeAllocation && (
                  <span className="text-xs font-mono px-3 py-1 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 font-bold">
                    {schedule.practiceTimeAllocation}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/[0.06] space-y-3">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase font-mono tracking-wider flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-blue-500" />
                    Daily Time Allocation
                  </h4>
                  {Array.isArray(schedule.dailySchedule) ? (
                    <div className="space-y-2.5">
                      {schedule.dailySchedule.map((slot, sIdx) => (
                        <div
                          key={sIdx}
                          className="p-3 rounded-lg bg-white dark:bg-[#151c28] border border-slate-200/80 dark:border-white/[0.06] space-y-1 shadow-2xs"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-900 dark:text-white">{slot.activity || slot.title}</span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold">
                              {slot.timeSlot}
                            </span>
                          </div>
                          {slot.focus && <p className="text-[11px] text-slate-500 dark:text-slate-400">Focus: {slot.focus}</p>}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {schedule.dailySchedule || 'Allocate 60% of daily time to hands-on coding and projects, 30% to DSA problem solving, and 10% to documentation and revision.'}
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/[0.06] space-y-3">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase font-mono tracking-wider flex items-center gap-2">
                    <Target className="w-3.5 h-3.5 text-emerald-500" />
                    Weekly Benchmarks & Goals
                  </h4>
                  {Array.isArray(schedule.weeklyGoals) ? (
                    <ul className="space-y-2">
                      {schedule.weeklyGoals.map((g, gIdx) => (
                        <li key={gIdx} className="flex items-start gap-2 p-2.5 rounded-lg bg-white dark:bg-[#151c28] border border-slate-200/80 dark:border-white/[0.06] text-xs text-slate-700 dark:text-slate-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                          <span>{g}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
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
