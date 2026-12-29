import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Download,
  IndianRupee,
  Printer,
  Sparkles,
  Heart,
  CheckCircle2,
  Star,
  ChevronDown,
  Mail,
} from 'lucide-react';
import api from '../services/api';
import { useSettings } from '../context/SettingsContext';
import { useCart } from '../context/CartContext';
import { usePageMeta } from '../utils/seo';
import HeroIllustration from '../components/HeroIllustration';
import ProductCard from '../components/ProductCard';
import Reveal from '../components/Reveal';

const AGE_CARDS = [
  {
    age: '2-3',
    label: 'Ages 2–3 Years',
    subtitle: 'Big Bold Shapes & First Crayons',
    emoji: '🧸',
    bg: 'bg-brand-pinkLight/70 border-pink-200',
  },
  {
    age: '3-4',
    label: 'Ages 3–4 Years',
    subtitle: 'ABCs, Numbers & Tracing Fun',
    emoji: '🎨',
    bg: 'bg-brand-yellowLight/80 border-amber-200',
  },
  {
    age: '4-5',
    label: 'Ages 4–5 Years',
    subtitle: 'Mazes, Festivals & Logic Games',
    emoji: '🚀',
    bg: 'bg-brand-purpleLight/70 border-purple-200',
  },
  {
    age: '5-6',
    label: 'Ages 5–6 Years',
    subtitle: 'School Readiness & Mega Packs',
    emoji: '🌟',
    bg: 'bg-emerald-50 border-emerald-200',
  },
];

const WHY_CHOOSE = [
  {
    icon: Download,
    title: 'Instant PDF Download',
    desc: 'Receive your printable e-books seconds after payment—no waiting for courier delivery.',
    color: 'bg-brand-purpleLight text-brand-purple',
  },
  {
    icon: IndianRupee,
    title: 'Affordable Pricing',
    desc: 'Thoughtful activity packs starting at just ₹89 so every Indian family can enjoy quality learning.',
    color: 'bg-brand-yellowLight text-amber-700',
  },
  {
    icon: Printer,
    title: 'Print Anytime',
    desc: 'Print at home or a local print shop on A4 sheets—reprint favourite pages whenever you need.',
    color: 'bg-brand-pinkLight text-pink-700',
  },
  {
    icon: Sparkles,
    title: 'Fun Learning Activities',
    desc: 'Screen-free colouring, tracing, counting, and puzzles that keep little minds happily engaged.',
    color: 'bg-emerald-50 text-emerald-700',
  },
  {
    icon: Heart,
    title: 'Designed for Young Kids',
    desc: 'Age-appropriate line thickness, clutter-free layouts, and cheerful themes made for ages 2–6.',
    color: 'bg-sky-50 text-sky-700',
  },
];

const HOW_IT_WORKS = [
  { step: '01', title: 'Choose your favourite book', desc: 'Browse by age group or learning category.' },
  { step: '02', title: 'Complete secure payment', desc: 'Pay safely with UPI, Cards, or NetBanking via Razorpay.' },
  { step: '03', title: 'Download your PDF instantly', desc: 'Get immediate download buttons & email delivery.' },
  { step: '04', title: 'Print and enjoy!', desc: 'Grab crayons or pencils and watch creativity bloom.' },
];

