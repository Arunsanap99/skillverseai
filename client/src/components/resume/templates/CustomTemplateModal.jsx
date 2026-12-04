import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  UploadCloud,
  SlidersHorizontal,
  CheckCircle2,
  FileText,
  Palette,
  Type,
  ArrowRight,
  ShieldCheck,
  Layout,
  LayoutTemplate,
  Eye,
  Check,
} from 'lucide-react';
import { parseResumeText } from '../../../utils/resumeParser';
import { cn } from '../../../utils/cn';

const COLOR_PALETTES = [
  { id: 'indigo', hex: '#4F46E5', label: 'Royal Indigo' },
  { id: 'emerald', hex: '#10B981', label: 'Emerald' },
  { id: 'blue', hex: '#0284C7', label: 'Ocean Blue' },
  { id: 'slate', hex: '#0F172A', label: 'Slate Noir' },
  { id: 'rose', hex: '#E11D48', label: 'Crimson Rose' },
  { id: 'amber', hex: '#D97706', label: 'Sunset Amber' },
  { id: 'purple', hex: '#8B5CF6', label: 'Violet Tech' },
  { id: 'teal', hex: '#0D9488', label: 'Teal Modern' },
];

const LAYOUT_ARCHETYPES = [
  {
    id: 'single-ats',
    name: 'Single Column Pure ATS',
    layoutStyle: 'Single Column',
    description: 'Linear 100% parser-safe layout with crisp section divider lines.',
    headerLayout: 'split',
    sectionHeaderStyle: 'bottom-border',
    columns: 'single',
    baseTemplate: 'ats',
  },
  {
    id: 'two-column-rail',
    name: 'Modern Dual-Column Rail',
    layoutStyle: 'Left Sidebar',
    description: 'Dedicated sidebar for skills & credentials, main pane for experience.',
    headerLayout: 'left',
    sectionHeaderStyle: 'left-accent',
    columns: 'two',
    baseTemplate: 'two-column',
  },
  {
    id: 'banner-executive',
    name: 'Executive Header Banner',
    layoutStyle: 'Corporate Banner',
    description: 'Accent identity header with distinguished corporate layout.',
    headerLayout: 'banner',
    sectionHeaderStyle: 'filled-pill',
    columns: 'single',
    baseTemplate: 'novoresume-executive',
  },
  {
    id: 'cli-monospace',
    name: 'Developer CLI Monospace',
    layoutStyle: 'Code Monospace',
    description: 'Terminal monospace styling optimized for SWE, DevOps & SRE roles.',
    headerLayout: 'left',
    sectionHeaderStyle: 'bottom-border',
    columns: 'single',
    baseTemplate: 'matrix-terminal',
  },
  {
    id: 'classic-serif',
    name: 'Ivy League Classic Serif',
    layoutStyle: 'Centered Classic',
    description: 'Timeless centered academic format with refined serif typography.',
    headerLayout: 'center',
    sectionHeaderStyle: 'minimal',
    columns: 'single',
    baseTemplate: 'classic',
  },
];

const FONT_OPTIONS = [
  { id: 'Inter', label: 'Inter (Modern Standard)', category: 'Sans-Serif' },
  { id: 'Roboto', label: 'Roboto (Clean Sans)', category: 'Sans-Serif' },
  { id: 'EB Garamond', label: 'EB Garamond (Classic Serif)', category: 'Serif' },
  { id: 'Merriweather', label: 'Merriweather (Executive Serif)', category: 'Serif' },
  { id: 'JetBrains Mono', label: 'JetBrains Mono (Developer)', category: 'Monospace' },
  { id: 'Poppins', label: 'Poppins (Geometric Sans)', category: 'Sans-Serif' },
];

