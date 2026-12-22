/**
 * SkillVerse AI — Portfolio Controller (Phase 2 + Phase 3)
 *
 * CRUD for portfolios stored in Firestore under `users/{uid}/portfolios/{portfolioId}`.
 * Every operation enforces ownership via the authenticated `req.user.uid`.
 * AI generation is grounded in user-supplied data only (never invents content).
 * Phase 3 adds public publishing, snapshots, and public portfolio retrieval.
 */

import { db, isFirebaseInitialized } from '../config/firebase.js';
import { portfolioAiService } from '../services/portfolioAi.service.js';
import { logger } from '../config/logger.js';
import { portfolioAnalyticsService } from '../services/portfolioAnalytics.service.js';
import { randomUUID } from 'crypto';

const COLLECTION = 'users';

const requireFirebase = (res) => {
  if (!isFirebaseInitialized || !db) {
    res.status(503).json({
      success: false,
      error: { message: 'Firestore is not configured on the server.', code: 'FIRESTORE_UNAVAILABLE' },
    });
    return false;
  }
  return true;
};

const portfolioRef = (uid, portfolioId) =>
  db.collection(COLLECTION).doc(uid).collection('portfolios').doc(portfolioId);

const portfoliosRef = (uid) => db.collection(COLLECTION).doc(uid).collection('portfolios');

const publicSnapshotsRef = () => db.collection('publicPortfolioSnapshots');

const analyticsEventsRef = () => db.collection('portfolioAnalyticsEvents');

const toDto = (docSnap) => ({
  id: docSnap.id,
  ...docSnap.data(),
});

const generateSlug = (name, uid) => {
  const base = String(name || 'portfolio')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60) || 'portfolio';
  const suffix = randomUUID().slice(0, 8);
  return `${base}-${suffix}`;
};

const DEFAULT_CONTENT = {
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

const PORTFOLIO_SECTIONS = [
  'hero', 'about', 'skills', 'projects', 'experience', 'education', 'certifications', 'achievements', 'contact',
];

const normalizeContent = (content = {}) => {
  const next = { ...DEFAULT_CONTENT, ...content };
  ['skills', 'projects', 'experiences', 'education', 'certifications', 'achievements'].forEach((key) => {
    const arr = Array.isArray(next[key]) ? next[key] : [];
    next[key] = arr.map((item, i) => ({
      ...(typeof item === 'string' ? { name: item, value: item } : item),
      id: (item && item.id) ? item.id : `${key.slice(0, 3)}-${i + 1}`,
    }));
  });
  return next;
};

const validatePortfolio = (content = {}, design = {}) => {
  const errors = [];
  const p = content.personalInfo || {};

  if (!p.fullName || !String(p.fullName).trim()) {
    errors.push('Full name is required.');
  }

  if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) {
    errors.push('Enter a valid email address.');
  }

  const visible = Array.isArray(design.visibleSections) ? design.visibleSections : PORTFOLIO_SECTIONS;
  const invalidSections = visible.filter((s) => !PORTFOLIO_SECTIONS.includes(s));
  if (invalidSections.length > 0) {
    errors.push(`Unknown section(s): ${invalidSections.join(', ')}`);
  }

  return { valid: errors.length === 0, errors };
};

/**
 * GET /api/v1/portfolio — list the authenticated user's portfolios.
 */
export const listPortfolios = async (req, res) => {
  if (!requireFirebase(res)) return;
  const uid = req.user?.uid;
  if (!uid) {
    return res.status(200).json({ success: true, data: { portfolios: [], count: 0 } });
  }
  try {
    const snapshot = await portfoliosRef(uid).get();
    const portfolios = snapshot.docs
      .map(toDto)
      .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
    return res.status(200).json({ success: true, data: { portfolios, count: portfolios.length } });
  } catch (error) {
    logger.warn({ err: error?.message, uid }, 'listPortfolios fallback to empty list');
    return res.status(200).json({ success: true, data: { portfolios: [], count: 0 } });
  }
};

/**
 * GET /api/v1/portfolio/:id — get a single portfolio (owner only).
 */
export const getPortfolio = async (req, res) => {
  if (!requireFirebase(res)) return;
  const uid = req.user.uid;
  const { id } = req.params;
  try {
    const docSnap = await portfolioRef(uid, id).get();
    if (!docSnap.exists) {
      return res.status(404).json({ success: false, error: { message: 'Portfolio not found.', code: 'NOT_FOUND' } });
    }
    return res.status(200).json({ success: true, data: toDto(docSnap) });
  } catch (error) {
    logger.error({ err: error }, 'getPortfolio failed');
    return res.status(500).json({ success: false, error: { message: 'Failed to load portfolio.' } });
  }
};

/**
 * POST /api/v1/portfolio — create a new portfolio draft.
 */
