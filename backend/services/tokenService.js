import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { db } from '../config/database.js';

dotenv.config();

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'finora_enterprise_super_secret_access_jwt_key_2026_xyz';
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'finora_enterprise_super_secret_refresh_jwt_key_2026_abc';
const ACCESS_EXPIRY = process.env.JWT_ACCESS_EXPIRY || '15m';
const REFRESH_EXPIRY = process.env.JWT_REFRESH_EXPIRY || '7d';

export function generateAccessToken(user) {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
      status: user.status
    },
    ACCESS_SECRET,
    { expiresIn: ACCESS_EXPIRY }
  );
}

export function generateRefreshToken(user) {
  // Generate a cryptographically secure random token string
  const rawToken = crypto.randomBytes(40).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  // 7 days expiration
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const createdAt = new Date().toISOString();

  // Store in database
  db.prepare(`
    INSERT INTO refresh_tokens (user_id, token_hash, expires_at, created_at)
    VALUES (?, ?, ?, ?)
  `).run(user.id, tokenHash, expiresAt, createdAt);

  // Return the rawToken to the client
  return rawToken;
}

export function verifyAccessToken(token) {
  try {
    return jwt.verify(token, ACCESS_SECRET);
  } catch (error) {
    return null;
  }
}

export function verifyRefreshToken(rawToken) {
  if (!rawToken) return null;
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  const row = db.prepare(`
    SELECT rt.*, u.id as user_id, u.email, u.role, u.status, u.first_name, u.last_name
    FROM refresh_tokens rt
    JOIN users u ON u.id = rt.user_id
    WHERE rt.token_hash = ? AND rt.revoked_at IS NULL
  `).get(tokenHash);

  if (!row) return null;

  // Check expiration
  if (new Date(row.expires_at) < new Date()) {
    revokeRefreshToken(rawToken);
    return null;
  }

  return row;
}

export function revokeRefreshToken(rawToken) {
  if (!rawToken) return;
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE refresh_tokens
    SET revoked_at = ?
    WHERE token_hash = ?
  `).run(now, tokenHash);
}

export function revokeAllUserRefreshTokens(userId) {
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE refresh_tokens
    SET revoked_at = ?
    WHERE user_id = ? AND revoked_at IS NULL
  `).run(now, userId);
}
