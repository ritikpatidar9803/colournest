import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { usePageMeta } from '../utils/seo';

export default function NotFoundPage() {
  usePageMeta({ title: '404 – Page Not Found | ColourNest.in' });

  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <div className="text-6xl">🖍️</div>
      <h1 className="mt-4 font-display text-5xl font-bold text-brand-purple">404</h1>
      <h2 className="mt-2 font-display text-2xl font-bold text-brand-navy">Oops! Page Coloured Outside the Lines</h2>
      <p className="mt-2 text-sm text-gray-600">
        The page you’re looking for doesn’t exist or may have been moved.
      </p>
      <Link to="/" className="btn-primary mt-6">
        <ArrowLeft className="h-4 w-4" /> Back to ColourNest Home
      </Link>
    </div>
  );
}
