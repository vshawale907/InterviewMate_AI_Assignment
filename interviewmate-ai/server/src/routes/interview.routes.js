import { Router } from 'express';
import {
  createInterview,
  finishInterview,
  getInterviewById,
  getSession,
  startInterview,
  submitAnswer,
} from '../controllers/interview.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createInterviewValidator,
  interviewIdValidator,
  upsertAnswerValidator,
} from '../validators/interview.validator.js';

const router = Router();

router.use(protect);

router.post('/', createInterviewValidator, validate, createInterview);
router.get('/:id', interviewIdValidator, validate, getInterviewById);
router.post('/:id/start', interviewIdValidator, validate, startInterview);
router.put('/:id/answers', upsertAnswerValidator, validate, submitAnswer);
router.get('/:id/session', interviewIdValidator, validate, getSession);
router.post('/:id/finish', interviewIdValidator, validate, finishInterview);

export default router;
