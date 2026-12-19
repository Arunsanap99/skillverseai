/**
 * Shared presentational bits for portfolio templates.
 * Kept dependency-free and theme-agnostic so templates can be restyled per spec.
 */
import React from 'react';

export const SectionShell = ({ id, title, children, className = '' }) => (
  <section id={id} className={`py-8 sm:py-10 ${className}`}>
    {title && (
      <h2 className="text-[13px] sm:text-sm font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 mb-4 sm:mb-5">
        {title}
      </h2>
    )}
    {children}
  </section>
);

export const SkillChip = ({ label, verified, accentClass = 'text-indigo-600 dark:text-indigo-400' }) => (
  <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
    {verified && <span className={`h-1.5 w-1.5 rounded-full ${accentClass}`} aria-hidden="true" />}
    {label}
  </span>
);

export const ProjectCard = ({ project, accentClass = 'from-indigo-500 to-blue-500' }) => (
  <article className="group rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-800/60">
    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{project.title}</h3>
    {project.description && (
      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-3">
        {project.description}
      </p>
    )}
    {project.technologies && project.technologies.length > 0 && (
      <div className="mt-3 flex flex-wrap gap-1">
        {project.technologies.slice(0, 6).map((t) => (
          <span key={t} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-700/60 dark:text-slate-300">
            {t}
          </span>
        ))}
      </div>
    )}
    {project.github && (
      <a
        href={project.github}
        target="_blank"
        rel="noreferrer"
        className={`mt-3 inline-flex items-center gap-1 text-[11px] font-semibold ${accentClass}`}
      >
        Source
        <span aria-hidden="true">↗</span>
      </a>
    )}
  </article>
);

export const Avatar = ({ name, src, className = 'h-16 w-16 text-xl' }) => {
  const initials = String(name || '?')
    .split(' ')
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
  if (src) {
    return (
      <img src={src} alt={name} className={`rounded-full object-cover ${className}`} />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`grid place-items-center rounded-full bg-slate-200 font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-200 ${className}`}
    >
      {initials}
    </span>
  );
};