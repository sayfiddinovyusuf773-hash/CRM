import { db } from '../config/database.js';

export function logAuditEvent({ userId = null, action, req = null, status = 'SUCCESS', details = '' }) {
  try {
    const ip = req ? (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '127.0.0.1') : '127.0.0.1';
    const userAgent = req ? (req.headers['user-agent'] || 'Unknown') : 'Internal';
    const createdAt = new Date().toISOString();

    db.prepare(`
      INSERT INTO audit_logs (user_id, action, ip_address, user_agent, status, details, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(userId, action, String(ip), String(userAgent), status, String(details), createdAt);
  } catch (err) {
    console.error('Audit logging error:', err);
  }
}

// In-memory rate-limiter for login attempts to protect against brute-force attacks
const loginAttempts = new Map();

export function checkLoginRateLimit(email, ip) {
  const key = `${email || ''}_${ip}`;
  const now = Date.now();
  const windowMs = 15 * 60 * 1000; // 15 minutes
  const maxAttempts = 5;

  const record = loginAttempts.get(key) || { count: 0, firstAttempt: now };

  if (now - record.firstAttempt > windowMs) {
    record.count = 1;
    record.firstAttempt = now;
    loginAttempts.set(key, record);
    return { allowed: true };
  }

  if (record.count >= maxAttempts) {
    const remainingTime = Math.ceil((windowMs - (now - record.firstAttempt)) / 60000);
    return {
      allowed: false,
      message: `Ketma-ket 5 marta xato urinish qayd etildi. Xavfsizlik maqsadida tizimga kirish ${remainingTime} daqiqaga cheklandi.`
    };
  }

  record.count += 1;
  loginAttempts.set(key, record);
  return { allowed: true };
}

export function resetLoginRateLimit(email, ip) {
  const key = `${email || ''}_${ip}`;
  loginAttempts.delete(key);
}
