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
  Layers,
  ChevronDown,
} from 'lucide-react';
import api, { resolveAssetUrl } from '../services/api';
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
  const { addToCart } = useCart();
  const { settings } = useSettings();

  const [product, setProduct] = useState(null);
  const [similarProducts, setSimilarProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sampleOpen, setSampleOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [activeImage, setActiveImage] = useState('');

  useEffect(() => {
    setLoading(true);
    setSimilarProducts([]);
    api
      .get(`/products/${slug}`)
      .then((res) => {
        const prod = res.data.product;
        setProduct(prod);
        setActiveImage(prod.coverImage);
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
    };
  }, [product]);

  usePageMeta({
    title: product ? `${product.title} | ColourNest.in` : 'E-Book Details | ColourNest.in',
    description: product?.description?.slice(0, 155),
    ogImage: product ? resolveAssetUrl(product.coverImage) : undefined,
    schema: productSchema,
  });

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-14">
        <div className="h-96 animate-pulse rounded-3xl bg-purple-100/50" />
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
    <div className="mx-auto max-w-7xl px-4 pt-6 pb-24 sm:px-6 lg:px-8 md:py-10">
      <Link to="/shop" className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 hover:text-brand-purple mb-6">
        <ArrowLeft className="h-4 w-4" /> Back to Shop
      </Link>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Left: Cover & Previews */}
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-[2rem] border border-purple-100 bg-white p-3 sm:p-4 shadow-card">
            <img
              src={resolveAssetUrl(activeImage || product.coverImage)}
              alt={product.title}
              className="mx-auto w-full h-auto max-h-[720px] rounded-2xl object-contain"
            />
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
                  <img src={resolveAssetUrl(img)} alt={`Preview ${i + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Details */}
        <div>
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

          {product.isCombo && product.comboProducts?.length > 0 && (
            <div className="mt-6 rounded-2xl border border-pink-200 bg-pink-50/50 p-4 sm:p-5">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-brand-navy">
                <Layers className="h-4 w-4 text-brand-purple" /> Books Included in This Combo ({product.comboProducts.length})
              </h2>
              <div className="mt-3 space-y-2.5">
                {product.comboProducts.map((book) => (
                  <Link
                    key={book._id}
                    to={`/product/${book.slug}`}
                    className="flex items-center gap-3 rounded-xl bg-white p-2.5 border border-purple-100 hover:border-brand-purple transition"
                  >
                    <img
                      src={resolveAssetUrl(book.coverImage)}
                      alt={book.title}
                      className="h-12 w-10 rounded-lg object-cover shrink-0 bg-purple-50"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-bold text-brand-navy truncate">{book.title}</div>
                      <div className="text-[11px] text-gray-500">
                        Ages {book.ageGroup} yrs &bull; {book.pageCount} pages
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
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

      {/* Fixed Mobile Bottom Action Bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 border-t border-purple-100 bg-white/95 px-3 py-2.5 backdrop-blur-md shadow-[0_-8px_24px_rgba(37,35,58,0.08)] md:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-2.5">
          <button
            type="button"
            onClick={() => addToCart(product, 1)}
            className="btn-secondary flex-1 py-2.5 text-xs font-bold"
          >
            <ShoppingCart className="h-4 w-4" /> Add to Cart
          </button>
          <button
            type="button"
            onClick={handleBuyNow}
            className="btn-primary flex-1 py-2.5 text-xs font-bold"
          >
            <Zap className="h-4 w-4" /> Buy Now — ₹{effectivePrice}
          </button>
        </div>
      </div>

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
