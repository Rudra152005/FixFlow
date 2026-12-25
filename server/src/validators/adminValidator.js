import { body, param } from 'express-validator';
import { PRIORITY_LEVELS, ROLES } from '../utils/constants.js';

export const updateUserRoleValidator = [
  param('id').isMongoId().withMessage('Invalid user ID.'),
  body('role')
    .optional()
    .isIn(Object.values(ROLES))
    .withMessage('Role must be student, technician, or admin.'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean.'),
];

export const changePriorityValidator = [
  param('id').isMongoId().withMessage('Invalid issue ID.'),
  body('priority')
    .isIn(PRIORITY_LEVELS)
    .withMessage('Priority must be Low, Medium, High, or Critical.'),
  body('note')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Note cannot exceed 500 characters.'),
];
