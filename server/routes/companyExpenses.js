import express from 'express';
import { 
  getCompanyExpenses, 
  getExpenseDetails, 
  bulkUpdateExpenses, 
  exportExpenses 
} from '../controllers/companyExpensesController.js';
import { verifyToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication and admin/manager role
router.use(verifyToken);
router.use(requireRole(['ADMIN', 'MANAGER']));

// GET /api/company-expenses - Get all company expenses with filtering
router.get('/', getCompanyExpenses);

// GET /api/company-expenses/:id - Get expense details with audit trail
router.get('/:id', getExpenseDetails);

// PATCH /api/company-expenses/bulk-update - Bulk update expenses
router.patch('/bulk-update', bulkUpdateExpenses);

// GET /api/company-expenses/export - Export expenses data
router.get('/export', exportExpenses);

export default router;