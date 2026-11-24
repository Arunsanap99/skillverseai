import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  Trophy,
  User,
  FileText,
  Briefcase,
  GraduationCap,
  Code2,
  Layers,
  Award,
  BookOpen,
  Globe,
  BookMarked,
  CheckCircle2,
  ChevronsUpDown,
} from 'lucide-react';
import { useResumeStore } from '../../stores/useResumeStore';
import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';

// Section Components
import { PersonalSection } from './sections/PersonalSection';
import { SummarySection } from './sections/SummarySection';
import { EducationSection } from './sections/EducationSection';
import { SkillsSection } from './sections/SkillsSection';
import { ExperienceSection } from './sections/ExperienceSection';
import { ProjectsSection } from './sections/ProjectsSection';
import { AchievementsSection } from './sections/AchievementsSection';
import { CertificationsSection } from './sections/CertificationsSection';
import { CoursesSection } from './sections/CoursesSection';
import { ExtracurricularSection } from './sections/ExtracurricularSection';
import { PublicationsSection } from './sections/PublicationsSection';
import { LanguagesSection } from './sections/LanguagesSection';
import { CustomSectionItem } from './sections/CustomSectionItem';
import { AddSectionModal } from './sections/AddSectionModal';

const SECTION_ICONS = {
  personal: User,
  summary: FileText,
  experience: Briefcase,
  education: GraduationCap,
  skills: Code2,
  projects: Layers,
  certifications: Award,
  achievements: Trophy,
  courses: BookOpen,
  extracurricular: Globe,
  publications: BookMarked,
};

const SECTION_LABELS = {
  personal: 'Personal',
  summary: 'Summary',
  experience: 'Experience',
  education: 'Education',
  skills: 'Skills',
  projects: 'Projects',
  certifications: 'Certifications',
  achievements: 'Achievements',
  courses: 'Courses',
  extracurricular: 'Activities',
  publications: 'Publications',
};

