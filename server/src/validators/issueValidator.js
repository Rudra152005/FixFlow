import { body, param } from 'express-validator';
import {
  ALL_STATUSES,
  ISSUE_CATEGORIES,
  SEVERITY_LEVELS,
} from '../utils/constants.js';

export const mongoIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid ID format.'),
];

export const duplicateCheckValidator = [
  body('title')
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage('Title must be between 3 and 150 characters.'),
  body('category')
    .isIn(ISSUE_CATEGORIES)
    .withMessage('Please select a valid category.'),
  body('building')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Building name cannot exceed 100 characters.'),
];

export const createIssueValidator = [
  body('title')
    .trim()
    .isLength({ min: 5, max: 150 })
    .withMessage('Title must be between 5 and 150 characters.'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters.'),
  body('category')
    .isIn(ISSUE_CATEGORIES)
    .withMessage('Please select a valid category.'),
  body('building')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Campus building is required.'),
  body('location')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Room number or specific location is required.'),
  body('severity')
    .optional()
    .isIn(SEVERITY_LEVELS)
    .withMessage('Severity must be Low, Medium, High, or Critical.'),
];

export const updateIssueValidator = [
  param('id').isMongoId().withMessage('Invalid issue ID.'),
  body('title')
    .optional()
    .trim()
    .isLength({ min: 5, max: 150 })
    .withMessage('Title must be between 5 and 150 characters.'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters.'),
  body('category')
    .optional()
    .isIn(ISSUE_CATEGORIES)
    .withMessage('Invalid issue category.'),
  body('building')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Campus building must be between 2 and 100 characters.'),
  body('location')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Location must be between 1 and 100 characters.'),
  body('severity')
    .optional()
    .isIn(SEVERITY_LEVELS)
    .withMessage('Invalid severity level.'),
];

export const assignIssueValidator = [
  param('id').isMongoId().withMessage('Invalid issue ID.'),
  body('technicianId')
    .isMongoId()
    .withMessage('Valid technicianId is required.'),
  body('note')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Assignment note cannot exceed 500 characters.'),
];

export const updateStatusValidator = [
  param('id').isMongoId().withMessage('Invalid issue ID.'),
  body('status')
    .isIn(ALL_STATUSES)
    .withMessage('Invalid issue status.'),
  body('note')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Note cannot exceed 1000 characters.'),
];

export const workNoteValidator = [
  param('id').isMongoId().withMessage('Invalid issue ID.'),
  body('note')
    .trim()
    .isLength({ min: 2, max: 1000 })
    .withMessage('Work note must be between 2 and 1000 characters.'),
];

export const reopenIssueValidator = [
  param('id').isMongoId().withMessage('Invalid issue ID.'),
  body('reason')
    .trim()
    .isLength({ min: 5, max: 500 })
    .withMessage('Please provide a reopen reason (5 to 500 characters).'),
];

export const feedbackValidator = [
  param('id').isMongoId().withMessage('Invalid issue ID.'),
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be a whole number from 1 to 5.'),
  body('comment')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Comment cannot exceed 1000 characters.'),
];
