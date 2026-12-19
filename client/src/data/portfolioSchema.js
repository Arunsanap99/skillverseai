/**
 * SkillVerse AI — Shared Portfolio JSON Schema (Phase 2)
 *
 * Single source of truth for portfolio content + design. All 25 Phase 1 templates
 * render from `content`; `design` holds template-specific layout/typography/color
 * settings kept separate from content so template switching preserves user data.
 *
 * Validation is dependency-free (no zod on client) so the editor can validate
 * inline without a build step. Server mirrors these rules in portfolio.controller.
 */

import {
  PORTFOLIO_SECTIONS,
  getPortfolioTemplate,
  countImplementedTemplates,
  PORTFOLIO_TEMPLATES,
} from './portfolioTemplates';

export { PORTFOLIO_SECTIONS };

export const DEFAULT_CONTENT = {
  personalInfo: {
    fullName: '',
    headline: '',
    bio: '',
    email: '',
    location: '',
    linkedin: '',
    github: '',
    portfolio: '',
    avatarUrl: '',
    phone: '',
  },
  skills: [],
  projects: [],
  experiences: [],
  education: [],
  certifications: [],
  achievements: [],
  contact: {},
};

export const DEFAULT_DESIGN = {
  templateId: 'minimal-professional-classic',
  variant: null,
  visibleSections: [...PORTFOLIO_SECTIONS],
  typography: {
    headingFont: 'sans',
    bodyFont: 'sans',
    headingScale: 1,
    bodyScale: 1,
  },
  colors: {
    accent: 'indigo',
    background: 'white',
    surface: 'white',
    text: 'slate-900',
    muted: 'slate-500',
  },
  spacing: {
    sectionPadding: 6,
    gap: 4,
  },
  layout: {
    maxWidth: 'max-w-3xl',
    containerPadding: 5,
  },
};

export const SECTION_LABELS = {
  hero: 'Hero',
  about: 'About',
  skills: 'Skills',
  projects: 'Projects',
  experience: 'Experience',
  education: 'Education',
  certifications: 'Certifications',
  achievements: 'Achievements',
  contact: 'Contact',
};

export const REQUIRED_ID_FIELDS = ['skills', 'projects', 'experiences', 'education', 'certifications', 'achievements'];

/**
 * Ensure every array item has a stable id (editor reordering depends on it).
 */
export const normalizeContent = (content = {}) => {
  const next = { ...DEFAULT_CONTENT, ...content };
  REQUIRED_ID_FIELDS.forEach((key) => {
    const arr = Array.isArray(next[key]) ? next[key] : [];
    next[key] = arr.map((item, i) => ({
      ...(typeof item === 'string' ? { name: item, value: item } : item),
      id: item && item.id ? item.id : `${key.slice(0, 3)}-${i + 1}`,
    }));
  });
  return next;
};

/**
 * Merge a profile/resume-shaped object into portfolio content, preserving only
 * real (non-dummy) values. Never invents projects/experience/achievements.
 */
