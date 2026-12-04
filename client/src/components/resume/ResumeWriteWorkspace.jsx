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
    <div className="space-y-4 pb-12">
      {/* 1. Reference Header: Edit Resume + Dedicated Resume Readiness Strip */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-[10px] bg-[#5064F5]/12 border border-[#5064F5]/25 text-[#5064F5] dark:text-[#7B8CFF] flex items-center justify-center shrink-0">
          <FileText className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight leading-snug">
            Edit Resume
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#A8B5CA]">
            Build and refine your professional resume with a live preview.
          </p>
        </div>
      </div>

      {/* Dedicated Resume Readiness Banner Box */}
      <button
        type="button"
        onClick={() => {
          if (scoreInfo.nextAction) {
            handleScrollToSection(scoreInfo.nextAction.sectionKey);
          }
        }}
        title={scoreInfo.nextAction ? `Next: ${scoreInfo.nextAction.label} (+${scoreInfo.nextAction.points}%)` : 'ATS Ready'}
        className="w-full rounded-[12px] px-3.5 py-2.5 bg-[#F8FAFC] dark:bg-[#111A29] border border-[#DCE3EE] dark:border-[#303C50] hover:border-[#5064F5]/45 transition-colors flex items-center justify-between gap-3 cursor-pointer text-left"
      >
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            <span>Resume Readiness</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-[#1B2436] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#5064F5] to-[#6366F1] transition-all duration-300"
              style={{ width: `${Math.max(8, scoreInfo.score)}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={cn(
              'px-2 py-0.5 rounded-[7px] text-xs font-mono font-bold border',
              scoreInfo.score >= 80
                ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                : 'bg-[#5064F5]/12 border-[#5064F5]/30 text-[#5064F5]'
            )}
          >
            {scoreInfo.score}%
          </span>
          <span
            className={cn(
              'hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[7px] text-[11px] font-semibold border',
              scoreInfo.score >= 80
                ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                : 'bg-amber-500/12 border-amber-500/30 text-amber-600 dark:text-amber-400'
            )}
          >
            <CheckCircle2 className="w-3 h-3 shrink-0" />
            <span>{scoreInfo.score >= 80 ? 'ATS Ready' : 'In Progress'}</span>
          </span>
        </div>
      </button>

      {/* 2. Quick-Jump Section Pill Tab Bar */}
      <div className="sticky top-0 z-10 py-1 bg-white/95 dark:bg-[#161D2E]/95 backdrop-blur-md">
        <div className="flex items-center gap-1 p-1 rounded-[12px] bg-[#F8FAFC] dark:bg-[#111A29] border border-[#DCE3EE] dark:border-[#303C50] overflow-x-auto no-scrollbar">
          {sectionOrder.map((key) => {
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
                  'h-8 px-3 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center justify-center shrink-0 rounded-[9px]',
                  isActive
                    ? 'bg-[#5064F5] text-white shadow-[0_2px_10px_rgba(80,100,245,0.28)]'
                    : 'text-[#64748B] dark:text-[#A8B5CA] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-white/70 dark:hover:bg-[#1B2436]'
                )}
              >
                <span>{label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setIsAddSectionOpen(true)}
            title="Add or enable section"
            className="h-8 px-2.5 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 shrink-0 rounded-[9px] text-[#5064F5] hover:bg-[#5064F5]/10"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>

          <button
            type="button"
            onClick={handleToggleExpandAll}
            title={areAllExpanded ? 'Collapse all sections' : 'Expand all sections'}
            className="h-8 px-2.5 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 shrink-0 rounded-[9px] text-[#64748B] dark:text-[#A8B5CA] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-white/70 dark:hover:bg-[#1B2436]"
          >
            <ChevronsUpDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 3. Dynamic Ordered Section Accordion Cards */}
      <div className="space-y-3">
        {sectionOrder.map((secKey, idx) => (
          <div key={secKey} id={`sec-${secKey}`} className="scroll-mt-14">
            {renderSection(secKey, idx)}
          </div>
        ))}
      </div>

      {/* 4. Add Section Action Button */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => setIsAddSectionOpen(true)}
          className="w-full h-11 rounded-[14px] border border-dashed border-[#DCE3EE] dark:border-[#303C50] hover:border-[#5064F5] bg-[#F8FAFC]/80 dark:bg-[#1B2436]/55 hover:bg-[#5064F5]/[0.05] text-xs font-semibold text-[#64748B] dark:text-[#A8B5CA] hover:text-[#5064F5] flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4 text-[#5064F5]" />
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
