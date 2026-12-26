import React from 'react';
import {
  FileText,
  Download,
  X,
  CheckCircle2,
  Printer,
  Info,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { useResumeStore } from '../../stores/useResumeStore';
import { triggerPdfExport } from '../../utils/pdfExport';

export const PdfExportModal = ({ isOpen, onClose }) => {
  const { resume, updateDesignSettings } = useResumeStore();

  if (!isOpen) return null;

  const pageSize = resume.design?.pageSize || 'a4';
  const isLetter = pageSize === 'letter';

  const handleExport = () => {
    triggerPdfExport(resume);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150 no-print">
      <div className="bg-app-card border border-app-border rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-app-border bg-app-bg/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-app-text">Export Resume PDF</h3>
              <p className="text-[11px] text-app-muted">High-fidelity vector PDF with clickable hyperlinks</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-app-muted hover:text-app-text hover:bg-app-hover transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Format Selection */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-app-text block">
              Paper Format
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => updateDesignSettings({ pageSize: 'a4' })}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                  !isLetter
                    ? 'bg-emerald-500/10 border-emerald-500 text-app-text font-bold ring-1 ring-emerald-500/30'
                    : 'bg-app-bg hover:bg-app-hover border-app-border text-app-muted'
                }`}
              >
                <div className="font-bold">A4 Standard</div>
                <div className="text-[10px] text-app-muted mt-0.5">210 × 297 mm (International)</div>
              </button>

              <button
                type="button"
                onClick={() => updateDesignSettings({ pageSize: 'letter' })}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                  isLetter
                    ? 'bg-emerald-500/10 border-emerald-500 text-app-text font-bold ring-1 ring-emerald-500/30'
                    : 'bg-app-bg hover:bg-app-hover border-app-border text-app-muted'
                }`}
              >
                <div className="font-bold">US Letter</div>
                <div className="text-[10px] text-app-muted mt-0.5">8.5 × 11 in (North America)</div>
              </button>
            </div>
          </div>

          {/* Export Instructions Card */}
          <div className="p-3.5 rounded-xl bg-app-input border border-app-border text-xs space-y-2 text-app-muted">
            <div className="flex items-center gap-1.5 font-bold text-app-text">
              <Info className="w-3.5 h-3.5 text-emerald-400" />
              <span>Recommended Browser Print Settings</span>
            </div>
            <ul className="text-[11px] space-y-1 list-disc list-inside leading-relaxed">
              <li><strong>Destination:</strong> Select <em>&quot;Save as PDF&quot;</em></li>
              <li><strong>Margins:</strong> Set to <em>&quot;None&quot;</em> (template margins applied automatically)</li>
              <li><strong>Options:</strong> Enable <em>&quot;Background graphics&quot;</em> to preserve accent colors</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-app-border bg-app-bg/50">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleExport}
            leftIcon={<Printer className="w-3.5 h-3.5" />}
          >
            Export / Print PDF
          </Button>
        </div>
      </div>
    </div>
  );
};

