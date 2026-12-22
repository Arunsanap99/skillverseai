/**
 * SkillVerse AI — Portfolio Builder V2.0 Controller
 *
 * Implements V2.0 endpoints:
 * - AI Resume Upload & Copy Rewrite (rate-limited)
 * - Draft load/save with Zod validation & sanitization
 * - Atomic slug claim & Draft vs. Published snapshot isolation
 * - Custom Domain DNS verification (TXT / CNAME)
 * - Public host resolver, GitHub 6h-cached widget, Contact inbox & Analytics hit
 */

import dns from 'node:dns/promises';
import { createHash, randomUUID } from 'node:crypto';
import { db, isFirebaseInitialized } from '../config/firebase.js';
import { logger } from '../config/logger.js';
import {
  portfolioV2Schema,
  validateSlug,
  sanitizePortfolioText,
  sanitizeScopedCss,
  isAllowedAnalyticsId,
} from '../validators/portfolioV2.validator.js';
import { portfolioV2AiService } from '../services/portfolioV2Ai.service.js';

// In-memory rate limiters for AI parsing (5/user/day) and contact form (5/IP/hr)
const parseQuotaMap = new Map();
const contactRateMap = new Map();

const checkDailyParseQuota = (uid) => {
  const day = new Date().toISOString().slice(0, 10);
  const key = `${uid}:${day}`;
  const count = parseQuotaMap.get(key) || 0;
  if (count >= 5) return false;
  parseQuotaMap.set(key, count + 1);
  return true;
};

const checkContactRateLimit = (ip) => {
  const now = Date.now();
  const entry = contactRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    contactRateMap.set(ip, { count: 1, resetAt: now + 60 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 5) return false;
  entry.count += 1;
  return true;
};

export const parseResume = async (req, res) => {
  const uid = req.user?.uid;
  if (!uid) {
    return res.status(401).json({ success: false, error: { message: 'Authentication required' } });
  }
  if (!checkDailyParseQuota(uid)) {
    return res.status(429).json({
      success: false,
      error: { message: 'Daily limit of 5 AI resume parses reached. Try again tomorrow.' },
    });
  }

  try {
    const extracted = await portfolioV2AiService.extractResumeText({
      file: req.file,
      resumeText: req.body?.resumeText,
    });
    const result = await portfolioV2AiService.mapResumeToPortfolioV2({
      text: extracted.text,
      links: extracted.links,
      ownerUid: uid,
    });

    if (isFirebaseInitialized && db) {
      await db.collection('portfolios').doc(result.portfolio.id).set(
        {
          ...result.portfolio,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    }

    return res.json({ success: true, data: result });
  } catch (err) {
    logger.error({ err: err.message }, 'parseResume failed');
    return res.status(422).json({ success: false, error: { message: err.message } });
  }
};

export const aiRewrite = async (req, res) => {
  const { text, tone } = req.body || {};
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ success: false, error: { message: 'text is required' } });
  }
  const result = await portfolioV2AiService.rewriteCopy({ text, tone });
  return res.json({ success: true, data: result });
};

export const getDraft = async (req, res) => {
  const uid = req.user?.uid;
  const { id } = req.params;
  if (!isFirebaseInitialized || !db) {
    return res.status(503).json({ success: false, error: { message: 'Firestore unavailable' } });
  }
  const snap = await db.collection('portfolios').doc(id).get();
  if (!snap.exists) {
    return res.status(404).json({ success: false, error: { message: 'Draft not found' } });
  }
  const data = snap.data();
  if (data.ownerUid && data.ownerUid !== uid) {
    return res.status(403).json({ success: false, error: { message: 'Forbidden' } });
  }
  return res.json({ success: true, data: { portfolio: data } });
};

export const saveDraft = async (req, res) => {
  const uid = req.user?.uid;
  const { id } = req.params;
  const candidate = { ...(req.body || {}), id, ownerUid: uid };

  if (candidate.customCode) {
    candidate.customCode.headCss = sanitizeScopedCss(candidate.customCode.headCss || '');
    if (!isAllowedAnalyticsId(candidate.customCode.analyticsId || '')) {
      candidate.customCode.analyticsId = '';
    }
  }
  if (candidate.seo) {
    candidate.seo.title = sanitizePortfolioText(candidate.seo.title || '');
    candidate.seo.description = sanitizePortfolioText(candidate.seo.description || '');
  }

  const parsed = portfolioV2Schema.safeParse(candidate);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: { message: 'Invalid portfolio schema', issues: parsed.error.issues },
    });
  }

  if (isFirebaseInitialized && db) {
    const ref = db.collection('portfolios').doc(id);
    const existing = await ref.get();
    if (existing.exists && existing.data()?.ownerUid && existing.data().ownerUid !== uid) {
      return res.status(403).json({ success: false, error: { message: 'Forbidden' } });
    }
    await ref.set({ ...parsed.data, updatedAt: new Date().toISOString() }, { merge: true });
  }

  return res.json({ success: true, data: { portfolio: parsed.data } });
};

