import express from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { getAnalyticsOverviewController } from '../controllers/analytics.controller.js';

const router = express.Router();
router.use(protect);

router.get('/overview', getAnalyticsOverviewController);

export default router;
