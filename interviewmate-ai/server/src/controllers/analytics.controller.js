import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getAnalyticsOverview } from '../services/analytics.service.js';

export const getAnalyticsOverviewController = asyncHandler(async (req, res) => {
  const data = await getAnalyticsOverview(req.user._id);
  sendSuccess(res, 200, 'Analytics overview fetched', data);
});
