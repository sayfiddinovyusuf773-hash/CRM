import { Router } from 'express';
import { getProfile, updateProfile, changePassword } from '../controllers/profileController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', getProfile);
router.put('/', updateProfile);
router.post('/change-password', changePassword);

export default router;
