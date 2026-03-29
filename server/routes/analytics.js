import express from 'express';
import { 
  getDashboardAnalytics, 
  getExpenseAnalytics 
} from '../controllers/analyticsController.js';
import { verifyToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication and admin role
router.use(verifyToken);
router.use(requireRole(['ADMIN']));

// GET /api/analytics/dashboard - Get comprehensive dashboard analytics
router.get('/dashboard', getDashboardAnalytics);

// GET /api/analytics/expenses - Get detailed expense analytics
router.get('/expenses', getExpenseAnalytics);

export default router;