export const createPortfolio = async (req, res) => {
  if (!requireFirebase(res)) return;
  const uid = req.user.uid;
  const { name, content, design, isDraft = true } = req.body || {};

  if (!name || !String(name).trim()) {
    return res.status(400).json({ success: false, error: { message: 'Portfolio name is required.', code: 'VALIDATION_ERROR' } });
  }

  const normalizedContent = normalizeContent(content || {});
  const normalizedDesign = { templateId: 'minimal-professional-classic', ...(design || {}) };
  const validation = validatePortfolio(normalizedContent, normalizedDesign);
  if (!validation.valid) {
    return res.status(400).json({ success: false, error: { message: validation.errors.join(' '), code: 'VALIDATION_ERROR' } });
  }

  const now = new Date().toISOString();
  const payload = {
    userId: uid,
    name: String(name).trim(),
    content: normalizedContent,
    design: normalizedDesign,
    isDraft: Boolean(isDraft),
    version: 1,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const docRef = await portfoliosRef(uid).add(payload);
    const created = { id: docRef.id, ...payload };
    return res.status(201).json({ success: true, data: created });
  } catch (error) {
    logger.error({ err: error }, 'createPortfolio failed');
    return res.status(500).json({ success: false, error: { message: 'Failed to create portfolio.' } });
  }
};

/**
 * PUT /api/v1/portfolio/:id — update a portfolio (autosave target).
 */
export const updatePortfolio = async (req, res) => {
  if (!requireFirebase(res)) return;
  const uid = req.user.uid;
  const { id } = req.params;
  const { name, content, design, isDraft, seo, customHeadHtml, customDomain } = req.body || {};

  try {
    const docRef = portfolioRef(uid, id);
    const docSnap = await docRef.get();
    if (!docSnap.exists) {
      return res.status(404).json({ success: false, error: { message: 'Portfolio not found.', code: 'NOT_FOUND' } });
    }

    const updates = { updatedAt: new Date().toISOString() };
    if (name !== undefined) updates.name = String(name).trim();
    if (content !== undefined) {
      const normalized = normalizeContent(content);
      const currentDesign = docSnap.data().design || {};
      const validation = validatePortfolio(normalized, { ...currentDesign, ...(design || {}) });
      if (!validation.valid) {
        return res.status(400).json({ success: false, error: { message: validation.errors.join(' '), code: 'VALIDATION_ERROR' } });
      }
      updates.content = normalized;
      updates.version = (docSnap.data().version || 0) + 1;
    }
    if (design !== undefined) updates.design = { ...DEFAULT_CONTENT, ...(docSnap.data().design || {}), ...design };
    if (isDraft !== undefined) updates.isDraft = Boolean(isDraft);
    if (seo !== undefined) updates.seo = seo;
    if (customHeadHtml !== undefined) updates.customHeadHtml = String(customHeadHtml || '');
    if (customDomain !== undefined) updates.customDomain = String(customDomain || '').trim().toLowerCase() || null;

    await docRef.update(updates);
    const updated = await docRef.get();
    return res.status(200).json({ success: true, data: toDto(updated) });
  } catch (error) {
    logger.error({ err: error }, 'updatePortfolio failed');
    return res.status(500).json({ success: false, error: { message: 'Failed to update portfolio.' } });
  }
};

/**
 * DELETE /api/v1/portfolio/:id — delete a portfolio (owner only).
 */
export const deletePortfolio = async (req, res) => {
  if (!requireFirebase(res)) return;
  const uid = req.user.uid;
  const { id } = req.params;
  try {
    const docRef = portfolioRef(uid, id);
    const docSnap = await docRef.get();
    if (!docSnap.exists) {
      return res.status(404).json({ success: false, error: { message: 'Portfolio not found.', code: 'NOT_FOUND' } });
    }
    await docRef.delete();
    return res.status(200).json({ success: true, data: { id } });
  } catch (error) {
    logger.error({ err: error }, 'deletePortfolio failed');
    return res.status(500).json({ success: false, error: { message: 'Failed to delete portfolio.' } });
  }
};

/**
 * POST /api/v1/portfolio/generate — AI-generate portfolio content draft from a profile.
 * Body: { profile, goals? }
 */
export const generateContent = async (req, res) => {
  if (!requireFirebase(res)) return;
  const { profile, goals = '' } = req.body || {};
  if (!profile || typeof profile !== 'object') {
    return res.status(400).json({ success: false, error: { message: 'profile is required.', code: 'VALIDATION_ERROR' } });
  }
  try {
    const draft = await portfolioAiService.generateContentDraft(profile, goals);
    return res.status(200).json({ success: true, data: draft });
  } catch (error) {
    logger.error({ err: error }, 'generateContent failed');
    return res.status(500).json({ success: false, error: { message: 'Failed to generate portfolio content.' } });
  }
};

