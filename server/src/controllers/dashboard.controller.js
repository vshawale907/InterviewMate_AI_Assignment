import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getDashboardStats } from '../services/dashboard.service.js';

export const getDashboardStatsController = asyncHandler(async (req, res) => {
  const stats = await getDashboardStats(req.user._id);
  sendSuccess(res, 200, 'Dashboard stats fetched', stats);
});
