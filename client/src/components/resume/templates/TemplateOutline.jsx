import React from 'react';

export function TemplateOutline({ design }) {
  const accent = design.accentColor || '#334155';
  const sidebar = design.sidebarPosition;
  const align = design.headerLayout === 'center' ? 'center' : design.headerLayout === 'right' ? 'flex-end' : 'flex-start';
  return (
    <div aria-label="Resume layout preview" className="flex h-full bg-white" style={{ flexDirection: sidebar === 'right' ? 'row-reverse' : 'row' }}>
      {sidebar && <div className="w-1/4 p-8" style={{ backgroundColor: accent }}>
        {[82, 60, 95, 75, 80, 50].map(width => <div key={width} className="mb-7 h-3 rounded bg-white/70" style={{ width: width + '%' }} />)}
      </div>}
      <div className="flex-1 p-14" style={{ fontFamily: design.fontFamily }}>
        <div className="flex flex-col" style={{ alignItems: align }}>
          <div className="mb-5 h-8 w-2/3 rounded" style={{ backgroundColor: accent }} />
          <div className="mb-12 h-3 w-1/2 rounded bg-slate-300" />
        </div>
        {['Summary', 'Experience', 'Education', 'Skills', 'Projects'].map(section => (
          <div key={section} className="mb-9">
            <div className="mb-4 border-b-2 pb-2 text-xl font-semibold" style={{ color: accent, borderColor: accent }}>{section}</div>
            {[96, 88, 62].map(width => <div key={width} className="mb-3 h-3 rounded bg-slate-200" style={{ width: width + '%' }} />)}
          </div>
        ))}
      </div>
    </div>
  );
}