export const contentFromProfile = (profile = {}) => {
  const p = profile.personalInfo || profile;
  return normalizeContent({
    personalInfo: {
      fullName: p.fullName || p.displayName || '',
      headline: p.headline || '',
      bio: p.bio || '',
      email: p.email || '',
      location: p.location || '',
      linkedin: p.linkedin || '',
      github: p.github || '',
      portfolio: p.portfolio || '',
      avatarUrl: p.avatarUrl || '',
      phone: p.phone || '',
    },
    skills: Array.isArray(profile.skills)
      ? profile.skills.map((s) => ({ name: s.name || s, verified: Boolean(s.verified) }))
      : [],
    projects: Array.isArray(profile.projects)
      ? profile.projects.map((proj) => ({
          id: proj.id,
          title: proj.title || '',
          description: proj.description || '',
          technologies: Array.isArray(proj.technologies) ? proj.technologies : [],
          github: proj.github || '',
          demo: proj.demo || '',
          featured: Boolean(proj.featured),
          stars: Number(proj.stars) || 0,
        }))
      : [],
    experiences: Array.isArray(profile.experiences)
      ? profile.experiences.map((e) => ({
          id: e.id,
          role: e.role || '',
          company: e.company || '',
          duration: e.duration || '',
          description: e.description || '',
          location: e.location || '',
          technologies: Array.isArray(e.technologies) ? e.technologies : [],
        }))
      : [],
    education: Array.isArray(profile.education)
      ? profile.education.map((edu) => ({
          id: edu.id,
          degree: edu.degree || '',
          institution: edu.institution || '',
          duration: edu.duration || '',
          description: edu.description || '',
          score: edu.score || '',
        }))
      : Array.isArray(profile.education?.history)
        ? profile.education.history.map((edu) => ({
            id: edu.id,
            degree: edu.degree || '',
            institution: edu.institution || '',
            duration: edu.duration || '',
            description: edu.details || edu.description || '',
            score: edu.score || '',
          }))
        : [],
    certifications: Array.isArray(profile.certifications)
      ? profile.certifications.map((c) => ({
          id: c.id,
          name: c.name || '',
          issuer: c.issuer || '',
          issueDate: c.issueDate || '',
          expiryDate: c.expiryDate || '',
          credentialId: c.credentialId || '',
          verifyUrl: c.verifyUrl || '',
        }))
      : [],
    achievements: Array.isArray(profile.achievements)
      ? profile.achievements.map((a) => ({
          id: a.id,
          title: a.title || '',
          organization: a.organization || '',
          year: a.year || '',
          description: a.description || '',
        }))
      : [],
    contact: {},
  });
};

/**
 * Validate portfolio content + design. Returns { valid, errors }.
 * Never flags missing optional fields as errors — only structural problems.
 */
export const validatePortfolio = (content = {}, design = {}) => {
  const errors = [];
  const p = content.personalInfo || {};

  if (!p.fullName || !String(p.fullName).trim()) {
    errors.push('Full name is required.');
  }

  if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) {
    errors.push('Enter a valid email address.');
  }

  if (p.linkedin && !/^https?:\/\//.test(p.linkedin) && !p.linkedin.startsWith('linkedin.com')) {
    errors.push('LinkedIn should be a URL or linkedin.com handle.');
  }

  if (p.github && !/^https?:\/\//.test(p.github) && !p.github.startsWith('github.com')) {
    errors.push('GitHub should be a URL or github.com handle.');
  }

  const template = getPortfolioTemplate(design.templateId || DEFAULT_DESIGN.templateId);
  if (!template || !template.implemented) {
    errors.push('Selected template is not implemented.');
  }

  // Ensure visibleSections only references known sections
  const visible = Array.isArray(design.visibleSections) ? design.visibleSections : PORTFOLIO_SECTIONS;
  const invalidSections = visible.filter((s) => !PORTFOLIO_SECTIONS.includes(s));
  if (invalidSections.length > 0) {
    errors.push(`Unknown section(s): ${invalidSections.join(', ')}`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

/**
 * Default design for a given template id (falls back to default).
 */
export const defaultDesignForTemplate = (templateId) => {
  const template = getPortfolioTemplate(templateId);
  const accent = template ? template.accent : DEFAULT_DESIGN.colors.accent;
  return {
    ...DEFAULT_DESIGN,
    templateId,
    colors: { ...DEFAULT_DESIGN.colors, accent },
  };
};

export const isImplementedTemplate = (templateId) => {
  const t = getPortfolioTemplate(templateId);
  return Boolean(t && t.implemented);
};

export const getImplementedTemplateIds = () =>
  PORTFOLIO_TEMPLATES.filter((t) => t.implemented).map((t) => t.id);

export const PORTFOLIO_TEMPLATES_REEXPORT = PORTFOLIO_TEMPLATES;
