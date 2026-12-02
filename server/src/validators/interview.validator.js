import { body, param, query } from 'express-validator';
import {
  INTERVIEW_CATEGORIES,
  INTERVIEW_DIFFICULTIES,
} from '../models/Interview.js';

export const listInterviewsValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be an integer greater than or equal to 1')
    .toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be an integer between 1 and 50')
    .toInt(),

  query('category')
    .optional({ values: 'falsy' })
    .trim()
    .isIn(INTERVIEW_CATEGORIES)
    .withMessage(`Category must be one of: ${INTERVIEW_CATEGORIES.join(', ')}`),

  query('difficulty')
    .optional({ values: 'falsy' })
    .trim()
    .isIn(INTERVIEW_DIFFICULTIES)
    .withMessage(`Difficulty must be one of: ${INTERVIEW_DIFFICULTIES.join(', ')}`),

  query('role')
    .optional()
    .isString()
    .withMessage('Role search must be a string')
    .trim()
    .isLength({ max: 100 })
    .withMessage('Role search must not exceed 100 characters'),

  query('sortBy')
    .optional()
    .isIn(['date', 'score'])
    .withMessage('sortBy must be either date or score'),

  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('sortOrder must be either asc or desc'),
];

export const createInterviewValidator = [
  body('jobRole')
    .trim()
    .notEmpty()
    .withMessage('Job role is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Job role must be between 2 and 100 characters'),

  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required')
    .isIn(INTERVIEW_CATEGORIES)
    .withMessage(`Category must be one of: ${INTERVIEW_CATEGORIES.join(', ')}`),

  body('difficulty')
    .trim()
    .notEmpty()
    .withMessage('Difficulty is required')
    .isIn(INTERVIEW_DIFFICULTIES)
    .withMessage(`Difficulty must be one of: ${INTERVIEW_DIFFICULTIES.join(', ')}`),

  body('totalQuestions')
    .notEmpty()
    .withMessage('Question count is required')
    .isInt({ min: 3, max: 20 })
    .withMessage('Question count must be an integer between 3 and 20')
    .toInt(),

  body('timePerQuestion')
    .optional()
    .isInt({ min: 30, max: 600 })
    .withMessage('Time per question must be between 30 and 600 seconds')
    .toInt(),
];

export const interviewIdValidator = [
  param('id').isMongoId().withMessage('Invalid interview ID'),
];

export const upsertAnswerValidator = [
  param('id').isMongoId().withMessage('Invalid interview ID'),

  body('questionId')
    .notEmpty()
    .withMessage('Question ID is required')
    .isMongoId()
    .withMessage('Invalid question ID'),

  body('skipped')
    .optional()
    .isBoolean()
    .withMessage('Skipped must be a boolean')
    .toBoolean(),

  body('answerText')
    .optional()
    .isString()
    .withMessage('Answer text must be a string')
    .isLength({ max: 10000 })
    .withMessage('Answer text must not exceed 10000 characters')
    .custom((value, { req }) => {
      const isSkipped = Boolean(req.body.skipped);
      if (!isSkipped && (!value || !String(value).trim())) {
        throw new Error('Answer text is required unless the question is skipped');
      }
      return true;
    }),

  body('timeTaken')
    .optional()
    .isInt({ min: 0, max: 3600 })
    .withMessage('Time taken must be an integer between 0 and 3600 seconds')
    .toInt(),
];
