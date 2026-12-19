import React from 'react';
import { Avatar, SectionShell, SkillChip, ProjectCard } from './shared';

/**
 * Aside-Nav Full-Stack — fixed-ish left nav with a main content column.
 */
export const AsideNavTemplate = ({ data }) => {
  const p = data.personalInfo;
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 text-slate-800 dark:text-slate-100 sm:px-6">
      <div className="grid gap-6 md:grid-cols-[180px_1fr]">
        <aside className="space-y-4 md:sticky md:top-6 md:self-start">
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/60">
            <Avatar name={p.fullName} src={p.avatarUrl} className="h-12 w-12 text-base" />
            <p className="mt-2 text-sm font-semibold">{p.fullName || 'Your Name'}</p>
            {p.headline && <p className="text-xs text-slate-500 dark:text-slate-400">{p.headline}</p>}
          </div>
          <nav aria-label="Sections" className="space-y-1 text-xs font-medium">
            {['about', 'skills', 'projects', 'experience', 'contact'].map((s) => (
              <a key={s} href={`#${s}`} className="block rounded-lg px-2 py-1 capitalize text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
                {s}
              </a>
            ))}
          </nav>
        </aside>

        <div className="min-w-0">
          <SectionShell id="about" title="About">
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {p.bio || 'Add a bio in your profile.'}
            </p>
          </SectionShell>

          <SectionShell id="skills" title="Skills & Stack">
            <div className="flex flex-wrap gap-1.5">
              {data.skills.slice(0, 14).map((s, i) => (
                <SkillChip key={s.id || i} label={s.name || s} verified={s.verified} />
              ))}
            </div>
          </SectionShell>

          <SectionShell id="projects" title="Projects">
            <div className="space-y-3">
              {data.projects.slice(0, 4).map((proj) => (
                <ProjectCard key={proj.id} project={proj} />
              ))}
              {data.projects.length === 0 && <p className="text-xs text-slate-500 dark:text-slate-400">No projects yet.</p>}
            </div>
          </SectionShell>

          <SectionShell id="experience" title="Experience">
            <ul className="space-y-2 text-sm">
              {data.experiences.slice(0, 4).map((job) => (
                <li key={job.id} className="rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700">
                  <span className="font-semibold">{job.role}</span>
                  <span className="text-slate-500 dark:text-slate-400"> · {job.company}</span>
                  {job.duration && <span className="text-xs text-slate-500 dark:text-slate-400"> · {job.duration}</span>}
                </li>
              ))}
              {data.experiences.length === 0 && <li className="text-xs text-slate-500 dark:text-slate-400">No experience added.</li>}
            </ul>
          </SectionShell>

          <SectionShell id="contact" title="Contact">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {p.email || 'no-email@example.com'}
              {p.location ? ` · ${p.location}` : ''}
            </p>
          </SectionShell>
        </div>
      </div>
    </div>
  );
};

export default AsideNavTemplate;