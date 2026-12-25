import { Link } from 'react-router-dom';
import { Heart, Sparkles, Printer, ShieldCheck } from 'lucide-react';
import { usePageMeta } from '../utils/seo';

export default function AboutPage() {
  usePageMeta({
    title: 'About Us | ColourNest.in',
    description: 'Learn how ColourNest helps Indian parents spark screen-free creativity for kids aged 2–6.',
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <div className="rounded-[2.2rem] bg-gradient-to-br from-brand-purpleLight via-brand-pinkLight/60 to-brand-yellowLight p-8 sm:p-14 text-center">
        <span className="rounded-full bg-white px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-brand-purple">
          Our Story
        </span>
        <h1 className="mt-4 font-display text-4xl sm:text-5xl font-bold text-brand-navy">
          Screen-Free Joy for Little Hands
        </h1>
        <p className="mt-4 max-w-2xl mx-auto text-base sm:text-lg text-gray-700 leading-relaxed">
          ColourNest.in was born with a simple mission: make high-quality, educational colouring books and activity
          printables affordable and instantly accessible to every family across India.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="card-soft p-6">
          <Heart className="h-8 w-8 text-brand-pink" />
          <h2 className="mt-4 font-display text-xl font-bold">Made for Ages 2–6</h2>
          <p className="mt-2 text-sm text-gray-600 leading-relaxed">
            Every page is thoughtfully illustrated with age-appropriate line weights, joyful characters, and calm layouts
            that don’t overwhelm young eyes.
          </p>
        </div>
        <div className="card-soft p-6">
          <Printer className="h-8 w-8 text-brand-purple" />
          <h2 className="mt-4 font-display text-xl font-bold">Print &amp; Reuse Anytime</h2>
          <p className="mt-2 text-sm text-gray-600 leading-relaxed">
            No waiting for shipping, no torn pages wasted. Print a fresh sheet in seconds whenever your child wants to
            try new colours.
          </p>
        </div>
        <div className="card-soft p-6">
          <ShieldCheck className="h-8 w-8 text-emerald-500" />
          <h2 className="mt-4 font-display text-xl font-bold">Parent-First Simplicity</h2>
          <p className="mt-2 text-sm text-gray-600 leading-relaxed">
            Pocket-friendly INR pricing, instant UPI/card checkout via Razorpay, and lifetime access to your downloads.
          </p>
        </div>
      </div>

      <div className="card-soft p-8 text-center">
        <Sparkles className="mx-auto h-8 w-8 text-brand-purple" />
        <h2 className="mt-3 font-display text-2xl font-bold">Ready to Spark Creativity?</h2>
        <p className="mt-2 text-sm text-gray-600">Browse our curated collection of printable PDF books.</p>
        <Link to="/shop" className="btn-primary mt-5">
          Explore E-Books
        </Link>
      </div>
    </div>
  );
}
