# ColourNest.in REST API Documentation

Base URL: `/api`

## Authentication (`/api/auth`)
- `POST /api/auth/register` — Register customer (`name`, `email`, `password`, optional `phone`)
- `POST /api/auth/login` — Login & receive JWT token
- `GET /api/auth/me` — Get current user profile *(Protected)*
- `PUT /api/auth/profile` — Update name/phone *(Protected)*
- `POST /api/auth/forgot-password` — Request password reset email
- `POST /api/auth/reset-password/:token` — Reset password using token

## Products (`/api/products`)
- `GET /api/products` — List published products (`search`, `ageGroup`, `category`, `minPrice`, `maxPrice`, `sort`, `featured`, `bestseller`, `page`, `limit`)
- `GET /api/products/:slug` — Get single product details by slug
- `GET /api/products/admin/all` — List all products including drafts *(Admin)*
- `POST /api/products` — Create product (`multipart/form-data`: `coverImage`, `previewImages`, `pdfFile`) *(Admin)*
- `PUT /api/products/:id` — Update product *(Admin)*
- `DELETE /api/products/:id` — Delete product and private PDF *(Admin)*

## Payments & Razorpay (`/api/payments`)
- `POST /api/payments/create-order` — Validates product prices & coupon on backend, creates `Order` and Razorpay order
- `POST /api/payments/verify` — Verifies Razorpay HMAC-SHA256 signature, marks order paid, creates `Download` entitlements, sends confirmation email
- `POST /api/payments/webhook` — Raw-body Razorpay webhook handler (`x-razorpay-signature`)

## Orders (`/api/orders`)
- `GET /api/orders/my-orders` — List logged-in customer's orders *(Protected)*
- `GET /api/orders/:id` — Get order details and fresh 15-min signed download tokens for paid items
- `GET /api/orders/admin/all` — Search & filter all orders (`search`, `status`, `startDate`, `endDate`) *(Admin)*
- `POST /api/orders/:id/refund` — Process Razorpay refund *(Admin)*

## Secure Digital Downloads (`/api/downloads`)
- `GET /api/downloads/my-downloads` — List purchased e-books with download counts & fresh tokens *(Protected)*
- `GET /api/downloads/file?token=...` — Verifies signed token & paid order, increments `downloadCount`, streams private PDF or redirects to presigned S3/Cloudinary URL

## Coupons (`/api/coupons`)
- `POST /api/coupons/validate` — Validate coupon code against subtotal
- `GET /api/coupons` — List all coupons *(Admin)*
- `POST /api/coupons` — Create coupon *(Admin)*
- `PUT /api/coupons/:id` — Update/toggle coupon *(Admin)*
- `DELETE /api/coupons/:id` — Delete coupon *(Admin)*

## Admin Analytics & Customers (`/api/admin`)
- `GET /api/admin/dashboard` — Revenue, today's stats, 6-month revenue chart, bestsellers, recent orders *(Admin)*
- `GET /api/admin/customers` — Registered customers with order count & total spending *(Admin)*

## Website Settings & SEO (`/api/settings`, `/sitemap.xml`, `/robots.txt`)
- `GET /api/settings` — Public site settings (announcement, hero copy, testimonials, FAQs, contact, social links)
- `PUT /api/settings` — Update site settings *(Admin)*
- `POST /api/settings/subscribe` — Newsletter signup
- `POST /api/settings/contact` — Contact form submission
- `GET /sitemap.xml` — Dynamic XML sitemap
- `GET /robots.txt` — Robots directives
