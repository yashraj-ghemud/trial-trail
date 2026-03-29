import express from 'express';
import { getExchangeRateEndpoint } from '../controllers/expensesController.js';

const router = express.Router();

// Get exchange rate
router.get('/rate', getExchangeRateEndpoint);

export default router;