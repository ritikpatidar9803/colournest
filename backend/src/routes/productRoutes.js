import express from 'express';
import {
  getProducts,
  getProductBySlug,
  getProductSamplePdf,
  getAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/productController.js';
import { getProductReviews, createProductReview, seedAllProductsReviews } from '../controllers/reviewController.js';
import { protect, optionalAuth, adminOnly } from '../middleware/auth.js';
import { uploadProductAssets } from '../middleware/upload.js';

const router = express.Router();

router.get('/', getProducts);
router.get('/admin/all', protect, adminOnly, getAdminProducts);
router.post('/admin/seed-reviews', protect, adminOnly, seedAllProductsReviews);
router.get('/:slug/sample', getProductSamplePdf);
router.get('/:slug/reviews', getProductReviews);
router.post('/:slug/reviews', optionalAuth, createProductReview);
router.get('/:slug', getProductBySlug);
router.post('/', protect, adminOnly, uploadProductAssets, createProduct);
router.put('/:id', protect, adminOnly, uploadProductAssets, updateProduct);
router.delete('/:id', protect, adminOnly, deleteProduct);

export default router;
