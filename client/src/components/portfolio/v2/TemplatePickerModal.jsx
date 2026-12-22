import React, { Suspense, useState } from 'react';
import { X, Eye, Check, Monitor, Smartphone, Sparkles } from 'lucide-react';
import { TEMPLATE_LIST, buildSeedDocForTemplate } from './templates/registry';
import TemplateRendererBase from './templates/TemplateRendererBase';

export function TemplatePickerModal({ isOpen, onClose, activeTemplateId, onSelectTemplate }) {
  const [previewId, setPreviewId] = useState(null);
  const [previewDevice, setPreviewDevice] = useState('desktop');

  if (!isOpen) return null;

  const previewDoc = previewId ? buildSeedDocForTemplate(previewId) : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-950 border border-slate-800 rounded-2xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden text-slate-100 shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-400" />
              Curated 20-Template Engine (Zero Data-Loss Switching)
            </h2>
            <p className="text-xs text-slate-400">
              Switch anytime—your sections, text, links, and cards stay 100% intact.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {previewDoc ? (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="px-6 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setPreviewId(null)}
                className="text-xs text-sky-400 hover:underline"
              >
                ← Back to all 20 templates
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-1.5 rounded ${previewDevice === 'desktop' ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400'}`}
                >
                  <Monitor className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-1.5 rounded ${previewDevice === 'mobile' ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400'}`}
                >
                  <Smartphone className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTemplate(previewId);
                    setPreviewId(null);
                    onClose();
                  }}
                  className="ml-2 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold"
                >
                  Use This Template
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-slate-900/60 p-6 flex justify-center">
              <div
                className="border border-slate-700 rounded-xl overflow-hidden shadow-2xl transition-all"
                style={{ width: previewDevice === 'mobile' ? 390 : '100%', maxWidth: 1120 }}
              >
                <Suspense fallback={<div className="p-8 text-sm text-slate-400">Loading preview...</div>}>
                  <TemplateRendererBase doc={previewDoc} />
                </Suspense>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {TEMPLATE_LIST.map((tpl) => {
              const active = tpl.id === activeTemplateId;
              const { bg, surface, primary, text } = tpl.defaultTokens.colorPalette;
              return (
                <div
                  key={tpl.id}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-all ${
                    active ? 'border-sky-400 bg-sky-500/10' : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                  }`}
                >
                  <div className="space-y-2">
                    <div
                      className="h-20 rounded-lg p-3 flex flex-col justify-between border"
                      style={{ backgroundColor: bg, borderColor: `${primary}44` }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded" style={{ backgroundColor: surface, color: primary }}>
                          #{tpl.number}
                        </span>
                        <div className="flex gap-1">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: bg, border: '1px solid #475569' }} />
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: primary }} />
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: text }} />
                        </div>
                      </div>
                      <div className="text-xs font-semibold truncate" style={{ color: text }}>
                        {tpl.name}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-medium text-slate-200">{tpl.persona}</div>
                      <div className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{tpl.geometry}</div>
                      <div className="text-[10px] text-slate-500 mt-1">
                        {tpl.defaultTokens.typography.headingFont} + {tpl.defaultTokens.typography.bodyFont}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setPreviewId(tpl.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs text-slate-300"
                    >
                      <Eye className="w-3.5 h-3.5" /> Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTemplate(tpl.id);
                        onClose();
                      }}
                      className={`flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                        active ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                      }`}
                    >
                      {active ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Active
                        </>
                      ) : (
                        'Apply'
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
