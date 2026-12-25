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
import { evaluateResume } from '../../utils/resumeChecker';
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

    return { score: evaluateResume(resume).score || 0, nextAction };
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

  const activeIdx = Math.max(0, sectionOrder.indexOf(activeNavKey));
  const currentKey = sectionOrder[activeIdx] || 'personal';
  const nextKey = activeIdx < sectionOrder.length - 1 ? sectionOrder[activeIdx + 1] : null;
  const prevKey = activeIdx > 0 ? sectionOrder[activeIdx - 1] : null;

  const getSectionLabel = (key) =>
    SECTION_LABELS[key] ||
    (key?.startsWith('custom_')
      ? customSections.find((c) => c.id === key)?.title || 'Custom'
      : key);

  return (
    <div className="flex flex-col min-h-full">
      {/* 1. Reference-style Top Score Strip + Thin Progress Bar */}
      <div className="-mx-3 sm:-mx-5 -mt-3 sm:-mt-5 px-4 sm:px-6 pt-3 pb-2.5 border-b border-[#DCE3EE] dark:border-[#303C50]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'px-2 py-0.5 rounded text-xs font-bold text-white tabular-nums',
                scoreInfo.score >= 75
                  ? 'bg-emerald-500'
                  : scoreInfo.score >= 40
                  ? 'bg-amber-500'
                  : 'bg-rose-500'
              )}
            >
              {scoreInfo.score}%
            </span>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Your resume score
            </span>
          </div>

          {scoreInfo.nextAction && (
            <button
              type="button"
              onClick={() => handleScrollToSection(scoreInfo.nextAction.sectionKey)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors"
            >
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 font-semibold text-[11px]">
                +{scoreInfo.nextAction.points}%
              </span>
              <span>{scoreInfo.nextAction.label}</span>
            </button>
          )}
        </div>
      </div>
      {/* Thin full-bleed progress line */}
      <div className="-mx-3 sm:-mx-5 h-[2px] bg-slate-200 dark:bg-white/[0.08] overflow-hidden mb-4">
        <div
          className={cn(
            'h-full transition-all duration-300',
            scoreInfo.score >= 75
              ? 'bg-emerald-500'
              : scoreInfo.score >= 40
              ? 'bg-amber-500'
              : 'bg-rose-500'
          )}
          style={{ width: `${scoreInfo.score}%` }}
        />
      </div>

      {/* 2. Compact Flat Section Navigation Strip */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-3 mb-4 border-b border-[#DCE3EE]/70 dark:border-[#303C50]/70">
        {sectionOrder.map((key) => {
          const label = getSectionLabel(key);
          const isActive = currentKey === key;

          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveNavKey(key)}
              className={cn(
                'px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer rounded-md shrink-0',
                isActive
                  ? 'bg-[#2563EB]/10 text-[#2563EB] dark:bg-[#3B82F6]/15 dark:text-[#60A5FA]'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              {label}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setIsAddSectionOpen(true)}
          title="Add or enable section"
          className="px-2 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer flex items-center gap-1 shrink-0 rounded-md text-[#2563EB] dark:text-[#60A5FA] hover:bg-[#2563EB]/10"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </div>

      {/* 3. Active Flat Section (No outer card) */}
      <div className="flex-1 pb-6">
        <div key={currentKey} id={`sec-${currentKey}`}>
          {renderSection(currentKey, activeIdx)}
        </div>
      </div>

      {/* 4. Sticky Bottom Navigation Footer (Next: Section) */}
      <div className="-mx-3 sm:-mx-5 -mb-3 sm:-mb-5 px-4 sm:px-6 py-3 mt-auto border-t border-[#DCE3EE] dark:border-[#303C50] bg-white/95 dark:bg-[#111524]/95 backdrop-blur-sm flex items-center justify-between gap-3">
        <div>
          {prevKey && (
            <button
              type="button"
              onClick={() => setActiveNavKey(prevKey)}
              className="px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              ← {getSectionLabel(prevKey)}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {nextKey ? (
            <button
              type="button"
              onClick={() => setActiveNavKey(nextKey)}
              className="px-4 py-2 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              Next: {getSectionLabel(nextKey)}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsAddSectionOpen(true)}
              className="px-4 py-2 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              + Add Section
            </button>
          )}
        </div>
      </div>

      {/* Add Section Modal */}
      <AddSectionModal
        isOpen={isAddSectionOpen}
        onClose={() => setIsAddSectionOpen(false)}
      />
    </div>
  );
};
