import React, { useState } from 'react';
import {
  Eye,
  Check,
  ShieldCheck,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useResumeStore } from '../../../stores/useResumeStore';
import { TemplatePreviewModal } from '../templates/TemplatePreviewModal';

const TEMPLATE_CARDS = [
  {
    id: 'professional',
    category: 'Professional',
    name: 'Executive Header',
    description: 'Clean tinted header bar with structured hierarchy, ideal for corporate and mid-senior roles.',
    atsBadge: '100% ATS Safe',
    accentColor: '#0F172A',
    badgeVariant: 'emerald',
    previewType: 'header-bar',
  },
  {
    id: 'modern',
    category: 'Modern',
    name: 'Momentum Modern',
    description: 'Contemporary typography with dynamic accent bars, favored by tech and high-growth startups.',
    atsBadge: 'ATS Optimized',
    accentColor: '#10B981',
    badgeVariant: 'emerald',
    previewType: 'accent-left',
  },
  {
    id: 'minimal',
    category: 'Minimal',
    name: 'Simple Minimalist',
    description: 'Distraction-free single-column design with elegant horizontal rules and balanced whitespace.',
    atsBadge: '100% ATS Safe',
    accentColor: '#2563EB',
    badgeVariant: 'emerald',
    previewType: 'minimal-rules',
  },
  {
    id: 'two-column',
    category: 'Creative',
    name: 'Dual Column Creative',
    description: 'Two-column structure with specialized sidebar for visual skills, projects, and portfolio links.',
    atsBadge: 'Recruiter Approved',
    accentColor: '#7C3AED',
    badgeVariant: 'indigo',
    previewType: 'sidebar-left',
  },
  {
    id: 'ats',
    category: 'Student / Fresher',
    name: 'Academic & Fresher',
    description: 'Tailored to highlight education, coursework, campus leadership, and initial project milestones.',
    atsBadge: 'Internship Ready',
    accentColor: '#0284C7',
    badgeVariant: 'emerald',
    previewType: 'academic',
  },
  {
    id: 'technical',
    category: 'Software Developer',
    name: 'Tech Specialist ATS',
    description: 'Architected for GitHub repos, stack categorization, microservices metrics, and algorithmic impact.',
    atsBadge: '100% ATS Safe',
    accentColor: '#059669',
    badgeVariant: 'emerald',
    previewType: 'technical-tags',
  },
];

