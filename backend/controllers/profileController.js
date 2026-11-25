import bcrypt from 'bcryptjs';
import { db } from '../config/database.js';
import { validatePassword } from '../validators/authValidators.js';
import { logAuditEvent } from '../middleware/auditMiddleware.js';

export async function getProfile(req, res) {
  try {
    const user = req.user;

    // Get user permissions based on their role
    const permissions = db.prepare(`
      SELECT permission_key, resource, action, description, enabled
      FROM permissions
      WHERE role = ?
    `).all(user.role);

    return res.status(200).json({
      success: true,
      data: {
        user: {
          id: user.id,
          first_name: user.first_name,
          last_name: user.last_name,
          email: user.email,
          role: user.role,
          status: user.status,
          created_at: user.created_at,
          updated_at: user.updated_at
        },
        permissions
      }
    });
  } catch (error) {
    console.error('getProfile error:', error);
    return res.status(500).json({
      success: false,
      message: 'Profil ma\'lumotlarini olishda xatolik yuz berdi.'
    });
  }
}

export async function updateProfile(req, res) {
  try {
    const { first_name, last_name } = req.body;

    if (!first_name || first_name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Ism kamida 2 ta belgidan iborat bo\'lishi kerak.'
      });
    }

    if (!last_name || last_name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Familiya kamida 2 ta belgidan iborat bo\'lishi kerak.'
      });
    }

    const now = new Date().toISOString();

    db.prepare(`
      UPDATE users
      SET first_name = ?, last_name = ?, updated_at = ?
      WHERE id = ?
    `).run(first_name.trim(), last_name.trim(), now, req.user.id);

    const updatedUser = db.prepare(`
      SELECT id, first_name, last_name, email, role, status, created_at, updated_at
      FROM users
      WHERE id = ?
    `).get(req.user.id);

    logAuditEvent({
      userId: req.user.id,
      action: 'USER_PROFILE_UPDATED',
      req,
      status: 'SUCCESS',
      details: `Profil yangilandi: ${first_name} ${last_name}`
    });

    return res.status(200).json({
      success: true,
      message: 'Profil ma\'lumotlari muvaffaqiyatli saqlandi.',
      data: {
        user: updatedUser
      }
    });
  } catch (error) {
    console.error('updateProfile error:', error);
    return res.status(500).json({
      success: false,
      message: 'Profilni yangilashda xatolik yuz berdi.'
    });
  }
}

export async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword) {
      return res.status(400).json({
        success: false,
        message: 'Joriy parolni kiritish majburiy.'
      });
    }

    if (!validatePassword(newPassword)) {
      return res.status(400).json({
        success: false,
        message: 'Yangi parol kamida 8 ta belgidan iborat bo\'lib, harf va raqamni o\'z ichiga olishi shart.'
      });
    }

    // Verify current password from database
    const userRow = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
    const isMatch = bcrypt.compareSync(currentPassword, userRow.password_hash);

    if (!isMatch) {
      logAuditEvent({
        userId: req.user.id,
        action: 'PASSWORD_CHANGE_FAILED',
        req,
        status: 'FAILED',
        details: 'Joriy parol noto\'g\'ri kiritildi'
      });

      return res.status(400).json({
        success: false,
        message: 'Joriy parol noto\'g\'ri kiritildi.'
      });
    }

    const newPasswordHash = bcrypt.hashSync(newPassword, 10);
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE users
      SET password_hash = ?, updated_at = ?
      WHERE id = ?
    `).run(newPasswordHash, now, req.user.id);

    logAuditEvent({
      userId: req.user.id,
      action: 'PASSWORD_CHANGE_SUCCESS',
      req,
      status: 'SUCCESS',
      details: 'Parol muvaffaqiyatli o\'zgartirildi'
    });

    return res.status(200).json({
      success: true,
      message: 'Parolingiz muvaffaqiyatli o\'zgartirildi.'
    });
  } catch (error) {
    console.error('changePassword error:', error);
    return res.status(500).json({
      success: false,
      message: 'Parolni o\'zgartirishda xatolik yuz berdi.'
    });
  }
}
