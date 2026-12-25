import { Router } from 'express';
import * as issueController from '../controllers/issueController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { uploadImages } from '../middleware/uploadMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { ROLES } from '../utils/constants.js';
import {
  assignIssueValidator,
  createIssueValidator,
  duplicateCheckValidator,
  feedbackValidator,
  mongoIdParamValidator,
  reopenIssueValidator,
  updateIssueValidator,
  updateStatusValidator,
  workNoteValidator,
} from '../validators/issueValidator.js';

const router = Router();

router.use(protect);

router.post(
  '/check-duplicates',
  duplicateCheckValidator,
  validateRequest,
  issueController.checkDuplicates
);

router.get('/', issueController.getIssues);

router.post(
  '/',
  authorize(ROLES.STUDENT, ROLES.ADMIN),
  uploadImages.array('images', 3),
  createIssueValidator,
  validateRequest,
  issueController.createIssue
);

router.get(
  '/:id',
  mongoIdParamValidator,
  validateRequest,
  issueController.getIssueById
);

router.put(
  '/:id',
  updateIssueValidator,
  validateRequest,
  issueController.updateIssue
);

router.delete(
  '/:id',
  mongoIdParamValidator,
  validateRequest,
  issueController.deleteIssue
);

router.post(
  '/:id/upvote',
  authorize(ROLES.STUDENT),
  mongoIdParamValidator,
  validateRequest,
  issueController.toggleUpvote
);

router.post(
  '/:id/assign',
  authorize(ROLES.ADMIN),
  assignIssueValidator,
  validateRequest,
  issueController.assignTechnician
);

router.patch(
  '/:id/status',
  uploadImages.array('evidence', 3),
  updateStatusValidator,
  validateRequest,
  issueController.updateStatus
);

router.post(
  '/:id/notes',
  authorize(ROLES.TECHNICIAN, ROLES.ADMIN),
  workNoteValidator,
  validateRequest,
  issueController.addWorkNote
);

router.post(
  '/:id/reopen',
  authorize(ROLES.STUDENT, ROLES.ADMIN),
  reopenIssueValidator,
  validateRequest,
  issueController.reopenIssue
);

router.post(
  '/:id/feedback',
  authorize(ROLES.STUDENT),
  feedbackValidator,
  validateRequest,
  issueController.createFeedback
);

export default router;
