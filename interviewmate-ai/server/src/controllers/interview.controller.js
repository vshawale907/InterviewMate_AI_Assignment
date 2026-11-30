import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  createInterviewSession,
  finishInterviewSession,
  getInterviewById as fetchInterviewById,
  getInterviewSession,
  startInterviewSession,
  upsertInterviewAnswer,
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
