import React from 'react';
import { Avatar, SectionShell, SkillChip, ProjectCard } from './shared';

/**
 * Quote Full-Bleed — full-bleed quote hero and editorial project spreads.
 */
export const QuoteFullBleedTemplate = ({ data }) => {
  const p = data.personalInfo;
  const serif = { fontFamily: 'Georgia, "Times New Roman", serif' };
  return (
    <div className="overflow-hidden rounded-2xl bg-slate-900 text-white">
      <div className="relative bg-[linear-gradient(135deg,#1e1b4b,#312e81)] px-6 py-12 text-center">
        <div className="text-slate-300 text-xs uppercase tracking-wider font-semibold mb-2">Portfolio</div>
        <p style={serif} className="text-3xl md:text-5xl font-bold italic leading-tight mb-4">
          « {p.headline || 'Building things that matter.'} »
        </p>
        <h1 className="text-xl font-semibold">{p.fullName || 'Your Name'}</h1>
        {p.bio && <p className="mt-2 text-sm text-white/80 max-w-md mx-auto">{p.bio}</p>}
      </div>

      <div className="px-6 py-8">
        <SectionShell id="projects" title="Work"><div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.projects.map((proj) => (
            <div key={proj.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
              <h3 className="text-sm font-semibold text-white">{proj.title}</h3>
              <p className="mt-1 text-xs text-white/60 line-clamp-2">{proj.description}</p>
            </div>
          ))}
          {data.projects.length === 0 && <p className="text-xs text-white/50">No projects yet.</p>}
        </div></SectionShell>

        <SectionShell id="skills" title="Skills"><div className="flex flex-wrap gap-1.5 justify-center">
          {data.skills.slice(0, 12).map((s, i) => (
            <SkillChip key={s.id || i} label={s.name || s} verified={s.verified} accentClass="text-indigo-300" />
          ))}
        </div></SectionShell>

        <SectionShell id="contact" title="Contact"><div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-white/60">
          {p.email && <span>{p.email}</span>}
          {p.location && <span>{p.location}</span>}
        </div></SectionShell>
      </div>
    </div>
  );
};

export default QuoteFullBleedTemplate;
