const { body, param } = require('express-validator');

const createProjectValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('Project name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Project name must be between 2 and 100 characters'),
  body('key')
    .trim()
    .notEmpty().withMessage('Project key is required')
    .toUpperCase()
    .matches(/^[A-Z][A-Z0-9]{1,9}$/)
    .withMessage('Project key must be 2-10 uppercase letters/numbers starting with a letter'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('Description cannot exceed 1000 characters'),
  body('color')
    .optional()
    .matches(/^#[0-9a-fA-F]{6}$/).withMessage('Color must be a valid hex code'),
  body('members')
    .optional()
    .isArray().withMessage('Members must be an array of user IDs'),
  body('members.*')
    .optional()
    .isMongoId().withMessage('Each member must be a valid user ID'),
];

const updateProjectValidator = [
  param('id').isMongoId().withMessage('Invalid project ID'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Project name must be between 2 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('Description cannot exceed 1000 characters'),
  body('status')
    .optional()
    .isIn(['active', 'archived']).withMessage('Status must be active or archived'),
  body('color')
    .optional()
    .matches(/^#[0-9a-fA-F]{6}$/).withMessage('Color must be a valid hex code'),
  body('members')
    .optional()
    .isArray().withMessage('Members must be an array of user IDs'),
  body('members.*')
    .optional()
    .isMongoId().withMessage('Each member must be a valid user ID'),
];

const projectIdValidator = [
  param('id').isMongoId().withMessage('Invalid project ID'),
];

module.exports = { createProjectValidator, updateProjectValidator, projectIdValidator };
