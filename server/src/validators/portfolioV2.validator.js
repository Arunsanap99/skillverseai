/**
 * SkillVerse AI — Unified Portfolio JSON Schema V2.0 (Server Zod Validator)
 *
 * Strictly validates the template-agnostic portfolio document tree stored in
 * Firestore under `portfolios/{portfolioId}` and `users/{uid}/portfolios/{portfolioId}`.
 */

import { z } from 'zod';

export const RESERVED_SLUGS = new Set([
  'www',
  'api',
  'admin',
  'app',
  'mail',
  'cdn',
  'static',
  'assets',
  'auth',
  'login',
  'signup',
  'dashboard',
  'support',
  'help',
  'docs',
  'status',
  'blog',
]);

export const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;

export const CARD_VARIANTS = [
  'default',
  'bento',
  'glass-elevated',
  'outlined-minimal',
  'bordered',
  'minimal',
  'featured-wide',
];

export const SECTION_TYPES = [
  'hero',
  'about',
  'projects',
  'experience',
  'skills',
  'education',
  'certifications',
  'testimonials',
  'github',
  'contact',
  'custom',
];

export const cardStyleSchema = z
  .object({
    variant: z.enum(CARD_VARIANTS).optional(),
    borderColor: z.string().max(64).nullable().optional(),
    borderStyle: z.string().max(120).nullable().optional(),
    shadowDepth: z.enum(['none', 'sm', 'md', 'lg', 'glow']).optional(),
    padding: z.enum(['compact', 'normal', 'relaxed']).optional(),
    accentColor: z.string().max(64).nullable().optional(),
    colSpan: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  })
  .nullable()
  .optional();

export const sectionItemSchema = z
  .object({
    cardId: z.string().min(1).max(80),
    title: z.string().max(240).optional(),
    subtitle: z.string().max(240).optional(),
    summary: z.string().max(4000).optional(),
    role: z.string().max(200).optional(),
    company: z.string().max(200).optional(),
    institution: z.string().max(200).optional(),
    duration: z.string().max(120).optional(),
    location: z.string().max(160).optional(),
    issuer: z.string().max(200).optional(),
    date: z.string().max(120).optional(),
    author: z.string().max(160).optional(),
    quote: z.string().max(2000).optional(),
    category: z.string().max(120).optional(),
    tags: z.array(z.string().max(60)).max(30).optional(),
    liveUrl: z.string().max(500).optional(),
    repoUrl: z.string().max(500).optional(),
    imageUrl: z.string().max(500).optional(),
    metrics: z.string().max(200).optional(),
    featured: z.boolean().optional(),
    cardStyle: cardStyleSchema,
  })
  .passthrough();

export const sectionSchema = z.object({
  id: z.string().min(1).max(80),
  type: z.enum(SECTION_TYPES),
  title: z.string().max(120).optional(),
  visible: z.boolean().default(true),
  order: z.number().int().min(0).max(100),
  layoutVariant: z.string().max(80).optional(),
  data: z.record(z.any()).optional(),
  items: z.array(sectionItemSchema).optional(),
  styleOverride: z
    .object({
      paddingY: z.string().max(40).nullable().optional(),
      bgOverride: z.string().max(80).nullable().optional(),
    })
    .optional(),
});

export const globalThemeSchema = z.object({
  colorPalette: z.object({
    bg: z.string().max(64),
    surface: z.string().max(64),
    primary: z.string().max(64),
    text: z.string().max(64),
    muted: z.string().max(64).optional(),
  }),
  typography: z.object({
    headingFont: z.string().max(80),
    bodyFont: z.string().max(80),
    scale: z.union([z.string(), z.number()]).optional(),
  }),
  spacing: z.enum(['compact', 'comfortable', 'spacious']).default('comfortable'),
  borderRadius: z.string().max(32).default('12px'),
  borderStyle: z.string().max(120).default('1px solid rgba(255,255,255,0.08)'),
});

export const widgetsSchema = z.object({
  github: z
    .object({
      enabled: z.boolean().default(false),
      username: z.string().max(80).default(''),
      showHeatmap: z.boolean().default(true),
      showPinned: z.boolean().default(true),
    })
    .default({}),
  contactForm: z
    .object({
      enabled: z.boolean().default(false),
      provider: z.enum(['resend', 'emailjs', 'formspree']).default('resend'),
      recipientEmail: z.string().max(160).default(''),
      fields: z.array(z.enum(['name', 'email', 'subject', 'message'])).default(['name', 'email', 'message']),
    })
    .default({}),
});

