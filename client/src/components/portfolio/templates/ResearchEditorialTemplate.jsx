import React from 'react';
import { Avatar, SectionShell, SkillChip, ProjectCard } from './shared';

/**
 * Research Editorial — research-paper-style editorial layout for AI/ML publications and projects.
 */
export const ResearchEditorialTemplate = ({ data }) => {
  const p = data.personalInfo;
  const serif = { fontFamily: 'Georgia, "Times New Roman", serif' };
  return (
    <div className="mx-auto max-w-3xl px-6 py-10 text-slate-800 dark:text-slate-100">
      <div className="text-center mb-10">
        <Avatar name={p.fullName} src={p.avatarUrl} className="mx-auto h-16 w-16 text-lg" />
        <h1 style={serif} className="mt-3 text-3xl font-bold italic tracking-tight">
          {p.fullName || 'Your Name'}
        </h1>
        {p.headline && <p className="mt-2 text-sm uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">{p.headline}</p>}
      </div>

      <SectionShell id="about" title="Abstract"><p style={serif} className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 first-letter:text-2xl first-letter:font-bold first-letter:text-slate-900 dark:first-letter:text-white">
        {p.bio || 'Research statement goes here.'}
      </p></SectionShell>

      <SectionShell id="projects" title="Publications & Projects"><div className="space-y-5">
        {data.projects.map((proj) => (
          <div key={proj.id} className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800/60">
            <h3 style={serif} className="text-lg font-bold italic text-slate-900 dark:text-slate-100">{proj.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-2">{proj.description}</p>
            {proj.technologies && proj.technologies.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1">
                {proj.technologies.slice(0, 6).map((t) => (
                  <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-700/60 dark:text-slate-300">{t}</span>
                ))}
              </div>
            )}
            {proj.github && (
              <a href={proj.github} target="_blank" rel="noreferrer" className="mt-2 inline-block text-[11px] font-semibold uppercase tracking-wider text-indigo-600 hover:underline dark:text-indigo-400">
                Source ↗
              </a>
            )}
          </div>
        ))}
        {data.projects.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400">No publications yet.</p>}
      </div></SectionShell>

      <SectionShell id="skills" title="Skills & Methods"><div className="flex flex-wrap gap-1.5">
        {data.skills.slice(0, 14).map((s, i) => (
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

export default ResearchEditorialTemplate;
