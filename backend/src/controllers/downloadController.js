import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Download from '../models/Download.js';
import {
  createSignedDownloadToken,
  verifySignedDownloadToken,
  resolvePrivatePdfAccess,
} from '../config/storage.js';

export const getMyDownloads = async (req, res, next) => {
  try {
    const paidOrders = await Order.find({
      paymentStatus: 'paid',
      $or: [{ user: req.user._id }, { customerEmail: req.user.email.toLowerCase() }],
    }).sort({ createdAt: -1 });

    const downloadRecords = await Download.find({
      $or: [{ user: req.user._id }, { customerEmail: req.user.email.toLowerCase() }],
    });
    const statsMap = new Map(
      downloadRecords.map((d) => [`${d.order}_${d.product}`, { downloadCount: d.downloadCount, lastDownloadedAt: d.lastDownloadedAt }])
    );

    const items = [];
    for (const order of paidOrders) {
      for (const item of order.products) {
        const token = createSignedDownloadToken({
          orderId: order._id,
          productId: item.product,
          userId: req.user._id,
          email: req.user.email,
          expiresInSec: 900,
        });
        const stat = statsMap.get(`${order._id}_${item.product}`) || { downloadCount: 0, lastDownloadedAt: null };
        items.push({
          orderId: order._id,
          orderNumber: order.orderNumber,
          purchasedAt: order.paidAt || order.createdAt,
          productId: item.product,
          title: item.title,
          slug: item.slug,
          coverImage: item.coverImage,
          downloadCount: stat.downloadCount,
          lastDownloadedAt: stat.lastDownloadedAt,
          downloadToken: token,
        });
      }
    }

    res.json({ success: true, downloads: items });
  } catch (error) {
    next(error);
  }
};

export const downloadProductPdf = async (req, res, next) => {
  try {
    const { token } = req.query;
    const payload = verifySignedDownloadToken(token);
    if (!payload) {
      return res.status(403).json({
        success: false,
        message: 'Download link is invalid or has expired. Please generate a fresh link from My Downloads.',
      });
    }

    const order = await Order.findById(payload.orderId);
    if (!order || order.paymentStatus !== 'paid') {
      return res.status(403).json({ success: false, message: 'Purchase verification failed or order refunded' });
    }

    const purchasedItem = order.products.find((p) => String(p.product) === String(payload.productId));
    if (!purchasedItem) {
      return res.status(403).json({ success: false, message: 'This e-book was not part of the verified order' });
    }

    const product = await Product.findById(payload.productId);
    if (!product || !product.pdfFile?.storageKey) {
      return res.status(404).json({ success: false, message: 'Digital PDF file not found' });
    }

    // Track download activity
    await Download.findOneAndUpdate(
      { order: order._id, product: product._id },
      {
        $set: {
          user: order.user || null,
          customerEmail: order.customerEmail,
          lastDownloadedAt: new Date(),
        },
        $inc: { downloadCount: 1 },
      },
      { upsert: true }
    );

    const access = await resolvePrivatePdfAccess(product.pdfFile);
    if (access.type === 'redirect') {
      return res.redirect(access.url);
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${product.slug || 'colournest-ebook'}.pdf"`);
    res.setHeader('Cache-Control', 'no-store');
    return res.sendFile(access.filePath);
  } catch (error) {
    next(error);
  }
};
