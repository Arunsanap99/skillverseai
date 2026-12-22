/**
 * SkillVerse AI — Unified Portfolio JSON Schema V2.0 (Client)
 *
 * Template-agnostic normalized JSON document tree.
 * Every template renders from `sections[]` + `globalTheme` + per-card `cardStyle`,
 * guaranteeing zero data loss when switching among all 20 templates.
 */

import { z } from 'zod';
import { nanoid } from 'nanoid';

export const RESERVED_SLUGS = new Set([
  'www', 'api', 'admin', 'app', 'mail', 'cdn', 'static', 'assets',
  'auth', 'login', 'signup', 'dashboard', 'support', 'help', 'docs', 'status', 'blog',
]);

export const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;

export const CARD_VARIANTS = [
  { id: 'default', label: 'Template Default' },
  { id: 'bento', label: 'Bento Rounded' },
  { id: 'glass-elevated', label: 'Glassmorphic' },
  { id: 'outlined-minimal', label: 'Outlined Minimal' },
  { id: 'bordered', label: 'Hard Bordered' },
  { id: 'minimal', label: 'Clean Minimal' },
  { id: 'featured-wide', label: 'Featured Wide (2-Col)' },
];

export const BLOCK_LIBRARY = [
  { type: 'hero', label: 'Hero Banner', description: 'Name, headline, bio, avatar & CTA', singleton: true },
  { type: 'about', label: 'About Me', description: 'Personal story & highlights', singleton: true },
  { type: 'projects', label: 'Projects Grid', description: 'Showcase shipped work & links', singleton: false },
  { type: 'experience', label: 'Experience', description: 'Roles, companies & impact', singleton: false },
  { type: 'skills', label: 'Skills & Stack', description: 'Grouped technical & soft skills', singleton: false },
  { type: 'education', label: 'Education', description: 'Degrees, institutions & dates', singleton: false },
  { type: 'certifications', label: 'Certifications', description: 'Verified credentials & badges', singleton: false },
  { type: 'testimonials', label: 'Testimonials', description: 'Peer or manager endorsements', singleton: false },
  { type: 'github', label: 'GitHub Live Widget', description: 'Live stats, languages & pinned repos', singleton: true },
  { type: 'contact', label: 'Contact Form', description: 'Direct inbox form & social links', singleton: true },
  { type: 'custom', label: 'Custom Rich Block', description: 'Custom markdown/HTML note or embed', singleton: false },
];

export const CURATED_PALETTES = [
  {
    id: 'bento-slate',
    name: 'Dark Slate + Cyan',
    colorPalette: { bg: '#0B0F19', surface: '#151B2B', primary: '#38BDF8', text: '#F8FAFC', muted: '#94A3B8' },
  },
  {
    id: 'swiss-ink',
    name: 'Swiss Paper + Crimson',
    colorPalette: { bg: '#FAF9F6', surface: '#FFFFFF', primary: '#DC2626', text: '#111827', muted: '#6B7280' },
  },
  {
    id: 'terminal-emerald',
    name: 'Carbon + Emerald',
    colorPalette: { bg: '#090D0B', surface: '#111915', primary: '#10B981', text: '#ECFDF5', muted: '#6EE7B7' },
  },
  {
    id: 'indigo-amber',
    name: 'Deep Indigo + Amber',
    colorPalette: { bg: '#0F1029', surface: '#1A1C42', primary: '#F59E0B', text: '#F8FAFC', muted: '#A5B4FC' },
  },
  {
    id: 'monochrome-pure',
    name: 'Pure Monochrome',
    colorPalette: { bg: '#FFFFFF', surface: '#F8FAFC', primary: '#0F172A', text: '#0F172A', muted: '#64748B' },
  },
  {
    id: 'forest-ivory',
    name: 'Ivory + Deep Forest',
    colorPalette: { bg: '#F7F5EE', surface: '#FFFFFF', primary: '#14532D', text: '#1C1917', muted: '#57534E' },
  },
];

export const FONT_PAIRINGS = [
  { id: 'space-inter', label: 'Space Grotesk + Inter', headingFont: 'Space Grotesk', bodyFont: 'Inter' },
  { id: 'playfair-dm', label: 'Playfair Display + DM Sans', headingFont: 'Playfair Display', bodyFont: 'DM Sans' },
  { id: 'jetbrains-inter', label: 'JetBrains Mono + Inter', headingFont: 'JetBrains Mono', bodyFont: 'Inter' },
  { id: 'jakarta-inter', label: 'Plus Jakarta Sans + Inter', headingFont: 'Plus Jakarta Sans', bodyFont: 'Inter' },
  { id: 'syne-work', label: 'Syne + Work Sans', headingFont: 'Syne', bodyFont: 'Work Sans' },
  { id: 'lora-nunito', label: 'Lora + Nunito Sans', headingFont: 'Lora', bodyFont: 'Nunito Sans' },
];

