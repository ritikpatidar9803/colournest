import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Coupon from '../models/Coupon.js';
import Download from '../models/Download.js';
import { computeCouponDiscount } from './couponController.js';
import { createSignedDownloadToken, createOrderAccessToken } from '../config/storage.js';
import { sendOrderConfirmationEmail } from '../utils/emailService.js';
import {
  createRazorpayOrder,
  verifyRazorpaySignature,
  verifyWebhookSignature,
  isRazorpayConfigured,
} from '../utils/razorpayService.js';

export const finalizePaidOrder = async (order, { paymentId, signature }) => {
  if (order.paymentStatus === 'paid') {
    return { order, newlyCreatedUser: null, generatedPassword: null }; // Prevent duplicate processing
  }

  let newlyCreatedUser = null;
  let generatedPassword = null;

  // Auto-generate or link customer account for guest orders
  if (!order.user && order.customerEmail) {
    const email = order.customerEmail.toLowerCase().trim();
    let customerUser = await User.findOne({ email });
    if (!customerUser) {
      generatedPassword = `CN-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      customerUser = await User.create({
        name: order.customerName || email.split('@')[0],
        email,
        phone: order.customerPhone || '',
        password: generatedPassword,
        role: 'customer',
      });
      newlyCreatedUser = customerUser;
    } else if (!customerUser.phone && order.customerPhone) {
      customerUser.phone = order.customerPhone;
      await customerUser.save({ validateBeforeSave: false });
    }
    order.user = customerUser._id;
  }

  order.paymentStatus = 'paid';
  order.orderStatus = 'completed';
  order.razorpayPaymentId = paymentId;
  order.razorpaySignature = signature || order.razorpaySignature;
  order.paidAt = new Date();
  await order.save();

  // Increment product salesCount and create Download entitlements
  const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';
  const downloadLinks = [];

  const effectiveEmail = order.customerEmail || `guest-${order.orderNumber.toLowerCase()}@colournest.in`;

  for (const item of order.products) {
    const dbProd = await Product.findByIdAndUpdate(
      item.product,
      { $inc: { salesCount: item.quantity || 1 } },
      { new: true }
    );

    const targets = [];
    if (dbProd?.pdfFile?.storageKey) {
      targets.push({ product: item.product, title: item.title, slug: item.slug });
    }
    if (item.comboItems?.length) {
      for (const ci of item.comboItems) {
        targets.push({ product: ci.product, title: ci.title, slug: ci.slug });
      }
    }
    if (targets.length === 0) {
      targets.push({ product: item.product, title: item.title, slug: item.slug });
    }

    for (const target of targets) {
      await Download.findOneAndUpdate(
        { order: order._id, product: target.product },
        {
          $setOnInsert: {
            user: order.user || null,
            customerEmail: effectiveEmail,
            product: target.product,
            order: order._id,
            downloadCount: 0,
          },
        },
        { upsert: true, new: true }
      );

      const token = createSignedDownloadToken({
        orderId: order._id,
        productId: target.product,
        userId: order.user,
        email: effectiveEmail,
        expiresInSec: 900,
      });

      const safeSlug = (target.slug || 'colournest-ebook').replace(/[^a-zA-Z0-9._-]+/g, '-');
      downloadLinks.push({
        productId: target.product,
        title: target.title,
        downloadUrl: `${backendUrl}/api/downloads/pdf/${encodeURIComponent(safeSlug)}.pdf?token=${encodeURIComponent(token)}`,
      });
    }
  }

  if (order.couponCode) {
    await Coupon.findOneAndUpdate({ code: order.couponCode }, { $inc: { usedCount: 1 } });
  }

  if (!order.emailSent && order.customerEmail) {
    try {
      await sendOrderConfirmationEmail({ order, downloadLinks, generatedPassword });
      order.emailSent = true;
      await order.save();
    } catch (err) {
      console.error('Order confirmation email failed:', err.message);
    }
  }

  return { order, newlyCreatedUser, generatedPassword };
};

export const createCheckoutOrder = async (req, res, next) => {
  try {
    const { items, customerName, customerEmail, customerPhone, billingCity, billingState, couponCode } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Your cart is empty' });
    }

    const resolvedName = (customerName || req.user?.name || '').trim();
    const resolvedEmail = (customerEmail || req.user?.email || '').toLowerCase().trim();
    const resolvedPhone = (customerPhone || req.user?.phone || '').trim();

    if (!resolvedName || !resolvedEmail || !resolvedPhone) {
      return res.status(400).json({
        success: false,
        message: 'Full name, email address, and mobile number are required',
      });
    }

    const productIds = items.map((i) => i.productId || i._id);
    const dbProducts = await Product.find({ _id: { $in: productIds }, published: true }).populate(
      'comboProducts',
      'title slug coverImage'
    );

    if (dbProducts.length === 0) {
      return res.status(400).json({ success: false, message: 'No valid published products found in cart' });
    }

    const productMap = new Map(dbProducts.map((p) => [String(p._id), p]));
    const orderProducts = [];
    let subtotal = 0;

    for (const item of items) {
      const pid = String(item.productId || item._id);
      const dbProd = productMap.get(pid);
      if (!dbProd) continue;
      const qty = Math.max(1, Number(item.quantity) || 1);
      const effectivePrice = dbProd.effectivePrice;
      subtotal += effectivePrice * qty;

      orderProducts.push({
        product: dbProd._id,
        title: dbProd.title,
        slug: dbProd.slug,
        coverImage: dbProd.coverImage,
        price: dbProd.price,
        discountPrice: dbProd.discountPrice,
        effectivePrice,
        quantity: qty,
        comboItems:
          dbProd.isCombo && dbProd.comboProducts?.length
            ? dbProd.comboProducts.map((cp) => ({
                product: cp._id,
                title: cp.title,
                slug: cp.slug,
                coverImage: cp.coverImage,
              }))
            : [],
      });
    }

    if (orderProducts.length === 0) {
      return res.status(400).json({ success: false, message: 'Unable to validate cart items' });
    }

    let discountAmount = 0;
    let appliedCoupon = null;
    if (couponCode) {
      const couponRes = await computeCouponDiscount(couponCode, subtotal);
      if (!couponRes.valid) {
        return res.status(400).json({ success: false, message: couponRes.message });
      }
      discountAmount = couponRes.discountAmount;
      appliedCoupon = couponRes.coupon.code;
    }

    const totalAmount = Math.max(1, subtotal - discountAmount);

    // Create preliminary Order in DB
    const order = await Order.create({
      user: req.user?._id || null,
      customerName: resolvedName,
      customerEmail: resolvedEmail,
      customerPhone: resolvedPhone,
      billingCity: billingCity || '',
      billingState: billingState || '',
      products: orderProducts,
      subtotal,
      discountAmount,
      couponCode: appliedCoupon,
      totalAmount,
      currency: 'INR',
      paymentStatus: 'pending',
      orderStatus: 'created',
    });

    // Create Razorpay order
    const rzpOrder = await createRazorpayOrder({
      amountInRupees: totalAmount,
      receipt: order.orderNumber,
      notes: {
        orderId: String(order._id),
        customerEmail: order.customerEmail,
      },
    });

    order.razorpayOrderId = rzpOrder.id;
    await order.save();

    res.status(201).json({
      success: true,
      orderId: order._id,
      orderNumber: order.orderNumber,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: isRazorpayConfigured() ? process.env.RAZORPAY_KEY_ID : 'rzp_test_demo_mode',
      isDemoMode: Boolean(rzpOrder.isDemoMode),
    });
  } catch (error) {
    next(error);
  }
};

export const verifyPayment = async (req, res, next) => {
  try {
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature, isDemoConfirm } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (order.paymentStatus === 'paid') {
      return res.json({
        success: true,
        message: 'Payment already verified',
        orderId: order._id,
        orderNumber: order.orderNumber,
        orderAccessToken: createOrderAccessToken(order._id),
      });
    }

    let paymentId = razorpay_payment_id;
    let signature = razorpay_signature;
    const rzpOrderId = razorpay_order_id || order.razorpayOrderId;

    // In local/demo mode when Razorpay keys are not configured (blocked in production unless explicitly allowed)
    const allowDemo = process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEMO_PAYMENTS === 'true';
    if (!isRazorpayConfigured() && allowDemo && isDemoConfirm && rzpOrderId?.startsWith('order_demo_')) {
      paymentId = paymentId || `pay_demo_${crypto.randomBytes(6).toString('hex')}`;
      const demoSecret = process.env.JWT_SECRET;
      signature = crypto.createHmac('sha256', demoSecret).update(`${rzpOrderId}|${paymentId}`).digest('hex');
    }

    if (rzpOrderId !== order.razorpayOrderId) {
      return res.status(400).json({ success: false, message: 'Order ID mismatch' });
    }

    const isValid = verifyRazorpaySignature({
      razorpayOrderId: rzpOrderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: signature,
    });

    if (!isValid) {
      order.paymentStatus = 'failed';
      await order.save();
      return res.status(400).json({ success: false, message: 'Payment signature verification failed' });
    }

    const { newlyCreatedUser } = await finalizePaidOrder(order, { paymentId, signature });

    let authToken = null;
    let userPayload = null;
    if (newlyCreatedUser) {
      authToken = jwt.sign({ id: newlyCreatedUser._id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE || '7d',
      });
      userPayload = {
        _id: newlyCreatedUser._id,
        name: newlyCreatedUser.name,
        email: newlyCreatedUser.email,
        phone: newlyCreatedUser.phone,
        role: newlyCreatedUser.role,
        createdAt: newlyCreatedUser.createdAt,
      };
    }

    res.json({
      success: true,
      message: 'Payment verified and e-books unlocked!',
      orderId: order._id,
      orderNumber: order.orderNumber,
      orderAccessToken: createOrderAccessToken(order._id),
      ...(authToken && { authToken, user: userPayload }),
    });
  } catch (error) {
    next(error);
  }
};

export const razorpayWebhook = async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = req.body; // express.raw buffer

    if (!verifyWebhookSignature(rawBody, signature)) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
    }

    const event = JSON.parse(rawBody.toString('utf8'));
    const paymentEntity = event?.payload?.payment?.entity;

    if (event.event === 'payment.captured' || event.event === 'order.paid') {
      const rzpOrderId = paymentEntity?.order_id;
      const paymentId = paymentEntity?.id;
      if (rzpOrderId) {
        const order = await Order.findOne({ razorpayOrderId: rzpOrderId });
        if (order && order.paymentStatus !== 'paid') {
          await finalizePaidOrder(order, { paymentId, signature: 'webhook_verified' });
        }
      }
    } else if (event.event === 'payment.failed') {
      const rzpOrderId = paymentEntity?.order_id;
      if (rzpOrderId) {
        await Order.findOneAndUpdate(
          { razorpayOrderId: rzpOrderId, paymentStatus: 'pending' },
          { paymentStatus: 'failed' }
        );
      }
    }

    res.json({ status: 'ok' });
  } catch (error) {
    console.error('Webhook processing error:', error.message);
    res.status(500).json({ status: 'error' });
  }
};
