import express from 'express';
import { getDashboardStats, getCustomers } from '../controllers/adminController.js';
import { getAdminVisitors } from '../controllers/visitorController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, adminOnly);
router.get('/dashboard', getDashboardStats);
router.get('/customers', getCustomers);
router.get('/visitors', getAdminVisitors);

export default router;
