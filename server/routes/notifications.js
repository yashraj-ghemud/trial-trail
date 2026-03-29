import express from 'express';
import { getNotifications, markAllAsRead, markAsRead, getUnreadCount } from '../controllers/notificationController.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(verifyToken);

router.get('/', getNotifications);
router.patch('/read-all', markAllAsRead);
router.patch('/:id/read', markAsRead);
router.get('/unread-count', getUnreadCount);

export default router;