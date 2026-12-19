import React from 'react';
import { Avatar, SectionShell, SkillChip, ProjectCard } from './shared';

/**
 * Creative Full-Bleed — full-bleed, imagery-led hero with large project showcase.
 * Self-contained dark stage so it reads well regardless of app theme.
 */
export const CreativeFullBleedTemplate = ({ data }) => {
  const p = data.personalInfo;
  return (
    <div className="overflow-hidden rounded-2xl bg-black text-white">
      <div className="relative bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-indigo-600 via-purple-700 to-pink-900 h-64 rounded-t-2xl px-5 py-6 text-white">
        <div className="absolute inset-0 bg-black/40" />
        <div className="relative z-10">
          <h1 className="text-2xl font-bold tracking-tight">{p.fullName || 'Your Name'}</h1>
          {p.headline && <p className="mt-1 text-sm text-white/80">{p.headline}</p>}
        </div>
      </div>
      <div className="px-6 py-8">
        <SectionShell id="about" title="About">
          <p className="text-sm leading-relaxed text-white/80">
            {p.bio || 'Add a bio in your profile to introduce your creative practice.'}
          </p>
        </SectionShell>
        <SectionShell id="projects" title="Selected Work">
          <div className="grid gap-4 md:grid-cols-2">
            {data.projects.slice(0, 6).map((proj) => (
              <div key={proj.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
                <h3 className="text-sm font-semibold text-white">{proj.title}</h3>
                <p className="mt-1 text-xs text-white/60 line-clamp-2">{proj.description}</p>
                {proj.technologies && proj.technologies.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {proj.technologies.slice(0, 5).map((t) => (
                      <span key={t} className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/70">{t}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {data.projects.length === 0 && <p className="text-xs text-white/50">No projects yet.</p>}
          </div>
        </SectionShell>
        <SectionShell id="contact" title="Contact">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/60">
            {p.email && <span>{p.email}</span>}
            {p.location && <span>{p.location}</span>}
          </div>
        </SectionShell>
      </div>
    </div>
  );
};

export default CreativeFullBleedTemplate;
