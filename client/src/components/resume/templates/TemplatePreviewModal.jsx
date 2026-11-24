import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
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
    if (typeof window === 'undefined') return 0.68;
    // Maintain generous gap from top navbar (64px + padding) and bottom margin
    const availableH = Math.max(380, window.innerHeight - 160);
    const availableW = Math.max(280, window.innerWidth - 64);
    const scaleY = availableH / 1123;
    const scaleX = availableW / 794;
    return Math.max(0.48, Math.min(0.82, Math.round(Math.min(scaleX, scaleY) * 100) / 100));
  };

  const [zoom, setZoom] = useState(() => calculateFitZoom());

  // Auto-fit zoom on mount and window resize
  useEffect(() => {
    const handleResize = () => {
      setZoom(calculateFitZoom());
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Sync zoom when opened
  useEffect(() => {
    if (isOpen) {
      setZoom(calculateFitZoom());
    }
  }, [isOpen, templateId]);

  // ESC key to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Retrieve authentic default design for this template (or custom template)
  const customFound = customTemplates.find((t) => t.id === templateId);
  const defaultDesign =
    customFound?.design ||
    propTemplate?.design ||
    getTemplateDefaultDesign(templateId || storeResume?.design?.template || 'modern');

  const effectiveAccentColor =
    accentColor ||
    propTemplate?.defaultAccentColor ||
    defaultDesign?.accentColor;

  // Use customResume if provided, otherwise standard rich sample dummy resume
  const previewResume = customResume || {
    ...SAMPLE_PREVIEW_RESUME,
    design: {
      ...defaultDesign,
      ...(effectiveAccentColor ? { accentColor: effectiveAccentColor } : {}),
    },
  };

  const fitWidth = Math.round(794 * zoom);
  const fitHeight = Math.round(1123 * zoom);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 pt-12 sm:pt-16 pb-8 sm:pb-12 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150 overflow-y-auto cursor-pointer"
    >
      {/* Center Wrapper holding the preview document */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex flex-col items-center max-w-full cursor-default"
      >
        {/* Render Authentic Document scaled to fit viewport */}
        <div
          style={{
            width: `${fitWidth}px`,
            height: `${fitHeight}px`,
            maxHeight: 'calc(100vh - 100px)',
          }}
          className="relative bg-white rounded-xl shadow-[0_25px_70px_rgba(0,0,0,0.6)] overflow-y-auto custom-scrollbar flex-shrink-0 select-none border-0"
        >
          <div
            style={{
              width: '794px',
              height: '1123px',
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
            }}
          >
            <ResumePreviewDocument resume={previewResume} />
          </div>
        </div>
      </div>
    </div>
  );
};
