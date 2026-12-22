export const ROLES = {
  STUDENT: 'student',
  ADMIN: 'admin',
};

export const PERMISSIONS = {
  READ_OWN_PROFILE: 'profile:read:own',
  WRITE_OWN_PROFILE: 'profile:write:own',
  TAKE_ASSESSMENT: 'assessment:take',
  USE_AI_TOOLS: 'ai:use',
  MANAGE_OWN_PORTFOLIO: 'portfolio:manage:own',
  MANAGE_OWN_STUDY: 'study:manage:own',
  MANAGE_OWN_JOBS: 'jobs:save:own',
  ADMIN_KNOWLEDGE: 'admin:knowledge',
  ADMIN_INTERVIEWS: 'admin:interviews',
  ADMIN_RECRUITMENT: 'admin:recruitment',
  ADMIN_USERS: 'admin:users',
  ADMIN_SYSTEM: 'admin:system',
};

export const ROLE_PERMISSIONS = {
  [ROLES.STUDENT]: [
    PERMISSIONS.READ_OWN_PROFILE,
    PERMISSIONS.WRITE_OWN_PROFILE,
    PERMISSIONS.TAKE_ASSESSMENT,
    PERMISSIONS.USE_AI_TOOLS,
    PERMISSIONS.MANAGE_OWN_PORTFOLIO,
    PERMISSIONS.MANAGE_OWN_STUDY,
    PERMISSIONS.MANAGE_OWN_JOBS,
  ],
  [ROLES.ADMIN]: Object.values(PERMISSIONS),
};

export const isAdminUser = (user) => Boolean(user && (user.admin === true || user.role === ROLES.ADMIN));

export const hasRole = (user, allowedRoles = []) => {
  if (!user) return false;
  if (isAdminUser(user) && allowedRoles.includes(ROLES.ADMIN)) return true;
  return allowedRoles.includes(user.role);
};

export const hasPermission = (user, permission) => {
  if (!user) return false;
  if (isAdminUser(user)) return true;
  const perms = ROLE_PERMISSIONS[user.role] || [];
  return perms.includes(permission);
};

export const authorize = (allowedRoles = []) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          message: 'User authentication required',
          code: 'UNAUTHENTICATED',
        },
      });
    }

    if (!hasRole(req.user, allowedRoles)) {
      return res.status(403).json({
        success: false,
        error: {
          message: `Access denied. Requires one of roles: [${allowedRoles.join(', ')}]`,
          code: 'FORBIDDEN',
        },
      });
    }

    return next();
  };
};

export const requirePermission = (requiredPermissions = []) => {
  const perms = Array.isArray(requiredPermissions) ? requiredPermissions : [requiredPermissions];
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          message: 'User authentication required',
          code: 'UNAUTHENTICATED',
        },
      });
    }

    const hasAll = perms.every((p) => hasPermission(req.user, p));
    if (!hasAll) {
      return res.status(403).json({
        success: false,
        error: {
          message: `Access denied. Missing required permission(s): [${perms.join(', ')}]`,
          code: 'FORBIDDEN_PERMISSION',
        },
      });
    }

    return next();
  };
};

export const requireOwnerOrRole = (getOwnerId, allowedRoles = [ROLES.ADMIN]) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          message: 'User authentication required',
          code: 'UNAUTHENTICATED',
        },
      });
    }

    const ownerId = typeof getOwnerId === 'function' ? getOwnerId(req) : undefined;
    if (!ownerId || ownerId === req.user.uid) {
      return next();
    }

    if (hasRole(req.user, allowedRoles)) {
      return next();
    }

    return res.status(403).json({
      success: false,
      error: {
        message: 'Access denied. You do not own this resource.',
        code: 'FORBIDDEN_OWNERSHIP',
      },
    });
  };
};

