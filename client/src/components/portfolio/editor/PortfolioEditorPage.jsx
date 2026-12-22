/**
 * SkillVerse AI — Portfolio Editor (Modern Split-Pane Builder)
 *
 * Clean split-pane workspace: left editor panel (content + design tabs),
 * right live preview pane with real-time template switching and device
 * controls. No template cards, no dummy thumbnails — templates are applied
 * live directly to the preview canvas.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  DndContext, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable } from '@dnd-kit/sortable';
import {
  Plus, Trash2, Copy, Eye, EyeOff, Save, RotateCcw, Monitor,
  Tablet, Smartphone, Palette, Sliders, GripHorizontal, Layout,
  Github, FileText, User, GraduationCap, Briefcase, Award, Link,
  AlertCircle, Upload, ChevronLeft, ChevronDown, X, Palette as PaletteIcon,
  ZoomIn, ZoomOut, Rocket,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../../../utils/cn';
import { usePortfolioStore } from '../../../stores/usePortfolioStore';
import { PortfolioPreview } from './PortfolioPreview';
import { PortfolioPublishActions } from '../PortfolioPublishActions';
import { PORTFOLIO_TEMPLATES } from '../../../data/portfolioTemplates';
import { portfolioApi } from '../../../services/portfolioApi';
import { uploadImage } from '../../../services/cloudinaryService';
import {
  DEFAULT_CONTENT, PORTFOLIO_SECTIONS, SECTION_LABELS,
} from '../../../data/portfolioSchema';

const toTitleCase = (id) => id.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

const SECTION_FIELDS = {
  hero: [
    { key: 'fullName', label: 'Full Name', type: 'text' },
    { key: 'headline', label: 'Headline', type: 'text' },
    { key: 'bio', label: 'Bio / Summary', type: 'textarea' },
    { key: 'avatarUrl', label: 'Avatar URL', type: 'url' },
  ],
  about: [{ key: 'bio', label: 'About Text', type: 'textarea' }],
  contact: [
    { key: 'email', label: 'Email', type: 'email' },
    { key: 'location', label: 'Location', type: 'text' },
    { key: 'linkedin', label: 'LinkedIn', type: 'url' },
    { key: 'github', label: 'GitHub', type: 'url' },
  ],
};

const getSectionItems = (content, sectionId) => {
  switch (sectionId) {
    case 'skills': return content.skills;
    case 'projects': return content.projects;
    case 'experience': return content.experiences;
    case 'education': return content.education;
    case 'certifications': return content.certifications;
    case 'achievements': return content.achievements;
    default: return [];
  }
};

const fieldValueFor = (content, sectionId, key) => {
  if (key === 'bio') return content.personalInfo.bio || '';
  return content.personalInfo[key] || '';
};

const SectionIcon = ({ id }) => {
  const icons = {
    hero: User, about: FileText, skills: Sliders, projects: Briefcase,
    experience: Briefcase, education: GraduationCap, certifications: Award,
    achievements: Award, contact: Link,
  };
  const Icon = icons[id] || FileText;
  return <Icon className="h-4 w-4" />;
};

const SectionListItem = ({ id, index, isVisible, removeSection, duplicateSection, onSelect }) => {
  const attributes = { id: `section-${id}`, 'data-index': index };
  const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, attributes });
  const style = { transform, transition };
  const isDraggingClass = isDragging ? 'bg-indigo-100 dark:bg-indigo-900/50 border-indigo-300' : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/50';
  return (
    <div
      {...attributes}
      {...listeners}
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors cursor-pointer group ${isDraggingClass}`}
    >
      <div {...listeners} style={{ cursor: 'grab' }} className="shrink-0 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300">
        <GripHorizontal className="h-4 w-4" />
      </div>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onSelect(id); }}
        className="flex-1 flex items-center gap-2 text-left text-slate-700 dark:text-slate-300 sm:truncate"
      >
        <SectionIcon id={id} className="shrink-0 text-slate-400" />
        <span>{SECTION_LABELS[id] || id}</span>
        {!isVisible && <span className="ml-auto text-xs text-slate-400">hidden</span>}
      </button>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100">
        {!isVisible ? (
          <button type="button" onClick={(e) => { e.stopPropagation(); }} className="p-1 text-slate-500 hover:text-emerald-500" title="Show">
            <Eye className="h-4 w-4" />
          </button>
        ) : (
          <button type="button" onClick={(e) => { e.stopPropagation(); }} className="p-1 text-slate-500 hover:text-slate-700" title="Hide">
            <EyeOff className="h-4 w-4" />
          </button>
        )}
        <button type="button" onClick={(e) => { e.stopPropagation(); duplicateSection(id); }} className="p-1 text-slate-500 hover:text-purple-500" title="Duplicate">
          <Copy className="h-4 w-4" />
        </button>
        <button type="button" onClick={(e) => { e.stopPropagation(); removeSection(id); }} className="p-1 text-slate-500 hover:text-rose-500" title="Remove">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

const SectionList = () => {
  const sensors = useSensors(useSensor(PointerSensor));
  const { visibleSections, setVisibleSections, addSection, removeSection, duplicateSection, activeSectionId, setActiveSection } = usePortfolioStore();

  const moveSection = (activeId, overId) => {
    if (!overId || activeId === overId) return;
    const ordered = arrayMove(visibleSections, visibleSections.indexOf(activeId), visibleSections.indexOf(overId));
    setVisibleSections(ordered);
  };

  return (
    <div className="border-r border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex-[1.2] flex flex-col min-w-0">
      <div className="p-3 border-b border-slate-200 dark:border-slate-700 shrink-0">
        <div className="flex items-center gap-2 mb-3">
          <Sliders className="h-5 w-5 text-slate-500" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">Sections</h3>
        </div>
        <div className="flex flex-wrap gap-1 mb-3">
          {PORTFOLIO_SECTIONS.map((id) => (
            <button
              key={id}
              type="button"
              disabled={visibleSections.includes(id)}
              onClick={() => addSection(id)}
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed hover:border-indigo-400 transition-colors"
            >
              <Plus className="h-3 w-3 mr-1" /> {SECTION_LABELS[id]}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        <DndContext sensors={sensors} onDragEnd={(event) => {
          const { active, over } = event;
          if (!over) return;
          moveSection(active.id, over.id);
        }}>
          <SortableContext items={visibleSections} strategy={() => ({})}>
            {visibleSections.map((id, index) => (
              <SectionListItem
                key={id}
                id={id}
                index={index}
                isVisible={visibleSections.includes(id)}
                removeSection={() => removeSection(id)}
                duplicateSection={() => duplicateSection(id)}
                onSelect={setActiveSection}
              />
            ))}
          </SortableContext>
        </DndContext>
      </div>
    </div>
  );
};

const SectionEditor = ({ sectionId }) => {
  const {
    content, updatePersonalInfo, updateSkills, updateProjects, updateExperiences,
    updateEducation, updateCertifications, updateAchievements, setActiveSection,
  } = usePortfolioStore();
  const items = getSectionItems(content, sectionId);
  const fields = SECTION_FIELDS[sectionId] || [];
  const personal = content.personalInfo;
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarFileRef = useRef(null);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const result = await uploadImage(file);
      updatePersonalInfo({ avatarUrl: result.url });
    } catch (err) {
      toast.error(err.message || 'Avatar upload failed');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const updateField = (key, value) => {
    updatePersonalInfo({ [key]: value });
  };

  const itemKeyFor = (sectionId) => {
    if (sectionId === 'skills') return 'name';
    if (sectionId === 'education') return 'degree';
    return 'title';
  };

  return (
    <div className="border-r border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex-[1.2] flex flex-col min-w-0">
      <div className="p-3 border-b border-slate-200 dark:border-slate-700 shrink-0">
        <div className="flex items-center gap-2 mb-2">
          <FileText className="h-5 w-5 text-slate-500" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">{SECTION_LABELS[sectionId] || sectionId}</h3>
          <button
            type="button"
            onClick={() => setActiveSection(null)}
            className="ml-auto p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300" title="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">Edit fields. Changes update the live preview.</p>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {fields.map((field) => {
          const current = fieldValueFor(content, sectionId, field.key);
          return (
            <div key={field.key} className="space-y-1">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wider">{field.label}</label>
              <div className="flex items-center gap-2">
                <input
                  type={field.type === 'textarea' ? 'text' : field.type}
                  value={current || ''}
                  onChange={(e) => updateField(field.key, e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                />
                {field.key === 'avatarUrl' && (
                  <div className="relative shrink-0">
                    <input
                      ref={avatarFileRef}
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={handleAvatarUpload}
                    />
                    <button
                      type="button"
                      onClick={() => avatarFileRef.current?.click()}
                      disabled={uploadingAvatar}
                      className="p-1.5 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 disabled:opacity-50 transition-colors" title="Upload avatar"
                    >
                      <Upload className="h-3 w-3" />
                    </button>
                    {uploadingAvatar && <span className="absolute -inset-0.5 rounded-full border-2 border-indigo-500 animate-spin" />}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {items.length > 0 ? (
          <>
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">Items</h4>
            <div className="space-y-2">
              {items.map((item, i) => {
                const key = itemKeyFor(sectionId);
                return (
                  <div key={item.id || i} className="flex items-center gap-2 bg-white dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700 p-2">
                    <input
                      type="text"
                      value={item[key] || ''}
                      onChange={(e) => {
                        const updates = { ...item, [key]: e.target.value };
                        if (sectionId === 'skills') updateSkills(content.skills.map((s, idx) => idx === i ? updates : s));
                        else if (sectionId === 'projects') updateProjects(content.projects.map((p, idx) => idx === i ? updates : p));
                        else if (sectionId === 'experience') updateExperiences(content.experiences.map((e, idx) => idx === i ? updates : e));
                        else if (sectionId === 'education') updateEducation(content.education.map((ed, idx) => idx === i ? updates : ed));
                        else if (sectionId === 'certifications') updateCertifications(content.certifications.map((c, idx) => idx === i ? updates : c));
                        else if (sectionId === 'achievements') updateAchievements(content.achievements.map((a, idx) => idx === i ? updates : a));
                      }}
                      className="flex-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500"
                    />
                    <button type="button" className="p-1 text-slate-400 hover:text-rose-500" title="Remove item">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
};

const DesignPanel = () => {
  const { design, setDesign, setTemplate, templateId, visibleSections, setVisibleSections } = usePortfolioStore();
  return (
    <div className="border-l border-slate-200 dark:border-l-slate-700 bg-white dark:bg-slate-900 flex-[1] flex flex-col min-w-0">
      <div className="p-3 border-b border-slate-200 dark:border-b-slate-700 shrink-0">
        <div className="flex items-center gap-2 mb-2">
          <PaletteIcon className="h-5 w-5 text-slate-500" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">Design</h3>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-5">
        {/* Template picker — live switcher, no dummy cards */}
        <div className="space-y-2">
          <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wider">Template</label>
          <div className="flex flex-wrap gap-2">
            {['minimal-professional-classic', 'modern-developer-terminal', 'modern-developer-bento', 'fullstack-timeline', 'aiml-dark-premium', 'student-fresher-clean', 'uiux-tabbed', 'creative-designer-fullbleed', 'dark-premium-neon', 'editorial-magazine'].map((tid) => (
              <button
                key={tid}
                type="button"
                onClick={() => setTemplate(tid)}
                aria-pressed={templateId === tid}
                className={cn(
                  'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors',
                  templateId === tid
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300'
                    : 'border-transparent bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
                )}
              >
                <span className="w-5 h-5 rounded-sm border border-slate-300 dark:border-slate-600 shrink-0 flex items-center justify-center" style={{ backgroundColor: templateId === tid ? '#4F46E5' : 'transparent' }}>
                  {templateId === tid ? <span className="h-2.5 w-2.5 rounded-full bg-white" /> : null}
                </span>
                <span className="truncate">{toTitleCase(tid)}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Accent color */}
        <div className="space-y-2">
          <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wider">Accent</label>
          <div className="flex gap-2">
            {['indigo', 'slate', 'emerald', 'blue', 'violet', 'cyan', 'pink', 'amber'].map((accent) => (
              <button
                key={accent}
                type="button"
                onClick={() => setDesign({ accent })}
                aria-pressed={design.accent === accent}
                className={cn(
                  'h-7 w-7 rounded-full border transition-colors',
                  design.accent === accent ? 'ring-2 ring-indigo-500' : 'border-transparent',
                  accent === 'dark' ? 'bg-slate-700 border-slate-400' : `bg-${accent}-500`
                )}
                title={accent}
              />
            ))}
          </div>
        </div>

        {/* Typography */}
        <div className="space-y-2">
          <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wider">Typography</label>
          <div className="grid gap-2">
            {['sans', 'serif'].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setDesign({ typography: { ...design.typography, headingFont: value, bodyFont: value } })}
                aria-pressed={design.typography.headingFont === value}
                className={cn(
                  'rounded-lg border px-3 py-2 text-left text-sm transition-colors',
                  design.typography.headingFont === value
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300'
                    : 'border-transparent bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
                )}
              >
                {value === 'sans' ? 'Sans Serif' : 'Serif'}
              </button>
            ))}
          </div>
        </div>

        {/* Visible sections */}
        <div className="space-y-2">
          <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wider">Visible Sections</label>
          <div className="grid grid-cols-4 gap-1.5">
            {PORTFOLIO_SECTIONS.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  const next = visibleSections.includes(id)
                    ? visibleSections.filter((s) => s !== id)
                    : [...visibleSections, id];
                  setVisibleSections(next);
                }}
                aria-pressed={visibleSections.includes(id)}
                className={cn(
                  'rounded border px-1.5 py-1 text-[10px] font-medium transition-colors capitalize',
                  visibleSections.includes(id)
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300'
                    : 'border-transparent bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                )}
              >
                {id.charAt(0).toUpperCase() + id.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const PortfolioEditorPage = () => {
  const {
    content, design, templateId, visibleSections, name, isSaving, saveStatus,
    lastSavedAt, portfolios, activePortfolioId, activeSectionId, setActiveSection,
    previewDevice, setPreviewDevice, canUndo, canRedo, undo, redo,
    save, fetchPortfolios, switchTemplate, error,
  } = usePortfolioStore();

  const [inspectorTab, setInspectorTab] = useState('content'); // content | design | publish
  const [templatePickerOpen, setTemplatePickerOpen] = useState(false);
  const [zoom, setZoom] = useState(0.9);

  useEffect(() => {
    if (portfolios.length === 0) {
      fetchPortfolios();
    }
  }, [fetchPortfolios, portfolios.length]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        if (canUndo()) { e.preventDefault(); undo(); }
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        if (canRedo()) { e.preventDefault(); redo(); }
      } else if (key === 's') {
        e.preventDefault();
        save();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canUndo, canRedo, undo, redo, save]);

  const implementedTemplates = PORTFOLIO_TEMPLATES.filter((t) => t.implemented !== false);

  return (
    <div className="h-[calc(100vh-7rem)] min-h-[640px] flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 overflow-hidden">
      {/* Toolbar */}
      <header className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0 z-20">
        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setTemplatePickerOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <Layout className="h-3.5 w-3.5 text-indigo-500" />
              <span className="max-w-[150px] truncate">{toTitleCase(templateId)}</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </button>

            {templatePickerOpen && (
              <div className="absolute left-0 mt-1.5 w-72 max-h-80 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-2 z-50">
                <div className="flex items-center justify-between px-2 py-1 mb-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">Switch Template ({implementedTemplates.length})</span>
                  <button type="button" onClick={() => setTemplatePickerOpen(false)} className="text-slate-400 hover:text-slate-600"><X className="h-3.5 w-3.5" /></button>
                </div>
                <div className="space-y-1">
                  {implementedTemplates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        switchTemplate(tpl.id);
                        setTemplatePickerOpen(false);
                        toast.success(`Switched to ${tpl.name}`);
                      }}
                      className={cn(
                        'w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors',
                        tpl.id === templateId
                          ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-semibold'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                      )}
                    >
                      <span className="truncate">{tpl.name}</span>
                      <span className="text-[10px] text-slate-400 ml-2 shrink-0">{tpl.category}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="choice-buttons flex">
            {[['desktop', Monitor], ['tablet', Tablet], ['mobile', Smartphone]].map(([device, Icon]) => (
              <button
                key={device}
                type="button"
                onClick={() => setPreviewDevice(device)}
                aria-pressed={previewDevice === device}
                title={device}
                className={cn(
                  'flex items-center justify-center w-7 h-7 rounded transition-colors',
                  previewDevice === device ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-400'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>

          <div className="hidden sm:flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-1.5 py-0.5 text-xs">
            <button type="button" onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))} className="p-1 text-slate-500 hover:text-indigo-600" title="Zoom out">
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="w-10 text-center font-medium text-slate-600 dark:text-slate-300">{Math.round(zoom * 100)}%</span>
            <button type="button" onClick={() => setZoom((z) => Math.min(1.2, Number((z + 0.1).toFixed(2))))} className="p-1 text-slate-500 hover:text-indigo-600" title="Zoom in">
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button type="button" onClick={undo} disabled={!canUndo()} className="p-1.5 rounded text-slate-500 disabled:opacity-40 hover:text-indigo-600 dark:hover:text-indigo-400" title="Undo (Ctrl+Z)">
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={redo} disabled={!canRedo()} className="p-1.5 rounded text-slate-500 disabled:opacity-40 hover:text-indigo-600 dark:hover:text-indigo-400" title="Redo (Ctrl+Shift+Z)">
              <RotateCcw className="h-3.5 w-3.5 rotate-180" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 justify-end">
          <span className="text-xs text-slate-500 dark:text-slate-400 hidden md:inline">
            {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? `Saved ${lastSavedAt ? new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}` : 'Ready'}
          </span>
          {isSaving && <span className="flex h-3 w-3 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />}
          <button
            type="button"
            onClick={save}
            disabled={saveStatus === 'saving'}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-60 transition-colors"
          >
            <Save className="h-3.5 w-3.5" /> Save
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('publish')}
            className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            <Rocket className="h-3.5 w-3.5" /> Publish
          </button>
        </div>
      </header>

      {/* Body: Canva-style 3-pane workspace (Sections | Live Canvas | Tabbed Inspector) */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Section layers */}
        <SectionList />

        {/* Center: Live interactive canvas */}
        <main className="flex-1 flex flex-col min-w-0 bg-slate-100/80 dark:bg-slate-950 relative overflow-hidden">
          <div
            className="relative z-10 flex-1 overflow-y-auto p-6"
            style={{
              backgroundImage: 'radial-gradient(circle, rgba(148,163,184,0.22) 1px, transparent 1px)',
              backgroundSize: '18px 18px',
            }}
          >
            <PortfolioPreview
              content={content}
              design={design}
              visibleSections={visibleSections}
              device={previewDevice}
              zoom={zoom}
              activeSectionId={activeSectionId}
              onSelectSection={(id) => {
                setActiveSection(id);
                setInspectorTab('content');
              }}
            />
          </div>
        </main>

        {/* Right: Tabbed Inspector (Content | Design | Publish) */}
        <aside className="w-80 shrink-0 flex flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="grid grid-cols-3 border-b border-slate-200 dark:border-slate-800 p-1 gap-1 bg-slate-50 dark:bg-slate-950/60">
            {[
              ['content', 'Content'],
              ['design', 'Design'],
              ['publish', 'Publish'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setInspectorTab(key)}
                className={cn(
                  'py-1.5 text-xs font-semibold rounded-md transition-colors',
                  inspectorTab === key
                    ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto">
            {inspectorTab === 'content' && <SectionEditor sectionId={activeSectionId || 'hero'} />}
            {inspectorTab === 'design' && <DesignPanel />}
            {inspectorTab === 'publish' && (
              <div className="p-3">
                <PortfolioPublishActions portfolioId={activePortfolioId} />
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Errors */}
      {error && (
        <div className="fixed bottom-4 left-4 z-50 bg-rose-500 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2">
          <AlertCircle className="h-4 w-4" />
          <span className="text-sm">{error}</span>
        </div>
      )}
    </div>
  );
};

export default PortfolioEditorPage;
