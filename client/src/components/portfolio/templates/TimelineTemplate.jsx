import React from 'react';
import { SectionShell, SkillChip, ProjectCard } from './shared';

/**
 * Career Timeline — vertical experience/education timeline with project side-cards.
 */
export const TimelineTemplate = ({ data }) => {
  const p = data.personalInfo;
  const timeline = [
    ...data.experiences.map((e) => ({ type: 'work', ...e })),
    ...data.education.map((e) => ({ type: 'edu', ...e })),
  ].sort((a, b) => String(b.duration || '').localeCompare(String(a.duration || '')));

  return (
    <div className="mx-auto max-w-3xl px-5 py-8 text-slate-800 dark:text-slate-100">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight">{p.fullName || 'Your Name'}</h1>
        {p.headline && <p className="text-sm text-slate-500 dark:text-slate-400">{p.headline}</p>}
      </div>

      <SectionShell id="experience" title="Career & Education">
        <ol className="ml-3 space-y-5 border-l border-slate-200 dark:border-slate-700">
          {timeline.map((item, i) => (
            <li key={item.id || i} className="ml-4">
              <span className="absolute -left-3 mt-1.5 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-4 ring-white dark:ring-slate-900" />
              <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800/60">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <p className="text-sm font-semibold">{item.role || item.degree || item.title}</p>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">{item.duration}</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{item.company || item.institution}</p>
                {item.description && <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{item.description}</p>}
              </div>
            </li>
          ))}
          {timeline.length === 0 && <li className="ml-4 text-xs text-slate-500 dark:text-slate-400">No timeline entries yet.</li>}
        </ol>
      </SectionShell>

      <SectionShell id="projects" title="Projects">
        <div className="space-y-3">
          {data.projects.slice(0, 3).map((proj) => (
            <ProjectCard key={proj.id} project={proj} />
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
    </div>
  );
};

export default TimelineTemplate;