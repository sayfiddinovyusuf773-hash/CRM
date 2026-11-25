import bcrypt from 'bcryptjs';
import { db } from '../config/database.js';
import { validateEmail, validatePassword } from '../validators/authValidators.js';
import { logAuditEvent } from '../middleware/auditMiddleware.js';

export async function getUsers(req, res) {
  try {
    const caller = req.user;

    let users = [];
    if (caller.role === 'ADMIN') {
      // Admin sees everyone
      users = db.prepare(`
        SELECT id, first_name, last_name, email, role, status, created_at, updated_at
        FROM users
        ORDER BY id ASC
      `).all();
    } else if (caller.role === 'MANAGER') {
      // Manager sees managers and employees, not admin
      users = db.prepare(`
        SELECT id, first_name, last_name, email, role, status, created_at, updated_at
        FROM users
        WHERE role != 'ADMIN'
        ORDER BY id ASC
      `).all();
    } else {
      return res.status(403).json({
        success: false,
        message: 'Foydalanuvchilar ro\'yxatini ko\'rish uchun sizda yetarli ruxsat yo\'q.'
      });
    }

    return res.status(200).json({
      success: true,
      data: { users }
    });
  } catch (error) {
    console.error('getUsers error:', error);
    return res.status(500).json({
      success: false,
      message: 'Foydalanuvchilar ro\'yxatini yuklashda xatolik yuz berdi.'
    });
  }
}

export async function createUser(req, res) {
  try {
    const caller = req.user;
    const { first_name, last_name, email, password, role, status } = req.body;

    if (!first_name || first_name.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Ism kamida 2 ta belgidan iborat bo\'lishi shart.' });
    }
    if (!last_name || last_name.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Familiya kamida 2 ta belgidan iborat bo\'lishi shart.' });
    }
    if (!validateEmail(email)) {
      return res.status(400).json({ success: false, message: 'To\'g\'ri email manzilini kiriting.' });
    }
    if (!validatePassword(password)) {
      return res.status(400).json({ success: false, message: 'Parol kamida 8 ta belgidan iborat bo\'lib, harf va raqamni o\'z ichiga olishi kerak.' });
    }

    // Role checks
    const targetRole = role || 'EMPLOYEE';
    if (!['ADMIN', 'MANAGER', 'EMPLOYEE'].includes(targetRole)) {
      return res.status(400).json({ success: false, message: 'Faqat ADMIN, MANAGER yoki EMPLOYEE rollari ruxsat etilgan.' });
    }

    // Manager can only create EMPLOYEE
    if (caller.role === 'MANAGER' && targetRole !== 'EMPLOYEE') {
      return res.status(403).json({
        success: false,
        message: 'Menejer faqat EMPLOYEE (xodim) rolidagi foydalanuvchilarni qo\'sha oladi.'
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      return res.status(409).json({ success: false, message: 'Ushbu email bilan foydalanuvchi allaqachon mavjud.' });
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const now = new Date().toISOString();
    const initialStatus = status === 'blocked' ? 'blocked' : 'active';

    const result = db.prepare(`
      INSERT INTO users (first_name, last_name, email, password_hash, role, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(first_name.trim(), last_name.trim(), cleanEmail, passwordHash, targetRole, initialStatus, now, now);

    const created = {
      id: Number(result.lastInsertRowid),
      first_name: first_name.trim(),
      last_name: last_name.trim(),
      email: cleanEmail,
      role: targetRole,
      status: initialStatus,
      created_at: now
    };

    logAuditEvent({
      userId: caller.id,
      action: 'USER_CREATED_BY_ADMIN',
      req,
      status: 'SUCCESS',
      details: `${caller.role} yangi foydalanuvchi qo'shdi: ${cleanEmail} (${targetRole})`
    });

    return res.status(201).json({
      success: true,
      message: 'Yangi foydalanuvchi muvaffaqiyatli yaratildi.',
      data: { user: created }
    });
  } catch (error) {
    console.error('createUser error:', error);
    return res.status(500).json({
      success: false,
      message: 'Foydalanuvchi yaratishda xatolik yuz berdi.'
    });
  }
}