/**
 * POST /api/v1/portfolio/import/github — import GitHub repositories as projects.
 * Body: { githubUsername }
 */
export const importGithub = async (req, res) => {
  if (!requireFirebase(res)) return;
  const { githubUsername } = req.body || {};
  if (!githubUsername) {
    return res.status(400).json({ success: false, error: { message: 'githubUsername is required.', code: 'VALIDATION_ERROR' } });
  }

  try {
    const response = await fetch(`https://api.github.com/users/${encodeURIComponent(githubUsername)}/repos?per_page=20&sort=updated`);
    if (!response.ok) {
      return res.status(422).json({
        success: false,
        error: { message: `GitHub API returned ${response.status}. Check the username or try again later.`, code: 'GITHUB_ERROR' },
      });
    }
    const repos = await response.json();

    const projects = (repos || [])
      .filter((repo) => !repo.fork && !repo.private)
      .map((repo) => ({
        id: `github-${repo.id}`,
        title: repo.name || '',
        description: repo.description || '',
        technologies: (repo.language ? [repo.language] : []).concat(
          repo.topics && Array.isArray(repo.topics) ? repo.topics.slice(0, 4) : []
        ),
        github: repo.html_url || '',
        demo: repo.homepage || '',
        featured: false,
        stars: Number(repo.stargazers_count) || 0,
      }));

    return res.status(200).json({ success: true, data: { projects, count: projects.length } });
  } catch (error) {
    logger.error({ err: error }, 'importGithub failed');
    return res.status(500).json({ success: false, error: { message: 'Failed to import GitHub repositories.' } });
  }
};

/**
 * POST /api/v1/portfolio/:id/publish — Publish a draft portfolio, creating a public snapshot.
 * Body: { slug?, name? }
 */
export const publishPortfolio = async (req, res) => {
  if (!requireFirebase(res)) return;
  const uid = req.user.uid;
  const { id } = req.params;
  const { slug: requestedSlug, name } = req.body || {};

  try {
    const docRef = portfolioRef(uid, id);
    const docSnap = await docRef.get();
    if (!docSnap.exists) {
      return res.status(404).json({ success: false, error: { message: 'Portfolio not found.', code: 'NOT_FOUND' } });
    }

    const current = docSnap.data();
    const p = current.content?.personalInfo || {};
    const fullName = name || current.name || p.fullName || 'Untitled Portfolio';
    const slug = requestedSlug || generateSlug(fullName, uid);

    // Slug uniqueness check
    const existing = await publicSnapshotsRef().where('slug', '==', slug).limit(1).get();
    if (!existing.empty) {
      return res.status(409).json({
        success: false,
        error: { message: 'This slug is already taken. Choose another.', code: 'SLUG_CONFLICT' },
      });
    }

    const now = new Date().toISOString();
    const snapshotId = `snap_${randomUUID().replace(/-/g, '').slice(0, 16)}`;

    // Create public snapshot (immutable copy at publish time)
    const snapshotPayload = {
      id: snapshotId,
      portfolioId: id,
      userId: uid,
      slug,
      name: fullName,
      content: current.content || {},
      design: current.design || {},
      templateId: current.design?.templateId || current.content?.templateId || 'minimal-professional-classic',
      personalInfo: p,
      isPublished: true,
      publishedAt: now,
      updatedAt: now,
      version: current.version || 1,
    };

    await publicSnapshotsRef().doc(snapshotId).set(snapshotPayload);

    // Update the source portfolio with publish metadata
    await docRef.update({
      isPublished: true,
      isDraft: false,
      publicSlug: slug,
      publicSnapshotId: snapshotId,
      publishedAt: now,
      updatedAt: now,
    });

    const updated = await docRef.get();
    logger.info({ uid, portfolioId: id, slug }, 'Portfolio published');

    return res.status(200).json({
      success: true,
      data: {
        ...toDto(updated),
        publicSlug: slug,
        publicUrl: `/p/${slug}`,
      },
    });
  } catch (error) {
    logger.error({ err: error, uid, portfolioId: id }, 'publishPortfolio failed');
    return res.status(500).json({ success: false, error: { message: 'Failed to publish portfolio.' } });
  }
};

/**
 * POST /api/v1/portfolio/:id/unpublish — Remove public access.
 */
