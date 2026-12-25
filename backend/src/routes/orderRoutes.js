import express from 'express';
import { getMyOrders, getOrderById, getAllOrders, refundOrder } from '../controllers/orderController.js';
import { protect, optionalAuth, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/my-orders', protect, getMyOrders);
router.get('/admin/all', protect, adminOnly, getAllOrders);
router.post('/:id/refund', protect, adminOnly, refundOrder);
router.get('/:id', optionalAuth, getOrderById);

export default router;
