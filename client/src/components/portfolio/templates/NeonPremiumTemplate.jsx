import React from 'react';
import { Avatar, SectionShell, SkillChip, ProjectCard } from './shared';

/**
 * Neon Premium — dark theme with neon accent glow and split hero.
 */
export const NeonPremiumTemplate = ({ data }) => {
  const p = data.personalInfo;
  return (
    <div className="overflow-hidden rounded-2xl bg-slate-950 text-slate-100">
      <div className="grid gap-6 sm:grid-cols-2 sm:items-center p-6">
        <div>
          <Avatar name={p.fullName} src={p.avatarUrl} className="h-16 w-16 text-lg ring-2 ring-cyan-500/60" />
          <h1 className="mt-3 text-2xl font-bold tracking-tight">{p.fullName || 'Your Name'}</h1>
          {p.headline && <p className="mt-1 text-sm font-medium text-cyan-300">{p.headline}</p>}
          {p.bio && <p className="mt-3 text-sm leading-relaxed text-slate-300">{p.bio}</p>}
          <div className="mt-4 flex flex-wrap gap-1.5">
            {data.skills.slice(0, 8).map((s, i) => (
              <SkillChip key={s.id || i} label={s.name || s} verified={s.verified} accentClass="text-cyan-400" />
            ))}
          </div>
        </div>
        <div className="h-48 rounded-xl border border-cyan-500/30 bg-cyan-900/10 dark:bg-cyan-900/20 p-4 text-cyan-200">
          <p className="text-xs font-mono text-cyan-400">system_ready</p>
          <p className="mt-1 text-sm">{p.headline || 'Neon stage active.'}</p>
        </div>
      </div>

      <SectionShell id="projects" title="Projects"><div className="space-y-3 text-left">
        {data.projects.slice(0, 4).map((proj) => (
          <ProjectCard key={proj.id} project={proj} accentClass="text-cyan-400" />
        ))}
        {data.projects.length === 0 && <p className="text-xs text-slate-500 dark:text-slate-400">No projects yet.</p>}
      </div></SectionShell>

      <SectionShell id="contact" title="Contact"><div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-slate-400">
        {p.email && <span>{p.email}</span>}
        {p.location && <span>{p.location}</span>}
      </div></SectionShell>
    </div>
  );
};

export default NeonPremiumTemplate;