export const publishV2 = async (req, res) => {
  const uid = req.user?.uid;
  const { id } = req.params;
  const requestedSlug = req.body?.slug || req.body?.doc?.slug;
  const slugCheck = validateSlug(requestedSlug);
  if (!slugCheck.valid) {
    return res.status(400).json({ success: false, error: { message: slugCheck.reason } });
  }
  const slug = slugCheck.slug;
  const docPayload = { ...(req.body?.doc || req.body || {}), id, ownerUid: uid, slug, status: 'published' };
  const parsed = portfolioV2Schema.safeParse(docPayload);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { message: 'Invalid portfolio payload' } });
  }

  const revisionId = `rev_${randomUUID().slice(0, 8)}`;
  const publishedDoc = { ...parsed.data, publishedRevisionId: revisionId, publishedAt: new Date().toISOString() };

  if (isFirebaseInitialized && db) {
    try {
      await db.runTransaction(async (tx) => {
        const slugRef = db.collection('slugs').doc(slug);
        const slugSnap = await tx.get(slugRef);
        if (slugSnap.exists && slugSnap.data()?.ownerUid !== uid) {
          throw new Error('SLUG_TAKEN');
        }
        tx.set(slugRef, { ownerUid: uid, portfolioId: id, updatedAt: new Date().toISOString() });
        tx.set(db.collection('publishedPortfolios').doc(slug), publishedDoc);
        tx.set(db.collection('portfolios').doc(id), publishedDoc, { merge: true });
        tx.set(db.collection('portfolios').doc(id).collection('revisions').doc(revisionId), {
          revisionId,
          publishedAt: publishedDoc.publishedAt,
          snapshot: publishedDoc,
        });
      });
    } catch (err) {
      if (err.message === 'SLUG_TAKEN') {
        return res.status(409).json({ success: false, error: { message: `Slug "${slug}" is already claimed.` } });
      }
      throw err;
    }
  }

  return res.json({
    success: true,
    data: {
      portfolio: publishedDoc,
      publicUrl: `https://${slug}.skillverse.app`,
      revisionId,
    },
  });
};

export const verifyCustomDomain = async (req, res) => {
  const uid = req.user?.uid;
  const { portfolioId, host, expectedTxt } = req.body || {};
  const cleanHost = String(host || '').trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
  if (!cleanHost) {
    return res.status(400).json({ success: false, error: { message: 'Valid domain host required' } });
  }

  let txtMatch = false;
  let cnameMatch = false;

  try {
    const txtRecords = await dns.resolveTxt(`_skillverse-verify.${cleanHost}`).catch(() => []);
    const flatTxt = txtRecords.flat().join(' ');
    txtMatch = expectedTxt ? flatTxt.includes(expectedTxt) : flatTxt.includes('sv-verify=');

    const cnameRecords = await dns.resolveCname(`www.${cleanHost}`).catch(() => []);
    cnameMatch = cnameRecords.some((c) => c.toLowerCase().includes('skillverse.app'));
  } catch {
    // Non-fatal DNS lookup failure
  }

  const verified = txtMatch || cnameMatch;
  if (verified && isFirebaseInitialized && db && portfolioId) {
    await db.collection('domains').doc(cleanHost).set({
      host: cleanHost,
      ownerUid: uid,
      portfolioId,
      verified: true,
      sslStatus: 'active',
      verifiedAt: new Date().toISOString(),
    });
  }

  return res.json({
    success: true,
    data: {
      host: cleanHost,
      verified,
      txtMatch,
      cnameMatch,
      message: verified ? 'Domain verified' : 'TXT/CNAME record not detected yet. DNS propagation can take a few minutes.',
    },
  });
};

export const resolvePublicHost = async (req, res) => {
  const rawHost = String(req.query.host || '').trim().toLowerCase();
  if (!rawHost) {
    return res.status(400).json({ success: false, error: { message: 'host query param is required' } });
  }

  if (!isFirebaseInitialized || !db) {
    return res.status(503).json({ success: false, error: { message: 'Firestore unavailable' } });
  }

  let slug = '';
  if (rawHost.endsWith('.skillverse.app')) {
    slug = rawHost.replace(/\.skillverse\.app$/, '');
  } else {
    const domainSnap = await db.collection('domains').doc(rawHost).get();
    if (domainSnap.exists) {
      const portfolioId = domainSnap.data()?.portfolioId;
      if (portfolioId) {
        const pfSnap = await db.collection('portfolios').doc(portfolioId).get();
        if (pfSnap.exists) slug = pfSnap.data()?.slug || '';
      }
    }
  }

  if (!slug) {
    return res.status(404).json({ success: false, error: { message: 'Portfolio host not found' } });
  }

  const pubSnap = await db.collection('publishedPortfolios').doc(slug).get();
  if (!pubSnap.exists) {
    return res.status(404).json({ success: false, error: { message: 'Published snapshot not found' } });
  }

  return res.json({ success: true, data: { portfolio: pubSnap.data() } });
};

