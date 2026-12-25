import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Tag, CheckCircle2, ShieldCheck, X, CreditCard, Smartphone } from 'lucide-react';
import api, { resolveAssetUrl } from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { usePageMeta } from '../utils/seo';

export default function CheckoutPage() {
  const { items, subtotal, clearCart, showToast } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    customerName: user?.name || '',
    customerEmail: user?.email || '',
    customerPhone: user?.phone || '',
    billingCity: '',
    billingState: '',
  });
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [processing, setProcessing] = useState(false);

  // Demo Razorpay modal state (active when Razorpay keys are placeholders)
  const [demoModal, setDemoModal] = useState(null);

  usePageMeta({
    title: 'Secure Checkout | ColourNest.in',
    description: 'Complete your digital e-book purchase securely via Razorpay UPI, Cards, or NetBanking.',
  });

  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        customerName: f.customerName || user.name || '',
        customerEmail: f.customerEmail || user.email || '',
        customerPhone: f.customerPhone || user.phone || '',
      }));
    }
  }, [user]);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">No items in checkout</h1>
        <p className="mt-2 text-gray-600">Add a printable colouring e-book to your cart first.</p>
        <Link to="/shop" className="btn-primary mt-6">
          Explore E-Books
        </Link>
      </div>
    );
  }

  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const finalTotal = Math.max(1, subtotal - discountAmount);

  const handleApplyCoupon = async () => {
    setCouponError('');
    if (!couponInput.trim()) return;
    try {
      const { data } = await api.post('/coupons/validate', {
        code: couponInput.trim(),
        subtotal,
      });
      setAppliedCoupon(data);
      showToast(data.message);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.response?.data?.message || 'Invalid coupon code');
    }
  };

  const verifyAndRedirect = async (verifyPayload) => {
    try {
      const { data } = await api.post('/payments/verify', verifyPayload);
      if (data.success) {
        clearCart();
        showToast('Payment successful! Unlocking your PDFs...');
        const accessParam = data.orderAccessToken ? `?access=${encodeURIComponent(data.orderAccessToken)}` : '';
        navigate(`/order-success/${data.orderId}${accessParam}`);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Payment verification failed', 'error');
    } finally {
      setProcessing(false);
      setDemoModal(null);
    }
  };

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    setProcessing(true);
    try {
      const { data } = await api.post('/payments/create-order', {
        items: items.map((i) => ({ productId: i._id, quantity: i.quantity })),
        ...form,
        couponCode: appliedCoupon?.code || null,
      });

      if (data.isDemoMode || !window.Razorpay) {
        // Open Sandbox Razorpay Modal for end-to-end testing without live keys
        setDemoModal(data);
        setProcessing(false);
        return;
      }

      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: 'ColourNest.in',
        description: `Order #${data.orderNumber} (Digital PDF E-Books)`,
        order_id: data.razorpayOrderId,
        prefill: {
          name: form.customerName,
          email: form.customerEmail,
          contact: form.customerPhone,
        },
        theme: { color: '#8B5CF6' },
        handler: async (response) => {
          await verifyAndRedirect({
            orderId: data.orderId,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
        },
        modal: {
          ondismiss: () => setProcessing(false),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', () => {
        setProcessing(false);
        showToast('Payment failed or was cancelled.', 'error');
      });
      rzp.open();
    } catch (err) {
      setProcessing(false);
      showToast(err.response?.data?.message || 'Unable to initiate checkout', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold text-brand-navy">Secure Checkout</h1>
      <p className="mt-1 text-sm text-gray-600">
        Instant digital PDF delivery — no shipping address or courier fees required.
      </p>

      <form onSubmit={handleCheckoutSubmit} className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Billing & Email */}
        <div className="lg:col-span-2 card-soft p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-xl font-bold">Parent / Billing Details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1.5">Full Name *</label>
              <input
                type="text"
                required
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                placeholder="e.g. Priya Sharma"
                className="w-full rounded-2xl border border-purple-200 px-4 py-3 text-sm focus:border-brand-purple focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1.5">
                Email Address * (For PDF Delivery)
              </label>
              <input
                type="email"
                required
                value={form.customerEmail}
                onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                placeholder="you@example.com"
                className="w-full rounded-2xl border border-purple-200 px-4 py-3 text-sm focus:border-brand-purple focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1.5">
                Mobile / WhatsApp Number *
              </label>
              <input
                type="tel"
                required
                value={form.customerPhone}
                onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full rounded-2xl border border-purple-200 px-4 py-3 text-sm focus:border-brand-purple focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1.5">City</label>
              <input
                type="text"
                value={form.billingCity}
                onChange={(e) => setForm({ ...form, billingCity: e.target.value })}
                placeholder="Bengaluru / Mumbai / Delhi"
                className="w-full rounded-2xl border border-purple-200 px-4 py-3 text-sm focus:border-brand-purple focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-brand-purpleLight/40 p-4 text-xs text-gray-700 flex items-start gap-2.5">
            <ShieldCheck className="h-5 w-5 text-brand-purple shrink-0" />
            <span>
              <strong>Digital Product Terms:</strong> Upon payment, your printable PDFs will unlock immediately. By
              completing this purchase, you agree to our{' '}
              <Link to="/refund-policy" className="text-brand-purple underline">
                Refund Policy
              </Link>{' '}
              and{' '}
              <Link to="/terms-and-conditions" className="text-brand-purple underline">
                Terms
              </Link>
              .
            </span>
          </div>
        </div>

        {/* Order Summary + Coupon */}
        <div className="card-soft h-fit p-6 space-y-5">
          <h2 className="font-display text-xl font-bold">Order Summary</h2>

          <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item._id} className="flex items-center gap-3 text-sm">
                <img
                  src={resolveAssetUrl(item.coverImage)}
                  alt={item.title}
                  className="h-12 w-10 rounded-lg object-cover bg-purple-50"
                />
                <div className="flex-1 min-w-0">
                  <div className="truncate font-bold text-brand-navy">{item.title}</div>
                  <div className="text-xs text-gray-500">Qty: {item.quantity}</div>
                </div>
                <div className="font-bold">₹{(item.effectivePrice || item.price) * item.quantity}</div>
              </div>
            ))}
          </div>

          {/* Coupon Box */}
          <div className="border-t border-purple-100 pt-4">
            <label className="text-xs font-bold uppercase text-gray-500 flex items-center gap-1 mb-2">
              <Tag className="h-3.5 w-3.5 text-brand-purple" /> Have a Coupon Code?
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="e.g. WELCOME20"
                className="flex-1 rounded-xl border border-purple-200 px-3 py-2 text-sm uppercase focus:border-brand-purple focus:outline-none"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="rounded-xl bg-brand-purpleLight px-4 py-2 text-xs font-bold text-brand-purple hover:bg-brand-purple hover:text-white transition"
              >
                Apply
              </button>
            </div>
            {couponError && <p className="mt-1.5 text-xs font-medium text-rose-600">{couponError}</p>}
            {appliedCoupon && (
              <p className="mt-1.5 flex items-center gap-1 text-xs font-bold text-emerald-600">
                <CheckCircle2 className="h-3.5 w-3.5" /> {appliedCoupon.code} applied (-₹{appliedCoupon.discountAmount})
              </p>
            )}
          </div>

          {/* Totals */}
          <div className="border-t border-purple-100 pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span>₹{subtotal}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>Coupon Discount</span>
                <span>-₹{discountAmount}</span>
              </div>
            )}
            <div className="flex justify-between text-gray-600">
              <span>Shipping</span>
              <span className="font-bold text-emerald-600">₹0 (Instant PDF)</span>
            </div>
            <div className="border-t border-purple-100 pt-3 flex justify-between text-lg font-extrabold text-brand-navy">
              <span>Total Payable</span>
              <span>₹{finalTotal}</span>
            </div>
          </div>

          <button type="submit" disabled={processing} className="btn-primary w-full py-3.5 text-base">
            <Lock className="h-4 w-4" />
            {processing ? 'Creating Order...' : `Pay ₹${finalTotal} with Razorpay`}
          </button>
          <p className="text-center text-[11px] text-gray-400">
            100% Secure Payment &bull; UPI, GPay, PhonePe, Cards &amp; NetBanking
          </p>
        </div>
      </form>

      {/* Sandbox / Demo Razorpay Modal */}
      {demoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-purple-100 pb-4">
              <div>
                <span className="rounded-full bg-brand-yellow px-2.5 py-0.5 text-[10px] font-extrabold uppercase">
                  Razorpay Test Mode
                </span>
                <h3 className="mt-1 font-display text-xl font-bold text-brand-navy">ColourNest.in</h3>
              </div>
              <button onClick={() => setDemoModal(null)} className="rounded-full p-1.5 hover:bg-purple-50">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-2xl bg-brand-purpleLight/50 p-4 flex justify-between items-center">
              <div>
                <div className="text-xs text-gray-500">Order #{demoModal.orderNumber}</div>
                <div className="text-sm font-bold text-brand-navy">{form.customerEmail}</div>
              </div>
              <div className="text-2xl font-extrabold text-brand-purple">₹{finalTotal}</div>
            </div>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                disabled={processing}
                onClick={() => {
                  setProcessing(true);
                  verifyAndRedirect({
                    orderId: demoModal.orderId,
                    razorpay_order_id: demoModal.razorpayOrderId,
                    isDemoConfirm: true,
                  });
                }}
                className="flex w-full items-center justify-between rounded-2xl border border-purple-200 p-3.5 text-left hover:border-brand-purple hover:bg-brand-purpleLight/30 transition"
              >
                <span className="flex items-center gap-3 font-bold text-sm">
                  <Smartphone className="h-5 w-5 text-brand-purple" /> Pay via UPI (GPay / PhonePe / Paytm)
                </span>
                <span className="text-xs font-bold text-brand-purple">Instant →</span>
              </button>

              <button
                type="button"
                disabled={processing}
                onClick={() => {
                  setProcessing(true);
                  verifyAndRedirect({
                    orderId: demoModal.orderId,
                    razorpay_order_id: demoModal.razorpayOrderId,
                    isDemoConfirm: true,
                  });
                }}
                className="flex w-full items-center justify-between rounded-2xl border border-purple-200 p-3.5 text-left hover:border-brand-purple hover:bg-brand-purpleLight/30 transition"
              >
                <span className="flex items-center gap-3 font-bold text-sm">
                  <CreditCard className="h-5 w-5 text-brand-purple" /> Pay via Debit / Credit Card
                </span>
                <span className="text-xs font-bold text-brand-purple">Instant →</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
