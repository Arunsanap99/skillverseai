import React, { useState, useRef, useEffect } from 'react';
import {
  Palette,
  Type,
  Layout,
  Info,
  Check,
  ChevronDown,
  AlignLeft,
  AlignCenter,
  AlignRight,
  RotateCcw,
  SlidersHorizontal,
  Maximize2,
} from 'lucide-react';
import { useResumeStore } from '../../stores/useResumeStore';
import { cn } from '../../utils/cn';

/**
 * Custom dark-mode safe font dropdown component
 */
const CustomFontDropdown = ({ value, onChange, primaryFont, options }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const selectedOption = options.find((opt) => opt.id === value);
  const isSameAsPrimary = !value || value === primaryFont;
  const label = isSameAsPrimary ? `Same as Primary (${primaryFont})` : (selectedOption?.name || value);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="px-3 py-1.5 pr-7 rounded-xl bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] border border-slate-200/90 dark:border-white/[0.1] text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer focus:outline-none transition-all flex items-center justify-between min-w-[200px] text-left shadow-2xs"
      >
        <span className="truncate">{label}</span>
        <ChevronDown className={cn("w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 transition-transform duration-150 pointer-events-none", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-1.5 w-64 py-1.5 rounded-xl bg-white dark:bg-[#0C101A] border border-slate-200/90 dark:border-white/[0.12] shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-100 max-h-72 overflow-y-auto custom-scrollbar">
          <button
            type="button"
            onClick={() => {
              onChange(primaryFont);
              setIsOpen(false);
            }}
            className={cn(
              "w-full px-3 py-2 text-left text-xs transition-colors flex items-center justify-between cursor-pointer",
              isSameAsPrimary
                ? "bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-bold"
                : "text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.06]"
            )}
          >
            <span>Same as Primary ({primaryFont})</span>
            {isSameAsPrimary && <Check className="w-3.5 h-3.5 text-indigo-500" />}
          </button>

          <div className="my-1 border-t border-slate-100 dark:border-white/[0.08]" />

          {options.map((f) => {
            const isSelected = !isSameAsPrimary && value === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  onChange(f.id);
                  setIsOpen(false);
                }}
                className={cn(
                  "w-full px-3 py-2 text-left text-xs transition-colors flex items-center justify-between cursor-pointer",
                  isSelected
                    ? "bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-bold"
                    : "text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.06]"
                )}
              >
                <div className="flex flex-col">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">{f.name.split(' (')[0]}</span>
                  <span className="text-[10px] text-slate-400">
                    {f.name.includes('(') ? f.name.split('(')[1].replace(')', '') : ''}
                  </span>
                </div>
                {isSelected && <Check className="w-3.5 h-3.5 text-indigo-500" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

/**
 * SkillVerse AI - Resume Customize Studio
 * Faithfully matches Resume.io's "Customize" panel with 3 sub-tabs:
 * 1. Template & Colors
 * 2. Text (Fonts, Sizes, Weights, Hyperlink Colors)
 * 3. Layout (Spacings, Date format, Header/Date/Location Alignment)
 */

const FONT_OPTIONS = [
  { id: 'Inter', name: 'Inter (Modern Sans)' },
  { id: 'Garamond', name: 'Garamond (Executive Serif)' },
  { id: 'Merriweather', name: 'Merriweather (Classic Serif)' },
  { id: 'Roboto', name: 'Roboto (Clean Sans)' },
  { id: 'Playfair Display', name: 'Playfair Display (Editorial)' },
  { id: 'JetBrains Mono', name: 'JetBrains Mono (Developer)' },
  { id: 'Poppins', name: 'Poppins (Geometric Sans)' },
];

const COLOR_PALETTE = [
  { id: 'slate', hex: '#0F172A', label: 'Pure Black' },
  { id: 'blue', hex: '#2563EB', label: 'Executive Blue' },
  { id: 'cyan', hex: '#0284C7', label: 'Sky Cyan' },
  { id: 'emerald', hex: '#059669', label: 'Emerald' },
  { id: 'forest', hex: '#166534', label: 'Forest Green' },
  { id: 'rose', hex: '#E11D48', label: 'Crimson Rose' },
  { id: 'amber', hex: '#D97706', label: 'Amber Gold' },
  { id: 'purple', hex: '#7C3AED', label: 'Deep Purple' },
];

const TEMPLATE_LIST = [
  {
    id: 'ats',
    name: 'Pure ATS',
    category: 'ATS Friendly',
    description: 'Single-column, zero graphic barriers, maximum parsing rate.',
  },
  {
    id: 'flowcv-prism',
    name: 'FlowCV Prism',
    category: 'Modern',
    description: 'Clean Scandinavian typography with sleek compact bullet points and verified contact links.',
  },
  {
    id: 'novoresume-executive',
    name: 'Novoresume Executive',
    category: 'Executive',
    description: 'Crisp corporate aesthetic with high-contrast section headers, company badges, and GPA tags.',
  },
  {
    id: 'overleaf-jakes',
    name: "Overleaf Jake's",
    category: 'Technical',
    description: 'The gold-standard LaTeX resume template used by top Silicon Valley engineers and researchers.',
  },
  {
    id: 'technical',
    name: 'Specialist ATS',
    category: 'Technical',
    description: 'Prominent skill tags and architectural impact metrics.',
  },
  {
    id: 'minimal',
    name: 'Simple ATS',
    category: 'Minimal',
    description: 'Clean whitespace-driven layout with subtle rules.',
  },
  {
    id: 'classic',
    name: 'Precision ATS',
    category: 'Classic',
    description: 'Centered header with elegant horizontal rule dividers.',
  },
  {
    id: 'professional',
    name: 'Header ATS',
    category: 'Executive',
    description: 'Crisp tinted header bar with structured section cards.',
  },
  {
    id: 'academic',
    name: 'Academic ATS',
    category: 'Academic',
    description: 'Designed for publications, research, and thesis work.',
  },
  {
    id: 'modern',
    name: 'Momentum ATS',
    category: 'Modern',
    description: 'Dynamic accent bars with balanced line rhythm.',
  },
  {
    id: 'two-column',
    name: 'Two-Column ATS',
    category: 'Dual Column',
    description: 'Two-column design with sidebar for skills & credentials.',
  },
  {
    id: 'stockholm',
    name: 'Stockholm ATS',
    category: 'Minimal',
    description: 'Minimalist Nordic layout with generous breathing room and pristine typographic hierarchy.',
  },
  {
    id: 'matrix-terminal',
    name: 'Terminal Monospace',
    category: 'Technical',
    description: 'JetBrains Mono code-styled prompt headers designed for DevOps, SREs, and systems engineers.',
  },
  {
    id: 'harvard-executive',
    name: 'Harvard Crimson',
    category: 'Executive',
    description: 'Traditional centered serif architecture favored in management consulting and corporate finance.',
  },
  {
    id: 'amsterdam',
    name: 'Amsterdam Rail',
    category: 'Modern',
    description: 'Clean dual-column rail separating competencies with subtle dividers. 100% parser safe.',
  },
  {
    id: 'moscow',
    name: 'Moscow Executive',
    category: 'Executive',
    description: 'High-contrast single-column executive layout with crisp left-bar dividers and zero dark blocks.',
  },
  {
    id: 'vienna',
    name: 'Vienna Stripe',
    category: 'Modern',
    description: 'Top architectural color stripe with right-hand quick-scan competency rail.',
  },
  {
    id: 'dublin',
    name: 'Dublin Rail',
    category: 'Technical',
    description: 'Dedicated right sidebar for technical tools paired with deep left narrative.',
  },
  {
    id: 'sydney',
    name: 'Sydney Banner',
    category: 'Dual Column',
    description: 'Prominent header banner with balanced dual-column section distribution.',
  },
  {
    id: 'corporate-berlin',
    name: 'Corporate Berlin',
    category: 'Executive',
    description: 'Clean structured corporate styling with high readability and modern hierarchy.',
  },
  {
    id: 'precision-ats',
    name: 'Precision ATS',
    category: 'ATS Friendly',
    description: 'High-parsing density layout crafted for automated talent screeners.',
  },
  {
    id: 'tokyo-modern',
    name: 'Tokyo Modern',
    category: 'Modern',
    description: 'Sleek geometric typography with crisp accents and structured sections.',
  },
  {
    id: 'cambridge-scholar',
    name: 'Cambridge Scholar',
    category: 'Academic',
    description: 'Scholarly serif typography ideal for academic and research credentials.',
  },
  {
    id: 'toronto',
    name: 'Toronto Classic',
    category: 'Executive',
    description: 'Refined corporate executive template with structured section separators.',
  },
  {
    id: 'fresher',
    name: 'Campus Fresher',
    category: 'Entry Level',
    description: 'Optimized for campus hires and early-career talent showcasing education & projects.',
  },
];

export const ResumeDesignWorkspace = () => {
  const { resume, updateDesignSettings, resetTemplateDesign, applyTemplate } = useResumeStore();
  const design = resume.design || {};

  const [activeSubTab, setActiveSubTab] = useState('Customization');

  // Destructure with safe defaults
  const {
    template = 'modern',
    accentColor = '#0F172A',
    fontFamily = 'Inter',
    secondaryFont = 'Inter',
    lineHeight = 1.45,
    nameFontSize = 20,
    headingFontSize = 13,
    sectionTitleFontSize,
    bodyFontSize = 10,
    sectionSpacing = 16,
    fontWeight = 'semibold',
    headingFontWeight = 'semibold',
    primaryHeadingFontWeight,
    bodyFontWeight = 'normal',
    sectionTitleFontWeight = 'semibold',
    headerLayout = 'left',
    datePosition = 'right',
    locationPosition = 'right',
    dateFormat = 'MMM YYYY',
    hyperlinkContact = 'default',
    hyperlinkSocial = 'default',
    hyperlinkBody = 'default',
    betweenTitlesContent = 13,
    insideContentBlock = 2,
    showContactIcons = true,
    showSectionIcons = false,
    headingStyle = 'underlined',
    pageSize = 'a4',
    pageMargins = 16,
    pageMode = 'single',
  } = design;

  const handleUpdate = (key, value) => {
    updateDesignSettings({ [key]: value });
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-150">
      {/* 1. Top Sub-Tabs */}
      <div className="flex items-center justify-between border-b border-slate-200/90 dark:border-white/[0.08] sticky top-0 bg-white/95 dark:bg-[#0C101A]/95 backdrop-blur-md z-10 -mx-4 px-4 pt-1">
        <div className="flex items-center overflow-x-auto no-scrollbar scroll-smooth">
          {['Customization', 'Template & Colors', 'Text', 'Layout'].map((tab) => {
            const isActive = activeSubTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveSubTab(tab)}
                className={cn(
                  'px-3 sm:px-4 py-3 text-xs font-bold transition-all relative cursor-pointer select-none whitespace-nowrap',
                  isActive
                    ? 'text-sky-600 dark:text-sky-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                )}
              >
                {tab}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-sky-500 rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={resetTemplateDesign}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200/90 dark:border-white/[0.1] hover:bg-slate-50 dark:hover:bg-white/[0.06] text-[11px] font-semibold text-slate-600 dark:text-slate-300 transition-colors shadow-2xs cursor-pointer flex-shrink-0"
          title="Reset typography, colors, and layout to original template styling"
        >
          <RotateCcw className="w-3 h-3 text-slate-400" />
          <span className="hidden sm:inline">Reset Template</span>
        </button>
      </div>

      {/* 2. SUB-TAB 0: Customization (Margins, Font Size, Font Family, Spacing) */}
      {activeSubTab === 'Customization' && (
        <div className="space-y-5 animate-in fade-in duration-150">
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-sky-500/10 via-indigo-500/10 to-transparent border border-sky-200/60 dark:border-sky-500/20 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                <SlidersHorizontal className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                  Document Customization
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Live adjustments for margins, typography scale, font family, and block spacing.
                </p>
              </div>
            </div>
          </div>

          {/* 1. Page Margins Card */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0C101A] border border-slate-200/90 dark:border-white/[0.08] shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-500/20 flex items-center justify-center text-sky-600 dark:text-sky-400">
                  <Maximize2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    Page Margins
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Control sheet padding and printable whitespace
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-500/10 px-2.5 py-1 rounded-full border border-sky-200/60 dark:border-sky-500/20">
                {pageMargins} mm
              </span>
            </div>

            {/* Quick Presets */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Compact', val: 10, desc: 'Heavy content fit' },
                { label: 'Standard', val: 16, desc: 'Recommended ATS' },
                { label: 'Spacious', val: 22, desc: 'Executive breathing' },
              ].map((preset) => {
                const isSelected = pageMargins === preset.val;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleUpdate('pageMargins', preset.val)}
                    className={cn(
                      'p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-0.5',
                      isSelected
                        ? 'bg-sky-50 dark:bg-sky-500/15 border-sky-400 dark:border-sky-500 text-sky-700 dark:text-sky-300 ring-1 ring-sky-400/30 shadow-2xs'
                        : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/20'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{preset.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-sky-500" />}
                    </div>
                    <span className="text-[10px] text-slate-400">{preset.val}mm • {preset.desc}</span>
                  </button>
                );
              })}
            </div>

            {/* Slider */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-400">
                <span>Fine Margin Adjustment</span>
                <span className="font-mono">{pageMargins} mm ({((pageMargins * 3.7795) / 96).toFixed(2)} in)</span>
              </div>
              <input
                type="range"
                min="8"
                max="26"
                step="1"
                value={pageMargins}
                onChange={(e) => handleUpdate('pageMargins', parseInt(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-400">
                <span>8mm (Ultra Compact)</span>
                <span>26mm (Very Spacious)</span>
              </div>
            </div>
          </div>

          {/* 2. Font Family Card */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0C101A] border border-slate-200/90 dark:border-white/[0.08] shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <Type className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    Font Family
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Professional ATS-friendly typographic pairings
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-200/60 dark:border-indigo-500/20">
                {fontFamily}
              </span>
            </div>

            {/* Quick Font Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {FONT_OPTIONS.map((f) => {
                const isSelected = fontFamily === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => handleUpdate('fontFamily', f.id)}
                    className={cn(
                      'p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between h-16',
                      isSelected
                        ? 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-400 dark:border-indigo-500 text-indigo-700 dark:text-indigo-300 ring-1 ring-indigo-400/30 shadow-2xs'
                        : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/20'
                    )}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs font-bold truncate">{f.name.split(' (')[0]}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />}
                    </div>
                    <span className="text-[10px] text-slate-400 truncate font-mono">
                      {f.name.includes('(') ? f.name.split('(')[1].replace(')', '') : 'Font'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Secondary / Heading Font Pairing */}
            <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  Secondary / Heading Font
                </span>
                <span className="text-[10px] text-slate-400">
                  Optional distinct typeface for section titles
                </span>
              </div>
              <CustomFontDropdown
                value={secondaryFont || fontFamily}
                onChange={(fontId) => handleUpdate('secondaryFont', fontId)}
                primaryFont={fontFamily}
                options={FONT_OPTIONS}
              />
            </div>
          </div>

          {/* 3. Font Size Card */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0C101A] border border-slate-200/90 dark:border-white/[0.08] shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                  <Type className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    Font Size
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Scale typography across headings, titles, and body text
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-200/60 dark:border-emerald-500/20">
                Body: {bodyFontSize.toFixed(1)} pt
              </span>
            </div>

            {/* Proportional Presets */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Compact', body: 9.5, heading: 12, name: 20, desc: '9.5 pt body' },
                { label: 'Standard', body: 10.5, heading: 13, name: 24, desc: '10.5 pt body' },
                { label: 'Large', body: 11.5, heading: 14.5, name: 26, desc: '11.5 pt body' },
              ].map((preset) => {
                const isSelected = Math.abs(bodyFontSize - preset.body) < 0.2;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      handleUpdate('bodyFontSize', preset.body);
                      handleUpdate('headingFontSize', preset.heading);
                      handleUpdate('sectionTitleFontSize', preset.heading);
                      handleUpdate('nameFontSize', preset.name);
                    }}
                    className={cn(
                      'p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-0.5',
                      isSelected
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-400 dark:border-emerald-500 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-400/30 shadow-2xs'
                        : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/20'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{preset.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-emerald-500" />}
                    </div>
                    <span className="text-[10px] text-slate-400">{preset.desc}</span>
                  </button>
                );
              })}
            </div>

            {/* Granular Size Sliders */}
            <div className="space-y-3.5 pt-1">
              {/* Body Size */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-medium">
                  <span>Body Text</span>
                  <span className="font-mono text-slate-500 text-[11px]">{bodyFontSize.toFixed(1)} pt</span>
                </div>
                <input
                  type="range"
                  min="8.5"
                  max="13"
                  step="0.5"
                  value={bodyFontSize}
                  onChange={(e) => handleUpdate('bodyFontSize', parseFloat(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              {/* Section Titles */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-medium">
                  <span>Section Titles</span>
                  <span className="font-mono text-slate-500 text-[11px]">{(sectionTitleFontSize || headingFontSize).toFixed(1)} pt</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="18"
                  step="0.5"
                  value={sectionTitleFontSize || headingFontSize}
                  onChange={(e) => handleUpdate('sectionTitleFontSize', parseFloat(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              {/* Primary Heading / Full Name */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-medium">
                  <span>Primary Name / Title</span>
                  <span className="font-mono text-slate-500 text-[11px]">{nameFontSize.toFixed(1)} pt</span>
                </div>
                <input
                  type="range"
                  min="16"
                  max="30"
                  step="1"
                  value={nameFontSize}
                  onChange={(e) => handleUpdate('nameFontSize', parseFloat(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              {/* Secondary Subheadings */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-medium">
                  <span>Job Titles & Degrees</span>
                  <span className="font-mono text-slate-500 text-[11px]">{headingFontSize.toFixed(1)} pt</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="16"
                  step="0.5"
                  value={headingFontSize}
                  onChange={(e) => handleUpdate('headingFontSize', parseFloat(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* 4. Spacing Card */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0C101A] border border-slate-200/90 dark:border-white/[0.08] shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/20 flex items-center justify-center text-purple-600 dark:text-purple-400">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    Spacing & Rhythm
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Line height, block spacing, and section margins
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-500/10 px-2.5 py-1 rounded-full border border-purple-200/60 dark:border-purple-500/20">
                Gap: {sectionSpacing} pt
              </span>
            </div>

            {/* Quick Density Presets */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Compact', spacing: 12, lineH: 1.35, titleGap: 6, blockGap: 1, desc: 'Dense 1-page fit' },
                { label: 'Balanced', spacing: 16, lineH: 1.45, titleGap: 10, blockGap: 2, desc: 'Recommended ATS' },
                { label: 'Relaxed', spacing: 22, lineH: 1.55, titleGap: 14, blockGap: 3, desc: 'Airy & executive' },
              ].map((preset) => {
                const isSelected = Math.abs(sectionSpacing - preset.spacing) <= 2;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      handleUpdate('sectionSpacing', preset.spacing);
                      handleUpdate('lineHeight', preset.lineH);
                      handleUpdate('betweenTitlesContent', preset.titleGap);
                      handleUpdate('insideContentBlock', preset.blockGap);
                    }}
                    className={cn(
                      'p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-0.5',
                      isSelected
                        ? 'bg-purple-50 dark:bg-purple-500/15 border-purple-400 dark:border-purple-500 text-purple-700 dark:text-purple-300 ring-1 ring-purple-400/30 shadow-2xs'
                        : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/20'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{preset.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-purple-500" />}
                    </div>
                    <span className="text-[10px] text-slate-400">{preset.desc}</span>
                  </button>
                );
              })}
            </div>

            {/* Granular Spacing Sliders */}
            <div className="space-y-3.5 pt-1">
              {/* Section Spacing */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-medium">
                  <span>Section Spacing (Between Blocks)</span>
                  <span className="font-mono text-slate-500 text-[11px]">{sectionSpacing} pt</span>
                </div>
                <input
                  type="range"
                  min="6"
                  max="32"
                  step="1"
                  value={sectionSpacing}
                  onChange={(e) => handleUpdate('sectionSpacing', parseInt(e.target.value))}
                  className="w-full accent-purple-500 cursor-pointer"
                />
              </div>

              {/* Line Height */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-medium">
                  <span>Line Height (Line Spacing)</span>
                  <span className="font-mono text-slate-500 text-[11px]">{lineHeight.toFixed(2)}x ({Math.round((lineHeight / 1.45) * 100)}%)</span>
                </div>
                <input
                  type="range"
                  min="1.15"
                  max="1.85"
                  step="0.05"
                  value={lineHeight}
                  onChange={(e) => handleUpdate('lineHeight', parseFloat(e.target.value))}
                  className="w-full accent-purple-500 cursor-pointer"
                />
              </div>

              {/* Between Titles & Content */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-medium">
                  <span>Title to Content Gap</span>
                  <span className="font-mono text-slate-500 text-[11px]">{betweenTitlesContent} pt</span>
                </div>
                <input
                  type="range"
                  min="4"
                  max="24"
                  step="1"
                  value={betweenTitlesContent}
                  onChange={(e) => handleUpdate('betweenTitlesContent', parseInt(e.target.value))}
                  className="w-full accent-purple-500 cursor-pointer"
                />
              </div>

              {/* Inside Content Block */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-medium">
                  <span>Inside Content Block (Item Gap)</span>
                  <span className="font-mono text-slate-500 text-[11px]">{insideContentBlock} pt</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  step="1"
                  value={insideContentBlock}
                  onChange={(e) => handleUpdate('insideContentBlock', parseInt(e.target.value))}
                  className="w-full accent-purple-500 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. SUB-TAB 1: Template & Colors (Image 1) */}
      {activeSubTab === 'Template & Colors' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          {/* Accent Color Swatches */}
          <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-white/[0.02] border border-slate-200/90 dark:border-white/[0.08] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Accent Theme Color
              </span>
              <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                {accentColor}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {COLOR_PALETTE.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleUpdate('accentColor', c.hex)}
                  style={{ backgroundColor: c.hex }}
                  className={cn(
                    'w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-xs',
                    accentColor === c.hex
                      ? 'ring-2 ring-offset-2 ring-sky-500 scale-110'
                      : 'hover:scale-105 opacity-85 hover:opacity-100'
                  )}
                  title={c.label}
                >
                  {accentColor === c.hex && <Check className="w-3.5 h-3.5 text-white" />}
                </button>
              ))}

              <label className="w-7 h-7 rounded-full border border-slate-300 dark:border-white/20 flex items-center justify-center cursor-pointer hover:scale-105 transition-transform bg-white dark:bg-slate-800" title="Custom Color">
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => handleUpdate('accentColor', e.target.value)}
                  className="w-0 h-0 opacity-0 absolute"
                />
                <Palette className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300" />
              </label>
            </div>
          </div>

          {/* Templates Grid (Matches Resume.io Image 1) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Choose Template
              </span>
              <span className="text-xs text-slate-400">8 ATS templates</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {TEMPLATE_LIST.map((tpl) => {
                const isSelected = template === tpl.id;
                const isDualColumn = ['two-column', 'amsterdam', 'stockholm', 'dublin', 'sydney'].includes(tpl.id);
                const isBanner = ['novoresume-executive', 'professional', 'sydney'].includes(tpl.id);
                const isTerminal = tpl.id === 'matrix-terminal';
                const isSerif = ['harvard-executive', 'classic', 'academic', 'cambridge-scholar'].includes(tpl.id);

                return (
                  <div
                    key={tpl.id}
                    onClick={() => {
                      if (typeof applyTemplate === 'function') {
                        applyTemplate(tpl.id, accentColor);
                      } else {
                        handleUpdate('template', tpl.id);
                      }
                    }}
                    className={cn(
                      'rounded-2xl border p-3.5 bg-white dark:bg-[#0C101A] transition-all cursor-pointer flex flex-col justify-between group shadow-xs hover:shadow-md hover:-translate-y-0.5',
                      isSelected
                        ? 'border-sky-500 ring-2 ring-sky-500/25 dark:border-sky-400'
                        : 'border-slate-200/90 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.18]'
                    )}
                  >
                    {/* Header: Title & Badges */}
                    <div className="flex items-center justify-between pb-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {tpl.name}
                          </h4>
                          {isSelected && (
                            <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 font-medium">
                          {tpl.category}
                        </span>
                      </div>
                      {isSelected ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-200/80 dark:border-sky-500/30 flex items-center gap-1">
                          <Check className="w-3 h-3 stroke-[2.5]" />
                          <span>Active</span>
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                          Click to apply
                        </span>
                      )}
                    </div>

                    {/* Styled Mini Resume Document Canvas */}
                    <div className="h-44 rounded-xl bg-slate-50/90 dark:bg-[#080B12] border border-slate-200/80 dark:border-white/[0.06] p-3 flex flex-col justify-between overflow-hidden relative shadow-2xs group-hover:shadow-xs transition-shadow">
                      {isBanner ? (
                        <div className="flex flex-col justify-between h-full">
                          <div className="rounded-lg p-2 text-white shadow-2xs" style={{ backgroundColor: accentColor }}>
                            <div className="h-1.5 rounded w-2/3 bg-white/90" />
                            <div className="h-1 bg-white/60 rounded w-1/3 mt-1.5" />
                          </div>
                          <div className="space-y-1.5 flex-1 pt-2">
                            <div className="h-1.5 rounded w-2/5" style={{ backgroundColor: accentColor }} />
                            <div className="h-0.5 bg-slate-300 dark:bg-slate-700 rounded w-full" />
                            <div className="h-0.5 bg-slate-200 dark:bg-slate-800 rounded w-4/5" />
                            <div className="h-1.5 rounded w-1/3 mt-2" style={{ backgroundColor: accentColor }} />
                            <div className="h-0.5 bg-slate-300 dark:bg-slate-700 rounded w-full" />
                            <div className="h-0.5 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
                          </div>
                        </div>
                      ) : isDualColumn ? (
                        <div className="flex h-full gap-2">
                          {/* Sidebar Rail */}
                          <div className="w-1/3 rounded-lg p-1.5 flex flex-col justify-between bg-slate-100 dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/[0.04]">
                            <div className="space-y-1">
                              <div className="h-1 rounded w-3/4" style={{ backgroundColor: accentColor }} />
                              <div className="h-0.5 bg-slate-300 dark:bg-slate-700 rounded w-full" />
                              <div className="h-0.5 bg-slate-300 dark:bg-slate-700 rounded w-2/3" />
                            </div>
                            <div className="space-y-1 pt-1.5 border-t border-slate-200/60 dark:border-white/[0.04]">
                              <div className="h-1 rounded w-1/2" style={{ backgroundColor: accentColor }} />
                              <div className="h-0.5 bg-slate-300 dark:bg-slate-700 rounded w-full" />
                              <div className="h-0.5 bg-slate-300 dark:bg-slate-700 rounded w-5/6" />
                            </div>
                          </div>
                          {/* Main Pane */}
                          <div className="flex-1 space-y-1.5 pt-0.5">
                            <div className="h-2 rounded w-1/2" style={{ backgroundColor: accentColor }} />
                            <div className="h-0.5 bg-slate-300 dark:bg-slate-700 rounded w-full" />
                            <div className="h-0.5 bg-slate-200 dark:bg-slate-800 rounded w-5/6" />
                            <div className="h-1 rounded w-1/3 mt-2" style={{ backgroundColor: accentColor }} />
                            <div className="h-0.5 bg-slate-300 dark:bg-slate-700 rounded w-full" />
                            <div className="h-0.5 bg-slate-200 dark:bg-slate-800 rounded w-4/5" />
                          </div>
                        </div>
                      ) : isTerminal ? (
                        <div className="flex flex-col justify-between h-full font-mono text-[8px]">
                          <div className="p-1.5 rounded-lg bg-slate-900 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                            <span className="text-emerald-500 font-bold">&gt;_</span>
                            <span className="truncate text-white">alex.chen@resume</span>
                          </div>
                          <div className="space-y-1.5 flex-1 pt-2">
                            <div className="flex items-center gap-1">
                              <span className="w-1 h-1 rounded-full bg-emerald-500" />
                              <div className="h-1 bg-emerald-500 rounded w-1/3" />
                            </div>
                            <div className="h-0.5 bg-slate-300 dark:bg-slate-700 rounded w-full" />
                            <div className="h-0.5 bg-slate-200 dark:bg-slate-800 rounded w-4/5" />
                            <div className="flex items-center gap-1 mt-1.5">
                              <span className="w-1 h-1 rounded-full bg-emerald-500" />
                              <div className="h-1 bg-emerald-500 rounded w-2/5" />
                            </div>
                            <div className="h-0.5 bg-slate-300 dark:bg-slate-700 rounded w-full" />
                          </div>
                        </div>
                      ) : isSerif ? (
                        <div className="flex flex-col justify-between h-full text-center">
                          <div className="space-y-1">
                            <div className="h-2 rounded w-1/2 mx-auto" style={{ backgroundColor: accentColor }} />
                            <div className="h-0.5 bg-slate-300 dark:bg-slate-700 rounded w-3/4 mx-auto" />
                            <div className="h-[1px] w-full my-1.5" style={{ backgroundColor: `${accentColor}40` }} />
                            <div className="space-y-1 text-left">
                              <div className="h-1 rounded w-1/3" style={{ backgroundColor: accentColor }} />
                              <div className="h-0.5 bg-slate-300 dark:bg-slate-700 rounded w-full" />
                              <div className="h-0.5 bg-slate-200 dark:bg-slate-800 rounded w-5/6" />
                            </div>
                          </div>
                          <div className="h-0.5 bg-slate-200 dark:bg-slate-800 rounded w-1/3 mx-auto" />
                        </div>
                      ) : (
                        <div className="flex flex-col justify-between h-full">
                          <div className="space-y-1.5">
                            <div className="h-2 rounded w-2/3" style={{ backgroundColor: accentColor }} />
                            <div className="h-0.5 bg-slate-300 dark:bg-slate-700 rounded w-1/2" />
                            <div className="h-[1px] bg-slate-200 dark:bg-white/[0.08] w-full my-1" />
                            <div className="space-y-1 pt-0.5">
                              <div className="h-1 rounded w-2/5" style={{ backgroundColor: accentColor }} />
                              <div className="h-0.5 bg-slate-300 dark:bg-slate-700 rounded w-full" />
                              <div className="h-0.5 bg-slate-200 dark:bg-slate-800 rounded w-4/5" />
                              <div className="h-1 rounded w-1/3 pt-0.5" style={{ backgroundColor: accentColor }} />
                              <div className="h-0.5 bg-slate-300 dark:bg-slate-700 rounded w-full" />
                            </div>
                          </div>
                          <div className="h-0.5 bg-slate-300 dark:bg-slate-700 rounded w-1/4" />
                        </div>
                      )}

                      {/* PDF DOCX Badge */}
                      <div className="absolute bottom-2 right-2 flex items-center gap-1 font-mono text-[8px] font-bold">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                          ATS Safe
                        </span>
                        <span className="px-1 py-0.5 rounded bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-300 border border-slate-300/80 dark:border-white/10">
                          PDF
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 3. SUB-TAB 2: Text (Fonts, Sizes, Weights, Hyperlink Colors - Image 2 & 3) */}
      {activeSubTab === 'Text' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          {/* Primary & Secondary Fonts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Primary Font
              </label>
              <div className="relative">
                <select
                  value={fontFamily}
                  onChange={(e) => handleUpdate('fontFamily', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] text-xs text-slate-900 dark:text-white appearance-none focus:outline-none focus:ring-1 focus:ring-sky-500 font-medium cursor-pointer"
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">
                      {f.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Secondary Font
              </label>
              <div className="relative">
                <select
                  value={secondaryFont}
                  onChange={(e) => handleUpdate('secondaryFont', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] text-xs text-slate-900 dark:text-white appearance-none focus:outline-none focus:ring-1 focus:ring-sky-500 font-medium cursor-pointer"
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">
                      {f.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Line Height Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span>Line Height</span>
              <span className="font-mono text-slate-500">{Math.round((lineHeight / 1.45) * 100)}%</span>
            </div>
            <input
              type="range"
              min="1.15"
              max="1.8"
              step="0.05"
              value={lineHeight}
              onChange={(e) => handleUpdate('lineHeight', parseFloat(e.target.value))}
              className="w-full accent-sky-500 cursor-pointer"
            />
          </div>

          {/* FONT SIZE Section (Image 2) */}
          <div className="pt-4 border-t border-slate-200/90 dark:border-white/[0.08] space-y-4">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Font Size
            </span>

            {/* Primary Heading */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-medium">
                <span>Primary Heading</span>
                <span className="font-mono text-slate-500 text-[11px]">{nameFontSize.toFixed(1)} pt</span>
              </div>
              <input
                type="range"
                min="16"
                max="28"
                step="0.5"
                value={nameFontSize}
                onChange={(e) => handleUpdate('nameFontSize', parseFloat(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>

            {/* Secondary Heading */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-medium">
                <span>Secondary Heading</span>
                <span className="font-mono text-slate-500 text-[11px]">{headingFontSize.toFixed(1)} pt</span>
              </div>
              <input
                type="range"
                min="10"
                max="16"
                step="0.1"
                value={headingFontSize}
                onChange={(e) => handleUpdate('headingFontSize', parseFloat(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>

            {/* Body */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-medium">
                <span>Body</span>
                <span className="font-mono text-slate-500 text-[11px]">{bodyFontSize.toFixed(1)} pt</span>
              </div>
              <input
                type="range"
                min="8.5"
                max="13"
                step="0.1"
                value={bodyFontSize}
                onChange={(e) => handleUpdate('bodyFontSize', parseFloat(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>

            {/* Section Titles */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-medium">
                <span>Section Titles</span>
                <span className="font-mono text-slate-500 text-[11px]">{(sectionTitleFontSize || headingFontSize).toFixed(1)} pt</span>
              </div>
              <input
                type="range"
                min="10"
                max="16"
                step="0.1"
                value={sectionTitleFontSize || headingFontSize}
                onChange={(e) => handleUpdate('sectionTitleFontSize', parseFloat(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>
          </div>

          {/* FONT WEIGHT Section (Image 2 & Image 3) */}
          <div className="pt-4 border-t border-slate-200/90 dark:border-white/[0.08] space-y-3.5">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Font Weight
            </span>

            {/* Callout Notice from Resume.io Image 2 */}
            <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-500/20 text-xs text-sky-800 dark:text-sky-300 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 flex-shrink-0 mt-0.5" />
              <p className="text-[11px] leading-relaxed">
                Select any font weight you like, but DOCX will simplify to Bold and Normal. PDF preserves all styles.
              </p>
            </div>

            <div className="space-y-3 pt-1">
              {/* Primary Heading */}
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs text-slate-700 dark:text-slate-300">Primary Heading</span>
                <select
                  value={primaryHeadingFontWeight || headingFontWeight}
                  onChange={(e) => handleUpdate('primaryHeadingFontWeight', e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  <option value="normal" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Regular</option>
                  <option value="medium" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Medium</option>
                  <option value="semibold" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Semibold</option>
                  <option value="bold" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Bold</option>
                </select>
              </div>

              {/* Secondary Heading */}
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs text-slate-700 dark:text-slate-300">Secondary Heading</span>
                <select
                  value={headingFontWeight}
                  onChange={(e) => handleUpdate('headingFontWeight', e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  <option value="normal" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Regular</option>
                  <option value="medium" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Medium</option>
                  <option value="semibold" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Semibold</option>
                  <option value="bold" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Bold</option>
                </select>
              </div>

              {/* Body */}
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs text-slate-700 dark:text-slate-300">Body</span>
                <select
                  value={bodyFontWeight}
                  onChange={(e) => handleUpdate('bodyFontWeight', e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  <option value="normal" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Regular</option>
                  <option value="medium" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Medium</option>
                  <option value="semibold" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Semibold</option>
                </select>
              </div>

              {/* Section Titles */}
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs text-slate-700 dark:text-slate-300">Section Titles</span>
                <select
                  value={sectionTitleFontWeight}
                  onChange={(e) => handleUpdate('sectionTitleFontWeight', e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  <option value="normal" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Regular</option>
                  <option value="medium" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Medium</option>
                  <option value="semibold" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Semibold</option>
                  <option value="bold" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Bold</option>
                </select>
              </div>
            </div>
          </div>

          {/* HYPERLINK COLORS Section (Image 3) */}
          <div className="pt-4 border-t border-slate-200/90 dark:border-white/[0.08] space-y-3.5">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Hyperlink Colors
            </span>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs text-slate-700 dark:text-slate-300">Contact Information Links</span>
                <select
                  value={hyperlinkContact}
                  onChange={(e) => handleUpdate('hyperlinkContact', e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  <option value="default" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Use Template Default</option>
                  <option value="accent" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Accent Color</option>
                  <option value="muted" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Muted Dark</option>
                </select>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-xs text-slate-700 dark:text-slate-300">Website & Social Links Section</span>
                <select
                  value={hyperlinkSocial}
                  onChange={(e) => handleUpdate('hyperlinkSocial', e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  <option value="default" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Use Template Default</option>
                  <option value="accent" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Accent Color</option>
                  <option value="underlined" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Underlined</option>
                </select>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-xs text-slate-700 dark:text-slate-300">Body Text Links</span>
                <select
                  value={hyperlinkBody}
                  onChange={(e) => handleUpdate('hyperlinkBody', e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  <option value="default" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Use Template Default</option>
                  <option value="accent" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Accent Color</option>
                  <option value="underlined" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Underlined</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. SUB-TAB 3: Layout (Paper Size, Page Margins, Spacings, Date format, Alignment) */}
      {activeSubTab === 'Layout' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          {/* Paper Size & Page Flow Mode */}
          <div className="space-y-4 pb-4 border-b border-slate-200/90 dark:border-white/[0.08]">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Paper & Page Layout
            </span>

            {/* Paper Format (A4 vs Letter) */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Paper Standard
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleUpdate('pageSize', 'a4')}
                  className={cn(
                    'p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-0.5',
                    pageSize === 'a4'
                      ? 'bg-sky-50 dark:bg-sky-500/10 border-sky-500/60 text-sky-700 dark:text-sky-300 ring-1 ring-sky-500/30'
                      : 'bg-slate-50 dark:bg-white/[0.04] border-slate-200/90 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-slate-300'
                  )}
                >
                  <span className="font-bold text-xs flex items-center justify-between">
                    <span>A4 Standard</span>
                    {pageSize === 'a4' && <Check className="w-3.5 h-3.5 text-sky-500" />}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    210 × 297 mm (Global Standard)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleUpdate('pageSize', 'letter')}
                  className={cn(
                    'p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-0.5',
                    pageSize === 'letter'
                      ? 'bg-sky-50 dark:bg-sky-500/10 border-sky-500/60 text-sky-700 dark:text-sky-300 ring-1 ring-sky-500/30'
                      : 'bg-slate-50 dark:bg-white/[0.04] border-slate-200/90 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-slate-300'
                  )}
                >
                  <span className="font-bold text-xs flex items-center justify-between">
                    <span>US Letter</span>
                    {pageSize === 'letter' && <Check className="w-3.5 h-3.5 text-sky-500" />}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    8.5 × 11 in (US & Canada)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleUpdate('pageSize', 'legal')}
                  className={cn(
                    'p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-0.5',
                    pageSize === 'legal'
                      ? 'bg-sky-50 dark:bg-sky-500/10 border-sky-500/60 text-sky-700 dark:text-sky-300 ring-1 ring-sky-500/30'
                      : 'bg-slate-50 dark:bg-white/[0.04] border-slate-200/90 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-slate-300'
                  )}
                >
                  <span className="font-bold text-xs flex items-center justify-between">
                    <span>US Legal</span>
                    {pageSize === 'legal' && <Check className="w-3.5 h-3.5 text-sky-500" />}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    8.5 × 14 in (Extended)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleUpdate('pageSize', 'executive')}
                  className={cn(
                    'p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-0.5',
                    pageSize === 'executive'
                      ? 'bg-sky-50 dark:bg-sky-500/10 border-sky-500/60 text-sky-700 dark:text-sky-300 ring-1 ring-sky-500/30'
                      : 'bg-slate-50 dark:bg-white/[0.04] border-slate-200/90 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-slate-300'
                  )}
                >
                  <span className="font-bold text-xs flex items-center justify-between">
                    <span>Executive</span>
                    {pageSize === 'executive' && <Check className="w-3.5 h-3.5 text-sky-500" />}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    7.25 × 10.5 in (Compact)
                  </span>
                </button>
              </div>
            </div>

            {/* Page Flow Mode (Single vs Multi) */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Page Overflow Mode
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleUpdate('pageMode', 'single')}
                  className={cn(
                    'p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-0.5',
                    pageMode === 'single'
                      ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-500/60 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/30'
                      : 'bg-slate-50 dark:bg-white/[0.04] border-slate-200/90 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-slate-300'
                  )}
                >
                  <span className="font-bold text-xs flex items-center justify-between">
                    <span>Auto-Fit 1 Page</span>
                    {pageMode === 'single' && <Check className="w-3.5 h-3.5 text-emerald-500" />}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    Guaranteed single sheet fit
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleUpdate('pageMode', 'multi')}
                  className={cn(
                    'p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-0.5',
                    pageMode === 'multi'
                      ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-500/60 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/30'
                      : 'bg-slate-50 dark:bg-white/[0.04] border-slate-200/90 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-slate-300'
                  )}
                >
                  <span className="font-bold text-xs flex items-center justify-between">
                    <span>Multi-Page Flow</span>
                    {pageMode === 'multi' && <Check className="w-3.5 h-3.5 text-emerald-500" />}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    Natural flow with page breaks
                  </span>
                </button>
              </div>
            </div>

            {/* Page Margins Preset Buttons & Slider */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-medium">
                <span>Page Margins</span>
                <span className="font-mono text-slate-500 text-[11px]">{pageMargins} mm</span>
              </div>
              <div className="flex items-center gap-1.5 mb-1.5">
                {[
                  { label: 'Compact', val: 12 },
                  { label: 'Standard', val: 16 },
                  { label: 'Spacious', val: 20 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleUpdate('pageMargins', preset.val)}
                    className={cn(
                      'flex-1 py-1 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer border',
                      pageMargins === preset.val
                        ? 'bg-sky-50 dark:bg-sky-500/15 border-sky-400 text-sky-600 dark:text-sky-300'
                        : 'bg-slate-50 dark:bg-white/[0.04] border-slate-200/80 dark:border-white/[0.08] text-slate-600 dark:text-slate-400 hover:bg-slate-100'
                    )}
                  >
                    {preset.label} ({preset.val}mm)
                  </button>
                ))}
              </div>
              <input
                type="range"
                min="10"
                max="26"
                step="1"
                value={pageMargins}
                onChange={(e) => handleUpdate('pageMargins', parseInt(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Spacing Sliders */}
          <div className="space-y-4">
            {/* Between Titles & Content */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-medium">
                <span>Between Titles & Content</span>
                <span className="font-mono text-slate-500 text-[11px]">{betweenTitlesContent} pt</span>
              </div>
              <input
                type="range"
                min="4"
                max="24"
                step="1"
                value={betweenTitlesContent}
                onChange={(e) => handleUpdate('betweenTitlesContent', parseInt(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>

            {/* Between Content blocks */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-medium">
                <span>Between Content blocks</span>
                <span className="font-mono text-slate-500 text-[11px]">{sectionSpacing} pt</span>
              </div>
              <input
                type="range"
                min="4"
                max="30"
                step="1"
                value={sectionSpacing}
                onChange={(e) => handleUpdate('sectionSpacing', parseInt(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>

            {/* Inside the content block */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-medium">
                <span>Inside the content block</span>
                <span className="font-mono text-slate-500 text-[11px]">{insideContentBlock} pt</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                step="1"
                value={insideContentBlock}
                onChange={(e) => handleUpdate('insideContentBlock', parseInt(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Date format Dropdown */}
          <div className="space-y-1.5 pt-2">
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
              Date format
            </label>
            <div className="relative">
              <select
                value={dateFormat}
                onChange={(e) => handleUpdate('dateFormat', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] text-xs text-slate-900 dark:text-white appearance-none focus:outline-none focus:ring-1 focus:ring-sky-500 font-medium cursor-pointer"
              >
                <option value="MMM YYYY" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Short Name (Jan YYYY)</option>
                <option value="MMMM YYYY" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Full Name (January 2026)</option>
                <option value="MM/YYYY" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Numeric (01/2026)</option>
                <option value="YYYY" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-1.5">Year Only (2026)</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* HEADER ALIGNMENT (Visual Wireframe Toggle Boxes - Image 4) */}
          <div className="pt-4 border-t border-slate-200/90 dark:border-white/[0.08] space-y-2.5">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Header Alignment
            </span>

            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'left', label: 'Left', justify: 'justify-start', items: 'items-start' },
                { id: 'center', label: 'Center', justify: 'justify-center', items: 'items-center' },
                { id: 'right', label: 'Right', justify: 'justify-end', items: 'items-end' },
              ].map((pos) => {
                const isSelected = headerLayout === pos.id;
                return (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => handleUpdate('headerLayout', pos.id)}
                    className={cn(
                      'p-3 rounded-xl border text-center transition-all cursor-pointer flex flex-col justify-between h-20 shadow-xs',
                      isSelected
                        ? 'border-sky-500 bg-sky-50/60 dark:bg-sky-500/10 ring-1 ring-sky-500'
                        : 'border-slate-200/90 dark:border-white/[0.08] bg-slate-50/50 dark:bg-white/[0.02] hover:border-slate-300'
                    )}
                  >
                    <div className={cn('flex flex-col gap-1 w-full', pos.items)}>
                      <div className={cn('h-1.5 rounded-full w-12', isSelected ? 'bg-sky-500' : 'bg-slate-300 dark:bg-white/20')} />
                      <div className={cn('h-1 rounded-full w-16', isSelected ? 'bg-sky-400/80' : 'bg-slate-200 dark:bg-white/10')} />
                    </div>
                    <span className={cn('text-[11px] font-semibold capitalize', isSelected ? 'text-sky-700 dark:text-sky-300' : 'text-slate-600 dark:text-slate-400')}>
                      {pos.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* DATE ALIGNMENT (Visual Wireframe Toggle Boxes - Image 4) */}
          <div className="pt-4 border-t border-slate-200/90 dark:border-white/[0.08] space-y-2.5">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Date Alignment
            </span>

            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  id: 'left',
                  label: 'Left',
                  preview: (
                    <div className="flex items-center gap-1.5 text-[9px] text-slate-400 font-mono">
                      <div className="h-1 bg-slate-300 dark:bg-white/20 rounded w-10" />
                      <span>- 01.2020 - Present</span>
                    </div>
                  ),
                },
                {
                  id: 'right',
                  label: 'Right',
                  preview: (
                    <div className="flex items-center justify-between w-full text-[9px] text-slate-400 font-mono">
                      <div className="h-1 bg-slate-300 dark:bg-white/20 rounded w-10" />
                      <span>01.2020 - Present</span>
                    </div>
                  ),
                },
              ].map((pos) => {
                const isSelected = datePosition === pos.id;
                return (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => handleUpdate('datePosition', pos.id)}
                    className={cn(
                      'p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between h-20 shadow-xs',
                      isSelected
                        ? 'border-sky-500 bg-sky-50/60 dark:bg-sky-500/10 ring-1 ring-sky-500'
                        : 'border-slate-200/90 dark:border-white/[0.08] bg-slate-50/50 dark:bg-white/[0.02] hover:border-slate-300'
                    )}
                  >
                    {pos.preview}
                    <span className={cn('text-[11px] font-semibold capitalize', isSelected ? 'text-sky-700 dark:text-sky-300' : 'text-slate-600 dark:text-slate-400')}>
                      {pos.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* LOCATION ALIGNMENT (Visual Wireframe Toggle Boxes - Image 4) */}
          <div className="pt-4 border-t border-slate-200/90 dark:border-white/[0.08] space-y-2.5">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Location Alignment
            </span>

            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  id: 'left',
                  label: 'Left',
                  preview: (
                    <div className="flex items-center gap-1.5 text-[9px] text-slate-400 font-mono">
                      <div className="h-1 bg-slate-300 dark:bg-white/20 rounded w-10" />
                      <span>- Location</span>
                    </div>
                  ),
                },
                {
                  id: 'right',
                  label: 'Right',
                  preview: (
                    <div className="flex items-center justify-between w-full text-[9px] text-slate-400 font-mono">
                      <div className="h-1 bg-slate-300 dark:bg-white/20 rounded w-10" />
                      <span>Location</span>
                    </div>
                  ),
                },
              ].map((pos) => {
                const isSelected = locationPosition === pos.id;
                return (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => handleUpdate('locationPosition', pos.id)}
                    className={cn(
                      'p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between h-20 shadow-xs',
                      isSelected
                        ? 'border-sky-500 bg-sky-50/60 dark:bg-sky-500/10 ring-1 ring-sky-500'
                        : 'border-slate-200/90 dark:border-white/[0.08] bg-slate-50/50 dark:bg-white/[0.02] hover:border-slate-300'
                    )}
                  >
                    {pos.preview}
                    <span className={cn('text-[11px] font-semibold capitalize', isSelected ? 'text-sky-700 dark:text-sky-300' : 'text-slate-600 dark:text-slate-400')}>
                      {pos.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          {/* ICONS & SECTION HEADING STYLES */}
          <div className="pt-4 border-t border-slate-200/90 dark:border-white/[0.08] space-y-3.5">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Icons & Heading Style
            </span>

            {/* Heading Style Selector */}
            <div className="space-y-1.5">
              <label className="text-xs text-slate-700 dark:text-slate-300 font-medium">Heading Accent Style</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'underlined', label: 'Underlined Rule' },
                  { id: 'left-bar', label: 'Left Accent Bar' },
                  { id: 'shaded-pill', label: 'Shaded Pill' },
                  { id: 'minimal', label: 'Minimal Text' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleUpdate('headingStyle', s.id)}
                    className={cn(
                      'px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer',
                      headingStyle === s.id
                        ? 'border-sky-500 bg-sky-50/60 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 ring-1 ring-sky-500'
                        : 'border-slate-200/90 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-slate-300'
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Icon Toggles */}
            <div className="space-y-2.5 pt-2">
              <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/50 dark:bg-white/[0.02] cursor-pointer">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Show Contact Icons in Header
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(showContactIcons)}
                  onChange={(e) => handleUpdate('showContactIcons', e.target.checked)}
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/50 dark:bg-white/[0.02] cursor-pointer">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Show Icons in Section Titles
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(showSectionIcons)}
                  onChange={(e) => handleUpdate('showSectionIcons', e.target.checked)}
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
