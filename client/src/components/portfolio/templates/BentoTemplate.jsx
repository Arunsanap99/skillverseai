import React from 'react';
import { Avatar, SectionShell, SkillChip } from './shared';

/**
 * Bento — bento grid with tiles of varying spans. Used for both Modern Developer
 * (BentoDeveloper) and AI/ML (MetricsBento) via a `variant` prop to differ meaningfully.
 */
export const BentoTemplate = ({ data, variant = 'developer' }) => {
  const p = data.personalInfo;
  const isAIML = variant === 'aiml';
  const isCreative = variant === 'creative';
  const title = isAIML ? 'Metrics & Models' : isCreative ? 'Creative Showcase' : 'What I build';

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 text-slate-800 dark:text-slate-100">
      <div className="flex items-center gap-4 rounded-2xl bg-slate-900 p-5 text-white dark:bg-black/50">
        <Avatar name={p.fullName} src={p.avatarUrl} className="h-14 w-14 text-lg" />
        <div>
          <h1 className="text-xl font-bold tracking-tight">{p.fullName || 'Your Name'}</h1>
          {p.headline && <p className="text-sm text-white/70">{p.headline}</p>}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-xl bg-indigo-50 p-4 dark:bg-indigo-500/10 md:col-span-2 md:row-span-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">{title}</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {isAIML
              ? 'Models, benchmarks and applied AI work, summarized in compact tiles.'
              : 'A grid of what I build, with projects sized by impact.'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/60">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Skills</p>
          <div className="mt-2 flex flex-wrap gap-1">
            {data.skills.slice(0, 6).map((s, i) => (
              <SkillChip key={s.id || i} label={s.name || s} verified={s.verified} />
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-slate-100 p-4 dark:bg-slate-800/60 md:col-span-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Featured</p>
          <ul className="mt-2 space-y-1">
            {data.projects.slice(0, 3).map((proj) => (
              <li key={proj.id} className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">{proj.title}</li>
            ))}
            {data.projects.length === 0 && <li className="text-sm text-slate-500 dark:text-slate-400">None yet.</li>}
          </ul>
        </div>
      </div>

      <SectionShell id="contact" title="Contact">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {p.email || 'no-email@example.com'}
          {p.location ? ` · ${p.location}` : ''}
        </p>
      </SectionShell>
    </div>
  );
};

export const BentoDeveloperTemplate = (props) => <BentoTemplate {...props} variant="developer" />;
export const MetricsBentoTemplate = (props) => <BentoTemplate {...props} variant="aiml" />;
export const BentoCreativeTemplate = (props) => <BentoTemplate {...props} variant="creative" />;

export default BentoTemplate;