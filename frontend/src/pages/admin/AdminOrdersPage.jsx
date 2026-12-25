import { useEffect, useState } from 'react';
import { Search, RotateCcw, Eye, X, Download } from 'lucide-react';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';
import { usePageMeta } from '../../utils/seo';
import { exportToExcelCsv } from '../../utils/exportExcel';

export default function AdminOrdersPage() {
  const { showToast } = useCart();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);

  usePageMeta({ title: 'Manage Orders | Admin | ColourNest.in' });

  const loadOrders = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (status !== 'all') params.set('status', status);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      const { data } = await api.get(`/orders/admin/all?${params.toString()}`);
      setOrders(data.orders || []);
    } catch {
      showToast('Failed to load orders', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(loadOrders, 250);
    return () => clearTimeout(t);
  }, [search, status, startDate, endDate]);

  const handleRefund = async (orderId) => {
    if (!window.confirm('Process full Razorpay refund for this order?')) return;
    try {
      const { data } = await api.post(`/orders/${orderId}/refund`);
      showToast(data.message);
      loadOrders();
      setSelectedOrder(null);
    } catch (err) {
      showToast(err.response?.data?.message || 'Refund failed', 'error');
    }
  };

  const handleExportExcel = () => {
    if (orders.length === 0) {
      showToast('No orders to export', 'error');
      return;
    }
    const headers = [
      'Order Number',
      'Date',
      'Customer Name',
      'Customer Email',
      'Mobile',
      'City',
      'Purchased E-Books',
      'Subtotal (INR)',
      'Discount (INR)',
      'Coupon',
      'Total (INR)',
      'Payment Status',
      'Razorpay Order ID',
      'Razorpay Payment ID',
    ];
    const rows = orders.map((o) => [
      o.orderNumber,
      new Date(o.createdAt).toLocaleString('en-IN'),
      o.customerName,
      o.customerEmail,
      o.customerPhone || '',
      o.billingCity || '',
      (o.products || []).map((p) => `${p.title} (x${p.quantity})`).join('; '),
      o.subtotal,
      o.discountAmount || 0,
      o.couponCode || '',
      o.totalAmount,
      o.paymentStatus,
      o.razorpayOrderId || '',
      o.razorpayPaymentId || '',
    ]);
    exportToExcelCsv(`colournest-orders-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    showToast(`Exported ${orders.length} orders for Excel!`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-brand-navy">Orders &amp; Transactions</h2>
          <p className="text-sm text-gray-500">Search orders, inspect Razorpay payment IDs, and issue refunds.</p>
        </div>
        <button onClick={handleExportExcel} className="btn-secondary py-2.5 px-5 text-xs sm:text-sm">
          <Download className="h-4 w-4 text-brand-purple" /> Export Excel
        </button>
      </div>

      {/* Filters */}
      <div className="card-soft p-4 grid gap-3 sm:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Order #, email, txn ID..."
            className="w-full rounded-xl border border-purple-200 pl-10 pr-3 py-2 text-sm"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-purple-200 px-3 py-2 text-sm"
        >
          <option value="all">All Payment Statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="rounded-xl border border-purple-200 px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="rounded-xl border border-purple-200 px-3 py-2 text-sm"
        />
      </div>

      {loading ? (
        <div className="h-52 animate-pulse rounded-3xl bg-white" />
      ) : (
        <div className="card-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-purple-50/70 text-xs uppercase text-gray-500">
                <tr>
                  <th className="p-4">Order #</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">E-Books</th>
                  <th className="p-4">Total</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Transaction ID</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-50">
                {orders.map((ord) => (
                  <tr key={ord._id}>
                    <td className="p-4 font-bold text-brand-navy">{ord.orderNumber}</td>
                    <td className="p-4">
                      <div className="font-semibold">{ord.customerName}</div>
                      <div className="text-xs text-gray-500">{ord.customerEmail}</div>
                    </td>
                    <td className="p-4 text-xs text-gray-600">{ord.products.length} item(s)</td>
                    <td className="p-4 font-bold">₹{ord.totalAmount}</td>
                    <td className="p-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                          ord.paymentStatus === 'paid'
                            ? 'bg-emerald-100 text-emerald-700'
                            : ord.paymentStatus === 'refunded'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {ord.paymentStatus}
                      </span>
                    </td>
                    <td className="p-4 text-xs font-mono text-gray-500">{ord.razorpayPaymentId || '—'}</td>
                    <td className="p-4 text-right space-x-1">
                      <button
                        onClick={() => setSelectedOrder(ord)}
                        className="rounded-xl p-2 text-brand-purple hover:bg-purple-50"
                        title="View Details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {ord.paymentStatus === 'paid' && (
                        <button
                          onClick={() => handleRefund(ord._id)}
                          className="rounded-xl p-2 text-amber-600 hover:bg-amber-50"
                          title="Refund Order"
                        >
                          <RotateCcw className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-purple-100 pb-3">
              <h3 className="font-display text-xl font-bold">Order #{selectedOrder.orderNumber}</h3>
              <button onClick={() => setSelectedOrder(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="text-sm space-y-1">
              <p><strong>Customer:</strong> {selectedOrder.customerName} ({selectedOrder.customerEmail})</p>
              <p><strong>Phone:</strong> {selectedOrder.customerPhone || '—'}</p>
              <p><strong>Razorpay Order ID:</strong> {selectedOrder.razorpayOrderId || '—'}</p>
              <p><strong>Razorpay Payment ID:</strong> {selectedOrder.razorpayPaymentId || '—'}</p>
              {selectedOrder.refundId && <p><strong>Refund ID:</strong> {selectedOrder.refundId}</p>}
            </div>
            <div className="rounded-2xl bg-purple-50/50 p-4 space-y-2 text-sm">
              <div className="font-bold text-brand-navy">Purchased E-Books:</div>
              {selectedOrder.products.map((p, i) => (
                <div key={i} className="flex justify-between">
                  <span>{p.title} (x{p.quantity})</span>
                  <span className="font-bold">₹{p.effectivePrice * p.quantity}</span>
                </div>
              ))}
              {selectedOrder.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Coupon ({selectedOrder.couponCode})</span>
                  <span>-₹{selectedOrder.discountAmount}</span>
                </div>
              )}
              <div className="border-t border-purple-200 pt-2 flex justify-between font-extrabold">
                <span>Total Paid</span>
                <span>₹{selectedOrder.totalAmount}</span>
              </div>
            </div>
            {selectedOrder.paymentStatus === 'paid' && (
              <button
                onClick={() => handleRefund(selectedOrder._id)}
                className="w-full rounded-full bg-amber-100 py-2.5 text-sm font-bold text-amber-800 hover:bg-amber-200"
              >
                <RotateCcw className="inline h-4 w-4 mr-1" /> Issue Razorpay Refund
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
