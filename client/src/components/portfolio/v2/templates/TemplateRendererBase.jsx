/**
 * SkillVerse AI — V2.0 Template-Agnostic Portfolio Renderer
 *
 * Renders any of the 20 curated templates from the unified JSON tree (`doc`),
 * applying `globalTheme`, template `layoutMode`, and per-card `cardStyle` overrides.
 * Supports both live public viewing and interactive Canva-style Studio editing.
 */

import React, { useEffect } from 'react';
import { ExternalLink, Github, MapPin, Mail, Sparkles, Copy, Trash2, Paintbrush } from 'lucide-react';
import { getTemplateMeta } from './registry';
import { GitHubLiveWidget } from '../widgets/GitHubLiveWidget';
import { ContactFormWidget } from '../widgets/ContactFormWidget';

const SPACING_MAP = {
  compact: 'py-6 gap-4',
  comfortable: 'py-10 gap-6',
  spacious: 'py-14 gap-8',
};

const CARD_PADDING_MAP = {
  compact: 'p-3.5',
  normal: 'p-5',
  relaxed: 'p-7',
};

const SHADOW_MAP = {
  none: 'none',
  sm: '0 2px 8px rgba(0,0,0,0.08)',
  md: '0 8px 24px rgba(0,0,0,0.14)',
  lg: '0 16px 40px rgba(0,0,0,0.22)',
  glow: '0 0 24px rgba(56, 189, 248, 0.25)',
};

const resolveCardStyles = (cardStyle, templateMeta, globalTheme) => {
  const variant = cardStyle?.variant || templateMeta.defaultCardVariant || 'bento';
  const palette = globalTheme?.colorPalette || templateMeta.defaultTokens.colorPalette;
  const radius = globalTheme?.borderRadius || templateMeta.defaultTokens.borderRadius;
  const baseBorder = globalTheme?.borderStyle || templateMeta.defaultTokens.borderStyle;

  const style = {
    borderRadius: radius,
    backgroundColor: palette.surface,
    border: baseBorder,
    boxShadow: SHADOW_MAP[cardStyle?.shadowDepth || 'none'] || 'none',
  };

  if (variant === 'glass-elevated') {
    style.backdropFilter = 'blur(14px)';
    style.backgroundColor = palette.bg.startsWith('#F') || palette.bg === '#FFFFFF'
      ? 'rgba(255, 255, 255, 0.72)'
      : 'rgba(255, 255, 255, 0.06)';
    style.boxShadow = cardStyle?.shadowDepth ? SHADOW_MAP[cardStyle.shadowDepth] : '0 8px 32px rgba(0, 0, 0, 0.18)';
  } else if (variant === 'outlined-minimal') {
    style.backgroundColor = 'transparent';
    style.border = `1px solid ${cardStyle?.borderColor || palette.muted || 'rgba(148,163,184,0.35)'}`;
  } else if (variant === 'bordered') {
    style.border = `2px solid ${cardStyle?.borderColor || palette.text}`;
    style.boxShadow = templateMeta.layoutMode === 'brutalist' ? `4px 4px 0px ${palette.text}` : style.boxShadow;
  } else if (variant === 'minimal') {
    style.backgroundColor = 'transparent';
    style.border = 'none';
    style.borderBottom = `1px solid ${palette.muted ? `${palette.muted}33` : 'rgba(148,163,184,0.2)'}`;
    style.borderRadius = '0px';
  } else if (variant === 'featured-wide') {
    style.border = `1.5px solid ${cardStyle?.accentColor || cardStyle?.borderColor || palette.primary}`;
  }

  if (cardStyle?.borderColor && variant !== 'minimal') {
    style.borderColor = cardStyle.borderColor;
  }

  const colSpan =
    cardStyle?.colSpan === 3
      ? 'md:col-span-3'
      : cardStyle?.colSpan === 2 || variant === 'featured-wide'
        ? 'md:col-span-2'
        : '';

  const paddingClass = CARD_PADDING_MAP[cardStyle?.padding || 'normal'];

  return { style, colSpan, paddingClass, accent: cardStyle?.accentColor || palette.primary };
};

const EditableText = ({ value, onChange, isInteractive, className = '', as: Tag = 'span', style = {} }) => {
  if (!isInteractive || !onChange) {
    return <Tag className={className} style={style}>{value}</Tag>;
  }
  return (
    <Tag
      contentEditable
      suppressContentEditableWarning
      onBlur={(e) => {
        const next = e.currentTarget.textContent ?? '';
        if (next !== value) onChange(next);
      }}
      onClick={(e) => e.stopPropagation()}
      className={`${className} outline-none focus:ring-1 focus:ring-sky-400/70 rounded px-0.5 -mx-0.5 cursor-text`}
      style={style}
    >
      {value}
    </Tag>
  );
};

