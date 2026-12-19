import React, { useState } from 'react';
import { Avatar, SectionShell, SkillChip, ProjectCard } from './shared';

/**
 * Tabbed — tabbed viewer organizing projects/experience by discipline.
 * Variants: 'uiux' (case studies by discipline), 'stack' (stack/experience), 'command' (mono terminal metaphor).
 */
export const TabbedTemplate = ({ data, variant = 'uiux' }) => {
  const p = data.personalInfo;
  const isCommand = variant === 'command';
  const isStack = variant === 'stack';
  const [active, setActive] = useState(isStack ? 'stack' : 'work');

  const tabs =
    variant === 'command'
      ? ['work', 'skills', 'contact']
      : isStack
        ? ['stack', 'projects', 'experience']
        : ['work', 'skills', 'about'];

  return (
    <div className={`mx-auto max-w-3xl px-5 py-8 text-slate-800 dark:text-slate-100 ${
      isCommand ? 'bg-slate-900 rounded-2xl p-6 text-slate-100' : ''
    }`}>
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 mb-6 dark:border-slate-700 dark:bg-slate-800/60">
        <Avatar name={p.fullName} src={p.avatarUrl} className="h-12 w-12 text-base" />
        <div>
          <h1 className={`text-lg font-bold tracking-tight ${isCommand ? 'text-white' : 'text-slate-900'}`}>
            {p.fullName || 'Your Name'}
          </h1>
          {p.headline && <p className={`text-xs ${isCommand ? 'text-white/70' : 'text-slate-500'}`}>{p.headline}</p>}
        </div>
      </div>

      <div className="flex gap-1 mb-6 border-b border-slate-200 dark:border-slate-700">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActive(tab)}
            className={`border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
              active === tab
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {active === 'work' || active === 'stack' ? (
        <SectionShell id="projects" title={isStack ? 'Stack & Projects' : 'Work'}><div className="space-y-3">
          {data.projects.slice(0, 6).map((proj) => (
            <div key={proj.id} className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800/60">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{proj.title}</h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{proj.description}</p>
              {proj.technologies && proj.technologies.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {proj.technologies.slice(0, 5).map((t) => (
                    <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-700/60 dark:text-slate-300">{t}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
          {data.projects.length === 0 && <p className="text-xs text-slate-500 dark:text-slate-400">No projects yet.</p>}
        </div></SectionShell>
      ) : active === 'skills' ? (
        <SectionShell id="skills" title="Skills"><div className="flex flex-wrap gap-1.5">
          {data.skills.slice(0, 14).map((s, i) => (
            <SkillChip key={s.id || i} label={s.name || s} verified={s.verified} />
          ))}
        </div></SectionShell>
      ) : active === 'about' ? (
        <SectionShell id="about" title="About"><p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {p.bio || 'Add a bio in your profile.'}
        </p></SectionShell>
      ) : (
        <SectionShell id="contact" title="Contact"><p className="text-sm text-slate-600 dark:text-slate-300">
          {p.email || 'no-email@example.com'}
          {p.location ? ` · ${p.location}` : ''}
        </p></SectionShell>
      )}

      <SectionShell id="contact" title="Contact" className="mt-6"><p className="text-sm text-slate-600 dark:text-slate-300">
        {p.email || 'no-email@example.com'}
        {p.location ? ` · ${p.location}` : ''}
      </p></SectionShell>
    </div>
  );
};

export const TabbedUIUXTemplate = (props) => <TabbedTemplate {...props} variant="uiux" />;
export const TabbedStackTemplate = (props) => <TabbedTemplate {...props} variant="stack" />;
export const TabbedCommandTemplate = (props) => <TabbedTemplate {...props} variant="command" />;

export default TabbedTemplate;
