import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Flame,
  Sparkles,
  Tag,
  TrendingUp,
} from 'lucide-react';
import type { Coupon, Product } from '../../../shared/types';
import { apiFetch } from '../api/client';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { FALLBACK_PRODUCT_IMAGE, formatINR, getPrimaryImage } from '../utils/format';

const HERO_SLIDES = [
  {
    id: 1,
    image: '/images/banners/hero-electronics.jpg',
    eyebrow: 'TECH CARNIVAL • UP TO 67% OFF',
    title: 'Next-Gen Tech & Studio Audio in Living Color.',
    subtitle:
      'Flagship smartphones, M3 MacBooks, and ANC audio from Apple, Samsung, boAt & Noise — delivered pan-India in INR.',
    ctaText: 'Shop Electronics',
    ctaLink: '/category/electronics',
    gradient: 'from-[#5546FF] via-[#7C3AED] to-[#FF647C]',
  },
  {
    id: 2,
    image: '/images/banners/hero-fashion.jpg',
    eyebrow: 'FESTIVE STYLE DROP • NEW ARRIVALS',
    title: 'Bold Streetwear, Craft Apparel & Sneakers.',
    subtitle:
      'Allen Solly, Fabindia, Nike, Puma, Wildcraft & Titan curated for vibrant everyday Indian wardrobes.',
    ctaText: 'Explore Fashion',
    ctaLink: '/category/fashion',
    gradient: 'from-[#8B5CF6] via-[#EC4899] to-[#FF9F43]',
  },
  {
    id: 3,
    image: '/images/banners/hero-home.jpg',
    eyebrow: 'SMART LIVING & CULINARY EDIT',
    title: 'Colorful Kitchens & Ergonomic Living Spaces.',
    subtitle:
      'Wakefit seating, Philips blenders, Prestige induction cooktops, and modern decor with easy 7-day returns.',
    ctaText: 'Shop Home & Kitchen',
    ctaLink: '/category/home-kitchen',
    gradient: 'from-[#10B981] via-[#5546FF] to-[#8B5CF6]',
  },
  {
    id: 4,
    image: '/images/banners/hero-fitness.jpg',
    eyebrow: 'ACTIVE INDIA • FITNESS & CRICKET',
    title: 'Power Up Your Daily Training & Match Kit.',
    subtitle:
      'Boldfit hex dumbbells, TPE yoga mats, running shoes, and SG Kashmir Willow cricket bats.',
    ctaText: 'Shop Sports & Fitness',
    ctaLink: '/category/sports-fitness',
    gradient: 'from-[#FF647C] via-[#FF9F43] to-[#5546FF]',
  },
];

const CAT_ACCENTS = [
  'from-[#5546FF]/12 to-[#8B5CF6]/12 border-[#5546FF]/20',
  'from-[#FF647C]/12 to-[#FF9F43]/12 border-[#FF647C]/20',
  'from-[#10B981]/12 to-[#5546FF]/12 border-[#10B981]/20',
  'from-[#8B5CF6]/12 to-[#FF647C]/12 border-[#8B5CF6]/20',
  'from-[#FF9F43]/15 to-[#10B981]/12 border-[#FF9F43]/25',
  'from-[#5546FF]/12 to-[#10B981]/12 border-[#5546FF]/20',
];

function useCountdown(hoursAhead = 11) {
  const [secondsLeft, setSecondsLeft] = useState(hoursAhead * 3600 + 1845);
  useEffect(() => {
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : hoursAhead * 3600));
    }, 1000);
    return () => clearInterval(id);
  }, [hoursAhead]);
  const hrs = Math.floor(secondsLeft / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;
  return `${String(hrs).padStart(2, '0')}h : ${String(mins).padStart(2, '0')}m : ${String(secs).padStart(2, '0')}s`;
}