export const ResumeTemplatesPreview = () => {
  const navigate = useNavigate();
  const { resume, updateDesignSettings, setViewMode } = useResumeStore();

  const [previewTemplateId, setPreviewTemplateId] = useState(null);

  const handleUseTemplate = (tplId, accent) => {
    updateDesignSettings({
      template: tplId,
      accentColor: accent || '#10B981',
    });
    setViewMode('form');
    navigate('/app/career/resume-builder/create');
  };

  return (
    <section id="templates-preview" className="py-16 sm:py-24 border-t border-slate-200/80 dark:border-white/[0.08] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16 space-y-2.5">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Resume Templates
          </h2>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 leading-relaxed font-normal">
            Choose from six recruiter-approved layouts crafted to pass Automated Screening Software (ATS) and make a memorable impression.
          </p>
        </div>

        {/* 6 Template Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {TEMPLATE_CARDS.map((tpl) => {
            return (
              <div
                key={tpl.id}
                className="group rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] overflow-hidden shadow-xs hover:shadow-xl hover:border-slate-300 dark:hover:border-white/[0.18] hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between"
              >
                {/* Visual Mini Document Canvas */}
                <div className="p-4 sm:p-5 bg-slate-50/70 dark:bg-white/[0.02] border-b border-slate-100 dark:border-white/[0.06] relative">

                  {/* Category Pill + ATS Badge */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 px-2.5 py-0.5 rounded-full bg-white dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] shadow-2xs">
                      {tpl.category}
                    </span>

                    {tpl.atsBadge && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                        <ShieldCheck className="w-3 h-3" />
                        <span>{tpl.atsBadge}</span>
                      </span>
                    )}
                  </div>

                  {/* Wireframe Mockup Canvas */}
                  <div className="h-56 rounded-xl bg-white dark:bg-[#121826] border border-slate-200/90 dark:border-white/10 p-3.5 shadow-sm overflow-hidden flex flex-col justify-between group-hover:scale-[1.01] transition-transform">
                    {tpl.previewType === 'header-bar' && (
                      <div className="h-full flex flex-col justify-between">
                        <div className="p-2 rounded bg-slate-900 text-white flex items-center justify-between mb-2">
                          <div className="space-y-0.5">
                            <div className="h-1.5 w-16 bg-white rounded" />
                            <div className="h-1 w-24 bg-slate-400 rounded" />
                          </div>
                          <div className="w-4 h-4 rounded-full bg-slate-700" />
                        </div>
                        <div className="space-y-2 flex-1">
                          <div className="h-1 w-full bg-slate-200 dark:bg-white/10 rounded" />
                          <div className="h-1 w-4/5 bg-slate-200 dark:bg-white/10 rounded" />
                          <div className="h-1 w-full bg-slate-200 dark:bg-white/10 rounded" />
                        </div>
                        <div className="pt-2 border-t border-slate-100 dark:border-white/5 flex gap-1">
                          <div className="h-2 w-8 bg-indigo-500/20 rounded" />
                          <div className="h-2 w-8 bg-indigo-500/20 rounded" />
                          <div className="h-2 w-8 bg-indigo-500/20 rounded" />
                        </div>
                      </div>
                    )}

                    {tpl.previewType === 'accent-left' && (
                      <div className="h-full flex flex-col justify-between">
                        <div className="border-b border-emerald-500/30 pb-2">
                          <div className="h-2 w-20 bg-emerald-600 rounded mb-1" />
                          <div className="h-1 w-28 bg-slate-400 rounded" />
                        </div>
                        <div className="space-y-2 my-2 flex-1">
                          <div className="flex items-center gap-1">
                            <div className="w-1 h-3 bg-emerald-500 rounded" />
                            <div className="h-1 w-16 bg-slate-700 dark:bg-slate-300 rounded" />
                          </div>
                          <div className="h-1 w-full bg-slate-200 dark:bg-white/10 rounded" />
                          <div className="h-1 w-3/4 bg-slate-200 dark:bg-white/10 rounded" />
                        </div>
                        <div className="h-1 w-1/3 bg-slate-300 dark:bg-white/20 rounded" />
                      </div>
                    )}

                    {tpl.previewType === 'minimal-rules' && (
                      <div className="h-full flex flex-col justify-between text-center">
                        <div>
                          <div className="h-2 w-24 bg-slate-900 dark:bg-white rounded mx-auto mb-1" />
                          <div className="h-1 w-32 bg-slate-400 rounded mx-auto mb-2" />
                          <div className="h-[1px] w-full bg-slate-200 dark:bg-white/10 my-2" />
                        </div>
                        <div className="space-y-2 text-left flex-1">
                          <div className="h-1 w-1/3 bg-slate-700 dark:bg-slate-300 rounded" />
                          <div className="h-1 w-full bg-slate-200 dark:bg-white/10 rounded" />
                          <div className="h-1 w-5/6 bg-slate-200 dark:bg-white/10 rounded" />
                        </div>
                        <div className="h-[1px] w-full bg-slate-200 dark:bg-white/10 my-1" />
                      </div>
                    )}

                    {tpl.previewType === 'sidebar-left' && (
                      <div className="h-full flex gap-2">
                        <div className="w-1/3 bg-purple-500/10 rounded p-1.5 space-y-1.5">
                          <div className="w-5 h-5 rounded-full bg-purple-600 mx-auto" />
                          <div className="h-1 w-full bg-purple-400 rounded" />
                          <div className="h-1 w-3/4 bg-purple-300 rounded" />
                          <div className="h-0.5 w-full bg-slate-300 rounded mt-2" />
                          <div className="h-0.5 w-full bg-slate-300 rounded" />
                        </div>
                        <div className="flex-1 space-y-2 py-1">
                          <div className="h-2 w-3/4 bg-purple-700 rounded" />
                          <div className="h-1 w-full bg-slate-200 dark:bg-white/10 rounded" />
                          <div className="h-1 w-5/6 bg-slate-200 dark:bg-white/10 rounded" />
                          <div className="h-1 w-full bg-slate-200 dark:bg-white/10 rounded" />
                        </div>
                      </div>
                    )}

                    {tpl.previewType === 'academic' && (
                      <div className="h-full flex flex-col justify-between">
                        <div className="text-center pb-2 border-b border-slate-100 dark:border-white/10">
                          <div className="h-2 w-28 bg-sky-700 rounded mx-auto mb-1" />
                          <div className="h-1 w-36 bg-slate-400 rounded mx-auto" />
                        </div>
                        <div className="space-y-1.5 my-2 flex-1">
                          <div className="h-1 w-20 bg-sky-600 rounded" />
                          <div className="h-1 w-full bg-slate-200 dark:bg-white/10 rounded" />
                          <div className="h-1 w-4/5 bg-slate-200 dark:bg-white/10 rounded" />
                        </div>
                        <div className="h-1.5 w-24 bg-sky-500/20 rounded" />
                      </div>
                    )}

                    {tpl.previewType === 'technical-tags' && (
                      <div className="h-full flex flex-col justify-between">
                        <div>
                          <div className="h-2 w-32 bg-slate-900 dark:bg-white rounded mb-1" />
                          <div className="h-1 w-40 bg-emerald-600 rounded mb-2" />
                        </div>
                        <div className="space-y-1.5 flex-1">
                          <div className="h-1 w-16 bg-slate-700 dark:bg-slate-300 rounded" />
                          <div className="h-1 w-full bg-slate-200 dark:bg-white/10 rounded" />
                          <div className="flex gap-1 pt-1">
                            <div className="h-2 w-6 bg-emerald-500/20 rounded" />
                            <div className="h-2 w-6 bg-emerald-500/20 rounded" />
                            <div className="h-2 w-6 bg-emerald-500/20 rounded" />
                          </div>
                        </div>
                        <div className="h-1 w-1/2 bg-slate-300 dark:bg-white/20 rounded" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Bottom: Info & Action Buttons */}
                <div className="p-5 sm:p-6 space-y-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight mb-1">
                      {tpl.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-normal">
                      {tpl.description}
                    </p>
                  </div>

                  {/* Two Buttons: Preview & Use Template */}
                  <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => setPreviewTemplateId(tpl.id)}
                      className="w-full py-2.5 px-3 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-2xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      <span>Preview</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleUseTemplate(tpl.id, tpl.accentColor)}
                      className="w-full py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer hover:scale-[1.02]"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Use Template</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Full Interactive Template Preview Modal */}
      {previewTemplateId && (
        <TemplatePreviewModal
          isOpen={Boolean(previewTemplateId)}
          onClose={() => setPreviewTemplateId(null)}
          templateId={previewTemplateId}
          onApply={(tplId, accent) => {
            handleUseTemplate(tplId, accent);
            setPreviewTemplateId(null);
          }}
        />
      )}
    </section>
  );
};

