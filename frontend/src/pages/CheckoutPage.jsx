import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lock,
  Tag,
  CheckCircle2,
  ShieldCheck,
  X,
  CreditCard,
  Smartphone,
  ChevronDown,
  ShoppingBag,
  Sparkles,
  Plus,
  Minus,
  Trash2,
} from 'lucide-react';
import api, { resolveAssetUrl } from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { usePageMeta, trackMetaEvent } from '../utils/seo';

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

export default function CheckoutPage() {
  const { items, subtotal, updateQuantity, removeFromCart, clearCart, showToast } = useCart();
  const { user, setUser } = useAuth();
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
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(true);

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

  useEffect(() => {
    if (appliedCoupon?.code && subtotal > 0) {
      api
        .post('/coupons/validate', { code: appliedCoupon.code, subtotal })
        .then(({ data }) => setAppliedCoupon(data))
        .catch(() => setAppliedCoupon(null));
    }
  }, [subtotal]);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-brand-purple/60" />
        <h1 className="mt-4 heading-page">No items in checkout</h1>
        <p className="mt-2 text-sm text-gray-600">Add a printable colouring e-book to your cart first.</p>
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
        if (data.authToken && data.user) {
          localStorage.setItem('colournest_token', data.authToken);
          setUser(data.user);
        }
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
    trackMetaEvent('InitiateCheckout', {
      content_ids: items.map((i) => i._id),
      content_type: 'product',
      num_items: items.reduce((s, i) => s + i.quantity, 0),
      value: finalTotal,
      currency: 'INR',
    });
    try {
      const { data } = await api.post('/payments/create-order', {
        items: items.map((i) => ({ productId: i._id, quantity: i.quantity })),
        ...form,
        couponCode: appliedCoupon?.code || null,
      });

      if (!data.isDemoMode) {
        await loadRazorpayScript();
      }

      if (data.isDemoMode || !window.Razorpay) {
        setDemoModal(data);
        setProcessing(false);
        return;
      }

      const prefill = {};
      if (form.customerName?.trim()) prefill.name = form.customerName.trim();
      if (form.customerEmail?.trim()) prefill.email = form.customerEmail.trim();
      if (form.customerPhone?.trim()) prefill.contact = form.customerPhone.trim();

      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: 'ColourNest.in',
        description: `Order #${data.orderNumber} (Digital PDF E-Books)`,
        order_id: data.razorpayOrderId,
        ...(Object.keys(prefill).length > 0 && { prefill }),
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

  const OrderSummaryContent = (
    <div className="space-y-4">
      <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
        {items.map((item) => (
          <div key={item._id} className="flex items-center gap-3 rounded-2xl border border-purple-50 bg-brand-bg/60 p-2.5">
            <img
              src={resolveAssetUrl(item.coverImage)}
              alt={item.title}
              className="h-14 w-11 rounded-xl object-cover bg-purple-50 border border-purple-100 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="truncate text-sm font-bold text-brand-navy">{item.title}</div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="inline-flex items-center rounded-full border border-purple-200 bg-white px-1.5 py-0.5">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item._id, Math.max(1, item.quantity - 1))}
                    className="p-1 text-gray-600 hover:text-brand-purple"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-6 text-center text-xs font-extrabold text-brand-navy">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item._id, item.quantity + 1)}
                    className="p-1 text-gray-600 hover:text-brand-purple"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => removeFromCart(item._id)}
                  className="p-1 text-gray-400 hover:text-rose-500 transition"
                  aria-label="Remove item"
                  title="Remove"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="text-sm font-extrabold text-brand-navy shrink-0">
              ₹{(item.effectivePrice || item.price) * item.quantity}
            </div>
          </div>
        ))}
      </div>

      {/* Coupon Box */}
      <div className="border-t border-purple-100 pt-4">
        <label className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 flex items-center gap-1.5 mb-2">
          <Tag className="h-3.5 w-3.5 text-brand-purple" /> Promo / Coupon Code
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={couponInput}
            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
            placeholder="Enter code (e.g. WELCOME20)"
            className="flex-1 rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-base sm:text-sm uppercase focus:border-brand-purple focus:outline-none"
          />
          <button
            type="button"
            onClick={handleApplyCoupon}
            className="rounded-xl bg-brand-purpleLight px-4 py-2.5 text-xs font-extrabold text-brand-purple hover:bg-brand-purple hover:text-white transition shrink-0"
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

      {/* Price Breakdown */}
      <div className="border-t border-purple-100 pt-4 space-y-2 text-sm">
        <div className="flex justify-between text-gray-600">
          <span>Subtotal</span>
          <span className="font-semibold text-brand-navy">₹{subtotal}</span>
        </div>
        {discountAmount > 0 && (
          <div className="flex justify-between text-emerald-600 font-semibold">
            <span>Coupon Discount</span>
            <span>-₹{discountAmount}</span>
          </div>
        )}
        <div className="flex justify-between text-gray-600">
          <span>Digital Delivery</span>
          <span className="font-bold text-emerald-600">FREE (₹0)</span>
        </div>
        <div className="border-t border-purple-100 pt-3 flex justify-between items-baseline">
          <span className="text-base font-bold text-brand-navy">Total Payable</span>
          <span className="text-2xl font-extrabold text-brand-purple">₹{finalTotal}</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-28 sm:py-10 sm:px-6 lg:px-8">
      {/* Header & Stepper */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-purple-100">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-brand-purple">
            <Lock className="h-3.5 w-3.5" /> 256-Bit Encrypted Checkout
          </div>
          <h1 className="mt-1 heading-page">Secure Checkout</h1>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="rounded-full bg-brand-purple px-3 py-1 text-white">1. Details</span>
          <span className="text-gray-300">→</span>
          <span className="rounded-full bg-brand-purpleLight px-3 py-1 text-brand-purple">2. Razorpay</span>
          <span className="text-gray-300">→</span>
          <span className="rounded-full bg-purple-50 px-3 py-1 text-gray-500">3. Instant PDF</span>
        </div>
      </div>

      {/* Mobile Collapsible Order Summary */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="mt-5 lg:hidden card-soft overflow-hidden"
      >
        <button
          type="button"
          onClick={() => setMobileSummaryOpen((o) => !o)}
          className="flex w-full items-center justify-between bg-brand-purpleLight/40 px-4 py-3.5 text-left"
        >
          <span className="flex items-center gap-2 text-sm font-bold text-brand-navy">
            <ShoppingBag className="h-4 w-4 text-brand-purple" />
            Order Summary ({items.length} {items.length === 1 ? 'item' : 'items'})
            <ChevronDown className={`h-4 w-4 text-brand-purple transition-transform duration-300 ${mobileSummaryOpen ? 'rotate-180' : ''}`} />
          </span>
          <span className="text-lg font-extrabold text-brand-purple">₹{finalTotal}</span>
        </button>
        <AnimatePresence initial={false}>
          {mobileSummaryOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="overflow-hidden"
            >
              <div className="p-4">{OrderSummaryContent}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="mt-6 lg:mt-8 grid gap-6 lg:gap-8 lg:grid-cols-12">
        {/* Left: Parent / Billing Details */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="lg:col-span-7 space-y-5"
        >
          <div className="card-soft p-5 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold text-brand-navy">Parent &amp; Delivery Details</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Your PDF download links and account will be created with these details.
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                No Shipping Needed
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  placeholder="e.g. Priya Sharma"
                  className="input-premium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-1.5">
                  Email Address * (PDF Delivery)
                </label>
                <input
                  type="email"
                  required
                  value={form.customerEmail}
                  onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                  placeholder="you@example.com"
                  className="input-premium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-1.5">
                  Mobile / WhatsApp Number *
                </label>
                <input
                  type="tel"
                  required
                  value={form.customerPhone}
                  onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="input-premium"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-1.5">
                  City (Optional)
                </label>
                <input
                  type="text"
                  value={form.billingCity}
                  onChange={(e) => setForm({ ...form, billingCity: e.target.value })}
                  placeholder="Mumbai / Bengaluru / Delhi / Ratlam"
                  className="input-premium"
                />
              </div>
            </div>

            {/* Trust / Digital Notice */}
            <div className="rounded-2xl border border-purple-100 bg-brand-purpleLight/35 p-4 text-xs leading-relaxed text-gray-700 flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-brand-purple shrink-0 mt-0.5" />
              <div>
                <strong className="text-brand-navy">Instant Digital Access:</strong> Your printable PDF e-books unlock
                immediately after payment and are saved to your ColourNest account. By paying, you agree to our{' '}
                <Link to="/refund-policy" className="font-semibold text-brand-purple underline">
                  Refund Policy
                </Link>{' '}
                &amp;{' '}
                <Link to="/terms-and-conditions" className="font-semibold text-brand-purple underline">
                  Terms
                </Link>
                .
              </div>
            </div>
          </div>

          {/* Payment Methods Preview */}
          <div className="card-soft p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-brand-navy">
              <Sparkles className="h-4 w-4 text-brand-purple" /> Accepted Payment Methods
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px] font-bold text-gray-600">
              <span className="rounded-lg bg-purple-50 px-2.5 py-1">UPI / GPay</span>
              <span className="rounded-lg bg-purple-50 px-2.5 py-1">PhonePe</span>
              <span className="rounded-lg bg-purple-50 px-2.5 py-1">Cards</span>
              <span className="rounded-lg bg-purple-50 px-2.5 py-1">NetBanking</span>
            </div>
          </div>
        </motion.div>

        {/* Right: Desktop Sticky Order Summary */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.14 }}
          className="hidden lg:block lg:col-span-5"
        >
          <div className="card-soft sticky top-28 p-6 space-y-5">
            <h2 className="font-display text-xl font-bold text-brand-navy">Order Summary</h2>
            {OrderSummaryContent}

            <button type="submit" disabled={processing} className="btn-primary w-full py-3.5 text-base">
              <Lock className="h-4 w-4" />
              {processing ? 'Creating Order...' : `Pay ₹${finalTotal} Securely`}
            </button>
            <p className="text-center text-[11px] text-gray-400">
              Powered by Razorpay &bull; Instant PDF Download
            </p>
          </div>
        </motion.div>
      </form>

      {/* Mobile Sticky Bottom Pay Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-purple-100 bg-white/95 backdrop-blur-md px-4 py-3 shadow-[0_-8px_24px_rgba(37,35,58,0.08)]">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase text-gray-400">Total Payable</div>
            <div className="text-xl font-extrabold text-brand-navy leading-tight">₹{finalTotal}</div>
          </div>
          <button
            type="submit"
            form="checkout-form"
            disabled={processing}
            className="btn-primary flex-1 py-3.5 text-sm font-extrabold"
          >
            <Lock className="h-4 w-4" />
            {processing ? 'Processing...' : `Pay ₹${finalTotal} Now`}
          </button>
        </div>
      </div>

      {/* Sandbox / Demo Razorpay Modal */}
      <AnimatePresence>
        {demoModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
            >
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
              <div className="min-w-0 pr-2">
                <div className="text-xs text-gray-500">Order #{demoModal.orderNumber}</div>
                <div className="truncate text-sm font-bold text-brand-navy">{form.customerEmail}</div>
              </div>
              <div className="text-2xl font-extrabold text-brand-purple shrink-0">₹{finalTotal}</div>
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
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
