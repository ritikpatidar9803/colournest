import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import api from '../services/api';
import { usePageMeta } from '../utils/seo';
import ProductCard from '../components/ProductCard';

const AGE_GROUPS = [
  { value: 'all', label: 'All Ages (2–6)' },
  { value: '2-3', label: 'Ages 2–3' },
  { value: '3-4', label: 'Ages 3–4' },
  { value: '4-5', label: 'Ages 4–5' },
  { value: '5-6', label: 'Ages 5–6' },
];

const CATEGORIES = [
  'all',
  'Colouring Books',
  'Activity Books',
  'Tracing Worksheets',
  'Number Activities',
  'Alphabet Books',
  'Educational Printables',
];

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mobileFilters, setMobileFilters] = useState(false);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [ageGroup, setAgeGroup] = useState(searchParams.get('ageGroup') || 'all');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'popular');
  const [onlyBestseller, setOnlyBestseller] = useState(searchParams.get('bestseller') === 'true');

  usePageMeta({
    title: 'Shop Printable Kids E-Books | ColourNest.in',
    description: 'Browse all printable colouring books, tracing worksheets, alphabet & number activity packs for ages 2–6.',
  });

  // Sync when URL query params change from Navbar
  useEffect(() => {
    setAgeGroup(searchParams.get('ageGroup') || 'all');
    setCategory(searchParams.get('category') || 'all');
  }, [searchParams]);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        if (ageGroup !== 'all') params.set('ageGroup', ageGroup);
        if (category !== 'all') params.set('category', category);
        if (maxPrice) params.set('maxPrice', maxPrice);
        if (sort) params.set('sort', sort);
        if (onlyBestseller) params.set('bestseller', 'true');

        const { data } = await api.get(`/products?${params.toString()}`);
        setProducts(data.products || []);
      } catch {
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    const t = setTimeout(fetchProducts, 200);
    return () => clearTimeout(t);
  }, [search, ageGroup, category, maxPrice, sort, onlyBestseller]);

  const resetFilters = () => {
    setSearch('');
    setAgeGroup('all');
    setCategory('all');
    setMaxPrice('');
    setSort('popular');
    setOnlyBestseller(false);
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-r from-brand-purpleLight/70 via-brand-pinkLight/50 to-brand-yellowLight/70 p-7 sm:p-10">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-brand-navy">
          Explore Printable E-Books
        </h1>
        <p className="mt-2 text-sm sm:text-base text-gray-600 max-w-2xl">
          Instant PDF downloads crafted for little learners aged 2–6 years. Filter by age, category, or budget.
        </p>

        {/* Search & Sort Bar */}
        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search animals, alphabet, numbers, mazes..."
              className="w-full rounded-full border border-purple-200 bg-white py-3 pl-11 pr-4 text-sm focus:border-brand-purple focus:outline-none"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
            className="rounded-full border border-purple-200 bg-white px-5 py-3 text-sm font-semibold text-brand-navy focus:border-brand-purple focus:outline-none"
          >
            <option value="popular">Sort: Popular &amp; Bestselling</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Newest Arrivals</option>
          </select>
          <button
            type="button"
            onClick={() => setMobileFilters((v) => !v)}
            className="lg:hidden inline-flex items-center justify-center gap-2 rounded-full bg-white border border-purple-200 px-5 py-3 text-sm font-bold text-brand-navy"
          >
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </button>
        </div>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-4">
        {/* Sidebar Filters */}
        <aside className={`${mobileFilters ? 'block' : 'hidden'} lg:block space-y-6`}>
          <div className="card-soft p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Filters</h2>
              <button onClick={resetFilters} className="text-xs font-bold text-brand-purple hover:underline">
                Reset All
              </button>
            </div>

            {/* Age Group */}
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-400 mb-3">Age Group</h3>
              <div className="space-y-2">
                {AGE_GROUPS.map((ag) => (
                  <label key={ag.value} className="flex items-center gap-2.5 cursor-pointer text-sm">
                    <input
                      type="radio"
                      name="ageGroup"
                      checked={ageGroup === ag.value}
                      onChange={() => setAgeGroup(ag.value)}
                      className="accent-brand-purple"
                    />
                    <span className={ageGroup === ag.value ? 'font-bold text-brand-purple' : 'text-gray-700'}>
                      {ag.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Category */}
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-400 mb-3">Category</h3>
              <div className="space-y-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`block w-full text-left rounded-xl px-3 py-2 text-sm font-medium transition ${
                      category === cat
                        ? 'bg-brand-purple text-white font-bold'
                        : 'text-gray-700 hover:bg-brand-purpleLight/50'
                    }`}
                  >
                    {cat === 'all' ? 'All Categories' : cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Filter */}
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-400 mb-3">Max Price</h3>
              <select
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-full rounded-xl border border-purple-200 px-3 py-2 text-sm focus:border-brand-purple focus:outline-none"
              >
                <option value="">Any Price</option>
                <option value="100">Under ₹100</option>
                <option value="150">Under ₹150</option>
                <option value="200">Under ₹200</option>
              </select>
            </div>

            {/* Bestseller */}
            <label className="flex items-center gap-2.5 cursor-pointer text-sm font-semibold">
              <input
                type="checkbox"
                checked={onlyBestseller}
                onChange={(e) => setOnlyBestseller(e.target.checked)}
                className="h-4 w-4 rounded accent-brand-purple"
              />
              Bestselling Only
            </label>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-3">
          <div className="mb-5 flex items-center justify-between text-sm text-gray-600">
            <span>
              Showing <strong className="text-brand-navy">{products.length}</strong> printable e-books
            </span>
            {(ageGroup !== 'all' || category !== 'all' || search || maxPrice || onlyBestseller) && (
              <button
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-brand-purple"
              >
                <X className="h-3.5 w-3.5" /> Clear Filters
              </button>
            )}
          </div>

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, idx) => (
                <div key={idx} className="h-96 animate-pulse rounded-3xl bg-purple-100/50" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="card-soft p-12 text-center">
              <div className="text-4xl">🎨</div>
              <h3 className="mt-3 font-display text-xl font-bold">No matching e-books found</h3>
              <p className="mt-1 text-sm text-gray-600">Try clearing a filter or searching for another keyword.</p>
              <button onClick={resetFilters} className="btn-primary mt-5">
                Show All E-Books
              </button>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
