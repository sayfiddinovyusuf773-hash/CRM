import { Router } from 'express';
import {
  getPermissionsMatrix,
  toggleRolePermission,
  getAuditLogs
} from '../controllers/accessControlController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get('/matrix', requireRole(['ADMIN', 'MANAGER']), getPermissionsMatrix);
router.patch('/permissions/:permissionId', requireRole(['ADMIN']), toggleRolePermission);
router.get('/audit-logs', requireRole(['ADMIN', 'MANAGER']), getAuditLogs);

export default router;
