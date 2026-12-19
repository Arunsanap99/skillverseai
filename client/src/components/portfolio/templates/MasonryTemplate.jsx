import React from 'react';
import { Avatar, SectionShell, SkillChip, ProjectCard } from './shared';

/**
 * Masonry — Pinterest-style grid of case-study/project cards.
 * Variants: 'uiux' (case studies), 'dev' (mono metadata project wall).
 */
export const MasonryTemplate = ({ data, variant = 'uiux' }) => {
  const p = data.personalInfo;
  const isDev = variant === 'dev';
  return (
    <div className="mx-auto max-w-5xl px-5 py-8 text-slate-800 dark:text-slate-100">
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-5 mb-8 dark:border-slate-700 dark:bg-slate-800/60">
        <Avatar name={p.fullName} src={p.avatarUrl} className="h-14 w-14 text-lg" />
        <div>
          <h1 className="text-xl font-bold tracking-tight">{p.fullName || 'Your Name'}</h1>
          {p.headline && <p className={`text-sm ${isDev ? 'font-mono' : ''} text-slate-500 dark:text-slate-400`}>
            {p.headline}
          </p>}
        </div>
      </div>

      <SectionShell id="projects" title={isDev ? 'Project Wall' : 'Case Studies'}><div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
        {data.projects.map((proj) => (
          <div key={proj.id} className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800/60">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{proj.title}</h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{proj.description}</p>
            {proj.technologies && proj.technologies.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1">
                {proj.technologies.slice(0, 5).map((t) => (
                  <span key={t} className={`rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-700/60 dark:text-slate-300 ${isDev ? 'font-mono' : ''}`}>{t}</span>
                ))}
              </div>
            )}
            {proj.github && (
              <a href={proj.github} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                Source <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>
        ))}
        {data.projects.length === 0 && <p className="text-xs text-slate-500 dark:text-slate-400">No projects yet.</p>}
      </div></SectionShell>

      <SectionShell id="skills" title="Skills"><div className="flex flex-wrap gap-1.5">
        {data.skills.slice(0, 14).map((s, i) => (
          <SkillChip key={s.id || i} label={s.name || s} verified={s.verified} />
        ))}
      </div></SectionShell>

      <SectionShell id="contact" title="Contact"><p className="text-sm text-slate-600 dark:text-slate-300">
        {p.email || 'no-email@example.com'}
        {p.location ? ` · ${p.location}` : ''}
      </p></SectionShell>
    </div>
  );
};

export const MasonryUIUXTemplate = (props) => <MasonryTemplate {...props} variant="uiux" />;
export const MasonryDevTemplate = (props) => <MasonryTemplate {...props} variant="dev" />;

export default MasonryTemplate;