export const getGitHubWidget = async (req, res) => {
  const username = String(req.params.user || '').trim();
  if (!username) {
    return res.status(400).json({ success: false, error: { message: 'GitHub username required' } });
  }

  const TTL_MS = 6 * 60 * 60 * 1000;
  if (isFirebaseInitialized && db) {
    const cacheSnap = await db.collection('githubWidgetCache').doc(username.toLowerCase()).get();
    if (cacheSnap.exists) {
      const cached = cacheSnap.data();
      if (cached.cachedAt && Date.now() - new Date(cached.cachedAt).getTime() < TTL_MS) {
        return res.json({ success: true, data: cached.payload, cached: true });
      }
    }
  }

  try {
    const headers = { 'User-Agent': 'SkillVerse-Portfolio-Builder' };
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

    const [userResp, reposResp] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers }),
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=stars&per_page=6`, { headers }),
    ]);

    if (!userResp.ok) {
      return res.status(404).json({ success: false, error: { message: 'GitHub user not found' } });
    }
    const userJson = await userResp.json();
    const reposJson = reposResp.ok ? await reposResp.json() : [];

    const langs = [...new Set(reposJson.map((r) => r.language).filter(Boolean))].slice(0, 6);
    const payload = {
      username: userJson.login,
      name: userJson.name,
      avatarUrl: userJson.avatar_url,
      publicRepos: userJson.public_repos,
      followers: userJson.followers,
      topLanguages: langs,
      pinnedRepos: reposJson.slice(0, 4).map((r) => ({
        name: r.name,
        description: r.description,
        stars: r.stargazers_count,
        forks: r.forks_count,
        url: r.html_url,
      })),
    };

    if (isFirebaseInitialized && db) {
      await db.collection('githubWidgetCache').doc(username.toLowerCase()).set({
        payload,
        cachedAt: new Date().toISOString(),
      });
    }

    return res.json({ success: true, data: payload, cached: false });
  } catch (err) {
    logger.warn({ err: err.message }, 'GitHub widget fetch failed');
    return res.status(502).json({ success: false, error: { message: 'GitHub API unavailable' } });
  }
};

export const submitContactLead = async (req, res) => {
  const { id } = req.params;
  const { name, email, message, honeypot } = req.body || {};

  if (honeypot) {
    return res.json({ success: true, data: { delivered: true } });
  }
  const ip = req.ip || 'unknown';
  if (!checkContactRateLimit(ip)) {
    return res.status(429).json({ success: false, error: { message: 'Rate limit exceeded (5 messages/hr).' } });
  }
  if (!name || !email || !message) {
    return res.status(400).json({ success: false, error: { message: 'Name, email, and message are required.' } });
  }

  if (isFirebaseInitialized && db) {
    await db.collection('inboxes').doc(id).collection('messages').add({
      name: sanitizePortfolioText(String(name).slice(0, 120)),
      email: sanitizePortfolioText(String(email).slice(0, 160)),
      message: sanitizePortfolioText(String(message).slice(0, 3000)),
      createdAt: new Date().toISOString(),
    });
  }

  return res.json({ success: true, data: { delivered: true } });
};

export const recordPublicAnalyticsHit = async (req, res) => {
  const { portfolioId, eventType = 'page_view', referrer = '', device = 'desktop' } = req.body || {};
  if (!portfolioId) {
    return res.status(400).json({ success: false, error: { message: 'portfolioId required' } });
  }
  const day = new Date().toISOString().slice(0, 10);
  const ip = req.ip || 'unknown';
  const sessionHash = createHash('sha256').update(`${ip}|${req.headers['user-agent'] || ''}|${day}`).digest('hex').slice(0, 16);

  if (isFirebaseInitialized && db) {
    const docRef = db.collection('analytics').doc(portfolioId).collection('daily').doc(day);
    const snap = await docRef.get();
    const current = snap.exists ? snap.data() : { views: 0, clicks: 0, devices: {}, referrers: {} };
    if (eventType === 'page_view') current.views = (current.views || 0) + 1;
    else current.clicks = (current.clicks || 0) + 1;
    current.devices[device] = (current.devices[device] || 0) + 1;
    if (referrer) current.referrers[referrer] = (current.referrers[referrer] || 0) + 1;
    current.lastSessionHash = sessionHash;
    await docRef.set(current, { merge: true });
  }

  return res.status(202).json({ success: true });
};