export const portfolioV2ClientSchema = z.object({
  id: z.string().min(1),
  ownerUid: z.string().optional(),
  name: z.string().optional(),
  slug: z.string().optional(),
  customDomain: z
    .object({
      host: z.string().default(''),
      verified: z.boolean().default(false),
      sslStatus: z.enum(['none', 'pending', 'active', 'error']).default('none'),
    })
    .optional(),
  templateId: z.string().default('tpl_01_bento_neo'),
  status: z.enum(['draft', 'published']).default('draft'),
  globalTheme: z.object({
    colorPalette: z.object({
      bg: z.string(),
      surface: z.string(),
      primary: z.string(),
      text: z.string(),
      muted: z.string().optional(),
    }),
    typography: z.object({
      headingFont: z.string(),
      bodyFont: z.string(),
      scale: z.union([z.string(), z.number()]).optional(),
    }),
    spacing: z.enum(['compact', 'comfortable', 'spacious']).default('comfortable'),
    borderRadius: z.string().default('12px'),
    borderStyle: z.string().default('1px solid rgba(255,255,255,0.08)'),
  }),
  sections: z.array(z.any()).min(1),
  widgets: z.record(z.any()).optional(),
  seo: z.record(z.any()).optional(),
  customCode: z.record(z.any()).optional(),
  publishedRevisionId: z.string().nullable().optional(),
});

export const createEmptySection = (type, order = 0) => {
  const id = `sec_${type}_${nanoid(6)}`;
  const meta = BLOCK_LIBRARY.find((b) => b.type === type);
  const title = meta?.label || type;

  if (type === 'hero') {
    return {
      id,
      type: 'hero',
      title: 'Hero',
      visible: true,
      order,
      layoutVariant: 'split-avatar',
      data: {
        name: 'Your Name',
        headline: 'Full-Stack & AI Engineer',
        bio: 'Building fast, user-centric products and scalable cloud systems.',
        avatarUrl: '',
        location: '',
        ctaPrimary: { label: 'View Work', url: '#projects' },
      },
      styleOverride: { paddingY: '80px', bgOverride: null },
    };
  }

  if (type === 'about') {
    return {
      id,
      type: 'about',
      title: 'About',
      visible: true,
      order,
      layoutVariant: 'editorial',
      data: {
        summary: 'Passionate builder focused on turning complex ideas into clean, reliable software.',
        email: '',
        location: '',
      },
      styleOverride: { paddingY: '64px', bgOverride: null },
    };
  }

  if (type === 'github') {
    return {
      id,
      type: 'github',
      title: 'GitHub Activity',
      visible: true,
      order,
      layoutVariant: 'stats-pinned',
      data: { username: '', showHeatmap: true, showPinned: true },
      styleOverride: { paddingY: '56px', bgOverride: null },
    };
  }

  if (type === 'contact') {
    return {
      id,
      type: 'contact',
      title: 'Contact',
      visible: true,
      order,
      layoutVariant: 'split-form',
      data: { email: '', linkedin: '', github: '', website: '' },
      styleOverride: { paddingY: '64px', bgOverride: null },
    };
  }

  if (type === 'custom') {
    return {
      id,
      type: 'custom',
      title: 'Custom Section',
      visible: true,
      order,
      layoutVariant: 'rich-text',
      data: { heading: 'Highlights', body: 'Add your custom story, talk, or embedded showcase here.' },
      styleOverride: { paddingY: '56px', bgOverride: null },
    };
  }

  return {
    id,
    type,
    title,
    visible: true,
    order,
    layoutVariant: type === 'projects' ? 'bento-grid-2col' : 'stacked',
    items: [createEmptyCard(type)],
    styleOverride: { paddingY: '64px', bgOverride: null },
  };
};

export const createEmptyCard = (sectionType) => {
  const cardId = `card_${nanoid(6)}`;
  switch (sectionType) {
    case 'projects':
      return {
        cardId,
        title: 'New Project',
        summary: 'Describe the problem, your implementation, and the measurable outcome.',
        tags: ['React', 'Node.js'],
        liveUrl: '',
        repoUrl: '',
        featured: false,
        cardStyle: null,
      };
    case 'experience':
      return {
        cardId,
        role: 'Software Engineer',
        company: 'Company Name',
        duration: '2024 – Present',
        location: 'Remote',
        summary: 'Built and shipped core product features.',
        tags: ['TypeScript'],
        cardStyle: null,
      };
    case 'skills':
      return { cardId, title: 'TypeScript', category: 'Languages', cardStyle: null };
    case 'education':
      return {
        cardId,
        title: 'B.Tech in Computer Science',
        institution: 'University Name',
        duration: '2021 – 2025',
        summary: '',
        cardStyle: null,
      };
    case 'certifications':
      return {
        cardId,
        title: 'AWS Certified Developer',
        issuer: 'Amazon Web Services',
        date: '2025',
        cardStyle: null,
      };
    case 'testimonials':
      return {
        cardId,
        author: 'Alex Rivera',
        subtitle: 'Engineering Manager',
        quote: 'Consistently delivers clean architecture and thoughtful product polish.',
        cardStyle: null,
      };
    default:
      return { cardId, title: 'New Item', summary: '', cardStyle: null };
  }
};

