import { body } from 'express-validator';

export const registerValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .toLowerCase(),

  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isString()
    .withMessage('Password must be a string')
    .matches(/^\d{8,128}$/)
    .withMessage('Password must contain only digits (8 to 128 digits)'),

  body('targetRole')
    .optional()
    .isString()
    .withMessage('Target role must be a string')
    .trim()
    .isLength({ max: 100 })
    .withMessage('Target role must not exceed 100 characters'),

  body('experienceLevel')
    .optional()
    .isString()
    .withMessage('Experience level must be a string')
    .trim()
    .isLength({ max: 50 })
    .withMessage('Experience level must not exceed 50 characters'),

  body('bio')
    .optional()
    .isString()
    .withMessage('Bio must be a string')
    .trim()
    .isLength({ max: 500 })
    .withMessage('Bio must not exceed 500 characters'),

  body('avatar')
    .optional({ values: 'falsy' })
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Avatar must be a valid http or https URL'),
];

export const loginValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .toLowerCase(),

  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isString()
    .withMessage('Password must be a string')
    .matches(/^\d{8,128}$/)
    .withMessage('Password must contain only digits (8 to 128 digits)'),
];
