import React from 'react';
import { Avatar, SectionShell, SkillChip, ProjectCard } from './shared';

/**
 * AI/ML Dark Premium — full-bleed dark hero with gradient depth and glowing accents.
 * Rendered inside a dark "stage" so it looks right regardless of the app theme.
 */
export const DarkPremiumTemplate = ({ data }) => {
  const p = data.personalInfo;
  return (
    <div className="overflow-hidden rounded-2xl bg-slate-950 text-slate-100">
      <div className="relative bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.35),transparent_60%)] px-5 py-10 text-center">
        <Avatar name={p.fullName} src={p.avatarUrl} className="mx-auto h-16 w-16 text-lg ring-2 ring-indigo-400/60" />
        <h1 className="mt-3 text-2xl font-bold tracking-tight">{p.fullName || 'Your Name'}</h1>
        {p.headline && <p className="mt-1 text-sm font-medium text-indigo-300">{p.headline}</p>}
        {p.bio && <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-300">{p.bio}</p>}
      </div>

      <div className="px-5">
        <SectionShell id="skills" title="Skills">
          <div className="flex flex-wrap justify-center gap-1.5">
            {data.skills.slice(0, 12).map((s, i) => (
              <SkillChip key={s.id || i} label={s.name || s} verified={s.verified} accentClass="text-indigo-300" />
            ))}
          </div>
        </SectionShell>

        <SectionShell id="projects" title="Projects">
          <div className="space-y-3 text-left">
            {data.projects.slice(0, 3).map((proj) => (
              <ProjectCard key={proj.id} project={proj} accentClass="text-indigo-300" />
            ))}
            {data.projects.length === 0 && <p className="text-xs text-slate-400">No projects yet.</p>}
          </div>
        </SectionShell>

        <SectionShell id="contact" title="Contact">
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-slate-300">
            {p.email && <span>{p.email}</span>}
            {p.location && <span>{p.location}</span>}
          </div>
        </SectionShell>
      </div>
    </div>
  );
};

export default DarkPremiumTemplate;