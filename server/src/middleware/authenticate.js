import { auth, isFirebaseInitialized } from '../config/firebase.js';
import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

const resolveRole = (rawRole, isAdminClaim = false) => {
  if (isAdminClaim || rawRole === 'admin') {
    return { role: 'admin', admin: true };
  }
  return { role: 'student', admin: false };
};

const resolveTokenUser = async (token) => {
  // Demo tokens are unconditionally rejected in all environments.
  if (token.startsWith('demo-')) {
    return {
      ok: false,
      status: 401,
      code: 'DEMO_AUTH_DISABLED',
      message: 'Demo authentication is disabled. Please sign in with a valid account.',
    };
  }

  // Deterministic test tokens are accepted ONLY during automated test runs (NODE_ENV=test).
  if (env.NODE_ENV === 'test' && token.startsWith('test-token-')) {
    const rolePart = token.replace('test-token-', '').split('-')[0] || 'student';
    const { role: assignedRole, admin: isAdmin } = resolveRole(rolePart);

    return {
      ok: true,
      firebaseVerified: false,
      user: {
        uid: `usr_${assignedRole}_mock`,
        email: `${assignedRole}@skillverse.edu`,
        role: assignedRole,
        admin: isAdmin,
        emailVerified: true,
        name: isAdmin ? 'Platform Admin' : 'SkillVerse Learner',
      },
    };
  }

  if (!isFirebaseInitialized || !auth) {
    // Never bypass token verification in production
    if (env.NODE_ENV === 'production') {
      logger.error('Firebase Admin Auth is not initialized in production; rejecting request');
      return {
        ok: false,
        status: 503,
        code: 'AUTH_UNAVAILABLE',
        message: 'Authentication service unavailable',
      };
    }

    // In non-production without Firebase Admin credentials, require a structurally valid JWT payload
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return {
          ok: false,
          status: 401,
          code: 'INVALID_TOKEN',
          message: 'Invalid or malformed authentication token',
        };
      }
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
      const uid = payload?.user_id || payload?.sub;
      if (!uid || typeof uid !== 'string') {
        return {
          ok: false,
          status: 401,
          code: 'INVALID_TOKEN',
          message: 'Authentication token is missing subject identifier',
        };
      }
      const nowSec = Math.floor(Date.now() / 1000);
      if (payload.exp && typeof payload.exp === 'number' && payload.exp < nowSec) {
        return {
          ok: false,
          status: 401,
          code: 'TOKEN_EXPIRED',
          message: 'Authentication token has expired',
        };
      }
      const { role, admin } = resolveRole(payload.role, payload.admin === true);
      return {
        ok: true,
        firebaseVerified: false,
        user: {
          uid,
          email: payload.email || 'user@skillverse.edu',
          role,
          admin,
          emailVerified: Boolean(payload.email_verified),
          name: payload.name || payload.displayName || 'SkillVerse User',
        },
      };
    } catch {
      return {
        ok: false,
        status: 401,
        code: 'INVALID_TOKEN',
        message: 'Invalid or malformed authentication token',
      };
    }
  }

  try {
    const decodedToken = await auth.verifyIdToken(token);
    if (!decodedToken?.uid) {
      return {
        ok: false,
        status: 401,
        code: 'INVALID_TOKEN',
        message: 'Authentication token is missing user identifier',
      };
    }
    const { role, admin: isAdmin } = resolveRole(decodedToken.role, decodedToken.admin === true);
    return {
      ok: true,
      firebaseVerified: true,
      user: {
        uid: decodedToken.uid,
        email: decodedToken.email,
        role,
        admin: isAdmin,
        emailVerified: Boolean(decodedToken.email_verified),
        name: decodedToken.name,
      },
    };
  } catch (error) {
    logger.warn({ err: error?.message || error }, 'Invalid Firebase ID token supplied');
    return {
      ok: false,
      status: 401,
      code: 'INVALID_TOKEN',
      message: 'Invalid or expired authentication token',
    };
  }
};

export const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: {
        message: 'Missing or malformed Authorization header with Bearer token',
        code: 'UNAUTHORIZED',
      },
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      success: false,
      error: {
        message: 'Authentication token is empty',
        code: 'UNAUTHORIZED',
      },
    });
  }

  const result = await resolveTokenUser(token);
  if (!result.ok) {
    return res.status(result.status).json({
      success: false,
      error: {
        message: result.message,
        code: result.code,
      },
    });
  }

  req.firebaseVerified = result.firebaseVerified;
  req.user = result.user;
  return next();
};

/**
 * Optional authentication middleware for mixed public/authenticated routes.
 * - If no Authorization header is present, continues as guest (req.user undefined).
 * - If an Authorization header IS present, strictly verifies it and returns 401 on invalid tokens.
 */
export const optionalAuthenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return next();
  }
  return authenticate(req, res, next);
};

/**
 * Enforces verified email status for sensitive backend operations.
 * Internal administrators (via Firebase custom claim) are exempt.
 */
export const requireVerifiedEmail = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: {
        message: 'Authentication required',
        code: 'UNAUTHORIZED',
      },
    });
  }
  if (req.user.admin === true || req.user.role === 'admin' || req.user.emailVerified === true) {
    return next();
  }
  return res.status(403).json({
    success: false,
    error: {
      message: 'Please verify your email address before performing this action.',
      code: 'EMAIL_NOT_VERIFIED',
    },
  });
};

