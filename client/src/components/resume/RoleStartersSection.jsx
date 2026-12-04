import React, { useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Code2,
  Cpu,
  Eye,
  FileText,
  GraduationCap,
  Layers,
  User,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { RESUME_EXAMPLES_DATA } from '../../data/resumeExamplesData';
import { useResumeStore } from '../../stores/useResumeStore';
import { getTemplateDefaultDesign } from '../../services/resumeService';
import { TemplatePreviewModal } from './templates/TemplatePreviewModal';
import { cn } from '../../utils/cn';

const ROLE_UI_META = {
  ex_fullstack: {
    displayTitle: 'Full-Stack Software Engineer',
    sampleProfileLabel: 'Full-Stack Software Engineer',
    shortDescription:
      'Build and ship scalable, end-to-end web applications with modern technologies.',
    skillBadges: ['React.js', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Redux Toolkit'],
    Icon: Code2,
    LevelIcon: Briefcase,
    iconTileClass:
      'bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] border-[#60A5FA]/35 text-white shadow-[0_6px_18px_rgba(37,99,235,0.35)]',
    hoverBorderClass: 'hover:border-[#5064F5]/65 dark:hover:border-[#5064F5]/75',
  },
  ex_ai_ml: {
    displayTitle: 'AI / Machine Learning Engineer',
    sampleProfileLabel: 'AI / Machine Learning Engineer',
    shortDescription:
      'Design, build, and deploy AI/ML solutions using modern models and tooling.',
    skillBadges: ['PyTorch', 'Hugging Face', 'LangChain', 'LlamaIndex', 'LoRA / QLoRA'],
    Icon: Cpu,
    LevelIcon: User,
    iconTileClass:
      'bg-gradient-to-br from-[#6366F1] to-[#4338CA] border-[#A78BFA]/35 text-white shadow-[0_6px_18px_rgba(99,102,241,0.35)]',
    hoverBorderClass: 'hover:border-violet-500/65 dark:hover:border-violet-400/75',
  },
  ex_fresher: {
    displayTitle: 'Computer Science Graduate / Fresher',
    sampleProfileLabel: 'CS Graduate / Fresher',
    shortDescription:
      'A strong, industry-ready resume for CS graduates and early-career roles.',
    skillBadges: ['DSA', 'OOP', 'DBMS', 'Operating Systems', 'Computer Networks'],
    Icon: GraduationCap,
    LevelIcon: GraduationCap,
    iconTileClass:
      'bg-gradient-to-br from-[#0D9488] to-[#115E59] border-[#2DD4BF]/35 text-white shadow-[0_6px_18px_rgba(20,184,166,0.32)]',
    hoverBorderClass: 'hover:border-teal-500/65 dark:hover:border-teal-400/75',
  },
};

export const RoleStartersSection = ({
  variant = 'landing', // 'landing' | 'gallery'
  onStarterLoaded = null,
}) => {
  const navigate = useNavigate();
  const importParsedResume = useResumeStore((state) => state.importParsedResume);
  const setViewMode = useResumeStore((state) => state.setViewMode);
  const [loadingStarterId, setLoadingStarterId] = useState(null);
  const [previewExample, setPreviewExample] = useState(null);

  const handleUseRoleStarter = (example) => {
    setLoadingStarterId(example.id);
    const meta = ROLE_UI_META[example.id];
    const starterTitle = `${meta?.displayTitle || example.title} Resume`;

    importParsedResume(
      {
        ...example,
        isRoleStarter: true,
      },
      starterTitle
    );

    setTimeout(() => {
      setLoadingStarterId(null);
      if (onStarterLoaded) {
        onStarterLoaded();
      } else {
        setViewMode('editor');
        navigate('/app/career/resume-builder/edit');
      }
    }, 120);
  };

  const buildStarterPreviewResume = (example) => {
    if (!example) return null;
    const tplId = example.templateId || 'ats';
    const baseDesign = getTemplateDefaultDesign(tplId);
    return {
      ...example,
      personal: { ...example.personal },
      sectionOrder: [
        'personal',
        'summary',
        'experience',
        'education',
        'skills',
        'projects',
        'certifications',
        'achievements',
      ],
      sectionVisibility: {
        personal: true,
        summary: true,
        experience: true,
        education: true,
        skills: true,
        projects: true,
        certifications: true,
        achievements: true,
      },
      design: {
        ...baseDesign,
        template: tplId,
        accentColor: example.accentColor || baseDesign?.accentColor || '#5064F5',
        fontFamily: example.fontFamily || baseDesign?.fontFamily || 'Inter',
        bodyFontSize: 10.5,
        headingFontSize: 13,
        sectionTitleFontSize: 12,
        nameFontSize: 24,
        pageMargins: 14,
        sectionSpacing: 12,
        lineHeight: 1.4,
      },
    };
  };

  const isLanding = variant === 'landing';

  const headerContent = (
    <div className="space-y-2.5">
      <div className="space-y-1">
        <h2 className="text-[22px] sm:text-[26px] font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
          Role-Specific Resume Starters
        </h2>
        <p className="text-sm text-[#64748B] dark:text-[#A8B5CA] max-w-2xl">
          Start with a resume tailored to your career path.
        </p>
      </div>
      <div>
        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[10px] bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] shadow-2xs">
          <Layers className="w-3.5 h-3.5 text-[#5064F5]" />
          <span>3 curated profiles</span>
        </span>
      </div>
    </div>
  );

  const cardsGrid = (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
      {RESUME_EXAMPLES_DATA.map((example, idx) => {
        const meta = ROLE_UI_META[example.id] || ROLE_UI_META.ex_fullstack;
        const Icon = meta.Icon;
        const LevelIcon = meta.LevelIcon;
        const displayTitle = meta.displayTitle || example.title;
        const displayDescription = meta.shortDescription || example.shortDescription;
        const sampleLabel = meta.sampleProfileLabel || example.title;
        const topSkills = meta.skillBadges || [];
        const isLoading = loadingStarterId === example.id;

        return (
          <motion.article
            key={example.id}
            initial={isLanding ? { opacity: 0, y: 10 } : false}
            whileInView={isLanding ? { opacity: 1, y: 0 } : undefined}
            whileHover={{ y: -3 }}
            viewport={isLanding ? { once: true, amount: 0.2 } : undefined}
            transition={{ duration: 0.22, delay: idx * 0.04 }}
            className={cn(
              'group relative h-full flex flex-col justify-between rounded-[16px] p-5 bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] shadow-[0_2px_10px_rgba(15,23,42,0.03)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.22)] transition-all duration-200 hover:shadow-[0_14px_30px_rgba(15,23,42,0.09)] dark:hover:shadow-[0_16px_36px_rgba(0,0,0,0.42)]',
              meta.hoverBorderClass
            )}
          >
            {/* Top + Middle Content */}
            <div className="flex flex-col gap-4">
              {/* Top Row: Gradient Square Icon + 2-Line Role Title & Level Pill */}
              <div className="flex items-start gap-3.5">
                <div
                  className={cn(
                    'w-14 h-14 rounded-[14px] border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105',
                    meta.iconTileClass
                  )}
                >
                  <Icon className="w-7 h-7" />
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <h3 className="text-[16.5px] font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug tracking-tight">
                    {displayTitle}
                  </h3>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] text-xs font-medium bg-[#F8FAFC] dark:bg-[#1B2436] text-[#475569] dark:text-[#CBD5E1] border border-[#DCE3EE] dark:border-[#303C50]">
                    <LevelIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>{example.level}</span>
                  </span>
                </div>
              </div>

              {/* Description */}
              <p className="text-[13.5px] leading-[1.52] text-[#64748B] dark:text-[#A8B5CA]">
                {displayDescription}
              </p>

              {/* Sample Profile Pill (Click to Preview Resume Sheet) */}
              <button
                type="button"
                onClick={() => setPreviewExample(example)}
                title="Click to preview sample profile resume"
                className="group/sample w-full flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] bg-[#F8FAFC] dark:bg-[#111A29] border border-[#DCE3EE] dark:border-[#303C50] hover:border-[#5064F5]/60 transition-colors text-left cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <FileText className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A8B5CA] shrink-0" />
                  <span className="text-xs text-[#64748B] dark:text-[#A8B5CA] truncate">
                    Sample profile:{' '}
                    <strong className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {sampleLabel}
                    </strong>
                  </span>
                </span>
                <Eye className="w-3.5 h-3.5 text-[#5064F5] opacity-0 group-hover/sample:opacity-100 transition-opacity shrink-0" />
              </button>

              {/* Key Skills Section */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Key Skills
                </h4>
                <div className="flex flex-wrap gap-2">
                  {topSkills.map((skill) => (
                    <span
                      key={skill}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-[#F8FAFC] dark:bg-[#1B2436] text-[#334155] dark:text-[#E2E8F0] border border-[#DCE3EE] dark:border-[#303C50] whitespace-nowrap"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom Full-Width Primary Button */}
            <div className="mt-5">
              <button
                type="button"
                onClick={() => handleUseRoleStarter(example)}
                disabled={isLoading}
                className="w-full h-11 px-4 rounded-[10px] bg-[#5064F5] hover:bg-[#4356E0] text-white text-[13px] font-semibold flex items-center justify-between shadow-[0_4px_16px_rgba(80,100,245,0.28)] hover:shadow-[0_6px_20px_rgba(80,100,245,0.38)] transition-all cursor-pointer active:scale-[0.98] disabled:opacity-60"
              >
                <span className="flex items-center gap-2">
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>{isLoading ? 'Loading template...' : 'Use role template'}</span>
                </span>
                <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>
          </motion.article>
        );
      })}
    </div>
  );

  const previewModal = (
    <TemplatePreviewModal
      isOpen={Boolean(previewExample)}
      onClose={() => setPreviewExample(null)}
      templateId={previewExample?.templateId}
      accentColor={previewExample?.accentColor}
      customResume={buildStarterPreviewResume(previewExample)}
      onApply={() => {
        if (previewExample) handleUseRoleStarter(previewExample);
      }}
    />
  );

  if (isLanding) {
    return (
      <>
        <section className="py-8 sm:py-10 border-t border-[#DCE3EE] dark:border-[#303C50]">
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 space-y-5">
            {headerContent}
            {cardsGrid}
          </div>
        </section>
        {previewModal}
      </>
    );
  }

  return (
    <>
      <section className="pt-6 border-t border-[#DCE3EE] dark:border-[#303C50] space-y-5">
        {headerContent}
        {cardsGrid}
      </section>
      {previewModal}
    </>
  );
};
