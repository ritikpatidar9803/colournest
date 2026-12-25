import express from 'express';
import {
  getPublicSettings,
  updateSettings,
  subscribeNewsletter,
  submitContactForm,
} from '../controllers/settingsController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getPublicSettings);
router.put('/', protect, adminOnly, updateSettings);
router.post('/subscribe', subscribeNewsletter);
router.post('/contact', submitContactForm);

export default router;
