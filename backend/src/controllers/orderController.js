import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { createSignedDownloadToken, verifyOrderAccessToken } from '../config/storage.js';
import { createRazorpayRefund } from '../utils/razorpayService.js';
import { escapeRegex } from '../middleware/sanitize.js';

export const expireStalePendingOrders = async () => {
  const fifteenMinsAgo = new Date(Date.now() - 15 * 60 * 1000);
  await Order.updateMany(
    { paymentStatus: 'pending', createdAt: { $lt: fifteenMinsAgo } },
    { $set: { paymentStatus: 'failed', orderStatus: 'cancelled' } }
  );
};

export const getMyOrders = async (req, res, next) => {
  try {
    await expireStalePendingOrders();
    const orders = await Order.find({
      $or: [{ user: req.user._id }, { customerEmail: req.user.email.toLowerCase() }],
    }).sort({ createdAt: -1 });
    res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
};

export const getOrderById = async (req, res, next) => {
  try {
    await expireStalePendingOrders();
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const isAdmin = req.user?.role === 'admin';
    const isOwner =
      req.user &&
      (String(order.user) === String(req.user._id) ||
        order.customerEmail.toLowerCase() === req.user.email.toLowerCase());
    const hasReceiptAccess = verifyOrderAccessToken(req.query.access, order._id);

    if (!isAdmin && !isOwner && !hasReceiptAccess) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this order' });
    }

    const downloadTokens = {};
    let allAccessBooks = [];
    if (order.paymentStatus === 'paid') {
      const hasAllAccess = order.products.some((item) => item.isAllAccessPass);
      if (hasAllAccess) {
        allAccessBooks = await Product.find({
          published: true,
          'pdfFile.storageKey': { $ne: '' },
        })
          .select('_id title slug coverImage')
          .sort({ createdAt: -1 })
          .lean();
        for (const book of allAccessBooks) {
          downloadTokens[String(book._id)] = createSignedDownloadToken({
            orderId: order._id,
            productId: book._id,
            userId: order.user,
            email: order.customerEmail,
            expiresInSec: 900,
          });
        }
      }
      for (const item of order.products) {
        if (!downloadTokens[String(item.product)]) {
          downloadTokens[String(item.product)] = createSignedDownloadToken({
            orderId: order._id,
            productId: item.product,
            userId: order.user,
            email: order.customerEmail,
            expiresInSec: 900,
          });
        }
      }
    }

    res.json({ success: true, order, downloadTokens, allAccessBooks });
  } catch (error) {
    next(error);
  }
};

export const getAllOrders = async (req, res, next) => {
  try {
    await expireStalePendingOrders();
    const { search, status, startDate, endDate } = req.query;
    const filter = {};

    if (status && status !== 'all') {
      filter.paymentStatus = status;
    }
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }
    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { orderNumber: { $regex: safeSearch, $options: 'i' } },
        { customerName: { $regex: safeSearch, $options: 'i' } },
        { customerEmail: { $regex: safeSearch, $options: 'i' } },
        { razorpayPaymentId: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
};

export const refundOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (order.paymentStatus !== 'paid') {
      return res.status(400).json({ success: false, message: 'Only paid orders can be refunded' });
    }

    const refund = await createRazorpayRefund(order.razorpayPaymentId, order.totalAmount);
    order.paymentStatus = 'refunded';
    order.orderStatus = 'refunded';
    order.refundId = refund.id;
    order.refundedAt = new Date();
    await order.save();

    res.json({
      success: true,
      message: `Refund processed successfully (ID: ${refund.id})`,
      order,
    });
  } catch (error) {
    next(error);
  }
};
