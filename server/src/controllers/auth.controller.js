import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { formatUserResponse, loginUser, registerUser } from '../services/auth.service.js';

export const register = asyncHandler(async (req, res) => {
  const result = await registerUser(req.body);
  return sendSuccess(res, 201, 'User registered successfully', result);
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body);
  return sendSuccess(res, 200, 'Login successful', result);
});

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Current user fetched successfully', {
    user: formatUserResponse(req.user),
  });
});
