import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { db } from '../config/database.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  revokeRefreshToken,
  revokeAllUserRefreshTokens
} from '../services/tokenService.js';
import {
  validateRegisterInput,
  validateLoginInput,
  validateEmail,
  validatePassword
} from '../validators/authValidators.js';
import {
  logAuditEvent,
  checkLoginRateLimit,
  resetLoginRateLimit
} from '../middleware/auditMiddleware.js';

export async function register(req, res) {
  try {
    const { first_name, last_name, email, password } = req.body;

    const validation = validateRegisterInput({ first_name, last_name, email, password });
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Check duplicate
    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existingUser) {
      logAuditEvent({
        userId: null,
        action: 'REGISTER_FAILED_DUPLICATE_EMAIL',
        req,
        status: 'FAILED',
        details: `Mavjud email bilan ro'yxatdan o'tishga urinildi: ${cleanEmail}`
      });

      return res.status(409).json({
        success: false,
        message: 'Ushbu email manziliga ega foydalanuvchi allaqachon ro\'yxatdan o\'tgan.'
      });
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const now = new Date().toISOString();

    const result = db.prepare(`
      INSERT INTO users (first_name, last_name, email, password_hash, role, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'EMPLOYEE', 'active', ?, ?)
    `).run(first_name.trim(), last_name.trim(), cleanEmail, passwordHash, now, now);

    const newUser = {
      id: Number(result.lastInsertRowid),
      first_name: first_name.trim(),
      last_name: last_name.trim(),
      email: cleanEmail,
      role: 'EMPLOYEE',
      status: 'active'
    };

    const accessToken = generateAccessToken(newUser);
    const refreshToken = generateRefreshToken(newUser);

    logAuditEvent({
      userId: newUser.id,
      action: 'USER_REGISTER_SUCCESS',
      req,
      status: 'SUCCESS',
      details: `Yangi foydalanuvchi ro'yxatdan o'tdi: ${cleanEmail}`
    });

    return res.status(201).json({
      success: true,
      message: 'FINORA tizimida muvaffaqiyatli ro\'yxatdan o\'tdingiz.',
      data: {
        user: newUser,
        accessToken,
        refreshToken
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({
      success: false,
      message: 'Serverda ro\'yxatdan o\'tishda xatolik yuz berdi.'
    });
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.body;
    const ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '127.0.0.1';

    const validation = validateLoginInput({ email, password });
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0]
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Rate-limiting check
    const rateCheck = checkLoginRateLimit(cleanEmail, ip);
    if (!rateCheck.allowed) {
      logAuditEvent({
        userId: null,
        action: 'LOGIN_RATE_LIMIT_EXCEEDED',
        req,
        status: 'BLOCKED',
        details: `Ko'p xato urinishlar: ${cleanEmail}`
      });

      return res.status(429).json({
        success: false,
        message: rateCheck.message
      });
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);

    if (!user) {
      logAuditEvent({
        userId: null,
        action: 'LOGIN_FAILED_USER_NOT_FOUND',
        req,
        status: 'FAILED',
        details: `Noma'lum email bilan kirishga urinish: ${cleanEmail}`
      });

      return res.status(401).json({
        success: false,
        message: 'Email yoki parol noto\'g\'ri kiritildi.'
      });
    }

    if (user.status === 'blocked') {
      logAuditEvent({
        userId: user.id,
        action: 'LOGIN_FAILED_ACCOUNT_BLOCKED',
        req,
        status: 'BLOCKED',
        details: `Bloklangan hisob kirishga urindi: ${cleanEmail}`
      });

      return res.status(403).json({
        success: false,
        message: 'Hisobingiz administrator tomonidan bloklangan. Tizimga kira olmaysiz.',
        code: 'ACCOUNT_BLOCKED'
      });
    }

    const isMatch = bcrypt.compareSync(password, user.password_hash);
    if (!isMatch) {
      logAuditEvent({
        userId: user.id,
        action: 'LOGIN_FAILED_INVALID_PASSWORD',
        req,
        status: 'FAILED',
        details: `Parol noto'g'ri: ${cleanEmail}`
      });

      return res.status(401).json({
        success: false,
        message: 'Email yoki parol noto\'g\'ri kiritildi.'
      });
    }

    // Reset rate-limiting counter on successful login
    resetLoginRateLimit(cleanEmail, ip);

    const safeUser = {
      id: user.id,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      role: user.role,
      status: user.status
    };

    const accessToken = generateAccessToken(safeUser);
    const refreshToken = generateRefreshToken(safeUser);

    logAuditEvent({
      userId: user.id,
      action: 'USER_LOGIN_SUCCESS',
      req,
      status: 'SUCCESS',
      details: `Foydalanuvchi tizimga kirdi: ${cleanEmail} (${user.role})`
    });

    return res.status(200).json({
      success: true,
      message: 'FINORA tizimiga xush kelibsiz!',
      data: {
        user: safeUser,
        accessToken,
        refreshToken
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Serverda kirish jarayonida xatolik yuz berdi.'
    });
  }
}

export async function logout(req, res) {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      revokeRefreshToken(refreshToken);
    }

    if (req.user) {
      logAuditEvent({
        userId: req.user.id,
        action: 'USER_LOGOUT_SUCCESS',
        req,
        status: 'SUCCESS',
        details: 'Foydalanuvchi tizimdan chiqdi va session yakunlandi'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Tizimdan muvaffaqiyatli chiqildi.'
    });
  } catch (error) {
    console.error('Logout error:', error);
    return res.status(500).json({
      success: false,
      message: 'Chiqish jarayonida xatolik yuz berdi.'
    });
  }
}

export async function refreshToken(req, res) {
  try {
    const { refreshToken: rawToken } = req.body;
    if (!rawToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token taqdim etilmadi.'
      });
    }

    const tokenRow = verifyRefreshToken(rawToken);
    if (!tokenRow) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token muddati tugagan yoki bekor qilingan. Qaytadan kiring.',
        code: 'REFRESH_TOKEN_INVALID'
      });
    }

    if (tokenRow.status === 'blocked') {
      return res.status(403).json({
        success: false,
        message: 'Hisob bloklangan.',
        code: 'ACCOUNT_BLOCKED'
      });
    }

    // Revoke used refresh token (Token Rotation for security)
    revokeRefreshToken(rawToken);

    const safeUser = {
      id: tokenRow.user_id,
      first_name: tokenRow.first_name,
      last_name: tokenRow.last_name,
      email: tokenRow.email,
      role: tokenRow.role,
      status: tokenRow.status
    };

    const newAccessToken = generateAccessToken(safeUser);
    const newRefreshToken = generateRefreshToken(safeUser);

    return res.status(200).json({
      success: true,
      message: 'Token muvaffaqiyatli yangilandi.',
      data: {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        user: safeUser
      }
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    return res.status(500).json({
      success: false,
      message: 'Tokenni yangilashda xatolik yuz berdi.'
    });
  }
}

