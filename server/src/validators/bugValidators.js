const { body, param } = require('express-validator');
const { BUG_STATUSES, BUG_PRIORITIES, BUG_SEVERITIES } = require('../models/Bug');

const createBugValidator = [
  body('title')
    .trim()
    .notEmpty().withMessage('Bug title is required')
    .isLength({ min: 3, max: 180 }).withMessage('Bug title must be between 3 and 180 characters'),
  body('description')
    .trim()
    .notEmpty().withMessage('Description is required')
    .isLength({ max: 5000 }).withMessage('Description cannot exceed 5000 characters'),
  body('project')
    .notEmpty().withMessage('Project is required')
    .isMongoId().withMessage('Invalid project ID'),
  body('priority')
    .optional()
    .isIn(BUG_PRIORITIES).withMessage(`Priority must be one of: ${BUG_PRIORITIES.join(', ')}`),
  body('severity')
    .optional()
    .isIn(BUG_SEVERITIES).withMessage(`Severity must be one of: ${BUG_SEVERITIES.join(', ')}`),
  body('status')
    .optional()
    .isIn(BUG_STATUSES).withMessage(`Status must be one of: ${BUG_STATUSES.join(', ')}`),
  body('assignee')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId().withMessage('Invalid assignee ID'),
  body('stepsToReproduce')
    .optional()
    .trim()
    .isLength({ max: 3000 }).withMessage('Steps to reproduce cannot exceed 3000 characters'),
  body('expectedBehavior')
    .optional()
    .trim()
    .isLength({ max: 1500 }).withMessage('Expected behavior cannot exceed 1500 characters'),
  body('actualBehavior')
    .optional()
    .trim()
    .isLength({ max: 1500 }).withMessage('Actual behavior cannot exceed 1500 characters'),
  body('environment')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Environment cannot exceed 200 characters'),
  body('labels')
    .optional()
    .isArray({ max: 10 }).withMessage('Labels must be an array of up to 10 tags'),
  body('labels.*')
    .optional()
    .trim()
    .isLength({ min: 1, max: 30 }).withMessage('Each label must be 1-30 characters'),
  body('dueDate')
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601().withMessage('Due date must be a valid ISO date'),
];

const updateBugValidator = [
  param('id').isMongoId().withMessage('Invalid bug ID'),
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 180 }).withMessage('Bug title must be between 3 and 180 characters'),
  body('description')
    .optional()
    .trim()
    .notEmpty().withMessage('Description cannot be empty')
    .isLength({ max: 5000 }).withMessage('Description cannot exceed 5000 characters'),
  body('priority')
    .optional()
    .isIn(BUG_PRIORITIES).withMessage(`Priority must be one of: ${BUG_PRIORITIES.join(', ')}`),
  body('severity')
    .optional()
    .isIn(BUG_SEVERITIES).withMessage(`Severity must be one of: ${BUG_SEVERITIES.join(', ')}`),
  body('status')
    .optional()
    .isIn(BUG_STATUSES).withMessage(`Status must be one of: ${BUG_STATUSES.join(', ')}`),
  body('assignee')
    .optional({ nullable: true })
    .custom((val) => {
      if (val === null || val === '') return true;
      return /^[0-9a-fA-F]{24}$/.test(val);
    })
    .withMessage('Invalid assignee ID'),
  body('stepsToReproduce')
    .optional()
    .trim()
    .isLength({ max: 3000 }).withMessage('Steps to reproduce cannot exceed 3000 characters'),
  body('expectedBehavior')
    .optional()
    .trim()
    .isLength({ max: 1500 }).withMessage('Expected behavior cannot exceed 1500 characters'),
  body('actualBehavior')
    .optional()
    .trim()
    .isLength({ max: 1500 }).withMessage('Actual behavior cannot exceed 1500 characters'),
  body('environment')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Environment cannot exceed 200 characters'),
  body('labels')
    .optional()
    .isArray({ max: 10 }).withMessage('Labels must be an array of up to 10 tags'),
  body('dueDate')
    .optional({ nullable: true })
    .custom((val) => {
      if (val === null || val === '') return true;
      return !Number.isNaN(Date.parse(val));
    })
    .withMessage('Due date must be a valid date'),
];

const assignBugValidator = [
  param('id').isMongoId().withMessage('Invalid bug ID'),
  body('assignee')
    .optional({ nullable: true })
    .custom((val) => {
      if (val === null || val === '') return true;
      return /^[0-9a-fA-F]{24}$/.test(val);
    })
    .withMessage('Invalid assignee ID'),
];

const statusValidator = [
  param('id').isMongoId().withMessage('Invalid bug ID'),
  body('status')
    .notEmpty().withMessage('Status is required')
    .isIn(BUG_STATUSES).withMessage(`Status must be one of: ${BUG_STATUSES.join(', ')}`),
];

const bugIdValidator = [param('id').isMongoId().withMessage('Invalid bug ID')];

const commentValidator = [
  param('id').isMongoId().withMessage('Invalid bug ID'),
  body('body')
    .trim()
    .notEmpty().withMessage('Comment text is required')
    .isLength({ max: 2000 }).withMessage('Comment cannot exceed 2000 characters'),
];

const deleteCommentValidator = [
  param('id').isMongoId().withMessage('Invalid bug ID'),
  param('commentId').isMongoId().withMessage('Invalid comment ID'),
];

module.exports = {
  createBugValidator,
  updateBugValidator,
  assignBugValidator,
  statusValidator,
  bugIdValidator,
  commentValidator,
  deleteCommentValidator,
};
