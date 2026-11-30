import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  evaluateInterviewSession,
  getInterviewReport as fetchInterviewReport,
} from '../services/evaluation.service.js';
import {
  createInterviewSession,
  finishInterviewSession,
  getInterviewById as fetchInterviewById,
  getInterviewSession,
  startInterviewSession,
  upsertInterviewAnswer,
  getInterviewHistory,
} from '../services/interview.service.js';

export const createInterview = asyncHandler(async (req, res) => {
  const result = await createInterviewSession(req.user._id, req.body);
  return sendSuccess(res, 201, 'Interview created and questions generated successfully', result);
});

export const getInterviewById = asyncHandler(async (req, res) => {
  const result = await fetchInterviewById(req.params.id, req.user._id);
  return sendSuccess(res, 200, 'Interview fetched successfully', result);
});

export const startInterview = asyncHandler(async (req, res) => {
  const result = await startInterviewSession(req.params.id, req.user._id);
  return sendSuccess(res, 200, 'Interview session started', result);
});

export const submitAnswer = asyncHandler(async (req, res) => {
  const result = await upsertInterviewAnswer(req.params.id, req.user._id, req.body);
  return sendSuccess(res, 200, 'Answer saved successfully', result);
});

export const getSession = asyncHandler(async (req, res) => {
  const result = await getInterviewSession(req.params.id, req.user._id);
  return sendSuccess(res, 200, 'Interview session fetched successfully', result);
});

export const finishInterview = asyncHandler(async (req, res) => {
  const result = await finishInterviewSession(req.params.id, req.user._id);
  return sendSuccess(res, 200, 'Interview completed successfully', result);
});

export const evaluateInterview = asyncHandler(async (req, res) => {
  const result = await evaluateInterviewSession(req.params.id, req.user._id);
  const statusCode = result.inProgress ? 202 : 200;
  const message = result.inProgress
    ? 'Interview evaluation is currently in progress'
    : 'Interview evaluation report ready';
  return sendSuccess(res, statusCode, message, result);
});

export const getInterviewReport = asyncHandler(async (req, res) => {
  const result = await fetchInterviewReport(req.params.id, req.user._id);
  return sendSuccess(res, 200, 'Interview report fetched successfully', result);
});

export const listInterviews = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    category,
    difficulty,
    role,
    sortBy = 'date',
    sortOrder = 'desc',
  } = req.query;

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(Math.max(1, parseInt(limit, 10) || 10), 50);

  const result = await getInterviewHistory(req.user._id, {
    page: parsedPage,
    limit: parsedLimit,
    category,
    difficulty,
    role,
    sortBy,
    sortOrder,
  });
  return sendSuccess(res, 200, 'Interview history fetched successfully', result);
});
