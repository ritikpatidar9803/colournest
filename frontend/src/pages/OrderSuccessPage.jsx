import { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, Download, Mail, ArrowRight, FileText } from 'lucide-react';
import api, { getDownloadFileUrl, resolveAssetUrl } from '../services/api';
import { usePageMeta } from '../utils/seo';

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
      .then((res) => setOrderData(res.data))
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
        <h1 className="font-display text-3xl font-bold">Order Not Found</h1>
        <Link to="/shop" className="btn-primary mt-6">
          Return to Shop
        </Link>
      </div>
    );
  }

  const { order, downloadTokens } = orderData;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="card-soft p-8 sm:p-10 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h1 className="mt-4 font-display text-3xl sm:text-4xl font-bold text-brand-navy">
          Yay! Your E-Books Are Ready!
        </h1>
        <p className="mt-2 text-gray-600">
          Order <strong className="text-brand-purple">#{order.orderNumber}</strong> is confirmed for{' '}
          <strong>₹{order.totalAmount}</strong>.
        </p>

        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-purpleLight/70 px-4 py-2 text-xs font-semibold text-brand-purple">
          <Mail className="h-4 w-4" /> Confirmation &amp; download links sent to {order.customerEmail}
        </div>

        {/* Purchased Products & Instant Download Buttons */}
        <div className="mt-8 text-left space-y-4">
          <h2 className="font-display text-xl font-bold text-brand-navy">Your Instant PDF Downloads</h2>
          {order.products.map((item) => {
            const token = downloadTokens?.[String(item.product)];
            return (
              <div
                key={item.product}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-purple-100 bg-brand-bg p-4"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={resolveAssetUrl(item.coverImage)}
                    alt={item.title}
                    className="h-16 w-14 rounded-xl object-cover bg-white"
                  />
                  <div>
                    <div className="font-display text-base font-bold text-brand-navy">{item.title}</div>
                    <div className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                      <FileText className="h-3.5 w-3.5 text-brand-purple" /> Printable A4 PDF
                    </div>
                  </div>
                </div>

                {token ? (
                  <a
                    href={getDownloadFileUrl(token)}
                    className="btn-primary px-5 py-2.5 text-xs sm:text-sm shrink-0"
                  >
                    <Download className="h-4 w-4" /> Download PDF
                  </a>
                ) : (
                  <span className="text-xs font-semibold text-amber-600">Payment pending verification</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3 pt-6 border-t border-purple-100">
          <Link to="/account" className="btn-secondary">
            Go to My Downloads
          </Link>
          <Link to="/shop" className="btn-primary">
            Continue Shopping <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
