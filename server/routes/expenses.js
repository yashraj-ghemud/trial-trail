import express from 'express';
import { 
  createExpense, 
  getMyExpenses, 
  getExpense 
} from '../controllers/expensesController.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(verifyToken);

// POST /api/expenses - Create new expense
router.post('/', createExpense);

// GET /api/expenses/mine - Get current user's expenses
router.get('/mine', getMyExpenses);

// GET /api/expenses/:id - Get single expense
router.get('/:id', getExpense);

export default router;