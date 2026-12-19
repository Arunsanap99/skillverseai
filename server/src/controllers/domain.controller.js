/**
 * SkillVerse AI — Custom Domain Controller (Phase 4)
 *
 * Endpoints:
 *   POST   /api/v1/domains/register   — register a custom domain for a portfolio
 *   GET    /api/v1/domains/verify?domain=...  — verify DNS/MX records
 *   GET    /api/v1/domains            — list user's registered domains
 */

import { db } from '../config/firebase.js';
import { logger } from '../config/logger.js';
import { authenticate } from '../middleware/authenticate.js';
import {
  verifyDomainDns,
  generateDnsRecords,
  generateVerificationToken,
} from '../services/domain.service.js';

const DOMAINS_COLLECTION = 'domains';

const requireFirestore = (res) => {
  if (!db) {
    res.status(503).json({ success: false, error: { message: 'Firestore unavailable.' } });
    return false;
  }
  return true;
};

export const registerDomain = async (req, res) => {
  if (!requireFirestore(res)) return;
  const uid = req.user.uid;
  const { domain, portfolioId } = req.body || {};

  if (!domain || typeof domain !== 'string') {
    return res.status(400).json({ success: false, error: { message: 'domain is required.' } });
  }
  if (!portfolioId || typeof portfolioId !== 'string') {
    return res.status(400).json({ success: false, error: { message: 'portfolioId is required.' } });
  }

  const normalized = domain.trim().toLowerCase();
  const verificationToken = generateVerificationToken();
  const now = new Date().toISOString();

  try {
    // Verify ownership of the portfolio
    const portfolioRef = db.collection('users').doc(uid).collection('portfolios').doc(portfolioId);
    const portfolioSnap = await portfolioRef.get();
    if (!portfolioSnap.exists) {
      return res.status(404).json({ success: false, error: { message: 'Portfolio not found.', code: 'NOT_FOUND' } });
    }
    const portfolioData = portfolioSnap.data();
    if (portfolioData.userId !== uid) {
      return res.status(403).json({ success: false, error: { message: 'Not authorized for this portfolio.' } });
    }

    const domainRef = db.collection(DOMAINS_COLLECTION).doc(normalized);
    const domainSnap = await domainRef.get();
    if (domainSnap.exists && domainSnap.data().userId !== uid) {
      return res.status(409).json({ success: false, error: { message: 'Domain already registered by another user.' } });
    }

    await domainRef.set({
      domain: normalized,
      portfolioId,
      userId: uid,
      verificationToken,
      verified: false,
      dnsRecords: generateDnsRecords(normalized, verificationToken),
      createdAt: now,
      updatedAt: now,
    }, { merge: true });

    logger.info({ uid, domain: normalized, portfolioId }, 'Domain registered');

    return res.status(201).json({
      success: true,
      data: {
        domain: normalized,
        verificationToken,
        dnsRecords: generateDnsRecords(normalized, verificationToken),
        verified: false,
        status: 'pending_verification',
      },
    });
  } catch (error) {
    logger.error({ err: error, uid, domain: normalized }, 'registerDomain failed');
    return res.status(500).json({ success: false, error: { message: 'Failed to register domain.' } });
  }
};

export const verifyDomain = async (req, res) => {
  if (!requireFirestore(res)) return;
  const uid = req.user.uid;
  const { domain } = req.query || {};

  if (!domain || typeof domain !== 'string') {
    return res.status(400).json({ success: false, error: { message: 'domain query param is required.' } });
  }

  const normalized = domain.trim().toLowerCase();

  try {
    const domainRef = db.collection(DOMAINS_COLLECTION).doc(normalized);
    const domainSnap = await domainRef.get();
    if (!domainSnap.exists) {
      return res.status(404).json({ success: false, error: { message: 'Domain not registered.' } });
    }
    const domainData = domainSnap.data();
    if (domainData.userId !== uid) {
      return res.status(403).json({ success: false, error: { message: 'Not authorized for this domain.' } });
    }

    const dnsResult = await verifyDomainDns(normalized, domainData.verificationToken);
    const verified = dnsResult.verified;

    await domainRef.update({
      verified,
      dnsRecords: generateDnsRecords(normalized, domainData.verificationToken),
      verifiedAt: verified ? new Date().toISOString() : domainData.verifiedAt || null,
      updatedAt: new Date().toISOString(),
    });

    // If verified, link the domain to the portfolio (store customDomain on portfolio)
    if (verified && domainData.portfolioId) {
      const portfolioRef = db.collection('users').doc(uid).collection('portfolios').doc(domainData.portfolioId);
      await portfolioRef.update({
        customDomain: normalized,
        customDomainVerifiedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    logger.info({ uid, domain: normalized, verified }, 'Domain verified');

    return res.status(200).json({
      success: true,
      data: {
        domain: normalized,
        verified,
        status: verified ? 'active' : 'pending_verification',
        dnsRecords: dnsResult,
      },
    });
  } catch (error) {
    logger.error({ err: error, uid, domain: normalized }, 'verifyDomain failed');
    return res.status(500).json({ success: false, error: { message: 'Failed to verify domain.' } });
  }
};

export const listDomains = async (req, res) => {
  if (!requireFirestore(res)) return;
  const uid = req.user.uid;

  try {
    const snapshot = await db.collection(DOMAINS_COLLECTION)
      .where('userId', '==', uid)
      .orderBy('createdAt', 'desc')
      .get();

    const domains = snapshot.docs.map((d) => {
      const data = d.data();
      return {
        domain: data.domain,
        portfolioId: data.portfolioId,
        verified: Boolean(data.verified),
        status: data.verified ? 'active' : 'pending_verification',
        createdAt: data.createdAt,
        dnsRecords: data.dnsRecords || [],
      };
    });

    return res.status(200).json({ success: true, data: { domains } });
  } catch (error) {
    logger.error({ err: error, uid }, 'listDomains failed');
    return res.status(500).json({ success: false, error: { message: 'Failed to load domains.' } });
  }
};
