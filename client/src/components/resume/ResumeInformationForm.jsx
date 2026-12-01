import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  FileText,
  GraduationCap,
  Briefcase,
  Code2,
  FolderGit2,
  Award,
  Wand2,
  Trophy,
  Globe,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  Copy,
  ExternalLink,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Check,
  Edit3,
  Mail,
  Phone,
  MapPin,
  Eye,
  EyeOff,
  Minus,
  Maximize2,
  AlertCircle,
  Camera,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { useResumeStore } from '../../stores/useResumeStore';
import { requestAiAssistance } from '../../services/resumeAiService';
import { ResumePreviewDocument } from './ResumePreviewDocument';
import { sanitizeResumeData, isPhotoTemplate } from '../../services/resumeService';
import { useResumeForm } from '../../hooks/useResumeForm';
import { cn } from '../../utils/cn';

const STEPS = [
  { id: 1, key: 'personal', title: 'Personal Info', icon: User, desc: 'Contact details & titles' },
  { id: 2, key: 'summary', title: 'Summary', icon: FileText, desc: 'Career bio & objectives' },
  { id: 3, key: 'education', title: 'Education', icon: GraduationCap, desc: 'Degrees & institutions' },
  { id: 4, key: 'experience', title: 'Experience', icon: Briefcase, desc: 'Employment history' },
  { id: 5, key: 'skills', title: 'Skills', icon: Code2, desc: 'Core tech & categories' },
  { id: 6, key: 'projects', title: 'Projects', icon: FolderGit2, desc: 'Portfolio & code' },
  { id: 7, key: 'certifications', title: 'Certifications', icon: Award, desc: 'Verified credentials' },
  { id: 8, key: 'achievements', title: 'Achievements', icon: Trophy, desc: 'Awards & milestones' },
  { id: 9, key: 'languages', title: 'Languages', icon: Globe, desc: 'Languages & proficiency' },
  { id: 10, key: 'review', title: 'Final Review', icon: CheckSquare, desc: 'Review & live edit' },
];

const inputClassName =
  'w-full bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/[0.09] hover:border-slate-300 dark:hover:border-white/[0.18] focus:border-indigo-500 dark:focus:border-indigo-400 focus:bg-white dark:focus:bg-[#0B0F19] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 rounded-lg h-9 px-3 text-xs sm:text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400/80 transition-colors font-medium';

const textareaClassName =
  'w-full bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/[0.09] hover:border-slate-300 dark:hover:border-white/[0.18] focus:border-indigo-500 dark:focus:border-indigo-400 focus:bg-white dark:focus:bg-[#0B0F19] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 rounded-lg p-3 text-xs sm:text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400/80 transition-colors font-medium resize-none leading-relaxed';

const labelClassName =
  'text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5';

const PROFICIENCY_OPTIONS = ['Native', 'Fluent', 'Advanced', 'Intermediate', 'Beginner'];

const DEFAULT_SKILL_CATEGORIES = [
  'Programming Languages',
  'Frameworks & Libraries',
  'Databases & Storage',
  'Developer Tools',
  'Technologies & Cloud',
  'Soft Skills',
];

const SUMMARY_EXAMPLES = [
  'Results-driven Software Engineer with strong foundations in distributed architectures, scalable React frontends, and API performance optimization. Passionate about engineering clean, maintainable systems that accelerate business velocity.',
  'Proactive Full-Stack Developer experienced in building modern web applications with React, TypeScript, Node.js, and Cloud Firestore. Committed to test-driven design, high code coverage, and intuitive user experiences.',
  'Detail-oriented Computer Science graduate with hands-on project experience in full-stack web platforms and cloud-native backends. Proven ability to quickly master new frameworks and deliver production-ready features.',
];

const ACHIEVEMENT_STARTERS = [
  {
    iconType: 'trophy',
    label: 'Hackathon Win / Podium',
    title: '1st Place Winner - National Hackathon',
    issuer: 'Smart India Hackathon / Devpost',
    date: '2025',
    description: 'Developed an AI-driven triage system competing against 150+ university teams.',
  },
  {
    iconType: 'code',
    label: 'Competitive Coding Rank',
    title: 'LeetCode Knight (2050+ Rating)',
    issuer: 'LeetCode / Codeforces',
    date: '2025',
    description: 'Ranked in top 2.5% globally with 600+ algorithmic problems solved in C++ & Python.',
  },
  {
    iconType: 'grad',
    label: 'Academic Merit & Scholarship',
    title: 'Dean’s Honor List / Merit Scholar',
    issuer: 'University Academic Council',
    date: '2024 - 2025',
    description: 'Awarded for maintaining top 5% cumulative GPA in Computer Science department.',
  },
  {
    iconType: 'award',
    label: 'Open Source / Community Lead',
    title: 'Open Source Contributor & GDG Lead',
    issuer: 'Google Developer Groups (GDG)',
    date: '2025',
    description: 'Organized technical workshops for 300+ students and contributed to public repositories.',
  },
];

const CERTIFICATION_STARTERS = [
  {
    name: 'AWS Certified Solutions Architect - Associate',
    issuer: 'Amazon Web Services (AWS)',
    issueDate: '2025',
    credentialUrl: 'https://aws.amazon.com/verification',
  },
  {
    name: 'Meta Front-End Developer Professional Certificate',
    issuer: 'Meta / Coursera',
    issueDate: '2025',
    credentialUrl: 'https://coursera.org/verify/professional-cert',
  },
  {
    name: 'Google Cloud Associate Cloud Engineer',
    issuer: 'Google Cloud Platform',
    issueDate: '2025',
    credentialUrl: 'https://google.accredible.com',
  },
  {
    name: 'HashiCorp Certified: Terraform Associate',
    issuer: 'HashiCorp',
    issueDate: '2024',
    credentialUrl: 'https://www.credly.com/org/hashicorp',
  },
];

const PROJECT_STARTERS = [
  {
    title: 'Full-Stack E-Commerce & Analytics Platform',
    duration: '2025',
    technologies: ['React', 'Node.js', 'PostgreSQL', 'TailwindCSS'],
    github: 'https://github.com/username/ecommerce-platform',
    liveDemo: 'https://demo-app.example.com',
    description: 'Architected high-throughput checkout engine handling 500+ requests/sec with Redis caching and real-time order tracking.',
  },
  {
    title: 'AI Document Intelligence & Semantic Search',
    duration: '2025',
    technologies: ['Python', 'FastAPI', 'LangChain', 'ChromaDB'],
    github: 'https://github.com/username/ai-doc-search',
    liveDemo: '',
    description: 'Built vector-based retrieval platform with OpenAI embeddings, reducing research query lookup latency by 65%.',
  },
  {
    title: 'Distributed Real-Time Collaboration Canvas',
    duration: '2024 - 2025',
    technologies: ['TypeScript', 'WebSocket', 'Next.js', 'Docker'],
    github: 'https://github.com/username/canvas-collab',
    liveDemo: 'https://canvas.example.com',
    description: 'Engineered peer-to-peer live state synchronization with CRDTs supporting 50+ concurrent active editors with sub-50ms latency.',
  },
];

const renderStarterIcon = (type) => {
  switch (type) {
    case 'trophy':
      return <Trophy className="w-4 h-4" />;
    case 'code':
      return <Code2 className="w-4 h-4" />;
    case 'grad':
      return <GraduationCap className="w-4 h-4" />;
    case 'award':
      return <Award className="w-4 h-4" />;
    default:
      return <Award className="w-4 h-4" />;
  }
};

