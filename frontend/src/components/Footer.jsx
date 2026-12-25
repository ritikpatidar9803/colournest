import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Instagram, Facebook } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import Logo from './Logo';

const PinterestIcon = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12.017 2C6.486 2 2 6.486 2 12.017c0 4.242 2.636 7.868 6.357 9.323-.088-.792-.167-2.008.035-2.874.182-.782 1.176-4.985 1.176-4.985s-.3-.601-.3-1.488c0-1.394.808-2.435 1.814-2.435.855 0 1.268.642 1.268 1.411 0 .86-.548 2.145-.831 3.337-.236.998.501 1.812 1.486 1.812 1.784 0 3.155-1.881 3.155-4.596 0-2.403-1.727-4.083-4.193-4.083-2.856 0-4.533 2.142-4.533 4.356 0 .863.332 1.788.747 2.291.082.1.094.187.07.289-.076.317-.246.998-.279 1.138-.044.183-.146.222-.337.134-1.257-.585-2.043-2.423-2.043-3.9 0-3.176 2.308-6.093 6.654-6.093 3.493 0 6.208 2.489 6.208 5.816 0 3.47-2.188 6.263-5.226 6.263-1.02 0-1.979-.53-2.307-1.157l-.627 2.391c-.227.876-.84 1.974-1.251 2.643.942.291 1.942.449 2.978.449 5.531 0 10.017-4.486 10.017-10.017C22.034 6.486 17.548 2 12.017 2z" />
  </svg>
);

export default function Footer() {
  const { settings } = useSettings();

  return (
    <footer className="mt-20 border-t border-purple-100 bg-white pt-14 pb-8 text-brand-navy">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <Link to="/" aria-label="ColourNest.in">
              <Logo size="md" showTagline={false} showDomain />
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-gray-600">
              Affordable, screen-free printable colouring books and educational activity e-books thoughtfully designed for
              Indian kids aged 2–6 years.
            </p>
            <div className="mt-4 flex items-center gap-3">
              <a
                href="https://www.instagram.com/colournest_in/"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-purpleLight text-brand-purple hover:bg-brand-purple hover:text-white transition"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href="https://www.facebook.com/profile.php?id=61598104587332"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-purpleLight text-brand-purple hover:bg-brand-purple hover:text-white transition"
              >
                <Facebook className="h-4 w-4" />
              </a>
              <a
                href="https://pin.it/4BUeEVRI6"
                target="_blank"
                rel="noreferrer"
                aria-label="Pinterest"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-purpleLight text-brand-purple hover:bg-brand-purple hover:text-white transition"
              >
                <PinterestIcon className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Explore */}
          <div>
            <h4 className="font-display text-base font-bold">Explore</h4>
            <ul className="mt-3 space-y-2 text-sm text-gray-600">
              <li><Link to="/shop" className="hover:text-brand-purple">All Printable E-Books</Link></li>
              <li><Link to="/shop?ageGroup=2-3" className="hover:text-brand-purple">Ages 2–3 Years</Link></li>
              <li><Link to="/shop?ageGroup=3-4" className="hover:text-brand-purple">Ages 3–4 Years</Link></li>
              <li><Link to="/shop?ageGroup=4-5" className="hover:text-brand-purple">Ages 4–5 Years</Link></li>
              <li><Link to="/shop?ageGroup=5-6" className="hover:text-brand-purple">Ages 5–6 Years</Link></li>
              <li><Link to="/account" className="hover:text-brand-purple">My Downloads</Link></li>
            </ul>
          </div>

          {/* Policies */}
          <div>
            <h4 className="font-display text-base font-bold">Policies &amp; Info</h4>
            <ul className="mt-3 space-y-2 text-sm text-gray-600">
              <li><Link to="/about" className="hover:text-brand-purple">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-brand-purple">Contact Us</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-brand-purple">Privacy Policy</Link></li>
              <li><Link to="/terms-and-conditions" className="hover:text-brand-purple">Terms &amp; Conditions</Link></li>
              <li><Link to="/refund-policy" className="hover:text-brand-purple">Refund &amp; Cancellation Policy</Link></li>
              <li><Link to="/shipping-policy" className="hover:text-brand-purple">Shipping &amp; Digital Delivery</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-display text-base font-bold">Get in Touch</h4>
            <ul className="mt-3 space-y-3 text-sm text-gray-600">
              <li className="flex items-start gap-2.5">
                <Mail className="h-4 w-4 text-brand-purple shrink-0 mt-0.5" />
                <span>{settings.contactEmail || 'jimmyindia.com@gmail.com'}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="h-4 w-4 text-brand-purple shrink-0 mt-0.5" />
                <span>{settings.contactPhone || '+91 72250 24571'}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-brand-purple shrink-0 mt-0.5" />
                <span>{settings.contactAddress || 'Ratlam, Madhya Pradesh, 457001, India'}</span>
              </li>
            </ul>
            <div className="mt-4 rounded-2xl bg-brand-yellowLight/70 px-3.5 py-2.5 text-xs font-semibold text-brand-navy">
              📄 All products are digital PDF downloads. No physical shipping.
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-purple-100 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500">
          <p>&copy; {new Date().getFullYear()} ColourNest.in. All rights reserved.</p>
          <p>Made with 💜 for curious little minds across India</p>
        </div>
      </div>
    </footer>
  );
}
