import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  Heart,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Store,
  ThumbsUp,
  Truck,
} from 'lucide-react';
import type { Product, ProductReview } from '../../../shared/types';
import { apiFetch } from '../api/client';
import { useStore } from '../context/StoreContext';
import { FALLBACK_PRODUCT_IMAGE, formatDateIN, formatINR } from '../utils/format';
import { RatingStars } from '../components/RatingStars';
import { ProductCard } from '../components/ProductCard';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const {
    user,
    deliveryLocation,
    addToCart,
    toggleWishlist,
    wishlistIds,
    toggleCompare,
    compareProducts,
    showToast,
  } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [fbt, setFbt] = useState<Product[]>([]);
  const [selectedFbt, setSelectedFbt] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [zoomPos, setZoomPos] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });
  const [quantity, setQuantity] = useState(1);

  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      setActiveImgIdx(0);
      setQuantity(1);
      try {
        const data = await apiFetch<{
          product: Product;
          reviews: ProductReview[];
          relatedProducts: Product[];
          frequentlyBoughtTogether: Product[];
        }>(`/api/products/${slug}`);
        if (!active) return;
        setProduct(data.product);
        setReviews(data.reviews);
        setRelated(data.relatedProducts);
        setFbt(data.frequentlyBoughtTogether);
        setSelectedFbt(new Set([data.product.id, ...data.frequentlyBoughtTogether.map((x) => x.id)]));

        try {
          const prev: number[] = JSON.parse(localStorage.getItem('bk_recent_ids') || '[]');
          const next = [data.product.id, ...prev.filter((id) => id !== data.product.id)].slice(0, 12);
          localStorage.setItem('bk_recent_ids', JSON.stringify(next));
        } catch {
          // ignore
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Product not found');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white dark:bg-[#1E2740] rounded-3xl p-8 animate-pulse grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div className="h-[460px] bg-[#F7F5FF] dark:bg-[#171E33] rounded-2xl" />
          <div className="space-y-5">
            <div className="h-8 bg-[#EFEBFD] dark:bg-[#2A3556] rounded w-3/4" />
            <div className="h-5 bg-[#EFEBFD] dark:bg-[#2A3556] rounded w-1/3" />
            <div className="h-12 bg-[#EFEBFD] dark:bg-[#2A3556] rounded w-1/2" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="bg-white dark:bg-[#1E2740] rounded-3xl p-10 border border-[#E7E2FA] dark:border-[#2A3556]">
          <h1 className="font-editorial text-2xl font-bold">Product Unavailable</h1>
          <p className="text-sm text-neutral-500 dark:text-slate-400 mt-2">
            {error || 'This product could not be found.'}
          </p>
          <Link
            to="/"
            className="inline-block mt-6 px-7 py-3 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-sm font-bold transition"
          >
            Back to Storefront
          </Link>
        </div>
      </div>
    );
  }

  const images =
    product.images.length > 0
      ? product.images
      : [{ id: 0, product_id: product.id, image_url: FALLBACK_PRODUCT_IMAGE, is_primary: true, sort_order: 0 }];
  const activeImg = images[activeImgIdx]?.image_url || FALLBACK_PRODUCT_IMAGE;
  const outOfStock = product.stock_quantity <= 0 || product.availability_status === 'discontinued';
  const isWishlisted = wishlistIds.has(product.id);
  const isCompared = compareProducts.some((p) => p.id === product.id);

  const deliveryEta = new Date(Date.now() + product.delivery_days * 86400000).toLocaleDateString(
    'en-IN',
    { weekday: 'short', day: 'numeric', month: 'short' }
  );

  const fbtBundle = [product, ...fbt];
  const fbtSelectedItems = fbtBundle.filter((p) => selectedFbt.has(p.id) && p.stock_quantity > 0);
  const fbtTotal = fbtSelectedItems.reduce((s, p) => s + p.selling_price, 0);

  const handleAddToCart = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    await addToCart(product, quantity);
  };

  const handleBuyNow = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    const ok = await addToCart(product, quantity);
    if (ok) navigate('/checkout');
  };

  const handleAddFbt = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    for (const item of fbtSelectedItems) {
      await addToCart(item, 1);
    }
    navigate('/cart');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setRevSubmitting(true);
    try {
      const res = await apiFetch<{
        reviews: ProductReview[];
        stats: { average_rating: number; review_count: number };
      }>(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating: revRating, title: revTitle, comment: revComment }),
      });
      setReviews(res.reviews);
      setProduct((p) =>
        p
          ? {
              ...p,
              average_rating: res.stats.average_rating,
              review_count: res.stats.review_count,
            }
          : p
      );
      setRevTitle('');
      setRevComment('');
      showToast('Thank you! Your review is now live.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit review', 'error');
    } finally {
      setRevSubmitting(false);
    }
  };

  const handleHelpful = async (reviewId: number) => {
    try {
      const res = await apiFetch<{ review: { id: number; helpful_count: number } }>(
        `/api/products/reviews/${reviewId}/helpful`,
        { method: 'POST' }
      );
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, helpful_count: res.review.helpful_count } : r))
      );
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 space-y-14">
      {/* Breadcrumb */}
      <nav className="text-xs text-neutral-500 dark:text-slate-400 flex items-center gap-2 flex-wrap">
        <Link to="/" className="hover:text-[#5546FF]">Home</Link>
        <span>/</span>
        <Link to={`/category/${product.category_slug}`} className="hover:text-[#5546FF]">
          {product.category_name}
        </Link>
        {product.subcategory && (
          <>
            <span>/</span>
            <Link
              to={`/category/${product.category_slug}?subcategory=${encodeURIComponent(product.subcategory)}`}
              className="hover:text-[#5546FF]"
            >
              {product.subcategory}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-[#20213A] dark:text-white font-semibold truncate max-w-md">
          {product.name}
        </span>
      </nav>

      {/* Two-Column Immersive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left: Gallery + Zoom */}
        <div className="lg:col-span-6 space-y-4 lg:sticky lg:top-24">
          <div
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 100;
              const y = ((e.clientY - rect.top) / rect.height) * 100;
              setZoomPos({ x, y, active: true });
            }}
            onMouseLeave={() => setZoomPos((z) => ({ ...z, active: false }))}
            className="relative h-[380px] sm:h-[520px] bg-gradient-to-br from-white to-[#F7F5FF] dark:from-[#1E2740] dark:to-[#171E33] rounded-3xl border border-[#E7E2FA] dark:border-[#2A3556] flex items-center justify-center overflow-hidden cursor-zoom-in p-8"
          >
            <img
              src={activeImg}
              alt={product.name}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = FALLBACK_PRODUCT_IMAGE;
              }}
              style={
                zoomPos.active
                  ? {
                      transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                      transform: 'scale(2.05)',
                    }
                  : undefined
              }
              className="max-h-full max-w-full object-contain transition-transform duration-150 ease-out"
            />
            {product.discount_percentage > 0 && (
              <span className="absolute top-5 left-5 bg-gradient-to-r from-[#FF647C] to-[#FF9F43] text-white text-xs font-bold px-3.5 py-1 rounded-full shadow-sm">
                Save {product.discount_percentage}%
              </span>
            )}
            <span className="absolute bottom-4 right-5 text-[11px] text-neutral-400 dark:text-slate-400">
              Hover to zoom
            </span>
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={img.id || idx}
                  type="button"
                  onMouseEnter={() => setActiveImgIdx(idx)}
                  onClick={() => setActiveImgIdx(idx)}
                  className={`w-20 h-20 rounded-2xl border-2 bg-white dark:bg-[#1E2740] p-2 shrink-0 flex items-center justify-center transition ${
                    idx === activeImgIdx
                      ? 'border-[#5546FF] ring-2 ring-[#5546FF]/25'
                      : 'border-[#E7E2FA] dark:border-[#2A3556] hover:border-[#8B5CF6]'
                  }`}
                >
                  <img
                    src={img.image_url}
                    alt={`${product.name} ${idx + 1}`}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = FALLBACK_PRODUCT_IMAGE;
                    }}
                    className="max-h-full max-w-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Details & Purchase */}
        <div className="lg:col-span-6 space-y-6 bg-white dark:bg-[#1E2740] rounded-3xl border border-[#E7E2FA] dark:border-[#2A3556] p-6 sm:p-10 shadow-sm">
          <div>
            <div className="flex items-center justify-between gap-2">
              <Link
                to={`/search?brand=${encodeURIComponent(product.brand)}`}
                className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#8B5CF6] hover:underline"
              >
                {product.brand}
              </Link>
              <span className="text-xs font-mono text-neutral-400 dark:text-slate-400">
                SKU: {product.sku}
              </span>
            </div>

            <h1 className="font-editorial text-2xl sm:text-4xl font-bold text-[#20213A] dark:text-white mt-2 leading-tight">
              {product.name}
            </h1>

            <div className="flex items-center gap-4 mt-3 flex-wrap">
              <RatingStars rating={product.average_rating} count={product.review_count} size="md" />
              {outOfStock ? (
                <span className="text-xs font-bold text-[#FF647C] bg-[#FF647C]/15 px-3 py-0.5 rounded-full">
                  Out of Stock
                </span>
              ) : product.stock_quantity <= product.low_stock_threshold ? (
                <span className="text-xs font-bold text-[#FF9F43] bg-[#FF9F43]/15 px-3 py-0.5 rounded-full">
                  Only {product.stock_quantity} left
                </span>
              ) : (
                <span className="text-xs font-bold text-[#10B981] bg-[#10B981]/15 px-3 py-0.5 rounded-full">
                  In Stock ({product.stock_quantity} available)
                </span>
              )}
            </div>
          </div>

          <div className="py-5 border-y border-[#EFEBFD] dark:border-[#2A3556]">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-3xl sm:text-4xl font-extrabold text-[#5546FF] dark:text-indigo-300 tracking-tight">
                {formatINR(product.selling_price)}
              </span>
              {product.original_price > product.selling_price && (
                <>
                  <span className="text-base text-neutral-400 dark:text-slate-400 line-through">
                    {formatINR(product.original_price)}
                  </span>
                  <span className="text-xs font-bold text-[#10B981] bg-[#10B981]/15 px-3 py-1 rounded-full">
                    You save {formatINR(product.original_price - product.selling_price)} (
                    {product.discount_percentage}%)
                  </span>
                </>
              )}
            </div>
            <p className="text-xs text-neutral-500 dark:text-slate-400 mt-1.5">
              Inclusive of all taxes • GST invoice provided at checkout
            </p>
          </div>

          <p className="text-sm text-neutral-600 dark:text-slate-300 leading-relaxed">
            {product.description}
          </p>

          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center gap-3">
              {!outOfStock && (
                <div className="inline-flex items-center border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-full px-1 py-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-9 h-9 rounded-full hover:bg-white dark:hover:bg-[#1E2740] flex items-center justify-center transition"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-bold">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(product.stock_quantity, q + 1))}
                    className="w-9 h-9 rounded-full hover:bg-white dark:hover:bg-[#1E2740] flex items-center justify-center transition"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => void handleAddToCart()}
                className="flex-1 py-3.5 px-6 rounded-full bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] hover:from-[#4637EB] hover:to-[#7C4DFF] text-white font-bold text-sm flex items-center justify-center gap-2 transition shadow-lg shadow-[#5546FF]/25 disabled:opacity-40"
              >
                <ShoppingBag className="w-4 h-4" />
                {outOfStock ? 'Unavailable' : 'Add to Bag'}
              </button>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => void handleBuyNow()}
                className="py-3.5 px-6 rounded-full bg-[#FF647C] hover:bg-[#e84f68] text-white font-bold text-sm transition shadow-md disabled:opacity-40"
              >
                Buy Now
              </button>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => void toggleWishlist(product)}
                className={`flex-1 py-2.5 px-4 rounded-full border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                  isWishlisted
                    ? 'border-[#FF647C] bg-[#FF647C]/10 text-[#FF647C]'
                    : 'border-[#E2DDF8] dark:border-[#2A3556] hover:border-[#FF647C] text-neutral-700 dark:text-slate-200'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-[#FF647C]' : ''}`} />
                {isWishlisted ? 'Saved in Wishlist' : 'Add to Wishlist'}
              </button>
              <button
                type="button"
                onClick={() => toggleCompare(product)}
                className={`flex-1 py-2.5 px-4 rounded-full border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                  isCompared
                    ? 'border-[#5546FF] bg-[#5546FF] text-white'
                    : 'border-[#E2DDF8] dark:border-[#2A3556] hover:border-[#5546FF] text-neutral-700 dark:text-slate-200'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                {isCompared ? 'In Comparison' : 'Compare'}
              </button>
            </div>
          </div>

          <div className="bg-[#F7F5FF] dark:bg-[#171E33] rounded-2xl p-4 space-y-2.5 text-xs text-neutral-600 dark:text-slate-300 border border-[#E7E2FA] dark:border-[#2A3556]">
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-[#5546FF] shrink-0" />
              <span>
                {product.selling_price >= 499 ? 'Free delivery' : 'Standard delivery ₹49'} by{' '}
                <strong className="text-[#20213A] dark:text-white">{deliveryEta}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-[#FF647C] shrink-0" />
              <span>
                Delivering to {deliveryLocation.city} {deliveryLocation.pincode}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Store className="w-4 h-4 text-[#8B5CF6] shrink-0" />
              <span>Sold by {product.seller_name}</span>
            </div>
            <div className="flex flex-wrap gap-4 pt-1 border-t border-[#E7E2FA] dark:border-[#2A3556]">
              <span className="flex items-center gap-1.5">
                <RotateCcw className="w-3.5 h-3.5 text-[#10B981]" /> {product.return_policy}
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" /> {product.warranty_info}
              </span>
            </div>
          </div>

          {Object.keys(product.specifications || {}).length > 0 && (
            <div className="pt-2">
              <h2 className="text-xs font-extrabold uppercase tracking-widest text-[#8B5CF6] mb-3">
                Specifications
              </h2>
              <div className="border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl overflow-hidden text-xs">
                {Object.entries(product.specifications).map(([k, v], idx) => (
                  <div
                    key={k}
                    className={`grid grid-cols-5 px-4 py-2.5 ${
                      idx % 2 === 0
                        ? 'bg-[#F7F5FF] dark:bg-[#171E33]'
                        : 'bg-white dark:bg-[#1E2740]'
                    }`}
                  >
                    <span className="col-span-2 font-semibold text-neutral-500 dark:text-slate-400">
                      {k}
                    </span>
                    <span className="col-span-3 text-[#20213A] dark:text-slate-100 font-medium">
                      {v}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Frequently Bought Together */}
      {fbt.length > 0 && (
        <section className="bg-white dark:bg-[#1E2740] rounded-3xl border border-[#E7E2FA] dark:border-[#2A3556] p-6 sm:p-8">
          <h2 className="font-editorial text-2xl font-bold text-[#20213A] dark:text-white mb-5">
            Frequently Paired Together
          </h2>
          <div className="flex flex-col lg:flex-row items-start lg:items-center gap-6">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              {fbtBundle.map((item, idx) => (
                <React.Fragment key={item.id}>
                  {idx > 0 && <span className="text-xl font-light text-neutral-400">+</span>}
                  <div
                    className={`border rounded-2xl p-3.5 w-52 transition ${
                      selectedFbt.has(item.id)
                        ? 'border-[#5546FF] bg-[#5546FF]/5 dark:bg-[#5546FF]/15'
                        : 'border-[#E7E2FA] dark:border-[#2A3556] opacity-55'
                    }`}
                  >
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedFbt.has(item.id)}
                        disabled={item.stock_quantity <= 0}
                        onChange={() => {
                          setSelectedFbt((prev) => {
                            const next = new Set(prev);
                            if (next.has(item.id)) next.delete(item.id);
                            else next.add(item.id);
                            return next;
                          });
                        }}
                        className="mt-1 accent-[#5546FF]"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="h-20 bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl p-2 flex items-center justify-center mb-2">
                          <img
                            src={item.images[0]?.image_url || FALLBACK_PRODUCT_IMAGE}
                            alt={item.name}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                        <div className="text-xs font-medium line-clamp-2">{item.name}</div>
                        <div className="text-sm font-bold text-[#5546FF] dark:text-indigo-300 mt-1">
                          {formatINR(item.selling_price)}
                        </div>
                      </div>
                    </label>
                  </div>
                </React.Fragment>
              ))}
            </div>

            <div className="bg-[#F7F5FF] dark:bg-[#171E33] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-5 w-full lg:w-72 shrink-0">
              <div className="text-xs text-neutral-500 dark:text-slate-400">
                Bundle Total ({fbtSelectedItems.length} items)
              </div>
              <div className="text-2xl font-extrabold text-[#5546FF] dark:text-indigo-300 mt-1">
                {formatINR(fbtTotal)}
              </div>
              <button
                type="button"
                disabled={fbtSelectedItems.length === 0}
                onClick={() => void handleAddFbt()}
                className="mt-4 w-full py-3 px-4 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-xs font-bold transition disabled:opacity-40 shadow-sm"
              >
                Add Selected to Bag
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Customer Reviews */}
      <section className="bg-white dark:bg-[#1E2740] rounded-3xl border border-[#E7E2FA] dark:border-[#2A3556] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4 space-y-4">
          <h2 className="font-editorial text-2xl font-bold text-[#20213A] dark:text-white">
            Verified Reviews
          </h2>
          <div className="flex items-center gap-3">
            <RatingStars rating={product.average_rating} size="md" />
            <span className="text-base font-bold">{product.average_rating.toFixed(1)} / 5</span>
          </div>
          <p className="text-xs text-neutral-500 dark:text-slate-400">
            Based on {product.review_count} customer rating{product.review_count !== 1 ? 's' : ''}
          </p>

          <form
            onSubmit={handleReviewSubmit}
            className="border-t border-[#EFEBFD] dark:border-[#2A3556] pt-5 space-y-3"
          >
            <h3 className="font-bold text-sm">Share your review</h3>
            <select
              value={revRating}
              onChange={(e) => setRevRating(Number(e.target.value))}
              className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2 text-sm"
            >
              <option value={5}>5 Stars — Exceptional</option>
              <option value={4}>4 Stars — Very Good</option>
              <option value={3}>3 Stars — Satisfactory</option>
              <option value={2}>2 Stars — Subpar</option>
              <option value={1}>1 Star — Disappointing</option>
            </select>
            <input
              type="text"
              required
              value={revTitle}
              onChange={(e) => setRevTitle(e.target.value)}
              placeholder="Review headline"
              className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              required
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              placeholder="Describe quality, comfort, or delivery experience..."
              className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={revSubmitting}
              className="px-5 py-2.5 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-xs font-bold transition shadow-sm"
            >
              {revSubmitting ? 'Publishing...' : 'Publish Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-8 space-y-5 divide-y divide-[#EFEBFD] dark:divide-[#2A3556]">
          {reviews.length === 0 ? (
            <p className="text-sm text-neutral-500 dark:text-slate-400">
              No reviews yet. Be the first to review this item.
            </p>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="pt-5 first:pt-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#5546FF] to-[#8B5CF6] text-white text-xs font-bold flex items-center justify-center">
                    {r.user_name[0]}
                  </div>
                  <span className="text-sm font-semibold">{r.user_name}</span>
                  {r.verified_purchase && (
                    <span className="text-[11px] font-bold text-[#10B981] flex items-center gap-0.5">
                      <Check className="w-3 h-3" /> Verified Buyer
                    </span>
                  )}
                  <span className="text-xs text-neutral-400 dark:text-slate-400 ml-auto">
                    {formatDateIN(r.created_at)}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <RatingStars rating={r.rating} />
                  <span className="text-sm font-bold">{r.title}</span>
                </div>
                <p className="text-sm text-neutral-600 dark:text-slate-300 mt-2 leading-relaxed">
                  {r.comment}
                </p>
                <button
                  type="button"
                  onClick={() => void handleHelpful(r.id)}
                  className="mt-2.5 inline-flex items-center gap-1.5 text-xs text-neutral-500 dark:text-slate-400 border border-[#E2DDF8] dark:border-[#2A3556] rounded-full px-3 py-1 hover:border-[#5546FF] hover:text-[#5546FF] transition"
                >
                  <ThumbsUp className="w-3 h-3" /> Helpful ({r.helpful_count})
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className="space-y-6">
          <h2 className="font-editorial text-2xl font-bold text-[#20213A] dark:text-white">
            You May Also Like
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.slice(0, 3).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