export const createDefaultPortfolioV2 = ({ id = `pf_${nanoid(8)}`, ownerUid = '', templateId = 'tpl_01_bento_neo' } = {}) => ({
  id,
  ownerUid,
  name: 'My Portfolio',
  slug: '',
  customDomain: { host: '', verified: false, sslStatus: 'none' },
  templateId,
  status: 'draft',
  globalTheme: {
    colorPalette: { bg: '#0B0F19', surface: '#151B2B', primary: '#38BDF8', text: '#F8FAFC', muted: '#94A3B8' },
    typography: { headingFont: 'Space Grotesk', bodyFont: 'Inter', scale: '1.0' },
    spacing: 'comfortable',
    borderRadius: '12px',
    borderStyle: '1px solid rgba(255,255,255,0.08)',
  },
  sections: [
    createEmptySection('hero', 0),
    createEmptySection('about', 1),
    createEmptySection('projects', 2),
    createEmptySection('experience', 3),
    createEmptySection('skills', 4),
    createEmptySection('education', 5),
    createEmptySection('contact', 6),
  ],
  widgets: {
    github: { enabled: false, username: '', showHeatmap: true, showPinned: true },
    contactForm: { enabled: true, provider: 'resend', recipientEmail: '', fields: ['name', 'email', 'message'] },
  },
  seo: { title: '', description: '', ogImageUrl: '', noIndex: false },
  customCode: { headCss: '', analyticsId: '' },
  publishedRevisionId: null,
});

export const migrateLegacyToV2 = (legacy = {}) => {
  if (!legacy) return createDefaultPortfolioV2();
  if (Array.isArray(legacy.sections) && legacy.globalTheme) return legacy;

  const c = legacy.content || {};
  const p = c.personalInfo || {};
  const base = createDefaultPortfolioV2({
    id: legacy.id || `pf_${nanoid(8)}`,
    ownerUid: legacy.ownerUid || '',
    templateId: legacy.templateId || legacy.design?.templateId || 'tpl_01_bento_neo',
  });

  base.name = legacy.name || p.fullName || 'Untitled Portfolio';
  base.slug = legacy.slug || '';
  base.status = legacy.isDraft === false || legacy.status === 'published' ? 'published' : 'draft';

  const setSection = (type, patch) => {
    const sec = base.sections.find((s) => s.type === type);
    if (sec) Object.assign(sec, patch);
  };

  setSection('hero', {
    data: {
      name: p.fullName || 'Your Name',
      headline: p.headline || 'Full-Stack Developer',
      bio: p.bio || '',
      avatarUrl: p.avatarUrl || '',
      location: p.location || '',
      ctaPrimary: { label: 'View Work', url: '#projects' },
    },
  });

  setSection('about', {
    data: { summary: p.bio || '', email: p.email || '', location: p.location || '' },
  });

  if (Array.isArray(c.projects) && c.projects.length > 0) {
    setSection('projects', {
      items: c.projects.map((proj, idx) => ({
        cardId: proj.id || `card_p${idx + 1}`,
        title: proj.title || '',
        summary: proj.description || '',
        tags: Array.isArray(proj.technologies) ? proj.technologies : [],
        liveUrl: proj.demo || '',
        repoUrl: proj.github || '',
        featured: Boolean(proj.featured),
        cardStyle: null,
      })),
    });
  }

  if (Array.isArray(c.experiences) && c.experiences.length > 0) {
    setSection('experience', {
      items: c.experiences.map((exp, idx) => ({
        cardId: exp.id || `card_e${idx + 1}`,
        role: exp.role || '',
        company: exp.company || '',
        duration: exp.duration || '',
        location: exp.location || '',
        summary: exp.description || '',
        tags: Array.isArray(exp.technologies) ? exp.technologies : [],
        cardStyle: null,
      })),
    });
  }

  if (Array.isArray(c.skills) && c.skills.length > 0) {
    setSection('skills', {
      items: c.skills.map((s, idx) => ({
        cardId: s.id || `card_s${idx + 1}`,
        title: typeof s === 'string' ? s : s.name || '',
        category: s.category || 'Core',
        cardStyle: null,
      })),
    });
  }

  if (Array.isArray(c.education) && c.education.length > 0) {
    setSection('education', {
      items: c.education.map((edu, idx) => ({
        cardId: edu.id || `card_edu${idx + 1}`,
        title: edu.degree || '',
        institution: edu.institution || '',
        duration: edu.duration || '',
        summary: edu.description || '',
        cardStyle: null,
      })),
    });
  }

  setSection('contact', {
    data: { email: p.email || '', linkedin: p.linkedin || '', github: p.github || '', website: p.portfolio || '' },
  });

  if (p.github) {
    base.widgets.github = {
      enabled: true,
      username: p.github.split('/').filter(Boolean).pop() || '',
      showHeatmap: true,
      showPinned: true,
    };
  }

  base.seo = {
    title: legacy.seo?.metaTitle || `${p.fullName || 'Portfolio'}`,
    description: legacy.seo?.metaDescription || p.bio || '',
    ogImageUrl: legacy.seo?.ogImage || '',
    noIndex: false,
  };

  return base;
};
