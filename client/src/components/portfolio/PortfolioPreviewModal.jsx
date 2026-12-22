import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Monitor, Tablet, Smartphone, LayoutTemplate } from 'lucide-react';
import { RenderPortfolioTemplate } from './templateRegistry';
import { portfolioDataFromProfile, DEMO_PORTFOLIO_DATA } from '../../data/portfolioPreviewData';
import { getPortfolioTemplate } from '../../data/portfolioTemplates';

const DEVICES = {
  desktop: { label: 'Desktop', Icon: Monitor, width: 1000 },
  tablet: { label: 'Tablet', Icon: Tablet, width: 768 },
  mobile: { label: 'Mobile', Icon: Smartphone, width: 390 },
};

export const PortfolioPreviewModal = ({
  isOpen,
  onClose,
  template,
  profile,
  data,
  onUseTemplate,
  device: controlledDevice,
  onDeviceChange,
}) => {
  const [internalDevice, setInternalDevice] = useState('desktop');

  const device = controlledDevice || internalDevice;
  const setDevice = onDeviceChange || setInternalDevice;

  useEffect(() => {
    if (isOpen) {
      if (controlledDevice) setDevice('desktop');
    }
  }, [isOpen, template?.id]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen || !template) return null;

  const previewData = data || portfolioDataFromProfile(profile) || DEMO_PORTFOLIO_DATA;
  const Device = DEVICES[device]?.Icon || Monitor;
  const deviceWidth = DEVICES[device]?.width || 1000;

  const handleUse = () => {
    if (onUseTemplate) {
      onUseTemplate(template);
    }
  };

  const markup = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${template.name}`}
      onClick={onClose}
      className="fixed inset-0 z-[999] flex flex-col items-center bg-slate-950/85 p-3 backdrop-blur-sm sm:p-6"
    >
      <div className="mb-3 flex w-full max-w-4xl flex-wrap items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
        <div className="choice-buttons flex items-center">
          {Object.entries(DEVICES).map(([key, d]) => (
            <button
              key={key}
              type="button"
              onClick={() => setDevice(key)}
              aria-pressed={device === key}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                device === key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-white/80 hover:bg-white/15 hover:text-white'
              }`}
            >
              <d.Icon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{d.label}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-xs text-white/80">
          <span className="font-medium text-white">{template.name}</span>
          <span className="rounded-md bg-white/10 px-2 py-0.5">{template.category}</span>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 w-full items-start justify-center overflow-auto" onClick={(e) => e.stopPropagation()}>
        <div
          className="w-full max-w-[1000px] overflow-hidden rounded-xl bg-slate-950 shadow-2xl ring-1 ring-white/15 transition-all duration-200"
          style={{ maxWidth: `${deviceWidth}px` }}
        >
          <RenderPortfolioTemplate templateId={template.id} data={previewData} />
        </div>
      </div>

      <div className="mt-3 flex w-full max-w-4xl flex-wrap items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 text-[11px] text-white/60">
          <LayoutTemplate className="h-3.5 w-3.5" />
          {DEVICES[device]?.label} view · {Object.keys(DEVICES).length} devices available
        </div>
        <div className="flex gap-2">
          {onUseTemplate && (
            <button
              type="button"
              onClick={handleUse}
              className="inline-flex items-center rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              <LayoutTemplate className="h-3.5 w-3.5 mr-1.5" /> Use Template
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/10"
          >
            Close
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onClose(); }}
        aria-label="Close preview"
        className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(markup, document.body) : markup;
};

export default PortfolioPreviewModal;