export const unpublishPortfolio = async (req, res) => {
  if (!requireFirebase(res)) return;
  const uid = req.user.uid;
  const { id } = req.params;

  try {
    const docRef = portfolioRef(uid, id);
    const docSnap = await docRef.get();
    if (!docSnap.exists) {
      return res.status(404).json({ success: false, error: { message: 'Portfolio not found.', code: 'NOT_FOUND' } });
    }

    const current = docSnap.data();
    const snapshotId = current.publicSnapshotId;

    // Delete the public snapshot if it exists
    if (snapshotId) {
      await publicSnapshotsRef().doc(snapshotId).delete();
    }

    await docRef.update({
      isPublished: false,
      isDraft: true,
      publicSlug: null,
      publicSnapshotId: null,
      unpublishedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const updated = await docRef.get();
    logger.info({ uid, portfolioId: id }, 'Portfolio unpublished');

    return res.status(200).json({
      success: true,
      data: toDto(updated),
    });
  } catch (error) {
    logger.error({ err: error, uid, portfolioId: id }, 'unpublishPortfolio failed');
    return res.status(500).json({ success: false, error: { message: 'Failed to unpublish portfolio.' } });
  }
};

/**
 * POST /api/v1/portfolio/:id/duplicate — Duplicate a portfolio (draft copy).
 */
export const duplicatePortfolio = async (req, res) => {
  if (!requireFirebase(res)) return;
  const uid = req.user.uid;
  const { id } = req.params;
  const { name } = req.body || {};

  try {
    const docRef = portfolioRef(uid, id);
    const docSnap = await docRef.get();
    if (!docSnap.exists) {
      return res.status(404).json({ success: false, error: { message: 'Portfolio not found.', code: 'NOT_FOUND' } });
    }

    const current = docSnap.data();
    const now = new Date().toISOString();
    const duplicatePayload = {
      userId: uid,
      name: name || `${current.name || 'Portfolio'} (Copy)`,
      content: current.content || {},
      design: current.design || {},
      isDraft: true,
      isPublished: false,
      version: 1,
      createdAt: now,
      updatedAt: now,
      duplicatedFrom: id,
    };

    const newRef = await portfoliosRef(uid).add(duplicatePayload);
    const created = await newRef.get();
    logger.info({ uid, sourceId: id, duplicateId: created.id }, 'Portfolio duplicated');

    return res.status(201).json({ success: true, data: toDto(created) });
  } catch (error) {
    logger.error({ err: error, uid, portfolioId: id }, 'duplicatePortfolio failed');
    return res.status(500).json({ success: false, error: { message: 'Failed to duplicate portfolio.' } });
  }
};

/**
 * GET /api/v1/portfolio/public/:slug — Get a published portfolio by slug (no auth required).
 */
export const getPublicPortfolio = async (req, res) => {
  if (!requireFirebase(res)) return;
  const { slug } = req.params;

  try {
    const snapshot = await publicSnapshotsRef().where('slug', '==', slug).limit(1).get();
    if (snapshot.empty) {
      return res.status(404).json({ success: false, error: { message: 'Portfolio not found.', code: 'NOT_FOUND' } });
    }

    const doc = snapshot.docs[0];
    const data = doc.data();

    // Record a page view analytics event (privacy-conscious, no auth needed)
    try {
      const ip = req.ip || req.connection?.remoteAddress || 'unknown';
      const userAgent = req.get('User-Agent') || '';
      await portfolioAnalyticsService.recordEvent({
        portfolioId: data.id,
        snapshotId: doc.id,
        eventType: 'page_view',
        ip,
        userAgent,
        referrer: req.get('Referer') || '',
        path: req.path,
      });
    } catch (analyticsErr) {
      logger.warn({ err: analyticsErr.message }, 'Analytics event recording failed (non-fatal)');
    }

    return res.status(200).json({
      success: true,
      data: {
        id: data.id,
        portfolioId: data.portfolioId,
        slug: data.slug,
        name: data.name,
        content: data.content,
        design: data.design,
        templateId: data.templateId,
        personalInfo: data.personalInfo,
        publishedAt: data.publishedAt,
        version: data.version,
      },
    });
  } catch (error) {
    logger.error({ err: error, slug }, 'getPublicPortfolio failed');
    return res.status(500).json({ success: false, error: { message: 'Failed to load public portfolio.' } });
  }
};

/**
 * GET /api/v1/portfolio/public — List all published portfolios (no auth required).
 */
export const listPublishedPortfolios = async (req, res) => {
  if (!requireFirebase(res)) return;

  try {
    const snapshot = await publicSnapshotsRef()
      .where('isPublished', '==', true)
      .limit(50)
      .get();

    const portfolios = snapshot.docs
      .map((doc) => {
        const d = doc.data();
        return {
          id: d.id,
          portfolioId: d.portfolioId,
          slug: d.slug,
          name: d.name,
          templateId: d.templateId,
          personalInfo: d.personalInfo,
          publishedAt: d.publishedAt,
          version: d.version,
          publicUrl: `/p/${d.slug}`,
        };
      })
      .sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')));

    return res.status(200).json({ success: true, data: { portfolios, count: portfolios.length } });
  } catch (error) {
    logger.error({ err: error }, 'listPublishedPortfolios failed');
    return res.status(500).json({ success: false, error: { message: 'Failed to load published portfolios.' } });
  }
};
