/**
 * SkillVerse AI — Template Thumbnail Generator (Phase 3 Redesign)
 *
 * Generates high-quality thumbnail screenshots of all 25 portfolio templates
 * by rendering them through the isolated ThumbnailRenderer page at desktop,
 * tablet, and mobile viewports. Screenshots are saved as base64 data URLs
 * in `client/src/data/templateThumbnails.js` for use by the template gallery.
 *
 * Prerequisites:
 *   - Playwright browsers installed (npx playwright install chromium)
 *   - Vite dev server running on port 5173 (npm run dev)
 *
 * Usage:
 *   npm run generate:thumbnails
 */

import { chromium } from 'playwright';

const BASE_URL = 'http://localhost:5173';
const DEVICES = {
  desktop: { width: 1200, height: 900, label: 'desktop' },
  tablet: { width: 768, height: 1024, label: 'tablet' },
  mobile: { width: 390, height: 844, label: 'mobile' },
};

// All 25 template IDs from portfolioTemplates.js
const TEMPLATE_IDS = [
  'minimal-professional-classic',
  'minimal-professional-editorial',
  'minimal-professional-sidebar',
  'modern-developer-terminal',
  'modern-developer-bento',
  'modern-developer-masonry',
  'fullstack-split-aside',
  'fullstack-timeline',
  'fullstack-tabbed',
  'aiml-dark-premium',
  'aiml-bento-metrics',
  'aiml-editorial',
  'creative-designer-fullbleed',
  'creative-horizontal-scroll',
  'creative-bento',
  'uiux-tabbed',
  'uiux-masonry',
  'student-fresher-clean',
  'student-fresher-timeline',
  'dark-premium-neon',
  'dark-premium-aside',
  'editorial-magazine',
  'editorial-full-bleed-quote',
  'interactive-particles',
  'interactive-command',
];

const THUMBNAIL_OUTPUT = './src/data/templateThumbnails.js';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  const thumbnails = {};

  for (const templateId of TEMPLATE_IDS) {
    thumbnails[templateId] = {};

    for (const [deviceName, device] of Object.entries(DEVICES)) {
      await page.setViewportSize({ width: device.width, height: device.height });

      const url = `${BASE_URL}/__thumb__/${templateId}?device=${deviceName}`;
      await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });

      // Wait for fonts and images to load
      await page.waitForTimeout(2000);

      const screenshot = await page.screenshot({
        fullPage: false,
        type: 'png',
      });

      thumbnails[templateId][deviceName] = `data:image/png;base64,${screenshot.toString('base64')}`;
      process.stdout.write(`✓ ${templateId} (${deviceName})\n`);
    }
  }

  await browser.close();

  // Generate the cache file
  const cacheContent = `/**
 * SkillVerse AI — Template Thumbnail Cache (Phase 3 Redesign)
 *
 * Auto-generated base64 PNG thumbnails for all 25 portfolio templates,
 * rendered from their real React components via Playwright screenshots.
 * Regenerate with: npm run generate:thumbnails
 */

const templateThumbnails = ${JSON.stringify(thumbnails, null, 2)};

export const getTemplateThumbnail = (templateId, device = 'desktop') => {
  return templateThumbnails[templateId]?.[device] || null;
};

export const hasTemplateThumbnail = (templateId, device = 'desktop') => {
  return Boolean(templateThumbnails[templateId]?.[device]);
};

export default templateThumbnails;
`;

  const fs = await import('fs');
  fs.writeFileSync(THUMBNAIL_OUTPUT, cacheContent);
  process.stdout.write(`\n✓ Thumbnails written to ${THUMBNAIL_OUTPUT}\n`);
})().catch((err) => {
  console.error('Thumbnail generation failed:', err);
  process.exit(1);
});