export async function updateUserRole(req, res) {
  try {
    const caller = req.user;
    const { id } = req.params;
    const { role } = req.body;

    if (!['ADMIN', 'MANAGER', 'EMPLOYEE'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Noto\'g\'ri rol tanlandi.' });
    }

    const targetUser = db.prepare('SELECT id, email, role FROM users WHERE id = ?').get(id);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Foydalanuvchi topilmadi.' });
    }

    // Only ADMIN can change roles
    if (caller.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Faqat ADMIN rollarni belgilash va o\'zgartirish huquqiga ega.'
      });
    }

    // Protect last Admin from demoting self
    if (targetUser.id === caller.id && role !== 'ADMIN') {
      const adminCount = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'ADMIN'").get().c;
      if (adminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: 'Tizimda yagona ADMIN qolganligi sababli uning rolini o\'zgartirib bo\'lmaydi.'
        });
      }
    }

    const now = new Date().toISOString();
    db.prepare('UPDATE users SET role = ?, updated_at = ? WHERE id = ?').run(role, now, targetUser.id);

    logAuditEvent({
      userId: caller.id,
      action: 'USER_ROLE_CHANGED',
      req,
      status: 'SUCCESS',
      details: `${targetUser.email} roli ${targetUser.role} dan ${role} ga o'zgartirildi`
    });

    return res.status(200).json({
      success: true,
      message: `Foydalanuvchi roli ${role} ga muvaffaqiyatli o'zgartirildi.`
    });
  } catch (error) {
    console.error('updateUserRole error:', error);
    return res.status(500).json({
      success: false,
      message: 'Rolni o\'zgartirishda xatolik yuz berdi.'
    });
  }
}

export async function toggleUserStatus(req, res) {
  try {
    const caller = req.user;
    const { id } = req.params;

    const targetUser = db.prepare('SELECT id, email, role, status FROM users WHERE id = ?').get(id);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Foydalanuvchi topilmadi.' });
    }

    // Cannot block oneself
    if (targetUser.id === caller.id) {
      return res.status(400).json({
        success: false,
        message: 'O\'z hisobingizni bloklay olmaysiz.'
      });
    }

    // Manager cannot block Admin
    if (caller.role === 'MANAGER' && targetUser.role === 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Menejer Administrator hisobini boshqara olmaydi.'
      });
    }

    const newStatus = targetUser.status === 'active' ? 'blocked' : 'active';
    const now = new Date().toISOString();

    db.prepare('UPDATE users SET status = ?, updated_at = ? WHERE id = ?').run(newStatus, now, targetUser.id);

    // If blocked, invalidate all active refresh tokens immediately
    if (newStatus === 'blocked') {
      db.prepare('UPDATE refresh_tokens SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(now, targetUser.id);
    }

    logAuditEvent({
      userId: caller.id,
      action: newStatus === 'blocked' ? 'USER_BLOCKED' : 'USER_ACTIVATED',
      req,
      status: 'SUCCESS',
      details: `${targetUser.email} statusi ${newStatus} ga o'zgartirildi`
    });

    return res.status(200).json({
      success: true,
      message: `Foydalanuvchi holati muvaffaqiyatli ${newStatus === 'blocked' ? 'bloklandi' : 'faollashtirildi'}.`,
      data: { status: newStatus }
    });
  } catch (error) {
    console.error('toggleUserStatus error:', error);
    return res.status(500).json({
      success: false,
      message: 'Statusni o\'zgartirishda xatolik yuz berdi.'
    });
  }
}

export async function deleteUser(req, res) {
  try {
    const caller = req.user;
    const { id } = req.params;

    if (caller.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Foydalanuvchini o\'chirish huquqi faqat ADMIN ga berilgan.'
      });
    }

    const targetUser = db.prepare('SELECT id, email, role FROM users WHERE id = ?').get(id);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Foydalanuvchi topilmadi.' });
    }

    if (targetUser.id === caller.id) {
      return res.status(400).json({
        success: false,
        message: 'O\'z hisobingizni o\'chira olmaysiz.'
      });
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(targetUser.id);

    logAuditEvent({
      userId: caller.id,
      action: 'USER_DELETED',
      req,
      status: 'SUCCESS',
      details: `${targetUser.email} (${targetUser.role}) tizimdan o'chirildi`
    });

    return res.status(200).json({
      success: true,
      message: 'Foydalanuvchi tizimdan muvaffaqiyatli o\'chirildi.'
    });
  } catch (error) {
    console.error('deleteUser error:', error);
    return res.status(500).json({
      success: false,
      message: 'Foydalanuvchini o\'chirishda xatolik yuz berdi.'
    });
  }
}
