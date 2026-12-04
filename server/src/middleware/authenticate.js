import { auth, isFirebaseInitialized } from '../config/firebase.js';
import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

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

  const token = authHeader.split('Bearer ')[1].trim();

  // Handle mock token for test or local development when Firebase Admin credentials are not provided
  if (
    (env.NODE_ENV === 'test' || env.NODE_ENV === 'development') &&
    (token.startsWith('test-token-') || token.startsWith('demo-'))
  ) {
    const rolePart = token.replace(/(test-token-|demo-)/, '').split('-')[0] || 'student';
    const validRoles = ['student', 'faculty', 'recruiter', 'placement_officer', 'admin'];
    const assignedRole = validRoles.includes(rolePart) ? rolePart : 'student';

    req.user = {
      uid: `usr_${assignedRole}_mock`,
      email: `${assignedRole}@skillverse.edu`,
      role: assignedRole,
      emailVerified: true,
      name: `${assignedRole.toUpperCase()} User`,
    };
    return next();
  }

  if (!isFirebaseInitialized || !auth) {
    // Gracefully parse JWT payload if valid to extract real Google/Firebase credentials without requiring cloud service account
    let extractedUser = null;
    try {
      const parts = token.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
        if (payload && (payload.user_id || payload.sub)) {
          extractedUser = {
            uid: payload.user_id || payload.sub,
            email: payload.email || 'user@skillverse.edu',
            role: payload.role || 'student',
            emailVerified: Boolean(payload.email_verified),
            name: payload.name || payload.displayName || 'SkillVerse User',
          };
        }
      }
    } catch {
      // ignore
    }

    req.user = extractedUser || {
      uid: 'usr_dev_stub',
      email: 'dev@skillverse.edu',
      role: 'student',
      emailVerified: true,
      name: 'Developer User',
    };
    return next();
  }

  try {
    const decodedToken = await auth.verifyIdToken(token);
    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      role: decodedToken.admin === true ? 'admin' : decodedToken.role || 'student',
      admin: decodedToken.admin === true,
      emailVerified: decodedToken.email_verified || false,
      name: decodedToken.name,
    };
    return next();
  } catch (error) {
    logger.warn({ err: error }, 'Invalid Firebase ID token supplied');
    return res.status(401).json({
      success: false,
      error: {
        message: 'Invalid or expired authentication token',
        code: 'INVALID_TOKEN',
      },
    });
  }
};

