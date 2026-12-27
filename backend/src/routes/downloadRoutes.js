import express from 'express';
import { getMyDownloads, downloadProductPdf } from '../controllers/downloadController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/my-downloads', protect, getMyDownloads);
router.get('/file', downloadProductPdf);
router.get('/pdf/:filename', downloadProductPdf);

export default router;
