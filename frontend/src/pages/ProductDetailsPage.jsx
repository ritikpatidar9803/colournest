import { useEffect, useState, useMemo, lazy, Suspense } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ShoppingCart,
  Zap,
  BookOpen,
  FileText,
  Printer,
  CheckCircle2,
  ArrowLeft,
  ShieldCheck,
  Eye,
  Sparkles,
  ChevronDown,
  Star,
  BadgeCheck,
  MessageSquarePlus,
} from 'lucide-react';
import api, { resolveAssetUrl, buildResponsiveImage } from '../services/api';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { usePageMeta, trackMetaEvent } from '../utils/seo';
import ProductCard from '../components/ProductCard';

const FreeSampleModal = lazy(() => import('../components/FreeSampleModal'));

const DEFAULT_PRODUCT_FAQS = [
  {
    question: 'How will I receive the e-book after payment?',
    answer: 'Immediately after payment, your printable PDF download buttons appear on the Order Success page and are also emailed to you. You can re-download anytime from My Downloads.',
  },
  {
    question: 'Will any physical book be shipped?',
    answer: 'No. All ColourNest products are 100% digital PDF e-books so you can download instantly and print at home or a nearby print shop as many times as you like.',
  },
  {
    question: 'What paper size is best for printing?',
    answer: 'Every e-book is formatted in high-resolution A4 size, compatible with standard home inkjet/laser printers across India.',
  },
  {
    question: 'Can I print the pages multiple times for my kids?',
    answer: 'Yes! Once purchased, the PDF is yours to keep and print unlimited times for personal family use.',
  },
];

