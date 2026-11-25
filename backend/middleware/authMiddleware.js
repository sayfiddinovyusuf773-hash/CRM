import { verifyAccessToken } from '../services/tokenService.js';
import { db } from '../config/database.js';
import { logAuditEvent } from './auditMiddleware.js';

export function requireAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Autentifikatsiya talab qilinadi. Token taqdim etilmadi.'
    });
  }

  const token = authHeader.split(' ')[1];
  const decoded = verifyAccessToken(token);

  if (!decoded) {
    return res.status(401).json({
      success: false,
      message: 'Avtorizatsiya tokeni yaroqsiz yoki muddati o\'tgan.',
      code: 'TOKEN_EXPIRED'
    });
  }

  // Fetch fresh user record from database
  const user = db.prepare(`
    SELECT id, first_name, last_name, email, role, status, created_at, updated_at
    FROM users
    WHERE id = ?
  `).get(decoded.userId);

  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Foydalanuvchi hisobi topilmadi.'
    });
  }

  if (user.status === 'blocked') {
    logAuditEvent({
      userId: user.id,
      action: 'BLOCKED_USER_ACCESS_ATTEMPT',
      req,
      status: 'BLOCKED',
      details: 'Bloklangan foydalanuvchi API ga murojaat qildi'
    });
    return res.status(403).json({
      success: false,
      message: 'Hisobingiz administrator tomonidan bloklangan. Tizimdan foydalana olmaysiz.',
      code: 'ACCOUNT_BLOCKED'
    });
  }

  req.user = user;
  next();
}

export function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Avtorizatsiya talab qilinadi.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      logAuditEvent({
        userId: req.user.id,
        action: 'UNAUTHORIZED_ROLE_ACCESS',
        req,
        status: 'FORBIDDEN',
        details: `Roli: ${req.user.role}, talab qilingan: ${allowedRoles.join(', ')}`
      });

      return res.status(403).json({
        success: false,
        message: 'Ushbu amalni bajarish uchun sizda yetarli vakolat yo\'q.',
        code: 'ROLE_FORBIDDEN'
      });
    }

    next();
  };
}

export function requirePermission(permissionKey) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Avtorizatsiya talab qilinadi.' });
    }

    // Admin has superuser override unless specifically checked
    if (req.user.role === 'ADMIN') {
      return next();
    }

    const perm = db.prepare(`
      SELECT enabled FROM permissions
      WHERE role = ? AND permission_key = ?
    `).get(req.user.role, permissionKey);

    if (!perm || perm.enabled !== 1) {
      logAuditEvent({
        userId: req.user.id,
        action: 'PERMISSION_DENIED',
        req,
        status: 'FORBIDDEN',
        details: `Talab qilingan ruxsat: ${permissionKey}`
      });

      return res.status(403).json({
        success: false,
        message: `Ushbu amal uchun '${permissionKey}' ruxsati mavjud emas.`,
        code: 'PERMISSION_DENIED'
      });
    }

    next();
  };
}
