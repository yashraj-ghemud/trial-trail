import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import 'express-async-errors';
import authRoutes from '../routes/auth.js';
import notificationRoutes from '../routes/notifications.js';
import userRoutes from '../routes/users.js';
import expenseRoutes from '../routes/expenses.js';
import currencyRoutes from '../routes/currency.js';
import approvalRoutes from '../routes/approvals.js';
import analyticsRoutes from '../routes/analytics.js';
import companyExpensesRoutes from '../routes/companyExpenses.js';
import approvalRulesRoutes from '../routes/approvalRules.js';
import reportsRoutes from '../routes/reports.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Health check route
app.get('/api/health', (req, res) => {
  res.json({ 
    status: "ok", 
    message: "Rembish API running",
    timestamp: new Date().toISOString()
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/currency', currencyRoutes);
app.use('/api/approvals', approvalRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/company-expenses', companyExpensesRoutes);
app.use('/api/approval-rules', approvalRulesRoutes);
app.use('/api/reports', reportsRoutes);

app.listen(PORT, () => {
  console.log(`🚀 Rembish server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
});