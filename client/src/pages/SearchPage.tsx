import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw, SlidersHorizontal, Star, X } from 'lucide-react';
import type { Product } from '../../../shared/types';
import { apiFetch } from '../api/client';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { formatINR } from '../utils/format';

const PRICE_RANGES = [
  { label: 'Under ₹1,000', min: '', max: '1000' },
  { label: '₹1,000 – ₹5,000', min: '1000', max: '5000' },
  { label: '₹5,000 – ₹20,000', min: '5000', max: '20000' },
  { label: '₹20,000 – ₹60,000', min: '20000', max: '60000' },
  { label: 'Over ₹60,000', min: '60000', max: '' },
];

export const SearchPage: React.FC = () => {
  const { slug: routeCategory } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useStore();

  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const q = searchParams.get('q') || '';
  const category = routeCategory || searchParams.get('category') || 'all';
  const subcategory = searchParams.get('subcategory') || '';
  const selectedBrands = (searchParams.get('brand') || '').split(',').filter(Boolean);
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const minRating = searchParams.get('minRating') || '';
  const minDiscount = searchParams.get('minDiscount') || '';
  const inStock = searchParams.get('inStock') === 'true';
  const sort = searchParams.get('sort') || 'popularity';
  const todaysDeal = searchParams.get('todaysDeal') || '';
  const bestSeller = searchParams.get('bestSeller') || '';
  const trending = searchParams.get('trending') || '';
  const flashSale = searchParams.get('flashSale') || '';
  const featured = searchParams.get('featured') || '';

  useEffect(() => {
    apiFetch<{ brands: string[] }>('/api/products/brands')
      .then((d) => setBrands(d.brands))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const qs = new URLSearchParams();
        if (q) qs.set('q', q);
        if (category && category !== 'all') qs.set('category', category);
        if (subcategory) qs.set('subcategory', subcategory);
        if (selectedBrands.length > 0) qs.set('brand', selectedBrands.join(','));
        if (minPrice) qs.set('minPrice', minPrice);
        if (maxPrice) qs.set('maxPrice', maxPrice);
        if (minRating) qs.set('minRating', minRating);
        if (minDiscount) qs.set('minDiscount', minDiscount);
        if (inStock) qs.set('inStock', 'true');
        if (sort) qs.set('sort', sort);
        if (todaysDeal) qs.set('todaysDeal', todaysDeal);
        if (bestSeller) qs.set('bestSeller', bestSeller);
        if (trending) qs.set('trending', trending);
        if (flashSale) qs.set('flashSale', flashSale);
        if (featured) qs.set('featured', featured);

        const data = await apiFetch<{ products: Product[]; total: number }>(
          `/api/products?${qs.toString()}`
        );
        if (active) {
          setProducts(data.products);
          setTotal(data.total);
        }
      } catch {
        if (active) setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [
    q,
    category,
    subcategory,
    selectedBrands.join(','),
    minPrice,
    maxPrice,
    minRating,
    minDiscount,
    inStock,
    sort,
    todaysDeal,
    bestSeller,
    trending,
    flashSale,
    featured,
  ]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const toggleBrand = (b: string) => {
    const nextList = selectedBrands.includes(b)
      ? selectedBrands.filter((x) => x !== b)
      : [...selectedBrands, b];
    updateParam('brand', nextList.join(','));
  };

  const resetAll = () => setSearchParams({});
  const activeCategoryObj = categories.find((c) => c.slug === category);

  const FilterPanel = (
    <div className="space-y-6 text-sm">
      <div className="flex items-center justify-between pb-3 border-b border-[#E7E2FA] dark:border-[#2A3556]">
        <h2 className="font-bold text-sm flex items-center gap-2 text-[#20213A] dark:text-white">
          <Filter className="w-4 h-4 text-[#5546FF]" /> Refine Collection
        </h2>
        <button
          type="button"
          onClick={resetAll}
          className="text-xs text-[#FF647C] hover:underline flex items-center gap-1 font-semibold"
        >
          <RotateCcw className="w-3 h-3" /> Reset
        </button>
      </div>

      <div>
        <h3 className="font-bold text-[11px] uppercase tracking-widest text-[#8B5CF6] mb-2.5">
          Department
        </h3>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => updateParam('category', '')}
            className={`block w-full text-left text-xs py-1.5 px-3 rounded-full transition ${
              category === 'all'
                ? 'bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white font-bold'
                : 'hover:bg-[#F7F5FF] dark:hover:bg-[#171E33]'
            }`}
          >
            All Collections
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                next.set('category', c.slug);
                next.delete('subcategory');
                setSearchParams(next);
              }}
              className={`block w-full text-left text-xs py-1.5 px-3 rounded-full transition ${
                category === c.slug
                  ? 'bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white font-bold'
                  : 'hover:bg-[#F7F5FF] dark:hover:bg-[#171E33]'
              }`}
            >
              {c.name} ({c.product_count})
            </button>
          ))}
        </div>
      </div>

      {activeCategoryObj && activeCategoryObj.subcategories.length > 0 && (
        <div>
          <h3 className="font-bold text-[11px] uppercase tracking-widest text-[#8B5CF6] mb-2.5">
            Subcategory
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {activeCategoryObj.subcategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => updateParam('subcategory', subcategory === sub ? '' : sub)}
                className={`text-xs py-1 px-3 rounded-full border transition ${
                  subcategory === sub
                    ? 'bg-[#5546FF] border-[#5546FF] text-white font-bold'
                    : 'bg-[#F7F5FF] dark:bg-[#171E33] border-[#E2DDF8] dark:border-[#2A3556] hover:border-[#5546FF]'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <h3 className="font-bold text-[11px] uppercase tracking-widest text-[#8B5CF6] mb-2.5">
          Price (INR)
        </h3>
        <div className="space-y-1 mb-3">
          {PRICE_RANGES.map((r) => {
            const active = minPrice === r.min && maxPrice === r.max;
            return (
              <button
                key={r.label}
                type="button"
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  if (r.min) next.set('minPrice', r.min);
                  else next.delete('minPrice');
                  if (r.max) next.set('maxPrice', r.max);
                  else next.delete('maxPrice');
                  setSearchParams(next);
                }}
                className={`block w-full text-left text-xs py-1.5 px-3 rounded-full transition ${
                  active
                    ? 'bg-[#5546FF] text-white font-bold'
                    : 'hover:bg-[#F7F5FF] dark:hover:bg-[#171E33]'
                }`}
              >
                {r.label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder="₹ Min"
            value={minPrice}
            onChange={(e) => updateParam('minPrice', e.target.value)}
            className="w-1/2 border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-1.5 text-xs"
          />
          <input
            type="number"
            placeholder="₹ Max"
            value={maxPrice}
            onChange={(e) => updateParam('maxPrice', e.target.value)}
            className="w-1/2 border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-1.5 text-xs"
          />
        </div>
      </div>

      <div>
        <h3 className="font-bold text-[11px] uppercase tracking-widest text-[#8B5CF6] mb-2.5">
          Rating
        </h3>
        {[4, 3, 2].map((stars) => (
          <button
            key={stars}
            type="button"
            onClick={() =>
              updateParam('minRating', minRating === String(stars) ? '' : String(stars))
            }
            className={`flex items-center gap-1.5 w-full text-left text-xs py-1.5 px-3 rounded-full transition ${
              minRating === String(stars)
                ? 'bg-[#FF9F43]/15 font-bold text-[#FF9F43]'
                : 'hover:bg-[#F7F5FF] dark:hover:bg-[#171E33]'
            }`}
          >
            <span className="flex text-[#FF9F43]">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star
                  key={i}
                  className={`w-3.5 h-3.5 ${i <= stars ? 'fill-[#FF9F43]' : 'text-neutral-300 dark:text-[#2A3556]'}`}
                />
              ))}
            </span>
            <span>&amp; Up</span>
          </button>
        ))}
      </div>

      <div>
        <h3 className="font-bold text-[11px] uppercase tracking-widest text-[#8B5CF6] mb-2.5">
          Discount
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {[10, 25, 40, 50].map((disc) => (
            <button
              key={disc}
              type="button"
              onClick={() =>
                updateParam('minDiscount', minDiscount === String(disc) ? '' : String(disc))
              }
              className={`text-xs py-1 px-3 rounded-full border transition ${
                minDiscount === String(disc)
                  ? 'bg-[#FF647C] border-[#FF647C] text-white font-bold'
                  : 'bg-[#F7F5FF] dark:bg-[#171E33] border-[#E2DDF8] dark:border-[#2A3556] hover:border-[#FF647C]'
              }`}
            >
              {disc}%+
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="flex items-center gap-2.5 text-xs font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : '')}
            className="accent-[#10B981] w-4 h-4"
          />
          In Stock Only
        </label>
      </div>

      <div>
        <h3 className="font-bold text-[11px] uppercase tracking-widest text-[#8B5CF6] mb-2.5">
          Brands
        </h3>
        <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
          {brands.map((b) => (
            <label key={b} className="flex items-center gap-2.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={selectedBrands.includes(b)}
                onChange={() => toggleBrand(b)}
                className="accent-[#5546FF]"
              />
              <span>{b}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8">
      <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl px-6 py-5 mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#5546FF] dark:text-indigo-300">
            Catalogue
          </span>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#20213A] dark:text-white mt-0.5">
            {activeCategoryObj
              ? activeCategoryObj.name
              : q
                ? `Search: “${q}”`
                : 'All Curated Products'}
            {subcategory && <span className="text-[#8B5CF6]"> — {subcategory}</span>}
          </h1>
          <p className="text-xs text-neutral-500 dark:text-slate-400 mt-1">
            Showing {products.length} of {total} items
            {minPrice && ` • Min ${formatINR(Number(minPrice))}`}
            {maxPrice && ` • Max ${formatINR(Number(maxPrice))}`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden px-4 py-2 border border-[#E2DDF8] dark:border-[#2A3556] rounded-full text-xs font-semibold flex items-center gap-1.5 bg-[#F7F5FF] dark:bg-[#171E33]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#5546FF]" /> Filters
          </button>
          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="border border-[#E2DDF8] dark:border-[#2A3556] rounded-full px-4 py-2 text-xs font-bold bg-[#F7F5FF] dark:bg-[#171E33] text-[#20213A] dark:text-white focus:outline-none focus:border-[#5546FF]"
          >
            <option value="popularity">Sort: Popularity</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Customer Rating</option>
            <option value="newest">Newest Arrivals</option>
            <option value="discount">Highest Savings</option>
          </select>
        </div>
      </div>

      <div className="flex gap-8 items-start">
        <aside className="hidden lg:block w-72 shrink-0 bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-6 sticky top-24">
          {FilterPanel}
        </aside>

        <div className="flex-1 min-w-0">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="bg-white dark:bg-[#1E2740] rounded-2xl border border-[#E7E2FA] dark:border-[#2A3556] p-6 h-96 animate-pulse"
                >
                  <div className="h-56 bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl mb-4" />
                  <div className="h-4 bg-[#EFEBFD] dark:bg-[#2A3556] rounded w-3/4 mb-2" />
                  <div className="h-4 bg-[#EFEBFD] dark:bg-[#2A3556] rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-14 text-center">
              <h2 className="font-editorial text-2xl font-bold">No items match your selection</h2>
              <p className="text-sm text-neutral-500 dark:text-slate-400 mt-1.5">
                Adjust or reset your filters to view more items.
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="mt-5 px-6 py-2.5 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-xs font-bold transition"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>

      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative w-80 max-w-[85vw] bg-white dark:bg-[#1E2740] h-full z-10 p-6 overflow-y-auto">
            <div className="flex justify-end mb-3">
              <button type="button" onClick={() => setMobileFiltersOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}
    </div>
  );
};