export async function forgotPassword(req, res) {
  try {
    const { email } = req.body;
    if (!validateEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Yaroqli email manzilini kiriting.'
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = db.prepare('SELECT id, email, status FROM users WHERE email = ?').get(cleanEmail);

    // If user does not exist, for security don't leak user existence, but inform securely
    if (!user) {
      logAuditEvent({
        userId: null,
        action: 'FORGOT_PASSWORD_NON_EXISTENT_EMAIL',
        req,
        status: 'WARNING',
        details: `Noma'lum emailga tiklash so'raldi: ${cleanEmail}`
      });

      return res.status(200).json({
        success: true,
        message: 'Agar ushbu email tizimda mavjud bo\'lsa, parolni tiklash bo\'yicha ko\'rsatma yuborildi.'
      });
    }

    if (user.status === 'blocked') {
      return res.status(403).json({
        success: false,
        message: 'Hisobingiz bloklangan. Parolni tiklash uchun administratorga murojaat qiling.'
      });
    }

    // Generate single-use secure reset token (valid for 15 minutes)
    const resetToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO password_resets (user_id, token_hash, expires_at, created_at)
      VALUES (?, ?, ?, ?)
    `).run(user.id, tokenHash, expiresAt, now);

    logAuditEvent({
      userId: user.id,
      action: 'PASSWORD_RESET_TOKEN_GENERATED',
      req,
      status: 'SUCCESS',
      details: `Parol tiklash tokeni yaratildi: ${cleanEmail}`
    });

    return res.status(200).json({
      success: true,
      message: 'Parolni tiklash havolasi yaratildi. Muddati: 15 daqiqa.',
      data: {
        resetToken,
        email: cleanEmail,
        expiresInMinutes: 15
      }
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({
      success: false,
      message: 'Parolni tiklash so\'rovida xatolik yuz berdi.'
    });
  }
}

export async function resetPassword(req, res) {
  try {
    const { token, newPassword } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Tiklash tokeni ko\'rsatilmagan.'
      });
    }

    if (!validatePassword(newPassword)) {
      return res.status(400).json({
        success: false,
        message: 'Yangi parol kamida 8 ta belgidan iborat bo\'lib, harf va raqamni o\'z ichiga olishi shart.'
      });
    }

    const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');
    const resetRow = db.prepare(`
      SELECT * FROM password_resets
      WHERE token_hash = ? AND used_at IS NULL
    `).get(tokenHash);

    if (!resetRow) {
      return res.status(400).json({
        success: false,
        message: 'Ushbu tiklash tokeni yaroqsiz yoki allaqachon ishlatilgan.'
      });
    }

    if (new Date(resetRow.expires_at) < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Tiklash tokenining amal qilish muddati tugagan (15 daqiqa). Qaytadan so\'rov yuboring.'
      });
    }

    const newPasswordHash = bcrypt.hashSync(newPassword, 10);
    const now = new Date().toISOString();

    // Update user password
    db.prepare(`
      UPDATE users
      SET password_hash = ?, updated_at = ?
      WHERE id = ?
    `).run(newPasswordHash, now, resetRow.user_id);

    // Mark reset token as used
    db.prepare(`
      UPDATE password_resets
      SET used_at = ?
      WHERE id = ?
    `).run(now, resetRow.id);

    // Revoke all existing sessions for security
    revokeAllUserRefreshTokens(resetRow.user_id);

    logAuditEvent({
      userId: resetRow.user_id,
      action: 'PASSWORD_RESET_SUCCESS',
      req,
      status: 'SUCCESS',
      details: 'Parol muvaffaqiyatli tiklandi va barcha eski sessionlar bekor qilindi'
    });

    return res.status(200).json({
      success: true,
      message: 'Parolingiz muvaffaqiyatli o\'zgartirildi. Yangi parol orqali tizimga kiring.'
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({
      success: false,
      message: 'Parolni yangilashda xatolik yuz berdi.'
    });
  }
}
