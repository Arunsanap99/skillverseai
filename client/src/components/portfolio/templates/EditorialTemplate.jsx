import React from 'react';
import { Avatar, SectionShell, SkillChip, ProjectCard } from './shared';

/**
 * Editorial Minimal — editorial-column, serif headings, asymmetric project blocks.
 * Uses a serif stack via inline font-family to stay dependency-free.
 */
export const EditorialTemplate = ({ data }) => {
  const p = data.personalInfo;
  const serif = { fontFamily: 'Georgia, "Times New Roman", serif' };
  return (
    <div className="mx-auto max-w-3xl px-6 py-10 text-slate-800 dark:text-slate-100">
      <div className="text-center">
        <Avatar name={p.fullName} src={p.avatarUrl} className="mx-auto h-16 w-16 text-lg" />
        <h1 style={serif} className="mt-3 text-3xl font-bold tracking-tight">{p.fullName || 'Your Name'}</h1>
        {p.headline && <p className="mt-1 text-sm uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">{p.headline}</p>}
      </div>

      <SectionShell id="about" title="About">
        <p style={serif} className="text-base leading-relaxed text-slate-700 dark:text-slate-300 first-letter:text-2xl first-letter:font-bold first-letter:text-slate-900 dark:first-letter:text-white">
          {p.bio || 'Write a short bio in your profile to begin.'}
        </p>
      </SectionShell>

      <SectionShell id="projects" title="Selected Work">
        <div className="space-y-5">
          {data.projects.slice(0, 3).map((proj, i) => {
              const isEven = i % 2 === 0;
              return (
                <article key={proj.id} className="grid gap-2 border-t border-slate-200 pt-4 dark:border-slate-700 sm:grid-cols-12 sm:items-start">
                  <h3 style={serif} className={`text-lg font-semibold text-slate-900 dark:text-slate-100 ${isEven ? 'sm:col-span-4' : 'sm:col-span-7'}`}>
                    {proj.title}
                  </h3>
                  <div className={isEven ? 'sm:col-span-8' : 'sm:col-span-5'}>
                    <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{proj.description}</p>
                    {projectTech(proj)}
                  </div>
                </article>
              );
            })}
          {data.projects.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400">No projects yet.</p>}
        </div>
      </SectionShell>

      <SectionShell id="skills" title="Skills">
        <div className="flex flex-wrap gap-1.5">
          {data.skills.slice(0, 12).map((s, i) => (
            <SkillChip key={s.id || i} label={s.name || s} verified={s.verified} />
          ))}
        </div>
      </SectionShell>

      <SectionShell id="contact" title="Contact">
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
          {p.email && <span>{p.email}</span>}
          {p.location && <span>{p.location}</span>}
        </div>
      </SectionShell>
    </div>
  );
};

const projectTech = (proj) =>
  proj.technologies && proj.technologies.length > 0 ? (
    <div className="mt-2 flex flex-wrap gap-1">
      {proj.technologies.slice(0, 5).map((t) => (
        <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-700/60 dark:text-slate-300">{t}</span>
      ))}
    </div>
  ) : null;

export default EditorialTemplate;