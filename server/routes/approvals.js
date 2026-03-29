import express from 'express';
import { 
  getApprovalQueue, 
  processApproval, 
  getApprovalTimeline,
  triggerApprovalChain 
} from '../controllers/approvalsController.js';
import { verifyToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(verifyToken);

// GET /api/approvals/queue - Get approval queue for current user (manager/admin)
router.get('/queue', getApprovalQueue);

// POST /api/approvals/:id/process - Process approval action (approve/reject)
router.post('/:id/process', processApproval);

// GET /api/approvals/timeline/:expenseId - Get approval timeline for expense
router.get('/timeline/:expenseId', getApprovalTimeline);

// POST /api/approvals/trigger-chain - Trigger approval chain (internal use)
router.post('/trigger-chain', requireRole(['ADMIN']), triggerApprovalChain);

export default router;