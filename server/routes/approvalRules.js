import express from 'express';
import { 
  getApprovalRules, 
  createApprovalRule, 
  updateApprovalRule, 
  deleteApprovalRule, 
  toggleRuleActivation,
  testApprovalRule 
} from '../controllers/approvalRulesController.js';
import { verifyToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication and admin role
router.use(verifyToken);
router.use(requireRole(['ADMIN']));

// GET /api/approval-rules - Get all approval rules
router.get('/', getApprovalRules);

// POST /api/approval-rules - Create new approval rule
router.post('/', createApprovalRule);

// PUT /api/approval-rules/:id - Update approval rule
router.put('/:id', updateApprovalRule);

// DELETE /api/approval-rules/:id - Delete approval rule
router.delete('/:id', deleteApprovalRule);

// PATCH /api/approval-rules/:id/toggle - Toggle rule activation
router.patch('/:id/toggle', toggleRuleActivation);

// POST /api/approval-rules/:id/test - Test approval rule
router.post('/:id/test', testApprovalRule);

export default router;