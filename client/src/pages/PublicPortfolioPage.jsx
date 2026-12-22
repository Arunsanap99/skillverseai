/**
 * SkillVerse AI — Public Portfolio Page (Phase 3)
 *
 * Renders a published portfolio for public visitors. No login required.
 * Sets SEO metadata (title, description, Open Graph, canonical URL) and
 * tracks privacy-conscious analytics events (page view, project clicks,
 * GitHub clicks, resume downloads).
 */

import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { RenderPortfolioTemplate } from '../components/portfolio/templateRegistry';
import TemplateRendererBase from '../components/portfolio/v2/templates/TemplateRendererBase';
import { portfolioApi } from '../services/portfolioApi';
import { toast } from 'sonner';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { ExternalLink, Mail, Download, Github } from 'lucide-react';

const sanitizeHeadHtml = (html) => {
  if (!html || typeof html !== 'string') return '';
  // Strip script tags and inline event handlers to prevent XSS.
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\s(on\w+)\s*=\s*("[^"]*"|'[^']*')/gi, '');
};

const injectCustomHeadHtml = (html) => {
  const clean = sanitizeHeadHtml(html);
  if (!clean) return;
  const el = document.createElement('div');
  el.innerHTML = clean;
  Array.from(el.childNodes).forEach((node) => {
    try {
      document.head.appendChild(node.cloneNode(true));
    } catch {
      // ignore nodes that can't be moved into head
    }
  });
};

