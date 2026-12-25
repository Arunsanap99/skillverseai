import {
  Github,
  Linkedin,
  Globe,
  Link2,
  Mail,
  Phone,
  MapPin,
  Code2,
  ExternalLink,
} from 'lucide-react';

export const LINK_ICON_OPTIONS = [
  { id: 'none', label: 'No Icon', icon: null },
  { id: 'github', label: 'GitHub', icon: Github },
  { id: 'linkedin', label: 'LinkedIn', icon: Linkedin },
  { id: 'globe', label: 'Website / Portfolio', icon: Globe },
  { id: 'link', label: 'Link', icon: Link2 },
  { id: 'code', label: 'Code', icon: Code2 },
  { id: 'external', label: 'External', icon: ExternalLink },
  { id: 'mail', label: 'Email', icon: Mail },
  { id: 'phone', label: 'Phone', icon: Phone },
  { id: 'map-pin', label: 'Location', icon: MapPin },
];

export const getLinkIconComponent = (iconId) => {
  if (!iconId || iconId === 'none' || iconId === 'blank') return null;
  const found = LINK_ICON_OPTIONS.find((opt) => opt.id === iconId);
  return found ? found.icon : null;
};

export const normalizeHref = (rawUrl) => {
  const url = String(rawUrl || '').trim();
  if (!url) return '';
  if (/^(https?:\/\/|mailto:|tel:)/i.test(url)) return url;
  return `https://${url}`;
};

export const stripProtocol = (rawUrl) =>
  String(rawUrl || '')
    .trim()
    .replace(/^https?:\/\/(www\.)?/i, '')
    .replace(/\/$/, '');

/**
 * Derive ordered personal social/custom link items for preview & PDF rendering.
 * Preserves legacy github/linkedin/portfolio/website fields while preferring customLinks.
 */
export const getPersonalLinkItems = (personal = {}) => {
  const items = [];
  const customLinks = Array.isArray(personal.customLinks) ? personal.customLinks : null;

  if (customLinks && customLinks.length > 0) {
    customLinks.forEach((link) => {
      const url = String(link?.url || '').trim();
      const label = String(link?.label || '').trim();
      if (!url && !label) return;
      items.push({
        icon: getLinkIconComponent(link?.icon),
        text: label || stripProtocol(url),
        href: url ? normalizeHref(url) : undefined,
        isSocial: true,
      });
    });
    return items;
  }

  // Fallback for legacy resumes without customLinks
  if (personal.github) {
    items.push({
      icon: getLinkIconComponent(personal.githubIcon ?? 'github'),
      text: String(personal.githubLabel || '').trim() || stripProtocol(personal.github),
      href: normalizeHref(personal.github),
      isSocial: true,
    });
  }
  if (personal.linkedin) {
    items.push({
      icon: getLinkIconComponent(personal.linkedinIcon ?? 'linkedin'),
      text: String(personal.linkedinLabel || '').trim() || stripProtocol(personal.linkedin),
      href: normalizeHref(personal.linkedin),
      isSocial: true,
    });
  }
  const siteUrl = personal.portfolio || personal.website;
  if (siteUrl) {
    items.push({
      icon: getLinkIconComponent(personal.portfolioIcon ?? personal.websiteIcon ?? 'globe'),
      text:
        String(personal.portfolioLabel || personal.websiteLabel || '').trim() ||
        stripProtocol(siteUrl),
      href: normalizeHref(siteUrl),
      isSocial: true,
    });
  }

  return items;
};

