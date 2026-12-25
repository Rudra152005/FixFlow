import { Router } from 'express';
import * as adminController from '../controllers/adminController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { ROLES } from '../utils/constants.js';
import {
  changePriorityValidator,
  updateUserRoleValidator,
} from '../validators/adminValidator.js';

const router = Router();

router.use(protect, authorize(ROLES.ADMIN));

router.get('/dashboard', adminController.getDashboard);
router.get('/users', adminController.getUsers);
router.patch(
  '/users/:id/role',
  updateUserRoleValidator,
  validateRequest,
  adminController.updateUserRole
);
router.patch(
  '/issues/:id/priority',
  changePriorityValidator,
  validateRequest,
  adminController.changeIssuePriority
);

export default router;
