import express from 'express';
import { 
  getAllUsers, 
  createUser, 
  updateUserRole, 
  assignManager, 
  toggleUserActive, 
  deleteUser 
} from '../controllers/usersController.js';
import { verifyToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication and admin role
router.use(verifyToken);
router.use(requireRole(['ADMIN']));

// GET /api/users - Get all users with stats
router.get('/', getAllUsers);

// POST /api/users - Create new user
router.post('/', createUser);

// PATCH /api/users/:id/role - Update user role
router.patch('/:id/role', updateUserRole);

// PATCH /api/users/:id/manager - Assign manager
router.patch('/:id/manager', assignManager);

// PATCH /api/users/:id/toggle-active - Toggle user active status
router.patch('/:id/toggle-active', toggleUserActive);

// DELETE /api/users/:id - Delete user (soft delete)
router.delete('/:id', deleteUser);

export default router;