export default function ProductDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart, showToast } = useCart();
  const { settings } = useSettings();

  const [product, setProduct] = useState(null);
  const [similarProducts, setSimilarProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sampleOpen, setSampleOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState({
    ratingAverage: 4.8,
    ratingCount: 0,
    distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewTotalPages, setReviewTotalPages] = useState(1);
  const [loadingMoreReviews, setLoadingMoreReviews] = useState(false);
  const [reviewForm, setReviewForm] = useState({ name: '', rating: 5, comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [activeImage, setActiveImage] = useState('');

  useEffect(() => {
    setLoading(true);
    setSimilarProducts([]);
    setReviews([]);
    setReviewPage(1);

    const prefetchedPromise = window.__CN_PRODUCT_PREFETCH__;
    window.__CN_PRODUCT_PREFETCH__ = null;

    const loadProductPromise = prefetchedPromise
      ? prefetchedPromise.then((data) => (data?.product ? { data } : api.get(`/products/${slug}`)))
      : api.get(`/products/${slug}`);

    loadProductPromise
      .then((res) => {
        const prod = res.data.product;
        setProduct(prod);
        setActiveImage(prod.coverImage);
        setReviewStats((prev) => ({
          ...prev,
          ratingAverage: prod.ratingAverage || 4.8,
          ratingCount: prod.ratingCount || 0,
        }));
        const eff =
          prod.discountPrice !== null && prod.discountPrice !== undefined && prod.discountPrice < prod.price
            ? prod.discountPrice
            : prod.price;
        trackMetaEvent('ViewContent', {
          content_ids: [prod._id],
          content_name: prod.title,
          content_category: prod.category,
          content_type: 'product',
          value: Number(eff),
          currency: 'INR',
        });
        api
          .get(`/products/${slug}/reviews?page=1&limit=8`)
          .then((rRes) => {
            setReviews(rRes.data.reviews || []);
            setReviewTotalPages(rRes.data.totalPages || 1);
            setReviewStats({
              ratingAverage: rRes.data.ratingAverage || prod.ratingAverage || 4.8,
              ratingCount: rRes.data.ratingCount ?? prod.ratingCount ?? 0,
              distribution: rRes.data.distribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
            });
          })
          .catch(() => {});
        api
          .get('/products?limit=16')
          .then((listRes) => {
            const others = (listRes.data.products || []).filter((p) => p._id !== prod._id);
            const scored = others.sort((a, b) => {
              const scoreA = (a.category === prod.category ? 2 : 0) + (a.ageGroup === prod.ageGroup ? 1 : 0);
              const scoreB = (b.category === prod.category ? 2 : 0) + (b.ageGroup === prod.ageGroup ? 1 : 0);
              return scoreB - scoreA;
            });
            setSimilarProducts(scored.slice(0, 4));
          })
          .catch(() => {});
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug]);

  const productSchema = useMemo(() => {
    if (!product) return null;
    const effective =
      product.discountPrice !== null && product.discountPrice < product.price ? product.discountPrice : product.price;
    return {
      '@context': 'https://schema.org/',
      '@type': 'Product',
      name: product.title,
      image: resolveAssetUrl(product.coverImage),
      description: product.description,
      brand: { '@type': 'Brand', name: 'ColourNest.in' },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: effective,
        availability: 'https://schema.org/InStock',
      },
      ...(product.ratingCount > 0 && {
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: product.ratingAverage || 4.8,
          reviewCount: product.ratingCount,
        },
      }),
    };
  }, [product]);

  usePageMeta({
    title: product ? `${product.title} | ColourNest.in` : 'E-Book Details | ColourNest.in',
    description: product?.description?.slice(0, 155),
    ogImage: product ? resolveAssetUrl(product.coverImage) : undefined,
    schema: productSchema,
  });

  // Preload main above-the-fold LCP product image
  useEffect(() => {
    if (!product?.coverImage) return;
    const mainImg = buildResponsiveImage(product.coverImage, [480, 720, 960]);
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = mainImg.src;
    if (mainImg.srcSet) {
      link.setAttribute('imagesrcset', mainImg.srcSet);
      link.setAttribute('imagesizes', '(max-width: 1024px) 92vw, 560px');
    }
    link.setAttribute('fetchpriority', 'high');
    document.head.appendChild(link);
    return () => {
      if (link.parentNode) link.parentNode.removeChild(link);
    };
  }, [product?.coverImage]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-5 w-28 rounded bg-purple-100/70 mb-6 animate-pulse" />
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="space-y-4 min-w-0">
            <div className="h-[380px] sm:h-[540px] lg:h-[600px] w-full rounded-[2rem] bg-purple-100/50 animate-pulse" />
            <div className="flex gap-3 pb-2">
              <div className="h-20 w-16 rounded-xl bg-purple-100/50 animate-pulse" />
              <div className="h-20 w-16 rounded-xl bg-purple-100/40 animate-pulse" />
              <div className="h-20 w-16 rounded-xl bg-purple-100/40 animate-pulse" />
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex gap-2">
              <div className="h-6 w-28 rounded-full bg-purple-100/60 animate-pulse" />
              <div className="h-6 w-36 rounded-full bg-amber-100/60 animate-pulse" />
            </div>
            <div className="h-16 sm:h-12 w-5/6 rounded-xl bg-purple-100/60 animate-pulse" />
            <div className="h-7 w-44 rounded-full bg-amber-100/60 animate-pulse" />
            <div className="h-10 w-36 rounded-xl bg-purple-100/60 animate-pulse" />
            <div className="h-12 w-full rounded-2xl bg-amber-100/50 animate-pulse" />
            <div className="grid grid-cols-3 gap-3">
              <div className="h-20 rounded-2xl bg-purple-100/40 animate-pulse" />
              <div className="h-20 rounded-2xl bg-purple-100/40 animate-pulse" />
              <div className="h-20 rounded-2xl bg-purple-100/40 animate-pulse" />
            </div>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <div className="h-12 flex-1 rounded-full bg-purple-100/60 animate-pulse" />
              <div className="h-12 flex-1 rounded-full bg-purple-200/70 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">E-Book Not Found</h1>
        <p className="mt-2 text-gray-600">This printable book may have been moved or unpublished.</p>
        <Link to="/shop" className="btn-primary mt-6">
          Browse All E-Books
        </Link>
      </div>
    );
  }

  const hasDiscount =
    product.discountPrice !== null &&
    product.discountPrice !== undefined &&
    product.discountPrice < product.price;
  const effectivePrice = hasDiscount ? product.discountPrice : product.price;
  const gallery = [product.coverImage, ...(product.previewImages || []).slice(0, 8)];
  const faqs = settings.faqs?.length ? settings.faqs : DEFAULT_PRODUCT_FAQS;

  const handleBuyNow = () => {
    addToCart(product, 1);
    navigate('/checkout');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link to="/shop" className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 hover:text-brand-purple mb-6">
        <ArrowLeft className="h-4 w-4" /> Back to Shop
      </Link>

      <div className="grid gap-8 sm:gap-10 lg:grid-cols-2">
        {/* Left: Cover & Previews */}
        <div className="space-y-4 min-w-0">
          <div className="relative w-full h-[380px] sm:h-[540px] lg:h-[600px] overflow-hidden rounded-[2rem] border border-purple-100 bg-white p-2 sm:p-4 shadow-card flex items-center justify-center">
            {(() => {
              const mainImg = buildResponsiveImage(activeImage || product.coverImage, [480, 720, 960]);
              return (
                <img
                  src={mainImg.src}
                  srcSet={mainImg.srcSet}
                  sizes="(max-width: 1024px) 92vw, 560px"
                  alt={product.title}
                  loading="eager"
                  decoding="sync"
                  fetchPriority="high"
                  className="mx-auto block max-h-full max-w-full w-auto h-auto rounded-2xl object-contain"
                />
              );
            })()}
          </div>

          {gallery.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {gallery.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImage(img)}
                  className={`h-20 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    activeImage === img ? 'border-brand-purple shadow' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={resolveAssetUrl(img, { width: 160 })}
                    alt={`Preview ${i + 1}`}
                    width="64"
                    height="80"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Details */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand-purpleLight px-3.5 py-1 text-xs font-bold text-brand-purple">
              {product.category}
            </span>
            <span className="rounded-full bg-brand-yellowLight px-3.5 py-1 text-xs font-bold text-brand-navy">
              Recommended: Ages {product.ageGroup} Years
            </span>
          </div>

          <h1 className="mt-4 heading-page">
            {product.title}
          </h1>

          {/* Rating Summary */}
          <a
            href="#reviews"
            className="mt-2.5 inline-flex items-center gap-2 rounded-full bg-amber-50/90 border border-amber-200/80 px-3 py-1 text-xs sm:text-sm font-bold text-brand-navy hover:bg-amber-100/80 transition"
          >
            <span className="inline-flex items-center gap-0.5 text-amber-500">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`h-3.5 w-3.5 ${
                    s <= Math.round(reviewStats.ratingAverage || 4.8)
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-amber-200'
                  }`}
                />
              ))}
            </span>
            <span>{(reviewStats.ratingAverage || 4.8).toFixed(1)}</span>
            <span className="text-gray-500 font-semibold">
              ({reviewStats.ratingCount || 0} reviews)
            </span>
          </a>

          {/* Price */}
          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-brand-navy">₹{effectivePrice}</span>
            {hasDiscount && (
              <>
                <span className="text-lg font-medium text-gray-400 line-through">₹{product.price}</span>
                <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-extrabold text-emerald-700">
                  Save ₹{product.price - product.discountPrice}
                </span>
              </>
            )}
          </div>

          {/* Digital Product Notice */}
          <div className="mt-5 rounded-2xl border border-amber-200 bg-brand-yellowLight/60 px-4 py-3 text-xs sm:text-sm font-bold text-brand-navy flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-amber-600 shrink-0" />
            <span>Digital Product – No Physical Item Will Be Shipped. Instant PDF Download.</span>
          </div>

          {/* Key Specs */}
          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-white border border-purple-100 p-3 text-center">
              <BookOpen className="mx-auto h-5 w-5 text-brand-purple" />
              <div className="mt-1 text-sm font-extrabold">{product.pageCount} Pages</div>
              <div className="text-[11px] text-gray-500">Printable A4</div>
            </div>
            <div className="rounded-2xl bg-white border border-purple-100 p-3 text-center">
              <FileText className="mx-auto h-5 w-5 text-brand-purple" />
              <div className="mt-1 text-sm font-extrabold">PDF Format</div>
              <div className="text-[11px] text-gray-500">High-Res Vector</div>
            </div>
            <div className="rounded-2xl bg-white border border-purple-100 p-3 text-center">
              <ShieldCheck className="mx-auto h-5 w-5 text-brand-purple" />
              <div className="mt-1 text-sm font-extrabold">Ages {product.ageGroup}</div>
              <div className="text-[11px] text-gray-500">Kid-Tested</div>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button onClick={() => addToCart(product, 1)} className="btn-secondary flex-1 py-3.5 text-base">
              <ShoppingCart className="h-5 w-5" /> Add to Cart
            </button>
            <button onClick={handleBuyNow} className="btn-primary flex-1 py-3.5 text-base">
              <Zap className="h-5 w-5" /> Buy Now — ₹{effectivePrice}
            </button>
          </div>

          {product.freeSamplePdf?.url && (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => setSampleOpen(true)}
                className="group inline-flex items-center gap-2 border-b-2 border-brand-yellow pb-1 text-sm font-bold text-brand-navy transition hover:text-brand-purple"
              >
                <Eye className="h-4 w-4 text-rose-500 transition-transform group-hover:scale-110" />
                <span>
                  See a free sample{product.freeSamplePdf.pageCount ? ` (${product.freeSamplePdf.pageCount} pages)` : ''}
                </span>
              </button>
            </div>
          )}

          {product.isAllAccessPass && (
            <div className="mt-6 rounded-2xl border border-purple-200 bg-brand-purpleLight/40 p-4 sm:p-5">
              <div className="flex items-center gap-2 font-display text-base font-bold text-brand-navy">
                <Sparkles className="h-4 w-4 text-brand-purple" /> Full Website All-Access Pass
              </div>
              <p className="mt-1.5 text-xs sm:text-sm text-gray-600">
                Includes instant PDF download access to <strong>every published e-book</strong> on ColourNest — all colouring books, activity books, and tracing worksheets in one pass!
              </p>
            </div>
          )}

          {/* Description */}
          <div className="mt-8 space-y-6">
            <div>
              <h2 className="font-display text-lg font-bold text-brand-navy">About This E-Book</h2>
              <p className="mt-2 text-sm sm:text-base leading-relaxed text-gray-600">{product.description}</p>
            </div>

            {product.learningBenefits?.length > 0 && (
              <div className="card-soft p-5">
                <h3 className="font-display text-base font-bold text-brand-navy">Learning Benefits</h3>
                <ul className="mt-3 space-y-2 text-sm text-gray-700">
                  {product.learningBenefits.map((b, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-brand-purple shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {product.whatsIncluded?.length > 0 && (
              <div className="card-soft p-5">
                <h3 className="font-display text-base font-bold text-brand-navy">What’s Included</h3>
                <ul className="mt-3 space-y-2 text-sm text-gray-700">
                  {product.whatsIncluded.map((w, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-2xl bg-brand-purpleLight/40 border border-purple-100 p-5">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-brand-navy">
                <Printer className="h-4 w-4 text-brand-purple" /> Printing Instructions
              </h3>
              <p className="mt-2 text-sm text-gray-600">{product.printingInstructions}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews & Ratings */}
      <section id="reviews" className="mt-14 sm:mt-20 pt-10 border-t border-purple-100">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-brand-purple">
              Parent Feedback
            </span>
            <h2 className="mt-1 heading-section">Customer Reviews &amp; Ratings</h2>
          </div>
          <div className="inline-flex items-center gap-2 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-2">
            <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
            <span className="text-lg font-extrabold text-brand-navy">
              {(reviewStats.ratingAverage || 4.8).toFixed(1)}
            </span>
            <span className="text-xs font-semibold text-gray-500">
              based on {reviewStats.ratingCount || 0} reviews
            </span>
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Left: Rating Breakdown & Write a Review */}
          <div className="lg:col-span-5 space-y-6">
            <div className="card-soft p-5 space-y-3">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = reviewStats.distribution?.[star] || 0;
                const total = reviewStats.ratingCount || 1;
                const pct = Math.round((count / total) * 100);
                return (
                  <div key={star} className="flex items-center gap-3 text-xs font-bold text-brand-navy">
                    <span className="w-10 shrink-0 flex items-center gap-1">
                      {star} <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    </span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-purple-100">
                      <div
                        className="h-full rounded-full bg-amber-400 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-10 text-right text-gray-500">{count}</span>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSubmittingReview(true);
                try {
                  const { data } = await api.post(`/products/${slug}/reviews`, reviewForm);
                  setReviews((prev) => [data.review, ...prev]);
                  setReviewStats((prev) => ({
                    ratingAverage: data.ratingAverage,
                    ratingCount: data.ratingCount,
                    distribution: {
                      ...prev.distribution,
                      [data.review.rating]: (prev.distribution?.[data.review.rating] || 0) + 1,
                    },
                  }));
                  setReviewForm({ name: '', rating: 5, comment: '' });
                  showToast('Thank you for your review!');
                } catch (err) {
                  showToast(err.response?.data?.message || 'Could not submit review', 'error');
                } finally {
                  setSubmittingReview(false);
                }
              }}
              className="card-soft p-5 space-y-4"
            >
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-brand-navy">
                <MessageSquarePlus className="h-4 w-4 text-brand-purple" /> Write a Review
              </h3>

              <div>
                <label className="block text-xs font-bold text-brand-navy mb-1.5">Your Rating *</label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewForm((f) => ({ ...f, rating: star }))}
                      className="p-1 transition-transform hover:scale-110"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={`h-6 w-6 ${
                          star <= reviewForm.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-brand-navy mb-1">Your Name *</label>
                <input
                  type="text"
                  required
                  value={reviewForm.name}
                  onChange={(e) => setReviewForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Priya Sharma"
                  className="input-premium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-brand-navy mb-1">Your Review *</label>
                <textarea
                  rows="3"
                  required
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                  placeholder="Share how your child enjoyed this e-book..."
                  className="input-premium"
                />
              </div>

              <button type="submit" disabled={submittingReview} className="btn-primary w-full py-2.5 text-sm">
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          </div>

          {/* Right: Reviews List */}
          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <div className="card-soft p-8 text-center text-sm text-gray-500">
                No reviews yet. Be the first parent to review this e-book!
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  {reviews.map((rev) => (
                    <div key={rev._id} className="card-soft p-4 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-sm font-bold text-brand-navy">{rev.name}</span>
                          {rev.verifiedPurchase && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              <BadgeCheck className="h-3 w-3" /> Verified Buyer
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-gray-400">
                          {new Date(rev.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`h-3.5 w-3.5 ${
                              s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="mt-2 text-xs sm:text-sm leading-relaxed text-gray-600">{rev.comment}</p>
                    </div>
                  ))}
                </div>

                {reviewPage < reviewTotalPages && (
                  <div className="pt-2 text-center">
                    <button
                      type="button"
                      disabled={loadingMoreReviews}
                      onClick={async () => {
                        setLoadingMoreReviews(true);
                        try {
                          const nextPage = reviewPage + 1;
                          const { data } = await api.get(`/products/${slug}/reviews?page=${nextPage}&limit=8`);
                          setReviews((prev) => [...prev, ...(data.reviews || [])]);
                          setReviewPage(nextPage);
                          setReviewTotalPages(data.totalPages || reviewTotalPages);
                        } finally {
                          setLoadingMoreReviews(false);
                        }
                      }}
                      className="btn-secondary px-6 py-2.5 text-xs sm:text-sm"
                    >
                      {loadingMoreReviews ? 'Loading...' : 'Load More Reviews'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      {faqs.length > 0 && (
        <section className="mt-14 sm:mt-20 pt-10 border-t border-purple-100">
          <div className="mx-auto max-w-3xl">
            <div className="text-center">
              <span className="text-xs font-extrabold uppercase tracking-wider text-brand-purple">
                Got Questions?
              </span>
              <h2 className="mt-1 heading-section">Frequently Asked Questions</h2>
              <p className="mt-2 text-sm text-gray-600">
                Everything you need to know about downloading and printing this e-book.
              </p>
            </div>

            <div className="mt-7 space-y-3">
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx} className="card-soft overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left font-display text-sm sm:text-base font-bold text-brand-navy"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-brand-purple transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-xs sm:text-sm leading-relaxed text-gray-600">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Similar Products */}
      {similarProducts.length > 0 && (
        <section className="mt-14 sm:mt-20 pt-10 border-t border-purple-100">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-brand-purple">
                Keep Exploring
              </span>
              <h2 className="mt-1 heading-section">Similar E-Books You May Like</h2>
            </div>
            <Link to="/shop" className="text-xs sm:text-sm font-bold text-brand-purple hover:underline shrink-0">
              View All →
            </Link>
          </div>
          <div className="mt-6 sm:mt-8 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
            {similarProducts.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Free Sample PDF Modal */}
      {sampleOpen && product.freeSamplePdf?.url && (
        <Suspense fallback={null}>
          <FreeSampleModal
            title={product.title}
            pageCount={product.freeSamplePdf.pageCount}
            sampleUrl={resolveAssetUrl(`/api/products/${product.slug}/sample`)}
            onClose={() => setSampleOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
