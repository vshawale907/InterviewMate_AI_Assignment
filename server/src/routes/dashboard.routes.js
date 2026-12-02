import express from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { getDashboardStatsController } from '../controllers/dashboard.controller.js';

const router = express.Router();
router.use(protect);

router.get('/stats', getDashboardStatsController);

export default router;
