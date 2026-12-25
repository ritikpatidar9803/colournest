# ColourNest.in – Kids Digital Colouring E-Book Store

A complete, production-ready MERN stack digital e-commerce platform for **ColourNest.in**, selling affordable printable PDF colouring books, tracing worksheets, and educational activity packs for children aged 2–6 across India.

## Tech Stack

- **Frontend:** React.js (Vite), Tailwind CSS, React Router, Framer Motion, Lucide React, Axios
- **Backend:** Node.js, Express.js, MongoDB + Mongoose, JWT, bcryptjs, Helmet, Express Rate Limit, Multer, PDFKit, Nodemailer
- **Payments:** Razorpay (INR, backend HMAC-SHA256 signature verification, webhook handler, refund API, plus local Test/Sandbox mode when placeholder keys are used)
- **Digital Storage:** Private local storage (default), AWS S3 / Cloudflare R2, or Cloudinary authenticated raw storage with short-lived HMAC-signed download tokens

## Project Structure

```
colournest/
├── backend/
│   ├── src/
│   │   ├── config/          # MongoDB & Private PDF Storage (local / S3 / Cloudinary)
│   │   ├── controllers/     # Auth, Products, Payments, Orders, Downloads, Coupons, Admin, Settings
│   │   ├── middleware/      # JWT auth, RBAC, rate limiting, multer uploads, error handler
│   │   ├── models/          # User, Product, Order, Coupon, Download, Settings, Subscriber
│   │   ├── routes/          # Modular Express routers
│   │   ├── seed/            # Database seeder (8 e-books + real PDFs + SVG covers + coupons)
│   │   ├── utils/           # Razorpay service, branded email templates, PDF generator
│   │   └── server.js        # Express entry point
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/      # Navbar, Footer, ProductCard, HeroIllustration, ProtectedRoute, Toast
│   │   ├── context/         # AuthContext, CartContext, SettingsContext
│   │   ├── layouts/         # MainLayout & AdminLayout
│   │   ├── pages/           # Storefront, Shop, Product Details, Cart, Checkout, Account, Legal, Admin/*
│   │   ├── services/        # Axios instance & asset URL helpers
│   │   └── utils/           # Dynamic SEO meta tags, JSON-LD Schema.org, GA4 & Meta Pixel hooks
│   ├── vercel.json
│   └── .env.example
├── API_DOCS.md
└── README.md
```

## Local Installation & Setup

### 1. Prerequisites
- Node.js v18+
- MongoDB (local MongoDB Server or MongoDB Atlas URI)

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm run dev
```
The API runs on `http://localhost:5000`.

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
The storefront runs on `http://localhost:5173`.

## Default Seeded Accounts & Coupons

- **Admin Account (`/admin`):** `admin@colournest.in` / `Admin@ColourNest2026`
- **Sample Customer (`/account`):** `priya@example.com` / `Parent@123`
- **Sample Coupons:** `WELCOME20` (20% off min ₹99), `NEST50` (₹50 off min ₹199), `KIDS15` (15% off)

> **Security Note:** Change the admin password and JWT/download secrets in `.env` before deploying to production.

## Production Deployment Guide

### 1. Database (MongoDB Atlas)
1. Create a cluster on MongoDB Atlas and whitelist your backend host IPs.
2. Copy the connection string into `MONGODB_URI` in your backend environment variables.

### 2. Private PDF Storage (AWS S3 / R2 or Cloudinary)
- Set `STORAGE_PROVIDER=s3` with `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, and `AWS_S3_BUCKET` (keep the bucket **private**—ColourNest generates 5-minute presigned download URLs after verifying payment).
- Or set `STORAGE_PROVIDER=cloudinary` with your Cloudinary credentials.

### 3. Backend (Render)
1. Create a new **Web Service** on Render pointing to `backend/`.
2. Build command: `npm install`
3. Start command: `npm start`
4. Set all environment variables from `backend/.env.example` (including `FRONTEND_URL=https://colournest.in`, `BACKEND_URL=https://api.colournest.in`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and SMTP credentials).
5. In your Razorpay Dashboard, add the webhook URL: `https://api.colournest.in/api/payments/webhook` for `payment.captured`, `order.paid`, and `payment.failed`.

### 4. Frontend (Vercel)
1. Import the `frontend/` directory into Vercel.
2. Framework Preset: **Vite** (`npm run build`, output `dist`).
3. Add environment variable: `VITE_API_URL=https://api.colournest.in` (plus optional `VITE_GA_MEASUREMENT_ID` and `VITE_META_PIXEL_ID`).
4. `frontend/vercel.json` handles SPA client-side routing automatically.