export const ResumeInformationForm = () => {
  const navigate = useNavigate();
  const {
    resume,
    updatePersonal,
    updateSummary,
    addEducation,
    updateEducation,
    deleteEducation,
    addExperience,
    updateExperience,
    deleteExperience,
    addExperienceBullet,
    updateExperienceBullet,
    deleteExperienceBullet,
    addSkillCategory,
    addSkillToCategory,
    removeSkillFromCategory,
    addProject,
    updateProject,
    deleteProject,
    addCertification,
    updateCertification,
    deleteCertification,
    addAchievement,
    updateAchievement,
    deleteAchievement,
    addLanguage,
    updateLanguage,
    deleteLanguage,
    saveNow,
    saveStatus,
    setViewMode,
    clearDummyData,
    editorStyle = 'smooth',
  } = useResumeStore();

  const isRetro = editorStyle === 'retro';

  const {
    currentStep,
    setCurrentStep,
    isFresher,
    setIsFresher,
    skipProjects,
    setSkipProjects,
    validationError,
    setValidationError,
    atsScore,
    progressPercent,
    completedCount,
    checkStepValidity,
  } = useResumeForm(resume, 10);

  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState('');
  const [skillInput, setSkillInput] = useState({});
  const [saveToast, setSaveToast] = useState(false);
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [previewZoom, setPreviewZoom] = useState(0.55);
  const [mobileTab, setMobileTab] = useState('form'); // 'form' | 'preview'

  const personal = resume.personal || {};
  const education = resume.education || [];
  const experience = resume.experience || [];
  const skills = resume.skills || [];
  const projects = resume.projects || [];
  const certifications = resume.certifications || [];
  const achievements = resume.achievements || [];
  const languages = resume.languages || [];
  const summary = resume.summary || '';
  const design = resume.design || {};
  const currentTemplate = design.template || 'ats';
  const isCurrentPhotoTemplate = isPhotoTemplate(currentTemplate);

  // Purge any lingering dummy information on form entry so user has clean fields
  useEffect(() => {
    if (resume) {
      const sanitized = sanitizeResumeData(resume);
      const isDifferent =
        Boolean(resume.isRoleStarter) ||
        sanitized.summary !== resume.summary ||
        (sanitized.experience || []).length !== (resume.experience || []).length ||
        (sanitized.education || []).length !== (resume.education || []).length ||
        (sanitized.certifications || []).length !== (resume.certifications || []).length ||
        (sanitized.achievements || []).length !== (resume.achievements || []).length ||
        (sanitized.projects || []).length !== (resume.projects || []).length ||
        sanitized.personal?.fullName !== resume.personal?.fullName ||
        sanitized.personal?.email !== resume.personal?.email ||
        sanitized.personal?.phone !== resume.personal?.phone ||
        sanitized.personal?.headline !== resume.personal?.headline ||
        sanitized.personal?.location !== resume.personal?.location;

      if (isDifferent) {
        useResumeStore.setState({ resume: { ...sanitized, isRoleStarter: false } });
      }
    }
  }, []);

  const handleManualSave = async () => {
    if (saveNow) {
      await saveNow();
    }
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2500);
  };

  const handleNext = () => {
    setValidationError(null);
    if (currentStep < 10) {
      setCurrentStep((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      if (saveNow) saveNow();
      setViewMode('editor');
      navigate('/app/career/resume-builder/edit');
    }
  };

  const handlePrev = () => {
    setValidationError(null);
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleStepClick = (stepId) => {
    setValidationError(null);
    setCurrentStep(stepId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAiImproveSummary = async () => {
    setIsAiLoading(true);
    setAiSuggestion('');
    try {
      const res = await requestAiAssistance({
        actionType: 'improve-summary',
        currentText: summary,
        context: {
          role: personal.headline || 'Software Engineer',
          skills,
          education,
        },
      });
      if (res?.improvedText) {
        setAiSuggestion(res.improvedText);
      }
    } catch (e) {
      console.warn('AI assist failed:', e);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleAddSkillChip = (catId) => {
    const text = (skillInput[catId] || '').trim();
    if (!text) return;
    addSkillToCategory(catId, text);
    setSkillInput((prev) => ({ ...prev, [catId]: '' }));
  };

  return (
    <div className="w-full max-w-7xl mx-auto py-4 px-3 sm:px-6 space-y-6">
      {/* Top Header & Global Action Bar - Compact & Streamlined */}
      <Card variant={isRetro ? 'retro' : 'default'} className="p-3 sm:px-4 sm:py-3 space-y-2.5">
        {/* Row 1: Navigation & Actions Bar (All on 1 compact line) */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Button
              type="button"
              variant={isRetro ? 'retro' : 'secondary'}
              size="xs"
              className="h-7 px-2.5 text-[11px] font-medium"
              onClick={() => {
                setViewMode('templates');
                navigate('/app/career/resume-builder/templates');
              }}
              leftIcon={<ArrowLeft className="w-3 h-3 text-slate-400" />}
            >
              Templates
            </Button>

            <span className={cn(
              "inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5",
              isRetro
                ? "border border-slate-900 bg-amber-200 text-slate-950 font-mono"
                : "text-indigo-600 dark:text-indigo-300 bg-indigo-50/80 dark:bg-indigo-500/10 rounded-md border border-indigo-200/60 dark:border-indigo-500/20"
            )}>
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
              Section {currentStep}/10
            </span>

            <span className={cn(
              "inline-flex items-center gap-1 text-[11px] px-2 py-0.5",
              isRetro
                ? "border border-slate-900 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                : "text-slate-600 dark:text-slate-300 bg-slate-100/70 dark:bg-white/[0.04] rounded-md border border-slate-200/60 dark:border-white/[0.06]"
            )}>
              <span className="text-slate-400">Template:</span>
              <strong className="text-slate-900 dark:text-white capitalize">{design.template || 'Stockholm'}</strong>
            </span>
          </div>

          {/* Quick Actions Toolbar */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Live ATS Readiness Score */}
            <div className={cn(
              "inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold",
              isRetro
                ? "border border-slate-900 bg-emerald-200 text-slate-950 font-mono"
                : "rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-300"
            )}>
              <ShieldCheck className="w-3 h-3 text-emerald-500" />
              <span className="font-mono">{atsScore}% ATS</span>
            </div>

            {/* Real-Time Preview Toggle */}
            <Button
              type="button"
              variant={showLivePreview ? (isRetro ? 'retro-indigo' : 'primary') : (isRetro ? 'retro' : 'secondary')}
              size="xs"
              className="h-7 px-2 text-[11px]"
              onClick={() => setShowLivePreview(!showLivePreview)}
              leftIcon={showLivePreview ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 text-slate-400" />}
            >
              <span>Preview</span>
              <span className={cn(
                "text-[9px] font-bold px-1 py-0.2 rounded font-mono ml-1",
                showLivePreview ? "bg-white/20 text-white" : "bg-slate-200/70 dark:bg-white/10 text-slate-600 dark:text-slate-300"
              )}>
                {showLivePreview ? 'ON' : 'OFF'}
              </span>
            </Button>

            {/* Clear Sample Data / Start Fresh */}
            <Button
              type="button"
              variant={isRetro ? 'retro' : 'secondary'}
              size="xs"
              className="h-7 px-2 text-[11px]"
              onClick={() => {
                if (clearDummyData) clearDummyData();
              }}
              leftIcon={<RotateCcw className="w-3 h-3 text-slate-400" />}
              title="Clear form and start with a clean blank slate"
            >
              <span>Clear</span>
            </Button>

            {/* Save Progress Button */}
            <Button
              type="button"
              variant={saveToast ? (isRetro ? 'retro-emerald' : 'emerald') : (isRetro ? 'retro' : 'primary')}
              size="xs"
              className="h-7 px-2.5 text-[11px] font-semibold"
              onClick={handleManualSave}
              leftIcon={saveToast ? <Check className="w-3 h-3" /> : <Save className="w-3 h-3" />}
            >
              <span>{saveToast ? 'Saved' : 'Save'}</span>
            </Button>
          </div>
        </div>

        {/* Row 2: Compact Section Title + Inline Progress Bar */}
        <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-100 dark:border-white/[0.04]">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight truncate flex items-center gap-2">
              <span>{STEPS[currentStep - 1]?.title || 'Personal Info'}</span>
              <span className="text-[11px] font-normal text-slate-400 dark:text-slate-500 hidden sm:inline truncate">
                • {STEPS[currentStep - 1]?.desc || 'Fill your information'}
              </span>
            </h1>
          </div>

          {/* Integrated Real-Time Completion Meter */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-mono font-bold text-slate-900 dark:text-white">
              {progressPercent}%
            </span>
            <span className="text-[10px] text-slate-400 font-medium">
              ({completedCount}/9)
            </span>
            <div className="w-16 sm:w-24 h-1.5 rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Mobile / Tablet Horizontal Step Navigation Rail (Visible on < lg screens) */}
      <div className="lg:hidden w-full -mt-2">
        <div className="flex items-center justify-between px-1 mb-2 text-xs">
          <span className={cn(
            "text-[11px] font-bold uppercase tracking-wider truncate mr-2",
            isRetro ? "font-mono text-slate-900 dark:text-white" : "text-slate-500 dark:text-slate-400"
          )}>
            Step {currentStep} of 10: <span className="text-slate-900 dark:text-white font-semibold">{STEPS.find((s) => s.id === currentStep)?.title}</span>
          </span>
          <span className={cn(
            "text-[10px] font-mono font-bold px-2 py-0.5 shrink-0",
            isRetro
              ? "border border-slate-900 bg-amber-200 text-slate-950 shadow-[1px_1px_0px_0px_#0f172a]"
              : "rounded-full bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-200/50 dark:border-indigo-500/20"
          )}>
            {completedCount}/10 Done
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 px-0.5 scroll-smooth">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const isActive = currentStep === s.id;
            const isCompleted = checkStepValidity(s.id).valid && s.id < 10;

            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleStepClick(s.id)}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs whitespace-nowrap flex-shrink-0 transition-all cursor-pointer',
                  isRetro
                    ? isActive
                      ? 'border-2 border-slate-900 bg-amber-300 text-slate-950 font-bold font-mono shadow-[2px_2px_0px_0px_#0f172a]'
                      : 'border border-slate-900/60 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-mono'
                    : isActive
                      ? 'bg-indigo-600 text-white font-bold shadow-xs border border-indigo-500'
                      : 'bg-white dark:bg-[#0C101A] border border-slate-200/90 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/[0.04]'
                )}
              >
                <Icon className={cn('w-3.5 h-3.5 flex-shrink-0', isActive ? 'text-white' : 'text-slate-400')} />
                <span>{s.id}. {s.title}</span>
                {isCompleted && (
                  <CheckCircle2 className={cn('w-3 h-3 flex-shrink-0', isActive ? 'text-emerald-200' : 'text-emerald-500')} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Left Step Navigation + Center Form + Right Sticky Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Step Navigation Panel (Visible on lg+ screens) */}
        <Card
          variant={isRetro ? 'retro' : 'default'}
          className={cn(
            "hidden lg:block p-3 sm:p-4 shadow-xs sticky top-4 space-y-1.5",
            showLivePreview ? "lg:col-span-3 xl:col-span-2" : "lg:col-span-3 xl:col-span-3"
          )}
        >
          <div className="px-2.5 py-2 mb-1 flex items-center justify-between border-b border-slate-100 dark:border-white/[0.06]">
            <span className={cn(
              "text-[11px] font-bold uppercase tracking-wider",
              isRetro ? "font-mono text-slate-900 dark:text-white" : "text-slate-400"
            )}>
              Navigation Steps
            </span>
            <span className={cn(
              "text-[10px] font-mono font-bold px-2 py-0.5",
              isRetro
                ? "border border-slate-900 bg-amber-200 text-slate-950 shadow-[1px_1px_0px_0px_#0f172a]"
                : "rounded-full bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-200/50 dark:border-indigo-500/20"
            )}>
              {completedCount}/10 Done
            </span>
          </div>
          {STEPS.map((s) => {
            const Icon = s.icon;
            const isActive = currentStep === s.id;
            const isCompleted = checkStepValidity(s.id).valid && s.id < 10;

            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleStepClick(s.id)}
                className={cn(
                  'w-full flex items-center justify-between p-2.5 text-left text-xs transition-all group relative cursor-pointer',
                  isRetro ? 'rounded-none border-2' : 'rounded-lg border',
                  isActive
                    ? isRetro
                      ? 'border-slate-900 bg-amber-300 text-slate-950 font-bold shadow-[2px_2px_0px_0px_#0f172a]'
                      : 'bg-indigo-50/90 dark:bg-indigo-500/15 border-indigo-200/90 dark:border-indigo-500/30 text-indigo-950 dark:text-indigo-200 font-bold shadow-2xs'
                    : isRetro
                      ? 'border-transparent hover:border-slate-900/40 text-slate-700 dark:text-slate-300 font-medium'
                      : 'border-transparent hover:bg-slate-50 dark:hover:bg-white/[0.03] text-slate-700 dark:text-slate-300 font-medium'
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={cn(
                      'w-7 h-7 flex items-center justify-center flex-shrink-0 transition-colors shadow-2xs',
                      isRetro ? 'rounded-none border border-slate-900' : 'rounded-md',
                      isActive
                        ? isRetro
                          ? 'bg-slate-950 text-white'
                          : 'bg-indigo-600 text-white'
                        : isRetro
                          ? 'bg-amber-100 text-slate-900'
                          : 'bg-slate-100 dark:bg-white/[0.05] text-slate-500 dark:text-slate-400 border border-slate-200/70 dark:border-white/[0.06]'
                    )}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className={cn(
                        "text-[10px] font-mono font-semibold",
                        isRetro ? "text-slate-700 dark:text-slate-300" : "text-slate-400"
                      )}>
                        {String(s.id).padStart(2, '0')}.
                      </span>
                      <p className={cn("truncate leading-tight font-semibold", isRetro && "font-mono uppercase text-[11px]")}>{s.title}</p>
                    </div>
                    <p className={cn("text-[10px] truncate font-normal leading-tight mt-0.5", isRetro ? "font-mono text-slate-500" : "text-slate-400")}>
                      {s.desc}
                    </p>
                  </div>
                </div>

                {isCompleted ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                ) : null}
              </button>
            );
          })}
        </Card>

        {/* Center Active Form Section */}
        <Card
          variant={isRetro ? 'retro' : 'default'}
          className={cn(
            "p-4 sm:p-7 shadow-xs space-y-6",
            showLivePreview ? "lg:col-span-5 xl:col-span-5" : "lg:col-span-9 xl:col-span-9"
          )}
        >
          {/* STEP 1: PERSONAL INFORMATION */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Personal Information
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Recruiters will use these details to contact and identify you.
                </p>
              </div>

              {/* Profile Photo - Compact option (Only shown when selected template supports photos) */}
              {isCurrentPhotoTemplate && (
                <div
                  className={cn(
                    "p-2 sm:p-2.5 flex items-center justify-between gap-3 transition-all",
                    isRetro
                      ? "border-2 border-slate-900 dark:border-white shadow-[2px_2px_0px_0px_#0f172a] dark:shadow-[2px_2px_0px_0px_#ffffff] rounded-none bg-amber-50/20 dark:bg-slate-900"
                      : "rounded-xl bg-slate-50/90 dark:bg-[#121827] border border-slate-200/90 dark:border-white/[0.1] shadow-2xs"
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative shrink-0">
                      {personal.photo ? (
                        <img
                          src={personal.photo}
                          alt="Photo"
                          className={cn(
                            "w-8 h-8 object-cover",
                            isRetro
                              ? "border-2 border-slate-900 dark:border-white rounded-none"
                              : "rounded-lg ring-1 ring-indigo-500/30 shadow-2xs"
                          )}
                        />
                      ) : (
                        <div
                          className={cn(
                            "w-8 h-8 flex items-center justify-center text-slate-400 dark:text-slate-500",
                            isRetro
                              ? "border-2 border-dashed border-slate-900 dark:border-white rounded-none bg-amber-50/30"
                              : "rounded-lg bg-slate-200/70 dark:bg-white/[0.06] border border-dashed border-slate-300 dark:border-white/15"
                          )}
                        >
                          <User className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={cn(
                            "text-xs font-semibold text-slate-900 dark:text-white",
                            isRetro && "font-mono uppercase font-bold text-[11px]"
                          )}
                        >
                          Profile Photo
                        </span>
                        <span
                          className={cn(
                            "text-[9px] font-semibold px-1.5 py-0.5 capitalize",
                            isRetro
                              ? "border border-slate-900 bg-amber-200 text-slate-950 font-mono shadow-[1px_1px_0px_0px_#0f172a]"
                              : "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 rounded border border-emerald-500/20 font-medium"
                          )}
                        >
                          Photo template: {currentTemplate}
                        </span>
                      </div>
                      <p className={cn("text-[10px] text-slate-400 truncate", isRetro && "font-mono text-[9px]")}>
                        JPG / PNG &lt; 3MB • Auto-formatted for template
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <label
                      className={cn(
                        "inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold cursor-pointer select-none transition-all",
                        isRetro
                          ? "border-2 border-slate-900 dark:border-white bg-indigo-500 hover:bg-indigo-400 text-white font-mono shadow-[2px_2px_0px_0px_#0f172a]"
                          : "rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-2xs active:scale-95"
                      )}
                    >
                      <Camera className="w-3 h-3" />
                      <span>{personal.photo ? 'Change' : 'Add Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > 3 * 1024 * 1024) {
                            alert('Photo must be under 3MB');
                            return;
                          }
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            if (event.target?.result) {
                              updatePersonal('photo', event.target.result);
                            }
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                    </label>
                    {personal.photo && (
                      <Button
                        type="button"
                        size="xs"
                        variant={isRetro ? 'retro' : 'ghost'}
                        onClick={() => updatePersonal('photo', '')}
                        className={cn(
                          "text-rose-500 hover:text-rose-600 dark:text-rose-400",
                          !isRetro && "hover:bg-rose-50 dark:hover:bg-rose-500/10"
                        )}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    First Name *
                  </label>
                  <input
                    type="text"
                    value={personal.firstName || personal.fullName?.split(' ')[0] || ''}
                    onChange={(e) => {
                      const first = e.target.value;
                      const last = personal.lastName || personal.fullName?.split(' ').slice(1).join(' ') || '';
                      updatePersonal('firstName', first);
                      updatePersonal('fullName', `${first} ${last}`.trim());
                    }}
                    placeholder="e.g. John"
                    className="w-full bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    value={personal.lastName || personal.fullName?.split(' ').slice(1).join(' ') || ''}
                    onChange={(e) => {
                      const last = e.target.value;
                      const first = personal.firstName || personal.fullName?.split(' ')[0] || '';
                      updatePersonal('lastName', last);
                      updatePersonal('fullName', `${first} ${last}`.trim());
                    }}
                    placeholder="e.g. Doe"
                    className="w-full bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Professional Title / Target Role *
                  </label>
                  <input
                    type="text"
                    value={personal.headline || ''}
                    onChange={(e) => updatePersonal('headline', e.target.value)}
                    placeholder="e.g. Full-Stack Software Engineer"
                    className="w-full bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    value={personal.email || ''}
                    onChange={(e) => updatePersonal('email', e.target.value)}
                    placeholder="john.doe@example.com"
                    className="w-full bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={personal.phone || ''}
                    onChange={(e) => updatePersonal('phone', e.target.value)}
                    placeholder="e.g. +1 (234) 567-8901"
                    className="w-full bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    City, State, Country
                  </label>
                  <input
                    type="text"
                    value={personal.location || ''}
                    onChange={(e) => updatePersonal('location', e.target.value)}
                    placeholder="e.g. San Francisco, CA or City, Country"
                    className="w-full bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    LinkedIn URL
                  </label>
                  <input
                    type="url"
                    value={personal.linkedin || ''}
                    onChange={(e) => updatePersonal('linkedin', e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                    className="w-full bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    GitHub URL
                  </label>
                  <input
                    type="url"
                    value={personal.github || ''}
                    onChange={(e) => updatePersonal('github', e.target.value)}
                    placeholder="https://github.com/username"
                    className="w-full bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Portfolio / Website URL
                  </label>
                  <input
                    type="url"
                    value={personal.portfolio || personal.website || ''}
                    onChange={(e) => {
                      updatePersonal('portfolio', e.target.value);
                      updatePersonal('website', e.target.value);
                    }}
                    placeholder="https://yourportfolio.dev"
                    className="w-full bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: PROFESSIONAL SUMMARY */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Professional Summary
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Write 2–4 concise sentences highlighting your skills, achievements, and career focus.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAiImproveSummary}
                  disabled={isAiLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border border-indigo-200/80 dark:border-indigo-500/30 text-xs font-semibold transition-all cursor-pointer shadow-2xs"
                >
                  <Wand2 className="w-3.5 h-3.5 text-indigo-500" />
                  <span>{isAiLoading ? 'Analyzing...' : 'Enhance Phrasing'}</span>
                </button>
              </div>

              <div className="space-y-2">
                <textarea
                  rows={5}
                  value={summary}
                  onChange={(e) => updateSummary(e.target.value)}
                  placeholder="e.g. Results-oriented software engineer with 2+ years of experience architecting distributed microservices..."
                  className="w-full bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] rounded-xl p-3.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors resize-none leading-relaxed"
                />
                <div className="flex justify-between items-center text-[11px] text-slate-400">
                  <span>Aim for 200–400 characters for optimal ATS parsing.</span>
                  <span className="font-mono">{summary.length} characters</span>
                </div>
              </div>

              {/* Phrasing Suggestion Box */}
              {aiSuggestion && (
                <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-500/5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-700 dark:text-indigo-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500" /> Suggested Phrasing
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        updateSummary(aiSuggestion);
                        setAiSuggestion('');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[10px] font-bold shadow-xs hover:bg-indigo-500 cursor-pointer"
                    >
                      Apply Suggestion
                    </button>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
                    {aiSuggestion}
                  </p>
                </div>
              )}

              {/* Example Summaries */}
              <div className="space-y-2 pt-2">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Or select a verified sample summary:
                </p>
                <div className="space-y-2">
                  {SUMMARY_EXAMPLES.map((ex, idx) => (
                    <div
                      key={idx}
                      onClick={() => updateSummary(ex)}
                      className="p-3 rounded-xl border border-slate-200/70 dark:border-white/[0.06] bg-slate-50/50 dark:bg-white/[0.02] hover:border-indigo-500/40 hover:bg-indigo-50/30 dark:hover:bg-indigo-500/5 transition-all cursor-pointer text-xs text-slate-600 dark:text-slate-400"
                    >
                      "{ex}"
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: EDUCATION */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Education
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Add your university, degrees, coursework, and academic accomplishments.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => addEducation({ institution: '', degree: '', fieldOfStudy: '', startDate: '', endDate: '', score: '' })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Education</span>
                </button>
              </div>

              <div className="space-y-4">
                {education.map((edu, idx) => (
                  <div
                    key={edu.id || idx}
                    className="p-4 rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-slate-50/70 dark:bg-white/[0.02] space-y-3 relative"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200/60 dark:border-white/[0.06]">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        Education #{idx + 1}: {edu.institution || 'Untitled College'}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteEducation(edu.id)}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1 sm:col-span-2">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          College / University *
                        </label>
                        <input
                          type="text"
                          value={edu.institution || ''}
                          onChange={(e) => updateEducation(edu.id, { institution: e.target.value })}
                          placeholder="e.g. Stanford University / National Institute of Technology"
                          className="w-full bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          Degree *
                        </label>
                        <input
                          type="text"
                          value={edu.degree || ''}
                          onChange={(e) => updateEducation(edu.id, { degree: e.target.value })}
                          placeholder="e.g. Bachelor of Technology (B.Tech)"
                          className="w-full bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          Field of Study
                        </label>
                        <input
                          type="text"
                          value={edu.fieldOfStudy || ''}
                          onChange={(e) => updateEducation(edu.id, { fieldOfStudy: e.target.value })}
                          placeholder="e.g. Computer Science & Engineering"
                          className="w-full bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          Start Date
                        </label>
                        <input
                          type="text"
                          value={edu.startDate || ''}
                          onChange={(e) => updateEducation(edu.id, { startDate: e.target.value })}
                          placeholder="e.g. 2022"
                          className="w-full bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          End Date (or Expected)
                        </label>
                        <input
                          type="text"
                          value={edu.endDate || ''}
                          onChange={(e) => updateEducation(edu.id, { endDate: e.target.value })}
                          placeholder="e.g. 2026 / Present"
                          className="w-full bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="space-y-1 sm:col-span-2">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          CGPA / Percentage / Honors
                        </label>
                        <input
                          type="text"
                          value={edu.score || ''}
                          onChange={(e) => updateEducation(edu.id, { score: e.target.value })}
                          placeholder="e.g. 8.92 / 10.0 CGPA (Dean's Honor List)"
                          className="w-full bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>
                    </div>
                  </div>
                ))}

                {education.length > 0 && (
                  <button
                    type="button"
                    onClick={() => addEducation({ institution: '', degree: '', fieldOfStudy: '', startDate: '', endDate: '', score: '' })}
                    className="w-full py-3 rounded-xl border border-dashed border-slate-300 dark:border-white/[0.1] hover:border-indigo-500/60 dark:hover:border-indigo-500/40 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Another Education</span>
                  </button>
                )}
              </div>
            </div>
          )}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Work Experience
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Include full-time jobs, internships, freelance, or research roles.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => addExperience({ company: '', position: '', location: '', startDate: '', endDate: '', responsibilities: [''] })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Experience</span>
                </button>
              </div>

              {/* Fresher / Student Option */}
              <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/[0.08]">
                <input
                  type="checkbox"
                  id="fresherCheckbox"
                  checked={isFresher}
                  onChange={(e) => {
                    setIsFresher(e.target.checked);
                    if (e.target.checked) setValidationError(null);
                  }}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <label htmlFor="fresherCheckbox" className="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                  I am a fresher / college student with no corporate work experience yet
                </label>
              </div>

              {experience.length === 0 && !isFresher ? (
                <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-gradient-to-b from-white via-slate-50/50 to-slate-100/40 dark:from-[#0F1420] dark:via-[#0C101A] dark:to-[#080B12] p-6 sm:p-8 space-y-6">
                  {/* Decorative background glow */}
                  <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-indigo-500/10 dark:bg-indigo-500/[0.08] blur-3xl pointer-events-none" />
                  <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-blue-500/10 dark:bg-blue-500/[0.08] blur-3xl pointer-events-none" />

                  {/* Hero empty state */}
                  <div className="text-center max-w-lg mx-auto space-y-3 relative z-10">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-blue-500/10 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400 shadow-lg shadow-indigo-500/10">
                      <Briefcase className="w-7 h-7" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                        Add Professional Experience & Internships
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        Highlight corporate internships, full-time engineering roles, freelance contracts, or academic research positions.
                      </p>
                    </div>

                    <div className="pt-1 flex items-center justify-center gap-3 flex-wrap">
                      <button
                        type="button"
                        onClick={() => addExperience({ company: '', position: '', location: '', startDate: '', endDate: '', responsibilities: [''] })}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white text-xs font-bold shadow-md shadow-indigo-500/20 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Your First Role</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-500/[0.06] border border-indigo-200/60 dark:border-indigo-500/20 flex items-start gap-3">
                    <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-indigo-900 dark:text-indigo-200/90 leading-relaxed">
                      <strong>Fresher / Student?</strong> Check the box above if you don't have corporate experience yet. Your projects and technical skills will be highlighted instead!
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                {experience.map((exp, idx) => (
                  <div
                    key={exp.id || idx}
                    className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-slate-50/50 dark:bg-white/[0.02] hover:border-slate-300 dark:hover:border-white/[0.12] transition-all space-y-4 relative"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200/70 dark:border-white/[0.06]">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/60 dark:border-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-mono text-[11px] font-bold">
                          Role #{idx + 1}
                        </span>
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          {exp.position || 'Untitled Role'} {exp.company && `@ ${exp.company}`}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteExperience(exp.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all cursor-pointer"
                        title="Delete experience"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1">
                        <label className={labelClassName}>
                          Job Title *
                        </label>
                        <input
                          type="text"
                          value={exp.position || ''}
                          onChange={(e) => updateExperience(exp.id, { position: e.target.value })}
                          placeholder="e.g. Software Engineering Intern"
                          className={inputClassName}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className={labelClassName}>
                          Company Name *
                        </label>
                        <input
                          type="text"
                          value={exp.company || ''}
                          onChange={(e) => updateExperience(exp.id, { company: e.target.value })}
                          placeholder="e.g. Razorpay / Microsoft"
                          className={inputClassName}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className={labelClassName}>
                          Location
                        </label>
                        <input
                          type="text"
                          value={exp.location || ''}
                          onChange={(e) => updateExperience(exp.id, { location: e.target.value })}
                          placeholder="e.g. Bengaluru, India (Hybrid)"
                          className={inputClassName}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className={labelClassName}>
                          Employment Type
                        </label>
                        <input
                          type="text"
                          value={exp.employmentType || ''}
                          onChange={(e) => updateExperience(exp.id, { employmentType: e.target.value })}
                          placeholder="e.g. Full-Time, Internship, Contract"
                          className={inputClassName}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className={labelClassName}>
                          Start Date
                        </label>
                        <input
                          type="text"
                          value={exp.startDate || ''}
                          onChange={(e) => updateExperience(exp.id, { startDate: e.target.value })}
                          placeholder="e.g. May 2025"
                          className={inputClassName}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className={labelClassName}>
                          End Date
                        </label>
                        <input
                          type="text"
                          value={exp.currentlyWorking ? 'Present' : exp.endDate || ''}
                          disabled={exp.currentlyWorking}
                          onChange={(e) => updateExperience(exp.id, { endDate: e.target.value })}
                          placeholder="e.g. Aug 2025 / Present"
                          className={cn(inputClassName, exp.currentlyWorking && 'opacity-60')}
                        />
                      </div>

                      <div className="sm:col-span-2 flex items-center gap-2 pt-1">
                        <input
                          type="checkbox"
                          id={`cur-${exp.id}`}
                          checked={Boolean(exp.currentlyWorking)}
                          onChange={(e) => updateExperience(exp.id, { currentlyWorking: e.target.checked })}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <label htmlFor={`cur-${exp.id}`} className="text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                          I am currently working in this role
                        </label>
                      </div>
                    </div>

                    {/* Bullet Points */}
                    <div className="space-y-2.5 pt-3 border-t border-slate-200/70 dark:border-white/[0.06]">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          Responsibilities & Key Accomplishments
                        </label>
                        <button
                          type="button"
                          onClick={() => addExperienceBullet(exp.id, 'Engineered ')}
                          className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 cursor-pointer flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Bullet Point
                        </button>
                      </div>

                      {(exp.responsibilities || []).map((b, bIdx) => (
                        <div key={bIdx} className="flex items-center gap-2">
                          <span className="text-slate-400 text-xs font-mono select-none">•</span>
                          <input
                            type="text"
                            value={b}
                            onChange={(e) => updateExperienceBullet(exp.id, bIdx, e.target.value)}
                            placeholder="e.g. Scaled event pipeline to 50k req/s using Node.js & Kafka, decreasing latency by 34%."
                            className={inputClassName}
                          />
                          <button
                            type="button"
                            onClick={() => deleteExperienceBullet(exp.id, bIdx)}
                            className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                {experience.length > 0 && (
                  <button
                    type="button"
                    onClick={() => addExperience({ company: '', position: '', location: '', startDate: '', endDate: '', responsibilities: [''] })}
                    className="w-full py-3 rounded-xl border border-dashed border-slate-300 dark:border-white/[0.1] hover:border-indigo-500/60 dark:hover:border-indigo-500/40 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Another Role</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

          {/* STEP 5: SKILLS */}
          {currentStep === 5 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Skills by Category
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Organize technical skills into standard recruiter-friendly categories.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => addSkillCategory('New Category')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Category</span>
                </button>
              </div>

              <div className="space-y-4">
                {skills.map((cat) => (
                  <div
                    key={cat.id}
                    className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-slate-50/50 dark:bg-white/[0.02] hover:border-slate-300 dark:hover:border-white/[0.12] transition-all space-y-3.5"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200/60 dark:border-white/[0.06]">
                      <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/60 dark:border-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-mono text-[11px] font-bold">
                        {cat.category}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        {(cat.skills || []).length} {(cat.skills || []).length === 1 ? 'skill' : 'skills'}
                      </span>
                    </div>

                    {/* Skill Tags */}
                    <div className="flex flex-wrap gap-2">
                      {(cat.skills || []).map((s, sIdx) => (
                        <span
                          key={sIdx}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-white/[0.06] text-slate-800 dark:text-slate-200 border border-slate-200/90 dark:border-white/[0.1] shadow-2xs hover:border-indigo-300 transition-colors"
                        >
                          <span>{s}</span>
                          <button
                            type="button"
                            onClick={() => removeSkillFromCategory(cat.id, sIdx)}
                            className="text-slate-400 hover:text-rose-500 cursor-pointer ml-0.5 text-sm leading-none"
                            title="Remove skill"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>

                    {/* Input to add skill */}
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={skillInput[cat.id] || ''}
                        onChange={(e) => setSkillInput((prev) => ({ ...prev, [cat.id]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddSkillChip(cat.id);
                          }
                        }}
                        placeholder={`Type a skill and press Enter (e.g. React.js)`}
                        className="flex-1 bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.15] focus:border-indigo-500 focus:bg-white dark:focus:bg-[#0C101A] focus:outline-none focus:ring-2 focus:ring-indigo-500/15 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 font-medium transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddSkillChip(cat.id)}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs cursor-pointer transition-all"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                ))}

                {skills.length > 0 && (
                  <button
                    type="button"
                    onClick={() => addSkillCategory('New Category')}
                    className="w-full py-3 rounded-xl border border-dashed border-slate-300 dark:border-white/[0.1] hover:border-indigo-500/60 dark:hover:border-indigo-500/40 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Another Category</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STEP 6: PROJECTS */}
          {currentStep === 6 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Projects
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Showcase key applications, system designs, or open-source repositories.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => addProject({ title: '', description: '', technologies: [], github: '', liveDemo: '', duration: '' })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Project</span>
                </button>
              </div>

              {/* Skip Projects Option */}
              <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/[0.08]">
                <input
                  type="checkbox"
                  id="skipProjectsCheckbox"
                  checked={skipProjects}
                  onChange={(e) => {
                    setSkipProjects(e.target.checked);
                    if (e.target.checked) setValidationError(null);
                  }}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <label htmlFor="skipProjectsCheckbox" className="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                  No personal/academic projects to include at this time
                </label>
              </div>

              {projects.length === 0 && !skipProjects ? (
                <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-gradient-to-b from-white via-slate-50/50 to-slate-100/40 dark:from-[#0F1420] dark:via-[#0C101A] dark:to-[#080B12] p-6 sm:p-8 space-y-6">
                  {/* Decorative background glow */}
                  <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-indigo-500/10 dark:bg-indigo-500/[0.08] blur-3xl pointer-events-none" />
                  <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-emerald-500/10 dark:bg-emerald-500/[0.08] blur-3xl pointer-events-none" />

                  {/* Hero empty state */}
                  <div className="text-center max-w-lg mx-auto space-y-3 relative z-10">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-emerald-500/10 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400 shadow-lg shadow-indigo-500/10">
                      <FolderGit2 className="w-7 h-7" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                        Showcase Key Engineering Projects
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        Strong project entries demonstrate architectural thinking, full-stack ability, and problem-solving impact that recruiters directly evaluate.
                      </p>
                    </div>

                    <div className="pt-1 flex items-center justify-center gap-3 flex-wrap">
                      <button
                        type="button"
                        onClick={() => addProject({ title: '', description: '', technologies: [], github: '', liveDemo: '', duration: '' })}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white text-xs font-bold shadow-md shadow-indigo-500/20 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Your First Project</span>
                      </button>
                    </div>
                  </div>

                  {/* 1-Click Starter Cards */}
                  <div className="pt-2 border-t border-slate-200/60 dark:border-white/[0.06] space-y-3 relative z-10">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 font-mono">
                        Quick Project Archetypes:
                      </span>
                      <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
                        Click to pre-fill
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {PROJECT_STARTERS.map((starter, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => addProject({
                            title: starter.title,
                            duration: starter.duration,
                            technologies: [...starter.technologies],
                            github: starter.github,
                            liveDemo: starter.liveDemo,
                            description: starter.description,
                          })}
                          className="flex flex-col justify-between p-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-white/70 dark:bg-white/[0.02] hover:bg-white dark:hover:bg-white/[0.05] hover:border-indigo-500/40 dark:hover:border-indigo-500/30 transition-all text-left group cursor-pointer shadow-2xs space-y-2"
                        >
                          <div className="space-y-1">
                            <div className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                              {starter.title}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                              {starter.description}
                            </div>
                          </div>
                          <div className="flex items-center justify-between pt-1 text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold font-mono">
                            <span>{starter.technologies.slice(0, 2).join(', ')}</span>
                            <span className="flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                              Use <Plus className="w-3 h-3" />
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                {projects.map((proj, idx) => (
                  <div
                    key={proj.id || idx}
                    className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-slate-50/50 dark:bg-white/[0.02] hover:border-slate-300 dark:hover:border-white/[0.12] transition-all space-y-4 relative"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200/70 dark:border-white/[0.06]">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/60 dark:border-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-mono text-[11px] font-bold">
                          Project #{idx + 1}
                        </span>
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          {proj.title || 'Untitled Project'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteProject(proj.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all cursor-pointer"
                        title="Delete project"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1 sm:col-span-2">
                        <label className={labelClassName}>
                          Project Name *
                        </label>
                        <input
                          type="text"
                          value={proj.title || ''}
                          onChange={(e) => updateProject(proj.id, { title: e.target.value })}
                          placeholder="e.g. SkillVerse AI — Full-Stack EdTech Ecosystem"
                          className={inputClassName}
                        />
                      </div>

                      <div className="space-y-1 sm:col-span-2">
                        <label className={labelClassName}>
                          Description & Architectural Highlights
                        </label>
                        <textarea
                          rows={3}
                          value={proj.description || ''}
                          onChange={(e) => updateProject(proj.id, { description: e.target.value })}
                          placeholder="Describe the problem, technologies utilized, scale, and performance outcomes..."
                          className={textareaClassName}
                        />
                      </div>

                      <div className="space-y-1 sm:col-span-2">
                        <label className={labelClassName}>
                          Technologies Used (comma separated)
                        </label>
                        <input
                          type="text"
                          value={Array.isArray(proj.technologies) ? proj.technologies.join(', ') : proj.technologies || ''}
                          onChange={(e) =>
                            updateProject(proj.id, {
                              technologies: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                            })
                          }
                          placeholder="e.g. React.js, Node.js, Cloud Firestore, Tailwind CSS, Vite"
                          className={inputClassName}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className={labelClassName}>
                          GitHub Repository URL
                        </label>
                        <input
                          type="url"
                          value={proj.github || ''}
                          onChange={(e) => updateProject(proj.id, { github: e.target.value })}
                          placeholder="https://github.com/username/project"
                          className={inputClassName}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className={labelClassName}>
                          Live Demo URL
                        </label>
                        <input
                          type="url"
                          value={proj.liveDemo || ''}
                          onChange={(e) => updateProject(proj.id, { liveDemo: e.target.value })}
                          placeholder="https://myproject.app"
                          className={inputClassName}
                        />
                      </div>
                    </div>
                  </div>
                ))}

                {projects.length > 0 && (
                  <button
                    type="button"
                    onClick={() => addProject({ title: '', description: '', technologies: [], github: '', liveDemo: '', duration: '' })}
                    className="w-full py-3 rounded-xl border border-dashed border-slate-300 dark:border-white/[0.1] hover:border-indigo-500/60 dark:hover:border-indigo-500/40 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Another Project</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

          {/* STEP 7: CERTIFICATIONS */}
          {currentStep === 7 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between flex-wrap gap-3 pb-2 border-b border-slate-100 dark:border-white/[0.05]">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      Certifications
                    </h2>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-white/[0.08]">
                      Optional
                    </span>
                    {certifications.length > 0 && (
                      <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-500/20">
                        {certifications.length} added
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Add verified cloud credentials, industry certificates, or professional licenses.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => addCertification({ name: '', issuer: '', issueDate: '', credentialUrl: '' })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs hover:shadow-md transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Certification</span>
                </button>
              </div>

              {certifications.length === 0 ? (
                <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-gradient-to-b from-white via-slate-50/50 to-slate-100/40 dark:from-[#0F1420] dark:via-[#0C101A] dark:to-[#080B12] p-6 sm:p-8 space-y-6">
                  {/* Decorative background glow */}
                  <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-indigo-500/10 dark:bg-indigo-500/[0.08] blur-3xl pointer-events-none" />
                  <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-blue-500/10 dark:bg-blue-500/[0.08] blur-3xl pointer-events-none" />

                  {/* Hero empty state */}
                  <div className="text-center max-w-lg mx-auto space-y-3 relative z-10">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-blue-500/10 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400 shadow-lg shadow-indigo-500/10">
                      <ShieldCheck className="w-7 h-7" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                        Add Industry Certifications & Credentials
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        Industry-recognized certifications from AWS, Google, Microsoft, Meta, or HashiCorp substantiate your technical capabilities during recruiter screening.
                      </p>
                    </div>

                    <div className="pt-1 flex items-center justify-center gap-3 flex-wrap">
                      <button
                        type="button"
                        onClick={() => addCertification({ name: '', issuer: '', issueDate: '', credentialUrl: '' })}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white text-xs font-bold shadow-md shadow-indigo-500/20 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Your First Certification</span>
                      </button>
                    </div>
                  </div>

                  {/* 1-Click Starter Cards */}
                  <div className="pt-2 border-t border-slate-200/60 dark:border-white/[0.06] space-y-3 relative z-10">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 font-mono">
                        Popular Certification Templates:
                      </span>
                      <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
                        Click to pre-fill
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {CERTIFICATION_STARTERS.map((starter, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => addCertification({
                            name: starter.name,
                            issuer: starter.issuer,
                            issueDate: starter.issueDate,
                            credentialUrl: starter.credentialUrl,
                          })}
                          className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-white/70 dark:bg-white/[0.02] hover:bg-white dark:hover:bg-white/[0.05] hover:border-indigo-500/40 dark:hover:border-indigo-500/30 transition-all text-left group cursor-pointer shadow-2xs"
                        >
                          <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform flex-shrink-0">
                            <Award className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                              {starter.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {starter.issuer} • {starter.issueDate}
                            </div>
                          </div>
                          <Plus className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-indigo-500 transition-colors flex-shrink-0 self-center" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Pro Tip Callout */}
                  <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-500/[0.06] border border-indigo-200/60 dark:border-indigo-500/20 flex items-start gap-3">
                    <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-indigo-900 dark:text-indigo-200/90 leading-relaxed">
                      <strong>Tip:</strong> If you don't have formal certifications yet, don't worry! Projects and core technical skills weigh more heavily for software roles. You can click <strong>Next</strong> to proceed.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {certifications.map((cert, idx) => (
                    <div
                      key={cert.id || idx}
                      className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-slate-50/50 dark:bg-white/[0.02] hover:border-slate-300 dark:hover:border-white/[0.12] transition-all relative space-y-3.5"
                    >
                      <div className="flex items-center justify-between pb-3 border-b border-slate-200/70 dark:border-white/[0.06]">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/60 dark:border-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-mono text-[11px] font-bold">
                            Cert #{idx + 1}
                          </span>
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            {cert.name || 'Untitled Certification'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteCertification(cert.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all cursor-pointer"
                          title="Delete certification"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="space-y-1 sm:col-span-2">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Certificate Name *
                          </label>
                          <input
                            type="text"
                            value={cert.name || ''}
                            onChange={(e) => updateCertification(cert.id, { name: e.target.value })}
                            placeholder="e.g. AWS Certified Solutions Architect / Meta Front-End Specialization"
                            className="w-full bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.15] focus:border-indigo-500 focus:bg-white dark:focus:bg-[#0C101A] focus:outline-none focus:ring-2 focus:ring-indigo-500/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 font-medium transition-all"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Issuing Organization
                          </label>
                          <input
                            type="text"
                            value={cert.issuer || ''}
                            onChange={(e) => updateCertification(cert.id, { issuer: e.target.value })}
                            placeholder="e.g. Amazon Web Services / Coursera"
                            className="w-full bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.15] focus:border-indigo-500 focus:bg-white dark:focus:bg-[#0C101A] focus:outline-none focus:ring-2 focus:ring-indigo-500/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 font-medium transition-all"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Issue Date
                          </label>
                          <input
                            type="text"
                            value={cert.issueDate || ''}
                            onChange={(e) => updateCertification(cert.id, { issueDate: e.target.value })}
                            placeholder="e.g. Jul 2025"
                            className="w-full bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.15] focus:border-indigo-500 focus:bg-white dark:focus:bg-[#0C101A] focus:outline-none focus:ring-2 focus:ring-indigo-500/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 font-medium transition-all"
                          />
                        </div>

                        <div className="space-y-1 sm:col-span-2">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Verification / Credential URL
                          </label>
                          <input
                            type="url"
                            value={cert.credentialUrl || ''}
                            onChange={(e) => updateCertification(cert.id, { credentialUrl: e.target.value })}
                            placeholder="https://aws.amazon.com/verification"
                            className="w-full bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.15] focus:border-indigo-500 focus:bg-white dark:focus:bg-[#0C101A] focus:outline-none focus:ring-2 focus:ring-indigo-500/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 font-medium transition-all"
                          />
                        </div>
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => addCertification({ name: '', issuer: '', issueDate: '', credentialUrl: '' })}
                    className="w-full py-3 rounded-xl border border-dashed border-slate-300 dark:border-white/[0.1] hover:border-indigo-500/60 dark:hover:border-indigo-500/40 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Another Certification</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 8: ACHIEVEMENTS */}
          {currentStep === 8 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between flex-wrap gap-3 pb-2 border-b border-slate-100 dark:border-white/[0.05]">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      Honors & Achievements
                    </h2>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-white/[0.08]">
                      Optional
                    </span>
                    {achievements.length > 0 && (
                      <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-500/20">
                        {achievements.length} added
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Competitive programming ranks, hackathon wins, scholarships, or publications that demonstrate high capability.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => addAchievement({ title: '', issuer: '', date: '', description: '' })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white text-xs font-bold shadow-xs hover:shadow-md transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Achievement</span>
                </button>
              </div>

              {achievements.length === 0 ? (
                <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-gradient-to-b from-white via-slate-50/50 to-slate-100/40 dark:from-[#0F1420] dark:via-[#0C101A] dark:to-[#080B12] p-6 sm:p-8 space-y-6">
                  {/* Decorative background glow */}
                  <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-amber-500/10 dark:bg-amber-500/[0.08] blur-3xl pointer-events-none" />
                  <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-orange-500/10 dark:bg-orange-500/[0.08] blur-3xl pointer-events-none" />

                  {/* Hero empty state */}
                  <div className="text-center max-w-lg mx-auto space-y-3 relative z-10">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/10 border border-amber-500/30 text-amber-500 shadow-lg shadow-amber-500/10">
                      <Trophy className="w-7 h-7" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                        Showcase Your Wins & High-Impact Honors
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        Quantifiable honors make your resume stand out in competitive screening. Add coding ranks, hackathons, merit scholarships, or leadership awards.
                      </p>
                    </div>

                    <div className="pt-1 flex items-center justify-center gap-3 flex-wrap">
                      <button
                        type="button"
                        onClick={() => addAchievement({ title: '', issuer: '', date: '', description: '' })}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-bold shadow-md shadow-amber-500/20 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Your First Achievement</span>
                      </button>
                    </div>
                  </div>

                  {/* 1-Click Quick Starters */}
                  <div className="pt-2 border-t border-slate-200/60 dark:border-white/[0.06] space-y-3 relative z-10">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 font-mono">
                        Instant 1-Click Templates:
                      </span>
                      <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                        Click any card to populate
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {ACHIEVEMENT_STARTERS.map((starter, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => addAchievement({
                            title: starter.title,
                            issuer: starter.issuer,
                            date: starter.date,
                            description: starter.description,
                          })}
                          className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-white/70 dark:bg-white/[0.02] hover:bg-white dark:hover:bg-white/[0.05] hover:border-amber-500/40 dark:hover:border-amber-500/30 transition-all text-left group cursor-pointer shadow-2xs"
                        >
                          <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform flex-shrink-0">
                            {renderStarterIcon(starter.iconType)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                              {starter.label}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {starter.title}
                            </div>
                          </div>
                          <Plus className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-amber-500 transition-colors flex-shrink-0 self-center" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* ATS Strategy Pill */}
                  <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-500/[0.06] border border-amber-200/60 dark:border-amber-500/20 flex items-start gap-3">
                    <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-900 dark:text-amber-200/90 leading-relaxed">
                      <strong>Pro Formula:</strong> State the accomplishment, scope, and metric. E.g. <em>"Ranked Top 0.5% out of 65,000+ candidates"</em> or <em>"1st Prize among 80 national teams"</em>. If you don't have awards yet, simply click <strong>Next</strong> to proceed!
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {achievements.map((ach, idx) => (
                    <div
                      key={ach.id || idx}
                      className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-slate-50/50 dark:bg-white/[0.02] hover:border-slate-300 dark:hover:border-white/[0.12] transition-all relative space-y-3.5"
                    >
                      <div className="flex items-center justify-between pb-3 border-b border-slate-200/70 dark:border-white/[0.06]">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200/60 dark:border-amber-500/20 text-amber-700 dark:text-amber-300 font-mono text-[11px] font-bold">
                            Award #{idx + 1}
                          </span>
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            {ach.title || 'Untitled Achievement'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteAchievement(ach.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all cursor-pointer"
                          title="Delete achievement"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="space-y-1 sm:col-span-2">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Achievement Title *
                          </label>
                          <input
                            type="text"
                            value={ach.title || ''}
                            onChange={(e) => updateAchievement(ach.id, { title: e.target.value })}
                            placeholder="e.g. 1st Place National Hackathon / LeetCode Knight (2048 Rating)"
                            className="w-full bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.15] focus:border-amber-500 focus:bg-white dark:focus:bg-[#0C101A] focus:outline-none focus:ring-2 focus:ring-amber-500/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 font-medium transition-all"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Issuer / Organization
                          </label>
                          <input
                            type="text"
                            value={ach.issuer || ''}
                            onChange={(e) => updateAchievement(ach.id, { issuer: e.target.value })}
                            placeholder="e.g. Smart India Hackathon / LeetCode / ACM"
                            className="w-full bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.15] focus:border-amber-500 focus:bg-white dark:focus:bg-[#0C101A] focus:outline-none focus:ring-2 focus:ring-amber-500/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 font-medium transition-all"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Date
                          </label>
                          <input
                            type="text"
                            value={ach.date || ''}
                            onChange={(e) => updateAchievement(ach.id, { date: e.target.value })}
                            placeholder="e.g. Feb 2025"
                            className="w-full bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.15] focus:border-amber-500 focus:bg-white dark:focus:bg-[#0C101A] focus:outline-none focus:ring-2 focus:ring-amber-500/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 font-medium transition-all"
                          />
                        </div>

                        <div className="space-y-1 sm:col-span-2">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Brief Description / Metric
                          </label>
                          <input
                            type="text"
                            value={ach.description || ''}
                            onChange={(e) => updateAchievement(ach.id, { description: e.target.value })}
                            placeholder="e.g. Built an offline-first disaster response protocol competing against 120+ teams."
                            className="w-full bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.15] focus:border-amber-500 focus:bg-white dark:focus:bg-[#0C101A] focus:outline-none focus:ring-2 focus:ring-amber-500/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 font-medium transition-all"
                          />
                        </div>
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => addAchievement({ title: '', issuer: '', date: '', description: '' })}
                    className="w-full py-3 rounded-xl border border-dashed border-slate-300 dark:border-white/[0.1] hover:border-amber-500/60 dark:hover:border-amber-500/40 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400 flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Another Achievement</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 9: LANGUAGES */}
          {currentStep === 9 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Languages
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Specify the languages you speak and your proficiency level.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => addLanguage({ name: '', proficiency: 'Intermediate' })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Language</span>
                </button>
              </div>

              {languages.length === 0 ? (
                <div className="p-8 text-center rounded-2xl border-2 border-dashed border-slate-200 dark:border-white/[0.08] bg-slate-50/50 dark:bg-white/[0.01] space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <Globe className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      No languages added yet
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5 max-w-sm mx-auto">
                      Add languages to highlight your communication skills for global tech companies.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addLanguage({ name: 'English', proficiency: 'Native' })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add English (Native)</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {languages.map((lang, idx) => (
                    <div
                      key={lang.id || idx}
                      className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-slate-50/50 dark:bg-white/[0.02] hover:border-slate-300 dark:hover:border-white/[0.12] transition-all relative space-y-3.5"
                    >
                      <div className="flex items-center justify-between pb-3 border-b border-slate-200/70 dark:border-white/[0.06]">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          Language #{idx + 1}: {lang.name || 'Untitled Language'}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteLanguage(lang.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all cursor-pointer"
                          title="Delete language"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Language Name *
                          </label>
                          <input
                            type="text"
                            value={lang.name || ''}
                            onChange={(e) => updateLanguage(lang.id, { name: e.target.value })}
                            placeholder="e.g. English, German, Spanish"
                            className="w-full bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.15] focus:border-indigo-500 focus:bg-white dark:focus:bg-[#0C101A] focus:outline-none focus:ring-2 focus:ring-indigo-500/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 font-medium transition-all"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Proficiency Level
                          </label>
                          <select
                            value={lang.proficiency || 'Intermediate'}
                            onChange={(e) => updateLanguage(lang.id, { proficiency: e.target.value })}
                            className="w-full bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.15] focus:border-indigo-500 focus:bg-white dark:focus:bg-[#0C101A] focus:outline-none focus:ring-2 focus:ring-indigo-500/15 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white font-medium transition-all cursor-pointer"
                          >
                            {PROFICIENCY_OPTIONS.map((prof) => (
                              <option key={prof} value={prof}>
                                {prof}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 10: FINAL REVIEW & VERIFICATION */}
          {currentStep === 10 && (
            <div className="space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100 dark:border-white/[0.06]">
                <div>
                  <div className="inline-flex items-center gap-1.5 mb-2">
                    <span className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold shadow-2xs",
                      isRetro
                        ? "border-2 border-slate-900 bg-emerald-300 text-slate-950 font-mono shadow-[2px_2px_0px_0px_#0f172a]"
                        : "rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-500/20"
                    )}>
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Audit & Verification Passed</span>
                    </span>
                  </div>
                  <h2 className={cn(
                    "text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white",
                    isRetro && "font-mono uppercase"
                  )}>
                    Final Review & Verification
                  </h2>
                  <p className={cn(
                    "text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed",
                    isRetro && "font-mono text-slate-600 dark:text-slate-300"
                  )}>
                    Review your resume details across all 9 core sections. Click "Edit" on any section to jump directly and make instant adjustments.
                  </p>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <span className={cn(
                    "text-xs font-mono font-bold px-3 py-1.5 flex items-center gap-2",
                    isRetro
                      ? "border-2 border-slate-900 bg-emerald-300 text-slate-950 shadow-[2px_2px_0px_0px_#0f172a]"
                      : "text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 rounded-xl border border-emerald-200/60 dark:border-emerald-500/20"
                  )}>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    {completedCount} / 9 Sections Completed
                  </span>
                </div>
              </div>

              {/* Review Cards Grid */}
              <div className="space-y-4">
                {/* 1. Personal Information */}
                <Card
                  variant={isRetro ? 'retro' : 'interactive'}
                  className={cn(
                    'p-4 sm:p-5 transition-all duration-200 group',
                    isRetro
                      ? 'border-2 border-slate-900 dark:border-white bg-white dark:bg-[#0e1322] shadow-[3px_3px_0px_0px_#0f172a] dark:shadow-[3px_3px_0px_0px_#ffffff] rounded-none'
                      : 'rounded-2xl border border-slate-300 dark:border-white/[0.16] bg-white dark:bg-[#0C101A] shadow-xs hover:border-slate-400 dark:hover:border-white/[0.28]'
                  )}
                >
                  <div className="flex items-start justify-between gap-3 sm:gap-4">
                    <div className="flex items-start gap-3 sm:gap-3.5 min-w-0 flex-1">
                      <div className={cn(
                        "w-9.5 h-9.5 flex items-center justify-center flex-shrink-0 mt-0.5",
                        isRetro
                          ? "border-2 border-slate-900 bg-amber-200 text-slate-900 shadow-[2px_2px_0px_0px_#0f172a]"
                          : "rounded-xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/70 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400 shadow-2xs"
                      )}>
                        <User className="w-4.5 h-4.5" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={cn(
                            "text-[10px] sm:text-[11px] font-bold uppercase tracking-wider",
                            isRetro ? "font-mono text-slate-900 dark:text-slate-200" : "text-slate-400 dark:text-slate-500"
                          )}>
                            01. Personal Information
                          </span>
                          {personal.fullName ? (
                            <span className={cn(
                              "inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-semibold",
                              isRetro
                                ? "border border-slate-900 bg-emerald-200 text-slate-950 font-mono shadow-[1px_1px_0px_0px_#0f172a]"
                                : "rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-500/20"
                            )}>
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              Recorded
                            </span>
                          ) : (
                            <span className="text-[10px] font-medium text-amber-500 italic">Incomplete</span>
                          )}
                        </div>
                        <h3 className={cn(
                          "text-base sm:text-lg font-bold truncate",
                          isRetro ? "font-mono text-slate-900 dark:text-white uppercase" : "text-slate-900 dark:text-white"
                        )}>
                          {personal.fullName || 'No name entered'}
                        </h3>
                        <p className={cn(
                          "text-xs sm:text-sm font-semibold truncate",
                          isRetro ? "font-mono text-indigo-600 dark:text-indigo-400" : "text-indigo-600 dark:text-indigo-400"
                        )}>
                          {personal.headline || personal.jobTarget || 'No professional title set'}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400 pt-1">
                          {personal.email && (
                            <span className={cn(
                              "inline-flex items-center gap-1.5 px-2.5 py-1 text-xs truncate max-w-[260px]",
                              isRetro
                                ? "border border-slate-900 bg-amber-50 dark:bg-slate-800 text-slate-900 dark:text-slate-200 font-mono shadow-[1px_1px_0px_0px_#0f172a]"
                                : "rounded-lg bg-slate-100/80 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-300"
                            )}>
                              <Mail className="w-3 h-3 text-slate-400 flex-shrink-0" />
                              <span className="truncate">{personal.email}</span>
                            </span>
                          )}
                          {personal.phone && (
                            <span className={cn(
                              "inline-flex items-center gap-1.5 px-2.5 py-1 text-xs",
                              isRetro
                                ? "border border-slate-900 bg-amber-50 dark:bg-slate-800 text-slate-900 dark:text-slate-200 font-mono shadow-[1px_1px_0px_0px_#0f172a]"
                                : "rounded-lg bg-slate-100/80 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-300"
                            )}>
                              <Phone className="w-3 h-3 text-slate-400 flex-shrink-0" />
                              <span>{personal.phone}</span>
                            </span>
                          )}
                          {personal.location && (
                            <span className={cn(
                              "inline-flex items-center gap-1.5 px-2.5 py-1 text-xs truncate max-w-[220px]",
                              isRetro
                                ? "border border-slate-900 bg-amber-50 dark:bg-slate-800 text-slate-900 dark:text-slate-200 font-mono shadow-[1px_1px_0px_0px_#0f172a]"
                                : "rounded-lg bg-slate-100/80 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-300"
                            )}>
                              <MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />
                              <span className="truncate">{personal.location}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <Button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      variant={isRetro ? 'retro' : 'secondary'}
                      size="sm"
                      className={cn("shrink-0", !isRetro && "hover:border-slate-400 dark:hover:border-white/[0.24] text-slate-700 dark:text-slate-200 shadow-2xs")}
                      leftIcon={<Edit3 className="w-3.5 h-3.5 text-indigo-500" />}
                    >
                      Edit
                    </Button>
                  </div>
                </Card>

                {/* 2. Professional Summary */}
                <Card
                  variant={isRetro ? 'retro' : 'interactive'}
                  className={cn(
                    'p-4 sm:p-5 transition-all duration-200 group',
                    isRetro
                      ? 'border-2 border-slate-900 dark:border-white bg-white dark:bg-[#0e1322] shadow-[3px_3px_0px_0px_#0f172a] dark:shadow-[3px_3px_0px_0px_#ffffff] rounded-none'
                      : 'rounded-2xl border border-slate-300 dark:border-white/[0.16] bg-white dark:bg-[#0C101A] shadow-xs hover:border-slate-400 dark:hover:border-white/[0.28]'
                  )}
                >
                  <div className="flex items-start justify-between gap-3 sm:gap-4">
                    <div className="flex items-start gap-3 sm:gap-3.5 min-w-0 flex-1">
                      <div className={cn(
                        "w-9.5 h-9.5 flex items-center justify-center flex-shrink-0 mt-0.5",
                        isRetro
                          ? "border-2 border-slate-900 bg-blue-200 text-slate-900 shadow-[2px_2px_0px_0px_#0f172a]"
                          : "rounded-xl bg-blue-50 dark:bg-blue-500/15 border border-blue-200/70 dark:border-blue-500/30 text-blue-600 dark:text-blue-400 shadow-2xs"
                      )}>
                        <FileText className="w-4.5 h-4.5" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className={cn(
                            "text-[10px] sm:text-[11px] font-bold uppercase tracking-wider",
                            isRetro ? "font-mono text-slate-900 dark:text-slate-200" : "text-slate-400 dark:text-slate-500"
                          )}>
                            02. Professional Summary
                          </span>
                          {summary && summary.trim().length > 20 && (
                            <span className={cn(
                              "text-[10px] font-semibold px-2 py-0.5",
                              isRetro
                                ? "border border-slate-900 bg-amber-200 text-slate-950 font-mono shadow-[1px_1px_0px_0px_#0f172a]"
                                : "text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-white/[0.05] rounded-md border border-slate-200/60 dark:border-white/[0.06]"
                            )}>
                              {summary.trim().split(/\s+/).filter(Boolean).length} words
                            </span>
                          )}
                        </div>
                        {summary ? (
                          <p className={cn(
                            "text-xs sm:text-sm leading-relaxed p-3 sm:p-3.5 transition-colors",
                            isRetro
                              ? "border-2 border-slate-900 dark:border-white bg-amber-50/20 dark:bg-slate-900 font-mono text-slate-900 dark:text-slate-200"
                              : "rounded-xl bg-slate-50/80 dark:bg-white/[0.03] border-l-2 border-blue-500 text-slate-700 dark:text-slate-300 font-normal"
                          )}>
                            {summary}
                          </p>
                        ) : (
                          <div className="py-2.5 px-3 rounded-xl bg-slate-50/50 dark:bg-white/[0.02] border border-dashed border-slate-200 dark:border-white/[0.08] text-xs text-slate-400 dark:text-slate-500 italic flex items-center gap-2">
                            <FileText className="w-3.5 h-3.5 opacity-50 flex-shrink-0" />
                            <span>No summary entered yet. A concise 2-3 sentence overview highlights your core strengths.</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <Button
                      type="button"
                      onClick={() => setCurrentStep(2)}
                      variant={isRetro ? 'retro' : 'secondary'}
                      size="sm"
                      className={cn("shrink-0", !isRetro && "hover:border-slate-400 dark:hover:border-white/[0.24] text-slate-700 dark:text-slate-200 shadow-2xs")}
                      leftIcon={<Edit3 className="w-3.5 h-3.5 text-blue-500" />}
                    >
                      Edit
                    </Button>
                  </div>
                </Card>

                {/* 3. Education & Experience summary row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Education */}
                  <Card
                    variant={isRetro ? 'retro' : 'interactive'}
                    className={cn(
                      'p-4 sm:p-5 flex flex-col justify-between transition-all duration-200 group',
                      isRetro
                        ? 'border-2 border-slate-900 dark:border-white bg-white dark:bg-[#0e1322] shadow-[3px_3px_0px_0px_#0f172a] dark:shadow-[3px_3px_0px_0px_#ffffff] rounded-none'
                        : 'rounded-2xl border border-slate-300 dark:border-white/[0.16] bg-white dark:bg-[#0C101A] shadow-xs hover:border-slate-400 dark:hover:border-white/[0.28]'
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={cn(
                            "w-9 h-9 flex items-center justify-center flex-shrink-0",
                            isRetro
                              ? "border-2 border-slate-900 bg-emerald-200 text-slate-900 shadow-[2px_2px_0px_0px_#0f172a]"
                              : "rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 shadow-2xs"
                          )}>
                            <GraduationCap className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <span className={cn(
                              "text-[10px] sm:text-[11px] font-bold uppercase tracking-wider block",
                              isRetro ? "font-mono text-slate-900 dark:text-slate-200" : "text-slate-400 dark:text-slate-500"
                            )}>
                              03. Education
                            </span>
                            <h4 className={cn(
                              "text-xs sm:text-sm font-bold truncate",
                              isRetro ? "font-mono text-slate-900 dark:text-white uppercase" : "text-slate-900 dark:text-white"
                            )}>
                              {education.length === 0 ? 'No Degrees Added' : `${education.length} ${education.length === 1 ? 'Degree' : 'Degrees'} Added`}
                            </h4>
                          </div>
                        </div>
                        <Button
                          type="button"
                          onClick={() => setCurrentStep(3)}
                          variant={isRetro ? 'retro' : 'secondary'}
                          size="sm"
                          className={cn("shrink-0", !isRetro && "hover:border-slate-400 dark:hover:border-white/[0.24] text-slate-700 dark:text-slate-200 shadow-2xs")}
                          leftIcon={<Edit3 className="w-3.5 h-3.5 text-emerald-500" />}
                        >
                          Edit
                        </Button>
                      </div>
                      {education.length > 0 ? (
                        <div className="space-y-1.5 pt-1">
                          {education.slice(0, 2).map((edu, idx) => (
                            <div key={edu.id || idx} className="text-xs text-slate-600 dark:text-slate-300 truncate flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                              <span className={cn("font-semibold text-slate-800 dark:text-slate-200 truncate", isRetro && "font-mono")}>
                                {edu.degree || 'Degree'}
                              </span>
                              {edu.institution && (
                                <span className={cn("text-slate-400 truncate", isRetro && "font-mono")}>• {edu.institution}</span>
                              )}
                            </div>
                          ))}
                          {education.length > 2 && (
                            <p className={cn("text-[11px] text-slate-400 font-medium", isRetro && "font-mono")}>+{education.length - 2} more</p>
                          )}
                        </div>
                      ) : (
                        <p className={cn("text-xs text-slate-400 dark:text-slate-500 italic pt-1", isRetro && "font-mono")}>No education history recorded yet.</p>
                      )}
                    </div>
                  </Card>

                  {/* Experience */}
                  <Card
                    variant={isRetro ? 'retro' : 'interactive'}
                    className={cn(
                      'p-4 sm:p-5 flex flex-col justify-between transition-all duration-200 group',
                      isRetro
                        ? 'border-2 border-slate-900 dark:border-white bg-white dark:bg-[#0e1322] shadow-[3px_3px_0px_0px_#0f172a] dark:shadow-[3px_3px_0px_0px_#ffffff] rounded-none'
                        : 'rounded-2xl border border-slate-300 dark:border-white/[0.16] bg-white dark:bg-[#0C101A] shadow-xs hover:border-slate-400 dark:hover:border-white/[0.28]'
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={cn(
                            "w-9 h-9 flex items-center justify-center flex-shrink-0",
                            isRetro
                              ? "border-2 border-slate-900 bg-violet-200 text-slate-900 shadow-[2px_2px_0px_0px_#0f172a]"
                              : "rounded-xl bg-violet-50 dark:bg-violet-500/15 border border-violet-200/70 dark:border-violet-500/30 text-violet-600 dark:text-violet-400 shadow-2xs"
                          )}>
                            <Briefcase className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <span className={cn(
                              "text-[10px] sm:text-[11px] font-bold uppercase tracking-wider block",
                              isRetro ? "font-mono text-slate-900 dark:text-slate-200" : "text-slate-400 dark:text-slate-500"
                            )}>
                              04. Experience
                            </span>
                            <h4 className={cn(
                              "text-xs sm:text-sm font-bold truncate",
                              isRetro ? "font-mono text-slate-900 dark:text-white uppercase" : "text-slate-900 dark:text-white"
                            )}>
                              {experience.length === 0 ? 'No Positions Added' : `${experience.length} ${experience.length === 1 ? 'Position' : 'Positions'} Added`}
                            </h4>
                          </div>
                        </div>
                        <Button
                          type="button"
                          onClick={() => setCurrentStep(4)}
                          variant={isRetro ? 'retro' : 'secondary'}
                          size="sm"
                          className={cn("shrink-0", !isRetro && "hover:border-slate-400 dark:hover:border-white/[0.24] text-slate-700 dark:text-slate-200 shadow-2xs")}
                          leftIcon={<Edit3 className="w-3.5 h-3.5 text-violet-500" />}
                        >
                          Edit
                        </Button>
                      </div>
                      {experience.length > 0 ? (
                        <div className="space-y-1.5 pt-1">
                          {experience.slice(0, 2).map((exp, idx) => (
                            <div key={exp.id || idx} className="text-xs text-slate-600 dark:text-slate-300 truncate flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-violet-500 flex-shrink-0" />
                              <span className={cn("font-semibold text-slate-800 dark:text-slate-200 truncate", isRetro && "font-mono")}>
                                {exp.position || 'Role'}
                              </span>
                              {exp.company && (
                                <span className={cn("text-slate-400 truncate", isRetro && "font-mono")}>• {exp.company}</span>
                              )}
                            </div>
                          ))}
                          {experience.length > 2 && (
                            <p className={cn("text-[11px] text-slate-400 font-medium", isRetro && "font-mono")}>+{experience.length - 2} more</p>
                          )}
                        </div>
                      ) : (
                        <p className={cn("text-xs text-slate-400 dark:text-slate-500 italic pt-1", isRetro && "font-mono")}>No work experience recorded yet.</p>
                      )}
                    </div>
                  </Card>
                </div>

                {/* 4. Skills & Projects row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Skills */}
                  <Card
                    variant={isRetro ? 'retro' : 'interactive'}
                    className={cn(
                      'p-4 sm:p-5 flex flex-col justify-between transition-all duration-200 group',
                      isRetro
                        ? 'border-2 border-slate-900 dark:border-white bg-white dark:bg-[#0e1322] shadow-[3px_3px_0px_0px_#0f172a] dark:shadow-[3px_3px_0px_0px_#ffffff] rounded-none'
                        : 'rounded-2xl border border-slate-300 dark:border-white/[0.16] bg-white dark:bg-[#0C101A] shadow-xs hover:border-slate-400 dark:hover:border-white/[0.28]'
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={cn(
                            "w-9 h-9 flex items-center justify-center flex-shrink-0",
                            isRetro
                              ? "border-2 border-slate-900 bg-amber-200 text-slate-900 shadow-[2px_2px_0px_0px_#0f172a]"
                              : "rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200/70 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 shadow-2xs"
                          )}>
                            <Code2 className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <span className={cn(
                              "text-[10px] sm:text-[11px] font-bold uppercase tracking-wider block",
                              isRetro ? "font-mono text-slate-900 dark:text-slate-200" : "text-slate-400 dark:text-slate-500"
                            )}>
                              05. Skills & Tech Stack
                            </span>
                            <h4 className={cn(
                              "text-xs sm:text-sm font-bold truncate",
                              isRetro ? "font-mono text-slate-900 dark:text-white uppercase" : "text-slate-900 dark:text-white"
                            )}>
                              {skills.reduce((acc, c) => acc + (c.skills?.length || 0), 0) === 0
                                ? 'No Skills Added'
                                : `${skills.reduce((acc, c) => acc + (c.skills?.length || 0), 0)} Skills across ${skills.length} ${skills.length === 1 ? 'Category' : 'Categories'}`}
                            </h4>
                          </div>
                        </div>
                        <Button
                          type="button"
                          onClick={() => setCurrentStep(5)}
                          variant={isRetro ? 'retro' : 'secondary'}
                          size="sm"
                          className={cn("shrink-0", !isRetro && "hover:border-slate-400 dark:hover:border-white/[0.24] text-slate-700 dark:text-slate-200 shadow-2xs")}
                          leftIcon={<Edit3 className="w-3.5 h-3.5 text-amber-500" />}
                        >
                          Edit
                        </Button>
                      </div>
                      {skills.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {skills.flatMap((cat) => cat.skills || []).slice(0, 6).map((sk, idx) => (
                            <span
                              key={idx}
                              className={cn(
                                "px-2 py-0.5 text-[11px] font-medium",
                                isRetro
                                  ? "border border-slate-900 bg-amber-100 text-slate-950 font-mono shadow-[1px_1px_0px_0px_#0f172a]"
                                  : "rounded-md bg-slate-100/90 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-300"
                              )}
                            >
                              {sk}
                            </span>
                          ))}
                          {skills.reduce((acc, c) => acc + (c.skills?.length || 0), 0) > 6 && (
                            <span className={cn("px-1.5 py-0.5 text-[11px] text-slate-400 font-medium", isRetro && "font-mono")}>
                              +{skills.reduce((acc, c) => acc + (c.skills?.length || 0), 0) - 6} more
                            </span>
                          )}
                        </div>
                      ) : (
                        <p className={cn("text-xs text-slate-400 dark:text-slate-500 italic pt-1", isRetro && "font-mono")}>No skills added yet.</p>
                      )}
                    </div>
                  </Card>

                  {/* Projects */}
                  <Card
                    variant={isRetro ? 'retro' : 'interactive'}
                    className={cn(
                      'p-4 sm:p-5 flex flex-col justify-between transition-all duration-200 group',
                      isRetro
                        ? 'border-2 border-slate-900 dark:border-white bg-white dark:bg-[#0e1322] shadow-[3px_3px_0px_0px_#0f172a] dark:shadow-[3px_3px_0px_0px_#ffffff] rounded-none'
                        : 'rounded-2xl border border-slate-300 dark:border-white/[0.16] bg-white dark:bg-[#0C101A] shadow-xs hover:border-slate-400 dark:hover:border-white/[0.28]'
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={cn(
                            "w-9 h-9 flex items-center justify-center flex-shrink-0",
                            isRetro
                              ? "border-2 border-slate-900 bg-sky-200 text-slate-900 shadow-[2px_2px_0px_0px_#0f172a]"
                              : "rounded-xl bg-sky-50 dark:bg-sky-500/15 border border-sky-200/70 dark:border-sky-500/30 text-sky-600 dark:text-sky-400 shadow-2xs"
                          )}>
                            <FolderGit2 className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <span className={cn(
                              "text-[10px] sm:text-[11px] font-bold uppercase tracking-wider block",
                              isRetro ? "font-mono text-slate-900 dark:text-slate-200" : "text-slate-400 dark:text-slate-500"
                            )}>
                              06. Projects
                            </span>
                            <h4 className={cn(
                              "text-xs sm:text-sm font-bold truncate",
                              isRetro ? "font-mono text-slate-900 dark:text-white uppercase" : "text-slate-900 dark:text-white"
                            )}>
                              {projects.length === 0 ? 'No Projects Added' : `${projects.length} ${projects.length === 1 ? 'Project' : 'Projects'} Added`}
                            </h4>
                          </div>
                        </div>
                        <Button
                          type="button"
                          onClick={() => setCurrentStep(6)}
                          variant={isRetro ? 'retro' : 'secondary'}
                          size="sm"
                          className={cn("shrink-0", !isRetro && "hover:border-slate-400 dark:hover:border-white/[0.24] text-slate-700 dark:text-slate-200 shadow-2xs")}
                          leftIcon={<Edit3 className="w-3.5 h-3.5 text-sky-500" />}
                        >
                          Edit
                        </Button>
                      </div>
                      {projects.length > 0 ? (
                        <div className="space-y-1.5 pt-1">
                          {projects.slice(0, 2).map((proj, idx) => (
                            <div key={proj.id || idx} className="text-xs text-slate-600 dark:text-slate-300 truncate flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-sky-500 flex-shrink-0" />
                              <span className={cn("font-semibold text-slate-800 dark:text-slate-200 truncate", isRetro && "font-mono")}>
                                {proj.title || 'Project'}
                              </span>
                              {proj.technologies && (
                                <span className={cn("text-slate-400 truncate text-[11px]", isRetro && "font-mono")}>
                                  ({Array.isArray(proj.technologies) ? proj.technologies.join(', ') : proj.technologies})
                                </span>
                              )}
                            </div>
                          ))}
                          {projects.length > 2 && (
                            <p className={cn("text-[11px] text-slate-400 font-medium", isRetro && "font-mono")}>+{projects.length - 2} more</p>
                          )}
                        </div>
                      ) : (
                        <p className={cn("text-xs text-slate-400 dark:text-slate-500 italic pt-1", isRetro && "font-mono")}>No projects added yet.</p>
                      )}
                    </div>
                  </Card>
                </div>

                {/* 5. Certifications & Achievements & Languages - High Craft Responsive Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Card 7: Certifications */}
                  <Card
                    variant={isRetro ? 'retro' : 'interactive'}
                    className={cn(
                      'p-4 sm:p-4.5 flex flex-col justify-between transition-all duration-200 group',
                      isRetro
                        ? 'border-2 border-slate-900 dark:border-white bg-white dark:bg-[#0e1322] shadow-[3px_3px_0px_0px_#0f172a] dark:shadow-[3px_3px_0px_0px_#ffffff] rounded-none'
                        : 'rounded-2xl border border-slate-300 dark:border-white/[0.16] bg-white dark:bg-[#0C101A] shadow-xs hover:border-slate-400 dark:hover:border-white/[0.28]'
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={cn(
                            "w-9 h-9 flex items-center justify-center flex-shrink-0",
                            isRetro
                              ? "border-2 border-slate-900 bg-orange-200 text-slate-900 shadow-[2px_2px_0px_0px_#0f172a]"
                              : "rounded-xl bg-orange-50 dark:bg-orange-500/15 border border-orange-200/70 dark:border-orange-500/30 text-orange-600 dark:text-orange-400 shadow-2xs"
                          )}>
                            <Award className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <span className={cn(
                              "text-[10px] sm:text-[11px] font-bold uppercase tracking-wider block truncate",
                              isRetro ? "font-mono text-slate-900 dark:text-slate-200" : "text-slate-400 dark:text-slate-500"
                            )}>
                              07. Certifications
                            </span>
                            <h4 className={cn(
                              "text-xs sm:text-sm font-bold truncate",
                              isRetro ? "font-mono text-slate-900 dark:text-white uppercase" : "text-slate-900 dark:text-white"
                            )}>
                              {certifications.length === 0 ? '0 Credentials' : `${certifications.length} ${certifications.length === 1 ? 'Credential' : 'Credentials'}`}
                            </h4>
                          </div>
                        </div>
                        <Button
                          type="button"
                          onClick={() => setCurrentStep(7)}
                          variant={isRetro ? 'retro' : 'secondary'}
                          size="xs"
                          className={cn(
                            "shrink-0 font-medium",
                            !isRetro && "bg-slate-100 hover:bg-slate-200/80 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-white/[0.1] shadow-2xs hover:border-slate-400 dark:hover:border-white/[0.24]"
                          )}
                          leftIcon={<Edit3 className="w-3 h-3 text-orange-500" />}
                        >
                          Edit
                        </Button>
                      </div>
                      {certifications.length > 0 ? (
                        <div className="space-y-1.5 pt-1">
                          {certifications.slice(0, 2).map((cert, idx) => (
                            <div key={cert.id || idx} className="text-xs text-slate-600 dark:text-slate-300 truncate flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-orange-500 flex-shrink-0" />
                              <span className={cn("font-semibold text-slate-800 dark:text-slate-200 truncate", isRetro && "font-mono")}>
                                {cert.name}
                              </span>
                            </div>
                          ))}
                          {certifications.length > 2 && (
                            <p className={cn("text-[11px] text-slate-400 font-medium", isRetro && "font-mono")}>+{certifications.length - 2} more</p>
                          )}
                        </div>
                      ) : (
                        <p className={cn("text-xs text-slate-400 dark:text-slate-500 italic pt-1", isRetro && "font-mono")}>Optional • None added</p>
                      )}
                    </div>
                  </Card>

                  {/* Card 8: Achievements */}
                  <Card
                    variant={isRetro ? 'retro' : 'interactive'}
                    className={cn(
                      'p-4 sm:p-4.5 flex flex-col justify-between transition-all duration-200 group',
                      isRetro
                        ? 'border-2 border-slate-900 dark:border-white bg-white dark:bg-[#0e1322] shadow-[3px_3px_0px_0px_#0f172a] dark:shadow-[3px_3px_0px_0px_#ffffff] rounded-none'
                        : 'rounded-2xl border border-slate-300 dark:border-white/[0.16] bg-white dark:bg-[#0C101A] shadow-xs hover:border-slate-400 dark:hover:border-white/[0.28]'
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={cn(
                            "w-9 h-9 flex items-center justify-center flex-shrink-0",
                            isRetro
                              ? "border-2 border-slate-900 bg-pink-200 text-slate-900 shadow-[2px_2px_0px_0px_#0f172a]"
                              : "rounded-xl bg-pink-50 dark:bg-pink-500/15 border border-pink-200/70 dark:border-pink-500/30 text-pink-600 dark:text-pink-400 shadow-2xs"
                          )}>
                            <Trophy className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <span className={cn(
                              "text-[10px] sm:text-[11px] font-bold uppercase tracking-wider block truncate",
                              isRetro ? "font-mono text-slate-900 dark:text-slate-200" : "text-slate-400 dark:text-slate-500"
                            )}>
                              08. Achievements
                            </span>
                            <h4 className={cn(
                              "text-xs sm:text-sm font-bold truncate",
                              isRetro ? "font-mono text-slate-900 dark:text-white uppercase" : "text-slate-900 dark:text-white"
                            )}>
                              {achievements.length === 0 ? '0 Achievements' : `${achievements.length} ${achievements.length === 1 ? 'Achievement' : 'Achievements'}` }
                            </h4>
                          </div>
                        </div>
                        <Button
                          type="button"
                          onClick={() => setCurrentStep(8)}
                          variant={isRetro ? 'retro' : 'secondary'}
                          size="xs"
                          className={cn(
                            "shrink-0 font-medium",
                            !isRetro && "bg-slate-100 hover:bg-slate-200/80 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-white/[0.1] shadow-2xs hover:border-slate-400 dark:hover:border-white/[0.24]"
                          )}
                          leftIcon={<Edit3 className="w-3 h-3 text-pink-500" />}
                        >
                          Edit
                        </Button>
                      </div>
                      {achievements.length > 0 ? (
                        <div className="space-y-1.5 pt-1">
                          {achievements.slice(0, 2).map((ach, idx) => (
                            <div key={ach.id || idx} className="text-xs text-slate-600 dark:text-slate-300 truncate flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-pink-500 flex-shrink-0" />
                              <span className={cn("font-semibold text-slate-800 dark:text-slate-200 truncate", isRetro && "font-mono")}>
                                {ach.title}
                              </span>
                            </div>
                          ))}
                          {achievements.length > 2 && (
                            <p className={cn("text-[11px] text-slate-400 font-medium", isRetro && "font-mono")}>+{achievements.length - 2} more</p>
                          )}
                        </div>
                      ) : (
                        <p className={cn("text-xs text-slate-400 dark:text-slate-500 italic pt-1", isRetro && "font-mono")}>Optional • None added</p>
                      )}
                    </div>
                  </Card>

                  {/* Card 9: Languages */}
                  <Card
                    variant={isRetro ? 'retro' : 'interactive'}
                    className={cn(
                      'p-4 sm:p-4.5 flex flex-col justify-between transition-all duration-200 group',
                      isRetro
                        ? 'border-2 border-slate-900 dark:border-white bg-white dark:bg-[#0e1322] shadow-[3px_3px_0px_0px_#0f172a] dark:shadow-[3px_3px_0px_0px_#ffffff] rounded-none'
                        : 'rounded-2xl border border-slate-300 dark:border-white/[0.16] bg-white dark:bg-[#0C101A] shadow-xs hover:border-slate-400 dark:hover:border-white/[0.28]'
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={cn(
                            "w-9 h-9 flex items-center justify-center flex-shrink-0",
                            isRetro
                              ? "border-2 border-slate-900 bg-teal-200 text-slate-900 shadow-[2px_2px_0px_0px_#0f172a]"
                              : "rounded-xl bg-teal-50 dark:bg-teal-500/15 border border-teal-200/70 dark:border-teal-500/30 text-teal-600 dark:text-teal-400 shadow-2xs"
                          )}>
                            <Globe className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <span className={cn(
                              "text-[10px] sm:text-[11px] font-bold uppercase tracking-wider block truncate",
                              isRetro ? "font-mono text-slate-900 dark:text-slate-200" : "text-slate-400 dark:text-slate-500"
                            )}>
                              09. Languages
                            </span>
                            <h4 className={cn(
                              "text-xs sm:text-sm font-bold truncate",
                              isRetro ? "font-mono text-slate-900 dark:text-white uppercase" : "text-slate-900 dark:text-white"
                            )}>
                              {languages.length === 0 ? '0 Languages' : `${languages.length} ${languages.length === 1 ? 'Language' : 'Languages'}`}
                            </h4>
                          </div>
                        </div>
                        <Button
                          type="button"
                          onClick={() => setCurrentStep(9)}
                          variant={isRetro ? 'retro' : 'secondary'}
                          size="xs"
                          className={cn(
                            "shrink-0 font-medium",
                            !isRetro && "bg-slate-100 hover:bg-slate-200/80 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-white/[0.1] shadow-2xs hover:border-slate-400 dark:hover:border-white/[0.24]"
                          )}
                          leftIcon={<Edit3 className="w-3 h-3 text-teal-500" />}
                        >
                          Edit
                        </Button>
                      </div>
                      {languages.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {languages.map((l, idx) => (
                            <span
                              key={idx}
                              className={cn(
                                "px-2 py-0.5 text-[11px] font-medium",
                                isRetro
                                  ? "border border-slate-900 bg-teal-100 text-slate-950 font-mono shadow-[1px_1px_0px_0px_#0f172a]"
                                  : "rounded-lg bg-slate-100/80 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-300"
                              )}
                            >
                              {l.language} ({l.proficiency})
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className={cn("text-xs text-slate-400 dark:text-slate-500 italic pt-1", isRetro && "font-mono")}>Optional • None added</p>
                      )}
                    </div>
                  </Card>
                </div>

                {/* Prominent Milestone Banner */}
                <Card
                  variant={isRetro ? 'retro' : 'default'}
                  className={cn(
                    "p-5 sm:p-6 relative overflow-hidden transition-all",
                    isRetro
                      ? "border-2 border-slate-900 bg-amber-100 text-slate-950 shadow-[4px_4px_0px_0px_#0f172a]"
                      : "rounded-2xl bg-gradient-to-br from-indigo-50/50 via-white to-emerald-50/40 dark:from-[#0C101A] dark:via-[#0E1524] dark:to-[#0B1A18] border border-slate-300 dark:border-white/[0.16] shadow-xs"
                  )}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                    <div className="space-y-2 max-w-xl">
                      <div className="flex items-center gap-2">
                        <span className={cn(
                          "inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold",
                          isRetro
                            ? "border border-slate-900 bg-emerald-300 text-slate-950 font-mono"
                            : "rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-500/20"
                        )}>
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                          <span>All Core Information Complete</span>
                        </span>
                      </div>
                      <h3 className={cn(
                        "text-base sm:text-lg font-bold text-slate-900 dark:text-white",
                        isRetro && "font-mono uppercase"
                      )}>
                        Your Resume Information is Verified
                      </h3>
                      <p className={cn(
                        "text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-normal",
                        isRetro && "font-mono text-slate-700 dark:text-slate-300"
                      )}>
                        All 9 sections have been validated and formatted for your chosen template. Click Next below to open the Live Studio to customize typography, layout, and preview your single-page document.
                      </p>
                    </div>

                    <div className="shrink-0 flex items-center gap-3">
                      <div className={cn(
                        "px-4 py-3 flex items-center gap-3",
                        isRetro
                          ? "border-2 border-slate-900 bg-emerald-200 text-slate-950 font-mono shadow-[2px_2px_0px_0px_#0f172a]"
                          : "rounded-xl bg-emerald-500/10 border border-emerald-500/25"
                      )}>
                        <div className="w-9 h-9 rounded-lg bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-2xs">
                          <CheckCircle2 className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">9 / 9 Formatted</p>
                          <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">Ready for Studio</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          )}

          {/* Validation Error Alert Banner */}
          {validationError && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center justify-between gap-3 animate-in fade-in duration-150">
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />
                <span className="truncate">{validationError}</span>
              </div>
              <button
                type="button"
                onClick={() => setValidationError(null)}
                className="text-rose-500 hover:text-rose-700 font-bold text-xs cursor-pointer flex-shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Bottom Step Actions: Previous & Continue */}
          <div className="pt-6 border-t border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between gap-4">
            <Button
              type="button"
              onClick={handlePrev}
              disabled={currentStep === 1}
              variant={isRetro ? 'retro' : 'secondary'}
              size="md"
              leftIcon={<ChevronLeft className="w-4 h-4" />}
            >
              Previous Step
            </Button>

            <div className="flex items-center gap-3">
              <span className={cn(
                "text-xs font-mono hidden sm:inline",
                isRetro ? "text-slate-900 dark:text-white font-bold" : "text-slate-400"
              )}>
                Section {currentStep} of 10
              </span>
              <Button
                type="button"
                onClick={handleNext}
                variant={currentStep === 10 ? (isRetro ? 'retro-emerald' : 'emerald') : (isRetro ? 'retro-indigo' : 'primary')}
                size="md"
                className="font-semibold shadow-xs"
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {currentStep === 10 ? (
                  <>
                    <span className="hidden xs:inline">Proceed to Step 3: </span>Live Editor
                  </>
                ) : (
                  'Next'
                )}
              </Button>
            </div>
          </div>
        </Card>

        {/* Right: Sticky Live Real-Time Preview Canvas */}
        {showLivePreview && (
          <div className="hidden lg:flex lg:col-span-4 xl:col-span-5 flex-col sticky top-4 h-[calc(100vh-140px)] bg-[#F8FAFC] dark:bg-[#070A11] border border-slate-200/90 dark:border-white/[0.08] rounded-2xl overflow-hidden shadow-sm">
            {/* Top Preview Control Strip */}
            <div className="px-3.5 py-2.5 bg-white/95 dark:bg-[#0C101A]/95 border-b border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between gap-2 z-10 backdrop-blur-md">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                  Real-Time Preview
                </span>
                <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 rounded-md border border-indigo-200/60 dark:border-indigo-500/20 capitalize truncate">
                  {design.template || 'Stockholm'}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-1 bg-slate-100/90 dark:bg-white/[0.05] p-1 rounded-xl border border-slate-200/80 dark:border-white/[0.08] text-xs shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setPreviewZoom((z) => Math.max(0.35, Math.round((z - 0.05) * 100) / 100))}
                    className="w-5 h-5 flex items-center justify-center rounded text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    title="Zoom Out"
                  >
                    -
                  </button>
                  <span className="text-[10px] font-mono font-bold min-w-[32px] text-center text-slate-700 dark:text-slate-200">
                    {Math.round(previewZoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewZoom((z) => Math.min(1.1, Math.round((z + 0.05) * 100) / 100))}
                    className="w-5 h-5 flex items-center justify-center rounded text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    title="Zoom In"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (saveNow) saveNow();
                    setViewMode('editor');
                    navigate('/app/career/resume-builder/edit');
                  }}
                  className="p-1.5 rounded-xl border border-slate-200/80 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer shadow-2xs"
                  title="Open Live Editor Studio"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Scrollable Document Canvas */}
            <div className="flex-1 overflow-auto custom-scrollbar p-3 flex justify-center items-start bg-slate-100/60 dark:bg-black/30">
              <div
                style={{
                  transform: `scale(${previewZoom})`,
                  transformOrigin: 'top center',
                  transition: 'transform 0.15s ease-out',
                }}
                className="shadow-xl rounded-sm my-1"
              >
                <ResumePreviewDocument resume={resume} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