export default function HomePage() {
  const { settings } = useSettings();
  const { showToast } = useCart();
  const [bestsellers, setBestsellers] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const homeSchema = useMemo(() => {
    const schemas = [
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'ColourNest.in',
        url: 'https://www.colournest.in',
        logo: 'https://www.colournest.in/logo.png',
        email: settings.contactEmail || 'jimmyindia.com@gmail.com',
        telephone: settings.contactPhone || '+91 72250 24571',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Ratlam',
          addressRegion: 'MP',
          postalCode: '457001',
          addressCountry: 'IN',
        },
        sameAs: [
          settings.socialLinks?.instagram,
          settings.socialLinks?.facebook,
          settings.socialLinks?.pinterest,
        ].filter(Boolean),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'ColourNest.in',
        url: 'https://www.colournest.in',
        potentialAction: {
          '@type': 'SearchAction',
          target: 'https://www.colournest.in/shop?search={search_term_string}',
          'query-input': 'required name=search_term_string',
        },
      },
    ];
    if (settings.faqs?.length) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: settings.faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      });
    }
    return schemas;
  }, [settings]);

  usePageMeta({
    title: 'ColourNest.in – Kids Coloring & Colouring E-Books | Printable Kids Activity Books India',
    description:
      'Shop affordable kids coloring books, printable colour books, tracing worksheets, and kids activity e-books for ages 2–6 in India. Instant PDF download.',
    schema: homeSchema,
  });

  useEffect(() => {
    api
      .get('/products?bestseller=true&limit=8')
      .then((res) => setBestsellers(res.data.products || []))
      .catch(() => {})
      .finally(() => setLoadingProducts(false));
  }, []);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!newsletterEmail) return;
    setSubscribing(true);
    try {
      const { data } = await api.post('/settings/subscribe', { email: newsletterEmail });
      showToast(data.message);
      setNewsletterEmail('');
    } catch (err) {
      showToast(err.response?.data?.message || 'Subscription failed', 'error');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-6 pb-12 sm:pt-14 sm:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-8 sm:gap-10 lg:grid-cols-2">
            <div className="text-center lg:text-left">
              <span className="inline-flex items-center gap-2 rounded-full bg-brand-yellowLight px-3.5 py-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-wide text-brand-navy">
                ✨ Printable PDF E-Books for Ages 2–6
              </span>
              <h1 className="mt-4 sm:mt-5 heading-hero">
                {settings.heroHeading || 'Little Hands, Big Creativity!'}
              </h1>
              <p className="mt-3.5 sm:mt-5 mx-auto lg:mx-0 max-w-xl text-lead">
                {settings.heroSubheading ||
                  'Discover fun-filled colouring books and printable activities designed to make learning exciting for little ones.'}
              </p>

              <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3">
                <Link to="/shop" className="btn-primary text-sm sm:text-base px-6 py-3.5 justify-center">
                  Explore E-Books <ArrowRight className="h-4 w-4" />
                </Link>
                <a href="#bestsellers" className="btn-secondary text-sm sm:text-base px-6 py-3.5 justify-center">
                  Browse Bestsellers
                </a>
              </div>

              <div className="mt-6 sm:mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs sm:text-sm font-semibold text-gray-600">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-brand-purple shrink-0" /> Instant PDF Download
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-brand-purple shrink-0" /> Affordable Prices
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-brand-purple shrink-0" /> Print Unlimited Times
                </span>
              </div>
            </div>

            <HeroIllustration />
          </div>
        </div>
      </section>

      {/* Shop by Age */}
      <Reveal>
        <section className="py-14 bg-white/70 border-y border-purple-100/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="heading-section">Shop by Age Group</h2>
            <p className="mt-2 text-sm sm:text-base text-gray-600">
              Every child learns at their own pace. Pick books tailored to your little one’s stage.
            </p>
          </div>

          <div className="mt-7 sm:mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {AGE_CARDS.map((card) => (
              <Link
                key={card.age}
                to={`/shop?ageGroup=${card.age}`}
                className={`group rounded-2xl sm:rounded-3xl border p-4 sm:p-6 transition-all hover:-translate-y-1 hover:shadow-soft ${card.bg}`}
              >
                <div className="text-2xl sm:text-4xl">{card.emoji}</div>
                <h3 className="mt-2.5 sm:mt-4 font-display text-base sm:text-xl font-bold text-brand-navy group-hover:text-brand-purple">
                  {card.label}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-gray-600 line-clamp-2">{card.subtitle}</p>
                <span className="mt-3 sm:mt-4 inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-brand-purple">
                  Explore <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      </Reveal>

      {/* Bestselling E-Books */}
      <Reveal delay={0.05}>
        <section id="bestsellers" className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-brand-purple">
                Parent Favourites
              </span>
              <h2 className="mt-1 heading-section">
                Bestselling E-Books
              </h2>
            </div>
            <Link to="/shop" className="btn-secondary">
              View All E-Books <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingProducts ? (
            <div className="mt-7 sm:mt-10 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
              {[...Array(8)].map((_, idx) => (
                <div key={idx} className="card-soft p-2.5 sm:p-3.5 space-y-3 animate-pulse">
                  <div className="aspect-[4/4.4] w-full rounded-xl sm:rounded-2xl bg-purple-100/50" />
                  <div className="h-4 w-20 rounded-full bg-purple-100/60" />
                  <div className="h-10 w-full rounded-lg bg-purple-100/50" />
                  <div className="h-6 w-24 rounded-lg bg-purple-100/60" />
                  <div className="h-9 w-full rounded-full bg-purple-100/50" />
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-7 sm:mt-10 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
              {bestsellers.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>
      </Reveal>

      {/* Why Choose ColourNest */}
      <Reveal delay={0.05}>
        <section className="py-16 bg-gradient-to-b from-brand-purpleLight/35 to-brand-bg">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="heading-section">
              Why Parents Love ColourNest
            </h2>
            <p className="mt-2 text-gray-600">
              Built for busy parents who want meaningful, screen-free creativity without breaking the bank.
            </p>
          </div>

          <div className="mt-8 sm:mt-12 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-5">
            {WHY_CHOOSE.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`card-soft p-4 sm:p-6 text-center flex flex-col items-center ${
                    idx === WHY_CHOOSE.length - 1 ? 'col-span-2 lg:col-span-1' : ''
                  }`}
                >
                  <div className={`flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl sm:rounded-2xl ${item.color}`}>
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                  </div>
                  <h3 className="mt-3 sm:mt-4 font-display text-sm sm:text-lg font-bold text-brand-navy">{item.title}</h3>
                  <p className="mt-1 sm:mt-2 text-[11px] sm:text-xs leading-relaxed text-gray-600">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      </Reveal>

      {/* How It Works */}
      <Reveal delay={0.05}>
        <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="heading-section">How It Works</h2>
            <p className="mt-2 text-gray-600">From checkout to crayons in under 2 minutes.</p>
          </div>

          <div className="mt-8 sm:mt-12 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
            {HOW_IT_WORKS.map((step) => (
              <div key={step.step} className="card-soft relative p-4 sm:p-6">
                <span className="inline-flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-xl sm:rounded-2xl bg-brand-yellow font-display text-xs sm:text-base font-bold text-brand-navy">
                  {step.step}
                </span>
                <h3 className="mt-3 sm:mt-4 font-display text-sm sm:text-lg font-bold text-brand-navy">{step.title}</h3>
                <p className="mt-1 text-xs sm:text-sm text-gray-600">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      </Reveal>

      {/* Testimonials */}
      {settings.testimonials?.length > 0 && (
        <section className="py-16 bg-white/80 border-y border-purple-100/70">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <h2 className="heading-section">
                Happy Parents Across India
              </h2>
              <p className="mt-2 text-gray-600">Trusted by thousands of families for daily creative play.</p>
            </div>

            <div className="mt-8 sm:mt-10 flex overflow-x-auto snap-x snap-mandatory gap-4 pb-3 md:pb-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible">
              {settings.testimonials.map((t, idx) => (
                <div key={idx} className="card-soft snap-start shrink-0 w-[82%] sm:w-[60%] md:w-auto p-5 sm:p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex gap-1 text-amber-400">
                      {[...Array(t.rating || 5)].map((_, s) => (
                        <Star key={s} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-gray-700">“{t.comment}”</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-purple-50">
                    <div className="font-bold text-sm text-brand-navy">{t.name}</div>
                    <div className="text-xs text-gray-500">
                      {t.childAge} &bull; {t.city}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ Section */}
      {settings.faqs?.length > 0 && (
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h2 className="heading-section">
                Frequently Asked Questions
              </h2>
              <p className="mt-2 text-gray-600">Everything you need to know about our printable PDF books.</p>
            </div>

            <div className="mt-10 space-y-3">
              {settings.faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx} className="card-soft overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="flex w-full items-center justify-between px-6 py-4 text-left font-display text-base font-bold text-brand-navy"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`h-5 w-5 text-brand-purple transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 text-sm leading-relaxed text-gray-600">{faq.answer}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Newsletter */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-[2.2rem] bg-gradient-to-r from-brand-purple to-[#A78BFA] p-8 sm:p-12 text-center text-white shadow-soft">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20">
            <Mail className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-2xl sm:text-3xl font-bold">
            Get Free Sample Worksheets &amp; New Launches!
          </h2>
          <p className="mt-2 text-sm sm:text-base text-purple-100 max-w-xl mx-auto">
            Join Indian parents receiving weekend printable freebies and special bundle discounts.
          </p>
          <form onSubmit={handleSubscribe} className="mt-6 flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 rounded-full px-5 py-3 text-sm text-brand-navy placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-brand-yellow/60"
            />
            <button
              type="submit"
              disabled={subscribing}
              className="rounded-full bg-brand-yellow px-6 py-3 text-sm font-extrabold text-brand-navy transition hover:brightness-95 disabled:opacity-60"
            >
              {subscribing ? 'Joining...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