export const seoSchema = z.object({
  title: z.string().max(160).default(''),
  description: z.string().max(320).default(''),
  ogImageUrl: z.string().max(500).default(''),
  noIndex: z.boolean().default(false),
});

export const customCodeSchema = z.object({
  headCss: z.string().max(12000).default(''),
  analyticsId: z.string().max(64).default(''),
});

export const customDomainSchema = z
  .object({
    host: z.string().max(253).default(''),
    verified: z.boolean().default(false),
    sslStatus: z.enum(['none', 'pending', 'active', 'error']).default('none'),
  })
  .optional();

export const portfolioV2Schema = z.object({
  id: z.string().min(1).max(120),
  ownerUid: z.string().max(128).optional(),
  name: z.string().max(160).optional(),
  slug: z.string().max(64).optional(),
  customDomain: customDomainSchema,
  templateId: z.string().min(1).max(80).default('tpl_01_bento_neo'),
  status: z.enum(['draft', 'published']).default('draft'),
  globalTheme: globalThemeSchema,
  sections: z.array(sectionSchema).min(1).max(40),
  widgets: widgetsSchema.default({}),
  seo: seoSchema.default({}),
  customCode: customCodeSchema.default({}),
  publishedRevisionId: z.string().max(80).nullable().optional(),
});

export const validateSlug = (slug) => {
  const normalized = String(slug || '')
    .trim()
    .toLowerCase();
  if (!SLUG_REGEX.test(normalized)) {
    return { valid: false, reason: 'Slug must be 3-30 lowercase alphanumeric characters or hyphens.' };
  }
  if (RESERVED_SLUGS.has(normalized)) {
    return { valid: false, reason: `"${normalized}" is a reserved system slug.` };
  }
  return { valid: true, slug: normalized };
};

/**
 * Strip dangerous script tags, event handlers, and javascript: URIs from strings.
 */
export const sanitizePortfolioText = (value) => {
  if (typeof value !== 'string') return value;
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/on\w+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/javascript:/gi, '');
};

/**
 * Scope custom CSS under `.portfolio-root` and block dangerous `@import` / `expression()`.
 */
