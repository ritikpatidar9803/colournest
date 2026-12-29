import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { PUBLIC_UPLOAD_DIR } from './config/storage.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { sanitizeRequest } from './middleware/sanitize.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { razorpayWebhook } from './controllers/paymentController.js';
import { getSitemapXml } from './controllers/settingsController.js';

import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import downloadRoutes from './routes/downloadRoutes.js';
import couponRoutes from './routes/couponRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import visitorRoutes from './routes/visitorRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BUNDLED_UPLOAD_DIR = path.resolve(__dirname, '../../uploads');

const app = express();

// Trust Vercel / Render reverse proxy for accurate client IP in rate-limiters
app.set('trust proxy', 1);

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS
const allowedOrigins = [
  process.env.FRONTEND_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://colournest.in',
  'https://www.colournest.in',
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

// Razorpay Webhook MUST receive raw body before express.json()
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), razorpayWebhook);

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(sanitizeRequest);

// Rate limiting on API
app.use('/api', apiLimiter);

// Serve public cover & preview images (NEVER expose private storage/pdfs!)
app.use('/uploads', express.static(PUBLIC_UPLOAD_DIR, { maxAge: '7d' }));
if (PUBLIC_UPLOAD_DIR !== BUNDLED_UPLOAD_DIR) {
  app.use('/uploads', express.static(BUNDLED_UPLOAD_DIR, { maxAge: '7d' }));
}

// SEO routes
app.get('/sitemap.xml', getSitemapXml);
app.get('/robots.txt', (req, res) => {
  const baseUrl = process.env.FRONTEND_URL || 'https://colournest.in';
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`);
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'ColourNest API', timestamp: new Date().toISOString() });
});

const cachePublicGet = (req, res, next) => {
  if (req.method === 'GET' && !req.path.includes('/admin')) {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  }
  next();
};

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', cachePublicGet, productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/downloads', downloadRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/settings', cachePublicGet, settingsRoutes);
app.use('/api/visitors', visitorRoutes);

// Error handlers
app.use(notFound);
app.use(errorHandler);

export default app;
