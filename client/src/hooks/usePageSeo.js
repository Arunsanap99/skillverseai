import { useEffect } from 'react';

const SITE_URL = 'https://skillverse.web.app';
const DEFAULT_TITLE = 'SkillVerse AI — Learn • Build • Grow • Get Placed';
const DEFAULT_DESCRIPTION =
  'AI-powered student learning and placement preparation platform with Study Studio, DSA coding practice, aptitude tests, AI mock interviews, resume builder, and career advisor.';

function upsertMeta(attr, key, content) {
  if (!content) return;
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href) {
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Updates document title, robots directive, description, and canonical URL per route.
 */
export function usePageSeo({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  robots = 'index, follow',
  canonicalPath,
} = {}) {
  useEffect(() => {
    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', robots);

    if (canonicalPath !== undefined) {
      const normalized = canonicalPath.startsWith('http')
        ? canonicalPath
        : `${SITE_URL}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`;
      upsertCanonical(normalized);
      upsertMeta('property', 'og:url', normalized);
    }

    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
  }, [title, description, robots, canonicalPath]);
}
