import { body, param } from 'express-validator';
import {
  INTERVIEW_CATEGORIES,
  INTERVIEW_DIFFICULTIES,
} from '../models/Interview.js';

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
