import React from 'react';
import { Avatar, SectionShell, SkillChip, ProjectCard } from './shared';

/**
 * Terminal Developer — split-hero, mono accents, code-snippet card, terminal-style project list.
 */
export const SplitHeroTemplate = ({ data }) => {
  const p = data.personalInfo;
  return (
    <div className="mx-auto max-w-5xl px-5 py-8 text-slate-800 dark:text-slate-100">
      <div className="grid gap-6 sm:grid-cols-2 sm:items-center">
        <div>
          <Avatar name={p.fullName} src={p.avatarUrl} className="h-16 w-16 text-lg" />
          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{p.fullName || 'Your Name'}</h1>
          {p.headline && <p className="mt-1 text-sm font-medium text-emerald-600 dark:text-emerald-400">{p.headline}</p>}
          {p.bio && <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{p.bio}</p>}
          <div className="mt-4 flex flex-wrap gap-1.5">
            {data.skills.slice(0, 8).map((s, i) => (
              <SkillChip key={s.id || i} label={s.name || s} verified={s.verified} accentClass="text-emerald-600 dark:text-emerald-400" />
            ))}
          </div>
        </div>
        <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 text-[11px] leading-relaxed text-emerald-200 dark:bg-black/60 dark:text-emerald-300">
          <code>
            <span className="text-slate-400">$</span> whoami
            {'\n'}
            {'  full-stack engineer\n'}
            <span className="text-slate-400">$</span> cat interests
            {'\n'}
            {'  systems · cloud · ai\n'}
            <span className="text-slate-400">$</span> _{' '}
          </code>
        </pre>
      </div>

      <SectionShell id="projects" title="~/projects">
        <div className="space-y-2 text-left">
          {data.projects.slice(0, 4).map((proj, i) => (
            <div key={proj.id} className="flex items-start gap-3 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700">
              <span className="select-none text-xs text-slate-400">0{i + 1}</span>
              <ProjectCard project={proj} />
            </div>
          ))}
          {data.projects.length === 0 && <p className="text-xs text-slate-500 dark:text-slate-400">No projects yet.</p>}
        </div>
      </SectionShell>

      <SectionShell id="contact" title="contact">
        <p className="text-left font-mono text-xs text-slate-600 dark:text-slate-300">
          {p.email || 'no-email@example.com'}
          {p.location ? ` · ${p.location}` : ''}
        </p>
      </SectionShell>
    </div>
  );
};

export default SplitHeroTemplate;