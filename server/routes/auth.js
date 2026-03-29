import express from 'express';
import { signup, login, getCurrentUser } from '../controllers/authController.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();

// Public routes (no auth middleware)
router.post('/signup', signup);
router.post('/login', login);

// Protected routes
router.get('/me', verifyToken, getCurrentUser);

export default router;