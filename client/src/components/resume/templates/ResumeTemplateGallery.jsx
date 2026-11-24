import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Search,
  Filter,
  Check,
  ArrowLeft,
  SlidersHorizontal,
  Compass,
  Briefcase,
  Code2,
  GraduationCap,
  CheckCircle2,
  Cpu,
  Layers,
  Type,
  BookOpen,
  UploadCloud,
  LayoutTemplate,
  Plus,
} from 'lucide-react';
import { ResumeTemplateCard } from './ResumeTemplateCard';
import { TemplatePreviewModal } from './TemplatePreviewModal';
import { CustomTemplateModal } from './CustomTemplateModal';
import { RESUME_EXAMPLES_DATA } from '../../../data/resumeExamplesData';
import { useResumeStore } from '../../../stores/useResumeStore';
import { getTemplateDefaultDesign } from '../../../services/resumeService';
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
  "All",
  "With photo",
  "Two column",
  "ATS",
  "DOCX",
  "Experts",
  "Custom / Uploaded"
];

// Clean text badge for verified skills (simple, minimal, no AI-generated fake logos)
const renderTechSkillBadge = (skillName) => (
  <span
    key={skillName}
    className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100/90 dark:bg-white/[0.04] text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08]"
  >
    {skillName}
  </span>
);

