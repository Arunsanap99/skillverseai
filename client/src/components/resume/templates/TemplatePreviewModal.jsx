import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Check } from 'lucide-react';
import { ResumePreviewDocument } from '../ResumePreviewDocument';
import { useResumeStore } from '../../../stores/useResumeStore';
import { getTemplateDefaultDesign } from '../../../services/resumeService';
import { SAMPLE_PREVIEW_RESUME } from '../../../data/samplePreviewResume';

export { SAMPLE_PREVIEW_RESUME };

export const TemplatePreviewModal = ({
  isOpen,
  onClose,
  templateId,
  accentColor,
  template: propTemplate,
  customResume = null,
  onApply = null,
}) => {
  const storeResume = useResumeStore((state) => state.resume);
  const customTemplates = useResumeStore((state) => state.customTemplates || []);

  const calculateFitZoom = () => {
    if (typeof window === 'undefined') return 0.62;
    const availableH = Math.max(360, window.innerHeight - 64);
    const availableW = Math.max(280, window.innerWidth - 88);
    const scaleY = availableH / 1123;
    const scaleX = availableW / 794;
    return Math.max(0.42, Math.min(0.7, Math.round(Math.min(scaleX, scaleY) * 100) / 100));
  };

  const [zoom, setZoom] = useState(() => calculateFitZoom());

  useEffect(() => {
    const handleResize = () => setZoom(calculateFitZoom());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (isOpen) setZoom(calculateFitZoom());
  }, [isOpen, templateId]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const customFound = customTemplates.find((t) => t.id === templateId);
  const defaultDesign =
    customFound?.design ||
    propTemplate?.design ||
    getTemplateDefaultDesign(templateId || storeResume?.design?.template || 'modern');

  const effectiveAccentColor =
    accentColor ||
    propTemplate?.defaultAccentColor ||
    defaultDesign?.accentColor;

  const previewResume = customResume || {
    ...SAMPLE_PREVIEW_RESUME,
    design: {
      ...defaultDesign,
      bodyFontSize: defaultDesign?.bodyFontSize ? Math.max(Number(defaultDesign.bodyFontSize), 12) : 12,
      headingFontSize: defaultDesign?.headingFontSize ? Math.max(Number(defaultDesign.headingFontSize), 14.5) : 14.5,
      sectionTitleFontSize: defaultDesign?.sectionTitleFontSize
        ? Math.max(Number(defaultDesign.sectionTitleFontSize), 13.5)
        : 13.5,
      nameFontSize: defaultDesign?.nameFontSize ? Math.max(Number(defaultDesign.nameFontSize), 28) : 28,
      pageMargins: Math.min(Number(defaultDesign?.pageMargins) || 12, 12),
      sectionSpacing: Math.min(Number(defaultDesign?.sectionSpacing) || 14, 14),
      lineHeight: Number(defaultDesign?.lineHeight) || 1.4,
      ...(effectiveAccentColor ? { accentColor: effectiveAccentColor } : {}),
    },
  };

  const fitWidth = Math.round(794 * zoom);
  const fitHeight = Math.round(1123 * zoom);

  const modalMarkup = (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${propTemplate?.name || 'Template'} preview`}
      className="fixed inset-0 z-[999] flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150 cursor-pointer"
    >
      {/* Floating Close Button — no bulky top header bar */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label="Close template preview"
        title="Close preview (Esc)"
        className="fixed top-4 right-4 sm:top-5 sm:right-5 z-[1000] w-9 h-9 rounded-full bg-white/95 dark:bg-[#161D2E]/95 border border-[#DCE3EE] dark:border-[#303C50] text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#5064F5] hover:text-[#5064F5] shadow-lg flex items-center justify-center cursor-pointer transition-colors"
      >
        <X className="w-4 h-4" />
      </button>

      {/* Crisp White A4 Resume Sheet */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: `${fitWidth}px`,
          height: `${fitHeight}px`,
        }}
        className="relative bg-white rounded-xl ring-1 ring-black/10 dark:ring-white/15 shadow-[0_25px_70px_rgba(0,0,0,0.6)] overflow-hidden flex-shrink-0 select-none cursor-default"
      >
        <div
          style={{
            width: '794px',
            height: '1123px',
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
          }}
          className="pointer-events-none"
        >
          <ResumePreviewDocument resume={previewResume} />
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalMarkup, document.body) : modalMarkup;
};
