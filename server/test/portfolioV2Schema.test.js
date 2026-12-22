import test from 'node:test';
import assert from 'node:assert/strict';
import {
  portfolioV2Schema,
  validateSlug,
  sanitizePortfolioText,
  sanitizeScopedCss,
  isAllowedAnalyticsId,
  migrateLegacyPortfolioToV2,
} from '../src/validators/portfolioV2.validator.js';

test('portfolioV2Schema validates a complete V2 portfolio document', () => {
  const sample = {
    id: 'pf_8921a',
    ownerUid: 'uid_arun_01',
    slug: 'arunsanap',
    customDomain: { host: 'arunsanap.dev', verified: true, sslStatus: 'active' },
    templateId: 'tpl_01_bento_neo',
    status: 'published',
    globalTheme: {
      colorPalette: { bg: '#0B0F19', surface: '#151B2B', primary: '#38BDF8', text: '#F8FAFC' },
      typography: { headingFont: 'Space Grotesk', bodyFont: 'Inter', scale: '1.0' },
      spacing: 'comfortable',
      borderRadius: '12px',
      borderStyle: '1px solid rgba(255,255,255,0.08)',
    },
    sections: [
      {
        id: 'sec_hero',
        type: 'hero',
        visible: true,
        order: 0,
        layoutVariant: 'split-avatar',
        data: { name: 'Arun Sanap', headline: 'Full-Stack & AI Engineer' },
      },
      {
        id: 'sec_projects',
        type: 'projects',
        visible: true,
        order: 1,
        layoutVariant: 'bento-grid-2col',
        items: [
          {
            cardId: 'card_p1',
            title: 'SkillVerse AI',
            summary: 'Career & portfolio OS',
            tags: ['React', 'Node.js', 'Gemini'],
            cardStyle: { variant: 'glass-elevated', borderColor: '#38BDF8', colSpan: 2 },
          },
        ],
      },
    ],
  };

  const parsed = portfolioV2Schema.safeParse(sample);
  assert.equal(parsed.success, true);
  assert.equal(parsed.data.sections.length, 2);
});

test('validateSlug enforces length, characters, and reserved prefixes', () => {
  assert.equal(validateSlug('arunsanap').valid, true);
  assert.equal(validateSlug('arun-dev-2026').valid, true);
  assert.equal(validateSlug('ab').valid, false);
  assert.equal(validateSlug('www').valid, false);
  assert.equal(validateSlug('api').valid, false);
  assert.equal(validateSlug('admin').valid, false);
  assert.equal(validateSlug('app').valid, false);
  assert.equal(validateSlug('Bad_Slug!').valid, false);
});

test('sanitizePortfolioText, sanitizeScopedCss, and isAllowedAnalyticsId block XSS', () => {
  const dirty = 'Hello <script>alert(1)</script><img onerror="hack()" src=x> javascript:alert(2)';
  const clean = sanitizePortfolioText(dirty);
  assert.equal(clean.includes('<script>'), false);
  assert.equal(clean.includes('onerror='), false);
  assert.equal(clean.includes('javascript:'), false);

  const scoped = sanitizeScopedCss('body { color: red; } @import url(https://evil.com);');
  assert.equal(scoped.startsWith('.portfolio-root'), true);
  assert.equal(scoped.includes('@import'), false);

  assert.equal(isAllowedAnalyticsId('G-1234ABCD'), true);
  assert.equal(isAllowedAnalyticsId('invalid!script'), false);
});

test('migrateLegacyPortfolioToV2 preserves user data with zero loss', () => {
  const legacy = {
    id: 'pf_legacy_1',
    name: 'Legacy Port',
    content: {
      personalInfo: {
        fullName: 'Priya Sharma',
        headline: 'Backend Engineer',
        bio: 'Distributed systems builder',
        email: 'priya@example.com',
        github: 'https://github.com/priyasharma',
      },
      projects: [{ id: 'p1', title: 'QueueEngine', description: 'Fast queue', technologies: ['Go'] }],
      skills: [{ id: 's1', name: 'Go' }],
    },
    design: { templateId: 'minimal-professional-classic' },
  };

  const migrated = migrateLegacyPortfolioToV2(legacy);
  const parsed = portfolioV2Schema.safeParse(migrated);
  assert.equal(parsed.success, true);
  assert.equal(migrated.sections.find((s) => s.type === 'hero').data.name, 'Priya Sharma');
  assert.equal(migrated.sections.find((s) => s.type === 'projects').items[0].title, 'QueueEngine');
  assert.equal(migrated.widgets.github.username, 'priyasharma');
});
