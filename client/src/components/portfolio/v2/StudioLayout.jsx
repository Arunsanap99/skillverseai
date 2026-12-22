/**
 * SkillVerse AI — Canva-Style Split-Pane Visual Studio (V2.0)
 *
 * - Top Command Bar (56px): Title, Template Switcher, Undo/Redo (Ctrl+Z/Y),
 *   Viewport Switcher (1280px / 768px / 390px), Auto-Save pill, Preview URL, Publish.
 * - Left Nav Rail (64px) + Inspector Drawer (340px): Sections, Add Block, Theme, Card Style, Widgets/SEO.
 * - Right Live Preview Canvas: Sub-50ms Zustand+Immer sync with hover overlays & Click-to-Edit.
 */

import React, { Suspense, useEffect, useState } from 'react';
import {
  Layers, PlusSquare, Palette, Paintbrush, Settings, Undo2, Redo2,
  Monitor, Tablet, Smartphone, ExternalLink, Rocket, LayoutTemplate,
  CheckCircle2, Loader2, CircleDot, Download,
} from 'lucide-react';
import { toast } from 'sonner';
import { usePortfolioV2Store } from '../../../stores/usePortfolioV2Store';
import { getTemplateMeta } from './templates/registry';
import TemplateRendererBase from './templates/TemplateRendererBase';
import { TemplatePickerModal } from './TemplatePickerModal';
import { PublishModal } from './PublishModal';
import {
  SectionsInspector,
  BlockLibraryInspector,
  ThemeInspector,
  CardStyleInspector,
  WidgetsAndSeoInspector,
} from './StudioInspectors';

const VIEWPORT_WIDTHS = {
  desktop: 1280,
  tablet: 768,
  mobile: 390,
};

const NAV_TABS = [
  { id: 'sections', label: 'Sections', icon: Layers },
  { id: 'blocks', label: 'Blocks', icon: PlusSquare },
  { id: 'theme', label: 'Theme', icon: Palette },
  { id: 'card', label: 'Card', icon: Paintbrush },
  { id: 'widgets', label: 'Widgets', icon: Settings },
];

