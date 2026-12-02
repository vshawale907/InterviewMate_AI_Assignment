import { Router } from 'express';
import {
  createInterview,
  evaluateInterview,
  finishInterview,
  getInterviewById,
  getInterviewReport,
  getSession,
  listInterviews,
  startInterview,
  submitAnswer,
} from '../controllers/interview.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createInterviewValidator,
  interviewIdValidator,
  listInterviewsValidator,
  upsertAnswerValidator,
} from '../validators/interview.validator.js';

const router = Router();

router.use(protect);

router.get('/', listInterviewsValidator, validate, listInterviews);
router.post('/', createInterviewValidator, validate, createInterview);
router.get('/:id', interviewIdValidator, validate, getInterviewById);
router.post('/:id/start', interviewIdValidator, validate, startInterview);
router.put('/:id/answers', upsertAnswerValidator, validate, submitAnswer);
router.get('/:id/session', interviewIdValidator, validate, getSession);
router.post('/:id/finish', interviewIdValidator, validate, finishInterview);
router.post('/:id/evaluate', interviewIdValidator, validate, evaluateInterview);
router.get('/:id/report', interviewIdValidator, validate, getInterviewReport);

export default router;
