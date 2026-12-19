import React from 'react';
import { Avatar, SectionShell, SkillChip, ProjectCard } from './shared';

/**
 * Magazine Editorial — magazine-style grid with large headlines and drop-cap rhythm.
 */
export const MagazineTemplate = ({ data }) => {
  const p = data.personalInfo;
  const serif = { fontFamily: 'Georgia, "Times New Roman", serif' };
  return (
    <div className="mx-auto max-w-4xl px-6 py-10 text-slate-800 dark:text-slate-100">
      <div className="text-center mb-10">
        <Avatar name={p.fullName} src={p.avatarUrl} className="mx-auto h-16 w-16 text-lg" />
        <h1 style={serif} className="mt-3 text-4xl font-bold italic tracking-tight">
          {p.fullName || 'Your Name'}
        </h1>
        {p.headline && <p className="mt-2 text-sm uppercase tracking-[0.25em] text-slate-500 dark:text-slate-400">{p.headline}</p>}
      </div>

      <SectionShell id="about" title="About"><p style={serif} className="text-base leading-relaxed text-slate-700 dark:text-slate-300 first-letter:text-3xl first-letter:font-bold first-letter:text-slate-900 dark:first-letter:text-white">
        {p.bio || 'Write your story.'}
      </p></SectionShell>

      <SectionShell id="projects" title="Featured Work"><div className="space-y-6">
        {data.projects.slice(0, 3).map((proj, i) => (
          <article key={proj.id} className="grid gap-3 border-t border-slate-200 pt-6 dark:border-slate-700 sm:grid-cols-12 sm:items-start">
            <h3 style={serif} className={`text-2xl font-bold italic text-slate-900 dark:text-slate-100 sm:col-span-6`}>
              {proj.title}
            </h3>
            <div className="sm:col-span-6">
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{proj.description}</p>
              {proj.github && (
                <a href={proj.github} target="_blank" rel="noreferrer" className="mt-2 inline-block text-[11px] font-semibold uppercase tracking-wider text-indigo-600 hover:underline dark:text-indigo-400">
                  Source ↗
                </a>
              )}
            </div>
          </article>
        ))}
        {data.projects.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400">No projects yet.</p>}
      </div></SectionShell>

      <SectionShell id="skills" title="Skills"><div className="flex flex-wrap gap-1.5">
        {data.skills.slice(0, 12).map((s, i) => (
          <SkillChip key={s.id || i} label={s.name || s} verified={s.verified} />
        ))}
      </div></SectionShell>

      <SectionShell id="contact" title="Contact"><div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
        {p.email && <span>{p.email}</span>}
        {p.location && <span>{p.location}</span>}
      </div></SectionShell>
    </div>
  );
};

export default MagazineTemplate;
