import { Router } from 'express';
import * as technicianController from '../controllers/technicianController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.use(protect, authorize(ROLES.TECHNICIAN, ROLES.ADMIN));

router.get('/issues', technicianController.getAssignedIssues);

export default router;