export const ResumeTemplateGallery = ({ onBackToOverview, onBackToEditor }) => {
  const navigate = useNavigate();
  const currentTemplate = useResumeStore((state) => state.resume?.design?.template || 'modern');
  const applyTemplate = useResumeStore((state) => state.applyTemplate);
  const setViewMode = useResumeStore((state) => state.setViewMode);
  const importParsedResume = useResumeStore((state) => state.importParsedResume);
  const updateDesignSettings = useResumeStore((state) => state.updateDesignSettings);
  const customTemplates = useResumeStore((state) => state.customTemplates || []);
  const addCustomTemplate = useResumeStore((state) => state.addCustomTemplate);
  const updateCustomTemplate = useResumeStore((state) => state.updateCustomTemplate);
  const deleteCustomTemplate = useResumeStore((state) => state.deleteCustomTemplate);

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('popular'); // 'popular' | 'alphabetical'

  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [previewTemplateId, setPreviewTemplateId] = useState(null);
  const [previewAccentColor, setPreviewAccentColor] = useState(null);
  const [loadingExampleId, setLoadingExampleId] = useState(null);

  const handleOpenPreview = (templateId, accentColor) => {
    setPreviewTemplateId(templateId);
    setPreviewAccentColor(accentColor);
  };

  const handleLoadExample = (example) => {
    setLoadingExampleId(example.id);
    const starterPayload = {
      ...example,
      isRoleStarter: true,
    };
    importParsedResume(starterPayload, `${example.title} (Professional Template)`);
    if (example.templateId) {
      applyTemplate(example.templateId, example.accentColor || '#4F46E5');
    }
    if (example.fontFamily) {
      updateDesignSettings({ fontFamily: example.fontFamily });
    }
    setTimeout(() => {
      setLoadingExampleId(null);
      if (onBackToEditor) {
        onBackToEditor();
      } else {
        setViewMode('editor');
        navigate('/app/career/resume-builder/edit');
      }
    }, 200);
  };

  // Filter templates across categories (including custom uploaded templates)
  const filteredTemplates = useMemo(() => {
    const combined = [...customTemplates, ...TEMPLATE_CATALOG];

    return combined.filter((tpl) => {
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
          (tpl.layoutStyle && (
            tpl.layoutStyle.toLowerCase().includes('two-column') ||
            tpl.layoutStyle.toLowerCase().includes('two column') ||
            tpl.layoutStyle.toLowerCase().includes('dual') ||
            tpl.layoutStyle.toLowerCase().includes('sidebar') ||
            tpl.layoutStyle.toLowerCase().includes('rail')
          ))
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
        searchQuery === '' ||
        (tpl.name && tpl.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (tpl.description && tpl.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (tpl.tags && tpl.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase())));

      return matchesCategory && matchesSearch;
    }).sort((a, b) => {
      if (a.isCustom && !b.isCustom) return -1;
      if (!a.isCustom && b.isCustom) return 1;
      if (sortBy === 'popular') return (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0);
      return a.name.localeCompare(b.name);
    });
  }, [selectedCategory, searchQuery, sortBy, customTemplates]);

  const handleSelectTemplate = (templateId, accentColor, customDesign = null) => {
    applyTemplate(templateId, accentColor, customDesign);
    setViewMode('form');
    navigate('/app/career/resume-builder/create');
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Gallery Header Bar */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                if (onBackToOverview) {
                  onBackToOverview();
                } else if (onBackToEditor) {
                  onBackToEditor();
                } else {
                  setViewMode('landing');
                  navigate('/app/career/resume-builder');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200/80 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-300 text-xs font-medium shadow-2xs hover:scale-[1.01] active:scale-95 transition-all cursor-pointer group"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-500 group-hover:-translate-x-0.5 transition-transform" />
              <span>Back to Overview</span>
            </button>
            <span className="text-slate-300 dark:text-white/[0.1]">•</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-white/[0.06] px-2.5 py-1 rounded-lg border border-slate-200/80 dark:border-white/[0.08]">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500" />
              Step 1 of 4: Choose Template
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Choose Your Resume Template
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Select a verified recruiter-tested layout to start. All templates are ATS-optimized.
          </p>
        </div>

        {/* Search, Sort & Upload Controls */}
        <div className="flex items-center gap-2.5 self-stretch sm:self-auto flex-wrap">
          <button
            type="button"
            onClick={() => {
              setEditingTemplate(null);
              setIsCustomModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200/90 dark:border-white/10 bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 text-xs font-medium shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <UploadCloud className="w-3.5 h-3.5 text-slate-500" />
            <span>Upload Template</span>
          </button>

          <div className="relative flex-1 sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 dark:focus:ring-white/30"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
          >
            <option value="popular">Most Popular</option>
            <option value="alphabetical">Alphabetical</option>
          </select>
        </div>
      </div>

      {/* Category Filter Pills (Clean Minimal Monochrome) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar custom-scrollbar">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={cn(
              'px-3.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer border whitespace-nowrap',
              selectedCategory === cat
                ? 'bg-slate-900 text-white dark:bg-slate-800 dark:text-white border-slate-900 dark:border-slate-700 font-semibold shadow-2xs'
                : 'bg-white dark:bg-[#0A0D14] border-slate-200/90 dark:border-white/[0.08] text-slate-600 dark:text-slate-400 font-medium hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-white/20'
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {/* Upload Custom Template Card (Featured when Custom / Uploaded tab is active) */}
        {selectedCategory === 'Custom / Uploaded' && (
          <div
            onClick={() => {
              setEditingTemplate(null);
              setIsCustomModalOpen(true);
            }}
            className="group relative rounded-2xl border border-dashed border-slate-300 dark:border-white/15 hover:border-slate-400 dark:hover:border-white/30 bg-slate-50/50 dark:bg-white/[0.02] hover:bg-slate-50 dark:hover:bg-white/[0.04] p-5 flex flex-col justify-between items-center text-center transition-all duration-200 cursor-pointer shadow-2xs min-h-[325px]"
          >
            <div className="flex-1 flex flex-col items-center justify-center space-y-2.5 py-6">
              <div className="w-12 h-12 rounded-xl bg-white dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                <UploadCloud className="w-6 h-6 text-slate-600 dark:text-slate-400" />
              </div>
              <div className="space-y-1 max-w-[210px]">
                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-white/10">
                  <LayoutTemplate className="w-2.5 h-2.5" />
                  Custom Layout
                </span>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white pt-0.5">
                  Upload & Modify
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Have a preferred layout? Upload your PDF, DOCX, or JSON template and customize the styling.
                </p>
              </div>
            </div>

            <button
              type="button"
              className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-100 dark:text-slate-900 text-xs font-medium transition-colors shadow-2xs cursor-pointer flex items-center justify-center gap-1.5"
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

      {/* Empty Filter State (Upgraded Quick Search & Suggestions) */}
      {filteredTemplates.length === 0 && (
        <div className="p-10 sm:p-12 text-center rounded-2xl border border-dashed border-slate-300 dark:border-white/[0.1] bg-white dark:bg-[#0A0D14] space-y-3">
          <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-white/[0.04] flex items-center justify-center mx-auto text-slate-400">
            <Compass className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              No templates found matching "{searchQuery}"
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Try searching popular layouts or reset your filters.
            </p>
          </div>
          <div className="flex items-center justify-center gap-1.5 flex-wrap pt-1">
            <span className="text-[11px] text-slate-400 mr-1">Quick search:</span>
            {['ATS', 'Minimal', 'Modern', 'Developer', 'Executive'].map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSearchQuery(tag)}
                className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200/80 dark:border-white/10 transition-colors cursor-pointer"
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
                setSelectedCategory('All Templates');
              }}
              className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-100 dark:text-slate-900 text-xs font-medium transition-colors shadow-2xs"
            >
              Reset Filters
            </button>
          </div>
        </div>
      )}

      {/* Upgraded Role-Specific Resume Starters */}
      <div className="pt-10 border-t border-slate-200/90 dark:border-white/[0.08] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.1] text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500" />
              <span>Role-Specific Starters</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Role-Specific Resume Starters
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Pre-filled engineering formats with verified tech stacks, role-tailored typography, and real-world metrics.
            </p>
          </div>
          <span className="text-xs font-mono font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-white/[0.04] px-2.5 py-1 rounded-lg border border-slate-200/80 dark:border-white/[0.08] self-start sm:self-auto">
            3 Verified Profiles
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {RESUME_EXAMPLES_DATA.map((example) => {
            const isFullStack = example.id === 'ex_fullstack';
            const isAI = example.id === 'ex_ai_ml';
            const isFresher = example.id === 'ex_fresher';
            const Icon = isAI ? Cpu : isFullStack ? Layers : GraduationCap;
            const allSkills = example.skills?.flatMap((s) => s.skills).slice(0, 5) || [];

            const accentBg = isAI
              ? 'bg-violet-50 dark:bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-200/70 dark:border-violet-500/25'
              : isFullStack
              ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-200/70 dark:border-indigo-500/25'
              : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-500/25';

            return (
              <div
                key={example.id}
                className="group relative rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] p-5 sm:p-6 shadow-2xs hover:shadow-md hover:border-slate-300 dark:hover:border-white/[0.18] transition-all duration-200 flex flex-col justify-between overflow-hidden"
              >
                <div className="space-y-4">
                  {/* Top Bar: Role Icon + Experience Level */}
                  <div className="flex items-center justify-between gap-3">
                    <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center border shadow-2xs shrink-0', accentBg)}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100/90 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08]">
                      {example.level}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors tracking-tight">
                      {example.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1 leading-relaxed font-normal">
                      {example.roleHeadline}
                    </p>
                  </div>

                  {/* Verified Impact Metric */}
                  {example.metricsHighlight && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50/90 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 text-xs font-medium text-emerald-700 dark:text-emerald-400 self-start">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>{example.metricsHighlight}</span>
                    </div>
                  )}

                  {/* Clean Skill Pills */}
                  <div className="pt-1">
                    <div className="flex flex-wrap gap-1.5">
                      {allSkills.map((sk) => (
                        <span
                          key={sk}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-slate-100/80 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-white/[0.07]"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bottom Action Button */}
                <div className="pt-4 mt-5 border-t border-slate-100 dark:border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => handleLoadExample(example)}
                    disabled={loadingExampleId === example.id}
                    className="w-full h-10 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer bg-slate-900 hover:bg-indigo-600 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 shadow-2xs active:scale-[0.98] disabled:opacity-50"
                  >
                    {loadingExampleId === example.id ? (
                      <span className="flex items-center gap-2">
                        <span className="w-3.5 h-3.5 rounded-full border-2 border-slate-400 dark:border-slate-600 border-t-transparent animate-spin inline-block" />
                        <span>Loading Template...</span>
                      </span>
                    ) : (
                      <>
                        <FileText className="w-3.5 h-3.5" />
                        <span>Use This Role Template</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Full Functionality Interactive Preview Modal */}
      <TemplatePreviewModal
        isOpen={!!previewTemplateId}
        onClose={() => {
          setPreviewTemplateId(null);
        }}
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

