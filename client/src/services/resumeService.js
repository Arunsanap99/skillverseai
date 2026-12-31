/**
 * SkillVerse AI — Resume Persistence Service
 *
 * Provides real-time debounced persistence with Firebase Cloud Firestore
 * and reliable offline-first local storage caching.
 */

import { getDb, auth } from './firebase.js';
import {
  doc,
  collection,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';

const STORAGE_PREFIX = 'skillverse_resume_';
const ACTIVE_RESUME_KEY = 'skillverse_active_resume_id';

/**
 * Standard complete default design settings
 */
export const DEFAULT_DESIGN = {
  template: 'ats', // 'ats' | 'overleaf-jakes' | 'matrix-terminal' | 'flowcv-prism' | 'novoresume-executive' | 'harvard-executive' | 'modern' | 'minimal' | 'classic' | 'corporate-berlin' | 'precision-ats' | 'moscow' | 'stockholm'

  // Entries Customization
  headerLayout: 'left', // 'left' | 'center' | 'right' | 'split' | 'badge'
  headingStyle: 'underlined', // 'underlined' | 'left-bar' | 'shaded-pill' | 'uppercase-bold' | 'minimal'
  entryLayout: 'stacked', // 'stacked' | 'compact'
  datePosition: 'right', // 'right' | 'left' | 'below' | 'inline'
  locationPosition: 'right', // 'right' | 'left'
  companyPositionOrder: 'position-first', // 'position-first' | 'company-first'
  sectionDivider: 'solid', // 'solid' | 'dashed' | 'dotted' | 'colored' | 'none'
  accentStyle: 'line', // 'line' | 'bar' | 'dot' | 'none'
  sectionSpacing: 18, // 10 to 30 px
  betweenTitlesContent: 10, // 4 to 24 pt
  insideContentBlock: 2, // 1 to 10 pt

  // Typography
  fontFamily: 'Inter', // 'Inter' | 'Garamond' | 'Roboto' | 'Merriweather' | 'Playfair Display' | 'JetBrains Mono' | 'Poppins'
  secondaryFont: 'Inter',
  bodyFontSize: 11, // 8.5 to 13 pt
  headingFontSize: 13, // 10 to 16 pt
  nameFontSize: 24, // 16 to 28 pt
  fontWeight: 'normal', // 'normal' | 'medium' | 'semibold'
  headingFontWeight: 'bold', // 'normal' | 'medium' | 'semibold' | 'bold'
  bodyFontWeight: 'normal', // 'normal' | 'medium' | 'semibold'
  sectionTitleFontWeight: 'bold', // 'normal' | 'medium' | 'semibold' | 'bold'
  lineHeight: 1.45, // 1.15 to 1.8
  textDensity: 'normal', // 'compact' | 'normal' | 'spacious'
  allCapsHeadings: false,

  // Hyperlinks
  hyperlinkContact: 'default', // 'default' | 'accent' | 'muted'
  hyperlinkSocial: 'default', // 'default' | 'accent' | 'underlined'
  hyperlinkBody: 'default', // 'default' | 'accent' | 'underlined'

  // Color Customization
  accentColor: '#10B981', // Emerald brand accent
  headingColor: '#0F172A', // '#0F172A' or accent
  textColor: '#334155', // Body text color
  backgroundColor: '#FFFFFF', // Resume sheet background

  // Page Settings
  pageSize: 'a4', // 'a4' | 'letter'
  pageMargins: 20, // 12 to 32 mm
  horizontalSpacing: 20,
  verticalSpacing: 20,
  headerSpacing: 16,

  // Advanced Settings
  dateFormat: 'MMM YYYY', // 'MMM YYYY' | 'MM/YYYY' | 'YYYY' | 'Month YYYY'
  underlineLinks: false,
  showContactIcons: true,
  showSectionIcons: false,
  uppercaseHeadings: true,
};

export const PHOTO_TEMPLATES = [
  'professional',
  'prime-ats',
  'corporate',
  'clear',
  'balanced',
  'essential',
  'polished',
  'vivid',
  'calligraphic',
  'harmonized',
  'defined',
  'elegant',
  'bold',
  'authority',
  'half-tone',
  'executive',
  'modern',
  'creative',
  'pastel',
  'visionary',
  'color-splash',
  'rirekisho',
];

export const isPhotoTemplate = (templateName) => {
  if (!templateName) return false;
  const normalized = String(templateName).trim().toLowerCase();
  return PHOTO_TEMPLATES.includes(normalized);
};

export const normalizeResumeDesign = (design = {}) => ({
  ...DEFAULT_DESIGN,
  ...(design || {}),
});

/**
 * Authentic design presets for each curated resume template.
 * Guarantees that each template has its own distinct typography, colors,
 * layout architecture, margins, and heading styles.
 */
export const TEMPLATE_PRESETS = {
  'traditional': {
    "template": "traditional",
    "headerLayout": "center",
    "headingStyle": "underlined",
    "entryLayout": "stacked",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "line",
    "fontFamily": "EB Garamond",
    "bodyFontSize": 10.5,
    "headingFontSize": 13,
    "nameFontSize": 24,
    "fontWeight": "normal",
    "lineHeight": 1.5,
    "textDensity": "normal",
    "accentColor": "#0F172A",
    "headingColor": "#0F172A",
    "textColor": "#334155",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": false,
    "uppercaseHeadings": true,
    "showContactIcons": false,
    "showSectionIcons": false,
    "pageMargins": 20,
    "sectionSpacing": 18
  },
  'prime-ats': {
    "template": "prime-ats",
    "headerLayout": "split",
    "headingStyle": "line",
    "entryLayout": "compact",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "bar",
    "fontFamily": "Inter",
    "bodyFontSize": 10.5,
    "headingFontSize": 12.5,
    "nameFontSize": 24,
    "fontWeight": "medium",
    "lineHeight": 1.42,
    "textDensity": "compact",
    "accentColor": "#1D4ED8",
    "headingColor": "#1D4ED8",
    "textColor": "#1E293B",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "hasPhoto": true,
    "pageMargins": 18,
    "sectionSpacing": 14
  },
  'pure-ats': {
    "template": "pure-ats",
    "headerLayout": "left",
    "headingStyle": "minimal",
    "entryLayout": "compact",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "none",
    "fontFamily": "Inter",
    "bodyFontSize": 10,
    "headingFontSize": 12,
    "nameFontSize": 22,
    "fontWeight": "normal",
    "lineHeight": 1.36,
    "textDensity": "compact",
    "accentColor": "#111827",
    "headingColor": "#111827",
    "textColor": "#1F2937",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": false,
    "showSectionIcons": false,
    "pageMargins": 16,
    "sectionSpacing": 12
  },
  'specialist-ats': {
    "template": "specialist-ats",
    "headerLayout": "split",
    "headingStyle": "left-bar",
    "entryLayout": "compact",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "bar",
    "fontFamily": "Roboto",
    "bodyFontSize": 10.5,
    "headingFontSize": 12.5,
    "nameFontSize": 23,
    "fontWeight": "medium",
    "lineHeight": 1.4,
    "textDensity": "compact",
    "accentColor": "#1E293B",
    "headingColor": "#1E293B",
    "textColor": "#334155",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": false,
    "showSectionIcons": false,
    "pageMargins": 18,
    "sectionSpacing": 14
  },
  'clean': {
    "template": "clean",
    "headerLayout": "left",
    "headingStyle": "minimal",
    "entryLayout": "compact",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "none",
    "fontFamily": "Inter",
    "bodyFontSize": 10.5,
    "headingFontSize": 12.5,
    "nameFontSize": 24,
    "fontWeight": "medium",
    "lineHeight": 1.42,
    "textDensity": "compact",
    "accentColor": "#111827",
    "headingColor": "#111827",
    "textColor": "#334155",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "isSidebar": true,
    "sidebarPosition": "left",
    "pageMargins": 18,
    "sectionSpacing": 15
  },
  'simple-ats': {
    "template": "simple-ats",
    "headerLayout": "left",
    "headingStyle": "line",
    "entryLayout": "stacked",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "line",
    "fontFamily": "Inter",
    "bodyFontSize": 10.5,
    "headingFontSize": 12.5,
    "nameFontSize": 23,
    "fontWeight": "normal",
    "lineHeight": 1.42,
    "textDensity": "normal",
    "accentColor": "#2563EB",
    "headingColor": "#2563EB",
    "textColor": "#334155",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": false,
    "showSectionIcons": false,
    "pageMargins": 18,
    "sectionSpacing": 15
  },
  'corporate': {
    "template": "corporate",
    "headerLayout": "center",
    "headingStyle": "underlined",
    "entryLayout": "stacked",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "line",
    "fontFamily": "Merriweather",
    "bodyFontSize": 10.5,
    "headingFontSize": 13,
    "nameFontSize": 24,
    "fontWeight": "medium",
    "lineHeight": 1.45,
    "textDensity": "normal",
    "accentColor": "#334155",
    "headingColor": "#1E293B",
    "textColor": "#334155",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "hasPhoto": true,
    "pageMargins": 20,
    "sectionSpacing": 16
  },
  'clear': {
    "template": "clear",
    "headerLayout": "banner",
    "headingStyle": "shaded-pill",
    "entryLayout": "stacked",
    "datePosition": "right",
    "sectionDivider": "none",
    "accentStyle": "bar",
    "fontFamily": "Poppins",
    "bodyFontSize": 10.5,
    "headingFontSize": 13,
    "nameFontSize": 24,
    "fontWeight": "normal",
    "lineHeight": 1.42,
    "textDensity": "normal",
    "accentColor": "#059669",
    "headingColor": "#064E3B",
    "textColor": "#334155",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": false,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "hasPhoto": true,
    "isSidebar": true,
    "sidebarPosition": "left",
    "pageMargins": 18,
    "sectionSpacing": 16
  },
  'two-column-ats': {
    "template": "two-column-ats",
    "headerLayout": "left",
    "headingStyle": "left-bar",
    "entryLayout": "compact",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "bar",
    "fontFamily": "Inter",
    "bodyFontSize": 10.5,
    "headingFontSize": 12.5,
    "nameFontSize": 23,
    "fontWeight": "medium",
    "lineHeight": 1.4,
    "textDensity": "compact",
    "accentColor": "#1E293B",
    "headingColor": "#1E293B",
    "textColor": "#334155",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "isSidebar": true,
    "sidebarPosition": "left",
    "pageMargins": 18,
    "sectionSpacing": 14
  },
  'balanced': {
    "template": "balanced",
    "headerLayout": "split",
    "headingStyle": "underlined",
    "entryLayout": "stacked",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "bar",
    "fontFamily": "Inter",
    "bodyFontSize": 10.5,
    "headingFontSize": 13,
    "nameFontSize": 24,
    "fontWeight": "medium",
    "lineHeight": 1.45,
    "textDensity": "normal",
    "accentColor": "#0F172A",
    "headingColor": "#0F172A",
    "textColor": "#334155",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "hasPhoto": true,
    "isSidebar": true,
    "sidebarPosition": "right",
    "pageMargins": 18,
    "sectionSpacing": 16
  },
  'header-ats': {
    "template": "header-ats",
    "headerLayout": "banner",
    "headingStyle": "line",
    "entryLayout": "compact",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "bar",
    "fontFamily": "Inter",
    "bodyFontSize": 10.5,
    "headingFontSize": 12.5,
    "nameFontSize": 24,
    "fontWeight": "medium",
    "lineHeight": 1.42,
    "textDensity": "compact",
    "accentColor": "#4D7C0F",
    "headingColor": "#365314",
    "textColor": "#1E293B",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "pageMargins": 18,
    "sectionSpacing": 14
  },
  'essential': {
    "template": "essential",
    "headerLayout": "left",
    "headingStyle": "line",
    "entryLayout": "stacked",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "bar",
    "fontFamily": "Roboto",
    "bodyFontSize": 10.5,
    "headingFontSize": 12.5,
    "nameFontSize": 23,
    "fontWeight": "normal",
    "lineHeight": 1.42,
    "textDensity": "normal",
    "accentColor": "#0284C7",
    "headingColor": "#0369A1",
    "textColor": "#334155",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "hasPhoto": true,
    "pageMargins": 18,
    "sectionSpacing": 15
  },
  'polished': {
    "template": "polished",
    "headerLayout": "split",
    "headingStyle": "minimal",
    "entryLayout": "stacked",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "line",
    "fontFamily": "Playfair Display",
    "bodyFontSize": 10.5,
    "headingFontSize": 13,
    "nameFontSize": 24,
    "fontWeight": "normal",
    "lineHeight": 1.45,
    "textDensity": "normal",
    "accentColor": "#BE123C",
    "headingColor": "#881337",
    "textColor": "#334155",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": false,
    "uppercaseHeadings": true,
    "showContactIcons": false,
    "showSectionIcons": false,
    "hasPhoto": true,
    "isSidebar": true,
    "sidebarPosition": "right",
    "pageMargins": 18,
    "sectionSpacing": 16
  },
  'vivid': {
    "template": "vivid",
    "headerLayout": "banner",
    "headingStyle": "shaded-pill",
    "entryLayout": "compact",
    "datePosition": "right",
    "sectionDivider": "none",
    "accentStyle": "bar",
    "fontFamily": "Poppins",
    "bodyFontSize": 10.5,
    "headingFontSize": 13,
    "nameFontSize": 24,
    "fontWeight": "bold",
    "lineHeight": 1.42,
    "textDensity": "normal",
    "accentColor": "#CA8A04",
    "headingColor": "#854D0E",
    "textColor": "#1E293B",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "hasPhoto": true,
    "pageMargins": 18,
    "sectionSpacing": 15
  },
  'calligraphic': {
    "template": "calligraphic",
    "headerLayout": "split",
    "headingStyle": "underlined",
    "entryLayout": "stacked",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "line",
    "fontFamily": "Playfair Display",
    "bodyFontSize": 10.5,
    "headingFontSize": 13.5,
    "nameFontSize": 26,
    "fontWeight": "normal",
    "lineHeight": 1.48,
    "textDensity": "normal",
    "accentColor": "#1C1917",
    "headingColor": "#1C1917",
    "textColor": "#292524",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": false,
    "showSectionIcons": false,
    "hasPhoto": true,
    "pageMargins": 20,
    "sectionSpacing": 18
  },
  'harmonized': {
    "template": "harmonized",
    "headerLayout": "left",
    "headingStyle": "minimal",
    "entryLayout": "stacked",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "bar",
    "fontFamily": "Inter",
    "bodyFontSize": 10.5,
    "headingFontSize": 12.5,
    "nameFontSize": 23,
    "fontWeight": "normal",
    "lineHeight": 1.42,
    "textDensity": "normal",
    "accentColor": "#475569",
    "headingColor": "#334155",
    "textColor": "#334155",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": false,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "hasPhoto": true,
    "isSidebar": true,
    "sidebarPosition": "left",
    "pageMargins": 18,
    "sectionSpacing": 15
  },
  'defined': {
    "template": "defined",
    "headerLayout": "left",
    "headingStyle": "boxed",
    "entryLayout": "compact",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "bar",
    "fontFamily": "Roboto",
    "bodyFontSize": 10.5,
    "headingFontSize": 13,
    "nameFontSize": 24,
    "fontWeight": "medium",
    "lineHeight": 1.45,
    "textDensity": "normal",
    "accentColor": "#1E293B",
    "headingColor": "#1E293B",
    "textColor": "#334155",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "hasPhoto": true,
    "pageMargins": 18,
    "sectionSpacing": 16
  },
  'minimalist': {
    "template": "minimalist",
    "headerLayout": "left",
    "headingStyle": "minimal",
    "entryLayout": "compact",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "none",
    "fontFamily": "Inter",
    "bodyFontSize": 10.5,
    "headingFontSize": 12,
    "nameFontSize": 22,
    "fontWeight": "normal",
    "lineHeight": 1.4,
    "textDensity": "compact",
    "accentColor": "#000000",
    "headingColor": "#000000",
    "textColor": "#111827",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": false,
    "showSectionIcons": false,
    "pageMargins": 18,
    "sectionSpacing": 14
  },
  'industrial': {
    "template": "industrial",
    "headerLayout": "left",
    "headingStyle": "boxed",
    "entryLayout": "compact",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "bar",
    "fontFamily": "JetBrains Mono",
    "bodyFontSize": 10,
    "headingFontSize": 12,
    "nameFontSize": 22,
    "fontWeight": "medium",
    "lineHeight": 1.38,
    "textDensity": "compact",
    "accentColor": "#27272A",
    "headingColor": "#18181B",
    "textColor": "#27272A",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": false,
    "showSectionIcons": false,
    "isSidebar": true,
    "sidebarPosition": "left",
    "pageMargins": 18,
    "sectionSpacing": 15
  },
  'elegant': {
    "template": "elegant",
    "headerLayout": "split",
    "headingStyle": "underlined",
    "entryLayout": "stacked",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "bar",
    "fontFamily": "Merriweather",
    "bodyFontSize": 10.5,
    "headingFontSize": 13,
    "nameFontSize": 24,
    "fontWeight": "normal",
    "lineHeight": 1.45,
    "textDensity": "normal",
    "accentColor": "#E11D48",
    "headingColor": "#9F1239",
    "textColor": "#334155",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": false,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "hasPhoto": true,
    "isSidebar": true,
    "sidebarPosition": "right",
    "pageMargins": 18,
    "sectionSpacing": 16
  },
  'bold': {
    "template": "bold",
    "headerLayout": "banner",
    "headingStyle": "underlined",
    "entryLayout": "stacked",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "bar",
    "fontFamily": "Poppins",
    "bodyFontSize": 10.5,
    "headingFontSize": 13,
    "nameFontSize": 24,
    "fontWeight": "bold",
    "lineHeight": 1.42,
    "textDensity": "normal",
    "accentColor": "#18181B",
    "headingColor": "#09090B",
    "textColor": "#27272A",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "hasPhoto": true,
    "pageMargins": 18,
    "sectionSpacing": 16
  },
  'authority': {
    "template": "authority",
    "headerLayout": "center",
    "headingStyle": "underlined",
    "entryLayout": "stacked",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "line",
    "fontFamily": "Playfair Display",
    "bodyFontSize": 10.5,
    "headingFontSize": 14,
    "nameFontSize": 26,
    "fontWeight": "bold",
    "lineHeight": 1.48,
    "textDensity": "normal",
    "accentColor": "#000000",
    "headingColor": "#000000",
    "textColor": "#18181B",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": false,
    "showSectionIcons": false,
    "hasPhoto": true,
    "pageMargins": 20,
    "sectionSpacing": 18
  },
  'half-tone': {
    "template": "half-tone",
    "headerLayout": "banner",
    "headingStyle": "minimal",
    "entryLayout": "compact",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "none",
    "fontFamily": "Inter",
    "bodyFontSize": 10.5,
    "headingFontSize": 12.5,
    "nameFontSize": 23,
    "fontWeight": "normal",
    "lineHeight": 1.42,
    "textDensity": "normal",
    "accentColor": "#78716C",
    "headingColor": "#44403C",
    "textColor": "#292524",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": false,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "hasPhoto": true,
    "pageMargins": 18,
    "sectionSpacing": 15
  },
  'executive': {
    "template": "executive",
    "headerLayout": "split",
    "headingStyle": "left-bar",
    "entryLayout": "stacked",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "bar",
    "fontFamily": "Inter",
    "bodyFontSize": 10.5,
    "headingFontSize": 13,
    "nameFontSize": 25,
    "fontWeight": "bold",
    "lineHeight": 1.45,
    "textDensity": "normal",
    "accentColor": "#0F172A",
    "headingColor": "#0F172A",
    "textColor": "#1E293B",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "hasPhoto": true,
    "isSidebar": true,
    "sidebarPosition": "left",
    "pageMargins": 18,
    "sectionSpacing": 16
  },
  'statement': {
    "template": "statement",
    "headerLayout": "center",
    "headingStyle": "minimal",
    "entryLayout": "compact",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "none",
    "fontFamily": "Inter",
    "bodyFontSize": 10.5,
    "headingFontSize": 12.5,

    "nameFontSize": 24,
    "fontWeight": "normal",
    "lineHeight": 1.42,
    "textDensity": "compact",
    "accentColor": "#1E293B",
    "headingColor": "#1E293B",
    "textColor": "#334155",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": false,
    "showSectionIcons": false,
    "pageMargins": 18,
    "sectionSpacing": 14
  },
  'creative': {
    "template": "creative",
    "headerLayout": "split",
    "headingStyle": "shaded-pill",
    "entryLayout": "stacked",
    "datePosition": "right",
    "sectionDivider": "none",
    "accentStyle": "bar",
    "fontFamily": "Poppins",
    "bodyFontSize": 10.5,
    "headingFontSize": 13,
    "nameFontSize": 24,
    "fontWeight": "normal",
    "lineHeight": 1.42,
    "textDensity": "normal",
    "accentColor": "#2563EB",
    "headingColor": "#1E40AF",
    "textColor": "#334155",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": false,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "hasPhoto": true,
    "isSidebar": true,
    "sidebarPosition": "left",
    "pageMargins": 18,
    "sectionSpacing": 16
  },
  'pastel': {
    "template": "pastel",
    "headerLayout": "left",
    "headingStyle": "dots",
    "entryLayout": "compact",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "bar",
    "fontFamily": "Poppins",
    "bodyFontSize": 10.5,
    "headingFontSize": 12.5,
    "nameFontSize": 23,
    "fontWeight": "normal",
    "lineHeight": 1.42,
    "textDensity": "normal",
    "accentColor": "#6366F1",
    "headingColor": "#4338CA",
    "textColor": "#334155",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": false,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "hasPhoto": true,
    "pageMargins": 18,
    "sectionSpacing": 15
  },
  'visionary': {
    "template": "visionary",
    "headerLayout": "center",
    "headingStyle": "underlined",
    "entryLayout": "stacked",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "line",
    "fontFamily": "Playfair Display",
    "bodyFontSize": 10.5,
    "headingFontSize": 13,
    "nameFontSize": 24,
    "fontWeight": "normal",
    "lineHeight": 1.45,
    "textDensity": "normal",
    "accentColor": "#C2410C",
    "headingColor": "#9A3412",
    "textColor": "#292524",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": false,
    "uppercaseHeadings": true,
    "showContactIcons": false,
    "showSectionIcons": false,
    "hasPhoto": true,
    "pageMargins": 20,
    "sectionSpacing": 16
  },
  'color-splash': {
    "template": "color-splash",
    "headerLayout": "banner",
    "headingStyle": "shaded-pill",
    "entryLayout": "compact",
    "datePosition": "right",
    "sectionDivider": "none",
    "accentStyle": "bar",
    "fontFamily": "Poppins",
    "bodyFontSize": 10.5,
    "headingFontSize": 13,
    "nameFontSize": 25,
    "fontWeight": "bold",
    "lineHeight": 1.42,
    "textDensity": "normal",
    "accentColor": "#D946EF",
    "headingColor": "#A21CAF",
    "textColor": "#334155",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "hasPhoto": true,
    "pageMargins": 18,
    "sectionSpacing": 15
  },
  'rirekisho': {
    "template": "rirekisho",
    "headerLayout": "split",
    "headingStyle": "boxed",
    "entryLayout": "compact",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "bar",
    "fontFamily": "Inter",
    "bodyFontSize": 10,
    "headingFontSize": 12,
    "nameFontSize": 22,
    "fontWeight": "medium",
    "lineHeight": 1.38,
    "textDensity": "compact",
    "accentColor": "#1E293B",
    "headingColor": "#1E293B",
    "textColor": "#0F172A",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": false,
    "showSectionIcons": false,
    "hasPhoto": true,
    "pageMargins": 16,
    "sectionSpacing": 14
  },
  'shokumukeirekisho': {
    "template": "shokumukeirekisho",
    "headerLayout": "left",
    "headingStyle": "boxed",
    "entryLayout": "compact",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "bar",
    "fontFamily": "Inter",
    "bodyFontSize": 10,
    "headingFontSize": 12,
    "nameFontSize": 22,
    "fontWeight": "medium",
    "lineHeight": 1.38,
    "textDensity": "compact",
    "accentColor": "#334155",
    "headingColor": "#1E293B",
    "textColor": "#0F172A",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": false,
    "showSectionIcons": false,
    "pageMargins": 16,
    "sectionSpacing": 14
  },
  'academic-ats': {
    "template": "academic-ats",
    "headerLayout": "left",
    "headingStyle": "line",
    "entryLayout": "stacked",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "line",
    "fontFamily": "Merriweather",
    "bodyFontSize": 10.5,
    "headingFontSize": 13,
    "nameFontSize": 24,
    "fontWeight": "normal",
    "lineHeight": 1.48,
    "textDensity": "normal",
    "accentColor": "#1E3A8A",
    "headingColor": "#172554",
    "textColor": "#1E293B",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": false,
    "showSectionIcons": false,
    "pageMargins": 20,
    "sectionSpacing": 16
  },
  'momentum-ats': {
    "template": "momentum-ats",
    "headerLayout": "left",
    "headingStyle": "left-bar",
    "entryLayout": "compact",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "bar",
    "fontFamily": "Roboto",
    "bodyFontSize": 10.5,
    "headingFontSize": 12.5,
    "nameFontSize": 23,
    "fontWeight": "medium",
    "lineHeight": 1.4,
    "textDensity": "compact",
    "accentColor": "#0369A1",
    "headingColor": "#075985",
    "textColor": "#1E293B",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "pageMargins": 18,
    "sectionSpacing": 14
  },
  'no-nonsense': {
    "template": "no-nonsense",
    "headerLayout": "banner",
    "headingStyle": "underlined",
    "entryLayout": "compact",
    "datePosition": "right",
    "sectionDivider": "solid",
    "accentStyle": "bar",
    "fontFamily": "Inter",
    "bodyFontSize": 10,
    "headingFontSize": 12.5,
    "nameFontSize": 23,
    "fontWeight": "bold",
    "lineHeight": 1.38,
    "textDensity": "compact",
    "accentColor": "#0F172A",
    "headingColor": "#020617",
    "textColor": "#0F172A",
    "backgroundColor": "#FFFFFF",
    "allCapsHeadings": true,
    "uppercaseHeadings": true,
    "showContactIcons": true,
    "showSectionIcons": false,
    "pageMargins": 16,
    "sectionSpacing": 14
  },
  'flowcv-prism': {
    template: 'flowcv-prism',
    headerLayout: 'left',
    headingStyle: 'shaded-pill',
    entryLayout: 'stacked',
    datePosition: 'right',
    sectionDivider: 'solid',
    accentStyle: 'bar',
    fontFamily: 'Inter',
    bodyFontSize: 10.5,
    headingFontSize: 12.5,
    nameFontSize: 24,
    fontWeight: 'normal',
    lineHeight: 1.42,
    textDensity: 'compact',
    accentColor: '#6366F1',
    headingColor: '#0F172A',
    textColor: '#334155',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: false,
    uppercaseHeadings: true,
    showContactIcons: true,
    showSectionIcons: false,
    pageMargins: 18,
    sectionSpacing: 14,
  },
  'novoresume-executive': {
    template: 'novoresume-executive',
    headerLayout: 'left',
    headingStyle: 'underlined',
    entryLayout: 'stacked',
    datePosition: 'right',
    sectionDivider: 'solid',
    accentStyle: 'bar',
    fontFamily: 'Inter',
    bodyFontSize: 10.5,
    headingFontSize: 13,
    nameFontSize: 24,
    fontWeight: 'medium',
    lineHeight: 1.45,
    textDensity: 'normal',
    accentColor: '#2563EB',
    headingColor: '#1E3A8A',
    textColor: '#334155',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: true,
    uppercaseHeadings: true,
    showContactIcons: true,
    showSectionIcons: false,
    pageMargins: 18,
    sectionSpacing: 16,
  },
  'overleaf-jakes': {
    template: 'overleaf-jakes',
    headerLayout: 'center',
    headingStyle: 'underlined',
    entryLayout: 'compact',
    datePosition: 'right',
    sectionDivider: 'solid',
    accentStyle: 'none',
    fontFamily: 'Inter',
    bodyFontSize: 10,
    headingFontSize: 12,
    nameFontSize: 22,
    fontWeight: 'normal',
    lineHeight: 1.36,
    textDensity: 'compact',
    accentColor: '#000000',
    headingColor: '#000000',
    textColor: '#111827',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: true,
    uppercaseHeadings: true,
    showContactIcons: false,
    showSectionIcons: false,
    pageMargins: 16,
    sectionSpacing: 12,
  },
  'matrix-terminal': {
    template: 'matrix-terminal',
    headerLayout: 'left',
    headingStyle: 'left-bar',
    entryLayout: 'compact',
    datePosition: 'right',
    sectionDivider: 'solid',
    accentStyle: 'bar',
    fontFamily: 'JetBrains Mono',
    bodyFontSize: 10,
    headingFontSize: 12,
    nameFontSize: 22,
    fontWeight: 'medium',
    lineHeight: 1.38,
    textDensity: 'compact',
    accentColor: '#10B981',
    headingColor: '#0F172A',
    textColor: '#1E293B',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: true,
    uppercaseHeadings: true,
    showContactIcons: false,
    showSectionIcons: false,
    pageMargins: 16,
    sectionSpacing: 14,
  },
  'harvard-executive': {
    template: 'harvard-executive',
    headerLayout: 'center',
    headingStyle: 'underlined',
    entryLayout: 'stacked',
    datePosition: 'right',
    sectionDivider: 'solid',
    accentStyle: 'none',
    fontFamily: 'Merriweather',
    bodyFontSize: 10.5,
    headingFontSize: 12.5,
    nameFontSize: 24,
    fontWeight: 'normal',
    lineHeight: 1.45,
    textDensity: 'normal',
    accentColor: '#881337',
    headingColor: '#1E1B4B',
    textColor: '#1E293B',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: true,
    uppercaseHeadings: true,
    showContactIcons: false,
    showSectionIcons: false,
    pageMargins: 20,
    sectionSpacing: 16,
  },
  modern: {
    template: 'modern',
    headerLayout: 'left',
    headingStyle: 'underlined',
    entryLayout: 'stacked',
    datePosition: 'right',
    sectionDivider: 'solid',
    accentStyle: 'bar',
    fontFamily: 'Inter',
    bodyFontSize: 11,
    headingFontSize: 13,
    nameFontSize: 24,
    fontWeight: 'normal',
    lineHeight: 1.45,
    textDensity: 'normal',
    accentColor: '#10B981',
    headingColor: '#0F172A',
    textColor: '#334155',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: false,
    uppercaseHeadings: true,
    showContactIcons: true,
    showSectionIcons: false,
    pageMargins: 20,
    sectionSpacing: 18,
  },
  stockholm: {
    template: 'stockholm',
    headerLayout: 'left',
    headingStyle: 'underlined',
    entryLayout: 'stacked',
    datePosition: 'right',
    sectionDivider: 'solid',
    accentStyle: 'bar',
    fontFamily: 'Inter',
    bodyFontSize: 10.5,
    headingFontSize: 13,
    nameFontSize: 24,
    fontWeight: 'normal',
    lineHeight: 1.42,
    textDensity: 'compact',
    accentColor: '#0284C7',
    headingColor: '#0F172A',
    textColor: '#334155',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: false,
    uppercaseHeadings: true,
    showContactIcons: true,
    showSectionIcons: false,
    pageMargins: 16,
    sectionSpacing: 16,
  },
  ats: {
    template: 'ats',
    headerLayout: 'left',
    headingStyle: 'underlined',
    entryLayout: 'stacked',
    datePosition: 'right',
    sectionDivider: 'solid',
    accentStyle: 'none',
    fontFamily: 'Inter',
    bodyFontSize: 10.5,
    headingFontSize: 12.5,
    nameFontSize: 22,
    fontWeight: 'normal',
    lineHeight: 1.4,
    textDensity: 'compact',
    accentColor: '#000000',
    headingColor: '#000000',
    textColor: '#111827',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: true,
    uppercaseHeadings: true,
    showContactIcons: false,
    showSectionIcons: false,
    pageMargins: 18,
    sectionSpacing: 14,
  },
  'precision-ats': {
    template: 'precision-ats',
    headerLayout: 'left',
    headingStyle: 'underlined',
    entryLayout: 'compact',
    datePosition: 'right',
    sectionDivider: 'solid',
    accentStyle: 'none',
    fontFamily: 'Inter',
    bodyFontSize: 10,
    headingFontSize: 12,
    nameFontSize: 20,
    fontWeight: 'normal',
    lineHeight: 1.35,
    textDensity: 'compact',
    accentColor: '#000000',
    headingColor: '#000000',
    textColor: '#111827',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: true,
    uppercaseHeadings: true,
    showContactIcons: false,
    showSectionIcons: false,
    pageMargins: 15,
    sectionSpacing: 12,
  },
  professional: {
    template: 'professional',
    headerLayout: 'badge',
    headingStyle: 'shaded-pill',
    entryLayout: 'stacked',
    datePosition: 'right',
    sectionDivider: 'solid',
    accentStyle: 'bar',
    fontFamily: 'Inter',
    bodyFontSize: 10.5,
    headingFontSize: 13,
    nameFontSize: 24,
    fontWeight: 'medium',
    lineHeight: 1.45,
    textDensity: 'normal',
    accentColor: '#4F46E5',
    headingColor: '#1E1B4B',
    textColor: '#334155',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: false,
    uppercaseHeadings: true,
    showContactIcons: true,
    showSectionIcons: false,
    pageMargins: 18,
    sectionSpacing: 16,
  },
  minimal: {
    template: 'minimal',
    headerLayout: 'left',
    headingStyle: 'minimal',
    entryLayout: 'compact',
    datePosition: 'right',
    sectionDivider: 'solid',
    accentStyle: 'none',
    fontFamily: 'Inter',
    bodyFontSize: 10.5,
    headingFontSize: 12.5,
    nameFontSize: 22,
    fontWeight: 'normal',
    lineHeight: 1.4,
    textDensity: 'compact',
    accentColor: '#0284C7',
    headingColor: '#0F172A',
    textColor: '#334155',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: false,
    uppercaseHeadings: true,
    showContactIcons: true,
    showSectionIcons: false,
    pageMargins: 18,
    sectionSpacing: 14,
  },
  technical: {
    template: 'technical',
    headerLayout: 'split',
    headingStyle: 'left-bar',
    entryLayout: 'compact',
    datePosition: 'right',
    sectionDivider: 'solid',
    accentStyle: 'bar',
    fontFamily: 'Inter',
    bodyFontSize: 10.5,
    headingFontSize: 13,
    nameFontSize: 24,
    fontWeight: 'medium',
    lineHeight: 1.4,
    textDensity: 'compact',
    accentColor: '#10B981',
    headingColor: '#064E3B',
    textColor: '#1E293B',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: false,
    uppercaseHeadings: true,
    showContactIcons: true,
    showSectionIcons: true,
    pageMargins: 16,
    sectionSpacing: 15,
  },
  fresher: {
    template: 'fresher',
    headerLayout: 'left',
    headingStyle: 'underlined',
    entryLayout: 'stacked',
    datePosition: 'right',
    sectionDivider: 'colored',
    accentStyle: 'bar',
    fontFamily: 'Poppins',
    bodyFontSize: 10.5,
    headingFontSize: 13,
    nameFontSize: 24,
    fontWeight: 'normal',
    lineHeight: 1.45,
    textDensity: 'normal',
    accentColor: '#D97706',
    headingColor: '#78350F',
    textColor: '#334155',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: false,
    uppercaseHeadings: true,
    showContactIcons: true,
    showSectionIcons: false,
    pageMargins: 18,
    sectionSpacing: 16,
  },
  'two-column': {
    template: 'two-column',
    headerLayout: 'left',
    headingStyle: 'shaded-pill',
    entryLayout: 'compact',
    datePosition: 'right',
    sectionDivider: 'none',
    accentStyle: 'bar',
    fontFamily: 'Poppins',
    bodyFontSize: 10.5,
    headingFontSize: 12.5,
    nameFontSize: 22,
    fontWeight: 'normal',
    lineHeight: 1.4,
    textDensity: 'compact',
    accentColor: '#4F46E5',
    headingColor: '#1E1B4B',
    textColor: '#334155',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: false,
    uppercaseHeadings: true,
    showContactIcons: true,
    showSectionIcons: false,
    pageMargins: 16,
    sectionSpacing: 15,
  },
  classic: {
    template: 'classic',
    headerLayout: 'center',
    headingStyle: 'underlined',
    entryLayout: 'stacked',
    datePosition: 'right',
    sectionDivider: 'solid',
    accentStyle: 'line',
    fontFamily: 'Merriweather',
    bodyFontSize: 10.5,
    headingFontSize: 13,
    nameFontSize: 24,
    fontWeight: 'normal',
    lineHeight: 1.5,
    textDensity: 'normal',
    accentColor: '#0F172A',
    headingColor: '#0F172A',
    textColor: '#334155',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: false,
    uppercaseHeadings: true,
    showContactIcons: false,
    showSectionIcons: false,
    pageMargins: 20,
    sectionSpacing: 18,
  },
  'corporate-berlin': {
    template: 'corporate-berlin',
    headerLayout: 'left',
    headingStyle: 'left-bar',
    entryLayout: 'stacked',
    datePosition: 'right',
    sectionDivider: 'solid',
    accentStyle: 'bar',
    fontFamily: 'Roboto',
    bodyFontSize: 10.5,
    headingFontSize: 13,
    nameFontSize: 24,
    fontWeight: 'medium',
    lineHeight: 1.45,
    textDensity: 'normal',
    accentColor: '#0F172A',
    headingColor: '#0F172A',
    textColor: '#1E293B',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: true,
    uppercaseHeadings: true,
    showContactIcons: true,
    showSectionIcons: false,
    pageMargins: 18,
    sectionSpacing: 16,
  },
  'tokyo-modern': {
    template: 'tokyo-modern',
    headerLayout: 'badge',
    headingStyle: 'shaded-pill',
    entryLayout: 'compact',
    datePosition: 'right',
    sectionDivider: 'none',
    accentStyle: 'bar',
    fontFamily: 'Poppins',
    bodyFontSize: 10.5,
    headingFontSize: 13,
    nameFontSize: 24,
    fontWeight: 'normal',
    lineHeight: 1.42,
    textDensity: 'normal',
    accentColor: '#6366F1',
    headingColor: '#312E81',
    textColor: '#334155',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: false,
    uppercaseHeadings: true,
    showContactIcons: true,
    showSectionIcons: false,
    pageMargins: 16,
    sectionSpacing: 16,
  },
  'cambridge-scholar': {
    template: 'cambridge-scholar',
    headerLayout: 'center',
    headingStyle: 'minimal',
    entryLayout: 'compact',
    datePosition: 'inline',
    sectionDivider: 'dotted',
    accentStyle: 'line',
    fontFamily: 'Playfair Display',
    bodyFontSize: 10.5,
    headingFontSize: 13.5,
    nameFontSize: 26,
    fontWeight: 'normal',
    lineHeight: 1.45,
    textDensity: 'normal',
    accentColor: '#0284C7',
    headingColor: '#0C4A6E',
    textColor: '#374151',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: true,
    uppercaseHeadings: true,
    showContactIcons: false,
    showSectionIcons: false,
    pageMargins: 20,
    sectionSpacing: 18,
  },
  toronto: {
    template: 'toronto',
    headerLayout: 'center',
    headingStyle: 'minimal',
    entryLayout: 'stacked',
    datePosition: 'right',
    sectionDivider: 'solid',
    accentStyle: 'none',
    fontFamily: 'Inter',
    bodyFontSize: 11,
    headingFontSize: 13,
    nameFontSize: 26,
    fontWeight: 'normal',
    lineHeight: 1.45,
    textDensity: 'normal',
    accentColor: '#0F172A',
    headingColor: '#0F172A',
    textColor: '#334155',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: true,
    uppercaseHeadings: true,
    showContactIcons: false,
    showSectionIcons: false,
    pageMargins: 22,
    sectionSpacing: 18,
  },
  dublin: {
    template: 'dublin',
    headerLayout: 'split',
    headingStyle: 'left-bar',
    entryLayout: 'stacked',
    datePosition: 'right',
    sectionDivider: 'solid',
    accentStyle: 'bar',
    fontFamily: 'Poppins',
    bodyFontSize: 10.5,
    headingFontSize: 13,
    nameFontSize: 24,
    fontWeight: 'normal',
    lineHeight: 1.42,
    textDensity: 'normal',
    accentColor: '#2563EB',
    headingColor: '#1E3A8A',
    textColor: '#334155',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: false,
    uppercaseHeadings: true,
    showContactIcons: true,
    showSectionIcons: false,
    pageMargins: 18,
    sectionSpacing: 16,
  },
  sydney: {
    template: 'sydney',
    headerLayout: 'banner',
    headingStyle: 'shaded-pill',
    entryLayout: 'stacked',
    datePosition: 'right',
    sectionDivider: 'none',
    accentStyle: 'bar',
    fontFamily: 'Poppins',
    bodyFontSize: 10.5,
    headingFontSize: 13,
    nameFontSize: 24,
    fontWeight: 'normal',
    lineHeight: 1.42,
    textDensity: 'normal',
    accentColor: '#4F46E5',
    headingColor: '#1E1B4B',
    textColor: '#334155',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: false,
    uppercaseHeadings: true,
    showContactIcons: true,
    showSectionIcons: false,
    pageMargins: 18,
    sectionSpacing: 16,
  },
  amsterdam: {
    template: 'amsterdam',
    headerLayout: 'left',
    headingStyle: 'shaded-pill',
    entryLayout: 'compact',
    datePosition: 'right',
    sectionDivider: 'colored',
    accentStyle: 'bar',
    fontFamily: 'Roboto',
    bodyFontSize: 10.5,
    headingFontSize: 12.5,
    nameFontSize: 22,
    fontWeight: 'normal',
    lineHeight: 1.4,
    textDensity: 'compact',
    accentColor: '#D97706',
    headingColor: '#78350F',
    textColor: '#334155',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: false,
    uppercaseHeadings: true,
    showContactIcons: true,
    showSectionIcons: false,
    pageMargins: 16,
    sectionSpacing: 15,
  },
  moscow: {
    template: 'moscow',
    headerLayout: 'left',
    headingStyle: 'left-bar',
    entryLayout: 'stacked',
    datePosition: 'right',
    sectionDivider: 'solid',
    accentStyle: 'bar',
    fontFamily: 'Inter',
    bodyFontSize: 10.5,
    headingFontSize: 13,
    nameFontSize: 24,
    fontWeight: 'medium',
    lineHeight: 1.42,
    textDensity: 'compact',
    accentColor: '#0F172A',
    headingColor: '#0F172A',
    textColor: '#1E293B',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: true,
    uppercaseHeadings: true,
    showContactIcons: false,
    showSectionIcons: false,
    pageMargins: 18,
    sectionSpacing: 16,
  },
  vienna: {
    template: 'vienna',
    headerLayout: 'split',
    headingStyle: 'underlined',
    entryLayout: 'stacked',
    datePosition: 'right',
    sectionDivider: 'solid',
    accentStyle: 'bar',
    fontFamily: 'Poppins',
    bodyFontSize: 10.5,
    headingFontSize: 13,
    nameFontSize: 24,
    fontWeight: 'normal',
    lineHeight: 1.42,
    textDensity: 'normal',
    accentColor: '#059669',
    headingColor: '#064E3B',
    textColor: '#334155',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: false,
    uppercaseHeadings: true,
    showContactIcons: true,
    showSectionIcons: false,
    pageMargins: 18,
    sectionSpacing: 16,
  },
  london: {
    template: 'london',
    headerLayout: 'center',
    headingStyle: 'underlined',
    entryLayout: 'stacked',
    datePosition: 'right',
    sectionDivider: 'solid',
    accentStyle: 'line',
    fontFamily: 'Merriweather',
    bodyFontSize: 10.5,
    headingFontSize: 13,
    nameFontSize: 24,
    fontWeight: 'normal',
    lineHeight: 1.5,
    textDensity: 'normal',
    accentColor: '#1E293B',
    headingColor: '#0F172A',
    textColor: '#334155',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: false,
    uppercaseHeadings: true,
    showContactIcons: true,
    showSectionIcons: false,
    pageMargins: 20,
    sectionSpacing: 18,
  },
  milan: {
    template: 'milan',
    headerLayout: 'center',
    headingStyle: 'minimal',
    entryLayout: 'compact',
    datePosition: 'inline',
    sectionDivider: 'dotted',
    accentStyle: 'line',
    fontFamily: 'Playfair Display',
    bodyFontSize: 10.5,
    headingFontSize: 13.5,
    nameFontSize: 26,
    fontWeight: 'normal',
    lineHeight: 1.45,
    textDensity: 'normal',
    accentColor: '#831843',
    headingColor: '#500724',
    textColor: '#374151',
    backgroundColor: '#FFFFFF',
    allCapsHeadings: true,
    uppercaseHeadings: true,
    showContactIcons: false,
    showSectionIcons: false,
    pageMargins: 20,
    sectionSpacing: 18,
  },
};

export const getTemplateDefaultDesign = (templateId = 'modern') => {
  const preset = TEMPLATE_PRESETS[templateId] || TEMPLATE_PRESETS.modern;
  return {
    ...DEFAULT_DESIGN,
    ...preset,
    template: templateId,
  };
};

/**
 * Clean pristine blank initial resume for building step by step from scratch
 */
/**
 * Detects whether a string or field is dummy demo placeholder data
 */
export const isDummyValue = (val) => {
  if (!val) return false;
  const str = String(val).trim().toLowerCase();
  return (
    str === 'alex chen' ||
    str === 'alex' ||
    str === 'alex morgan' ||
    str === 'sarah recruiter' ||
    str === 'prof. david vance' ||
    str === 'alex.chen@skillverse.edu' ||
    str === 'alex.morgan@example.com' ||
    str === 'student.user@skillverse.edu' ||
    str === '+91 98765 43210' ||
    str === '98765 43210' ||
    str === '+1 (415) 555-0192' ||
    str === '+1 (555) 000-0000' ||
    str === '(555) 000-0000' ||
    str === '555-0000' ||
    str === '+1 555 000 0000' ||
    str === '000-0000' ||
    str === '123-456-7890' ||
    str.includes('555-0000') ||
    str.includes('555-0192') ||
    str.includes('000-0000') ||
    str === 'bengaluru, karnataka, india' ||
    str === 'san francisco, ca' ||
    str.includes('aspiring sde') ||
    str.includes('distributed systems & cloud platforms') ||
    str.includes('distributed systems') ||
    str.includes('passionate computer science senior') ||
    str.includes('proactive full-stack software engineer with 3+ years') ||
    str.includes('results-oriented engineer with 6+ years') ||
    str.includes('alexchen.dev') ||
    str.includes('alexchen-dev') ||
    str.includes('alex-chen') ||
    str.includes('alex-morgan') ||
    str.includes('alexmorgan.dev')
  );
};

/**
 * Strips out pre-filled dummy mock data (Alex Chen, Razorpay, HyperScale, NIT, AWS certification,
 * Smart India Hackathon, DistriCache, placeholder phone/bio) so that choosing a template
 * gives the user a clean, blank slate or preserves only their genuine information.
 */
export const sanitizeResumeData = (resume) => {
  if (!resume) return resume;

  const p = { ...(resume.personal || {}) };

  // Clear dummy personal fields
  if (isDummyValue(p.fullName)) p.fullName = '';
  if (isDummyValue(p.email)) p.email = '';
  if (isDummyValue(p.phone)) p.phone = '';
  if (isDummyValue(p.location)) p.location = '';
  if (isDummyValue(p.headline)) p.headline = '';
  if (isDummyValue(p.website)) p.website = '';
  if (isDummyValue(p.github)) p.github = '';
  if (isDummyValue(p.linkedin)) p.linkedin = '';
  if (isDummyValue(p.portfolio)) p.portfolio = '';

  // Clear dummy summary
  let summary = resume.summary || '';
  if (isDummyValue(summary)) {
    summary = '';
  }

  // Clear dummy experience (Razorpay Tech Labs, HyperScale, Nova Digital, CloudScale, DataSync, etc.)
  const experience = (resume.experience || []).filter((exp) => {
    const comp = (exp.company || '').toLowerCase();
    const id = exp.id || '';
    if (id === 'exp_1' || id === 'exp_2' || id === 'exp-1' || id === 'exp-2') return false;
    if (
      comp.includes('razorpay') ||
      comp.includes('nit center') ||
      comp.includes('hyperscale') ||
      comp.includes('nova digital') ||
      comp.includes('cloudscale') ||
      comp.includes('datasync')
    ) {
      return false;
    }
    return true;
  });

  // Clear dummy education (National Institute of Technology, Delhi Public School, Berkeley)
  const education = (resume.education || []).filter((edu) => {
    const inst = (edu.institution || '').toLowerCase();
    const id = edu.id || '';
    if (id === 'edu_1' || id === 'edu_2' || id === 'edu_3' || id === 'edu-1' || id === 'edu-2') return false;
    if (
      inst.includes('national institute of technology') ||
      inst.includes('delhi public school') ||
      inst.includes('berkeley')
    ) {
      return false;
    }
    return true;
  });

  // Clear dummy skills (default demo categories or mock example sets)
  let skills = resume.skills || [];
  const isDefaultSkills =
    skills.length === 4 &&
    skills[0]?.id === 'sk_cat_1' &&
    skills[0]?.category === 'Languages & Core';
  const isExampleSkills =
    skills.length === 3 &&
    skills[0]?.category === 'Frontend & UI' &&
    skills[0]?.skills?.includes('React.js') &&
    skills[1]?.category === 'Backend & Core';
  if (isDefaultSkills || isExampleSkills) {
    skills = [{ id: 'sk_cat_1', category: 'Technical Skills', skills: [] }];
  }

  // Clear dummy projects (SkillVerse AI, DistriCache, DocuRAG, OpenMetrics)
  const projects = (resume.projects || []).filter((proj) => {
    const title = (proj.title || '').toLowerCase();
    const id = proj.id || '';
    if (id === 'proj_1' || id === 'proj_2' || id === 'proj_3' || id === 'proj-1' || id === 'proj-2') return false;
    if (
      title.includes('skillverse ai') ||
      title.includes('districache') ||
      title.includes('docurag') ||
      title.includes('openmetrics')
    ) {
      return false;
    }
    return true;
  });

  // Clear dummy certifications (AWS Certified Developer)
  const certifications = (resume.certifications || []).filter((cert) => {
    const name = (cert.name || '').toLowerCase();
    const id = cert.id || '';
    if (id === 'cert_1' || id === 'cert-1' || id === 'cert-2') return false;
    if (name.includes('aws certified') || name.includes('meta front-end')) return false;
    return true;
  });

  // Clear dummy achievements (Smart India Hackathon, LeetCode Knight)
  const achievements = (resume.achievements || []).filter((ach) => {
    const title = (ach.title || '').toLowerCase();
    const id = ach.id || '';
    if (id === 'ach_1' || id === 'ach-1' || id === 'ach_2') return false;
    if (title.includes('leetcode knight') || title.includes('smart india hackathon') || title.includes('national hackathon')) return false;
    return true;
  });

  // Clear dummy courses (Distributed Systems)
  const courses = (resume.courses || []).filter((crs) => {
    const name = (crs.title || crs.name || '').toLowerCase();
    const id = crs.id || '';
    if (id === 'crs_1' || id === 'crs-1' || id === 'crs_2') return false;
    if (name.includes('distributed systems') || name.includes('deep learning')) return false;
    return true;
  });

  // Clear dummy extracurricular & publications
  const extracurricular = (resume.extracurricular || []).filter((ex) => {
    const id = ex.id || '';
    return id !== 'extra_1';
  });
  const publications = (resume.publications || []).filter((pub) => {
    const id = pub.id || '';
    return id !== 'pub_1';
  });

  return {
    ...resume,
    isRoleStarter: false,
    personal: p,
    summary,
    experience,
    education,
    skills,
    projects,
    certifications,
    achievements,
    courses,
    extracurricular,
    publications,
  };
};

export const createBlankResume = (title = 'New Resume') => ({
  id: `res_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
  title,
  createdAt: new Date().toISOString(),
  lastUpdated: new Date().toISOString(),
  design: { ...DEFAULT_DESIGN },
  sectionOrder: [
    'personal',
    'summary',
    'education',
    'experience',
    'skills',
    'projects',
    'certifications',
    'achievements',
    'languages',
  ],
  sectionVisibility: {
    personal: true,
    summary: true,
    education: true,
    experience: true,
    skills: true,
    projects: true,
    certifications: true,
    achievements: true,
    languages: true,
    courses: false,
    extracurricular: false,
    publications: false,
  },
  personal: {
    fullName: '',
    headline: '',
    email: '',
    phone: '',
    location: '',
    website: '',
    github: '',
    linkedin: '',
    portfolio: '',
    photo: '',
  },
  summary: '',
  education: [],
  skills: [],
  experience: [],
  projects: [],
  certifications: [],
  achievements: [],
  languages: [],
  courses: [],
  extracurricular: [],
  publications: [],
  customSections: [],
  isSavedByUser: false,
  isImported: false,
  isRoleStarter: false,
});

/**
 * Checks whether the resume has genuine, user-entered content (ignoring dummy mock values)
 */
export const hasRealUserContent = (resume) => {
  if (!resume || typeof resume !== 'object') return false;
  const sanitized = sanitizeResumeData(resume);
  const p = sanitized.personal || {};
  const hasRealPersonal = [
    p.headline,
    p.phone,
    p.location,
    p.website,
    p.github,
    p.linkedin,
    p.portfolio,
  ].some((v) => typeof v === 'string' && v.trim().length > 0 && !isDummyValue(v));

  if (hasRealPersonal) return true;
  if (typeof sanitized.summary === 'string' && sanitized.summary.trim().length > 0 && !isDummyValue(sanitized.summary)) return true;
  if ((sanitized.experience || []).length > 0) return true;
  if ((sanitized.education || []).length > 0) return true;
  if ((sanitized.projects || []).length > 0) return true;
  if ((sanitized.certifications || []).length > 0) return true;
  if ((sanitized.achievements || []).length > 0) return true;
  if ((sanitized.skills || []).some((cat) => (cat?.skills || cat?.items || []).length > 0)) return true;
  return false;
};

export const hasResumeUserContent = (resume) => {
  return hasRealUserContent(resume);
};

/**
 * Clean default initial resume template populated with professional sample data
 */
export const createDefaultResume = (title = 'Software Engineer Resume', personalDefaults = {}) => ({
  id: `res_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
  title,
  createdAt: new Date().toISOString(),
  lastUpdated: new Date().toISOString(),
  design: { ...DEFAULT_DESIGN },
  sectionOrder: [
    'personal',
    'summary',
    'experience',
    'education',
    'skills',
    'projects',
    'certifications',
    'achievements',
    'courses',
    'extracurricular',
    'publications',
  ],
  sectionVisibility: {
    personal: true,
    summary: true,
    experience: true,
    education: true,
    skills: true,
    projects: true,
    certifications: true,
    achievements: true,
    languages: false,
    courses: true,
    extracurricular: false,
    publications: false,
  },
  personal: {
    fullName: personalDefaults.fullName || personalDefaults.name || 'Alex Chen',
    headline: personalDefaults.headline || 'Full-Stack Developer & Distributed Systems Engineer',
    email: personalDefaults.email || 'alex.chen@skillverse.edu',
    phone: personalDefaults.phone || '+91 98765 43210',
    location: personalDefaults.location || 'Bengaluru, Karnataka, India',
    website: personalDefaults.website || 'https://alexchen.dev',
    github: personalDefaults.github || 'https://github.com/alexchen-dev',
    linkedin: personalDefaults.linkedin || 'https://linkedin.com/in/alexchen-dev',
    portfolio: personalDefaults.portfolio || 'https://skillverse.ai/p/alex-chen',
  },
  summary:
    personalDefaults.bio ||
    'Passionate Computer Science senior with 2+ years of hands-on experience designing high-throughput distributed backends, microservices, and reactive full-stack web applications. Proven track record in reducing system latency by 34% and engineering fault-tolerant webhook architectures. Consistently active in competitive algorithmic problem solving with 140+ verified solves.',
  education: [
    {
      id: 'edu_1',
      institution: 'National Institute of Technology (NIT)',
      degree: 'Bachelor of Technology (B.Tech)',
      fieldOfStudy: 'Computer Science & Engineering',
      location: 'Bengaluru, India',
      startDate: '2022',
      endDate: '2026',
      score: '8.92 / 10.0 CGPA',
      description: 'Dean’s Honor List. Core coursework: Distributed Systems, Advanced Algorithms, Database Internals, Computer Networks.',
    },
    {
      id: 'edu_2',
      institution: 'Delhi Public School, R.K. Puram',
      degree: 'Senior Secondary (Class XII)',
      fieldOfStudy: 'CBSE Science (PCM)',
      location: 'New Delhi, India',
      startDate: '2020',
      endDate: '2022',
      score: '95.4%',
      description: 'Merit Certificate in Computer Science (Python/SQL) and Mathematics Olympiad State Rank 14.',
    },
  ],
  skills: [
    {
      id: 'sk_cat_1',
      category: 'Languages & Core',
      skills: ['JavaScript (ES6+)', 'TypeScript', 'Python', 'C++', 'SQL', 'Go (Basics)'],
    },
    {
      id: 'sk_cat_2',
      category: 'Frameworks & Frontend',
      skills: ['React.js', 'Next.js', 'Tailwind CSS', 'Redux Toolkit', 'Zustand', 'HTML5/CSS3'],
    },
    {
      id: 'sk_cat_3',
      category: 'Backend & Cloud',
      skills: ['Node.js', 'Express', 'FastAPI', 'Cloud Firestore', 'PostgreSQL', 'Redis', 'Docker'],
    },
    {
      id: 'sk_cat_4',
      category: 'DevOps & Tooling',
      skills: ['Git/GitHub', 'CI/CD Pipelines', 'Linux CLI', 'Kafka', 'Jest/Vitest', 'Postman'],
    },
  ],
  experience: [
    {
      id: 'exp_1',
      position: 'Software Engineering Intern',
      company: 'Razorpay Tech Labs',
      location: 'Bengaluru, India',
      employmentType: 'Internship',
      startDate: 'May 2025',
      endDate: 'Aug 2025',
      currentlyWorking: false,
      responsibilities: [
        'Architected an idempotent payment webhook retry pipeline utilizing Node.js, Redis, and Kafka, reducing event failure by 34%.',
        'Implemented distributed circuit breaker fallbacks for third-party banking gateways handling 12,000+ requests/minute.',
        'Authored 45+ unit and integration tests using Vitest, boosting code coverage from 68% to 91%.',
      ],
      technologies: ['Node.js', 'Express', 'Redis', 'Kafka', 'PostgreSQL', 'Docker'],
    },
    {
      id: 'exp_2',
      position: 'Undergraduate AI Research Fellow',
      company: 'NIT Center for Artificial Intelligence',
      location: 'Bengaluru, India',
      employmentType: 'Part-time',
      startDate: 'Jan 2025',
      endDate: 'Apr 2025',
      currentlyWorking: false,
      responsibilities: [
        'Fine-tuned open-source small language models for multi-hop academic question answering using quantized LoRA adapters.',
        'Engineered semantic document chunking algorithms and evaluated RAG retrieval precision against dense vector indexes.',
        'Co-authored research paper on domain-adapted student learning assistants submitted to IEEE EdTech.',
      ],
      technologies: ['Python', 'PyTorch', 'Hugging Face', 'FastAPI', 'ChromaDB'],
    },
  ],
  projects: [
    {
      id: 'proj_1',
      title: 'SkillVerse AI — EdTech & Placement Ecosystem',
      description: 'End-to-end full-stack SaaS platform integrating Monaco DSA code editor, deterministic test runner, ATS resume heuristics, and campus placement management.',
      technologies: ['React', 'Node.js', 'Firestore', 'Tailwind CSS', 'Vite', 'Zustand'],
      github: 'https://github.com/alexchen-dev/skillverse-ai',
      liveDemo: 'https://skillverse.ai',
      duration: 'Aug 2025 - Present',
    },
    {
      id: 'proj_2',
      title: 'DistriCache — In-Memory Distributed Cache',
      description: 'Distributed key-value store with consistent hashing, LRU-K cache eviction policy, Raft leader election, and sub-millisecond p99 latency benchmarks.',
      technologies: ['C++', 'gRPC', 'Docker', 'Linux Systems', 'Redis'],
      github: 'https://github.com/alexchen-dev/districache',
      liveDemo: 'https://districache.dev',
      duration: 'Mar 2025 - May 2025',
    },
    {
      id: 'proj_3',
      title: 'DocuRAG — Semantic Document Query Engine',
      description: 'Retrieval-augmented generation engine supporting academic PDFs, vector embeddings, reciprocal rank fusion, and precise citation extraction.',
      technologies: ['Python', 'FastAPI', 'Gemini API', 'PostgreSQL', 'Docker'],
      github: 'https://github.com/alexchen-dev/docu-rag',
      liveDemo: 'https://docurag.app',
      duration: 'Nov 2024 - Jan 2025',
    },
  ],
  achievements: [
    {
      id: 'ach_1',
      title: 'LeetCode Knight (2048 Rating)',
      issuer: 'LeetCode Global Contests',
      date: 'Sep 2025',
      description: 'Ranked in the top 2.5% globally with 140+ verified medium/hard algorithmic solutions solved.',
    },
    {
      id: 'ach_2',
      title: '1st Place — National Hackathon 2025',
      issuer: 'ACM Student Chapter',
      date: 'Feb 2025',
      description: 'Engineered a disaster-relief offline mesh networking mobile app competing against 120+ university teams.',
    },
  ],
  certifications: [
    {
      id: 'cert_1',
      name: 'AWS Certified Cloud Practitioner',
      issuer: 'Amazon Web Services',
      issueDate: 'Jul 2025',
      expirationDate: 'Jul 2028',
      credentialId: 'AWS-CCP-984210',
      credentialUrl: 'https://aws.amazon.com/verification',
    },
    {
      id: 'cert_2',
      name: 'Meta Front-End Developer Specialization',
      issuer: 'Coursera & Meta',
      issueDate: 'Mar 2025',
      expirationDate: '',
      credentialId: 'META-FE-55319',
      credentialUrl: 'https://coursera.org/verify/meta-fe',
    },
  ],
  courses: [
    {
      id: 'crs_1',
      title: 'Distributed Systems & Cloud Computing (CS-402)',
      institution: 'NIT Department of Computer Science',
      date: 'May 2025',
      skillsLearned: 'Raft Consensus, MapReduce, CAP Theorem, Paxos',
      certificateUrl: '',
    },
    {
      id: 'crs_2',
      title: 'Modern Deep Learning & LLM Fine-Tuning',
      institution: 'DeepLearning.AI',
      date: 'Feb 2025',
      skillsLearned: 'Transformers, LoRA, Quantization, Vector Search',
      certificateUrl: 'https://coursera.org/verify/dl-llm',
    },
  ],
  extracurricular: [
    {
      id: 'extra_1',
      role: 'Lead Technical Coordinator',
      organization: 'Google Developer Student Clubs (GDSC NIT)',
      date: '2024 - 2025',
      description: 'Mentored 200+ junior students in full-stack web engineering and hosted 6 hands-on workshops on React and Docker.',
    },
  ],
  publications: [
    {
      id: 'pub_1',
      title: 'Adaptive RAG Architectures for Automated Engineering Syllabus Question-Answering',
      publisher: 'IEEE International Conference on Educational Technologies',
      date: '2025',
      link: 'https://doi.org/10.1109/edtech.2025.019',
      summary: 'Investigated chunking strategies and reciprocal rank fusion to optimize accuracy of RAG in technical coursework.',
    },
  ],
  languages: [],
  customSections: [],
});

/**
 * Get current user identifier safely
 */
export const getCurrentUserId = () => {
  return auth?.currentUser?.uid || 'guest_student';
};

/**
 * Determines whether a resume contains genuine user-added data or is imported,
 * rather than an untouched generic initial draft.
 * STRICT: Only resumes that are explicitly imported OR explicitly saved/built by the user
 * are considered meaningful and allowed on the dashboard.
 */
export const isResumeMeaningful = (resume) => {
  if (!resume || !resume.id) return false;
  // 1. Explicitly imported resumes are ALWAYS meaningful
  if (resume.isImported) return true;

  // 2. Explicitly saved/built by user or contains genuine user content (never drop drafts!)
  if (resume.isSavedByUser) return true;
  if (hasResumeUserContent(resume)) return true;

  // 3. Title check for imported tokens
  const title = (resume.title || '').trim().toLowerCase();
  if (
    title.includes('imported') ||
    title.includes('(import)') ||
    title.includes('- cv') ||
    title.includes('portfolio')
  ) {
    return true;
  }

  // Generic unbuilt drafts (e.g. "My Resume", "New Resume", default template clicks) are strictly unbuilt
  return false;
};

/**
 * Save resume locally
 */
export const saveResumeLocally = (userId, resume) => {
  try {
    const key = `${STORAGE_PREFIX}${userId}_${resume.id}`;
    localStorage.setItem(key, JSON.stringify(resume));
    localStorage.setItem(`${STORAGE_PREFIX}${userId}_active_id`, resume.id);

    // Also update catalog list of resumes ONLY if meaningful (imported or built/saved)
    const catalogKey = `${STORAGE_PREFIX}${userId}_catalog`;
    let catalog = [];
    try {
      catalog = JSON.parse(localStorage.getItem(catalogKey) || '[]');
    } catch (e) {
      catalog = [];
    }

    const isMeaningful = isResumeMeaningful(resume);
    const existingIdx = catalog.findIndex((r) => r.id === resume.id);

    if (isMeaningful) {
      const itemSummary = {
        id: resume.id,
        title: resume.title,
        lastUpdated: resume.lastUpdated || new Date().toISOString(),
        template: resume.design?.template || 'modern',
        isImported: Boolean(resume.isImported),
        isSavedByUser: Boolean(resume.isSavedByUser),
      };
      if (existingIdx >= 0) {
        catalog[existingIdx] = itemSummary;
      } else {
        catalog.unshift(itemSummary);
      }
      localStorage.setItem(catalogKey, JSON.stringify(catalog));
    } else if (existingIdx >= 0) {
      // If it exists in catalog but is not meaningful, remove it immediately!
      catalog.splice(existingIdx, 1);
      localStorage.setItem(catalogKey, JSON.stringify(catalog));
    }
  } catch (err) {
    console.warn('LocalStorage save error:', err);
  }
};

/**
 * Load resume locally
 */
export const loadResumeLocally = (userId, resumeId) => {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined' || !localStorage) return null;
  try {
    if (!resumeId) {
      resumeId = localStorage.getItem(`${STORAGE_PREFIX}${userId}_active_id`);
    }
    if (!resumeId) return null;
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${userId}_${resumeId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    parsed.design = normalizeResumeDesign(parsed.design);
    return parsed;
  } catch (err) {
    console.warn('LocalStorage load error:', err);
    return null;
  }
};

/**
 * Load all resumes catalog for user locally.
 * Filters strictly to guarantee that unbuilt generic drafts are purged immediately.
 */
export const loadResumesCatalogLocally = (userId) => {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined' || !localStorage) return [];
  try {
    const catalogKey = `${STORAGE_PREFIX}${userId}_catalog`;
    const raw = localStorage.getItem(catalogKey);
    if (!raw) return [];
    let list = [];
    try {
      list = JSON.parse(raw);
    } catch (e) {
      list = [];
    }
    if (!Array.isArray(list)) return [];

    // Filter strictly: only imported or explicitly saved resumes
    const cleanList = list.filter((item) => {
      if (item.isImported || item.isSavedByUser) return true;
      const title = (item.title || '').trim().toLowerCase();
      return title.includes('imported') || title.includes('(import)') || title.includes('- cv');
    });

    // If unmeaningful drafts were pruned, write clean list back immediately
    if (cleanList.length !== list.length) {
      localStorage.setItem(catalogKey, JSON.stringify(cleanList));
    }

    return cleanList;
  } catch (err) {
    return [];
  }
};

/**
 * Save resume to Firestore with fallback
 */
export const saveResumeToFirestore = async (userId, resume) => {
  const updatedResume = {
    ...resume,
    lastUpdated: new Date().toISOString(),
  };

  // Always save locally first for instantaneous responsiveness
  saveResumeLocally(userId, updatedResume);

  const db = getDb();
  if (!db || userId === 'guest_student') {
    return { success: true, localOnly: true, data: updatedResume };
  }

  try {
    const resumeDocRef = doc(db, 'users', userId, 'resumes', resume.id);
    await setDoc(
      resumeDocRef,
      {
        ...updatedResume,
        firestoreTimestamp: serverTimestamp(),
      },
      { merge: true }
    );
    return { success: true, localOnly: false, data: updatedResume };
  } catch (err) {
    console.warn('Firestore resume save failed, saved locally:', err);
    return { success: true, localOnly: true, error: err.message, data: updatedResume };
  }
};

/**
 * Load resumes from Firestore
 */
export const loadResumesFromFirestore = async (userId) => {
  // Always retrieve local catalog first
  const localResumes = loadResumesCatalogLocally(userId);

  const db = getDb();
  if (!db || userId === 'guest_student') {
    return localResumes;
  }

  try {
    const resumesColl = collection(db, 'users', userId, 'resumes');
    const snapshot = await getDocs(resumesColl);
    if (!snapshot.empty) {
      const remoteResumes = snapshot.docs.map((docSnap) => docSnap.data());
      // Sync local catalog strictly with meaningful/saved resumes
      const meaningfulRemote = remoteResumes.filter(isResumeMeaningful);
      meaningfulRemote.forEach((r) => saveResumeLocally(userId, r));
      return meaningfulRemote;
    }
  } catch (err) {
    console.warn('Firestore fetch resumes error, using local:', err);
  }

  return localResumes;
};

/**
 * Delete resume from local storage and Cloud Firestore
 */
export const deleteResumeLocallyAndCloud = async (userId, resumeId) => {
  userId = userId || getCurrentUserId();
  try {
    // 1. Remove individual resume cache
    localStorage.removeItem(`${STORAGE_PREFIX}${userId}_${resumeId}`);

    // 2. Remove from catalog
    const catalogKey = `${STORAGE_PREFIX}${userId}_catalog`;
    let catalog = [];
    try {
      catalog = JSON.parse(localStorage.getItem(catalogKey) || '[]');
    } catch (e) {
      catalog = [];
    }
    catalog = catalog.filter((r) => r.id !== resumeId);
    localStorage.setItem(catalogKey, JSON.stringify(catalog));

    // 3. Clear active pointer if active
    const activeKey = `${STORAGE_PREFIX}${userId}_active_id`;
    if (localStorage.getItem(activeKey) === resumeId) {
      if (catalog.length > 0) {
        localStorage.setItem(activeKey, catalog[0].id);
      } else {
        localStorage.removeItem(activeKey);
      }
    }

    // 4. Delete from Firestore if connected
    const db = getDb();
    if (db && userId !== 'guest_student') {
      try {
        const resumeDocRef = doc(db, 'users', userId, 'resumes', resumeId);
        await deleteDoc(resumeDocRef);
      } catch (err) {
        console.warn('Firestore delete failed:', err);
      }
    }
    return catalog;
  } catch (e) {
    console.error('Failed to delete resume:', e);
    return [];
  }
};


