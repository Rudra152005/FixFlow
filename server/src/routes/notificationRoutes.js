import { Router } from 'express';
import * as notificationController from '../controllers/notificationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { mongoIdParamValidator } from '../validators/issueValidator.js';

const router = Router();

router.use(protect);

router.get('/', notificationController.getMyNotifications);
router.patch('/read-all', notificationController.markAllAsRead);
router.patch(
  '/:id/read',
  mongoIdParamValidator,
  validateRequest,
  notificationController.markAsRead
);

export default router;
