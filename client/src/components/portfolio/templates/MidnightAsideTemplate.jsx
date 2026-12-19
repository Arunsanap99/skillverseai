import React from 'react';
import { Avatar, SectionShell, SkillChip, ProjectCard } from './shared';

/**
 * Midnight Aside — deep-navy aside navigation with dimmed surfaces for a premium dark feel.
 */
export const MidnightAsideTemplate = ({ data }) => {
  const p = data.personalInfo;
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 text-slate-100 dark:text-slate-100 sm:px-6">
      <div className="grid gap-6 md:grid-cols-[180px_1fr]">
        <aside className="space-y-4 md:sticky md:top-6 md:self-start">
          <div className="rounded-2xl border border-slate-700 bg-slate-900 p-4">
            <Avatar name={p.fullName} src={p.avatarUrl} className="h-12 w-12 text-base ring-1 ring-slate-700" />
            <p className="mt-2 text-sm font-semibold">{p.fullName || 'Your Name'}</p>
            {p.headline && <p className="text-xs text-slate-400">{p.headline}</p>}
          </div>
          <nav aria-label="Sections" className="space-y-1 text-xs font-medium">
            {['about', 'skills', 'projects', 'contact'].map((s) => (
              <a key={s} href={`#${s}`} className="block rounded-lg px-2 py-1 capitalize text-slate-400 hover:bg-slate-800/50">
                {s}
              </a>
            ))}
          </nav>
        </aside>

        <div className="min-w-0">
          <SectionShell id="about" title="About"><p className="text-sm leading-relaxed text-slate-300">
            {p.bio || 'Add a bio in your profile.'}
          </p></SectionShell>

          <SectionShell id="skills" title="Skills"><div className="flex flex-wrap gap-1.5">
            {data.skills.slice(0, 14).map((s, i) => (
              <SkillChip key={s.id || i} label={s.name || s} verified={s.verified} accentClass="text-slate-300" />
            ))}
          </div></SectionShell>

          <SectionShell id="projects" title="Projects"><div className="space-y-3">
            {data.projects.slice(0, 4).map((proj) => (
              <ProjectCard key={proj.id} project={proj} accentClass="text-slate-300" />
            ))}
            {data.projects.length === 0 && <p className="text-xs text-slate-500 dark:text-slate-400">No projects yet.</p>}
          </div></SectionShell>

          <SectionShell id="contact" title="Contact"><p className="text-sm text-slate-400">
            {p.email || 'no-email@example.com'}
            {p.location ? ` · ${p.location}` : ''}
          </p></SectionShell>
        </div>
      </div>
    </div>
  );
};

export default MidnightAsideTemplate;