export function StudioLayout({ initialDoc = null, onBack = null }) {
  const store = usePortfolioV2Store();
  const [showTemplates, setShowTemplates] = useState(false);
  const [showPublish, setShowPublish] = useState(false);

  useEffect(() => {
    if (initialDoc) {
      store.initDoc(initialDoc);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDoc?.id]);

  // Ctrl+Z / Ctrl+Y Undo & Redo keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      const isMod = e.ctrlKey || e.metaKey;
      if (!isMod) return;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        usePortfolioV2Store.temporal.getState().undo();
      } else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
        e.preventDefault();
        usePortfolioV2Store.temporal.getState().redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(store.doc, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(store.doc.slug || store.doc.name || 'portfolio').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Portfolio JSON exported!');
  };

  const templateMeta = getTemplateMeta(store.doc.templateId);
  const temporalState = usePortfolioV2Store.temporal.getState();

  return (
    <div className="fixed inset-0 z-40 h-screen w-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* Top Command Bar (56px) */}
      <header className="h-14 shrink-0 border-b border-slate-800 bg-slate-950 px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300"
            >
              ← Back
            </button>
          )}
          <input
            type="text"
            value={store.doc.name || ''}
            onChange={(e) => store.setPortfolioName(e.target.value)}
            className="bg-transparent text-sm font-semibold text-white outline-none border border-transparent focus:border-slate-700 rounded px-2 py-1 w-44 sm:w-56 truncate"
            placeholder="Portfolio Title"
          />
          <button
            type="button"
            onClick={() => setShowTemplates(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-sky-300 font-medium"
          >
            <LayoutTemplate className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{templateMeta.name}</span>
          </button>
        </div>

        {/* Center: Undo/Redo + Viewport Switcher */}
        <div className="hidden md:flex items-center gap-2">
          <div className="choice-buttons flex items-center">
            <button
              type="button"
              onClick={() => temporalState.undo()}
              title="Undo (Ctrl+Z)"
              className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => temporalState.redo()}
              title="Redo (Ctrl+Y)"
              className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="choice-buttons flex items-center">
            {[
              ['desktop', Monitor, 'Desktop (1280px)'],
              ['tablet', Tablet, 'Tablet (768px)'],
              ['mobile', Smartphone, 'Mobile (390px)'],
            ].map(([id, Icon, label]) => (
              <button
                key={id}
                type="button"
                title={label}
                onClick={() => store.setViewport(id)}
                className={`p-1.5 rounded ${
                  store.viewport === id ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
        </div>

        {/* Right: Auto-Save Pill + Preview URL + Publish */}
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-[11px] text-slate-300">
            {store.saveState === 'saving' ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin text-sky-400" /> Saving
              </>
            ) : store.saveState === 'dirty' ? (
              <>
                <CircleDot className="w-3 h-3 text-amber-400" /> Unsaved
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Saved
              </>
            )}
          </span>

          {store.doc.slug && (
            <a
              href={`/p/${store.doc.slug}`}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-800 hover:bg-slate-900 text-xs text-slate-300"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Live
            </a>
          )}

          <button
            type="button"
            onClick={handleExportJson}
            title="Export Portfolio JSON"
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-800 hover:bg-slate-900 text-xs text-slate-300"
          >
            <Download className="w-3.5 h-3.5" /> Export
          </button>

          <button
            type="button"
            onClick={() => setShowPublish(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold"
          >
            <Rocket className="w-3.5 h-3.5" /> Publish
          </button>
        </div>
      </header>

      {/* Main Split-Pane Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Navigation Rail (64px) */}
        <nav className="w-16 shrink-0 border-r border-slate-800 bg-slate-950 flex flex-col items-center py-3 gap-2">
          {NAV_TABS.map(({ id, label, icon: Icon }) => {
            const active = store.activeInspectorTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => store.setInspectorTab(id)}
                className={`w-12 py-2 rounded-xl flex flex-col items-center gap-1 text-[10px] transition-colors ${
                  active ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Inspector Drawer (340px) */}
        <aside className="w-[340px] shrink-0 border-r border-slate-800 bg-slate-950/80 overflow-y-auto p-4">
          {store.activeInspectorTab === 'sections' && <SectionsInspector store={store} />}
          {store.activeInspectorTab === 'blocks' && <BlockLibraryInspector store={store} />}
          {store.activeInspectorTab === 'theme' && <ThemeInspector store={store} />}
          {store.activeInspectorTab === 'card' && <CardStyleInspector store={store} />}
          {store.activeInspectorTab === 'widgets' && <WidgetsAndSeoInspector store={store} />}
        </aside>

        {/* Right Live Preview Canvas */}
        <main className="flex-1 bg-slate-900/70 overflow-auto p-6 flex justify-center items-start">
          <div
            className="rounded-2xl border border-slate-800 overflow-hidden shadow-2xl transition-all duration-200 bg-slate-950"
            style={{
              width: VIEWPORT_WIDTHS[store.viewport],
              maxWidth: '100%',
              minHeight: '82vh',
            }}
          >
            <Suspense fallback={<div className="p-8 text-sm text-slate-400">Rendering template...</div>}>
              <TemplateRendererBase
                doc={store.doc}
                isInteractive
                selectedBlockId={store.selectedBlockId}
                selectedCardId={store.selectedCardId}
                onSelectBlock={store.selectBlock}
                onSelectCard={store.selectCard}
                onUpdateSectionData={store.updateSectionData}
                onUpdateCard={store.updateCard}
                onDuplicateCard={store.duplicateCard}
                onDeleteCard={store.deleteCard}
              />
            </Suspense>
          </div>
        </main>
      </div>

      <TemplatePickerModal
        isOpen={showTemplates}
        onClose={() => setShowTemplates(false)}
        activeTemplateId={store.doc.templateId}
        onSelectTemplate={(tplId) => {
          const meta = getTemplateMeta(tplId);
          store.switchTemplate(tplId, meta.defaultTokens);
        }}
      />

      <PublishModal
        isOpen={showPublish}
        onClose={() => setShowPublish(false)}
        store={store}
      />
    </div>
  );
}
