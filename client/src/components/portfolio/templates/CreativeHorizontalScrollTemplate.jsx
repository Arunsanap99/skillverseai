import React from 'react';
import { Avatar, SectionShell, SkillChip, ProjectCard } from './shared';

/**
 * Horizontal Scroll — horizontal project-scroll narrative for visually rich creative portfolios.
 */
export const CreativeHorizontalScrollTemplate = ({ data }) => {
  const p = data.personalInfo;
  return (
    <div className="mx-auto max-w-5xl px-5 py-8 text-slate-800 dark:text-slate-100">
      <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 mb-8 dark:border-slate-700 dark:bg-slate-800/60">
        <Avatar name={p.fullName} src={p.avatarUrl} className="h-16 w-16 text-lg" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{p.fullName || 'Your Name'}</h1>
          {p.headline && <p className="text-sm text-slate-500 dark:text-slate-400">{p.headline}</p>}
        </div>
      </div>

      <SectionShell id="about" title="About">
        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {p.bio || 'Add a bio in your profile.'}
        </p>
      </SectionShell>

      <SectionShell id="projects" title="Work">
        <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide sm:no-scrollbar">
          {data.projects.map((proj) => (
            <div key={proj.id} className="shrink-0 w-80 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/60">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{proj.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-2">{proj.description}</p>
              {proj.github && (
                <a href={proj.github} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                  Source <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          ))}
          {data.projects.length === 0 && <p className="text-xs text-slate-500 dark:text-slate-400">No projects yet.</p>}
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
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {p.email || 'no-email@example.com'}
          {p.location ? ` · ${p.location}` : ''}
        </p>
      </SectionShell>
    </div>
  );
};

export default CreativeHorizontalScrollTemplate;
