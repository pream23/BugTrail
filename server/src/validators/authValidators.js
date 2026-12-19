const { body, param } = require('express-validator');

const registerValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6, max: 128 }).withMessage('Password must be at least 6 characters'),
  body('role')
    .optional()
    .isIn(['admin', 'tester', 'developer']).withMessage('Role must be admin, tester, or developer'),
  body('jobTitle')
    .optional()
    .trim()
    .isLength({ max: 80 }).withMessage('Job title cannot exceed 80 characters'),
];

const loginValidator = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required'),
];

const updateUserValidator = [
  param('id').isMongoId().withMessage('Invalid user ID'),
  body('role')
    .optional()
    .isIn(['admin', 'tester', 'developer']).withMessage('Role must be admin, tester, or developer'),
  body('isActive')
    .optional()
    .isBoolean().withMessage('isActive must be a boolean'),
  body('jobTitle')
    .optional()
    .trim()
    .isLength({ max: 80 }).withMessage('Job title cannot exceed 80 characters'),
];

module.exports = { registerValidator, loginValidator, updateUserValidator };
