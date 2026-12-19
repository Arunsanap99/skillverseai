import React from 'react';
import { Avatar, SectionShell, SkillChip, ProjectCard } from './shared';

/**
 * Classic Minimal — centered-hero, sans, single column, restrained.
 */
export const MinimalProfessionalTemplate = ({ data }) => {
  const p = data.personalInfo;
  return (
    <div className="mx-auto max-w-2xl px-5 py-10 text-center text-slate-800 dark:text-slate-100">
      <SectionShell id="hero">
        <Avatar name={p.fullName} src={p.avatarUrl} className="mx-auto h-20 w-20 text-xl" />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">{p.fullName || 'Your Name'}</h1>
        {p.headline && <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-300">{p.headline}</p>}
        {p.bio && <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">{p.bio}</p>}
      </SectionShell>

      <SectionShell id="about" title="About">
        <p className="text-left text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {p.bio || 'Add a short bio in your profile to fill this section.'}
        </p>
      </SectionShell>

      <SectionShell id="skills" title="Skills">
        <div className="flex flex-wrap justify-center gap-1.5">
          {data.skills.slice(0, 12).map((s, i) => (
            <SkillChip key={s.id || i} label={s.name || s} verified={s.verified} />
          ))}
        </div>
      </SectionShell>

      <SectionShell id="projects" title="Projects">
        <div className="space-y-3 text-left">
          {data.projects.slice(0, 3).map((proj) => (
            <ProjectCard key={proj.id} project={proj} />
          ))}
          {data.projects.length === 0 && (
            <p className="text-xs text-slate-500 dark:text-slate-400">No projects added yet.</p>
          )}
        </div>
      </SectionShell>

      <SectionShell id="contact" title="Contact">
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
          {p.email && <span>{p.email}</span>}
          {p.location && <span>{p.location}</span>}
          {p.github && <a href={p.github} target="_blank" rel="noreferrer" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">GitHub</a>}
        </div>
      </SectionShell>
    </div>
  );
};

export default MinimalProfessionalTemplate;