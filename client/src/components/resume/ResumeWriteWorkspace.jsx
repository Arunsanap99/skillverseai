import React, { useState, useMemo } from 'react';
import { Plus } from 'lucide-react';
import { useResumeStore } from '../../stores/useResumeStore';

import { SectionRequest } from './sections/SectionContainer';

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

const SECTION_LABELS = {
  personal: 'Personal details',
  languages: 'Languages',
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
  const [request, setRequest] = useState(null);
  const customSections = resume.customSections || [];
  const sectionOrder = (resume.sectionOrder?.length ? resume.sectionOrder : Object.keys(SECTION_LABELS))
    .filter(key => Object.hasOwn(SECTION_LABELS, key) || customSections.some(item => item.id === key));
  for (const key of Object.keys(SECTION_LABELS)) {
    if (resume.sectionVisibility?.[key] && !sectionOrder.includes(key)) sectionOrder.push(key);
  }
  const selectSection = key => setRequest({ key });

  // Real-time resume readiness score calculation
  const scoreInfo = useMemo(() => {
    let score = 0;
    const personal = resume.personal || {};
    const summary = (resume.summary || '').trim();
    const exp = (resume.experience || []).filter(item => item.company || item.position);
    const edu = (resume.education || []).filter(item => item.institution || item.degree);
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
    } else if (!hasName) {
      nextAction = { label: 'Add your name', points: 10, sectionKey: 'personal' };
    } else if (!hasContact) {
      nextAction = { label: 'Add email', points: 5, sectionKey: 'personal' };
    } else if (summary.length < 40) {
      nextAction = { label: 'Add professional summary', points: summary ? 10 : 15, sectionKey: 'summary' };
    } else if (exp.length === 0) {
      nextAction = { label: 'Add work experience', points: 15, sectionKey: 'experience' };
    } else if (totalSkills < 5) {
      nextAction = { label: 'Add core skills', points: totalSkills ? 10 : 20, sectionKey: 'skills' };
    } else if (edu.length === 0) {
      nextAction = { label: 'Add education', points: 15, sectionKey: 'education' };
    }

    return { score, nextAction };
  }, [resume]);

  const renderSection = (sectionKey) => {
    const position = resume.sectionOrder?.indexOf(sectionKey) ?? -1;
    const isFirst = position <= 0;
    const isLast = position < 0 || position === resume.sectionOrder.length - 1;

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
    <div className="pb-5">
      <div className="flex items-center gap-2 px-1">
        <button
          type="button"
          onClick={() => {
            if (scoreInfo.nextAction) {
              selectSection(scoreInfo.nextAction.sectionKey);
            }
          }}
          title={scoreInfo.nextAction ? `Next: ${scoreInfo.nextAction.label} (+${scoreInfo.nextAction.points}%)` : 'ATS Ready'}
          disabled={!scoreInfo.nextAction}
          className="flex min-w-0 flex-1 items-center gap-2 py-3 text-sm"
        >
          <span className="rounded-md bg-indigo-50 px-2 py-1 font-semibold tabular-nums text-indigo-700 dark:bg-app-hover dark:text-app-text">{scoreInfo.score}%</span>
          <span className="text-slate-600 dark:text-slate-300">Resume score</span>
          {scoreInfo.nextAction && (
            <span className="ml-auto flex items-center gap-2 text-right text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              <span className="rounded bg-emerald-50 px-1.5 py-1 text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-300">+{scoreInfo.nextAction.points}%</span>
              {scoreInfo.nextAction.label}
            </span>
          )}
        </button>

        <button type="button" onClick={() => setIsAddSectionOpen(true)} aria-label="Add or enable section"
          title="Add or enable section" className="rounded-lg p-2 text-app-muted hover:bg-app-hover dark:text-app-text dark:hover:bg-app-hover">
          <Plus size={18} />
        </button>
      </div>

      <SectionRequest.Provider value={request}>
        <div className="space-y-3 pt-1">
          {sectionOrder.map(renderSection)}
        </div>
      </SectionRequest.Provider>

      {/* Add Section Modal */}
      <AddSectionModal
        isOpen={isAddSectionOpen}
        onSelect={selectSection}
        onClose={() => setIsAddSectionOpen(false)}
      />
    </div>
  );
};
