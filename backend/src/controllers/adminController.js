import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Visitor from '../models/Visitor.js';
import { escapeRegex } from '../middleware/sanitize.js';
import { expireStalePendingOrders } from './orderController.js';

export const getDashboardStats = async (req, res, next) => {
  try {
    await expireStalePendingOrders();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      paidOrders,
      todayPaidOrders,
      totalOrders,
      todayOrders,
      totalProducts,
      totalCustomers,
      totalVisitors,
      todayVisitors,
      bestsellers,
      recentOrders,
    ] = await Promise.all([
      Order.find({ paymentStatus: 'paid' }).select('totalAmount createdAt paidAt'),
      Order.find({ paymentStatus: 'paid', createdAt: { $gte: startOfToday } }).select('totalAmount'),
      Order.countDocuments(),
      Order.countDocuments({ createdAt: { $gte: startOfToday } }),
      Product.countDocuments(),
      User.countDocuments({ role: 'customer' }),
      Visitor.countDocuments(),
      Visitor.countDocuments({ lastVisitedAt: { $gte: startOfToday } }),
      Product.find().sort({ salesCount: -1 }).limit(5),
      Order.find().sort({ createdAt: -1 }).limit(8),
    ]);

    const totalRevenue = paidOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const todayRevenue = todayPaidOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    // Build last 6 months revenue chart data
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const monthlyMap = new Map();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      monthlyMap.set(key, { month: `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`, revenue: 0, orders: 0 });
    }

    for (const o of paidOrders) {
      const d = new Date(o.paidAt || o.createdAt);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      if (monthlyMap.has(key)) {
        const entry = monthlyMap.get(key);
        entry.revenue += o.totalAmount || 0;
        entry.orders += 1;
      }
    }

    res.json({
      success: true,
      stats: {
        totalRevenue,
        todayRevenue,
        totalOrders,
        todayOrders,
        totalProducts,
        totalCustomers,
        totalVisitors,
        todayVisitors,
        bestsellers,
        monthlyRevenue: Array.from(monthlyMap.values()),
        recentOrders,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getCustomers = async (req, res, next) => {
  try {
    const { search } = req.query;
    const filter = { role: 'customer' };
    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { email: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const customers = await User.find(filter).select('-password').sort({ createdAt: -1 });
    const paidOrders = await Order.find({ paymentStatus: 'paid' }).select('user customerEmail totalAmount createdAt orderNumber products');

    const enriched = customers.map((cust) => {
      const custOrders = paidOrders.filter(
        (o) => String(o.user) === String(cust._id) || o.customerEmail.toLowerCase() === cust.email.toLowerCase()
      );
      const totalSpent = custOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
      return {
        _id: cust._id,
        name: cust.name,
        email: cust.email,
        phone: cust.phone,
        createdAt: cust.createdAt,
        orderCount: custOrders.length,
        totalSpent,
        orders: custOrders,
      };
    });

    res.json({ success: true, customers: enriched });
  } catch (error) {
    next(error);
  }
};