export const CustomTemplateModal = ({
  isOpen,
  onClose,
  editingTemplate,
  onSaveTemplate,
  onImportResumeContent,
}) => {
  const [activeTab, setActiveTab] = useState(editingTemplate ? 'design' : 'upload'); // 'upload' | 'design'

  // Upload state
  const [dragActive, setDragActive] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parsedData, setParsedData] = useState(null);
  const [importContentOption, setImportContentOption] = useState(true);
  const [uploadError, setUploadError] = useState(null);

  // Design & modification state
  const [templateName, setTemplateName] = useState('My Preferred Custom Template');
  const [templateCategory, setTemplateCategory] = useState('Software Developer');
  const [selectedArchetype, setSelectedArchetype] = useState('single-ats');
  const [selectedColor, setSelectedColor] = useState('#4F46E5');
  const [selectedFont, setSelectedFont] = useState('Inter');
  const [pageMargins, setPageMargins] = useState(20);
  const [sectionSpacing, setSectionSpacing] = useState(18);
  const [headerLayout, setHeaderLayout] = useState('split');
  const [sectionHeaderStyle, setSectionHeaderStyle] = useState('bottom-border');

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Initialize or reset when editingTemplate changes or modal opens
  useEffect(() => {
    if (editingTemplate) {
      setActiveTab('design');
      setTemplateName(editingTemplate.name || 'My Custom Template');
      setTemplateCategory(editingTemplate.category || 'Software Developer');
      setSelectedColor(editingTemplate.defaultAccentColor || editingTemplate.design?.accentColor || '#4F46E5');
      setSelectedFont(editingTemplate.design?.fontFamily || 'Inter');
      setPageMargins(editingTemplate.design?.pageMargins || 20);
      setSectionSpacing(editingTemplate.design?.sectionSpacing || 18);
      setHeaderLayout(editingTemplate.design?.headerLayout || 'split');
      setSectionHeaderStyle(editingTemplate.design?.sectionHeaderStyle || 'bottom-border');

      const matchingArch = LAYOUT_ARCHETYPES.find(
        (a) => a.baseTemplate === editingTemplate.design?.template
      );
      if (matchingArch) setSelectedArchetype(matchingArch.id);
    } else {
      setActiveTab('upload');
      setTemplateName('My Preferred Custom Template');
      setTemplateCategory('Software Developer');
      setSelectedArchetype('single-ats');
      setSelectedColor('#4F46E5');
      setSelectedFont('Inter');
      setPageMargins(20);
      setSectionSpacing(18);
      setHeaderLayout('split');
      setSectionHeaderStyle('bottom-border');
      setUploadedFile(null);
      setParsedData(null);
      setUploadError(null);
    }
  }, [editingTemplate, isOpen]);

  if (!isOpen) return null;

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = async (file) => {
    setUploadError(null);
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File size exceeds 10MB limit. Please upload a smaller template document.');
      return;
    }
    const validExts = ['.pdf', '.docx', '.txt', '.json'];
    const hasValidExt = validExts.some((ext) => file.name.toLowerCase().endsWith(ext));
    if (!hasValidExt) {
      setUploadError('Supported template formats: PDF, DOCX, TXT, or JSON files.');
      return;
    }

    setUploadedFile(file);
    setIsParsing(true);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result || '';
      try {
        const parsed = parseResumeText(text);
        setParsedData(parsed);

        const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
        const cleanName = baseName
          ? baseName.charAt(0).toUpperCase() + baseName.slice(1) + ' Template'
          : 'Uploaded Preferred Template';
        setTemplateName(cleanName);

        if (parsed.headline) {
          const hl = parsed.headline.toLowerCase();
          if (hl.includes('developer') || hl.includes('engineer') || hl.includes('software')) {
            setTemplateCategory('Software Developer');
          } else if (hl.includes('lead') || hl.includes('manager') || hl.includes('director')) {
            setTemplateCategory('Executive');
          } else if (hl.includes('student') || hl.includes('graduate') || hl.includes('intern')) {
            setTemplateCategory('Student / Fresher');
          }
        }
      } catch (err) {
        setUploadError('Could not parse text from this file. You can still customize the design.');
      } finally {
        setIsParsing(false);
      }
    };
    reader.onerror = () => {
      setUploadError('Failed to read file contents.');
      setIsParsing(false);
    };
    reader.readAsText(file);
  };

  const handleArchetypeSelect = (arch) => {
    setSelectedArchetype(arch.id);
    setHeaderLayout(arch.headerLayout);
    setSectionHeaderStyle(arch.sectionHeaderStyle);
  };

  const handleSave = (shouldApplyImmediately = false) => {
    const chosenArch = LAYOUT_ARCHETYPES.find((a) => a.id === selectedArchetype) || LAYOUT_ARCHETYPES[0];

    const customTemplateObject = {
      id: editingTemplate ? editingTemplate.id : `custom_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: templateName.trim() || 'My Preferred Template',
      category: templateCategory,
      layoutStyle: chosenArch.layoutStyle,
      description: editingTemplate?.description || `Custom template based on ${chosenArch.name}. Fully personalized typography & styling.`,
      defaultAccentColor: selectedColor,
      isCustom: true,
      isPopular: false,
      atsRating: '100% ATS Safe',
      tags: ['Custom / Uploaded', templateCategory],
      design: {
        template: chosenArch.baseTemplate || 'modern',
        accentColor: selectedColor,
        fontFamily: selectedFont,
        fontSize: 'normal',
        lineSpacing: 'normal',
        pageMargins: Number(pageMargins),
        sectionSpacing: Number(sectionSpacing),
        headerLayout: headerLayout,
        headerAlignment: headerLayout === 'center' ? 'center' : 'left',
        sectionHeaderStyle: sectionHeaderStyle,
        columns: chosenArch.columns || 'single',
        skillsLayout: 'tags',
        showIcons: true,
      },
      uploadedFile: uploadedFile
        ? {
          name: uploadedFile.name,
          size: uploadedFile.size,
          uploadedAt: new Date().toISOString(),
        }
        : editingTemplate?.uploadedFile || null,
      updatedAt: new Date().toISOString(),
      createdAt: editingTemplate?.createdAt || new Date().toISOString(),
    };

    if (parsedData && importContentOption && onImportResumeContent) {
      onImportResumeContent(parsedData, templateName);
    }

    onSaveTemplate(customTemplateObject, shouldApplyImmediately);
    onClose();
  };

  const chosenArch = LAYOUT_ARCHETYPES.find((a) => a.id === selectedArchetype) || LAYOUT_ARCHETYPES[0];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl max-h-[92vh] bg-white dark:bg-[#1C2639] border border-[#DCE3EE] dark:border-[#303C50] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top Header - Clean, modern, no AI branding */}
        <div className="px-6 py-4 border-b border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-between gap-4 bg-slate-50/70 dark:bg-[#1B2436]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#1B2436] border border-slate-200 dark:border-white/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <LayoutTemplate className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                {editingTemplate ? 'Modify Template' : 'Add Your Preferred Template'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
                Upload your resume layout file or customize styling & structure
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Clean Modern Switcher */}
            <div className="flex items-center bg-slate-200/70 dark:bg-[#1B2436] p-1 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className={cn(
                  'px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5',
                  activeTab === 'upload'
                    ? 'bg-white dark:bg-[#1C2639] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs font-bold'
                    : 'text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Upload File</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('design')}
                className={cn(
                  'px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5',
                  activeTab === 'design'
                    ? 'bg-white dark:bg-[#1C2639] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs font-bold'
                    : 'text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Design & Modify</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              title="Close (Esc)"
              className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#222E45] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body Scrollable */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          {activeTab === 'upload' ? (
            <div className="space-y-6">
              {/* Drag and Drop Zone */}
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  'border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-3',
                  dragActive
                    ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-500/10 scale-[1.01]'
                    : 'border-slate-300 dark:border-[#303C50] hover:border-indigo-400 hover:bg-slate-50/60 dark:hover:bg-white/[0.02]'
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.json"
                  onChange={handleFileInput}
                  className="hidden"
                />

                <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-[#1B2436] border border-indigo-200/80 dark:border-white/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <UploadCloud className="w-7 h-7" />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {uploadedFile ? uploadedFile.name : 'Click or drop your preferred template/resume here'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#B4BFD6] mt-1 max-w-md mx-auto">
                    Supports PDF, DOCX, TXT or JSON. Extracts your layout structure, headers, and section ordering.
                  </p>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-[#1B2436] text-[#64748B] dark:text-[#A8B5CA] border border-slate-200/70 dark:border-[#303C50]">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  <span>100% Client-Side Safe & Confidential</span>
                </span>
              </div>

              {uploadError && (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-xs text-rose-700 dark:text-rose-300">
                  {uploadError}
                </div>
              )}

              {/* Extraction Feedback */}
              {isParsing && (
                <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-500/20 bg-indigo-50/50 dark:bg-indigo-500/10 flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin shrink-0" />
                  <div className="text-xs text-indigo-900 dark:text-indigo-200 font-medium">
                    Analyzing template typography, layout hierarchy, and sections...
                  </div>
                </div>
              )}

              {parsedData && !isParsing && (
                <div className="p-5 rounded-2xl border border-emerald-200 dark:border-emerald-500/20 bg-emerald-50/40 dark:bg-emerald-500/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Template Analysis Complete</span>
                    </span>
                    <span className="text-[11px] font-mono font-medium text-emerald-600 dark:text-emerald-400">
                      {uploadedFile?.name}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-white dark:bg-[#1C2639] border border-slate-200/70 dark:border-[#303C50]">
                      <span className="text-[10px] text-slate-400 uppercase font-mono block">Detected Name</span>
                      <span className="font-bold text-slate-800 dark:text-[#F8FAFC] truncate block">
                        {parsedData.fullName || 'Standard Template'}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white dark:bg-[#1C2639] border border-slate-200/70 dark:border-[#303C50]">
                      <span className="text-[10px] text-slate-400 uppercase font-mono block">Work History</span>
                      <span className="font-bold text-slate-800 dark:text-[#F8FAFC] block">
                        {parsedData.experience?.length || 0} Positions
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white dark:bg-[#1C2639] border border-slate-200/70 dark:border-[#303C50]">
                      <span className="text-[10px] text-slate-400 uppercase font-mono block">Education</span>
                      <span className="font-bold text-slate-800 dark:text-[#F8FAFC] block">
                        {parsedData.education?.length || 0} Entries
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white dark:bg-[#1C2639] border border-slate-200/70 dark:border-[#303C50]">
                      <span className="text-[10px] text-slate-400 uppercase font-mono block">Skills Count</span>
                      <span className="font-bold text-slate-800 dark:text-[#F8FAFC] block">
                        {parsedData.skills?.reduce((acc, s) => acc + (s.skills?.length || 0), 0) || 0} Skills
                      </span>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 pt-1 text-xs text-slate-700 dark:text-[#A8B5CA] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={importContentOption}
                      onChange={(e) => setImportContentOption(e.target.checked)}
                      className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                    />
                    <span>Import parsed candidate information into my resume draft</span>
                  </label>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setActiveTab('design')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                    >
                      <span>Proceed to Modify Layout & Styles</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Design & Modify Tab */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Form Controls */}
              <div className="lg:col-span-7 space-y-5">
                {/* 1. Template Identity */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-slate-400" />
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Template Name & Category
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={templateName}
                      onChange={(e) => setTemplateName(e.target.value)}
                      placeholder="Template Name"
                      className="px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                    <select
                      value={templateCategory}
                      onChange={(e) => setTemplateCategory(e.target.value)}
                      className="px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] text-slate-700 dark:text-[#A8B5CA] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
                    >
                      <option value="Software Developer">Software Developer</option>
                      <option value="ATS-Friendly">ATS-Friendly</option>
                      <option value="Modern">Modern</option>
                      <option value="Professional">Professional</option>
                      <option value="Executive">Executive</option>
                      <option value="Minimal">Minimal</option>
                      <option value="Creative">Creative</option>
                      <option value="Student / Fresher">Student / Fresher</option>
                    </select>
                  </div>
                </div>

                {/* 2. Base Layout Archetype */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <Layout className="w-3.5 h-3.5 text-slate-400" />
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Select Layout Structure
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {LAYOUT_ARCHETYPES.map((arch) => (
                      <button
                        key={arch.id}
                        type="button"
                        onClick={() => handleArchetypeSelect(arch)}
                        className={cn(
                          'p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5',
                          selectedArchetype === arch.id
                            ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-500/10 ring-1 ring-indigo-500'
                            : 'border-[#DCE3EE] dark:border-[#303C50] hover:border-slate-300 dark:hover:border-white/20 bg-white dark:bg-[#1C2639]'
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                            {arch.name}
                          </span>
                          {selectedArchetype === arch.id && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6] leading-tight">
                          {arch.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Typography & Accent Color */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Font Family */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <Type className="w-3.5 h-3.5 text-slate-400" />
                      <span>Typography</span>
                    </label>
                    <select
                      value={selectedFont}
                      onChange={(e) => setSelectedFont(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] text-slate-700 dark:text-[#A8B5CA] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
                    >
                      {FONT_OPTIONS.map((font) => (
                        <option key={font.id} value={font.id}>
                          {font.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Accent Color Palette */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5 text-slate-400" />
                      <span>Accent Color</span>
                    </label>
                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      {COLOR_PALETTES.map((color) => (
                        <button
                          key={color.id}
                          type="button"
                          onClick={() => setSelectedColor(color.hex)}
                          title={color.label}
                          className={cn(
                            'w-6 h-6 rounded-full transition-transform cursor-pointer border',
                            selectedColor.toLowerCase() === color.hex.toLowerCase()
                              ? 'scale-125 ring-2 ring-offset-2 ring-indigo-500 border-white'
                              : 'hover:scale-110 border-transparent opacity-80 hover:opacity-100'
                          )}
                          style={{ backgroundColor: color.hex }}
                        />
                      ))}
                      <input
                        type="color"
                        value={selectedColor}
                        onChange={(e) => setSelectedColor(e.target.value)}
                        className="w-6 h-6 rounded-full overflow-hidden cursor-pointer border-0 p-0"
                        title="Custom Color"
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Fine-Tuning Spacing & Dividers */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="text-[11px] font-medium text-slate-500 dark:text-[#B4BFD6] block mb-1">
                      Header Divider
                    </label>
                    <select
                      value={sectionHeaderStyle}
                      onChange={(e) => setSectionHeaderStyle(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] text-slate-700 dark:text-[#A8B5CA] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
                    >
                      <option value="bottom-border">Underline Rule</option>
                      <option value="filled-pill">Filled Pill Badge</option>
                      <option value="left-accent">Left Accent Bar</option>
                      <option value="minimal">Minimal Clean</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-medium text-slate-500 dark:text-[#B4BFD6] block mb-1">
                      Page Margin
                    </label>
                    <select
                      value={pageMargins}
                      onChange={(e) => setPageMargins(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] text-slate-700 dark:text-[#A8B5CA] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
                    >
                      <option value={14}>Compact (14mm)</option>
                      <option value={20}>Standard (20mm)</option>
                      <option value={26}>Spacious (26mm)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Right Column: Clean White Paper Live Layout Simulation */}
              <div className="lg:col-span-5 flex flex-col items-center justify-center bg-slate-50/80 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] rounded-2xl p-4 sm:p-5">
                <div className="flex items-center gap-1.5 mb-3 text-slate-400 dark:text-[#77869D]">
                  <Eye className="w-3.5 h-3.5" />
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    Live Layout Simulation
                  </span>
                </div>

                {/* Clean White Paper Simulation Card */}
                <div
                  style={{ fontFamily: selectedFont }}
                  className="w-60 h-[340px] bg-white rounded-lg shadow-xl border border-slate-200/90 p-4 flex flex-col justify-between overflow-hidden relative select-none transition-all duration-200"
                >
                  {/* Header Area */}
                  {headerLayout === 'banner' ? (
                    <div
                      className="rounded-t-md p-2.5 text-white -mx-4 -mt-4 mb-2.5"
                      style={{ backgroundColor: selectedColor }}
                    >
                      <div className="h-2.5 bg-white rounded-full w-28" />
                      <div className="h-1 bg-white/70 rounded-full w-20 mt-1.5" />
                    </div>
                  ) : headerLayout === 'center' ? (
                    <div className="text-center pb-2.5 border-b border-slate-200 space-y-1">
                      <div className="h-2.5 bg-slate-900 rounded-full w-28 mx-auto" />
                      <div className="h-1 rounded-full w-20 mx-auto" style={{ backgroundColor: selectedColor }} />
                    </div>
                  ) : (
                    <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
                      <div className="space-y-1">
                        <div className="h-2.5 bg-slate-900 rounded-full w-28" />
                        <div className="h-1 rounded-full w-16" style={{ backgroundColor: selectedColor }} />
                      </div>
                      <div className="flex gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                      </div>
                    </div>
                  )}

                  {/* Body Content */}
                  <div className="flex-1 pt-2 space-y-2.5">
                    {chosenArch.columns === 'two' ? (
                      <div className="grid grid-cols-12 gap-2 h-full">
                        {/* Sidebar Rail */}
                        <div className="col-span-4 bg-slate-50 p-1.5 rounded space-y-2 border-r border-slate-100">
                          <div className="h-1 rounded-full w-10" style={{ backgroundColor: selectedColor }} />
                          <div className="h-0.5 bg-slate-300 rounded-full w-full" />
                          <div className="h-0.5 bg-slate-300 rounded-full w-4/5" />
                          <div className="h-1 rounded-full w-8 mt-2" style={{ backgroundColor: selectedColor }} />
                          <div className="h-0.5 bg-slate-300 rounded-full w-full" />
                        </div>
                        {/* Main Content */}
                        <div className="col-span-8 space-y-2 pl-1">
                          <div className="h-1 bg-slate-800 rounded-full w-20" />
                          <div className="h-0.5 bg-slate-200 rounded-full w-full" />
                          <div className="h-0.5 bg-slate-200 rounded-full w-5/6" />
                          <div className="h-1 bg-slate-800 rounded-full w-16 pt-1" />
                          <div className="h-0.5 bg-slate-200 rounded-full w-full" />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {/* Section 1 */}
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            {sectionHeaderStyle === 'left-accent' && (
                              <span className="w-1 h-2 rounded-xs" style={{ backgroundColor: selectedColor }} />
                            )}
                            <div className="h-1.5 bg-slate-800 rounded-full w-20" />
                          </div>
                          {sectionHeaderStyle === 'bottom-border' && (
                            <div className="h-0.5 w-full rounded-full" style={{ backgroundColor: `${selectedColor}50` }} />
                          )}
                          <div className="h-0.5 bg-slate-200 rounded-full w-full" />
                          <div className="h-0.5 bg-slate-200 rounded-full w-4/5" />
                        </div>

                        {/* Section 2 */}
                        <div className="space-y-1 pt-1">
                          <div className="flex items-center gap-1.5">
                            {sectionHeaderStyle === 'left-accent' && (
                              <span className="w-1 h-2 rounded-xs" style={{ backgroundColor: selectedColor }} />
                            )}
                            <div className="h-1.5 bg-slate-800 rounded-full w-16" />
                          </div>
                          {sectionHeaderStyle === 'bottom-border' && (
                            <div className="h-0.5 w-full rounded-full" style={{ backgroundColor: `${selectedColor}50` }} />
                          )}
                          <div className="h-0.5 bg-slate-200 rounded-full w-full" />
                          <div className="h-0.5 bg-slate-200 rounded-full w-3/4" />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Footer Stats Tag */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[9px] font-mono text-slate-400">
                    <span>{selectedFont}</span>
                    <span className="text-emerald-600 font-bold">100% ATS</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Bottom Actions */}
        <div className="px-6 py-4 border-t border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-[#1B2436]">
          <div className="text-xs text-slate-500 dark:text-[#B4BFD6]">
            {editingTemplate ? 'Editing template configuration' : 'Custom templates are saved to your account'}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-[#B4BFD6] hover:bg-slate-100 dark:hover:bg-[#222E45] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleSave(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-[#303C50] bg-white dark:bg-[#1B2436] hover:bg-slate-50 dark:hover:bg-[#222E45] text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              Save to Templates
            </button>
            <button
              type="button"
              onClick={() => handleSave(true)}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer hover:scale-[1.02] active:scale-95"
            >
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{editingTemplate ? 'Update & Use' : 'Save & Use Template'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
