import { Router } from 'express';
import {
  getAnalyticsOverview,
  getAnalyticsTrends,
} from '../controllers/analyticsController.js';

const router = Router();

router.get('/overview', getAnalyticsOverview);
router.get('/trends', getAnalyticsTrends);

export default router;