export const sanitizeScopedCss = (css = '') => {
  if (typeof css !== 'string') return '';
  const cleaned = css
    .replace(/@import\b[^;]*;?/gi, '')
    .replace(/expression\s*\([^)]*\)/gi, '')
    .replace(/url\s*\(\s*['"]?\s*javascript:[^)]*\)/gi, '')
    .trim();
  if (!cleaned) return '';
  if (cleaned.includes('.portfolio-root')) return cleaned;
  return `.portfolio-root {\n${cleaned}\n}`;
};

/**
 * Validate GA4 (G-XXXX) or Microsoft Clarity (alphanumeric) tracking IDs.
 */
export const isAllowedAnalyticsId = (id = '') => {
  if (!id) return true;
  return /^(G-[A-Z0-9]{6,16}|[a-z0-9]{8,16})$/i.test(String(id).trim());
};

/**
 * Convert a legacy Phase 1/2 `{ content, design }` portfolio object into V2.0 schema.
 */
export const migrateLegacyPortfolioToV2 = (legacy = {}) => {
  if (Array.isArray(legacy.sections) && legacy.globalTheme) {
    return legacy;
  }

  const c = legacy.content || {};
  const p = c.personalInfo || {};
  const sections = [
    {
      id: 'sec_hero',
      type: 'hero',
      title: 'Hero',
      visible: true,
      order: 0,
      layoutVariant: 'split-avatar',
      data: {
        name: p.fullName || '',
        headline: p.headline || '',
        bio: p.bio || '',
        avatarUrl: p.avatarUrl || '',
        location: p.location || '',
        ctaPrimary: { label: 'View Work', url: '#sec_projects' },
      },
      styleOverride: { paddingY: '80px', bgOverride: null },
    },
    {
      id: 'sec_about',
      type: 'about',
      title: 'About',
      visible: true,
      order: 1,
      layoutVariant: 'editorial',
      data: { summary: p.bio || '', email: p.email || '', location: p.location || '' },
      styleOverride: { paddingY: '64px', bgOverride: null },
    },
    {
      id: 'sec_projects',
      type: 'projects',
      title: 'Projects',
      visible: true,
      order: 2,
      layoutVariant: 'bento-grid-2col',
      items: (c.projects || []).map((proj, idx) => ({
        cardId: proj.id || `card_p${idx + 1}`,
        title: proj.title || '',
        summary: proj.description || '',
        tags: Array.isArray(proj.technologies) ? proj.technologies : [],
        liveUrl: proj.demo || '',
        repoUrl: proj.github || '',
        featured: Boolean(proj.featured),
        cardStyle: null,
      })),
    },
    {
      id: 'sec_experience',
      type: 'experience',
      title: 'Experience',
      visible: true,
      order: 3,
      layoutVariant: 'timeline',
      items: (c.experiences || []).map((exp, idx) => ({
        cardId: exp.id || `card_e${idx + 1}`,
        role: exp.role || '',
        company: exp.company || '',
        duration: exp.duration || '',
        location: exp.location || '',
        summary: exp.description || '',
        tags: Array.isArray(exp.technologies) ? exp.technologies : [],
        cardStyle: null,
      })),
    },
    {
      id: 'sec_skills',
      type: 'skills',
      title: 'Skills',
      visible: true,
      order: 4,
      layoutVariant: 'pill-grid',
      items: (c.skills || []).map((s, idx) => ({
        cardId: s.id || `card_s${idx + 1}`,
        title: typeof s === 'string' ? s : s.name || '',
        category: s.category || 'Core',
        cardStyle: null,
      })),
    },
    {
      id: 'sec_education',
      type: 'education',
      title: 'Education',
      visible: true,
      order: 5,
      layoutVariant: 'stacked',
      items: (c.education || []).map((edu, idx) => ({
        cardId: edu.id || `card_edu${idx + 1}`,
        title: edu.degree || '',
        institution: edu.institution || '',
        duration: edu.duration || '',
        summary: edu.description || '',
        cardStyle: null,
      })),
    },
    {
      id: 'sec_certifications',
      type: 'certifications',
      title: 'Certifications',
      visible: (c.certifications || []).length > 0,
      order: 6,
      layoutVariant: 'grid-2col',
      items: (c.certifications || []).map((cert, idx) => ({
        cardId: cert.id || `card_c${idx + 1}`,
        title: cert.title || cert.name || '',
        issuer: cert.issuer || '',
        date: cert.date || '',
        cardStyle: null,
      })),
    },
    {
      id: 'sec_contact',
      type: 'contact',
      title: 'Contact',
      visible: true,
      order: 7,
      layoutVariant: 'split-form',
      data: {
        email: p.email || '',
        linkedin: p.linkedin || '',
        github: p.github || '',
        website: p.portfolio || '',
      },
    },
  ];

  return {
    id: legacy.id || 'pf_draft',
    ownerUid: legacy.ownerUid || '',
    name: legacy.name || p.fullName || 'Untitled Portfolio',
    slug: legacy.slug || '',
    customDomain: legacy.customDomain
      ? typeof legacy.customDomain === 'string'
        ? { host: legacy.customDomain, verified: false, sslStatus: 'none' }
        : legacy.customDomain
      : { host: '', verified: false, sslStatus: 'none' },
    templateId: legacy.templateId || legacy.design?.templateId || 'tpl_01_bento_neo',
    status: legacy.isDraft === false || legacy.status === 'published' ? 'published' : 'draft',
    globalTheme: {
      colorPalette: {
        bg: '#0B0F19',
        surface: '#151B2B',
        primary: '#38BDF8',
        text: '#F8FAFC',
        muted: '#94A3B8',
      },
      typography: {
        headingFont: 'Space Grotesk',
        bodyFont: 'Inter',
        scale: '1.0',
      },
      spacing: 'comfortable',
      borderRadius: '12px',
      borderStyle: '1px solid rgba(255,255,255,0.08)',
    },
    sections,
    widgets: {
      github: {
        enabled: Boolean(p.github),
        username: (p.github || '').split('/').filter(Boolean).pop() || '',
        showHeatmap: true,
        showPinned: true,
      },
      contactForm: {
        enabled: true,
        provider: 'resend',
        recipientEmail: p.email || '',
        fields: ['name', 'email', 'message'],
      },
    },
    seo: {
      title: legacy.seo?.metaTitle || `${p.fullName || 'Portfolio'} — ${p.headline || 'SkillVerse'}`,
      description: legacy.seo?.metaDescription || p.bio || '',
      ogImageUrl: legacy.seo?.ogImage || '',
      noIndex: false,
    },
    customCode: {
      headCss: legacy.customHeadHtml || '',
      analyticsId: '',
    },
    publishedRevisionId: legacy.publishedRevisionId || null,
  };
};
