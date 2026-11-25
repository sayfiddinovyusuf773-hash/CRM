import { Router } from 'express';
import {
  getUsers,
  createUser,
  updateUserRole,
  toggleUserStatus,
  deleteUser
} from '../controllers/roleController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

// Admin and Manager can view users list
router.get('/', requireRole(['ADMIN', 'MANAGER']), getUsers);

// Admin and Manager can create users (rules handled in controller)
router.post('/', requireRole(['ADMIN', 'MANAGER']), createUser);

// Only Admin can change roles
router.patch('/:id/role', requireRole(['ADMIN']), updateUserRole);

// Admin and Manager can toggle status
router.patch('/:id/status', requireRole(['ADMIN', 'MANAGER']), toggleUserStatus);

// Only Admin can delete users
router.delete('/:id', requireRole(['ADMIN']), deleteUser);

export default router;
