import React, { useRef, useState, useLayoutEffect } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  Globe,
  Github,
  Linkedin,
  ExternalLink,
  Award,
  Calendar,
  Building,
  GraduationCap,
  Briefcase,
  Code2,
  BookOpen,
  Users,
  BookMarked,
  CheckCircle2,
  FolderGit2,
} from 'lucide-react';
import { useResumeStore } from '../../stores/useResumeStore';
import { DEFAULT_DESIGN, normalizeResumeDesign } from '../../services/resumeService';
import { getPersonalLinkItems, normalizeHref } from '../../utils/resumeLinks';
import { renderFormattedText, getBulletSymbol } from '../../utils/resumeRichText';

/**
 * Maps font family name to CSS font-family string
 */
const getFontFamilyStyle = (fontFamily) => {
  switch (fontFamily) {
    case 'Garamond':
    case 'EB Garamond':
      return "'EB Garamond', 'Garamond', Georgia, serif";
    case 'Roboto':
      return "'Roboto', -apple-system, BlinkMacSystemFont, sans-serif";
    case 'Merriweather':
      return "'Merriweather', Georgia, serif";
    case 'Playfair Display':
      return "'Playfair Display', Georgia, serif";
    case 'JetBrains Mono':
      return "'JetBrains Mono', 'Fira Code', monospace";
    case 'Poppins':
      return "'Poppins', sans-serif";
    case 'Inter':
    default:
      return "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  }
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

const parseDateParts = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const str = dateStr.trim();
  if (!str) return null;
  if (/^(present|current)$/i.test(str)) return { isPresent: true };

  // 4-digit year only: e.g. "2024"
  if (/^\d{4}$/.test(str)) {
    return { year: parseInt(str, 10), month: null };
  }

  // ISO "2024-05" or "2024-05-15"
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})(?:[-/]\d{1,2})?$/);
  if (isoMatch) {
    const year = parseInt(isoMatch[1], 10);
    const month = parseInt(isoMatch[2], 10) - 1;
    return { year, month };
  }

  // "05/2024" or "5/2024"
  const slashMatch = str.match(/^(\d{1,2})[-/](\d{4})$/);
  if (slashMatch) {
    const month = parseInt(slashMatch[1], 10) - 1;
    const year = parseInt(slashMatch[2], 10);
    return { year, month };
  }

  // "May 2024" or "Jan 2024" or "January 2024"
  const nameMatch = str.match(/^([a-zA-Z]+)[,\s]+(\d{4})$/);
  if (nameMatch) {
    const namePart = nameMatch[1].toLowerCase();
    const year = parseInt(nameMatch[2], 10);
    const monthIndex = MONTH_SHORT.findIndex((m) => m.toLowerCase() === namePart.substring(0, 3));
    return { year, month: monthIndex >= 0 ? monthIndex : null };
  }

  return { raw: str };
};

/**
 * Format date display helper
 */
const formatDateDisplay = (dateStr, format = 'MMM YYYY') => {
  if (!dateStr || typeof dateStr !== 'string') return '';
  const parsed = parseDateParts(dateStr);
  if (!parsed) return dateStr;
  if (parsed.isPresent) return 'Present';
  if (parsed.raw) return parsed.raw;

  const { year, month } = parsed;
  if (year && month === null) {
    return String(year);
  }

  if (month !== null && year) {
    const mm = String(month + 1).padStart(2, '0');
    switch (format) {
      case 'MM/YYYY':
        return `${mm}/${year}`;
      case 'MMMM YYYY':
        return `${MONTH_NAMES[month]} ${year}`;
      case 'YYYY':
        return String(year);
      case 'MMM YYYY':
      default:
        return `${MONTH_SHORT[month]} ${year}`;
    }
  }

  return dateStr;
};