export default function TemplateRendererBase({
  doc,
  isInteractive = false,
  selectedBlockId = null,
  selectedCardId = null,
  onSelectBlock = null,
  onSelectCard = null,
  onUpdateSectionData = null,
  onUpdateCard = null,
  onDuplicateCard = null,
  onDeleteCard = null,
}) {
  const templateMeta = getTemplateMeta(doc?.templateId);
  const theme = doc?.globalTheme || templateMeta.defaultTokens;
  const palette = theme.colorPalette || templateMeta.defaultTokens.colorPalette;
  const typo = theme.typography || templateMeta.defaultTokens.typography;

  useEffect(() => {
    const fonts = [typo.headingFont, typo.bodyFont].filter(
      (f) => f && !['sans', 'serif', 'mono', 'system-ui'].includes(f.toLowerCase())
    );
    if (!fonts.length) return;
    const families = [...new Set(fonts)].map((f) => `family=${encodeURIComponent(f)}:wght@400;500;600;700`).join('&');
    const id = 'skillverse-portfolio-gfonts';
    let link = document.getElementById(id);
    if (!link) {
      link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    link.href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
  }, [typo.headingFont, typo.bodyFont]);
  const spacingClass = SPACING_MAP[theme.spacing || 'comfortable'];
  if (!doc) return null;
  const visibleSections = (doc.sections || []).filter((s) => s.visible !== false).sort((a, b) => a.order - b.order);

  const isSidebarLayout = templateMeta.layoutMode === 'sidebar' || templateMeta.layoutMode === 'two-col';
  const isMobileStack = templateMeta.layoutMode === 'mobile-stack';

  const heroSection = visibleSections.find((s) => s.type === 'hero');
  const bodySections = isSidebarLayout ? visibleSections.filter((s) => s.type !== 'hero') : visibleSections;

  const renderSectionContent = (section) => {
    const data = section.data || {};
    const items = section.items || [];

    if (section.type === 'hero') {
      const isTerminal = templateMeta.layoutMode === 'terminal';
      return (
        <div className="space-y-4">
          {isTerminal && (
            <div className="text-xs font-mono opacity-75" style={{ color: palette.primary }}>
              $ whoami --portfolio
            </div>
          )}
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            {data.avatarUrl && (
              <img
                src={data.avatarUrl}
                alt={data.name || 'Avatar'}
                className="w-20 h-20 rounded-2xl object-cover shrink-0 border"
                style={{ borderColor: palette.primary }}
              />
            )}
            <div className="space-y-2">
              <EditableText
                as="h1"
                value={data.name || 'Your Name'}
                isInteractive={isInteractive}
                onChange={(val) => onUpdateSectionData?.(section.id, { name: val })}
                className="text-3xl sm:text-4xl font-bold tracking-tight block"
                style={{ fontFamily: typo.headingFont }}
              />
              <EditableText
                as="p"
                value={data.headline || 'Headline'}
                isInteractive={isInteractive}
                onChange={(val) => onUpdateSectionData?.(section.id, { headline: val })}
                className="text-base sm:text-lg font-medium block"
                style={{ color: palette.primary }}
              />
            </div>
          </div>
          {data.bio && (
            <EditableText
              as="p"
              value={data.bio}
              isInteractive={isInteractive}
              onChange={(val) => onUpdateSectionData?.(section.id, { bio: val })}
              className="text-sm sm:text-base leading-relaxed max-w-2xl block"
              style={{ color: palette.muted || palette.text }}
            />
          )}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {data.ctaPrimary?.label && (
              <a
                href={isInteractive ? undefined : data.ctaPrimary.url || '#projects'}
                onClick={(e) => isInteractive && e.preventDefault()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: palette.primary,
                  color: palette.bg,
                  borderRadius: theme.borderRadius || '10px',
                }}
              >
                {data.ctaPrimary.label}
              </a>
            )}
            {data.location && (
              <span className="inline-flex items-center gap-1 text-xs" style={{ color: palette.muted }}>
                <MapPin className="w-3.5 h-3.5" /> {data.location}
              </span>
            )}
          </div>
        </div>
      );
    }

    if (section.type === 'about' || section.type === 'custom') {
      return (
        <div className="space-y-2">
          <h2 className="text-xl font-semibold" style={{ fontFamily: typo.headingFont }}>
            {section.title || (section.type === 'about' ? 'About' : data.heading || 'Section')}
          </h2>
          <EditableText
            as="p"
            value={data.summary || data.body || ''}
            isInteractive={isInteractive}
            onChange={(val) =>
              onUpdateSectionData?.(section.id, section.type === 'about' ? { summary: val } : { body: val })
            }
            className="text-sm sm:text-base leading-relaxed block"
            style={{ color: palette.muted || palette.text }}
          />
        </div>
      );
    }

    if (section.type === 'github') {
      return (
        <div className="space-y-3">
          <h2 className="text-xl font-semibold" style={{ fontFamily: typo.headingFont }}>
            {section.title || 'GitHub Activity'}
          </h2>
          <GitHubLiveWidget
            username={data.username || doc.widgets?.github?.username}
            palette={palette}
            borderRadius={theme.borderRadius}
          />
        </div>
      );
    }

    if (section.type === 'contact') {
      return (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold" style={{ fontFamily: typo.headingFont }}>
            {section.title || 'Get in Touch'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2 text-sm" style={{ color: palette.muted }}>
              {data.email && (
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4" style={{ color: palette.primary }} />
                  <span>{data.email}</span>
                </div>
              )}
              {data.github && (
                <div className="flex items-center gap-2">
                  <Github className="w-4 h-4" style={{ color: palette.primary }} />
                  <span>{data.github}</span>
                </div>
              )}
            </div>
            <ContactFormWidget
              portfolioId={doc.id}
              enabled={doc.widgets?.contactForm?.enabled !== false}
              palette={palette}
              borderRadius={theme.borderRadius}
              isPreview={isInteractive}
            />
          </div>
        </div>
      );
    }

    if (section.type === 'skills') {
      return (
        <div className="space-y-3">
          <h2 className="text-xl font-semibold" style={{ fontFamily: typo.headingFont }}>
            {section.title || 'Skills'}
          </h2>
          <div className="flex flex-wrap gap-2">
            {items.map((item) => {
              const isSelected = isInteractive && selectedCardId === item.cardId;
              return (
                <button
                  key={item.cardId}
                  type="button"
                  onClick={(e) => {
                    if (!isInteractive) return;
                    e.stopPropagation();
                    onSelectCard?.(section.id, item.cardId);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium transition-all ${
                    isSelected ? 'ring-2 ring-sky-400' : ''
                  }`}
                  style={{
                    backgroundColor: palette.surface,
                    border: theme.borderStyle,
                    borderRadius: theme.borderRadius,
                    color: item.cardStyle?.accentColor || palette.text,
                  }}
                >
                  {item.title}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // Card-based sections: projects, experience, education, certifications, testimonials
    const gridCols =
      templateMeta.layoutMode === 'linear' || templateMeta.layoutMode === 'timeline' || isMobileStack
        ? 'grid-cols-1'
        : templateMeta.layoutMode === 'bento' || templateMeta.layoutMode === 'masonry'
          ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
          : 'grid-cols-1 md:grid-cols-2';

    return (
      <div className="space-y-4">
        <h2 className="text-xl font-semibold" style={{ fontFamily: typo.headingFont }}>
          {section.title || section.type}
        </h2>
        <div className={`grid ${gridCols} gap-4`}>
          {items.map((item) => {
            const { style, colSpan, paddingClass, accent } = resolveCardStyles(item.cardStyle, templateMeta, theme);
            const isCardSelected = isInteractive && selectedCardId === item.cardId;

            return (
              <div
                key={item.cardId}
                onClick={(e) => {
                  if (!isInteractive) return;
                  e.stopPropagation();
                  onSelectCard?.(section.id, item.cardId);
                }}
                className={`group relative transition-all ${colSpan} ${paddingClass} ${
                  isInteractive ? 'cursor-pointer hover:ring-1 hover:ring-sky-400/60' : ''
                } ${isCardSelected ? 'ring-2 ring-sky-400' : ''}`}
                style={style}
              >
                {isInteractive && (
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute top-2 right-2 flex items-center gap-1 bg-slate-900/90 text-white rounded-md px-1.5 py-1 text-[11px] z-10 shadow">
                    <button
                      type="button"
                      title="Style Card"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectCard?.(section.id, item.cardId);
                      }}
                      className="p-1 hover:text-sky-400"
                    >
                      <Paintbrush className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      title="Duplicate Card"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDuplicateCard?.(section.id, item.cardId);
                      }}
                      className="p-1 hover:text-emerald-400"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      title="Delete Card"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteCard?.(section.id, item.cardId);
                      }}
                      className="p-1 hover:text-rose-400"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <EditableText
                        as="h3"
                        value={item.title || item.role || item.author || 'Untitled'}
                        isInteractive={isInteractive}
                        onChange={(val) =>
                          onUpdateCard?.(
                            section.id,
                            item.cardId,
                            item.role !== undefined ? { role: val } : item.author !== undefined ? { author: val } : { title: val }
                          )
                        }
                        className="font-semibold text-base block"
                        style={{ fontFamily: typo.headingFont }}
                      />
                      {(item.company || item.institution || item.issuer || item.subtitle) && (
                        <p className="text-xs font-medium" style={{ color: accent }}>
                          {item.company || item.institution || item.issuer || item.subtitle}
                          {item.duration ? ` · ${item.duration}` : item.date ? ` · ${item.date}` : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  {(item.summary || item.quote) && (
                    <EditableText
                      as="p"
                      value={item.summary || item.quote}
                      isInteractive={isInteractive}
                      onChange={(val) =>
                        onUpdateCard?.(section.id, item.cardId, item.quote !== undefined ? { quote: val } : { summary: val })
                      }
                      className="text-sm leading-relaxed block"
                      style={{ color: palette.muted || palette.text }}
                    />
                  )}

                  {Array.isArray(item.tags) && item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {item.tags.map((tag, idx) => (
                        <span
                          key={`${item.cardId}_tag_${idx}`}
                          className="text-[11px] px-2 py-0.5 rounded-full"
                          style={{
                            backgroundColor: `${accent}20`,
                            color: accent,
                          }}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {(item.liveUrl || item.repoUrl) && (
                    <div className="flex items-center gap-3 pt-1 text-xs font-medium" style={{ color: accent }}>
                      {item.liveUrl && (
                        <a
                          href={isInteractive ? undefined : item.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => isInteractive && e.preventDefault()}
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" /> Live
                        </a>
                      )}
                      {item.repoUrl && (
                        <a
                          href={isInteractive ? undefined : item.repoUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => isInteractive && e.preventDefault()}
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          <Github className="w-3 h-3" /> Code
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      className="portfolio-root min-h-full w-full transition-colors duration-200"
      style={{
        backgroundColor: palette.bg,
        color: palette.text,
        fontFamily: typo.bodyFont,
        backgroundImage:
          templateMeta.layoutMode === 'blueprint'
            ? 'radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)'
            : undefined,
        backgroundSize: templateMeta.layoutMode === 'blueprint' ? '18px 18px' : undefined,
      }}
    >
      <div className={`mx-auto px-6 sm:px-10 ${isMobileStack ? 'max-w-md' : 'max-w-5xl'} ${spacingClass}`}>
        {isSidebarLayout ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {heroSection && (
              <aside
                onClick={() => isInteractive && onSelectBlock?.(heroSection.id)}
                className={`lg:col-span-4 lg:sticky lg:top-8 p-4 rounded-xl transition-all ${
                  isInteractive && selectedBlockId === heroSection.id ? 'ring-2 ring-sky-400' : ''
                }`}
              >
                {renderSectionContent(heroSection)}
              </aside>
            )}
            <main className="lg:col-span-8 space-y-10">
              {bodySections.map((sec) => (
                <section
                  key={sec.id}
                  id={sec.id}
                  onClick={() => isInteractive && onSelectBlock?.(sec.id)}
                  className={`p-3 rounded-xl transition-all ${
                    isInteractive && selectedBlockId === sec.id ? 'ring-2 ring-sky-400' : ''
                  }`}
                >
                  {renderSectionContent(sec)}
                </section>
              ))}
            </main>
          </div>
        ) : (
          <div className="space-y-10">
            {bodySections.map((sec) => (
              <section
                key={sec.id}
                id={sec.id}
                onClick={() => isInteractive && onSelectBlock?.(sec.id)}
                className={`p-3 rounded-xl transition-all ${
                  isInteractive ? 'hover:ring-1 hover:ring-sky-400/30' : ''
                } ${isInteractive && selectedBlockId === sec.id ? 'ring-2 ring-sky-400' : ''}`}
              >
                {renderSectionContent(sec)}
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
