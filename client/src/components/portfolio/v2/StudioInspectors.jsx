import React, { useState } from 'react';
import { DndContext, PointerSensor, useSensor, useSensors, closestCenter } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical, Eye, EyeOff, Copy, Trash2, Plus, Sparkles, RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  BLOCK_LIBRARY,
  CARD_VARIANTS,
  CURATED_PALETTES,
  FONT_PAIRINGS,
} from '../../../data/portfolioV2Schema';
import { apiPost } from '../../../services/api';

function SortableSectionRow({ section, isSelected, onSelect, onToggle, onDuplicate, onDelete }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={() => onSelect(section.id)}
      className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
        isDragging
          ? 'bg-sky-500/20 border-sky-400'
          : isSelected
            ? 'bg-slate-800 border-sky-500/60 text-white'
            : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
      }`}
    >
      <span {...attributes} {...listeners} className="cursor-grab text-slate-500 hover:text-slate-300">
        <GripVertical className="w-3.5 h-3.5" />
      </span>
      <span className="flex-1 truncate font-medium">{section.title || section.type}</span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle(section.id);
        }}
        className="p-1 text-slate-400 hover:text-white"
        title={section.visible !== false ? 'Hide section' : 'Show section'}
      >
        {section.visible !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDuplicate(section.id);
        }}
        className="p-1 text-slate-400 hover:text-sky-400"
        title="Duplicate section"
      >
        <Copy className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDelete(section.id);
        }}
        className="p-1 text-slate-400 hover:text-rose-400"
        title="Delete section"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function SectionsInspector({ store }) {
  const {
    doc,
    selectedBlockId,
    selectBlock,
    reorderSections,
    toggleSectionVisibility,
    duplicateBlock,
    deleteBlock,
    updateSectionData,
    addCard,
    updateCard,
    selectCard,
  } = store;

  const [rewriting, setRewriting] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const sections = [...(doc.sections || [])].sort((a, b) => a.order - b.order);
  const selectedSection = sections.find((s) => s.id === selectedBlockId);

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = sections.findIndex((s) => s.id === active.id);
    const newIdx = sections.findIndex((s) => s.id === over.id);
    if (oldIdx !== -1 && newIdx !== -1) reorderSections(oldIdx, newIdx);
  };

  const handleAiRewrite = async (text, onApply) => {
    if (!text) return;
    setRewriting(true);
    try {
      const res = await apiPost('/portfolio/ai-rewrite', { text, tone: 'impact' });
      const rewritten = res?.data?.rewritten;
      if (rewritten) {
        onApply(rewritten);
        toast.success('Enhanced with Gemini AI');
      }
    } catch {
      toast.error('AI rewrite unavailable right now');
    } finally {
      setRewriting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
          Sections (Drag to Reorder)
        </div>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-1.5">
              {sections.map((sec) => (
                <SortableSectionRow
                  key={sec.id}
                  section={sec}
                  isSelected={sec.id === selectedBlockId}
                  onSelect={selectBlock}
                  onToggle={toggleSectionVisibility}
                  onDuplicate={duplicateBlock}
                  onDelete={deleteBlock}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>

      {selectedSection && (
        <div className="pt-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold text-white">Edit: {selectedSection.title || selectedSection.type}</div>
            {Array.isArray(selectedSection.items) && (
              <button
                type="button"
                onClick={() => addCard(selectedSection.id)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-sky-500/20 text-sky-300 text-[11px] hover:bg-sky-500/30"
              >
                <Plus className="w-3 h-3" /> Add Card
              </button>
            )}
          </div>

          {selectedSection.type === 'hero' && (
            <div className="space-y-2.5 text-xs">
              <input
                type="text"
                placeholder="Full Name"
                value={selectedSection.data?.name || ''}
                onChange={(e) => updateSectionData(selectedSection.id, { name: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-slate-100"
              />
              <input
                type="text"
                placeholder="Headline"
                value={selectedSection.data?.headline || ''}
                onChange={(e) => updateSectionData(selectedSection.id, { headline: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-slate-100"
              />
              <textarea
                rows={3}
                placeholder="Short Bio"
                value={selectedSection.data?.bio || ''}
                onChange={(e) => updateSectionData(selectedSection.id, { bio: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-slate-100 resize-none"
              />
              <button
                type="button"
                disabled={rewriting}
                onClick={() =>
                  handleAiRewrite(selectedSection.data?.bio, (next) =>
                    updateSectionData(selectedSection.id, { bio: next })
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-violet-500/20 text-violet-300 text-[11px] hover:bg-violet-500/30"
              >
                <Sparkles className="w-3 h-3" /> {rewriting ? 'Rewriting...' : 'AI Enhance Bio'}
              </button>
            </div>
          )}

          {(selectedSection.type === 'about' || selectedSection.type === 'custom') && (
            <textarea
              rows={4}
              value={selectedSection.data?.summary || selectedSection.data?.body || ''}
              onChange={(e) =>
                updateSectionData(
                  selectedSection.id,
                  selectedSection.type === 'about' ? { summary: e.target.value } : { body: e.target.value }
                )
              }
              className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs text-slate-100"
            />
          )}

          {Array.isArray(selectedSection.items) && (
            <div className="space-y-2">
              {selectedSection.items.map((item) => (
                <div
                  key={item.cardId}
                  onClick={() => selectCard(selectedSection.id, item.cardId)}
                  className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 cursor-pointer space-y-1.5"
                >
                  <input
                    type="text"
                    value={item.title || item.role || item.author || ''}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) =>
                      updateCard(
                        selectedSection.id,
                        item.cardId,
                        item.role !== undefined ? { role: e.target.value } : { title: e.target.value }
                      )
                    }
                    className="w-full bg-transparent text-xs font-medium text-white outline-none"
                  />
                  {item.summary !== undefined && (
                    <textarea
                      rows={2}
                      value={item.summary}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => updateCard(selectedSection.id, item.cardId, { summary: e.target.value })}
                      className="w-full bg-transparent text-[11px] text-slate-400 outline-none resize-none"
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function BlockLibraryInspector({ store }) {
  return (
    <div className="space-y-2.5">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        Add Block to Canvas
      </div>
      {BLOCK_LIBRARY.map((block) => (
        <button
          key={block.type}
          type="button"
          onClick={() => {
            store.addBlock(block.type);
            toast.success(`Added ${block.label}`);
          }}
          className="w-full text-left p-3 rounded-xl border border-slate-800 bg-slate-900/60 hover:border-sky-500/50 hover:bg-slate-800/80 transition-colors flex items-center justify-between gap-2"
        >
          <div>
            <div className="text-xs font-semibold text-slate-100">{block.label}</div>
            <div className="text-[11px] text-slate-400">{block.description}</div>
          </div>
          <Plus className="w-4 h-4 text-sky-400 shrink-0" />
        </button>
      ))}
    </div>
  );
}

export function ThemeInspector({ store }) {
  const theme = store.doc.globalTheme;
  const palette = theme.colorPalette;

  return (
    <div className="space-y-5 text-xs">
      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Curated Palettes</div>
        <div className="grid grid-cols-2 gap-2">
          {CURATED_PALETTES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => store.updateGlobalTheme({ colorPalette: p.colorPalette })}
              className="p-2 rounded-lg border border-slate-800 bg-slate-900 hover:border-sky-500/60 text-left space-y-1.5"
            >
              <div className="flex gap-1">
                {Object.values(p.colorPalette).slice(0, 4).map((hex, i) => (
                  <span key={i} className="w-3.5 h-3.5 rounded-full border border-slate-700" style={{ backgroundColor: hex }} />
                ))}
              </div>
              <div className="text-[11px] text-slate-200 truncate">{p.name}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Custom Colors</div>
        <div className="grid grid-cols-2 gap-2">
          {[
            ['bg', 'Background'],
            ['surface', 'Surface'],
            ['primary', 'Accent'],
            ['text', 'Text'],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800">
              <span className="text-slate-300">{label}</span>
              <input
                type="color"
                value={palette[key]?.startsWith('#') ? palette[key] : '#38BDF8'}
                onChange={(e) => store.updateGlobalTheme({ colorPalette: { [key]: e.target.value } })}
                className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
              />
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Typography Pairing</div>
        <select
          value={`${theme.typography.headingFont}|${theme.typography.bodyFont}`}
          onChange={(e) => {
            const [headingFont, bodyFont] = e.target.value.split('|');
            store.updateGlobalTheme({ typography: { headingFont, bodyFont } });
          }}
          className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
        >
          {FONT_PAIRINGS.map((fp) => (
            <option key={fp.id} value={`${fp.headingFont}|${fp.bodyFont}`}>
              {fp.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Spacing Rhythm</div>
        <div className="grid grid-cols-3 gap-1.5">
          {['compact', 'comfortable', 'spacious'].map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => store.updateGlobalTheme({ spacing: sp })}
              className={`py-1.5 rounded-lg border capitalize ${
                theme.spacing === sp ? 'border-sky-400 bg-sky-500/20 text-sky-300' : 'border-slate-800 bg-slate-900 text-slate-400'
              }`}
            >
              {sp}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Corner Radius</div>
        <div className="grid grid-cols-4 gap-1.5">
          {['0px', '6px', '12px', '20px'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => store.updateGlobalTheme({ borderRadius: r })}
              className={`py-1.5 rounded-lg border ${
                theme.borderRadius === r ? 'border-sky-400 bg-sky-500/20 text-sky-300' : 'border-slate-800 bg-slate-900 text-slate-400'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CardStyleInspector({ store }) {
  const {
    doc,
    selectedBlockId,
    selectedCardId,
    updateCard,
    updateCardStyle,
    duplicateCard,
    deleteCard,
  } = store;
  const section = doc.sections.find((s) => s.id === selectedBlockId);
  const card = section?.items?.find((c) => c.cardId === selectedCardId);

  if (!card) {
    return (
      <div className="p-4 rounded-xl border border-dashed border-slate-800 text-xs text-slate-400 text-center">
        Click any card on the live canvas (e.g. a Project, Experience, or Skill) to edit its content, links, tags, and individual visual style.
      </div>
    );
  }

  const cs = card.cardStyle || {};
  const isExperience = section?.type === 'experience';
  const isEducation = section?.type === 'education';
  const isCert = section?.type === 'certifications';
  const isTestimonial = section?.type === 'testimonials';
  const isProject = section?.type === 'projects';

  return (
    <div className="space-y-4 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="font-semibold text-white truncate">{card.title || card.role || card.author || 'Selected Card'}</div>
          <div className="text-[11px] text-slate-400 capitalize">{section?.type || 'Card'} Content & Style</div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            title="Duplicate Card"
            onClick={() => duplicateCard(section.id, card.cardId)}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Delete Card"
            onClick={() => deleteCard(section.id, card.cardId)}
            className="p-1.5 rounded bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Content Editor */}
      <div className="space-y-2 pb-3 border-b border-slate-800">
        <div className="text-[11px] uppercase tracking-wider text-slate-400">Content</div>
        <input
          type="text"
          placeholder={isExperience ? 'Role / Title' : isTestimonial ? 'Author Name' : 'Title'}
          value={isExperience ? card.role || '' : isTestimonial ? card.author || '' : card.title || ''}
          onChange={(e) =>
            updateCard(
              section.id,
              card.cardId,
              isExperience ? { role: e.target.value } : isTestimonial ? { author: e.target.value } : { title: e.target.value }
            )
          }
          className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-slate-100 outline-none focus:border-sky-500"
        />

        {(isExperience || isEducation || isCert || isTestimonial) && (
          <input
            type="text"
            placeholder={isExperience ? 'Company' : isEducation ? 'Institution' : isCert ? 'Issuer' : 'Role / Subtitle'}
            value={card.company || card.institution || card.issuer || card.subtitle || ''}
            onChange={(e) => {
              const key = isExperience ? 'company' : isEducation ? 'institution' : isCert ? 'issuer' : 'subtitle';
              updateCard(section.id, card.cardId, { [key]: e.target.value });
            }}
            className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-slate-100 outline-none focus:border-sky-500"
          />
        )}

        {(isExperience || isEducation || isCert) && (
          <input
            type="text"
            placeholder={isCert ? 'Date (e.g. 2025)' : 'Duration (e.g. 2024 – Present)'}
            value={card.duration || card.date || ''}
            onChange={(e) =>
              updateCard(section.id, card.cardId, isCert ? { date: e.target.value } : { duration: e.target.value })
            }
            className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-slate-100 outline-none focus:border-sky-500"
          />
        )}

        {section?.type !== 'skills' && (
          <textarea
            rows={3}
            placeholder={isTestimonial ? 'Quote' : 'Summary / Impact (Challenge → Solution → Outcome)'}
            value={isTestimonial ? card.quote || '' : card.summary || ''}
            onChange={(e) =>
              updateCard(
                section.id,
                card.cardId,
                isTestimonial ? { quote: e.target.value } : { summary: e.target.value }
              )
            }
            className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-slate-100 outline-none focus:border-sky-500 resize-none"
          />
        )}

        {(isProject || isExperience) && (
          <input
            type="text"
            placeholder="Tags (comma-separated, e.g. React, Node.js)"
            value={Array.isArray(card.tags) ? card.tags.join(', ') : ''}
            onChange={(e) =>
              updateCard(section.id, card.cardId, {
                tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean),
              })
            }
            className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-slate-100 outline-none focus:border-sky-500"
          />
        )}

        {isProject && (
          <div className="grid grid-cols-1 gap-2">
            <input
              type="url"
              placeholder="Live Demo URL (https://...)"
              value={card.liveUrl || ''}
              onChange={(e) => updateCard(section.id, card.cardId, { liveUrl: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-slate-100 outline-none focus:border-sky-500"
            />
            <input
              type="url"
              placeholder="GitHub Repo URL (https://...)"
              value={card.repoUrl || ''}
              onChange={(e) => updateCard(section.id, card.cardId, { repoUrl: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-slate-100 outline-none focus:border-sky-500"
            />
          </div>
        )}
      </div>

      {/* Style Override */}
      <div className="flex items-center justify-between">
        <div className="text-[11px] uppercase tracking-wider text-slate-400">Card Style Override</div>
        <button
          type="button"
          onClick={() => updateCardStyle(section.id, card.cardId, null)}
          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300"
        >
          <RotateCcw className="w-3 h-3" /> Reset
        </button>
      </div>

      <div className="space-y-1.5">
        <div className="text-[11px] uppercase tracking-wider text-slate-400">Card Variant</div>
        <div className="grid grid-cols-1 gap-1.5">
          {CARD_VARIANTS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => updateCardStyle(section.id, card.cardId, { variant: v.id })}
              className={`px-3 py-2 rounded-lg border text-left ${
                (cs.variant || 'default') === v.id
                  ? 'border-sky-400 bg-sky-500/20 text-sky-300 font-medium'
                  : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="text-[11px] uppercase tracking-wider text-slate-400">Shadow Depth</div>
        <div className="grid grid-cols-5 gap-1">
          {['none', 'sm', 'md', 'lg', 'glow'].map((sh) => (
            <button
              key={sh}
              type="button"
              onClick={() => updateCardStyle(section.id, card.cardId, { shadowDepth: sh })}
              className={`py-1.5 rounded border capitalize ${
                (cs.shadowDepth || 'none') === sh ? 'border-sky-400 bg-sky-500/20 text-sky-300' : 'border-slate-800 bg-slate-900 text-slate-400'
              }`}
            >
              {sh}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="text-[11px] uppercase tracking-wider text-slate-400">Grid Column Span</div>
        <div className="grid grid-cols-3 gap-1.5">
          {[1, 2, 3].map((span) => (
            <button
              key={span}
              type="button"
              onClick={() => updateCardStyle(section.id, card.cardId, { colSpan: span })}
              className={`py-1.5 rounded border ${
                (cs.colSpan || 1) === span ? 'border-sky-400 bg-sky-500/20 text-sky-300' : 'border-slate-800 bg-slate-900 text-slate-400'
              }`}
            >
              {span} Col
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800">
          <span>Border</span>
          <input
            type="color"
            value={cs.borderColor || '#38BDF8'}
            onChange={(e) => updateCardStyle(section.id, card.cardId, { borderColor: e.target.value })}
            className="w-6 h-6 bg-transparent border-0 cursor-pointer"
          />
        </label>
        <label className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800">
          <span>Accent</span>
          <input
            type="color"
            value={cs.accentColor || '#38BDF8'}
            onChange={(e) => updateCardStyle(section.id, card.cardId, { accentColor: e.target.value })}
            className="w-6 h-6 bg-transparent border-0 cursor-pointer"
          />
        </label>
      </div>
    </div>
  );
}

export function WidgetsAndSeoInspector({ store }) {
  const { doc, updateWidgets, updateSeo, updateCustomCode } = store;

  return (
    <div className="space-y-5 text-xs">
      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">GitHub Live Widget</div>
        <input
          type="text"
          placeholder="GitHub username (e.g. arunsanap)"
          value={doc.widgets?.github?.username || ''}
          onChange={(e) => updateWidgets('github', { username: e.target.value, enabled: Boolean(e.target.value) })}
          className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-slate-100"
        />
      </div>

      <div className="space-y-2 pt-3 border-t border-slate-800">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Contact Form Inbox</div>
        <input
          type="email"
          placeholder="Recipient email for leads"
          value={doc.widgets?.contactForm?.recipientEmail || ''}
          onChange={(e) => updateWidgets('contactForm', { recipientEmail: e.target.value, enabled: true })}
          className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-slate-100"
        />
      </div>

      <div className="space-y-2 pt-3 border-t border-slate-800">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">SEO & OpenGraph</div>
        <input
          type="text"
          placeholder="Meta Title"
          value={doc.seo?.title || ''}
          onChange={(e) => updateSeo({ title: e.target.value })}
          className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-slate-100"
        />
        <textarea
          rows={2}
          placeholder="Meta Description"
          value={doc.seo?.description || ''}
          onChange={(e) => updateSeo({ description: e.target.value })}
          className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-slate-100 resize-none"
        />
      </div>

      <div className="space-y-2 pt-3 border-t border-slate-800">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Scoped CSS & GA4 Allowlist
        </div>
        <input
          type="text"
          placeholder="GA4 ID (e.g. G-XXXXXXXX)"
          value={doc.customCode?.analyticsId || ''}
          onChange={(e) => updateCustomCode({ analyticsId: e.target.value })}
          className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-slate-100"
        />
        <textarea
          rows={3}
          placeholder=".portfolio-root { /* custom CSS */ }"
          value={doc.customCode?.headCss || ''}
          onChange={(e) => updateCustomCode({ headCss: e.target.value })}
          className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-slate-100 font-mono text-[11px]"
        />
      </div>
    </div>
  );
}
