import express from 'express';
import { getExchangeRate } from '../controllers/expensesController.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(verifyToken);

router.get('/exchange-rate', getExchangeRate);

export default router;