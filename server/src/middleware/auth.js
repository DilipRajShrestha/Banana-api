import { AUTH_COOKIE_NAME } from '../services/authService.js';

export function createAuthMiddleware(authService) {
  async function attachUser(req, _res, next) {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
      req.user = null;
      return next();
    }

    try {
      const decoded = authService.verifyJwt(token);
      const user = await authService.getUserById(decoded.sub);
      req.user = user || null;
    } catch {
      req.user = null;
    }
    return next();
  }

  function requireAuth(req, res, next) {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required. Please sign in or join as a guest.' });
    }
    return next();
  }

  function requireRole(...allowedRoles) {
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required.' });
      }
      if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ error: 'Insufficient permissions (RBAC policy enforced).' });
      }
      return next();
    };
  }

  return { attachUser, requireAuth, requireRole };
}
