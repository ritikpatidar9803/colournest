import { Link } from 'react-router-dom';
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag, FileText } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { resolveAssetUrl } from '../services/api';
import { usePageMeta } from '../utils/seo';

export default function CartPage() {
  const { items, removeFromCart, updateQuantity, subtotal, originalTotal } = useCart();
  const savings = Math.max(0, originalTotal - subtotal);

  usePageMeta({
    title: 'Your Cart | ColourNest.in',
    description: 'Review your selected printable kids colouring e-books before instant checkout.',
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold text-brand-navy">Your Shopping Cart</h1>

      {items.length === 0 ? (
        <div className="card-soft mt-8 p-12 text-center">
          <ShoppingBag className="mx-auto h-12 w-12 text-brand-purple/60" />
          <h2 className="mt-4 font-display text-2xl font-bold">Your cart is empty</h2>
          <p className="mt-2 text-sm text-gray-600">
            Explore our printable colouring books and learning packs for kids aged 2–6.
          </p>
          <Link to="/shop" className="btn-primary mt-6">
            Browse E-Books <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          {/* Items */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => (
              <div key={item._id} className="card-soft flex flex-col sm:flex-row items-center gap-4 p-4">
                <Link to={`/product/${item.slug}`} className="h-28 w-24 shrink-0 overflow-hidden rounded-2xl bg-purple-50">
                  <img
                    src={resolveAssetUrl(item.coverImage)}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                </Link>
                <div className="flex-1 text-center sm:text-left">
                  <Link to={`/product/${item.slug}`} className="font-display text-lg font-bold text-brand-navy hover:text-brand-purple">
                    {item.title}
                  </Link>
                  <div className="mt-1 text-xs font-medium text-gray-500">
                    Ages {item.ageGroup} yrs &bull; {item.pageCount} Pages &bull; Printable PDF
                  </div>
                  <div className="mt-2 flex items-baseline justify-center sm:justify-start gap-2">
                    <span className="text-lg font-extrabold text-brand-navy">₹{item.effectivePrice}</span>
                    {item.price > item.effectivePrice && (
                      <span className="text-xs text-gray-400 line-through">₹{item.price}</span>
                    )}
                  </div>
                </div>

                {/* Quantity & Remove */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center rounded-full border border-purple-200 bg-brand-bg px-2 py-1">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item._id, Math.max(1, item.quantity - 1))}
                      className="p-1 text-gray-600 hover:text-brand-purple"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item._id, item.quantity + 1)}
                      className="p-1 text-gray-600 hover:text-brand-purple"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item._id)}
                    className="rounded-full p-2 text-rose-500 hover:bg-rose-50"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="card-soft h-fit p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-brand-navy">Order Summary</h2>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span className="font-semibold text-brand-navy">₹{subtotal}</span>
              </div>
              {savings > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Instant Savings</span>
                  <span>-₹{savings}</span>
                </div>
              )}
              <div className="flex justify-between text-gray-600">
                <span>Shipping Fee</span>
                <span className="font-bold text-emerald-600">₹0 (Digital PDF)</span>
              </div>
              <div className="border-t border-purple-100 pt-3 flex justify-between text-base font-extrabold text-brand-navy">
                <span>Total</span>
                <span>₹{subtotal}</span>
              </div>
            </div>

            <div className="rounded-2xl bg-brand-yellowLight/60 p-3 text-xs font-semibold text-brand-navy flex items-center gap-2">
              <FileText className="h-4 w-4 text-amber-600 shrink-0" />
              <span>Coupon codes can be applied on the next step.</span>
            </div>

            <Link to="/checkout" className="btn-primary w-full py-3.5 text-base">
              Proceed to Checkout <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