export const HomePage: React.FC = () => {
  const { categories, user, showToast } = useStore();
  const [slideIdx, setSlideIdx] = useState(0);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const countdown = useCountdown(11);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((i) => (i + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [prodRes, coupRes] = await Promise.all([
          apiFetch<{ products: Product[] }>('/api/products?limit=60'),
          apiFetch<{ coupons: Coupon[] }>('/api/cart/coupons/available').catch(() => ({
            coupons: [],
          })),
        ]);
        if (!active) return;
        setAllProducts(prodRes.products);
        setCoupons(coupRes.coupons);
      } catch {
        // ignore
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    async function loadRecent() {
      if (user) {
        try {
          const res = await apiFetch<{ items: Product[] }>('/api/user/recently-viewed');
          if (res.items.length > 0) {
            setRecentlyViewed(res.items);
            return;
          }
        } catch {
          // fallback
        }
      }
      try {
        const localIds: number[] = JSON.parse(localStorage.getItem('bk_recent_ids') || '[]');
        if (localIds.length > 0 && allProducts.length > 0) {
          const map = new Map(allProducts.map((p) => [p.id, p]));
          setRecentlyViewed(localIds.map((id) => map.get(id)).filter(Boolean) as Product[]);
        }
      } catch {
        // ignore
      }
    }
    void loadRecent();
  }, [user, allProducts]);

  const featuredList = allProducts.filter((p) => p.is_featured);
  const heroSpotlight = featuredList[0] || allProducts[0];
  const editorialGrid = featuredList.length > 1 ? featuredList.slice(1, 5) : allProducts.slice(1, 5);
  const flashSales = allProducts.filter((p) => p.is_flash_sale).slice(0, 4);
  const todaysDeals = allProducts.filter((p) => p.is_todays_deal).slice(0, 6);
  const trending = allProducts.filter((p) => p.is_trending).slice(0, 6);
  const bestSellers = allProducts.filter((p) => p.is_best_seller).slice(0, 8);
  const newArrivals = [...allProducts].sort((a, b) => b.id - a.id).slice(0, 4);

  const slide = HERO_SLIDES[slideIdx];

  return (
    <main className="pb-12 space-y-16 sm:space-y-20">
      {/* Vibrant Gradient Hero Banner */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        <div
          className={`rounded-[2rem] bg-gradient-to-br ${slide.gradient} p-6 sm:p-10 lg:p-12 text-white shadow-2xl shadow-[#5546FF]/20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center transition-all duration-700`}
        >
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] bg-white/20 backdrop-blur-md text-white px-4 py-1.5 rounded-full border border-white/25">
              <Sparkles className="w-3.5 h-3.5 text-[#FF9F43]" /> {slide.eyebrow}
            </span>

            <h1 className="font-editorial text-3xl sm:text-5xl lg:text-[52px] font-bold leading-[1.08] tracking-tight drop-shadow-sm">
              {slide.title}
            </h1>

            <p className="text-sm sm:text-base text-white/90 max-w-lg leading-relaxed">
              {slide.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to={slide.ctaLink}
                className="px-7 py-3.5 bg-white text-[#20213A] hover:bg-[#FF9F43] hover:text-white text-sm font-bold rounded-full inline-flex items-center gap-2 transition shadow-lg"
              >
                {slide.ctaText} <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/search?todaysDeal=true"
                className="px-6 py-3.5 bg-white/15 hover:bg-white/25 backdrop-blur text-white text-sm font-semibold rounded-full border border-white/30 transition"
              >
                Explore Flash Deals
              </Link>
            </div>

            <div className="flex items-center gap-4 pt-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSlideIdx((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
                  }
                  aria-label="Previous slide"
                  className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/30 flex items-center justify-center transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSlideIdx((i) => (i + 1) % HERO_SLIDES.length)}
                  aria-label="Next slide"
                  className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/30 flex items-center justify-center transition"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <div className="flex gap-1.5">
                {HERO_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      idx === slideIdx ? 'w-8 bg-white' : 'w-2 bg-white/45'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative">
            <div className="relative h-[300px] sm:h-[400px] lg:h-[440px] rounded-3xl overflow-hidden shadow-2xl ring-4 ring-white/20">
              <img
                src={slide.image}
                alt={slide.title}
                className="w-full h-full object-cover transition-all duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#20213A]/55 via-transparent to-transparent" />

              {heroSpotlight && (
                <Link
                  to={`/product/${heroSpotlight.slug}`}
                  className="hidden sm:flex items-center gap-3.5 absolute bottom-5 left-5 sm:w-80 bg-white/95 dark:bg-[#1E2740]/95 backdrop-blur-md rounded-2xl p-3 shadow-xl border border-white/60 dark:border-[#2A3556] hover:scale-[1.02] transition"
                >
                  <img
                    src={getPrimaryImage(heroSpotlight.images)}
                    alt={heroSpotlight.name}
                    className="w-14 h-14 object-contain bg-[#F7F5FF] rounded-xl p-1.5 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#FF647C]">
                      Spotlight Drop
                    </div>
                    <div className="text-xs font-bold text-[#20213A] dark:text-white truncate">
                      {heroSpotlight.name}
                    </div>
                    <div className="text-sm font-extrabold text-[#5546FF] dark:text-indigo-300 mt-0.5">
                      {formatINR(heroSpotlight.selling_price)}
                    </div>
                  </div>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Vibrant Category Collections */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#5546FF] dark:text-indigo-300">
              Vibrant Collections
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#20213A] dark:text-white mt-1">
              Shop by Category
            </h2>
          </div>
          <Link
            to="/search"
            className="text-sm font-bold text-[#5546FF] dark:text-indigo-300 hover:text-[#FF647C] inline-flex items-center gap-1 transition"
          >
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-5">
          {categories.map((cat, idx) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="group bg-white dark:bg-[#1E2740] rounded-2xl border border-[#E7E2FA] dark:border-[#2A3556] p-4 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-[#5546FF]/15"
            >
              <div
                className={`h-32 bg-gradient-to-br ${CAT_ACCENTS[idx % CAT_ACCENTS.length]} border rounded-xl p-3 flex items-center justify-center overflow-hidden mb-3.5`}
              >
                <img
                  src={cat.image_url || FALLBACK_PRODUCT_IMAGE}
                  alt={cat.name}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = FALLBACK_PRODUCT_IMAGE;
                  }}
                  className="max-h-full max-w-full object-contain group-hover:scale-110 transition-transform duration-500"
                />
              </div>
              <div>
                <h3 className="font-bold text-sm text-[#20213A] dark:text-white group-hover:text-[#5546FF] dark:group-hover:text-indigo-300 transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs font-medium text-[#8B5CF6] dark:text-purple-300 mt-0.5">
                  {cat.product_count} products
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Asymmetrical Featured Showcase */}
      {!loading && heroSpotlight && editorialGrid.length > 0 && (
        <section className="max-w-[1380px] mx-auto px-4 sm:px-6 space-y-6">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#FF647C]">
              Curated Spotlight
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#20213A] dark:text-white mt-1">
              Featured Collections
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <Link
              to={`/product/${heroSpotlight.slug}`}
              className="lg:col-span-5 bg-gradient-to-br from-[#20213A] via-[#342E73] to-[#5546FF] text-white rounded-3xl p-8 flex flex-col justify-between group overflow-hidden shadow-xl"
            >
              <div className="space-y-3">
                <span className="inline-block bg-[#FF647C] text-white text-[11px] font-bold px-3.5 py-1 rounded-full">
                  Signature Release
                </span>
                <h3 className="font-editorial text-2xl sm:text-3xl font-bold leading-snug">
                  {heroSpotlight.name}
                </h3>
                <p className="text-sm text-indigo-100 line-clamp-2">{heroSpotlight.description}</p>
              </div>

              <div className="h-64 my-6 bg-white/10 backdrop-blur-xs rounded-2xl p-6 flex items-center justify-center">
                <img
                  src={getPrimaryImage(heroSpotlight.images)}
                  alt={heroSpotlight.name}
                  className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-500"
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/15">
                <div>
                  <div className="text-2xl font-extrabold">
                    {formatINR(heroSpotlight.selling_price)}
                  </div>
                  {heroSpotlight.original_price > heroSpotlight.selling_price && (
                    <div className="text-xs text-indigo-200 line-through">
                      {formatINR(heroSpotlight.original_price)}
                    </div>
                  )}
                </div>
                <span className="px-5 py-2.5 bg-white text-[#5546FF] group-hover:bg-[#FF9F43] group-hover:text-white rounded-full text-xs font-bold transition-colors">
                  Shop Spotlight →
                </span>
              </div>
            </Link>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {editorialGrid.map((p) => (
                <ProductCard key={p.id} product={p} compact />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Sale Countdown & Promo Offers Banner */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-r from-[#5546FF] via-[#8B5CF6] to-[#FF647C] text-white p-7 sm:p-11 space-y-8 shadow-2xl shadow-[#8B5CF6]/25">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-200">
                <Flame className="w-4 h-4 text-[#FF9F43]" /> Flash Sale &amp; Offer Zone
              </span>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold">
                Limited-Time Festive Drops &amp; Coupons
              </h2>
              <p className="text-sm text-white/85 max-w-xl">
                Unlock instant INR discounts on top electronics, fashion, and home essentials.
              </p>
            </div>
            <div className="flex items-center gap-2 bg-[#20213A]/85 backdrop-blur border border-white/20 px-4 py-2.5 rounded-full text-xs font-mono font-bold text-[#FF9F43] w-fit shadow-md">
              <Clock className="w-4 h-4" /> Ends in {countdown}
            </div>
          </div>

          {coupons.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {coupons.slice(0, 3).map((c) => (
                <div
                  key={c.code}
                  className="bg-white/15 backdrop-blur-md border border-white/25 rounded-2xl p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-extrabold tracking-widest text-[#FF9F43] flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5" /> {c.code}
                    </div>
                    <div className="text-xs text-white/95 mt-1">{c.description}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(c.code);
                      showToast(`Coupon ${c.code} copied!`);
                    }}
                    className="shrink-0 px-3.5 py-2 bg-white text-[#5546FF] hover:bg-[#FF9F43] hover:text-white rounded-full text-xs font-bold flex items-center gap-1 transition"
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </button>
                </div>
              ))}
            </div>
          )}

          {flashSales.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-2">
              {flashSales.map((p) => (
                <ProductCard key={p.id} product={p} compact />
              ))}
            </div>
          )}
        </div>
      </section>

      {loading && (
        <section className="max-w-[1380px] mx-auto px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="bg-white dark:bg-[#1E2740] rounded-2xl border border-[#E7E2FA] dark:border-[#2A3556] p-6 h-96 animate-pulse"
            >
              <div className="h-56 bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl mb-4" />
              <div className="h-4 bg-[#EFEBFD] dark:bg-[#2A3556] rounded w-2/3 mb-2" />
              <div className="h-4 bg-[#EFEBFD] dark:bg-[#2A3556] rounded w-1/3" />
            </div>
          ))}
        </section>
      )}

      {/* Today's Exclusive Deals */}
      {!loading && todaysDeals.length > 0 && (
        <section className="max-w-[1380px] mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#10B981]">
                Best Value
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#20213A] dark:text-white mt-1">
                Exclusive Deals in INR
              </h2>
            </div>
            <Link
              to="/search?todaysDeal=true"
              className="text-sm font-bold text-[#5546FF] dark:text-indigo-300 hover:text-[#FF647C] inline-flex items-center gap-1"
            >
              See all deals <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {todaysDeals.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Trending Across India */}
      {!loading && trending.length > 0 && (
        <section className="max-w-[1380px] mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#8B5CF6] flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" /> In Demand
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#20213A] dark:text-white mt-1">
                Trending Across India
              </h2>
            </div>
            <Link
              to="/search?trending=true"
              className="text-sm font-bold text-[#5546FF] dark:text-indigo-300 hover:text-[#FF647C] inline-flex items-center gap-1"
            >
              Explore trending <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {trending.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* New Arrivals */}
      {!loading && newArrivals.length > 0 && (
        <section className="max-w-[1380px] mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#FF9F43]">
                Just Dropped
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#20213A] dark:text-white mt-1">
                New Arrivals
              </h2>
            </div>
            <Link
              to="/search?sort=newest"
              className="text-sm font-bold text-[#5546FF] dark:text-indigo-300 hover:text-[#FF647C] inline-flex items-center gap-1"
            >
              View latest <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {newArrivals.map((p) => (
              <ProductCard key={p.id} product={p} compact />
            ))}
          </div>
        </section>
      )}

      {/* Bestsellers */}
      {!loading && bestSellers.length > 0 && (
        <section className="max-w-[1380px] mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#FF647C]">
                Most Loved
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#20213A] dark:text-white mt-1">
                Bestsellers
              </h2>
            </div>
            <Link
              to="/search?bestSeller=true"
              className="text-sm font-bold text-[#5546FF] dark:text-indigo-300 hover:text-[#FF647C] inline-flex items-center gap-1"
            >
              Shop all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="flex gap-6 overflow-x-auto rail-scroll pb-4">
            {bestSellers.map((p) => (
              <div key={p.id} className="w-72 shrink-0">
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="max-w-[1380px] mx-auto px-4 sm:px-6 space-y-6">
          <h2 className="font-editorial text-2xl font-bold text-[#20213A] dark:text-white">
            Recently Viewed
          </h2>
          <div className="flex gap-6 overflow-x-auto rail-scroll pb-3">
            {recentlyViewed.map((p) => (
              <div key={p.id} className="w-68 shrink-0">
                <ProductCard product={p} compact />
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
