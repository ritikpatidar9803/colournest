import { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Download, Mail, ArrowRight, FileText, Sparkles, ShieldCheck } from 'lucide-react';
import api, { getDownloadFileUrl, resolveAssetUrl } from '../services/api';
import { usePageMeta, trackMetaEvent } from '../utils/seo';

const CONFETTI_DOTS = [
  { x: -58, y: -28, color: 'bg-brand-purple', size: 'h-2.5 w-2.5', delay: 0.1 },
  { x: 56, y: -32, color: 'bg-brand-pink', size: 'h-3 w-3', delay: 0.15 },
  { x: -72, y: 14, color: 'bg-brand-yellow', size: 'h-2.5 w-2.5', delay: 0.2 },
  { x: 70, y: 16, color: 'bg-emerald-400', size: 'h-2 w-2', delay: 0.25 },
  { x: -34, y: -52, color: 'bg-brand-pink', size: 'h-2 w-2', delay: 0.18 },
  { x: 36, y: -50, color: 'bg-brand-yellow', size: 'h-2.5 w-2.5', delay: 0.22 },
];

export default function OrderSuccessPage() {
  const { orderId } = useParams();
  const [searchParams] = useSearchParams();
  const access = searchParams.get('access') || '';
  const [orderData, setOrderData] = useState(null);
  const [loading, setLoading] = useState(true);

  usePageMeta({
    title: 'Order Confirmed! Download Your E-Books | ColourNest.in',
    description: 'Thank you for your ColourNest purchase. Download your printable PDF e-books instantly.',
  });

  useEffect(() => {
    const query = access ? `?access=${encodeURIComponent(access)}` : '';
    api
      .get(`/orders/${orderId}${query}`)
      .then((res) => {
        setOrderData(res.data);
        const ord = res.data?.order;
        if (ord && ord.paymentStatus === 'paid') {
          const trackedKey = `cn_fb_purchase_${ord._id}`;
          if (!sessionStorage.getItem(trackedKey)) {
            sessionStorage.setItem(trackedKey, '1');
            trackMetaEvent('Purchase', {
              value: ord.totalAmount,
              currency: 'INR',
              content_ids: (ord.products || []).map((p) => String(p.product)),
              content_type: 'product',
              num_items: (ord.products || []).reduce((s, p) => s + (p.quantity || 1), 0),
            });
          }
        }
      })
      .catch(() => setOrderData(null))
      .finally(() => setLoading(false));
  }, [orderId, access]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-brand-purple border-t-transparent" />
      </div>
    );
  }

  if (!orderData?.order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="heading-page">Order Not Found</h1>
        <p className="mt-2 text-sm text-gray-600">Please sign in to access your order from My Downloads.</p>
        <Link to="/shop" className="btn-primary mt-6">
          Return to Shop
        </Link>
      </div>
    );
  }

  const { order, downloadTokens } = orderData;

  return (
    <div className="mx-auto max-w-3xl px-3.5 py-6 sm:py-12 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="card-soft overflow-hidden p-5 sm:p-10 text-center"
      >
        {/* Celebratory Icon + Confetti Burst */}
        <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
          {CONFETTI_DOTS.map((dot, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
              animate={{ opacity: [0, 1, 0], scale: [0, 1.2, 0.8], x: dot.x, y: dot.y }}
              transition={{ duration: 1.4, delay: dot.delay, repeat: Infinity, repeatDelay: 2.2 }}
              className={`absolute rounded-full ${dot.color} ${dot.size}`}
            />
          ))}

          <motion.div
            initial={{ scale: 0, rotate: -25 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 16 }}
            className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-sm"
          >
            <CheckCircle2 className="h-9 w-9" />
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.35 }}
        >
          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-brand-yellowLight px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-brand-navy">
            <Sparkles className="h-3.5 w-3.5 text-brand-purple" /> Payment Confirmed
          </span>
          <h1 className="mt-3 heading-page">Yay! Your E-Books Are Ready!</h1>
          <p className="mt-2 text-sm sm:text-base text-gray-600">
            Order <strong className="text-brand-purple">#{order.orderNumber}</strong> &bull; Paid{' '}
            <strong className="text-brand-navy">₹{order.totalAmount}</strong>
          </p>
        </motion.div>

        {order.customerEmail && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25 }}
            className="mt-4 mx-auto flex max-w-md items-center justify-center gap-2 rounded-2xl bg-brand-purpleLight/65 px-4 py-2.5 text-xs font-semibold text-brand-purple text-left sm:text-center"
          >
            <Mail className="h-4 w-4 shrink-0" />
            <span className="break-all">
              Download links sent to <strong>{order.customerEmail}</strong>
            </span>
          </motion.div>
        )}

        {/* Purchased Products & Instant Download Buttons */}
        <div className="mt-7 sm:mt-9 text-left space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg sm:text-xl font-bold text-brand-navy">Your Instant PDF Downloads</h2>
            <span className="text-xs font-bold text-gray-400">{order.products.length} file(s)</span>
          </div>

          {order.products.flatMap((item) => {
            const hasCombo = Array.isArray(item.comboItems) && item.comboItems.length > 0;
            if (hasCombo) {
              return item.comboItems.map((ci) => ({
                product: ci.product,
                title: ci.title,
                slug: ci.slug,
                coverImage: ci.coverImage || item.coverImage,
                comboLabel: item.title,
              }));
            }
            return [item];
          }).map((item, idx) => {
            const token = downloadTokens?.[String(item.product)];
            return (
              <motion.div
                key={`${item.product}-${idx}`}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + idx * 0.08, duration: 0.35 }}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 rounded-2xl border border-purple-100 bg-brand-bg p-3.5 sm:p-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={resolveAssetUrl(item.coverImage)}
                    alt={item.title}
                    className="h-16 w-13 sm:h-16 sm:w-14 rounded-xl object-cover bg-white border border-purple-100 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-sans text-sm sm:text-base font-extrabold text-brand-navy leading-snug line-clamp-2">
                      {item.title}
                    </div>
                    {item.comboLabel && (
                      <div className="text-[11px] font-semibold text-brand-purple truncate mt-0.5">
                        From: {item.comboLabel}
                      </div>
                    )}
                    <div className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                      <FileText className="h-3.5 w-3.5 text-brand-purple shrink-0" /> Printable A4 PDF
                    </div>
                  </div>
                </div>

                {token ? (
                  <a
                    href={getDownloadFileUrl(token, item.slug || item.title)}
                    download={`${(item.slug || 'colournest-ebook').replace(/[^a-zA-Z0-9._-]+/g, '-')}.pdf`}
                    className="btn-primary w-full sm:w-auto justify-center px-5 py-3 sm:py-2.5 text-xs sm:text-sm shrink-0"
                  >
                    <Download className="h-4 w-4" /> Download PDF
                  </a>
                ) : (
                  <span className="text-xs font-semibold text-amber-600">Payment pending verification</span>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Helpful Re-download Note */}
        <div className="mt-6 rounded-2xl bg-purple-50/70 p-3.5 text-left text-xs text-gray-600 flex items-start gap-2.5">
          <ShieldCheck className="h-4 w-4 text-brand-purple shrink-0 mt-0.5" />
          <span>
            Need these PDFs later? Log in with your email (use <strong>Forgot password</strong> if you checked out as a
            guest) and visit <strong>My Downloads</strong> anytime.
          </span>
        </div>

        <div className="mt-7 flex flex-col sm:flex-row justify-center gap-3 pt-5 border-t border-purple-100">
          <Link to="/account" className="btn-secondary w-full sm:w-auto justify-center">
            Go to My Downloads
          </Link>
          <Link to="/shop" className="btn-primary w-full sm:w-auto justify-center">
            Continue Shopping <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