export const ResumePreviewDocument = ({
  resume: propResume,
  id = 'resume-preview-document',
  isThumbnail = false,
} = {}) => {
  const storeResume = useResumeStore((state) => state.resume);
  const resume = propResume || storeResume;

  const personal = resume.personal || {};
  const design = normalizeResumeDesign(resume.design);

  const {
    template = 'modern',
    headerLayout = 'left',
    headingStyle = 'underlined',
    entryLayout = 'stacked',
    datePosition = 'right',
    locationPosition = 'right',
    companyPositionOrder = 'position-first',
    sectionDivider = 'solid',
    accentStyle = 'bar',
    sectionSpacing = 16,
    betweenTitlesContent = 10,
    insideContentBlock = 2,
    fontFamily = 'Inter',
    secondaryFont,
    bodyFontSize = 10.5,
    headingFontSize = 13,
    sectionTitleFontSize,
    nameFontSize = 24,
    fontWeight = 'normal',
    headingFontWeight = 'bold',
    primaryHeadingFontWeight,
    bodyFontWeight = 'normal',
    sectionTitleFontWeight = 'bold',
    lineHeight = 1.45,
    textDensity = 'normal',
    allCapsHeadings = false,
    uppercaseHeadings = true,
    accentColor = '#10B981',
    headingColor = '#0F172A',
    textColor = '#334155',
    backgroundColor = '#FFFFFF',
    pageSize = 'a4',
    pageMargins = 16,
    pageMode = 'single',
    dateFormat = 'MMM YYYY',
    underlineLinks = false,
    showContactIcons = true,
    showSectionIcons = false,
    hyperlinkContact = 'default',
    hyperlinkSocial = 'default',
    hyperlinkBody = 'default',
  } = design;

  const candidatePhoto = personal.photo || null;
  const PHOTO_TEMPLATES = [
    'professional', 'prime-ats', 'corporate', 'clear', 'balanced', 'essential',
    'polished', 'vivid', 'calligraphic', 'harmonized', 'defined', 'elegant',
    'bold', 'authority', 'half-tone', 'executive', 'modern', 'creative',
    'pastel', 'visionary', 'color-splash', 'rirekisho'
  ];
  const hasPhotoLayout = PHOTO_TEMPLATES.includes(template);
  const isProfessional = template === 'professional';
  const isBalanced = template === 'balanced';
  const isFullBleedBanner = ['bold', 'clear', 'modern'].includes(template);
  const isJapaneseGrid = template === 'rirekisho' || template === 'shokumukeirekisho';
  const isDefinedCards = template === 'defined';

  const contactItems = [
    personal.email && {
      icon: Mail,
      text: personal.email,
      href: `mailto:${personal.email}`,
    },
    personal.phone && {
      icon: Phone,
      text: personal.phone,
      href: `tel:${personal.phone}`,
    },
    personal.location && {
      icon: MapPin,
      text: personal.location,
    },
    ...getPersonalLinkItems(personal),
  ].filter(Boolean);

  // Resolve heading color if set to match accent
  const isDefaultDarkAccent = !accentColor || accentColor === '#000000' || accentColor === '#0F172A';
  const effectiveAccent = accentColor || '#10B981';
  const resolvedHeadingColor = headingColor === 'accent' ? effectiveAccent : (!isDefaultDarkAccent ? effectiveAccent : (headingColor || '#0F172A'));

  const sectionOrder = resume.sectionOrder || [];
  const visibility = resume.sectionVisibility || {};
  const customSections = resume.customSections || [];

  // Page dimension styles
  const PAGE_DIMENSIONS = {
    a4: { width: 794, height: 1123, printWidth: '210mm', printHeight: '296.5mm' },
    letter: { width: 816, height: 1056, printWidth: '8.5in', printHeight: '10.98in' },
    legal: { width: 816, height: 1344, printWidth: '8.5in', printHeight: '13.98in' },
    executive: { width: 696, height: 1008, printWidth: '7.25in', printHeight: '10.48in' },
  };

  const currentDim = PAGE_DIMENSIONS[pageSize] || PAGE_DIMENSIONS.a4;
  const isLetter = pageSize === 'letter';
  const widthPx = currentDim.width;
  const minHeightPx = currentDim.height;

  // Font styling
  const fontFamilyCss = getFontFamilyStyle(fontFamily);
  const headingFontFamilyCss = secondaryFont ? getFontFamilyStyle(secondaryFont) : fontFamilyCss;

  // Map font weights to numeric
  const mapFontWeightToNumeric = (fw, fallback = 400) => {
    switch (fw) {
      case 'normal':
        return 400;
      case 'medium':
        return 500;
      case 'semibold':
        return 600;
      case 'bold':
        return 700;
      default:
        return fallback;
    }
  };

  const nameWeightNumeric = mapFontWeightToNumeric(primaryHeadingFontWeight || headingFontWeight, 700);
  const headingWeightNumeric = mapFontWeightToNumeric(headingFontWeight, 600);
  const sectionTitleWeightNumeric = mapFontWeightToNumeric(sectionTitleFontWeight || headingFontWeight, 700);
  const bodyWeightNumeric = mapFontWeightToNumeric(bodyFontWeight, 400);

  // Exact values selected by user with density multiplier
  const densityMultiplier = textDensity === 'compact' ? 0.85 : textDensity === 'spacious' ? 1.15 : 1;
  const effectiveMargins = Number(pageMargins) || 16;
  const effectiveSectionGap = Math.round((Number(sectionSpacing) || 16) * densityMultiplier);
  const effectiveLineHeight = Number(lineHeight) || 1.45;
  const effectiveBodyFontSize = Number(bodyFontSize) || 10.5;
  const effectiveHeadingFontSize = Number(headingFontSize) || 13;
  const effectiveSectionTitleFontSize = Number(sectionTitleFontSize || headingFontSize) || 13;
  const effectiveNameFontSize = Number(nameFontSize) || 24;
  const effectiveTitleContentGap = Number(betweenTitlesContent) || 8;
  const effectiveInsideBlockGap = Number(insideContentBlock) || 2;
  const effectiveItemGap =
    effectiveInsideBlockGap <= 1
      ? 'space-y-1'
      : effectiveInsideBlockGap >= 4
        ? 'space-y-4'
        : textDensity === 'compact'
          ? 'space-y-1.5'
          : textDensity === 'spacious'
            ? 'space-y-3.5'
            : 'space-y-2.5';

  // Auto-fit measurement & page calculation (Supports Single-Page Auto-fit & Multi-Page Flow)
  const containerRef = useRef(null);
  const contentRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [pageCount, setPageCount] = useState(1);

  useLayoutEffect(() => {
    const measureAndScale = () => {
      if (!contentRef.current || !containerRef.current) return;
      // Temporarily reset zoom / transform & width so we measure true natural unscaled height
      if ('zoom' in contentRef.current.style) {
        contentRef.current.style.zoom = '1';
      }
      contentRef.current.style.transform = 'none';
      contentRef.current.style.width = '100%';

      const fullBleedGrids = contentRef.current.querySelectorAll('[data-fullbleed-grid]');
      fullBleedGrids.forEach((grid) => {
        grid.style.minHeight = '0px';
      });

      const contentH = contentRef.current.scrollHeight;
      // 1mm = 3.7795px at 96 DPI (skip margin deduction when template is full-bleed zero-padding)
      const paddingVerticalPx = isZeroPadding ? 0 : effectiveMargins * 3.7795 * 2;
      const availableH = minHeightPx - paddingVerticalPx - 8; // safety cushion

      fullBleedGrids.forEach((grid) => {
        grid.style.minHeight = '';
      });

      let computedScale = 1;
      let computedPages = 1;

      if (pageMode === 'single') {
        if (contentH > availableH && availableH > 0) {
          // Clamp so text never shrinks below 0.84 to preserve readability
          computedScale = Math.max(0.84, Math.min(1, Math.floor((availableH / contentH) * 98) / 100));
        }
        computedPages = 1;
      } else {
        // Multi-page flow: compute exact page count at 100% scale or manual page count
        const naturalPages = Math.max(1, Math.ceil((contentH + paddingVerticalPx) / minHeightPx));
        computedPages = Math.max(naturalPages, resume.design?.manualPageCount || 1);
        computedScale = 1;
      }

      setScale(computedScale);
      setPageCount(computedPages);
      containerRef.current.style.setProperty('--resume-scale', computedScale);

      // In Chromium / Blink: setting zoom directly resizes the layout box so print never splits into 2 pages!
      if ('zoom' in contentRef.current.style) {
        contentRef.current.style.zoom = computedScale < 1 ? `${computedScale}` : '1';
        contentRef.current.style.transform = 'none';
        contentRef.current.style.width = '100%';
      } else {
        contentRef.current.style.transform = computedScale < 1 ? `scale(${computedScale})` : 'none';
        contentRef.current.style.transformOrigin = 'top left';
        contentRef.current.style.width = computedScale < 1 ? `${(100 / computedScale).toFixed(3)}%` : '100%';
      }
    };

    measureAndScale();
    const timer1 = setTimeout(measureAndScale, 50);
    const timer2 = setTimeout(measureAndScale, 250);

    let observer = null;
    if (typeof ResizeObserver !== 'undefined' && contentRef.current) {
      observer = new ResizeObserver(() => measureAndScale());
      observer.observe(contentRef.current);
    }

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      if (observer) observer.disconnect();
    };
  }, [
    resume,
    minHeightPx,
    effectiveMargins,
    effectiveSectionGap,
    effectiveLineHeight,
  ]);

  // Section Icon Lookup
  const getSectionIcon = (key) => {
    switch (key) {
      case 'summary':
        return BookOpen;
      case 'education':
        return GraduationCap;
      case 'skills':
        return Code2;
      case 'experience':
        return Briefcase;
      case 'projects':
        return FolderGit2;
      case 'achievements':
        return Award;
      case 'certifications':
        return CheckCircle2;
      case 'courses':
        return BookOpen;
      case 'extracurricular':
        return Users;
      case 'publications':
        return BookMarked;
      case 'languages':
        return Globe;
      default:
        return FolderGit2;
    }
  };

  // Section Heading Component
  const SectionHeading = ({ title, sectionKey }) => {
    const isUppercase = uppercaseHeadings || allCapsHeadings;
    const displayTitle = isUppercase ? title.toUpperCase() : title;
    const IconComponent = getSectionIcon(sectionKey);

    const titleStyle = {
      fontSize: `${effectiveSectionTitleFontSize}px`,
      fontFamily: headingFontFamilyCss,
      fontWeight: sectionTitleWeightNumeric,
    };

    const containerStyle = {
      marginBottom: `${effectiveTitleContentGap}px`,
    };

    // Calligraphic: circled number
    if (template === 'calligraphic') {
      const numMap = { summary: '①', experience: '②', skills: '③', education: '④', projects: '⑤', certifications: '⑥', languages: '⑦', courses: '⑧' };
      const circleNum = numMap[sectionKey] || '•';
      return (
        <div className="flex items-center gap-2 pb-0.5 mb-1.5 border-b border-slate-300" style={containerStyle}>
          <span className="font-serif text-sm font-bold" style={{ color: accentColor || '#1F2937' }}>{circleNum}</span>
          <h2 className="font-serif uppercase tracking-widest font-bold" style={{ ...titleStyle, color: resolvedHeadingColor }}>
            {displayTitle}
          </h2>
        </div>
      );
    }

    // Corporate: wing lines around centered title
    if (template === 'corporate') {
      return (
        <div className="flex items-center justify-center gap-3 pb-0.5 mb-1.5" style={containerStyle}>
          <span className="h-px bg-slate-300 w-10" />
          <h2 className="uppercase tracking-widest text-center font-bold" style={{ ...titleStyle, color: resolvedHeadingColor }}>
            {displayTitle}
          </h2>
          <span className="h-px bg-slate-300 w-10" />
        </div>
      );
    }

    // Industrial: Monospace with square prefix
    if (template === 'industrial') {
      return (
        <div className="flex items-center gap-2 pb-0.5 mb-1.5 border-b-2 border-slate-900 font-mono" style={containerStyle}>
          <span className="text-xs" style={{ color: accentColor || '#000000' }}>■</span>
          <h2 className="uppercase tracking-wider font-mono font-bold" style={{ ...titleStyle, color: resolvedHeadingColor }}>
            {displayTitle}
          </h2>
        </div>
      );
    }

    // Minimalist: Numbered prefix (01, 02)
    if (template === 'minimalist') {
      const idxMap = { summary: '01', experience: '02', education: '03', skills: '04', projects: '05', certifications: '06', languages: '07', courses: '08' };
      return (
        <div className="flex items-center gap-2 pb-0.5 mb-1.5" style={containerStyle}>
          <span className="font-mono text-xs text-slate-400 font-bold">{idxMap[sectionKey] || '00'}</span>
          <h2 className="uppercase tracking-widest font-bold" style={{ ...titleStyle, color: resolvedHeadingColor }}>
            {displayTitle}
          </h2>
        </div>
      );
    }

    // Vivid: Bold black underline
    if (template === 'vivid') {
      return (
        <div className="pb-0.5 mb-1.5 border-b-2 border-black" style={containerStyle}>
          <h2 className="uppercase tracking-wider font-black text-black" style={titleStyle}>
            {displayTitle}
          </h2>
        </div>
      );
    }

    // Traditional: Serif double rule
    if (template === 'traditional') {
      return (
        <div className="pb-1 mb-1.5 border-b-2 border-double border-slate-700 text-center" style={containerStyle}>
          <h2 className="font-serif uppercase tracking-widest font-bold" style={{ ...titleStyle, color: resolvedHeadingColor }}>
            {displayTitle}
          </h2>
        </div>
      );
    }

    // Authority: Double horizontal border
    if (template === 'authority') {
      return (
        <div className="py-1 my-1.5 border-y border-slate-900 text-center font-serif" style={containerStyle}>
          <h2 className="font-serif uppercase tracking-widest font-bold" style={{ ...titleStyle, color: resolvedHeadingColor }}>
            {displayTitle}
          </h2>
        </div>
      );
    }

    // Prime ATS: Royal blue line
    if (template === 'prime-ats') {
      return (
        <div className="pb-0.5 mb-1.5 border-b-2" style={{ ...containerStyle, borderColor: accentColor || '#1D4ED8' }}>
          <h2 className="uppercase tracking-wide font-bold" style={{ ...titleStyle, color: accentColor || '#1D4ED8' }}>
            {displayTitle}
          </h2>
        </div>
      );
    }

    // Simple ATS: Sky blue line
    if (template === 'simple-ats') {
      return (
        <div className="pb-0.5 mb-1.5 border-b" style={{ ...containerStyle, borderColor: accentColor || '#0284C7' }}>
          <h2 className="uppercase tracking-wide font-semibold" style={{ ...titleStyle, color: accentColor || '#0284C7' }}>
            {displayTitle}
          </h2>
        </div>
      );
    }

    // Academic ATS: Navy line with small caps serif
    if (template === 'academic-ats') {
      return (
        <div className="pb-0.5 mb-1.5 border-b-2" style={{ ...containerStyle, borderColor: accentColor || '#1E3A8A' }}>
          <h2 className="font-serif uppercase tracking-widest font-bold" style={{ ...titleStyle, color: accentColor || '#1E3A8A' }}>
            {displayTitle}
          </h2>
        </div>
      );
    }

    // No Nonsense: Dark solid banner bar
    if (template === 'no-nonsense') {
      return (
        <div className="px-2 py-0.5 mb-2 text-white font-bold uppercase tracking-wider" style={{ ...containerStyle, backgroundColor: accentColor || '#0F172A' }}>
          <h2 className="text-white uppercase tracking-wider font-bold" style={{ ...titleStyle, color: '#ffffff' }}>
            {displayTitle}
          </h2>
        </div>
      );
    }

    // Overleaf / Jake's FAANG Template: Crisp full-width underline rule with working color
    if (template === 'overleaf-jakes') {
      return (
        <div
          className="pb-0.5 border-b"
          style={{
            ...containerStyle,
            borderColor: isDefaultDarkAccent ? '#000000' : effectiveAccent,
          }}
        >
          <h2
            className="uppercase tracking-wider"
            style={{
              ...titleStyle,
              color: isDefaultDarkAccent ? '#000000' : effectiveAccent,
            }}
          >
            {displayTitle}
          </h2>
        </div>
      );
    }

    // Terminal Monospace ATS: Code-styled clean CLI prompt
    if (template === 'matrix-terminal') {
      return (
        <div className="flex items-center gap-1.5 pb-0.5 border-b border-slate-300 font-mono" style={containerStyle}>
          <span className="font-bold text-xs" style={{ color: accentColor }}>&gt;</span>
          <h2
            className="uppercase tracking-widest text-slate-900"
            style={titleStyle}
          >
            {displayTitle}
          </h2>
        </div>
      );
    }

    // Harvard Executive: Centered serif heading with deep rule
    if (template === 'harvard-executive') {
      return (
        <div className="pb-0.5 border-b-2 text-center" style={{ ...containerStyle, borderColor: accentColor }}>
          <h2
            className="uppercase tracking-widest"
            style={{ ...titleStyle, color: accentColor }}
          >
            {displayTitle}
          </h2>
        </div>
      );
    }

    // FlowCV Prism: Minimalist dot accent and clean border divider
    if (template === 'flowcv-prism') {
      return (
        <div className="flex items-center gap-2 pb-1 border-b border-slate-200" style={containerStyle}>
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: accentColor }} />
          <h2
            className="tracking-wider uppercase"
            style={{ ...titleStyle, color: resolvedHeadingColor }}
          >
            {displayTitle}
          </h2>
        </div>
      );
    }

    // Novoresume Executive: Bold colored horizontal section accent bar
    if (template === 'novoresume-executive') {
      return (
        <div className="flex items-center gap-2 pb-1 border-b-2" style={{ ...containerStyle, borderColor: accentColor }}>
          <h2
            className="uppercase tracking-wide"
            style={{ ...titleStyle, color: accentColor }}
          >
            {displayTitle}
          </h2>
        </div>
      );
    }

    // ATS-Friendly: respect user-selected headingStyle & showSectionIcons
    if (template === 'ats') {
      const atsColor = isDefaultDarkAccent ? '#000000' : effectiveAccent;
      if (headingStyle === 'left-bar') {
        return (
          <div className="flex items-center gap-2 pb-0.5" style={containerStyle}>
            <span
              className="w-1 self-stretch min-h-[16px] rounded-full"
              style={{ backgroundColor: atsColor }}
            />
            {showSectionIcons && <IconComponent className="w-3.5 h-3.5" style={{ color: atsColor }} />}
            <h2 className="uppercase tracking-wider" style={{ ...titleStyle, color: atsColor }}>
              {displayTitle}
            </h2>
          </div>
        );
      }
      if (headingStyle === 'shaded-pill') {
        return (
          <div
            className="px-2.5 py-1 rounded-md inline-flex items-center gap-1.5"
            style={{ ...containerStyle, backgroundColor: `${atsColor}15`, color: atsColor }}
          >
            {showSectionIcons && <IconComponent className="w-3.5 h-3.5" style={{ color: atsColor }} />}
            <h2 className="uppercase tracking-wider" style={{ ...titleStyle, color: atsColor }}>
              {displayTitle}
            </h2>
          </div>
        );
      }
      if (headingStyle === 'minimal') {
        return (
          <div className="flex items-center gap-1.5" style={containerStyle}>
            {showSectionIcons && <IconComponent className="w-3.5 h-3.5" style={{ color: atsColor }} />}
            <h2 className="uppercase tracking-wider" style={{ ...titleStyle, color: atsColor }}>
              {displayTitle}
            </h2>
          </div>
        );
      }
      return (
        <div
          className="pb-1 border-b flex items-center gap-1.5"
          style={{
            ...containerStyle,
            borderColor: atsColor,
          }}
        >
          {showSectionIcons && <IconComponent className="w-3.5 h-3.5" style={{ color: atsColor }} />}
          <h2
            className="uppercase tracking-wider"
            style={{
              ...titleStyle,
              color: atsColor,
            }}
          >
            {displayTitle}
          </h2>
        </div>
      );
    }

    // Classic template: centered or elegant rule
    if (template === 'classic' || headerLayout === 'center') {
      return (
        <div className="pb-1 border-b-2 border-slate-300 text-center" style={containerStyle}>
          <h2
            className="tracking-widest inline-flex items-center gap-1.5"
            style={{
              ...titleStyle,
              color: resolvedHeadingColor,
              letterSpacing: '0.08em',
            }}
          >
            {showSectionIcons && <IconComponent className="w-3.5 h-3.5" style={{ color: accentColor }} />}
            {displayTitle}
          </h2>
        </div>
      );
    }

    // Right-aligned header layout
    if (headerLayout === 'right') {
      return (
        <div className="pb-1 border-b border-slate-200 text-right" style={containerStyle}>
          <h2
            className="tracking-wider inline-flex items-center gap-1.5"
            style={{
              ...titleStyle,
              color: resolvedHeadingColor,
            }}
          >
            {displayTitle}
            {showSectionIcons && <IconComponent className="w-3.5 h-3.5" style={{ color: accentColor }} />}
          </h2>
        </div>
      );
    }

    // Heading styles
    if (headingStyle === 'shaded-pill') {
      return (
        <div
          className="px-2.5 py-1 rounded-md inline-flex items-center gap-1.5"
          style={{
            ...containerStyle,
            backgroundColor: `${accentColor}15`,
            color: accentColor,
          }}
        >
          {showSectionIcons && <IconComponent className="w-3.5 h-3.5" />}
          <h2
            className="tracking-wider uppercase"
            style={titleStyle}
          >
            {displayTitle}
          </h2>
        </div>
      );
    }

    if (headingStyle === 'left-bar') {
      return (
        <div className="flex items-center gap-2 pb-0.5" style={containerStyle}>
          <span
            className="w-1 self-stretch min-h-[16px] rounded-full"
            style={{ backgroundColor: accentColor }}
          />
          {showSectionIcons && <IconComponent className="w-3.5 h-3.5" style={{ color: accentColor }} />}
          <h2
            className="tracking-wider"
            style={{
              ...titleStyle,
              color: resolvedHeadingColor,
            }}
          >
            {displayTitle}
          </h2>
        </div>
      );
    }

    if (headingStyle === 'minimal') {
      return (
        <div className="flex items-center gap-1.5" style={containerStyle}>
          {showSectionIcons && <IconComponent className="w-3.5 h-3.5" style={{ color: accentColor }} />}
          <h2
            className="tracking-wider"
            style={{
              ...titleStyle,
              color: resolvedHeadingColor,
            }}
          >
            {displayTitle}
          </h2>
        </div>
      );
    }

    // Underlined / Uppercase-bold / Default
    const dividerStyle =
      sectionDivider === 'dashed'
        ? 'border-dashed border-b'
        : sectionDivider === 'dotted'
          ? 'border-dotted border-b'
          : sectionDivider === 'colored'
            ? 'border-b-2'
            : sectionDivider === 'none'
              ? ''
              : 'border-b';

    const dividerBorderColor =
      sectionDivider === 'colored' ? accentColor : '#E2E8F0';

    return (
      <div
        className={`flex items-center gap-2 pb-1 ${dividerStyle}`}
        style={{ ...containerStyle, borderColor: dividerBorderColor }}
      >
        {accentStyle === 'bar' && !showSectionIcons && (
          <span
            className="w-1 h-3.5 rounded-full flex-shrink-0"
            style={{ backgroundColor: accentColor }}
          />
        )}
        {accentStyle === 'dot' && !showSectionIcons && (
          <span
            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
            style={{ backgroundColor: accentColor }}
          />
        )}
        {showSectionIcons && (
          <IconComponent className="w-3.5 h-3.5 flex-shrink-0" style={{ color: accentColor }} />
        )}
        <h2
          className="tracking-wider"
          style={{
            ...titleStyle,
            color: resolvedHeadingColor,
          }}
        >
          {displayTitle}
        </h2>
      </div>
    );
  };

  // Header Component
  const renderHeader = () => {
    const isClassic = template === 'classic' || headerLayout === 'classic';
    const isCenter = headerLayout === 'center' || isClassic;
    const isRight = headerLayout === 'right';
    const isSplit = headerLayout === 'split' && template !== 'ats' && !isCenter && !isRight;
    const isBadge = headerLayout === 'badge';
    const isBanner = headerLayout === 'banner';

    const linkStyle = underlineLinks || hyperlinkContact === 'underlined' ? 'underline' : 'no-underline';
    const contactLinkColor =
      hyperlinkContact === 'accent'
        ? accentColor
        : hyperlinkContact === 'muted'
          ? (textColor || '#334155')
          : undefined;
    const getItemLinkStyle = (item) => {
      const mode = item?.isSocial ? hyperlinkSocial : hyperlinkContact;
      const isUnderlined = Boolean(underlineLinks || mode === 'underlined');
      const color =
        mode === 'accent'
          ? accentColor
          : mode === 'muted'
            ? (textColor || '#334155')
            : (item?.isSocial ? contactLinkColor : contactLinkColor);
      return {
        textDecoration: isUnderlined ? 'underline' : 'none',
        color: color || textColor,
      };
    };

    const headerAlignClass = isCenter ? 'text-center' : isRight ? 'text-right' : 'text-left';
    const headerFlexJustify = isCenter ? 'justify-center' : isRight ? 'justify-end' : isSplit ? 'justify-between' : 'justify-start';

    // Bold Template Header: Charcoal/Black full-width banner with centered photo
    if (template === 'bold') {
      return (
        <div
          data-header="candidate"
          className="resume-candidate-header p-5 mb-4 text-white text-center"
          style={{ backgroundColor: accentColor || '#111827' }}
        >
          {candidatePhoto && (
            <div className="flex justify-center mb-2.5">
              <img
                src={candidatePhoto}
                alt={personal.fullName}
                className="w-16 h-16 rounded-full object-cover ring-2 ring-white/80 shadow-md"
              />
            </div>
          )}
          <h1
            className="tracking-tight text-white leading-tight font-bold"
            style={{ fontSize: `${effectiveNameFontSize}px`, fontFamily: headingFontFamilyCss }}
          >
            {personal.fullName || ''}
          </h1>
          {personal.headline && (
            <p className="mt-1 text-white/80 text-xs tracking-wider uppercase font-medium">
              {personal.headline}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-2 text-white/80 text-[10px]">
            {contactItems.map((item, idx) => (
              <span key={idx} className="inline-flex items-center gap-1">
                {idx > 0 && <span className="text-white/40">•</span>}
                <span>{item.text}</span>
              </span>
            ))}
          </div>
        </div>
      );
    }

    // Clear Template Header: Full-width mint/teal banner with photo on left
    if (template === 'clear') {
      return (
        <div
          data-header="candidate"
          className="resume-candidate-header p-5 mb-4"
          style={{ backgroundColor: accentColor || '#10B981', color: '#ffffff' }}
        >
          <div className="flex items-center gap-4">
            {candidatePhoto && (
              <img
                src={candidatePhoto}
                alt={personal.fullName}
                className="w-16 h-16 rounded-xl object-cover ring-2 ring-white/60 shadow-md shrink-0"
              />
            )}
            <div>
              <h1
                className="text-white tracking-tight font-bold leading-tight"
                style={{ fontSize: `${effectiveNameFontSize}px`, fontFamily: headingFontFamilyCss }}
              >
                {personal.fullName || ''}
              </h1>
              {personal.headline && (
                <p className="text-white/90 text-xs font-medium mt-0.5">
                  {personal.headline}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-white/80 text-[10px]">
                {contactItems.map((item, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1">
                    {idx > 0 && <span className="text-white/40">•</span>}
                    <span>{item.text}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Modern Template Header: Deep crimson red banner with candidate photo
    if (template === 'modern') {
      return (
        <div
          data-header="candidate"
          className="resume-candidate-header p-5 mb-4"
          style={{ backgroundColor: accentColor || '#BE123C', color: '#ffffff' }}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {candidatePhoto && (
                <img
                  src={candidatePhoto}
                  alt={personal.fullName}
                  className="w-14 h-14 rounded-full object-cover ring-2 ring-white/60 shadow-md shrink-0"
                />
              )}
              <div>
                <h1
                  className="text-white tracking-tight font-bold leading-tight"
                  style={{ fontSize: `${effectiveNameFontSize}px`, fontFamily: headingFontFamilyCss }}
                >
                  {personal.fullName || ''}
                </h1>
                {personal.headline && (
                  <p className="text-white/90 text-xs font-medium mt-0.5">
                    {personal.headline}
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-white/80 text-[10px] justify-end">
              {contactItems.map((item, idx) => (
                <span key={idx} className="inline-flex items-center gap-1">
                  {idx > 0 && <span className="text-white/40">•</span>}
                  <span>{item.text}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // Corporate Template Header: Centered photo and serif name
    if (template === 'corporate') {
      return (
        <div data-header="candidate" className="resume-candidate-header pb-3 mb-3 border-b border-slate-200 text-center">
          {candidatePhoto && (
            <div className="flex justify-center mb-2.5">
              <img
                src={candidatePhoto}
                alt={personal.fullName}
                className="w-16 h-16 rounded-full object-cover ring-2 ring-slate-300 shadow-sm"
              />
            </div>
          )}
          <h1
            className="font-serif tracking-normal text-slate-900 leading-tight font-bold"
            style={{ fontSize: `${effectiveNameFontSize}px` }}
          >
            {personal.fullName || ''}
          </h1>
          {personal.headline && (
            <p className="mt-0.5 text-slate-500 italic text-xs">
              {personal.headline}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-1.5 text-slate-600 text-[10px]">
            {contactItems.map((item, idx) => (
              <span key={idx} className="inline-flex items-center gap-1">
                {idx > 0 && <span className="text-slate-300">•</span>}
                <span>{item.text}</span>
              </span>
            ))}
          </div>
        </div>
      );
    }

    // Prime ATS: Royal blue line + top-right photo
    if (template === 'prime-ats') {
      return (
        <div data-header="candidate" className="resume-candidate-header pb-3 mb-3 border-b-2" style={{ borderColor: accentColor || '#1D4ED8' }}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1
                className="font-bold tracking-tight leading-tight uppercase"
                style={{ fontSize: `${effectiveNameFontSize}px`, color: accentColor || '#1D4ED8', fontFamily: headingFontFamilyCss }}
              >
                {personal.fullName || ''}
              </h1>
              {personal.headline && (
                <p className="mt-0.5 font-semibold text-slate-700 uppercase tracking-wider text-xs">
                  {personal.headline}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-slate-600 text-[10px]">
                {contactItems.map((item, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1">
                    {idx > 0 && <span className="text-slate-300">•</span>}
                    <span>{item.text}</span>
                  </span>
                ))}
              </div>
            </div>
            {candidatePhoto && (
              <img
                src={candidatePhoto}
                alt={personal.fullName}
                className="w-16 h-20 rounded-sm object-cover border border-slate-300 shadow-xs shrink-0"
              />
            )}
          </div>
        </div>
      );
    }

    // Header ATS: Sage-green rounded background header card
    if (template === 'header-ats') {
      return (
        <div
          data-header="candidate"
          className="resume-candidate-header p-4 rounded-xl mb-4"
          style={{ backgroundColor: `${accentColor || '#10B981'}15`, border: `1px solid ${accentColor || '#10B981'}30` }}
        >
          <h1
            className="font-bold tracking-tight leading-tight"
            style={{ fontSize: `${effectiveNameFontSize}px`, color: accentColor || '#10B981', fontFamily: headingFontFamilyCss }}
          >
            {personal.fullName || ''}
          </h1>
          {personal.headline && (
            <p className="mt-0.5 text-slate-700 text-xs font-medium">
              {personal.headline}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-slate-600 text-[10px]">
            {contactItems.map((item, idx) => (
              <span key={idx} className="inline-flex items-center gap-1">
                {idx > 0 && <span className="text-slate-300">•</span>}
                <span>{item.text}</span>
              </span>
            ))}
          </div>
        </div>
      );
    }

    // Vivid: Yellow/gold top header block with photo on left
    if (template === 'vivid') {
      return (
        <div
          data-header="candidate"
          className="resume-candidate-header p-4 mb-3 border-b-4 border-black"
          style={{ backgroundColor: accentColor || '#EAB308' }}
        >
          <div className="flex items-center gap-4">
            {candidatePhoto && (
              <img
                src={candidatePhoto}
                alt={personal.fullName}
                className="w-16 h-16 rounded-md object-cover border-2 border-black shadow-xs shrink-0"
              />
            )}
            <div>
              <h1
                className="font-black tracking-tight leading-none text-black uppercase"
                style={{ fontSize: `${effectiveNameFontSize + 2}px` }}
              >
                {personal.fullName || ''}
              </h1>
              {personal.headline && (
                <p className="mt-1 font-bold text-black text-xs tracking-wider uppercase">
                  {personal.headline}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-black font-semibold text-[10px]">
                {contactItems.map((item, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1">
                    {idx > 0 && <span>•</span>}
                    <span>{item.text}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Creative: Organic cobalt accent + rounded photo
    if (template === 'creative') {
      return (
        <div data-header="candidate" className="resume-candidate-header pb-3 mb-3 border-b-2 relative overflow-hidden" style={{ borderColor: accentColor || '#2563EB' }}>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1
                className="font-extrabold tracking-tight leading-tight uppercase"
                style={{ fontSize: `${effectiveNameFontSize + 2}px`, color: accentColor || '#2563EB' }}
              >
                {personal.fullName || ''}
              </h1>
              {personal.headline && (
                <p className="mt-0.5 text-slate-700 font-bold text-xs tracking-wide">
                  {personal.headline}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-slate-600 text-[10px]">
                {contactItems.map((item, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1">
                    {idx > 0 && <span className="text-slate-300">•</span>}
                    <span>{item.text}</span>
                  </span>
                ))}
              </div>
            </div>
            {candidatePhoto && (
              <img
                src={candidatePhoto}
                alt={personal.fullName}
                className="w-16 h-20 rounded-2xl object-cover ring-2 shadow-sm shrink-0"
                style={{ ringColor: accentColor || '#2563EB' }}
              />
            )}
          </div>
        </div>
      );
    }

    // Color Splash: Artistic organic colors + photo
    if (template === 'color-splash') {
      return (
        <div data-header="candidate" className="resume-candidate-header p-4 mb-3 rounded-2xl bg-gradient-to-r from-pink-50 via-teal-50 to-amber-50 border border-pink-200/60 shadow-2xs">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1
                className="font-black tracking-tight leading-tight uppercase text-slate-900"
                style={{ fontSize: `${effectiveNameFontSize + 2}px` }}
              >
                {personal.fullName || ''}
              </h1>
              {personal.headline && (
                <p className="mt-0.5 text-pink-600 font-bold text-xs tracking-wider uppercase">
                  {personal.headline}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-slate-600 text-[10px]">
                {contactItems.map((item, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1">
                    {idx > 0 && <span className="text-slate-300">•</span>}
                    <span>{item.text}</span>
                  </span>
                ))}
              </div>
            </div>
            {candidatePhoto && (
              <img
                src={candidatePhoto}
                alt={personal.fullName}
                className="w-16 h-16 rounded-2xl object-cover ring-2 ring-pink-400 shadow-sm shrink-0"
              />
            )}
          </div>
        </div>
      );
    }

    // Visionary: Terracotta curves + photo
    if (template === 'visionary') {
      return (
        <div data-header="candidate" className="resume-candidate-header p-4 mb-3 rounded-2xl bg-amber-50/70 border border-amber-200/70 text-center">
          {candidatePhoto && (
            <div className="flex justify-center mb-2">
              <img
                src={candidatePhoto}
                alt={personal.fullName}
                className="w-16 h-16 rounded-full object-cover ring-2 ring-amber-400 shadow-sm"
              />
            </div>
          )}
          <h1
            className="font-bold tracking-tight leading-tight uppercase"
            style={{ fontSize: `${effectiveNameFontSize}px`, color: accentColor || '#D97706' }}
          >
            {personal.fullName || ''}
          </h1>
          {personal.headline && (
            <p className="mt-0.5 text-amber-800 font-medium text-xs">
              {personal.headline}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-1.5 text-slate-600 text-[10px]">
            {contactItems.map((item, idx) => (
              <span key={idx} className="inline-flex items-center gap-1">
                {idx > 0 && <span className="text-slate-300">•</span>}
                <span>{item.text}</span>
              </span>
            ))}
          </div>
        </div>
      );
    }

    // Pastel: Soft lavender header card
    if (template === 'pastel') {
      return (
        <div data-header="candidate" className="resume-candidate-header p-4 mb-3 rounded-2xl bg-indigo-50/80 border border-indigo-200/60">
          <div className="flex items-center gap-4">
            {candidatePhoto && (
              <img
                src={candidatePhoto}
                alt={personal.fullName}
                className="w-14 h-14 rounded-full object-cover ring-2 ring-indigo-400 shadow-xs shrink-0"
              />
            )}
            <div>
              <h1
                className="font-bold tracking-tight leading-tight"
                style={{ fontSize: `${effectiveNameFontSize}px`, color: accentColor || '#4F46E5' }}
              >
                {personal.fullName || ''}
              </h1>
              {personal.headline && (
                <p className="mt-0.5 text-indigo-700 font-medium text-xs">
                  {personal.headline}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-slate-600 text-[10px]">
                {contactItems.map((item, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1">
                    {idx > 0 && <span className="text-slate-300">•</span>}
                    <span>{item.text}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Industrial: Monospace boxed title
    if (template === 'industrial') {
      return (
        <div data-header="candidate" className="resume-candidate-header p-4 mb-3 border-2 border-slate-900 font-mono text-center">
          <h1
            className="font-mono font-bold tracking-widest text-slate-900 leading-tight uppercase"
            style={{ fontSize: `${effectiveNameFontSize}px` }}
          >
            {personal.fullName || ''}
          </h1>
          {personal.headline && (
            <p className="mt-1 font-mono text-slate-600 text-xs tracking-wider uppercase">
              // {personal.headline}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-2 text-slate-700 font-mono text-[10px]">
            {contactItems.map((item, idx) => (
              <span key={idx} className="inline-flex items-center gap-1">
                {idx > 0 && <span className="text-slate-400">|</span>}
                <span>{item.text}</span>
              </span>
            ))}
          </div>
        </div>
      );
    }

    // Minimalist: Greeting banner
    if (template === 'minimalist') {
      return (
        <div data-header="candidate" className="resume-candidate-header pb-4 mb-3 border-b border-slate-200">
          <p className="text-slate-500 font-normal text-xs mb-1">
            Hello! My name is <strong className="text-slate-900">{personal.fullName || ''}</strong>{personal.headline ? `, I am a ${personal.headline}` : ''} and this is my resume.
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-2 text-slate-600 text-[10px]">
            {contactItems.map((item, idx) => (
              <span key={idx} className="inline-flex items-center gap-1">
                {idx > 0 && <span className="text-slate-300">•</span>}
                <span>{item.text}</span>
              </span>
            ))}
          </div>
        </div>
      );
    }

    // Authority: Editorial serif magazine title + photo
    if (template === 'authority') {
      return (
        <div data-header="candidate" className="resume-candidate-header pb-3 mb-3 border-b-2 border-slate-900">
          <div className="flex items-center gap-4">
            {candidatePhoto && (
              <img
                src={candidatePhoto}
                alt={personal.fullName}
                className="w-16 h-16 rounded-full object-cover ring-2 ring-slate-900 shadow-xs shrink-0"
              />
            )}
            <div>
              <h1
                className="font-serif font-black tracking-widest text-slate-900 leading-none uppercase"
                style={{ fontSize: `${effectiveNameFontSize + 4}px` }}
              >
                {personal.fullName || ''}
              </h1>
              {personal.headline && (
                <p className="mt-1 font-serif text-slate-600 italic text-xs tracking-wider">
                  {personal.headline}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-slate-600 text-[10px]">
                {contactItems.map((item, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1">
                    {idx > 0 && <span className="text-slate-300">•</span>}
                    <span>{item.text}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Calligraphic: Serif title + top right photo
    if (template === 'calligraphic') {
      return (
        <div data-header="candidate" className="resume-candidate-header pb-3 mb-3 border-b border-slate-300">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1
                className="font-serif tracking-normal text-slate-900 leading-tight uppercase font-bold"
                style={{ fontSize: `${effectiveNameFontSize + 2}px` }}
              >
                {personal.fullName || ''}
              </h1>
              {personal.headline && (
                <p className="mt-0.5 text-slate-600 font-serif italic text-xs">
                  {personal.headline}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 mt-2 text-slate-600 font-serif text-[10px]">
                {contactItems.map((item, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1">
                    {idx > 0 && <span className="text-slate-300">•</span>}
                    <span>{item.text}</span>
                  </span>
                ))}
              </div>
            </div>
            {candidatePhoto && (
              <img
                src={candidatePhoto}
                alt={personal.fullName}
                className="w-16 h-20 rounded-sm object-cover border border-slate-300 shadow-xs shrink-0"
              />
            )}
          </div>
        </div>
      );
    }

    // Half Tone: Warm sand header with photo
    if (template === 'half-tone') {
      return (
        <div data-header="candidate" className="resume-candidate-header p-4 mb-3 rounded-xl bg-amber-50/60 border border-amber-200/50">
          <div className="flex items-center gap-4">
            {candidatePhoto && (
              <img
                src={candidatePhoto}
                alt={personal.fullName}
                className="w-14 h-14 rounded-full object-cover ring-2 ring-amber-300 shadow-xs shrink-0"
              />
            )}
            <div>
              <h1
                className="font-serif font-bold tracking-tight text-slate-900 leading-tight"
                style={{ fontSize: `${effectiveNameFontSize}px` }}
              >
                {personal.fullName || ''}
              </h1>
              {personal.headline && (
                <p className="mt-0.5 text-amber-900 font-serif text-xs">
                  {personal.headline}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-slate-600 text-[10px]">
                {contactItems.map((item, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1">
                    {idx > 0 && <span className="text-slate-300">•</span>}
                    <span>{item.text}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Executive: Bold name on left, photo on right
    if (template === 'executive') {
      return (
        <div data-header="candidate" className="resume-candidate-header pb-3 mb-3 border-b-2 border-slate-900">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1
                className="font-black tracking-tight text-slate-900 leading-none uppercase"
                style={{ fontSize: `${effectiveNameFontSize + 2}px`, fontFamily: headingFontFamilyCss }}
              >
                {personal.fullName || ''}
              </h1>
              {personal.headline && (
                <p className="mt-1 font-bold text-slate-700 uppercase tracking-wider text-xs">
                  {personal.headline}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 mt-2 text-slate-600 text-[10px]">
                {contactItems.map((item, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1">
                    {idx > 0 && <span className="text-slate-300">•</span>}
                    <span>{item.text}</span>
                  </span>
                ))}
              </div>
            </div>
            {candidatePhoto && (
              <img
                src={candidatePhoto}
                alt={personal.fullName}
                className="w-16 h-20 rounded-md object-cover border-2 border-slate-900 shadow-sm shrink-0"
              />
            )}
          </div>
        </div>
      );
    }

    // Clean: Huge stacked name
    if (template === 'clean') {
      const nameParts = (personal.fullName || 'Arthur Sherman').split(' ');
      const firstName = nameParts[0] || 'Arthur';
      const lastName = nameParts.slice(1).join(' ') || 'Sherman';
      return (
        <div data-header="candidate" className="resume-candidate-header pb-3 mb-3 border-b-2 border-slate-900">
          <h1 className="font-black tracking-tight leading-none uppercase text-slate-900" style={{ fontSize: `${effectiveNameFontSize + 6}px` }}>
            <div>{firstName}</div>
            <div>{lastName}</div>
          </h1>
          {personal.headline && (
            <p className="mt-1 font-semibold text-slate-600 uppercase tracking-widest text-xs">
              {personal.headline}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 mt-2 text-slate-600 text-[10px]">
            {contactItems.map((item, idx) => (
              <span key={idx} className="inline-flex items-center gap-1">
                {idx > 0 && <span className="text-slate-300">•</span>}
                <span>{item.text}</span>
              </span>
            ))}
          </div>
        </div>
      );
    }

    // Traditional: Centered serif with double rule
    if (template === 'traditional') {
      return (
        <div data-header="candidate" className="resume-candidate-header pb-3 mb-3 border-b-2 border-double border-slate-700 text-center font-serif">
          <h1
            className="font-serif font-bold tracking-normal text-slate-900 leading-tight uppercase"
            style={{ fontSize: `${effectiveNameFontSize + 2}px` }}
          >
            {personal.fullName || 'Tiffany Giroux'}
          </h1>
          {personal.headline && (
            <p className="mt-0.5 font-serif text-slate-600 italic text-xs">
              {personal.headline}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-2 font-serif text-slate-600 text-[10px]">
            {contactItems.map((item, idx) => (
              <span key={idx} className="inline-flex items-center gap-1">
                {idx > 0 && <span className="text-slate-400">|</span>}
                <span>{item.text}</span>
              </span>
            ))}
          </div>
        </div>
      );
    }

    // 1. Top Solid Banner Header (Sydney, Vancouver, Rio, Auckland, Barcelona)
    if (isBanner) {
      return (
        <div
          data-header="candidate"
          className={`resume-candidate-header rounded-xl p-4 sm:p-5 mb-4 text-white shadow-xs ${headerAlignClass}`}
          style={{ backgroundColor: accentColor }}
        >
          <div className={`flex flex-col sm:flex-row ${isCenter ? 'sm:items-center sm:justify-center' : isRight ? 'sm:items-end sm:justify-end' : 'sm:items-center sm:justify-between'} gap-3`}>
            <div>
              <h1
                className="tracking-tight leading-tight text-white"
                style={{
                  fontSize: `${effectiveNameFontSize}px`,
                  fontFamily: headingFontFamilyCss,
                  fontWeight: nameWeightNumeric,
                }}
              >
                {personal.fullName || ''}
              </h1>
              {personal.headline && (
                <p
                  className="mt-0.5 text-white/90"
                  style={{
                    fontSize: `${Math.max(10, effectiveBodyFontSize + 1)}px`,
                    fontFamily: headingFontFamilyCss,
                    fontWeight: Math.min(nameWeightNumeric, 600),
                  }}
                >
                  {personal.headline}
                </p>
              )}
            </div>

            {/* Contact Details */}
            <div
              className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-white/90 ${headerFlexJustify}`}
              style={{
                fontSize: `${Math.max(9, effectiveBodyFontSize - 0.5)}px`,
                fontFamily: fontFamilyCss,
                fontWeight: bodyWeightNumeric,
              }}
            >
              {contactItems.map((item, idx) => (
                <span key={idx} className="inline-flex items-center gap-1">
                  {showContactIcons && item.icon && (
                    <item.icon className="w-3 h-3 flex-shrink-0 text-white" />
                  )}
                  {item.href ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:underline text-white font-medium"
                      style={{ textDecoration: getItemLinkStyle(item).textDecoration }}
                    >
                      {item.text}
                    </a>
                  ) : (
                    <span>{item.text}</span>
                  )}
                </span>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // 2. Overleaf / Jake's FAANG Template: Centered or Aligned header with pipe separators
    if (template === 'overleaf-jakes') {
      return (
        <div
          data-header="candidate"
          className={`resume-candidate-header pb-2.5 mb-2.5 border-b ${headerAlignClass}`}
          style={{ borderColor: isDefaultDarkAccent ? '#000000' : effectiveAccent }}
        >
          <h1
            className="tracking-tight"
            style={{
              fontSize: `${effectiveNameFontSize}px`,
              fontFamily: headingFontFamilyCss,
              fontWeight: nameWeightNumeric,
              color: isDefaultDarkAccent ? '#000000' : effectiveAccent,
            }}
          >
            {personal.fullName || ''}
          </h1>
          {personal.headline && (
            <p
              className="mt-0.5 text-slate-700"
              style={{
                fontSize: `${Math.max(10, effectiveBodyFontSize + 1)}px`,
                fontFamily: headingFontFamilyCss,
                fontWeight: Math.min(nameWeightNumeric, 600),
              }}
            >
              {personal.headline}
            </p>
          )}
          <div
            className={`flex flex-wrap items-center gap-x-2 mt-1 text-slate-800 ${headerFlexJustify}`}
            style={{
              fontSize: `${Math.max(9, effectiveBodyFontSize - 0.5)}px`,
              fontFamily: fontFamilyCss,
              fontWeight: bodyWeightNumeric,
            }}
          >
            {contactItems.map((item, idx) => (
              <span key={idx} className="inline-flex items-center">
                {idx > 0 && <span className="text-slate-400 select-none mr-2">|</span>}
                {showContactIcons && item.icon && (
                  <item.icon className="w-3 h-3 flex-shrink-0 mr-1 text-slate-700" />
                )}
                {item.href ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className={`hover:underline font-medium ${linkStyle}`}
                    style={{ color: contactLinkColor || '#0f172a' }}
                  >
                    {item.text}
                  </a>
                ) : (
                  <span>{item.text}</span>
                )}
              </span>
            ))}
          </div>
        </div>
      );
    }

    // Terminal Monospace ATS Header
    if (template === 'matrix-terminal') {
      return (
        <div data-header="candidate" className={`resume-candidate-header font-mono pb-2 mb-2 border-b border-slate-300 ${headerAlignClass}`}>
          <div className={`flex items-center gap-2 ${isCenter ? 'justify-center' : isRight ? 'justify-end' : 'justify-start'}`}>
            <span className="font-bold text-sm" style={{ color: accentColor }}>&gt;</span>
            <h1
              className="tracking-tight text-slate-900"
              style={{
                fontSize: `${effectiveNameFontSize}px`,
                fontFamily: headingFontFamilyCss,
                fontWeight: nameWeightNumeric,
              }}
            >
              {personal.fullName || ''}
            </h1>
          </div>
          {personal.headline && (
            <p
              className={`font-medium text-slate-600 mt-0.5 ${isCenter ? '' : isRight ? 'pr-4' : 'pl-4'}`}
              style={{
                fontSize: `${Math.max(10, effectiveBodyFontSize + 1)}px`,
              }}
            >
              // {personal.headline}
            </p>
          )}
          <div
            className={`flex flex-wrap items-center gap-x-3 mt-1.5 text-slate-700 ${headerFlexJustify} ${isCenter ? '' : isRight ? 'pr-4' : 'pl-4'}`}
            style={{
              fontSize: `${Math.max(9, effectiveBodyFontSize - 0.5)}px`,
            }}
          >
            {contactItems.map((item, idx) => (
              <span key={idx} className="inline-flex items-center gap-1">
                {idx > 0 && <span className="text-slate-300 select-none mr-1">•</span>}
                {showContactIcons && item.icon && (
                  <item.icon className="w-3 h-3 flex-shrink-0" style={{ color: accentColor }} />
                )}
                {item.href ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className={`hover:underline ${linkStyle}`}
                    style={{ color: contactLinkColor || '#1e293b' }}
                  >
                    {item.text}
                  </a>
                ) : (
                  <span>{item.text}</span>
                )}
              </span>
            ))}
          </div>
        </div>
      );
    }

    // Harvard Executive Header
    if (template === 'harvard-executive') {
      return (
        <div data-header="candidate" className={`resume-candidate-header pb-2.5 mb-2.5 border-b-2 ${headerAlignClass}`} style={{ borderColor: accentColor }}>
          <h1
            className="tracking-normal uppercase"
            style={{
              fontSize: `${effectiveNameFontSize}px`,
              fontFamily: headingFontFamilyCss,
              fontWeight: nameWeightNumeric,
              color: accentColor,
            }}
          >
            {personal.fullName || ''}
          </h1>
          {personal.headline && (
            <p
              className="italic text-slate-700 mt-0.5"
              style={{
                fontSize: `${Math.max(10, effectiveBodyFontSize + 1)}px`,
                fontFamily: headingFontFamilyCss,
                fontWeight: Math.min(nameWeightNumeric, 600),
              }}
            >
              {personal.headline}
            </p>
          )}
          <div
            className={`flex flex-wrap items-center gap-x-2 mt-1 text-slate-700 ${headerFlexJustify}`}
            style={{
              fontSize: `${Math.max(9, effectiveBodyFontSize - 0.5)}px`,
              fontFamily: fontFamilyCss,
              fontWeight: bodyWeightNumeric,
            }}
          >
            {contactItems.map((item, idx) => (
              <span key={idx} className="inline-flex items-center">
                {idx > 0 && <span className="text-slate-400 select-none mx-1.5">•</span>}
                {showContactIcons && item.icon && (
                  <item.icon className="w-3 h-3 flex-shrink-0 mr-1" style={{ color: accentColor }} />
                )}
                {item.href ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className={`hover:underline ${linkStyle}`}
                    style={{ color: contactLinkColor || '#334155' }}
                  >
                    {item.text}
                  </a>
                ) : (
                  <span>{item.text}</span>
                )}
              </span>
            ))}
          </div>
        </div>
      );
    }

    // 3. FlowCV Prism: Floating pill badges & dual-tone branding
    if (template === 'flowcv-prism') {
      return (
        <div
          data-header="candidate"
          className={`resume-candidate-header pb-3 mb-3 border-b-2 ${headerAlignClass}`}
          style={{ borderColor: `${accentColor}30` }}
        >
          <div className={`flex flex-col sm:flex-row ${isCenter ? 'sm:items-center sm:justify-center' : isRight ? 'sm:items-end sm:justify-end' : 'sm:items-end sm:justify-between'} gap-3`}>
            <div>
              <h1
                className="tracking-tight"
                style={{
                  fontSize: `${effectiveNameFontSize}px`,
                  fontFamily: headingFontFamilyCss,
                  fontWeight: nameWeightNumeric,
                  color: resolvedHeadingColor,
                }}
              >
                {personal.fullName || ''}
              </h1>
              {personal.headline && (
                <div
                  className="inline-block px-2.5 py-0.5 rounded-full font-bold mt-1"
                  style={{
                    fontSize: `${Math.max(9.5, effectiveBodyFontSize)}px`,
                    backgroundColor: `${accentColor}18`,
                    color: accentColor,
                  }}
                >
                  {personal.headline}
                </div>
              )}
            </div>
            <div
              className={`flex flex-wrap items-center gap-1.5 ${headerFlexJustify}`}
              style={{
                fontSize: `${Math.max(9, effectiveBodyFontSize - 0.5)}px`,
                fontFamily: fontFamilyCss,
                fontWeight: bodyWeightNumeric,
              }}
            >
              {contactItems.map((item, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 font-medium text-slate-700 shadow-2xs"
                >
                  {showContactIcons && item.icon && <item.icon className="w-3 h-3 flex-shrink-0" style={{ color: accentColor }} />}
                  {item.href ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                      className={`hover:underline ${linkStyle}`}
                      style={{ color: contactLinkColor || undefined }}
                    >
                      {item.text}
                    </a>
                  ) : (
                    <span>{item.text}</span>
                  )}
                </span>
              ))}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        data-header="candidate"
        className={`resume-candidate-header pb-3 mb-3 border-b ${headerAlignClass} ${isClassic ? 'border-slate-300' : 'border-slate-200'
          } ${isBadge ? 'p-3 rounded-lg border' : ''}`}
        style={{
          borderColor: template === 'ats' ? (isDefaultDarkAccent ? '#000000' : effectiveAccent) : isBadge ? `${accentColor}30` : undefined,
          backgroundColor: isBadge ? `${accentColor}08` : undefined,
        }}
      >
        <div className={isSplit ? 'flex items-start justify-between gap-4' : candidatePhoto && !isCenter && !isRight ? 'flex items-start gap-4' : ''}>
          {candidatePhoto && (
            <div className={isCenter ? 'flex justify-center mb-2' : isRight ? 'flex justify-end mb-2' : 'shrink-0'}>
              <img
                src={candidatePhoto}
                alt={personal.fullName || 'Profile'}
                className="w-16 h-16 rounded-md object-cover border border-slate-200 shadow-xs"
              />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1
              className="tracking-tight leading-tight"
              style={{
                fontSize: `${effectiveNameFontSize}px`,
                fontFamily: headingFontFamilyCss,
                fontWeight: nameWeightNumeric,
                color: ['ats', 'precision-ats', 'classic', 'corporate-berlin', 'moscow'].includes(template)
                  ? (isDefaultDarkAccent ? '#000000' : effectiveAccent)
                  : resolvedHeadingColor,
              }}
            >
              {personal.fullName || ''}
            </h1>

            {personal.headline && (
              <p
                className="mt-1 tracking-tight"
                style={{
                  fontSize: `${Math.max(10, effectiveBodyFontSize + 1)}px`,
                  fontFamily: headingFontFamilyCss,
                  fontWeight: Math.min(nameWeightNumeric, 600),
                  color: template === 'ats' ? '#333333' : resolvedHeadingColor,
                }}
              >
                {personal.headline}
              </p>
            )}
          </div>

          {/* Contact Details */}
          <div
            className={`flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 ${headerFlexJustify}`}
            style={{
              fontSize: `${Math.max(9, effectiveBodyFontSize - 0.5)}px`,
              color: textColor,
              fontFamily: fontFamilyCss,
              fontWeight: bodyWeightNumeric,
            }}
          >
            {contactItems.map((item, idx) => (
              <span key={idx} className="inline-flex items-center gap-1">
                {showContactIcons && item.icon && (
                  <item.icon
                    className="w-3 h-3 flex-shrink-0"
                    style={{ color: template === 'ats' ? '#555555' : accentColor }}
                  />
                )}
                {item.href ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:opacity-80"
                    style={getItemLinkStyle(item)}
                  >
                    {item.text}
                  </a>
                ) : (
                  <span>{item.text}</span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // Section Renderers
  const renderSummary = () => {
    if (!visibility.summary || !resume.summary?.trim()) return null;
    return (
      <section key="summary" className="break-inside-avoid">
        <SectionHeading title="Professional Summary" sectionKey="summary" />
        <p
          className="text-justify leading-relaxed"
          style={{
            color: textColor,
            lineHeight: effectiveLineHeight,
            fontSize: `${effectiveBodyFontSize}px`,
            fontFamily: fontFamilyCss,
            fontWeight: bodyWeightNumeric,
          }}
        >
          {renderFormattedText(resume.summary)}
        </p>
      </section>
    );
  };

  const renderEducation = () => {
    if (!visibility.education || (resume.education || []).length === 0) return null;
    return (
      <section key="education" className="break-inside-avoid">
        <SectionHeading title="Education" sectionKey="education" />
        <div
          className={template === 'novoresume-executive' ? 'relative pl-3.5 border-l-2 border-slate-200/80 space-y-2' : ''}
          style={template !== 'novoresume-executive' ? { display: 'flex', flexDirection: 'column', gap: `${Math.max(4, Math.round(effectiveSectionGap * 0.55))}px` } : undefined}
        >
          {resume.education.map((edu) => {
            const firstLine =
              companyPositionOrder === 'company-first'
                ? edu.institution
                : `${edu.degree}${edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : ''}`;
            const secondLine =
              companyPositionOrder === 'company-first'
                ? `${edu.degree}${edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : ''}`
                : edu.institution;

            const dateText =
              edu.startDate && edu.endDate
                ? `${formatDateDisplay(edu.startDate, dateFormat)} – ${formatDateDisplay(edu.endDate, dateFormat)}`
                : formatDateDisplay(edu.startDate || edu.endDate || '', dateFormat);

            return (
              <div
                key={edu.id}
                className={template === 'novoresume-executive' ? 'relative' : ''}
                style={{ display: 'flex', flexDirection: 'column', gap: `${effectiveInsideBlockGap}px` }}
              >
                {template === 'novoresume-executive' && (
                  <span
                    className="absolute -left-[19px] top-1.5 w-2 h-2 rounded-full ring-2 ring-white"
                    style={{ backgroundColor: accentColor }}
                  />
                )}
                <div
                  className={`flex ${datePosition === 'right' ? 'items-start justify-between' : 'flex-col items-start'
                    } gap-1`}
                >
                  <span
                    style={{
                      fontSize: `${Math.max(10, effectiveHeadingFontSize - 0.5)}px`,
                      fontFamily: headingFontFamilyCss,
                      fontWeight: headingWeightNumeric,
                      color: resolvedHeadingColor,
                    }}
                  >
                    {firstLine}
                  </span>
                  {datePosition === 'right' && dateText && (
                    <span
                      className="whitespace-nowrap font-medium"
                      style={{
                        fontSize: `${Math.max(9, effectiveBodyFontSize - 1)}px`,
                        color: textColor,
                        opacity: 0.85,
                        fontFamily: fontFamilyCss,
                        fontWeight: bodyWeightNumeric,
                      }}
                    >
                      {dateText}
                    </span>
                  )}
                  {datePosition === 'left' && dateText && (
                    <span
                      style={{
                        fontSize: `${Math.max(9, effectiveBodyFontSize - 1)}px`,
                        color: textColor,
                        opacity: 0.85,
                        fontFamily: fontFamilyCss,
                        fontWeight: bodyWeightNumeric,
                      }}
                    >
                      ({dateText})
                    </span>
                  )}
                </div>

                <div
                  className={`flex ${locationPosition === 'right' ? 'items-center justify-between' : 'items-center justify-start gap-3'} gap-2`}
                  style={{
                    fontSize: `${effectiveBodyFontSize}px`,
                    fontFamily: fontFamilyCss,
                  }}
                >
                  <span className="italic" style={{ color: textColor, fontWeight: bodyWeightNumeric }}>
                    {secondLine}
                  </span>
                  {edu.score && (
                    <span
                      className={`font-semibold px-1.5 py-0.2 rounded ${template === 'ats' ? '' : 'bg-slate-100'}`}
                      style={{
                        fontSize: `${Math.max(8.5, effectiveBodyFontSize - 1.5)}px`,
                        color: template === 'fresher' ? accentColor : resolvedHeadingColor,
                        border: template === 'fresher' ? `1px solid ${accentColor}40` : undefined,
                      }}
                    >
                      {edu.score}
                    </span>
                  )}
                </div>

                {datePosition === 'below' && dateText && (
                  <div
                    style={{
                      fontSize: `${Math.max(8.5, effectiveBodyFontSize - 1.5)}px`,
                      color: textColor,
                      opacity: 0.75,
                      fontFamily: fontFamilyCss,
                    }}
                  >
                    {dateText}
                  </div>
                )}

                {edu.description && (
                  <p
                    className="leading-relaxed pt-0.5"
                    style={{
                      color: textColor,
                      lineHeight: effectiveLineHeight,
                      fontSize: `${effectiveBodyFontSize}px`,
                      fontFamily: fontFamilyCss,
                      fontWeight: bodyWeightNumeric,
                    }}
                  >
                    {edu.description}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  const renderSkills = () => {
    const nonEmptySkills = (resume.skills || []).filter((cat) => (cat?.skills || []).length > 0);
    if (!visibility.skills || nonEmptySkills.length === 0) return null;
    const isTech = template === 'technical' || template === 'flowcv-prism';

    return (
      <section key="skills" className="break-inside-avoid">
        <SectionHeading title="Skills & Tech Stack" sectionKey="skills" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: `${Math.max(3, effectiveInsideBlockGap + 1)}px` }}>
          {nonEmptySkills.map((cat) => (
            <div key={cat.id} className="flex flex-wrap items-baseline gap-1.5 leading-snug">
              <span
                className="min-w-[120px]"
                style={{
                  fontSize: `${Math.max(10, effectiveBodyFontSize)}px`,
                  fontFamily: headingFontFamilyCss,
                  fontWeight: headingWeightNumeric,
                  color: resolvedHeadingColor,
                }}
              >
                {cat.category}:
              </span>
              {isTech ? (
                <div className="flex flex-wrap gap-1">
                  {(cat.skills || []).map((skill, sIdx) => (
                    <span
                      key={sIdx}
                      className="font-mono px-1.5 py-0.5 rounded border border-slate-200"
                      style={{
                        fontSize: `${Math.max(8.5, effectiveBodyFontSize - 1.5)}px`,
                        backgroundColor: `${accentColor}10`,
                        color: resolvedHeadingColor,
                      }}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <span
                  style={{
                    fontSize: `${effectiveBodyFontSize}px`,
                    fontFamily: fontFamilyCss,
                    fontWeight: bodyWeightNumeric,
                    color: textColor,
                  }}
                >
                  {(cat.skills || []).join(' • ')}
                </span>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  };

  const renderExperience = () => {
    if (!visibility.experience || (resume.experience || []).length === 0) return null;
    return (
      <section key="experience" className="break-inside-avoid">
        <SectionHeading title="Work & Internship Experience" sectionKey="experience" />
        <div
          className={template === 'novoresume-executive' ? 'relative pl-3.5 border-l-2 border-slate-200/80 space-y-2.5' : ''}
          style={template !== 'novoresume-executive' ? { display: 'flex', flexDirection: 'column', gap: `${Math.max(4, Math.round(effectiveSectionGap * 0.55))}px` } : undefined}
        >
          {resume.experience.map((exp) => {
            const firstLine = companyPositionOrder === 'company-first' ? exp.company : exp.position;
            const secondLine = companyPositionOrder === 'company-first' ? exp.position : exp.company;

            const dateText =
              exp.startDate || exp.endDate
                ? `${formatDateDisplay(exp.startDate, dateFormat)} – ${exp.currentlyWorking ? 'Present' : formatDateDisplay(exp.endDate, dateFormat) || 'Present'
                }`
                : '';

            return (
              <div
                key={exp.id}
                className={template === 'novoresume-executive' ? 'relative' : ''}
                style={{ display: 'flex', flexDirection: 'column', gap: `${effectiveInsideBlockGap}px` }}
              >
                {template === 'novoresume-executive' && (
                  <span
                    className="absolute -left-[19px] top-1.5 w-2 h-2 rounded-full ring-2 ring-white"
                    style={{ backgroundColor: accentColor }}
                  />
                )}
                <div
                  className={`flex ${datePosition === 'right' ? 'items-start justify-between' : 'flex-col items-start'
                    } gap-1`}
                >
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span
                      style={{
                        fontSize: `${Math.max(10, effectiveHeadingFontSize - 0.5)}px`,
                        fontFamily: headingFontFamilyCss,
                        fontWeight: headingWeightNumeric,
                        color: resolvedHeadingColor,
                      }}
                    >
                      {firstLine}
                    </span>
                    <span
                      style={{
                        fontSize: `${effectiveBodyFontSize}px`,
                        fontFamily: fontFamilyCss,
                        fontWeight: bodyWeightNumeric,
                        color: textColor,
                      }}
                    >
                      {' '}— {secondLine}
                    </span>
                    {exp.employmentType && (
                      <span
                        className="italic"
                        style={{
                          fontSize: `${Math.max(8.5, effectiveBodyFontSize - 1.5)}px`,
                          color: textColor,
                          opacity: 0.8,
                          fontFamily: fontFamilyCss,
                        }}
                      >
                        ({exp.employmentType})
                      </span>
                    )}
                    {datePosition === 'left' && dateText && (
                      <span
                        style={{
                          fontSize: `${Math.max(8.5, effectiveBodyFontSize - 1.5)}px`,
                          color: textColor,
                          opacity: 0.85,
                          fontFamily: fontFamilyCss,
                          fontWeight: bodyWeightNumeric,
                        }}
                      >
                        • {dateText}
                      </span>
                    )}
                  </div>
                  {datePosition === 'right' && dateText && (
                    <span
                      className="whitespace-nowrap font-medium"
                      style={{
                        fontSize: `${Math.max(9, effectiveBodyFontSize - 1)}px`,
                        color: textColor,
                        opacity: 0.85,
                        fontFamily: fontFamilyCss,
                        fontWeight: bodyWeightNumeric,
                      }}
                    >
                      {dateText}
                    </span>
                  )}
                </div>

                {datePosition === 'below' && dateText && (
                  <div
                    style={{
                      fontSize: `${Math.max(8.5, effectiveBodyFontSize - 1.5)}px`,
                      color: textColor,
                      opacity: 0.75,
                      fontFamily: fontFamilyCss,
                    }}
                  >
                    {dateText}
                  </div>
                )}

                {exp.location && (
                  <div
                    className={`italic ${locationPosition === 'right' ? 'text-right' : 'text-left'}`}
                    style={{
                      fontSize: `${Math.max(8.5, effectiveBodyFontSize - 1.5)}px`,
                      color: textColor,
                      opacity: 0.8,
                      fontFamily: fontFamilyCss,
                    }}
                  >
                    {exp.location}
                  </div>
                )}

                {exp.responsibilities && exp.responsibilities.length > 0 && (() => {
                  const bulletSymbol = getBulletSymbol(exp.bulletStyle || 'disc');
                  return (
                    <ul
                      className="list-none leading-relaxed"
                      style={{
                        color: textColor,
                        lineHeight: effectiveLineHeight,
                        fontSize: `${effectiveBodyFontSize}px`,
                        fontFamily: fontFamilyCss,
                        fontWeight: bodyWeightNumeric,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: `${Math.max(1, effectiveInsideBlockGap)}px`,
                      }}
                    >
                      {exp.responsibilities.map((bullet, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          {bulletSymbol && (
                            <span className="shrink-0 select-none leading-relaxed" aria-hidden="true">
                              {bulletSymbol}
                            </span>
                          )}
                          <span>{renderFormattedText(bullet)}</span>
                        </li>
                      ))}
                    </ul>
                  );
                })()}

                {exp.technologies && exp.technologies.length > 0 && (
                  <div
                    className="pt-0.5 flex flex-wrap items-center gap-1"
                    style={{ fontSize: `${Math.max(8.5, effectiveBodyFontSize - 1.5)}px`, fontFamily: fontFamilyCss }}
                  >
                    <span
                      className="font-semibold"
                      style={{ color: resolvedHeadingColor, fontFamily: headingFontFamilyCss }}
                    >
                      Stack:
                    </span>
                    {template === 'technical' ? (
                      exp.technologies.map((t, tidx) => (
                        <span
                          key={tidx}
                          className="font-mono px-1 py-0.2 rounded bg-slate-100 text-slate-700"
                          style={{ fontSize: `${Math.max(8, effectiveBodyFontSize - 2)}px` }}
                        >
                          {t}
                        </span>
                      ))
                    ) : (
                      <span style={{ color: textColor }}>{exp.technologies.join(', ')}</span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  const renderProjects = () => {
    if (!visibility.projects || (resume.projects || []).length === 0) return null;
    const linkColor = hyperlinkSocial === 'accent' || hyperlinkBody === 'accent' ? accentColor : textColor;
    const linkUnderline = hyperlinkSocial === 'underlined' || hyperlinkBody === 'underlined' || underlineLinks;

    return (
      <section key="projects" className="break-inside-avoid">
        <SectionHeading title="Key Projects" sectionKey="projects" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: `${Math.max(4, Math.round(effectiveSectionGap * 0.55))}px` }}>
          {resume.projects.map((proj) => (
            <div
              key={proj.id}
              style={{ display: 'flex', flexDirection: 'column', gap: `${effectiveInsideBlockGap}px` }}
            >
              <div
                className={`flex ${datePosition === 'right' ? 'items-start justify-between' : 'flex-col items-start'
                  } gap-1`}
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    style={{
                      fontSize: `${Math.max(10, effectiveHeadingFontSize - 0.5)}px`,
                      fontFamily: headingFontFamilyCss,
                      fontWeight: headingWeightNumeric,
                      color: resolvedHeadingColor,
                    }}
                  >
                    {proj.title}
                  </span>
                  {proj.github && (
                    <a
                      href={normalizeHref(proj.github)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 hover:underline"
                      style={{
                        fontSize: `${Math.max(8.5, effectiveBodyFontSize - 1.5)}px`,
                        color: linkColor,
                        textDecoration: linkUnderline ? 'underline' : 'none',
                      }}
                    >
                      <ExternalLink className="w-2.5 h-2.5" />
                      <span>{proj.githubLabel ? proj.githubLabel : proj.github.replace(/^https?:\/\/(www\.)?github\.com\//i, '')}</span>
                    </a>
                  )}
                  {proj.github && proj.liveDemo && (
                    <span
                      className="opacity-40 select-none"
                      style={{ fontSize: `${Math.max(8.5, effectiveBodyFontSize - 1.5)}px`, color: textColor }}
                      aria-hidden="true"
                    >
                      |
                    </span>
                  )}
                  {proj.liveDemo && (
                    <a
                      href={normalizeHref(proj.liveDemo)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 hover:underline"
                      style={{
                        fontSize: `${Math.max(8.5, effectiveBodyFontSize - 1.5)}px`,
                        color: linkColor,
                        textDecoration: linkUnderline ? 'underline' : 'none',
                      }}
                    >
                      <ExternalLink className="w-2.5 h-2.5" />
                      <span>{proj.liveDemoLabel || 'Live Demo'}</span>
                    </a>
                  )}
                </div>
                {proj.duration && (
                  <span
                    className="whitespace-nowrap font-medium"
                    style={{
                      fontSize: `${Math.max(9, effectiveBodyFontSize - 1)}px`,
                      color: textColor,
                      opacity: 0.85,
                      fontFamily: fontFamilyCss,
                      fontWeight: bodyWeightNumeric,
                    }}
                  >
                    {proj.duration}
                  </span>
                )}
              </div>

              {proj.description && (
                <p
                  className="leading-relaxed text-justify"
                  style={{
                    color: textColor,
                    lineHeight: effectiveLineHeight,
                    fontSize: `${effectiveBodyFontSize}px`,
                    fontFamily: fontFamilyCss,
                    fontWeight: bodyWeightNumeric,
                  }}
                >
                  {proj.description}
                </p>
              )}

              {proj.technologies && proj.technologies.length > 0 && (
                <div
                  className="pt-0.5 flex flex-wrap items-center gap-1"
                  style={{ fontSize: `${Math.max(8.5, effectiveBodyFontSize - 1.5)}px`, fontFamily: fontFamilyCss }}
                >
                  <span
                    className="font-semibold"
                    style={{ color: resolvedHeadingColor, fontFamily: headingFontFamilyCss }}
                  >
                    Technologies:
                  </span>
                  {template === 'technical' ? (
                    proj.technologies.map((tech, tidx) => (
                      <span
                        key={tidx}
                        className="font-mono px-1 py-0.2 rounded bg-slate-100 text-slate-700"
                        style={{ fontSize: `${Math.max(8, effectiveBodyFontSize - 2)}px` }}
                      >
                        {tech}
                      </span>
                    ))
                  ) : (
                    <span style={{ color: textColor }}>{proj.technologies.join(', ')}</span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  };

  const renderAchievements = () => {
    if (!visibility.achievements || (resume.achievements || []).length === 0) return null;
    return (
      <section key="achievements" className="break-inside-avoid">
        <SectionHeading title="Honors & Achievements" sectionKey="achievements" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: `${Math.max(3, effectiveInsideBlockGap + 1)}px` }}>
          {resume.achievements.map((ach) => (
            <div key={ach.id} className="flex items-start justify-between gap-2">
              <div>
                <span
                  style={{
                    fontSize: `${Math.max(10, effectiveHeadingFontSize - 0.5)}px`,
                    fontFamily: headingFontFamilyCss,
                    fontWeight: headingWeightNumeric,
                    color: resolvedHeadingColor,
                  }}
                >
                  {ach.title}
                </span>
                {ach.issuer && (
                  <span
                    style={{
                      fontSize: `${effectiveBodyFontSize}px`,
                      fontFamily: fontFamilyCss,
                      fontWeight: bodyWeightNumeric,
                      color: textColor,
                    }}
                  >
                    {' '}— {ach.issuer}
                  </span>
                )}
                {ach.description && (
                  <span
                    className="block pt-0.5"
                    style={{
                      fontSize: `${effectiveBodyFontSize}px`,
                      fontFamily: fontFamilyCss,
                      fontWeight: bodyWeightNumeric,
                      lineHeight: effectiveLineHeight,
                      color: textColor,
                    }}
                  >
                    {ach.description}
                  </span>
                )}
              </div>
              {ach.date && (
                <span
                  className="whitespace-nowrap font-medium"
                  style={{
                    fontSize: `${Math.max(9, effectiveBodyFontSize - 1)}px`,
                    color: textColor,
                    opacity: 0.85,
                    fontFamily: fontFamilyCss,
                    fontWeight: bodyWeightNumeric,
                  }}
                >
                  {formatDateDisplay(ach.date, dateFormat)}
                </span>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  };

  const renderCertifications = () => {
    if (!visibility.certifications || (resume.certifications || []).length === 0) return null;
    return (
      <section key="certifications" className="break-inside-avoid">
        <SectionHeading title="Certifications & Licenses" sectionKey="certifications" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: `${Math.max(3, effectiveInsideBlockGap + 1)}px` }}>
          {resume.certifications.map((cert) => (
            <div key={cert.id} className="flex items-start justify-between gap-2">
              <div>
                <span
                  style={{
                    fontSize: `${Math.max(10, effectiveHeadingFontSize - 0.5)}px`,
                    fontFamily: headingFontFamilyCss,
                    fontWeight: headingWeightNumeric,
                    color: resolvedHeadingColor,
                  }}
                >
                  {cert.name}
                </span>
                {cert.issuer && (
                  <span
                    style={{
                      fontSize: `${effectiveBodyFontSize}px`,
                      fontFamily: fontFamilyCss,
                      fontWeight: bodyWeightNumeric,
                      color: textColor,
                    }}
                  >
                    {' '}— {cert.issuer}
                  </span>
                )}
                {cert.credentialId && (
                  <span
                    className="block font-mono"
                    style={{
                      fontSize: `${Math.max(8.5, effectiveBodyFontSize - 1.5)}px`,
                      color: textColor,
                      opacity: 0.75,
                      fontFamily: fontFamilyCss,
                    }}
                  >
                    ID: {cert.credentialId}
                  </span>
                )}
                {cert.credentialUrl && (
                  <a
                    href={normalizeHref(cert.credentialUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-0.5 hover:underline mt-0.5"
                    style={{
                      fontSize: `${Math.max(8.5, effectiveBodyFontSize - 1.5)}px`,
                      color: linkColor,
                      textDecoration: linkUnderline ? 'underline' : 'none',
                    }}
                  >
                    <ExternalLink className="w-2.5 h-2.5" />
                    <span>{cert.credentialLabel || 'Verify Credential'}</span>
                  </a>
                )}
              </div>
              {cert.issueDate && (
                <span
                  className="whitespace-nowrap font-medium"
                  style={{
                    fontSize: `${Math.max(9, effectiveBodyFontSize - 1)}px`,
                    color: textColor,
                    opacity: 0.85,
                    fontFamily: fontFamilyCss,
                    fontWeight: bodyWeightNumeric,
                  }}
                >
                  {formatDateDisplay(cert.issueDate, dateFormat)}
                </span>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  };

  const renderCourses = () => {
    if (!visibility.courses || (resume.courses || []).length === 0) return null;
    return (
      <section key="courses" className="break-inside-avoid">
        <SectionHeading title="Relevant Coursework" sectionKey="courses" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: `${Math.max(3, effectiveInsideBlockGap + 1)}px` }}>
          {resume.courses.map((crs) => (
            <div key={crs.id} className="flex items-start justify-between gap-2">
              <div>
                <span
                  style={{
                    fontSize: `${Math.max(10, effectiveHeadingFontSize - 0.5)}px`,
                    fontFamily: headingFontFamilyCss,
                    fontWeight: headingWeightNumeric,
                    color: resolvedHeadingColor,
                  }}
                >
                  {crs.title}
                </span>
                {crs.institution && (
                  <span
                    style={{
                      fontSize: `${effectiveBodyFontSize}px`,
                      fontFamily: fontFamilyCss,
                      fontWeight: bodyWeightNumeric,
                      color: textColor,
                    }}
                  >
                    {' '}— {crs.institution}
                  </span>
                )}
                {crs.skillsLearned && (
                  <span
                    className="block italic"
                    style={{
                      fontSize: `${Math.max(9, effectiveBodyFontSize - 1)}px`,
                      color: textColor,
                      opacity: 0.9,
                      fontFamily: fontFamilyCss,
                    }}
                  >
                    {crs.skillsLearned}
                  </span>
                )}
              </div>
              {crs.date && (
                <span
                  className="whitespace-nowrap font-medium"
                  style={{
                    fontSize: `${Math.max(9, effectiveBodyFontSize - 1)}px`,
                    color: textColor,
                    opacity: 0.85,
                    fontFamily: fontFamilyCss,
                    fontWeight: bodyWeightNumeric,
                  }}
                >
                  {formatDateDisplay(crs.date, dateFormat)}
                </span>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  };

  const renderExtracurricular = () => {
    if (!visibility.extracurricular || (resume.extracurricular || []).length === 0) return null;
    return (
      <section key="extracurricular" className="break-inside-avoid">
        <SectionHeading title="Extracurricular & Leadership" sectionKey="extracurricular" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: `${Math.max(4, Math.round(effectiveSectionGap * 0.55))}px` }}>
          {resume.extracurricular.map((act) => (
            <div
              key={act.id}
              style={{ display: 'flex', flexDirection: 'column', gap: `${effectiveInsideBlockGap}px` }}
            >
              <div
                className={`flex ${datePosition === 'right' ? 'items-start justify-between' : 'flex-col items-start'
                  } gap-1`}
              >
                <div>
                  <span
                    style={{
                      fontSize: `${Math.max(10, effectiveHeadingFontSize - 0.5)}px`,
                      fontFamily: headingFontFamilyCss,
                      fontWeight: headingWeightNumeric,
                      color: resolvedHeadingColor,
                    }}
                  >
                    {act.role}
                  </span>
                  {act.organization && (
                    <span
                      style={{
                        fontSize: `${effectiveBodyFontSize}px`,
                        fontFamily: fontFamilyCss,
                        fontWeight: bodyWeightNumeric,
                        color: textColor,
                      }}
                    >
                      {' '}— {act.organization}
                    </span>
                  )}
                </div>
                {act.date && (
                  <span
                    className="whitespace-nowrap font-medium"
                    style={{
                      fontSize: `${Math.max(9, effectiveBodyFontSize - 1)}px`,
                      color: textColor,
                      opacity: 0.85,
                      fontFamily: fontFamilyCss,
                      fontWeight: bodyWeightNumeric,
                    }}
                  >
                    {formatDateDisplay(act.date, dateFormat)}
                  </span>
                )}
              </div>
              {act.description && (
                <p
                  className="leading-relaxed"
                  style={{
                    color: textColor,
                    lineHeight: effectiveLineHeight,
                    fontSize: `${effectiveBodyFontSize}px`,
                    fontFamily: fontFamilyCss,
                    fontWeight: bodyWeightNumeric,
                  }}
                >
                  {act.description}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  };

  const renderPublications = () => {
    if (!visibility.publications || (resume.publications || []).length === 0) return null;
    return (
      <section key="publications" className="break-inside-avoid">
        <SectionHeading title="Publications" sectionKey="publications" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: `${Math.max(4, Math.round(effectiveSectionGap * 0.55))}px` }}>
          {resume.publications.map((pub) => (
            <div
              key={pub.id}
              style={{ display: 'flex', flexDirection: 'column', gap: `${effectiveInsideBlockGap}px` }}
            >
              <div
                className={`flex ${datePosition === 'right' ? 'items-start justify-between' : 'flex-col items-start'
                  } gap-1`}
              >
                <span
                  style={{
                    fontSize: `${Math.max(10, effectiveHeadingFontSize - 0.5)}px`,
                    fontFamily: headingFontFamilyCss,
                    fontWeight: headingWeightNumeric,
                    color: resolvedHeadingColor,
                  }}
                >
                  {pub.title}
                </span>
                {pub.date && (
                  <span
                    className="whitespace-nowrap font-medium"
                    style={{
                      fontSize: `${Math.max(9, effectiveBodyFontSize - 1)}px`,
                      color: textColor,
                      opacity: 0.85,
                      fontFamily: fontFamilyCss,
                      fontWeight: bodyWeightNumeric,
                    }}
                  >
                    {formatDateDisplay(pub.date, dateFormat)}
                  </span>
                )}
              </div>
              {pub.publisher && (
                <span
                  className="italic block"
                  style={{
                    fontSize: `${Math.max(9, effectiveBodyFontSize - 0.5)}px`,
                    color: textColor,
                    opacity: 0.9,
                    fontFamily: fontFamilyCss,
                  }}
                >
                  {pub.publisher}
                </span>
              )}
              {pub.summary && (
                <p
                  className="leading-relaxed"
                  style={{
                    color: textColor,
                    lineHeight: effectiveLineHeight,
                    fontSize: `${effectiveBodyFontSize}px`,
                    fontFamily: fontFamilyCss,
                    fontWeight: bodyWeightNumeric,
                  }}
                >
                  {pub.summary}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  };

  const renderCustomSection = (sectionKey) => {
    if (!visibility[sectionKey]) return null;
    const customSec = customSections.find((s) => s.id === sectionKey);
    if (!customSec || (customSec.items || []).length === 0) return null;

    return (
      <section key={sectionKey} className="break-inside-avoid">
        <SectionHeading title={customSec.title || 'Custom Section'} sectionKey={sectionKey} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: `${Math.max(4, Math.round(effectiveSectionGap * 0.55))}px` }}>
          {customSec.items.map((item) => (
            <div
              key={item.id}
              style={{ display: 'flex', flexDirection: 'column', gap: `${effectiveInsideBlockGap}px` }}
            >
              <div
                className={`flex ${datePosition === 'right' ? 'items-start justify-between' : 'flex-col items-start'
                  } gap-1`}
              >
                <div>
                  <span
                    style={{
                      fontSize: `${Math.max(10, effectiveHeadingFontSize - 0.5)}px`,
                      fontFamily: headingFontFamilyCss,
                      fontWeight: headingWeightNumeric,
                      color: resolvedHeadingColor,
                    }}
                  >
                    {item.title}
                  </span>
                  {item.subtitle && (
                    <span
                      style={{
                        fontSize: `${effectiveBodyFontSize}px`,
                        fontFamily: fontFamilyCss,
                        fontWeight: bodyWeightNumeric,
                        color: textColor,
                      }}
                    >
                      {' '}— {item.subtitle}
                    </span>
                  )}
                </div>
                {item.date && (
                  <span
                    className="whitespace-nowrap font-medium"
                    style={{
                      fontSize: `${Math.max(9, effectiveBodyFontSize - 1)}px`,
                      color: textColor,
                      opacity: 0.85,
                      fontFamily: fontFamilyCss,
                      fontWeight: bodyWeightNumeric,
                    }}
                  >
                    {formatDateDisplay(item.date, dateFormat)}
                  </span>
                )}
              </div>
              {item.description && (
                <p
                  className="leading-relaxed"
                  style={{
                    color: textColor,
                    lineHeight: effectiveLineHeight,
                    fontSize: `${effectiveBodyFontSize}px`,
                    fontFamily: fontFamilyCss,
                    fontWeight: bodyWeightNumeric,
                  }}
                >
                  {item.description}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  };

  const renderLanguages = () => {
    const list = resume.languages || [];
    if (!visibility.languages || !list.length) return null;

    return (
      <section key="languages" className="break-inside-avoid">
        <SectionHeading title="Languages" sectionKey="languages" />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-0.5">
          {list.map((lang, idx) => (
            <div
              key={lang.id || idx}
              className="flex items-center justify-between p-1.5 rounded bg-slate-50 border border-slate-200/60"
              style={{ fontFamily: fontFamilyCss }}
            >
              <span
                style={{
                  fontSize: `${effectiveBodyFontSize}px`,
                  fontFamily: headingFontFamilyCss,
                  fontWeight: headingWeightNumeric,
                  color: resolvedHeadingColor,
                }}
              >
                {lang.name}
              </span>
              <span
                className="text-slate-500 font-medium"
                style={{ fontSize: `${Math.max(8.5, effectiveBodyFontSize - 1.5)}px` }}
              >
                {lang.proficiency}
              </span>
            </div>
          ))}
        </div>
      </section>
    );
  };

  // Section Dispatcher for a single key
  // Japanese Rirekisho JIS Resume Table Renderer
  const renderRirekisho = () => {
    return (
      <div className="p-6 font-sans text-slate-900 space-y-3">
        <div className="flex items-center justify-between border-b-2 border-slate-900 pb-1">
          <h1 className="text-xl font-bold tracking-widest">履 歴 書</h1>
          <span className="text-[10px] text-slate-600">年月日現在</span>
        </div>
        <div className="border border-slate-900 grid grid-cols-12 text-xs">
          <div className="col-span-9 p-2.5 space-y-2 border-r border-slate-900">
            <div className="border-b border-slate-300 pb-1">
              <span className="text-[9px] text-slate-500 block">ふりがな</span>
              <span className="font-bold text-sm">{personal.fullName || '山田 太郎'}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-600">
              <div>生年月日: 1995年4月1日生 (満29歳)</div>
              <div>性別: 男 / 女</div>
            </div>
            <div className="border-t border-slate-300 pt-1 text-[10px]">
              <div>現住所: {personal.location || '東京都港区六本木1-1-1'}</div>
              {(personal.phone || personal.email) && (
                <div>連絡先: {[personal.phone, personal.email].filter(Boolean).join(' • ')}</div>
              )}
            </div>
          </div>
          <div className="col-span-3 p-2 flex flex-col items-center justify-center bg-slate-50 text-center">
            {candidatePhoto ? (
              <img src={candidatePhoto} alt="Portrait" className="w-[30mm] h-[40mm] object-cover border border-slate-400" />
            ) : (
              <div className="w-[30mm] h-[40mm] border border-dashed border-slate-400 flex flex-col items-center justify-center text-[9px] text-slate-400 p-1">
                <span>写真貼付</span>
                <span>(30mm × 40mm)</span>
              </div>
            )}
          </div>
        </div>

        <div className="border border-slate-900 text-xs">
          <div className="grid grid-cols-12 bg-slate-100 border-b border-slate-900 text-center font-bold py-1 text-[10px]">
            <span className="col-span-2 border-r border-slate-900">年</span>
            <span className="col-span-1 border-r border-slate-900">月</span>
            <span className="col-span-9">学歴・職歴</span>
          </div>
          <div className="divide-y divide-slate-200 text-[10px]">
            {(resume.experience || []).slice(0, 4).map((exp, i) => (
              <div key={i} className="grid grid-cols-12 py-1">
                <span className="col-span-2 text-center border-r border-slate-900">{exp.startDate?.split(' ')[1] || '2022'}</span>
                <span className="col-span-1 text-center border-r border-slate-900">{exp.startDate?.split(' ')[0] || '4'}</span>
                <span className="col-span-9 pl-3 font-medium">{exp.company} 入社 ({exp.position})</span>
              </div>
            ))}
            <div className="grid grid-cols-12 py-1 font-bold text-center">
              <span className="col-span-2 border-r border-slate-900"></span>
              <span className="col-span-1 border-r border-slate-900"></span>
              <span className="col-span-9">以上</span>
            </div>
          </div>
        </div>

        <div className="border border-slate-900 text-xs">
          <div className="grid grid-cols-12 bg-slate-100 border-b border-slate-900 text-center font-bold py-1 text-[10px]">
            <span className="col-span-2 border-r border-slate-900">年</span>
            <span className="col-span-1 border-r border-slate-900">月</span>
            <span className="col-span-9">免許・資格</span>
          </div>
          <div className="divide-y divide-slate-200 text-[10px]">
            {(resume.certifications || []).slice(0, 3).map((cert, i) => (
              <div key={i} className="grid grid-cols-12 py-1">
                <span className="col-span-2 text-center border-r border-slate-900">2023</span>
                <span className="col-span-1 text-center border-r border-slate-900">9</span>
                <span className="col-span-9 pl-3">{cert.name} 取得</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // Japanese Shokumukeirekisho Career History Renderer
  const renderShokumukeirekisho = () => {
    return (
      <div className="p-6 font-sans text-slate-900 space-y-3">
        <div className="flex items-center justify-between border-b-2 border-slate-900 pb-1">
          <h1 className="text-xl font-bold tracking-wider">職 務 経 歴 書</h1>
          <div className="text-right text-[10px] text-slate-600">
            <div>2026年11月現在</div>
            <div className="font-bold text-slate-900">{personal.fullName || '山田 太郎'}</div>
          </div>
        </div>

        <div className="border border-slate-900 p-2.5 text-xs">
          <h3 className="font-bold mb-1 border-b border-slate-300 pb-0.5 text-[11px]">【職務要約】</h3>
          <p className="text-[10px] leading-relaxed text-slate-700">{resume.summary || 'フルスタックエンジニアとして高負荷Webアプリケーションの開発及びクラウドインフラの設計・運用に従事。'}</p>
        </div>

        <div className="border border-slate-900 text-xs">
          <div className="bg-slate-100 border-b border-slate-900 p-1.5 font-bold text-[11px]">【職務経歴詳細】</div>
          <div className="divide-y divide-slate-300">
            {(resume.experience || []).slice(0, 3).map((exp, i) => (
              <div key={i} className="p-2 space-y-1 text-[10px]">
                <div className="flex justify-between font-bold text-slate-900">
                  <span>{exp.company} （{exp.position}）</span>
                  <span>{exp.startDate} 〜 {exp.currentlyWorking ? '現在' : exp.endDate}</span>
                </div>
                <div className="text-slate-600">事業内容: Webサービス・クラウドソリューション</div>
                <ul className="list-disc list-inside space-y-0.5 text-slate-700 pl-1">
                  {(exp.responsibilities || []).slice(0, 3).map((resp, rIdx) => (
                    <li key={rIdx}>{resp}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderSectionByKey = (sectionKey) => {
    if (sectionKey.startsWith('custom_') || customSections.some((s) => s.id === sectionKey)) {
      return renderCustomSection(sectionKey);
    }
    let rendered = null;
    switch (sectionKey) {
      case 'personal':
        rendered = null;
        break;
      case 'summary':
        rendered = renderSummary();
        break;
      case 'education':
        rendered = renderEducation();
        break;
      case 'skills':
        rendered = renderSkills();
        break;
      case 'experience':
        rendered = renderExperience();
        break;
      case 'projects':
        rendered = renderProjects();
        break;
      case 'achievements':
        rendered = renderAchievements();
        break;
      case 'certifications':
        rendered = renderCertifications();
        break;
      case 'languages':
        rendered = renderLanguages();
        break;
      case 'courses':
        rendered = renderCourses();
        break;
      case 'extracurricular':
        rendered = renderExtracurricular();
        break;
      case 'publications':
        rendered = renderPublications();
        break;
      default:
        rendered = null;
    }
    if (rendered && isDefinedCards) {
      return (
        <div key={sectionKey} className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1.5">
          {rendered}
        </div>
      );
    }
    return rendered;
  };

  // Template Layout Classifiers (Resume.io design system)
  const isLeftSidebar = [
    'stockholm',
    'amsterdam',
    'new-york',
    'geneva',
    'two-column',
    'helsinki',
    'clean',
    'essential',
    'harmonized',
    'statement',
  ].includes(template);

  const isRightSidebar = [
    'dublin',
    'vienna',
    'madrid',
    'two-column-ats',
    'polished',
    'creative',
    'executive',
  ].includes(template);

  const isTwoColumnLayout = isLeftSidebar || isRightSidebar || isProfessional || isBalanced;
  const isTopAccentStripe = template === 'vienna';
  const isZeroPadding = isProfessional || isBalanced || isFullBleedBanner || isJapaneseGrid;

  // Determine section ordering
  let activeSectionOrder = [...sectionOrder];

  // If Fresher template, elevate education & projects if at default order
  if (template === 'fresher') {
    const priority = ['summary', 'education', 'skills', 'projects', 'courses', 'experience', 'achievements', 'certifications', 'extracurricular', 'publications'];
    activeSectionOrder = [
      ...priority.filter((k) => activeSectionOrder.includes(k)),
      ...activeSectionOrder.filter((k) => !priority.includes(k)),
    ];
  }

  // Two-column section partitioning
  const sidebarSectionKeys = ['skills', 'education', 'certifications', 'languages', 'courses'];
  const sidebarKeys = activeSectionOrder.filter((k) => sidebarSectionKeys.includes(k));
  const mainKeys = activeSectionOrder.filter((k) => !sidebarSectionKeys.includes(k) && k !== 'personal');

  const manualPageCount = resume.design?.manualPageCount || 1;
  const effectivePageCount = pageMode === 'multi'
    ? Math.max(pageCount, manualPageCount)
    : 1;

  const totalDocHeight = effectivePageCount > 1
    ? minHeightPx * effectivePageCount
    : minHeightPx;

  return (
    <div
      ref={containerRef}
      id={isThumbnail ? undefined : id}
      className={`mx-auto relative transition-all duration-150 selection:bg-indigo-100 ${isThumbnail ? 'shadow-none' : 'shadow-2xl'
        }`}
      style={{
        width: `${widthPx}px`,
        height: `${totalDocHeight}px`,
        minHeight: `${totalDocHeight}px`,
        maxHeight: pageMode === 'single' ? `${minHeightPx}px` : undefined,
        backgroundColor,
        color: textColor,
        fontFamily: fontFamilyCss,
        fontSize: `${effectiveBodyFontSize}px`,
        fontWeight: fontWeight === 'semibold' ? 600 : fontWeight === 'medium' ? 500 : 400,
        lineHeight: effectiveLineHeight,
        padding: isZeroPadding ? 0 : `${effectiveMargins}mm`,
        boxSizing: 'border-box',
        overflow: pageMode === 'single' ? 'hidden' : 'visible',
        overflowWrap: 'break-word',
        '--resume-scale': scale,
      }}
    >
      {/* Visual Page Break Guide Lines for Multi-Page Documents (Like Novoresume & FlowCV) */}
      {effectivePageCount > 1 && Array.from({ length: effectivePageCount - 1 }).map((_, i) => (
        <div
          key={i}
          className="absolute left-0 right-0 pointer-events-none no-print print:hidden z-30"
          style={{ top: `${minHeightPx * (i + 1)}px` }}
        >
          <div className="w-full border-b-2 border-dashed border-sky-400/80 dark:border-sky-500/80 relative flex items-center justify-center">
            <span className="px-3 py-0.5 rounded-full bg-sky-50 dark:bg-slate-900 border border-sky-300 dark:border-sky-700 text-[10px] font-mono font-bold text-sky-600 dark:text-sky-300 shadow-xs -translate-y-1/2">
              Page {i + 1} End ({isLetter ? 'Letter: 11in' : 'A4: 297mm'}) • Page {i + 2} Starts
            </span>
          </div>
        </div>
      ))}
      <div
        ref={contentRef}
        id="resume-preview-content"
        className="w-full"
        style={{
          transform: scale < 1 ? `scale(${scale})` : 'none',
          transformOrigin: 'top left',
          width: scale < 1 ? `${(100 / scale).toFixed(3)}%` : '100%',
        }}
      >
        {/* Top Accent Stripe for Vienna template */}
        {isTopAccentStripe && (
          <div
            className="w-full h-1.5 rounded-full mb-3"
            style={{ backgroundColor: accentColor }}
          />
        )}

        {/* Full Bleed Professional Template: Left Emerald Sidebar + Right Content */}
        {isProfessional ? (
          <div
            data-fullbleed-grid
            className="grid grid-cols-12 min-h-full"
            style={{ minHeight: `${Math.ceil(totalDocHeight / (scale || 1))}px` }}
          >
            <div
              className="col-span-4 p-5 sm:p-6 text-white space-y-4"
              style={{ backgroundColor: accentColor || '#0D5C46' }}
            >
              {candidatePhoto && (
                <div className="flex justify-center mb-3">
                  <img
                    src={candidatePhoto}
                    alt={personal.fullName}
                    className="w-20 h-20 rounded-full object-cover ring-2 ring-white/60 shadow-md"
                  />
                </div>
              )}
              <div className="text-center">
                <h1 className="text-base font-bold text-white tracking-tight">{personal.fullName || ''}</h1>
                {personal.headline && <p className="text-[10px] text-white/80 mt-0.5">{personal.headline}</p>}
              </div>
              <div className="pt-2 border-t border-white/20 space-y-1 text-[9px] text-white/80">
                {contactItems.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 truncate">
                    {item.icon && <item.icon className="w-2.5 h-2.5 shrink-0 text-white/70" />}
                    <span className="truncate">{item.text}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-4 pt-2">
                {sidebarKeys.map((key) => renderSectionByKey(key))}
              </div>
            </div>
            <div className="col-span-8 p-6 space-y-4">
              {mainKeys.map((key) => renderSectionByKey(key))}
            </div>
          </div>
        ) : isBalanced ? (
          /* Full Bleed Balanced Template: Left Content + Right Slate/Navy Sidebar */
          <div
            data-fullbleed-grid
            className="grid grid-cols-12 min-h-full"
            style={{ minHeight: `${Math.ceil(totalDocHeight / (scale || 1))}px` }}
          >
            <div className="col-span-8 p-6 space-y-4">
              <div className="pb-3 border-b border-slate-200">
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">{personal.fullName || ''}</h1>
                {personal.headline && <p className="text-xs text-slate-600 mt-0.5">{personal.headline}</p>}
                <div className="flex flex-wrap items-center gap-2 mt-2 text-[10px] text-slate-500">
                  {contactItems.map((item, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1">
                      {idx > 0 && <span>•</span>}
                      <span>{item.text}</span>
                    </span>
                  ))}
                </div>
              </div>
              {mainKeys.map((key) => renderSectionByKey(key))}
            </div>
            <div
              className="col-span-4 p-5 sm:p-6 text-white space-y-4"
              style={{ backgroundColor: accentColor || '#1E293B' }}
            >
              {candidatePhoto && (
                <div className="flex justify-center mb-3">
                  <img
                    src={candidatePhoto}
                    alt={personal.fullName}
                    className="w-16 h-16 rounded-full object-cover ring-2 ring-white/60 shadow-md"
                  />
                </div>
              )}
              <div className="space-y-4">
                {sidebarKeys.map((key) => renderSectionByKey(key))}
              </div>
            </div>
          </div>
        ) : isFullBleedBanner ? (
          /* Full Bleed Top Banner with Padded Content below */
          <div>
            {renderHeader()}
            <div className="p-6 space-y-4">
              {isTwoColumnLayout ? (
                <div className="grid grid-cols-12 gap-5 items-start">
                  <div className="col-span-4 border-r pr-3 border-slate-200 space-y-4">
                    {sidebarKeys.map((key) => renderSectionByKey(key))}
                  </div>
                  <div className="col-span-8 pl-1 space-y-4">
                    {mainKeys.map((key) => renderSectionByKey(key))}
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: `${effectiveSectionGap}px` }}>
                  {activeSectionOrder.map((sectionKey) => renderSectionByKey(sectionKey))}
                </div>
              )}
            </div>
          </div>
        ) : isJapaneseGrid ? (
          /* Japanese Rirekisho / Shokumukeirekisho */
          template === 'rirekisho' ? renderRirekisho() : renderShokumukeirekisho()
        ) : (
          <div>
            {/* 1. Header (Personal Info) */}
            {renderHeader()}

            {/* 2. Content Sections: Two-Column (Left or Right Sidebar) vs Single-Column */}
            {isTwoColumnLayout ? (
              <div className="grid grid-cols-12 gap-5 items-start">
                {/* If Left Sidebar layout: Sidebar (col 4) on Left, Main (col 8) on Right */}
                {isLeftSidebar && (
                  <>
                    <div
                      className="col-span-4 border-r pr-3 border-slate-200"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: `${effectiveSectionGap}px`,
                      }}
                    >
                      {sidebarKeys.map((key) => renderSectionByKey(key))}
                    </div>

                    <div
                      className="col-span-8 pl-1"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: `${effectiveSectionGap}px`,
                      }}
                    >
                      {mainKeys.map((key) => renderSectionByKey(key))}
                    </div>
                  </>
                )}

                {/* If Right Sidebar layout: Main (col 8) on Left, Sidebar (col 4) on Right */}
                {isRightSidebar && (
                  <>
                    <div
                      className="col-span-8 border-r pr-3 border-slate-200"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: `${effectiveSectionGap}px`,
                      }}
                    >
                      {mainKeys.map((key) => renderSectionByKey(key))}
                    </div>

                    <div
                      className="col-span-4 pl-1"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: `${effectiveSectionGap}px`,
                      }}
                    >
                      {sidebarKeys.map((key) => renderSectionByKey(key))}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: `${effectiveSectionGap}px`,
                }}
              >
                {activeSectionOrder.map((sectionKey) => renderSectionByKey(sectionKey))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
