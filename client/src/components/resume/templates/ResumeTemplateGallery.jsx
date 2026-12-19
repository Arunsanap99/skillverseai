import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Search,
  Home,
  ChevronRight,
  Compass,
  UploadCloud,
  LayoutTemplate,
  Plus,
  X,
  Check,
} from 'lucide-react';
import { ResumeTemplateCard } from './ResumeTemplateCard';
import { TemplatePreviewModal } from './TemplatePreviewModal';
import { CustomTemplateModal } from './CustomTemplateModal';
import { RoleStartersSection } from '../RoleStartersSection';
import { useResumeStore } from '../../../stores/useResumeStore';
import { hasResumeUserContent } from '../../../services/resumeService';
import {
  useSkillioCapabilities,
  registerScreenDataProvider,
  unregisterScreenDataProvider,
} from '../../../services/skillioCapabilityRegistry';
import { triggerPdfExport } from '../../../utils/pdfExport';
import { cn } from '../../../utils/cn';

export const TEMPLATE_CATALOG = [
  {
    "id": "classic",
    "name": "Classic",
    "category": "ATS",
    "layoutStyle": "Centered Classic Serif",
    "description": "Timeless centered header layout with balanced serif accents. Favored in academia, research, and traditional corporations.",
    "defaultAccentColor": "#1F2937",
    "isPopular": true,
    "atsRating": "100% ATS Safe",
    "tags": [
      "All",
      "ATS",
      "DOCX",
      "Classic"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "traditional",
    "name": "Traditional",
    "category": "ATS",
    "layoutStyle": "Single Column Serif",
    "description": "Elegant Garamond typography with traditional double rule dividers and crisp right-aligned chronology.",
    "defaultAccentColor": "#0F172A",
    "isPopular": true,
    "atsRating": "100% ATS Safe",
    "tags": [
      "All",
      "ATS",
      "DOCX",
      "Traditional"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "professional",
    "name": "Professional",
    "category": "Two column",
    "layoutStyle": "Emerald Sidebar Two-Column",
    "description": "Iconic Resume.io layout featuring a deep forest green sidebar with candidate photo, leaving ample room for work history.",
    "defaultAccentColor": "#0D5C46",
    "isPopular": true,
    "atsRating": "98% ATS Score",
    "tags": [
      "All",
      "Two column",
      "With photo",
      "DOCX",
      "Experts",
      "Professional"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "prime-ats",
    "name": "Prime ATS",
    "category": "ATS",
    "layoutStyle": "Prime Single Column",
    "description": "Modern parser-compliant format with a royal blue header accent and right-aligned photo. Built for fast recruiter scanning.",
    "defaultAccentColor": "#1D4ED8",
    "isPopular": true,
    "atsRating": "100% ATS Safe",
    "tags": [
      "All",
      "ATS",
      "DOCX",
      "With photo"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "pure-ats",
    "name": "Pure ATS",
    "category": "ATS",
    "layoutStyle": "High Density Pure ATS",
    "description": "Ultra-clean parser-compliant format with zero graphic barriers. Highest scoring format across Workday, Greenhouse & Taleo.",
    "defaultAccentColor": "#111827",
    "isPopular": true,
    "atsRating": "100% ATS Safe",
    "tags": [
      "All",
      "ATS",
      "DOCX",
      "Minimal"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "specialist-ats",
    "name": "Specialist ATS",
    "category": "ATS",
    "layoutStyle": "Dual Proficiency Grid",
    "description": "Engineered for specialists. Features a dual-column technical skills matrix alongside narrative professional experience.",
    "defaultAccentColor": "#1E293B",
    "isPopular": true,
    "atsRating": "100% ATS Safe",
    "tags": [
      "All",
      "ATS",
      "DOCX",
      "Experts"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "clean",
    "name": "Clean",
    "category": "Two column",
    "layoutStyle": "Minimalist Left Rail",
    "description": "High-contrast bold name header with dedicated left rail for contact, skills, and languages. Clean, modern, and uncluttered.",
    "defaultAccentColor": "#111827",
    "isPopular": false,
    "atsRating": "98% ATS Score",
    "tags": [
      "All",
      "Two column",
      "Minimal",
      "Clean"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "simple-ats",
    "name": "Simple ATS",
    "category": "ATS",
    "layoutStyle": "Streamlined Blue Rule",
    "description": "Minimalist single-column architecture with steel blue section dividing lines and structured bullet points.",
    "defaultAccentColor": "#2563EB",
    "isPopular": true,
    "atsRating": "100% ATS Safe",
    "tags": [
      "All",
      "ATS",
      "DOCX",
      "Simple"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "corporate",
    "name": "Corporate",
    "category": "With photo",
    "layoutStyle": "Centered Executive Serif",
    "description": "Distinguished centered corporate header with circular photo, subtle horizontal dividers, and formal serif typography.",
    "defaultAccentColor": "#334155",
    "isPopular": true,
    "atsRating": "98% ATS Score",
    "tags": [
      "All",
      "With photo",
      "DOCX",
      "Corporate",
      "Experts"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "clear",
    "name": "Clear",
    "category": "Modern",
    "layoutStyle": "Mint Banner Two-Column",
    "description": "Refreshing mint green top banner with candidate portrait, followed by a crisp two-column competency layout.",
    "defaultAccentColor": "#059669",
    "isPopular": false,
    "atsRating": "97% ATS Score",
    "tags": [
      "All",
      "With photo",
      "Two column",
      "DOCX",
      "Customizable",
      "Modern"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "precision-ats",
    "name": "Precision ATS",
    "category": "ATS",
    "layoutStyle": "Warm Amber Timeline",
    "description": "High-density timeline with warm amber accents. Fits heavy engineering projects and verified credentials into a tight format.",
    "defaultAccentColor": "#D97706",
    "isPopular": false,
    "atsRating": "100% ATS Safe",
    "tags": [
      "All",
      "ATS",
      "DOCX",
      "Experts"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "two-column-ats",
    "name": "Two column ATS",
    "category": "Two column",
    "layoutStyle": "Balanced Dual Rail ATS",
    "description": "Dual-column layout engineered specifically for ATS parsing safety. Separates skills rail from work history seamlessly.",
    "defaultAccentColor": "#1E293B",
    "isPopular": true,
    "atsRating": "99% ATS Safe",
    "tags": [
      "All",
      "Two column",
      "ATS",
      "DOCX"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "balanced",
    "name": "Balanced",
    "category": "Two column",
    "layoutStyle": "Midnight Navy Right Rail",
    "description": "Executive format featuring a deep navy right sidebar with white text for competencies, paired with an open narrative main pane.",
    "defaultAccentColor": "#0F172A",
    "isPopular": true,
    "atsRating": "97% ATS Score",
    "tags": [
      "All",
      "Two column",
      "With photo",
      "DOCX",
      "Experts"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "header-ats",
    "name": "Header ATS",
    "category": "ATS",
    "layoutStyle": "Sage Green Top Banner",
    "description": "Soft sage green top container holding full contact details, followed by single-column parser-safe career experience.",
    "defaultAccentColor": "#4D7C0F",
    "isPopular": false,
    "atsRating": "100% ATS Safe",
    "tags": [
      "All",
      "ATS",
      "DOCX",
      "Customizable"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "essential",
    "name": "Essential",
    "category": "Modern",
    "layoutStyle": "Sky Accent Single Column",
    "description": "Modern single column format with square portrait top left, cyan divider rules, and clean visual hierarchy.",
    "defaultAccentColor": "#0284C7",
    "isPopular": false,
    "atsRating": "98% ATS Score",
    "tags": [
      "All",
      "With photo",
      "DOCX",
      "Minimal"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "polished",
    "name": "Polished",
    "category": "Creative",
    "layoutStyle": "Crimson Editorial Serif",
    "description": "Refined editorial serif typography with crimson rose accent, square candidate photo, and right sidebar for quick scanning.",
    "defaultAccentColor": "#BE123C",
    "isPopular": false,
    "atsRating": "96% ATS Score",
    "tags": [
      "All",
      "With photo",
      "Creative",
      "Customizable"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "vivid",
    "name": "Vivid",
    "category": "Creative",
    "layoutStyle": "Golden Yellow Banner",
    "description": "High-contrast golden yellow banner with bold typography and candidate portrait. Stands out instantly in large applicant pools.",
    "defaultAccentColor": "#CA8A04",
    "isPopular": false,
    "atsRating": "95% ATS Score",
    "tags": [
      "All",
      "With photo",
      "Creative",
      "Modern"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "calligraphic",
    "name": "Calligraphic",
    "category": "Traditional",
    "layoutStyle": "Roman Numeral Classical",
    "description": "Classical serif typography featuring numbered section badges (①, ②, ③) and traditional editorial balance.",
    "defaultAccentColor": "#1C1917",
    "isPopular": false,
    "atsRating": "97% ATS Score",
    "tags": [
      "All",
      "With photo",
      "Traditional",
      "Customizable"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "harmonized",
    "name": "Harmonized",
    "category": "Two column",
    "layoutStyle": "Soft Slate Left Rail",
    "description": "Balanced two-column structure with subtle 5-dot proficiency ratings and elegant micro-typography.",
    "defaultAccentColor": "#475569",
    "isPopular": false,
    "atsRating": "97% ATS Score",
    "tags": [
      "All",
      "Two column",
      "With photo",
      "Experts"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "defined",
    "name": "Defined",
    "category": "Modern",
    "layoutStyle": "Structured Box Grid",
    "description": "Crisp bordered cards and light gray container boxes. Excellent for organizing multifaceted technical background details.",
    "defaultAccentColor": "#1E293B",
    "isPopular": false,
    "atsRating": "98% ATS Score",
    "tags": [
      "All",
      "With photo",
      "Modern",
      "Experts"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "minimalist",
    "name": "Minimalist",
    "category": "Minimal",
    "layoutStyle": "Conversational Greeting Header",
    "description": "Friendly conversational introduction header with ultra-clean monochrome typography and generous whitespace.",
    "defaultAccentColor": "#000000",
    "isPopular": true,
    "atsRating": "99% ATS Safe",
    "tags": [
      "All",
      "Minimal",
      "Customizable"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "industrial",
    "name": "Industrial",
    "category": "Modern",
    "layoutStyle": "Boxed Identity Frame",
    "description": "Technical monospace/sans typography framed by an architectural name badge. Tailored for engineers and architects.",
    "defaultAccentColor": "#27272A",
    "isPopular": false,
    "atsRating": "98% ATS Score",
    "tags": [
      "All",
      "Two column",
      "Modern",
      "Customizable"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "elegant",
    "name": "Elegant",
    "category": "Creative",
    "layoutStyle": "Rose Right Rail",
    "description": "Delicate rose/terracotta accent colors with refined serif type and right-aligned detail column.",
    "defaultAccentColor": "#E11D48",
    "isPopular": false,
    "atsRating": "96% ATS Score",
    "tags": [
      "All",
      "With photo",
      "Creative",
      "Customizable"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "bold",
    "name": "Bold",
    "category": "Executive",
    "layoutStyle": "Charcoal Banner Header",
    "description": "Authoritative dark charcoal full-width banner with candidate photo and high-contrast white heading.",
    "defaultAccentColor": "#18181B",
    "isPopular": false,
    "atsRating": "97% ATS Score",
    "tags": [
      "All",
      "With photo",
      "Executive",
      "Experts"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "authority",
    "name": "Authority",
    "category": "Executive",
    "layoutStyle": "High-Impact Editorial Serif",
    "description": "Prominent large serif title with double rule dividers. Demands attention for partners, directors, and executives.",
    "defaultAccentColor": "#000000",
    "isPopular": true,
    "atsRating": "99% ATS Safe",
    "tags": [
      "All",
      "With photo",
      "Executive",
      "Experts"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "half-tone",
    "name": "Half Tone",
    "category": "Creative",
    "layoutStyle": "Warm Stone Header",
    "description": "Warm stone / oatmeal neutral header block with candidate portrait and clean single-column structure.",
    "defaultAccentColor": "#78716C",
    "isPopular": false,
    "atsRating": "98% ATS Score",
    "tags": [
      "All",
      "With photo",
      "Creative"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "executive",
    "name": "Executive",
    "category": "Two column",
    "layoutStyle": "Executive Metric Bars",
    "description": "High-impact executive layout featuring visual progress bars for key proficiencies and prominent photo.",
    "defaultAccentColor": "#0F172A",
    "isPopular": true,
    "atsRating": "98% ATS Score",
    "tags": [
      "All",
      "With photo",
      "Two column",
      "Experts"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "statement",
    "name": "Statement",
    "category": "ATS",
    "layoutStyle": "Centered Statement Minimal",
    "description": "Centered name header with wide tracking and clean side-by-side competency grid.",
    "defaultAccentColor": "#1E293B",
    "isPopular": false,
    "atsRating": "100% ATS Safe",
    "tags": [
      "All",
      "ATS",
      "DOCX",
      "Experts"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "modern",
    "name": "Modern",
    "category": "Modern",
    "layoutStyle": "Crimson Header Dual Column",
    "description": "Deep crimson header bar with candidate portrait, followed by two-column section flow with red accent dots.",
    "defaultAccentColor": "#B91C1C",
    "isPopular": true,
    "atsRating": "96% ATS Score",
    "tags": [
      "All",
      "With photo",
      "Two column",
      "Modern"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "creative",
    "name": "Creative",
    "category": "Creative",
    "layoutStyle": "Cobalt Creative Two-Column",
    "description": "Playful cobalt typography with photo on right and dynamic section layout for creative professionals.",
    "defaultAccentColor": "#2563EB",
    "isPopular": false,
    "atsRating": "95% ATS Score",
    "tags": [
      "All",
      "With photo",
      "Two column",
      "Creative",
      "Customizable"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "pastel",
    "name": "Pastel",
    "category": "Creative",
    "layoutStyle": "Soft Indigo Pastel Icons",
    "description": "Gentle indigo accents with circular photo and rounded pill icons for contact details. Light, airy, and modern.",
    "defaultAccentColor": "#6366F1",
    "isPopular": false,
    "atsRating": "97% ATS Score",
    "tags": [
      "All",
      "With photo",
      "Creative",
      "Customizable"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "visionary",
    "name": "Visionary",
    "category": "Creative",
    "layoutStyle": "Organic Terracotta Curve",
    "description": "Warm organic curved backdrop with centered circular portrait and elegant serif name. Ideal for design & arts.",
    "defaultAccentColor": "#C2410C",
    "isPopular": false,
    "atsRating": "94% ATS Score",
    "tags": [
      "All",
      "With photo",
      "Creative",
      "Customizable"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "color-splash",
    "name": "Color Splash",
    "category": "Creative",
    "layoutStyle": "Vibrant Abstract Shapes",
    "description": "Vibrant overlapping abstract shapes behind header with photo top right.",
    "defaultAccentColor": "#D946EF",
    "isPopular": false,
    "atsRating": "94% ATS Score",
    "tags": [
      "All",
      "With photo",
      "Creative"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "rirekisho",
    "name": "Rirekisho",
    "category": "Experts",
    "layoutStyle": "JIS Japanese Standard (履歴書)",
    "description": "Official JIS standard Japanese resume format with official 30x40mm photo frame, identification table, and chronology grid.",
    "defaultAccentColor": "#1E293B",
    "isPopular": false,
    "atsRating": "98% ATS Score",
    "tags": [
      "All",
      "With photo",
      "Experts",
      "Specialized"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "shokumukeirekisho",
    "name": "Shokumukeirekisho",
    "category": "Experts",
    "layoutStyle": "Japanese Work History (職務経歴書)",
    "description": "Corporate Japanese detailed work history with structured tables for company profile, project scope, and skill matrix.",
    "defaultAccentColor": "#334155",
    "isPopular": false,
    "atsRating": "99% ATS Safe",
    "tags": [
      "All",
      "ATS",
      "Experts",
      "Specialized"
    ],
    "formats": [
      "PDF"
    ]
  },
  {
    "id": "academic-ats",
    "name": "Academic ATS",
    "category": "ATS",
    "layoutStyle": "Academic Navy Standard",
    "description": "Classic academic navy format dedicated to research publications, teaching positions, and verified technical skills.",
    "defaultAccentColor": "#1E3A8A",
    "isPopular": false,
    "atsRating": "100% ATS Safe",
    "tags": [
      "All",
      "ATS",
      "DOCX",
      "Academic"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "momentum-ats",
    "name": "Momentum ATS",
    "category": "ATS",
    "layoutStyle": "Ocean Header Bar High Density",
    "description": "High-density technical resume with ocean header line and two-column areas of expertise grid. Built for engineering managers.",
    "defaultAccentColor": "#0369A1",
    "isPopular": false,
    "atsRating": "100% ATS Safe",
    "tags": [
      "All",
      "ATS",
      "DOCX",
      "Experts"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "no-nonsense",
    "name": "No Nonsense",
    "category": "ATS",
    "layoutStyle": "Solid Dark Banner ATS",
    "description": "High-contrast dark navy header bar with bold white text. Bulletproof parser-safe single-column layout.",
    "defaultAccentColor": "#0F172A",
    "isPopular": true,
    "atsRating": "100% ATS Safe",
    "tags": [
      "All",
      "ATS",
      "DOCX",
      "Minimal"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "overleaf-jakes",
    "name": "Overleaf Jake's LaTeX",
    "category": "ATS",
    "layoutStyle": "LaTeX Standard",
    "description": "The iconic single-page LaTeX format favored by top software engineers and FAANG recruiters. Zero graphic bloat, maximum ATS throughput.",
    "defaultAccentColor": "#000000",
    "isPopular": true,
    "atsRating": "100% ATS Safe",
    "tags": [
      "All",
      "ATS",
      "DOCX",
      "Minimal"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "matrix-terminal",
    "name": "Terminal Monospace ATS",
    "category": "ATS",
    "layoutStyle": "CLI Code Monospace",
    "description": "Built for DevOps, SREs, Systems Engineers, and Cybersecurity specialists. Features JetBrains Mono typography.",
    "defaultAccentColor": "#10B981",
    "isPopular": true,
    "atsRating": "100% ATS Safe",
    "tags": [
      "All",
      "ATS",
      "DOCX",
      "Experts"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "flowcv-prism",
    "name": "FlowCV Prism Studio",
    "category": "Modern",
    "layoutStyle": "Contemporary Pills",
    "description": "Contemporary design with sleek shaded category headers, clean inline badge links, and high-impact typographic balance.",
    "defaultAccentColor": "#6366F1",
    "isPopular": true,
    "atsRating": "99% ATS Score",
    "tags": [
      "All",
      "Modern",
      "Creative"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "harvard-executive",
    "name": "Harvard Executive",
    "category": "ATS",
    "layoutStyle": "Ivy League Scholarly Header",
    "description": "Ivy League scholarly format featuring centered header with small-caps headings, precise horizontal rules, and traditional typography.",
    "defaultAccentColor": "#8B0000",
    "isPopular": true,
    "atsRating": "100% ATS Safe",
    "tags": [
      "All",
      "ATS",
      "DOCX",
      "Experts"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "novoresume-executive",
    "name": "NovoResume Executive",
    "category": "Two column",
    "layoutStyle": "Connected Timeline Two-Column",
    "description": "Connected timeline indicators with dual-column competency breakdown and structured experience blocks.",
    "defaultAccentColor": "#0284C7",
    "isPopular": true,
    "atsRating": "98% ATS Score",
    "tags": [
      "All",
      "Two column",
      "Experts"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "ats",
    "name": "Standard ATS Single-Column",
    "category": "ATS",
    "layoutStyle": "Single-Column Heuristics",
    "description": "Ultra-clean single-column document strictly engineered for Taleo, Workday, Greenhouse, and Lever parsing algorithms.",
    "defaultAccentColor": "#1E293B",
    "isPopular": true,
    "atsRating": "100% ATS Safe",
    "tags": [
      "All",
      "ATS",
      "DOCX"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "technical",
    "name": "Silicon Valley Tech",
    "category": "ATS",
    "layoutStyle": "Engineering Stack Matrix",
    "description": "Designed for software engineers, backend architects, and cloud specialists with inline tech badges and GitHub repository links.",
    "defaultAccentColor": "#4F46E5",
    "isPopular": true,
    "atsRating": "100% ATS Safe",
    "tags": [
      "All",
      "ATS",
      "DOCX",
      "Experts"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "fresher",
    "name": "Campus Fresher & Graduate",
    "category": "ATS",
    "layoutStyle": "Education-First Academic Grid",
    "description": "Tailored for college graduates, interns, and early-career candidates prioritizing coursework, academic projects, and DSA contest metrics.",
    "defaultAccentColor": "#10B981",
    "isPopular": true,
    "atsRating": "100% ATS Safe",
    "tags": [
      "All",
      "ATS",
      "DOCX"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "corporate-berlin",
    "name": "Corporate Berlin",
    "category": "Experts",
    "layoutStyle": "Solid Left Accent Bar",
    "description": "Solid left accent bars with precise sans-serif layout favored across European enterprise firms.",
    "defaultAccentColor": "#0F172A",
    "isPopular": true,
    "atsRating": "99% ATS Score",
    "tags": [
      "All",
      "Experts",
      "ATS"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "tokyo-modern",
    "name": "Tokyo Modern",
    "category": "Two column",
    "layoutStyle": "Contemporary Badge Accents",
    "description": "High-contrast geometric layout with soft pill badges and compact information architecture.",
    "defaultAccentColor": "#6366F1",
    "isPopular": true,
    "atsRating": "97% ATS Score",
    "tags": [
      "All",
      "Two column",
      "Experts"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  },
  {
    "id": "stockholm",
    "name": "Stockholm Minimalist",
    "category": "Experts",
    "layoutStyle": "Nordic Clean Modern",
    "description": "Crisp Scandinavian editorial layout with subtle hairline rules and refined typography.",
    "defaultAccentColor": "#334155",
    "isPopular": true,
    "atsRating": "99% ATS Score",
    "tags": [
      "All",
      "Experts",
      "DOCX"
    ],
    "formats": [
      "PDF",
      "DOCX"
    ]
  }
];

const CATEGORIES = [
  'All',
  'With photo',
  'Two column',
  'ATS',
  'DOCX',
  'Experts',
  'Uploaded',
];

const GALLERY_STEPS = [
  { num: 1, label: 'Template', mode: 'templates' },
  { num: 2, label: 'Details', mode: 'form' },
  { num: 3, label: 'Customize', mode: 'editor' },
  { num: 4, label: 'Download', mode: 'editor' },
];

export const ResumeTemplateGallery = ({ onBackToOverview, onBackToEditor }) => {
  const navigate = useNavigate();
  const resume = useResumeStore((state) => state.resume);
  const resumeId = resume?.id;
  const currentTemplate = resume?.design?.template || 'modern';
  const applyTemplate = useResumeStore((state) => state.applyTemplate);
  const createNewResume = useResumeStore((state) => state.createNewResume);
  const setViewMode = useResumeStore((state) => state.setViewMode);
  const setActiveTab = useResumeStore((state) => state.setActiveTab);
  const importParsedResume = useResumeStore((state) => state.importParsedResume);
  const customTemplates = useResumeStore((state) => state.customTemplates || []);
  const addCustomTemplate = useResumeStore((state) => state.addCustomTemplate);
  const updateCustomTemplate = useResumeStore((state) => state.updateCustomTemplate);
  const deleteCustomTemplate = useResumeStore((state) => state.deleteCustomTemplate);

  const isTemplateStepComplete = Boolean(
    resume?.templateSelected ||
      resume?.isSavedByUser ||
      resume?.isRoleStarter ||
      hasResumeUserContent(resume)
  );
  const isDetailsStepComplete = Boolean(
    resume?.personal?.fullName?.trim() && resume?.personal?.email?.trim()
  );

  const canAccessStep = (stepNum) => {
    if (stepNum === 1) return true;
    if (stepNum === 2) return isTemplateStepComplete;
    if (stepNum === 3 || stepNum === 4) return isTemplateStepComplete && isDetailsStepComplete;
    return false;
  };

  const isStepDone = (stepNum) => {
    if (stepNum === 1) return isTemplateStepComplete;
    if (stepNum === 2) return isDetailsStepComplete;
    return false;
  };

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('popular'); // 'popular' | 'alphabetical' | 'ats'

  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [previewTemplateId, setPreviewTemplateId] = useState(null);
  const [previewAccentColor, setPreviewAccentColor] = useState(null);

  const handleOpenPreview = (templateId, accentColor) => {
    setPreviewTemplateId(templateId);
    setPreviewAccentColor(accentColor);
  };

  // Filter templates across categories (including custom uploaded templates)
  const filteredTemplates = useMemo(() => {
    const combined = [...customTemplates, ...TEMPLATE_CATALOG];
    const queryLower = searchQuery.trim().toLowerCase();

    return combined
      .filter((tpl) => {
        let matchesCategory = false;
        const cat = selectedCategory.toLowerCase().trim();
        if (cat === 'all') {
          matchesCategory = true;
        } else if (cat.includes('custom') || cat.includes('uploaded')) {
          matchesCategory = Boolean(tpl.isCustom);
        } else if (cat === 'with photo') {
          matchesCategory = Boolean(
            tpl.hasPhoto ||
              (tpl.category && tpl.category.toLowerCase() === 'with photo') ||
              (tpl.tags && tpl.tags.some((t) => t.toLowerCase() === 'with photo'))
          );
        } else if (cat === 'two column') {
          matchesCategory = Boolean(
            (tpl.category && tpl.category.toLowerCase().includes('two column')) ||
              (tpl.tags && tpl.tags.some((t) => t.toLowerCase().includes('two column'))) ||
              tpl.isSidebar ||
              (tpl.layoutStyle &&
                (tpl.layoutStyle.toLowerCase().includes('two-column') ||
                  tpl.layoutStyle.toLowerCase().includes('two column') ||
                  tpl.layoutStyle.toLowerCase().includes('dual') ||
                  tpl.layoutStyle.toLowerCase().includes('sidebar') ||
                  tpl.layoutStyle.toLowerCase().includes('rail')))
          );
        } else if (cat === 'ats') {
          matchesCategory = Boolean(
            (tpl.category && tpl.category.toLowerCase() === 'ats') ||
              (tpl.tags && tpl.tags.some((t) => t.toLowerCase() === 'ats')) ||
              (tpl.name && tpl.name.toLowerCase().includes('ats'))
          );
        } else if (cat === 'docx') {
          matchesCategory = Boolean(
            (tpl.formats && tpl.formats.includes('DOCX')) ||
              (tpl.tags && tpl.tags.some((t) => t.toLowerCase() === 'docx'))
          );
        } else if (cat === 'experts') {
          matchesCategory = Boolean(
            (tpl.category && tpl.category.toLowerCase() === 'experts') ||
              (tpl.tags && tpl.tags.some((t) => t.toLowerCase() === 'experts'))
          );
        } else {
          matchesCategory = Boolean(
            (tpl.category && tpl.category.toLowerCase() === cat) ||
              (tpl.tags && tpl.tags.some((t) => t.toLowerCase() === cat))
          );
        }

        const matchesSearch =
          !queryLower ||
          (tpl.name && tpl.name.toLowerCase().includes(queryLower)) ||
          (tpl.layoutStyle && tpl.layoutStyle.toLowerCase().includes(queryLower)) ||
          (tpl.description && tpl.description.toLowerCase().includes(queryLower)) ||
          (tpl.tags && tpl.tags.some((t) => t.toLowerCase().includes(queryLower)));

        return matchesCategory && matchesSearch;
      })
      .sort((a, b) => {
        if (a.isCustom && !b.isCustom) return -1;
        if (!a.isCustom && b.isCustom) return 1;
        if (sortBy === 'alphabetical') return a.name.localeCompare(b.name);
        if (sortBy === 'ats') {
          const scoreA = parseInt(a.atsRating || '95', 10) || 95;
          const scoreB = parseInt(b.atsRating || '95', 10) || 95;
          return scoreB - scoreA || a.name.localeCompare(b.name);
        }
        return (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0);
      });
  }, [selectedCategory, searchQuery, sortBy, customTemplates]);

  const handleSelectTemplate = (templateId, accentColor, customDesign = null) => {
    if (!resumeId) {
      createNewResume('My Resume');
    }
    applyTemplate(templateId, accentColor, customDesign);
    if (!isDetailsStepComplete) {
      setViewMode('form');
      navigate('/app/career/resume-builder/create');
    } else {
      setViewMode('editor');
      navigate('/app/career/resume-builder/edit');
    }
  };

  const handleStepNavigate = (step) => {
    // Silently enforce sequential step completion without intrusive warnings
    if (!canAccessStep(step.num) || step.num === 1) return;

    if (step.num === 2) {
      setViewMode('form');
      navigate('/app/career/resume-builder/create');
      return;
    }

    if (step.num === 3 && resumeId) {
      setActiveTab('design');
      setViewMode('editor');
      navigate('/app/career/resume-builder/edit');
      return;
    }

    if (step.num === 4 && resumeId) {
      setViewMode('editor');
      navigate('/app/career/resume-builder/edit');
      setTimeout(() => triggerPdfExport(resume), 250);
    }
  };

  const findTemplateByNameOrId = (query) => {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return filteredTemplates[0] || TEMPLATE_CATALOG[0] || null;
    return (
      filteredTemplates.find((t) => t.id.toLowerCase() === q || t.name.toLowerCase() === q) ||
      filteredTemplates.find((t) => t.name.toLowerCase().includes(q) || t.id.toLowerCase().includes(q)) ||
      TEMPLATE_CATALOG.find((t) => t.name.toLowerCase().includes(q) || t.id.toLowerCase().includes(q)) ||
      null
    );
  };

  useSkillioCapabilities('resume_templates', {
    preview_template: (payload) => {
      const target = findTemplateByNameOrId(typeof payload === 'string' ? payload : payload?.template || payload?.name);
      if (!target) return false;
      handleOpenPreview(target.id, target.defaultAccentColor);
      return true;
    },
    select_template: (payload) => {
      const q = typeof payload === 'string' ? payload : payload?.template || payload?.name;
      if (!q && previewTemplateId) {
        const currentPreview = findTemplateByNameOrId(previewTemplateId);
        handleSelectTemplate(previewTemplateId, previewAccentColor || currentPreview?.defaultAccentColor);
        return true;
      }
      const target = findTemplateByNameOrId(q);
      if (!target) return false;
      handleSelectTemplate(target.id, target.defaultAccentColor);
      return true;
    },
    use_template: (payload) => {
      const q = typeof payload === 'string' ? payload : payload?.template || payload?.name;
      if (previewTemplateId && !q) {
        const currentPreview = findTemplateByNameOrId(previewTemplateId);
        handleSelectTemplate(previewTemplateId, previewAccentColor || currentPreview?.defaultAccentColor);
        return true;
      }
      const target = findTemplateByNameOrId(q);
      if (!target) return false;
      handleSelectTemplate(target.id, target.defaultAccentColor);
      return true;
    },
    close_preview: () => {
      setPreviewTemplateId(null);
      return true;
    },
    filter_category: (cat) => {
      if (cat) setSelectedCategory(String(cat));
      return true;
    },
    search_templates: (q) => {
      setSearchQuery(String(q || ''));
      return true;
    },
  });

  useEffect(() => {
    registerScreenDataProvider('resume_templates', () => ({
      view: 'templates',
      selectedCategory,
      previewTemplateId,
      visibleTemplates: filteredTemplates.slice(0, 24).map((t) => ({
        id: t.id,
        name: t.name,
        category: t.category,
      })),
    }));
    return () => unregisterScreenDataProvider('resume_templates');
  }, [selectedCategory, previewTemplateId, filteredTemplates]);

  return (
    <div className="w-full min-h-full bg-[#F5F7FB] dark:bg-[#0E1422] text-[#0F172A] dark:text-[#F8FAFC] transition-colors">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-6 pb-14">
        {/* ── 1. TOP BREADCRUMB + CENTERED 4-STEP STEPPER ── */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-[#DCE3EE] dark:border-[#303C50]">
          {/* Breadcrumb Trail */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#A8B5CA]">
            <button
              type="button"
              onClick={() => navigate('/app/dashboard')}
              aria-label="Go to Dashboard"
              className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
            </button>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
            <button
              type="button"
              onClick={() => {
                if (onBackToOverview) onBackToOverview();
                else {
                  setViewMode('landing');
                  navigate('/app/career/resume-builder');
                }
              }}
              className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC] font-medium transition-colors cursor-pointer"
            >
              Resume Builder
            </button>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
            <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Choose Template
            </span>
          </nav>

          {/* Centered 4-Step Progress Indicator (Fits 375px+ Mobile & Desktop without Clipping) */}
          <div className="flex items-center justify-between sm:justify-center gap-1 sm:gap-3.5 w-full sm:w-auto">
            {GALLERY_STEPS.map((st, idx) => {
              const active = st.num === 1;
              const completed = isStepDone(st.num);
              const accessible = canAccessStep(st.num);
              const lineActive = isStepDone(st.num);

              return (
                <React.Fragment key={st.num}>
                  <button
                    type="button"
                    disabled={!accessible}
                    onClick={() => handleStepNavigate(st)}
                    className={cn(
                      'flex items-center gap-1 sm:gap-2 text-[10px] sm:text-xs font-semibold shrink-0 group transition-opacity',
                      accessible ? 'cursor-pointer' : 'cursor-not-allowed opacity-55'
                    )}
                  >
                    <span
                      className={cn(
                        'w-4 h-4 sm:w-6 sm:h-6 rounded-full flex items-center justify-center text-[9px] sm:text-[11px] font-bold border transition-colors shrink-0',
                        active
                          ? 'bg-[#5064F5] border-[#5064F5] text-white shadow-[0_4px_12px_rgba(80,100,245,0.35)]'
                          : completed
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400'
                            : accessible
                              ? 'bg-white dark:bg-[#161D2E] border-[#5064F5]/60 text-[#5064F5] group-hover:bg-[#5064F5]/10'
                              : 'bg-white dark:bg-[#161D2E] border-[#DCE3EE] dark:border-[#303C50] text-[#64748B] dark:text-[#A8B5CA]'
                      )}
                    >
                      {!active && completed ? <Check className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5" /> : st.num}
                    </span>
                    <span
                      className={cn(
                        'whitespace-nowrap',
                        active
                          ? 'text-[#0F172A] dark:text-[#F8FAFC]'
                          : accessible
                            ? 'text-[#0F172A] dark:text-[#E2E8F0] group-hover:text-[#5064F5]'
                            : 'text-[#64748B] dark:text-[#A8B5CA]'
                      )}
                    >
                      {st.label}
                    </span>
                  </button>
                  {idx < GALLERY_STEPS.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        'w-2 sm:w-10 h-px shrink-0 transition-colors',
                        lineActive ? 'bg-[#5064F5]' : 'bg-[#DCE3EE] dark:bg-[#303C50]'
                      )}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Balanced Right Spacer on Desktop */}
          <div className="hidden lg:block w-44" aria-hidden="true" />
        </div>

        {/* ── 2. GALLERY HEADER + UTILITY BAR (UPLOAD, SEARCH, SORT) ── */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Choose your resume template
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#A8B5CA]">
              Pick a professional template that fits your style and industry. You can customize it in the next step.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => {
                setEditingTemplate(null);
                setIsCustomModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#5064F5]/45 bg-[#5064F5]/10 hover:bg-[#5064F5]/15 text-[#5064F5] dark:text-[#849BFF] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <UploadCloud className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Upload Template</span>
            </button>

            <span className="hidden sm:block w-px h-6 bg-[#DCE3EE] dark:bg-[#303C50]" aria-hidden="true" />

            {/* Search Templates Input */}
            <div className="relative flex-1 min-w-[160px] sm:flex-none sm:w-56">
              <Search className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A8B5CA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                aria-label="Search templates"
                placeholder="Search templates..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-8 pr-8 text-xs rounded-lg bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#A8B5CA] focus:outline-none focus:border-[#5064F5]"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear template search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Sort By Control */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="template-sort-select"
                className="text-xs text-[#64748B] dark:text-[#A8B5CA] whitespace-nowrap"
              >
                Sort by:
              </label>
              <select
                id="template-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-9 px-3 rounded-lg text-xs font-medium bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-[#5064F5] cursor-pointer"
              >
                <option value="popular">Popular</option>
                <option value="alphabetical">Alphabetical</option>
                <option value="ats">ATS Rating</option>
              </select>
            </div>
          </div>
        </div>

        {/* ── 3. CATEGORY FILTER PILLS ── */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  'h-8 px-3.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border whitespace-nowrap',
                  active
                    ? 'bg-[#5064F5] text-white border-[#5064F5] shadow-[0_6px_16px_rgba(80,100,245,0.28)]'
                    : 'bg-white dark:bg-[#161D2E] border-[#DCE3EE] dark:border-[#303C50] text-[#64748B] dark:text-[#A8B5CA] hover:border-[#5064F5]/50 hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* ── 4. COMPACT 2-COL MOBILE / 4-COL DESKTOP TEMPLATE CARDS GRID ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {selectedCategory === 'Uploaded' && (
            <div
              onClick={() => {
                setEditingTemplate(null);
                setIsCustomModalOpen(true);
              }}
              className="group relative rounded-xl sm:rounded-2xl border border-dashed border-[#DCE3EE] dark:border-[#303C50] hover:border-[#5064F5] bg-white dark:bg-[#161D2E] p-3.5 sm:p-5 flex flex-col justify-between items-center text-center transition-colors cursor-pointer min-h-[260px] sm:min-h-[380px]"
            >
              <div className="flex-1 flex flex-col items-center justify-center space-y-3 py-6">
                <div className="w-12 h-12 rounded-xl bg-[#5064F5]/10 border border-[#5064F5]/25 text-[#5064F5] flex items-center justify-center group-hover:scale-105 transition-transform">
                  <UploadCloud className="w-6 h-6" />
                </div>
                <div className="space-y-1.5 max-w-[220px]">
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-medium px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-[#1B2436] text-[#64748B] dark:text-[#A8B5CA] border border-[#DCE3EE] dark:border-[#303C50]">
                    <LayoutTemplate className="w-3 h-3" />
                    <span>Custom Layout</span>
                  </span>
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] pt-1">
                    Upload &amp; Modify
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-[#A8B5CA] leading-relaxed">
                    Upload your PDF, DOCX, or JSON template and tailor styles cleanly.
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="w-full h-9 px-3 rounded-lg bg-[#5064F5] hover:bg-[#4356E0] text-white text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Custom Template</span>
              </button>
            </div>
          )}

          {filteredTemplates.map((template) => (
            <ResumeTemplateCard
              key={template.id}
              template={template}
              isSelected={currentTemplate === template.id}
              onSelect={handleSelectTemplate}
              onPreview={handleOpenPreview}
              onEdit={(tpl) => {
                setEditingTemplate(tpl);
                setIsCustomModalOpen(true);
              }}
              onDelete={(id) => deleteCustomTemplate(id)}
            />
          ))}
        </div>

        {/* Empty Filter State */}
        {filteredTemplates.length === 0 && (
          <div className="p-10 sm:p-12 text-center rounded-2xl border border-dashed border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] space-y-3">
            <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-[#1B2436] flex items-center justify-center mx-auto text-[#64748B] dark:text-[#A8B5CA]">
              <Compass className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {searchQuery
                  ? `No templates found matching "${searchQuery}"`
                  : 'No uploaded custom templates yet'}
              </h3>
              <p className="text-xs text-[#64748B] dark:text-[#A8B5CA] mt-1">
                {searchQuery
                  ? 'Try searching popular layouts or reset your active filters.'
                  : 'Click Upload Template above to add your own custom layout.'}
              </p>
            </div>
            <div className="flex items-center justify-center gap-1.5 flex-wrap pt-1">
              {['ATS', 'Minimal', 'Modern', 'Two column', 'Classic'].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All');
                    setSearchQuery(tag);
                  }}
                  className="text-[11px] px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-[#1B2436] text-[#64748B] dark:text-[#A8B5CA] hover:text-[#0F172A] dark:hover:text-white border border-[#DCE3EE] dark:border-[#303C50] transition-colors cursor-pointer"
                >
                  {tag}
                </button>
              ))}
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
                className="h-9 px-4 rounded-lg bg-[#5064F5] hover:bg-[#4356E0] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          </div>
        )}

        {/* ── 5. ROLE-SPECIFIC RESUME STARTERS ── */}
        <RoleStartersSection
          variant="gallery"
          onStarterLoaded={onBackToEditor ? () => onBackToEditor() : undefined}
        />
      </div>

      {/* Template Preview Modal */}
      <TemplatePreviewModal
        isOpen={!!previewTemplateId}
        onClose={() => setPreviewTemplateId(null)}
        templateId={previewTemplateId}
        accentColor={previewAccentColor}
        template={filteredTemplates.find((t) => t.id === previewTemplateId)}
        onApply={handleSelectTemplate}
      />

      {/* Custom Template Upload & Modify Modal */}
      <CustomTemplateModal
        isOpen={isCustomModalOpen}
        onClose={() => {
          setIsCustomModalOpen(false);
          setEditingTemplate(null);
        }}
        editingTemplate={editingTemplate}
        onSaveTemplate={(savedTemplate, shouldApplyImmediately) => {
          if (editingTemplate) {
            updateCustomTemplate(editingTemplate.id, savedTemplate);
          } else {
            addCustomTemplate(savedTemplate);
          }
          if (shouldApplyImmediately) {
            handleSelectTemplate(savedTemplate.id, savedTemplate.defaultAccentColor, savedTemplate.design);
          }
        }}
        onImportResumeContent={(parsedContent, title) => {
          importParsedResume(parsedContent, title);
        }}
      />
    </div>
  );
};


