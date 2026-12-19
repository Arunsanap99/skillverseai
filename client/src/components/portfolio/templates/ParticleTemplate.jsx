import React, { useEffect, useRef } from 'react';
import { Avatar, SectionShell, SkillChip, ProjectCard } from './shared';

/**
 * Particle Interactive — split hero with subtle particle/pointer interactions
 * (progressive enhancement; content remains readable without canvas).
 */
export const ParticleTemplate = ({ data }) => {
  const p = data.personalInfo;
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let width, height;
    const particles = [];
    const particleCount = 40;

    const resize = () => {
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    class Particle {
      constructor() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.vx = (Math.random() - 0.5) * 0.5;
        this.vy = (Math.random() - 0.5) * 0.5;
        this.radius = Math.random() * 2 + 1;
      }
      update() {
        this.x += this.vx;
        this.y += this.vy;
        if (this.x < 0 || this.x > width) this.vx *= -1;
        if (this.y < 0 || this.y > height) this.vy *= -1;
      }
      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(99, 102, 241, 0.35)';
        ctx.fill();
      }
    }
    for (let i = 0; i < particleCount; i++) particles.push(new Particle());

    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      particles.forEach((p) => { p.update(); p.draw(); });
      requestAnimationFrame(animate);
    };
    animate();

    return () => {
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 text-slate-800 dark:text-slate-100">
      <div className="relative h-64 rounded-2xl border border-slate-200 mb-8 overflow-hidden dark:border-slate-700">
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
          <Avatar name={p.fullName} src={p.avatarUrl} className="h-20 w-20 text-xl ring-4 ring-white" />
          <h1 className="mt-4 text-2xl font-bold tracking-tight">{p.fullName || 'Your Name'}</h1>
          {p.headline && <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-300">{p.headline}</p>}
        </div>
      </div>

      <SectionShell id="about" title="About"><p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        {p.bio || 'Add a bio in your profile.'}
      </p></SectionShell>

      <SectionShell id="projects" title="Projects"><div className="space-y-3 text-left">
        {data.projects.slice(0, 4).map((proj) => (
          <ProjectCard key={proj.id} project={proj} />
        ))}
        {data.projects.length === 0 && <p className="text-xs text-slate-500 dark:text-slate-400">No projects yet.</p>}
      </div></SectionShell>

      <SectionShell id="skills" title="Skills"><div className="flex flex-wrap gap-1.5">
        {data.skills.slice(0, 12).map((s, i) => (
          <SkillChip key={s.id || i} label={s.name || s} verified={s.verified} />
        ))}
      </div></SectionShell>

      <SectionShell id="contact" title="Contact"><p className="text-sm text-slate-600 dark:text-slate-300">
        {p.email || 'no-email@example.com'}
        {p.location ? ` · ${p.location}` : ''}
      </p></SectionShell>
    </div>
  );
};

export default ParticleTemplate;
