import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ShoppingCart, Menu, X, User, ChevronDown, ShieldCheck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import Logo from './Logo';

const CATEGORIES = [
  'Colouring Books',
  'Activity Books',
  'Tracing Worksheets',
  'Number Activities',
  'Alphabet Books',
  'Educational Printables',
];

export default function Navbar() {
  const { itemCount } = useCart();
  const { user } = useAuth();
  const { settings } = useSettings();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);

  const navLinkClass = ({ isActive }) =>
    `text-sm font-semibold transition-colors ${
      isActive ? 'text-brand-purple' : 'text-brand-navy hover:text-brand-purple'
    }`;

  return (
    <header className="sticky top-0 z-40">
      {/* Announcement Bar */}
      {settings.announcementActive !== false && (
        <div className="bg-brand-purple px-4 py-2 text-center text-xs sm:text-sm font-semibold text-white">
          <span className="inline-flex items-center gap-1.5">
            <span>🎨</span>
            <span>{settings.announcementText || 'Fun Learning Starts Here! Affordable Printable E-Books for Kids.'}</span>
          </span>
        </div>
      )}

      {/* Main Nav */}
      <div className="border-b border-purple-100 bg-brand-bg/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link to="/" aria-label="ColourNest Home">
            <Logo size="md" showTagline />
          </Link>

          {/* Desktop Links */}
          <nav className="hidden md:flex items-center gap-7">
            <NavLink to="/" className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/shop" className={navLinkClass}>
              Shop
            </NavLink>

            {/* Categories Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setCatOpen(true)}
              onMouseLeave={() => setCatOpen(false)}
            >
              <button
                type="button"
                onClick={() => setCatOpen((o) => !o)}
                className="inline-flex items-center gap-1 text-sm font-semibold text-brand-navy hover:text-brand-purple"
              >
                Categories <ChevronDown className="h-4 w-4" />
              </button>
              {catOpen && (
                <div className="absolute left-0 top-full pt-2 w-56">
                  <div className="rounded-2xl border border-purple-100 bg-white p-2 shadow-soft">
                    {CATEGORIES.map((cat) => (
                      <Link
                        key={cat}
                        to={`/shop?category=${encodeURIComponent(cat)}`}
                        onClick={() => setCatOpen(false)}
                        className="block rounded-xl px-3.5 py-2 text-sm font-medium text-brand-navy hover:bg-brand-purpleLight/60 hover:text-brand-purple"
                      >
                        {cat}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <NavLink to="/about" className={navLinkClass}>
              About Us
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              Contact
            </NavLink>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5">
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-brand-yellow px-3.5 py-2 text-xs font-bold text-brand-navy hover:brightness-95"
              >
                <ShieldCheck className="h-4 w-4" /> Admin
              </Link>
            )}

            <Link
              to={user ? '/account' : '/login'}
              className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-brand-navy hover:border-brand-purple hover:text-brand-purple transition-colors"
            >
              <User className="h-4 w-4" />
              <span className="hidden sm:inline">{user ? user.name.split(' ')[0] : 'Account'}</span>
            </Link>

            <Link
              to="/cart"
              aria-label="Shopping Cart"
              className="relative inline-flex items-center justify-center rounded-full bg-brand-purple p-2.5 text-white shadow-soft hover:bg-brand-purpleDark transition-colors"
            >
              <ShoppingCart className="h-4 w-4 sm:h-5 sm:w-5" />
              {itemCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand-yellow text-[11px] font-extrabold text-brand-navy shadow">
                  {itemCount}
                </span>
              )}
            </Link>

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="md:hidden rounded-xl p-2 text-brand-navy hover:bg-purple-50"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-purple-100 bg-white px-4 py-4 space-y-2">
            <Link to="/" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2 font-semibold hover:bg-purple-50">
              Home
            </Link>
            <Link to="/shop" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2 font-semibold hover:bg-purple-50">
              Shop All E-Books
            </Link>
            <div className="px-3 py-1">
              <div className="text-xs font-bold uppercase text-gray-400 mb-1">Categories</div>
              <div className="grid grid-cols-2 gap-1.5">
                {CATEGORIES.map((cat) => (
                  <Link
                    key={cat}
                    to={`/shop?category=${encodeURIComponent(cat)}`}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-brand-purpleLight/40 px-2.5 py-1.5 text-xs font-semibold text-brand-navy"
                  >
                    {cat}
                  </Link>
                ))}
              </div>
            </div>
            <Link to="/about" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2 font-semibold hover:bg-purple-50">
              About Us
            </Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2 font-semibold hover:bg-purple-50">
              Contact
            </Link>
            {user?.role === 'admin' && (
              <Link to="/admin" onClick={() => setMobileOpen(false)} className="block rounded-xl bg-brand-yellow/60 px-3 py-2 font-bold">
                Admin Dashboard
              </Link>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
