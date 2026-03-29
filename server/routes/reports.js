import express from 'express';
import { 
  getReportTemplates, 
  generateCustomReport, 
  getScheduledReports, 
  createScheduledReport 
} from '../controllers/reportsController.js';
import { verifyToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication and admin/manager role
router.use(verifyToken);
router.use(requireRole(['ADMIN', 'MANAGER']));

// GET /api/reports/templates - Get available report templates
router.get('/templates', getReportTemplates);

// POST /api/reports/generate - Generate custom report
router.post('/generate', generateCustomReport);

// GET /api/reports/scheduled - Get scheduled reports
router.get('/scheduled', getScheduledReports);

// POST /api/reports/scheduled - Create scheduled report
router.post('/scheduled', createScheduledReport);

export default router;