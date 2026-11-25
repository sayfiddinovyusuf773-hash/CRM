import { db } from '../config/database.js';
import { logAuditEvent } from '../middleware/auditMiddleware.js';

export async function getPermissionsMatrix(req, res) {
  try {
    const permissions = db.prepare(`
      SELECT id, role, permission_key, resource, action, description, enabled
      FROM permissions
      ORDER BY role ASC, id ASC
    `).all();

    // Group by resource
    const groupedByResource = {};
    for (const p of permissions) {
      if (!groupedByResource[p.resource]) {
        groupedByResource[p.resource] = [];
      }
      groupedByResource[p.resource].push(p);
    }

    return res.status(200).json({
      success: true,
      data: {
        permissions,
        groupedByResource,
        roles: ['ADMIN', 'MANAGER', 'EMPLOYEE']
      }
    });
  } catch (error) {
    console.error('getPermissionsMatrix error:', error);
    return res.status(500).json({
      success: false,
      message: 'Ruxsatlar matritsasini yuklashda xatolik yuz berdi.'
    });
  }
}

export async function toggleRolePermission(req, res) {
  try {
    const caller = req.user;
    const { permissionId } = req.params;
    const { enabled } = req.body;

    if (caller.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Ruxsatlar tizimini faqat ADMIN o\'zgartirishi mumkin.'
      });
    }

    const perm = db.prepare('SELECT * FROM permissions WHERE id = ?').get(permissionId);
    if (!perm) {
      return res.status(404).json({ success: false, message: 'Ruxsat topilmadi.' });
    }

    // Protect Admin core permissions from being disabled
    if (perm.role === 'ADMIN' && ['access_control:manage', 'profile:manage_own'].includes(perm.permission_key) && !enabled) {
      return res.status(400).json({
        success: false,
        message: 'Administratorning ushbu asosiy xavfsizlik ruxsatini o\'chirib bo\'lmaydi.'
      });
    }

    const newEnabled = enabled ? 1 : 0;
    db.prepare('UPDATE permissions SET enabled = ? WHERE id = ?').run(newEnabled, perm.id);

    logAuditEvent({
      userId: caller.id,
      action: 'PERMISSION_CONFIG_MODIFIED',
      req,
      status: 'SUCCESS',
      details: `${perm.role} roli uchun ${perm.permission_key} ruxsati ${newEnabled ? 'yoqildi' : 'o\'chirildi'}`
    });

    return res.status(200).json({
      success: true,
      message: 'Ruxsat holati muvaffaqiyatli saqlandi.',
      data: { permissionId: perm.id, enabled: Boolean(newEnabled) }
    });
  } catch (error) {
    console.error('toggleRolePermission error:', error);
    return res.status(500).json({
      success: false,
      message: 'Ruxsatni yangilashda xatolik yuz berdi.'
    });
  }
}

export async function getAuditLogs(req, res) {
  try {
    const caller = req.user;
    if (caller.role === 'EMPLOYEE') {
      return res.status(403).json({
        success: false,
        message: 'Audit jurnallarini ko\'rish uchun ruxsat yo\'q.'
      });
    }

    const limit = Math.min(Math.max(parseInt(req.query.limit || '50', 10), 10), 200);

    const logs = db.prepare(`
      SELECT a.*, u.email as user_email, u.role as user_role
      FROM audit_logs a
      LEFT JOIN users u ON u.id = a.user_id
      ORDER BY a.id DESC
      LIMIT ?
    `).all(limit);

    return res.status(200).json({
      success: true,
      data: { logs }
    });
  } catch (error) {
    console.error('getAuditLogs error:', error);
    return res.status(500).json({
      success: false,
      message: 'Audit jurnallarini yuklashda xatolik yuz berdi.'
    });
  }
}
