import React, { useState } from 'react';
import { ArrowRight, FileText, Layers } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useResumeStore } from '../../../stores/useResumeStore';
import { TEMPLATE_CATALOG } from '../templates/ResumeTemplateGallery';
import { ResumeTemplateCard } from '../templates/ResumeTemplateCard';
import { TemplatePreviewModal } from '../templates/TemplatePreviewModal';
import { RoleStartersSection } from '../RoleStartersSection';

const FEATURED_TEMPLATE_IDS = ['classic', 'traditional', 'professional', 'prime-ats'];

export const ResumeTemplatesPreview = () => {
  const navigate = useNavigate();
  const currentTemplate = useResumeStore((state) => state.resume?.design?.template || 'modern');
  const createNewResume = useResumeStore((state) => state.createNewResume);
  const applyTemplate = useResumeStore((state) => state.applyTemplate);
  const setViewMode = useResumeStore((state) => state.setViewMode);

  const [previewTemplateId, setPreviewTemplateId] = useState(null);
  const [previewAccentColor, setPreviewAccentColor] = useState(null);

  const featuredTemplates = FEATURED_TEMPLATE_IDS.map((id) =>
    TEMPLATE_CATALOG.find((t) => t.id === id)
  ).filter(Boolean);

  const handleUseTemplate = (tplId, accentColor, customDesign = null) => {
    createNewResume('My Resume');
    applyTemplate(tplId, accentColor || '#5064F5', customDesign);
    setViewMode('form');
    navigate('/app/career/resume-builder/create');
  };

  return (
    <div className="bg-[#F5F7FB] dark:bg-[#0E1422]">
      {/* ── SECTION 3: TEMPLATE SHOWCASE ("Find your perfect template") ── */}
      <section
        id="templates-preview"
        className="py-12 sm:py-16 border-t border-[#DCE3EE] dark:border-[#303C50]"
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="mb-8 sm:mb-10 space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#A8B5CA]">
              <FileText className="w-3.5 h-3.5 text-[#5064F5]" />
              <span>Resume Builder</span>
            </div>
            <h2
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              className="font-bold tracking-tight text-[clamp(1.75rem,2.6vw,2.35rem)] text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Find your perfect template
            </h2>
            <p className="text-sm text-[#64748B] dark:text-[#A8B5CA] leading-relaxed max-w-2xl">
              Choose from professionally designed, ATS-friendly resume templates tailored for tech careers and beyond.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {featuredTemplates.map((tpl) => (
              <ResumeTemplateCard
                key={tpl.id}
                variant="showcase"
                template={tpl}
                isSelected={currentTemplate === tpl.id}
                onSelect={handleUseTemplate}
                onPreview={(id, color) => {
                  setPreviewTemplateId(id);
                  setPreviewAccentColor(color);
                }}
              />
            ))}
          </div>

          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => {
                setViewMode('templates');
                navigate('/app/career/resume-builder/templates');
              }}
              className="inline-flex items-center gap-2 h-11 px-6 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] hover:border-[#5064F5] hover:bg-slate-50 dark:hover:bg-[#222E45] text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] shadow-2xs transition-colors cursor-pointer"
            >
              <Layers className="w-4 h-4 text-[#5064F5]" />
              <span>Explore all templates</span>
              <ArrowRight className="w-4 h-4 text-[#64748B] dark:text-[#A8B5CA]" />
            </button>
          </div>
        </div>
      </section>

      {/* ── SECTION 4: ROLE-SPECIFIC RESUME STARTERS ── */}
      <RoleStartersSection variant="landing" />

      <TemplatePreviewModal
        isOpen={!!previewTemplateId}
        onClose={() => setPreviewTemplateId(null)}
        templateId={previewTemplateId}
        accentColor={previewAccentColor}
        template={TEMPLATE_CATALOG.find((t) => t.id === previewTemplateId)}
        onApply={handleUseTemplate}
      />
    </div>
  );
};

export default ResumeTemplatesPreview;