export const ResumeWriteWorkspace = () => {
  const { resume, moveSectionUp, moveSectionDown } = useResumeStore();
  const [isAddSectionOpen, setIsAddSectionOpen] = useState(false);
  const [activeNavKey, setActiveNavKey] = useState('personal');
  const [areAllExpanded, setAreAllExpanded] = useState(false);

  const handleToggleExpandAll = () => {
    if (areAllExpanded) {
      window.dispatchEvent(new CustomEvent('collapse-all-resume-sections'));
      setAreAllExpanded(false);
    } else {
      window.dispatchEvent(new CustomEvent('expand-all-resume-sections'));
      setAreAllExpanded(true);
    }
  };

  const sectionOrder = resume.sectionOrder || [];
  const customSections = resume.customSections || [];

  // Real-time resume readiness score calculation
  const scoreInfo = useMemo(() => {
    let score = 0;
    const personal = resume.personal || {};
    const summary = (resume.summary || '').trim();
    const exp = resume.experience || [];
    const edu = resume.education || [];
    const skills = resume.skills || [];

    // Personal details (25 pts)
    const hasName = Boolean(personal.fullName && personal.fullName.trim().length >= 3);
    const hasTitle = Boolean(
      (personal.headline && personal.headline.trim().length >= 3) ||
      (personal.jobTarget && personal.jobTarget.trim().length >= 3)
    );
    const hasContact = Boolean(personal.email && personal.email.includes('@'));
    if (hasName) score += 10;
    if (hasTitle) score += 10;
    if (hasContact) score += 5;

    // Summary (15 pts)
    if (summary.length >= 40) score += 15;
    else if (summary.length > 0) score += 5;

    // Experience (25 pts)
    if (exp.length >= 2) score += 25;
    else if (exp.length === 1) score += 15;

    // Education (15 pts)
    if (edu.length >= 1) score += 15;

    // Skills (20 pts)
    const totalSkills = skills.reduce(
      (acc, s) => acc + (s.skills ? s.skills.length : 0),
      0
    );
    if (totalSkills >= 5) score += 20;
    else if (totalSkills > 0) score += 10;

    score = Math.min(100, score);

    // Next best action recommendation
    let nextAction = null;
    if (!hasTitle) {
      nextAction = { label: 'Add job target', points: 10, sectionKey: 'personal' };
    } else if (!hasContact) {
      nextAction = { label: 'Add email & phone', points: 5, sectionKey: 'personal' };
    } else if (summary.length < 40) {
      nextAction = { label: 'Add professional summary', points: 15, sectionKey: 'summary' };
    } else if (exp.length === 0) {
      nextAction = { label: 'Add work experience', points: 25, sectionKey: 'experience' };
    } else if (totalSkills < 5) {
      nextAction = { label: 'Add core skills', points: 10, sectionKey: 'skills' };
    } else if (edu.length === 0) {
      nextAction = { label: 'Add education', points: 15, sectionKey: 'education' };
    }

    return { score, nextAction };
  }, [resume]);

  const handleScrollToSection = (key) => {
    setActiveNavKey(key);
    window.dispatchEvent(new CustomEvent('open-resume-section', { detail: { id: key } }));
    const el = document.getElementById(`sec-${key}`) || document.getElementById(`section-${key}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Scroll spy to dynamically track active section in view
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible) {
          const key = visible.target.id.replace('sec-', '');
          setActiveNavKey(key);
        }
      },
      { rootMargin: '-70px 0px -70% 0px', threshold: 0 }
    );

    sectionOrder.forEach((key) => {
      const el = document.getElementById(`sec-${key}`);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [sectionOrder]);

  const renderSection = (sectionKey, index) => {
    const isFirst = index === 0;
    const isLast = index === sectionOrder.length - 1;

    const moveUp = !isFirst ? () => moveSectionUp(sectionKey) : undefined;
    const moveDown = !isLast ? () => moveSectionDown(sectionKey) : undefined;

    if (sectionKey.startsWith('custom_')) {
      const customSec = customSections.find((s) => s.id === sectionKey);
      if (!customSec) return null;
      return (
        <CustomSectionItem
          key={sectionKey}
          section={customSec}
          onMoveUp={moveUp}
          onMoveDown={moveDown}
        />
      );
    }

    switch (sectionKey) {
      case 'personal':
        return <PersonalSection key="personal" onMoveUp={moveUp} onMoveDown={moveDown} />;
      case 'summary':
        return <SummarySection key="summary" onMoveUp={moveUp} onMoveDown={moveDown} />;
      case 'education':
        return <EducationSection key="education" onMoveUp={moveUp} onMoveDown={moveDown} />;
      case 'skills':
        return <SkillsSection key="skills" onMoveUp={moveUp} onMoveDown={moveDown} />;
      case 'experience':
        return <ExperienceSection key="experience" onMoveUp={moveUp} onMoveDown={moveDown} />;
      case 'projects':
        return <ProjectsSection key="projects" onMoveUp={moveUp} onMoveDown={moveDown} />;
      case 'achievements':
        return <AchievementsSection key="achievements" onMoveUp={moveUp} onMoveDown={moveDown} />;
      case 'certifications':
        return <CertificationsSection key="certifications" onMoveUp={moveUp} onMoveDown={moveDown} />;
      case 'languages':
        return <LanguagesSection key="languages" onMoveUp={moveUp} onMoveDown={moveDown} />;
      case 'courses':
        return <CoursesSection key="courses" onMoveUp={moveUp} onMoveDown={moveDown} />;
      case 'extracurricular':
        return <ExtracurricularSection key="extracurricular" onMoveUp={moveUp} onMoveDown={moveDown} />;
      case 'publications':
        return <PublicationsSection key="publications" onMoveUp={moveUp} onMoveDown={moveDown} />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-3.5 pb-16">
      {/* 1. Sticky Quick-Jump Section Navigator (Sleek Horizontal Pills) */}
      <div className="sticky top-0 z-10 py-1.5 -my-1.5 backdrop-blur-md border-b bg-white/95 dark:bg-[#0C101A]/95 border-slate-200/80 dark:border-white/[0.08] transition-colors">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 px-0.5">
          {sectionOrder.map((key) => {
            const Icon = SECTION_ICONS[key] || FileText;
            const label =
              SECTION_LABELS[key] ||
              (key.startsWith('custom_')
                ? customSections.find((c) => c.id === key)?.title || 'Custom'
                : key);
            const isActive = activeNavKey === key;

            return (
              <button
                key={key}
                type="button"
                onClick={() => handleScrollToSection(key)}
                className={cn(
                  'h-7 px-2.5 text-xs font-medium whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 flex-shrink-0 rounded-md',
                  isActive
                    ? 'bg-indigo-600 text-white shadow-2xs font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 bg-slate-50 dark:bg-white/[0.03] hover:bg-indigo-50/80 dark:hover:bg-indigo-500/10 border border-slate-200/80 dark:border-white/[0.06]'
                )}
              >
                <Icon className={cn('w-3.5 h-3.5', isActive ? 'text-white' : 'text-slate-400')} />
                <span>{label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setIsAddSectionOpen(true)}
            className="h-7 px-2.5 text-xs font-medium whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 flex-shrink-0 rounded-md text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 border border-dashed border-indigo-300/80 dark:border-indigo-500/30"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>

          <button
            type="button"
            onClick={handleToggleExpandAll}
            title={areAllExpanded ? 'Collapse all sections' : 'Expand all sections'}
            className="h-7 px-2.5 text-xs font-medium whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 flex-shrink-0 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-50 dark:bg-white/[0.03] hover:bg-slate-100 dark:hover:bg-white/[0.07] border border-slate-200/80 dark:border-white/[0.08]"
          >
            <ChevronsUpDown className="w-3.5 h-3.5 text-slate-400" />
            <span>{areAllExpanded ? 'Collapse All' : 'Expand All'}</span>
          </button>
        </div>
      </div>

      {/* 2. Compact Resume Readiness Banner */}
      <div className="px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap rounded-xl border border-slate-300 dark:border-white/[0.16] bg-white dark:bg-[#0C101A] shadow-2xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'px-2 py-0.5 font-semibold text-xs border rounded-md shadow-2xs',
                scoreInfo.score >= 80
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
                  : scoreInfo.score >= 50
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30'
                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30'
              )}
            >
              {scoreInfo.score}%
            </span>
            <span className="text-xs font-semibold tracking-tight text-slate-800 dark:text-slate-200 hidden sm:inline">
              Resume Readiness
            </span>
          </div>

          {/* Micro Progress Bar */}
          <div className="w-20 sm:w-28 overflow-hidden flex-shrink-0 h-1.5 rounded-full bg-slate-100 dark:bg-white/[0.06]">
            <div
              className={cn(
                'h-full transition-all duration-300 rounded-full',
                scoreInfo.score >= 80
                  ? 'bg-emerald-500'
                  : scoreInfo.score >= 50
                  ? 'bg-amber-500'
                  : 'bg-rose-500'
              )}
              style={{ width: `${Math.max(8, scoreInfo.score)}%` }}
            />
          </div>
        </div>

        {/* Right Side: Next Action / Completion Status */}
        <div className="flex items-center gap-2.5">
          {scoreInfo.nextAction ? (
            <button
              type="button"
              onClick={() => handleScrollToSection(scoreInfo.nextAction.sectionKey)}
              className="text-xs font-medium cursor-pointer flex items-center gap-1.5 transition-all shadow-2xs truncate rounded-md text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 bg-indigo-50/80 dark:bg-indigo-500/10 px-2.5 py-1 border border-indigo-200/70 dark:border-indigo-500/25"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
              <span className="truncate">{scoreInfo.nextAction.label}</span>
              <span className="font-mono text-[10px] font-bold text-indigo-600 dark:text-indigo-400 flex-shrink-0">
                +{scoreInfo.nextAction.points}%
              </span>
            </button>
          ) : (
            <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span className="hidden sm:inline">All core sections complete</span>
            </span>
          )}
        </div>
      </div>

      {/* 3. Dynamic Ordered Sections List */}
      <div className="space-y-4">
        {sectionOrder.map((secKey, idx) => (
          <div key={secKey} id={`sec-${secKey}`} className="scroll-mt-16">
            {renderSection(secKey, idx)}
          </div>
        ))}
      </div>

      {/* 4. Add Section Action Button */}
      <div className="pt-2">
        <button
          type="button"
          onClick={() => setIsAddSectionOpen(true)}
          className="w-full h-9 rounded-lg border border-dashed border-slate-300 dark:border-white/15 hover:border-indigo-500/50 hover:bg-indigo-50/20 dark:hover:bg-indigo-500/10 text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <Plus className="w-3.5 h-3.5 text-indigo-500" />
          <span>Add or Enable Section</span>
        </button>
      </div>

      {/* Add Section Modal */}
      <AddSectionModal
        isOpen={isAddSectionOpen}
        onClose={() => setIsAddSectionOpen(false)}
      />
    </div>
  );
};