const setSeoMeta = (portfolio) => {
  const heroData = Array.isArray(portfolio.sections)
    ? portfolio.sections.find((s) => s.type === 'hero')?.data || {}
    : {};
  const p = portfolio.personalInfo || {
    fullName: heroData.name || portfolio.name || '',
    bio: heroData.bio || '',
    headline: heroData.headline || '',
  };
  const seo = portfolio.seo || {};
  const title = seo.title || seo.metaTitle || (p.fullName ? `${p.fullName} — Portfolio` : 'SkillVerse Portfolio');
  const description = seo.description || seo.metaDescription || p.bio || p.headline || `Professional portfolio of ${p.fullName || 'a SkillVerse user'}`;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const canonicalUrl = portfolio.slug ? `${origin}/p/${portfolio.slug}` : origin;
  const favicon = seo.favicon || '';

  document.title = title;

  const meta = [
    { attr: 'name', key: 'description', content: description },
    { attr: 'name', key: 'keywords', content: `${p.fullName || ''}, portfolio, skills, projects`.replace(/,\s*$/, '') },
    { attr: 'property', key: 'og:title', content: title },
    { attr: 'property', key: 'og:description', content: description },
    { attr: 'property', key: 'og:type', content: 'profile' },
    { attr: 'property', key: 'og:url', content: canonicalUrl },
    ...(seo.ogImage ? [{ attr: 'property', key: 'og:image', content: seo.ogImage }] : []),
    { attr: 'name', key: 'twitter:title', content: title },
    { attr: 'name', key: 'twitter:description', content: description },
    { attr: 'name', key: 'twitter:card', content: 'summary' },
  ];

  meta.forEach(({ attr, key, content }) => {
    if (!content) return;
    let el = document.querySelector(`meta[${attr}="${key}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  });

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', canonicalUrl);

  let robots = document.querySelector('meta[name="robots"]');
  if (!robots) {
    robots = document.createElement('meta');
    robots.setAttribute('name', 'robots');
    document.head.appendChild(robots);
  }
  robots.setAttribute('content', 'index, follow');

  // Favicon
  if (favicon) {
    let icon = document.querySelector('link[rel="icon"]');
    if (!icon) {
      icon = document.createElement('link');
      icon.setAttribute('rel', 'icon');
      document.head.appendChild(icon);
    }
    icon.setAttribute('href', favicon);
  }
};

export const PublicPortfolioPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const trackEvent = useCallback(
    (eventType, extra = {}) => {
      try {
        if (!window.__pfPortfolioId) return;
        const payload = {
          portfolioId: window.__pfPortfolioId,
          eventType,
          ip: '',
          userAgent: navigator.userAgent,
          referrer: document.referrer,
          path: window.location.pathname,
          ...extra,
        };
        void portfolioApi.recordAnalyticsEvent(payload).catch(() => {});
      } catch {
        // ignore
      }
    },
    []
  );

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await portfolioApi.getPublicPortfolio(slug);
        setPortfolio(data);
        window.__pfPortfolioId = data.id;
        setSeoMeta(data);
        injectCustomHeadHtml(data.customHeadHtml);

        trackEvent('page_view');
      } catch (err) {
        setError(err.message || 'Failed to load portfolio.');
      } finally {
        setLoading(false);
      }
    };

    load();

    return () => {
      delete window.__pfPortfolioId;
    };
  }, [slug, trackEvent]);

  const handleProjectClick = (project) => {
    trackEvent('project_click', { path: `/p/${slug}/project/${project.id}` });
  };

  const handleGithubClick = (url) => {
    trackEvent('github_click', { path: url });
  };

  const handleResumeDownload = () => {
    trackEvent('resume_download');
  };

  useEffect(() => {
    if (!portfolio?.id || !Array.isArray(portfolio.sections) || !portfolio.globalTheme) return;
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      try {
        navigator.sendBeacon(
          '/api/v1/public/analytics/hit',
          new Blob(
            [JSON.stringify({ portfolioId: portfolio.id, eventType: 'page_view', referrer: document.referrer || '' })],
            { type: 'application/json' }
          )
        );
      } catch {
        // ignore beacon errors
      }
    }
  }, [portfolio?.id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="flex h-12 w-12 rounded-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 animate-spin">
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </div>
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">Loading portfolio...</p>
      </div>
    );
  }

  if (error || !portfolio) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-6">
        <EmptyState
          icon={<div className="h-12 w-12 text-slate-400"><ExternalLink className="h-full w-full" /></div>}
          title={error ? 'Unable to load portfolio' : 'Portfolio not found'}
          description={error ? error : 'This portfolio is not published or the link is invalid.'}
          actionLabel="Return home"
          onAction={() => navigate('/')}
        />
      </div>
    );
  }

  if (Array.isArray(portfolio.sections) && portfolio.globalTheme) {
    return (
      <>
        {portfolio.customCode?.headCss && <style>{portfolio.customCode.headCss}</style>}
        <TemplateRendererBase doc={portfolio} />
      </>
    );
  }

  const p = portfolio.personalInfo || {};
  const templateId = portfolio.templateId || 'minimal-professional-classic';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="sticky top-0 z-20 bg-slate-50/80 dark:bg-slate-950/80 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <ExternalLink className="h-5 w-5 text-slate-400" />
              <Link to="/" className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                SkillVerse
              </Link>
            </div>
            <div className="flex items-center gap-3">
              {p.linkedin && (
                <a
                  href={p.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-colors"
                  onClick={(e) => {
                    handleGithubClick(p.linkedin);
                  }}
                >
                  LinkedIn
                </a>
              )}
              {p.github && (
                <a
                  href={p.github}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-colors"
                  onClick={(e) => {
                    handleGithubClick(p.github);
                  }}
                >
                  <Github className="h-3 w-3" /> GitHub
                </a>
              )}
              {p.email && (
                <a
                  href={`mailto:${p.email}`}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <Mail className="h-3 w-3 mr-1.5" />
                  Contact
                </a>
              )}
              <button
                onClick={handleResumeDownload}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-colors"
              >
                <Download className="h-3 w-3 mr-1.5" />
                Resume
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
        <Card className="p-0 overflow-hidden">
          <div className="relative bg-slate-50 dark:bg-slate-900">
            <RenderPortfolioTemplate
              templateId={templateId}
              data={portfolio.content || {}}
            />
          </div>
        </Card>

        {portfolio.content?.projects?.length > 0 && (
          <div className="mt-8">
            <PageHeader title="Featured Projects" description="Explore the work showcased on this portfolio." />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {portfolio.content.projects.map((proj) => (
                <Card
                  key={proj.id}
                  className="group hover:shadow-md transition-shadow h-full"
                  onClick={() => handleProjectClick(proj)}
                >
                  <div className="p-5">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {proj.title}
                    </h3>
                    {proj.description && (
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 line-clamp-3">
                        {proj.description}
                      </p>
                    )}
                    {proj.technologies?.length && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {proj.technologies.slice(0, 5).map((t) => (
                          <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-700/60 dark:text-slate-300">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                    {proj.github && (
                      <a
                        href={proj.github}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-4 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                        onClick={(e) => {
                          handleGithubClick(proj.github);
                        }}
                      >
                        View Source <ExternalLink className="h-3 w-3 ml-1" />
                      </a>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Built with{' '}
              <a href="/" className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium">
                SkillVerse AI
              </a>
            </p>
            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              {p.email && (
                <a href={`mailto:${p.email}`} className="hover:text-indigo-600 dark:hover:text-indigo-400">
                  {p.email}
                </a>
              )}
              {p.location && <span>{p.location}</span>}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PublicPortfolioPage;
