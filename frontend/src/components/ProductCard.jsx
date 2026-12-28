import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShoppingBag, ShoppingCart, BookOpen, Sparkles } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { resolveAssetUrl } from '../services/api';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [imgLoaded, setImgLoaded] = useState(false);

  const hasDiscount =
    product.discountPrice !== null &&
    product.discountPrice !== undefined &&
    product.discountPrice < product.price;
  const effectivePrice = hasDiscount ? product.discountPrice : product.price;
  const discountPct = hasDiscount ? Math.round(((product.price - product.discountPrice) / product.price) * 100) : 0;

  const handleBuyNow = () => {
    addToCart(product, 1);
    navigate('/checkout');
  };

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className="card-soft group flex h-full flex-col overflow-hidden p-2.5 sm:p-3.5 hover:border-brand-purple/40 hover:shadow-soft"
    >
      {/* Cover Image */}
      <Link
        to={`/product/${product.slug}`}
        className="relative block aspect-[4/4.4] w-full overflow-hidden rounded-xl sm:rounded-2xl bg-brand-purpleLight/35"
      >
        <img
          src={resolveAssetUrl(product.coverImage)}
          alt={product.title}
          loading="lazy"
          decoding="async"
          onLoad={() => setImgLoaded(true)}
          className={`h-full w-full object-cover transition-all duration-500 group-hover:scale-105 ${
            imgLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.02]'
          }`}
        />
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {hasDiscount && (
            <span className="rounded-full bg-brand-purple px-2 py-0.5 text-[10px] sm:text-[11px] font-extrabold text-white shadow-sm">
              {discountPct}% OFF
            </span>
          )}
          {product.isCombo && (
            <span className="rounded-full bg-brand-pink px-2 py-0.5 text-[10px] sm:text-[11px] font-extrabold text-brand-navy shadow-sm">
              Combo Pack
            </span>
          )}
          {product.bestseller && (
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-brand-yellow px-2.5 py-0.5 text-[11px] font-extrabold text-brand-navy shadow-sm">
              <Sparkles className="h-3 w-3" /> Bestseller
            </span>
          )}
        </div>
        <span className="absolute bottom-2 right-2 rounded-full bg-white/95 px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-brand-navy shadow-sm backdrop-blur-sm">
          {product.ageGroup} yrs
        </span>
      </Link>

      {/* Info */}
      <div className="mt-2.5 sm:mt-3.5 flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-1.5 text-[10px] sm:text-[11px] font-bold">
          <span className="truncate rounded-full bg-brand-purpleLight/60 px-2 py-0.5 text-brand-purple">
            {product.category}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 shrink-0 text-gray-500">
            <BookOpen className="h-3.5 w-3.5 text-brand-purple/70" /> {product.pageCount}p
          </span>
        </div>

        <Link
          to={`/product/${product.slug}`}
          title={product.title}
          className="mt-1.5 sm:mt-2 line-clamp-2 min-h-[2.35rem] sm:min-h-[2.75rem] font-sans text-[13px] sm:text-[15px] font-extrabold leading-snug tracking-tight text-brand-navy hover:text-brand-purple transition-colors"
        >
          {product.title}
        </Link>

        {/* Pricing */}
        <div className="mt-auto pt-2 sm:pt-3 flex items-baseline gap-1.5 sm:gap-2">
          <span className="text-base sm:text-xl font-extrabold text-brand-navy">₹{effectivePrice}</span>
          {hasDiscount && (
            <span className="text-xs sm:text-sm font-medium text-gray-400 line-through">₹{product.price}</span>
          )}
          <span className="hidden sm:inline-block ml-auto text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
            Instant PDF
          </span>
        </div>

        {/* Actions */}
        <div className="mt-2.5 sm:mt-3.5 flex items-center gap-1.5 sm:gap-2 pt-2.5 sm:pt-3 border-t border-purple-50">
          <button
            onClick={handleBuyNow}
            className="flex-1 inline-flex items-center justify-center gap-1 rounded-full bg-brand-purple px-2.5 sm:px-3 py-2 sm:py-2.5 text-[11px] sm:text-xs font-bold text-white transition hover:bg-brand-purpleDark"
          >
            <ShoppingBag className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> Buy Now
          </button>
          <Link
            to={`/product/${product.slug}`}
            className="hidden sm:inline-flex items-center justify-center rounded-full border border-purple-200 bg-brand-purpleLight/30 px-3.5 py-2.5 text-xs font-bold text-brand-navy transition hover:bg-brand-purpleLight"
          >
            Details
          </Link>
          <button
            type="button"
            onClick={() => addToCart(product, 1)}
            title="Add to Cart"
            aria-label="Add to Cart"
            className="inline-flex items-center justify-center rounded-full border border-purple-200 bg-white p-2 sm:p-2.5 text-brand-purple transition hover:bg-brand-purple hover:text-white"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
