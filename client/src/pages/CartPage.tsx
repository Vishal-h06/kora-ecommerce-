import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
} from 'lucide-react';
import type { Coupon } from '../../../shared/types';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../api/client';
import { FALLBACK_PRODUCT_IMAGE, formatINR, getPrimaryImage } from '../utils/format';

export const CartPage: React.FC = () => {
  const {
    user,
    cartItems,
    savedItems,
    cartSummary,
    updateCartItem,
    removeFromCart,
    refreshCart,
    showToast,
  } = useStore();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState('');
  const [availableCoupons, setAvailableCoupons] = useState<Coupon[]>([]);

  useEffect(() => {
    apiFetch<{ coupons: Coupon[] }>('/api/cart/coupons/available')
      .then((d) => setAvailableCoupons(d.coupons))
      .catch(() => {});
  }, []);

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white dark:bg-[#1E2740] rounded-3xl border border-[#E7E2FA] dark:border-[#2A3556] p-10 text-center space-y-4">
          <ShoppingBag className="w-12 h-12 text-[#5546FF] mx-auto" />
          <h1 className="font-editorial text-2xl font-bold">Your Shopping Bag Awaits</h1>
          <p className="text-sm text-neutral-500 dark:text-slate-400">
            Sign in to view your saved pieces, apply promo coupons, and check out seamlessly.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              to="/login"
              className="px-7 py-3 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-sm font-bold transition shadow-md"
            >
              Sign in
            </Link>
            <Link
              to="/"
              className="px-6 py-3 border border-[#E2DDF8] dark:border-[#2A3556] rounded-full text-sm font-semibold hover:bg-[#F7F5FF] dark:hover:bg-[#171E33] transition"
            >
              Continue Exploring
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const applyCoupon = async (code: string) => {
    setCouponError('');
    try {
      await apiFetch('/api/cart/coupon/validate', {
        method: 'POST',
        body: JSON.stringify({ code }),
      });
      setAppliedCoupon(code.toUpperCase());
      await refreshCart(code.toUpperCase());
      showToast(`Coupon ${code.toUpperCase()} applied!`);
    } catch (err) {
      setCouponError(err instanceof Error ? err.message : 'Invalid coupon');
    }
  };

  const removeCoupon = async () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError('');
    await refreshCart();
  };

  const freeProgress = Math.min(
    100,
    Math.round((cartSummary.subtotal / (cartSummary.freeDeliveryThreshold || 499)) * 100)
  );

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white dark:bg-[#1E2740] rounded-3xl border border-[#E7E2FA] dark:border-[#2A3556] p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-[#EFEBFD] dark:border-[#2A3556] pb-4 mb-5">
              <h1 className="font-editorial text-2xl sm:text-3xl font-bold">Shopping Bag</h1>
              <Link
                to="/"
                className="text-xs font-bold text-[#5546FF] dark:text-indigo-300 hover:underline"
              >
                Continue Shopping
              </Link>
            </div>

            {cartItems.length === 0 ? (
              <div className="py-14 text-center space-y-4">
                <ShoppingBag className="w-12 h-12 text-[#8B5CF6]/40 mx-auto" />
                <h2 className="font-editorial text-xl font-bold">Your bag is currently empty</h2>
                <p className="text-sm text-neutral-500 dark:text-slate-400">
                  Discover colorful deals across electronics, fashion, livingware, and books.
                </p>
                <Link
                  to="/"
                  className="inline-block px-7 py-3 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-sm font-bold transition shadow-md"
                >
                  Explore Collection
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[#EFEBFD] dark:divide-[#2A3556]">
                {cartItems.map((item) => {
                  const p = item.product;
                  const maxStock = p.stock_quantity;
                  return (
                    <div key={item.id} className="py-5 flex flex-col sm:flex-row gap-5">
                      <Link
                        to={`/product/${p.slug}`}
                        className="w-28 h-28 bg-[#F7F5FF] dark:bg-[#171E33] rounded-2xl p-3 shrink-0 flex items-center justify-center"
                      >
                        <img
                          src={getPrimaryImage(p.images)}
                          alt={p.name}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = FALLBACK_PRODUCT_IMAGE;
                          }}
                          className="max-h-full max-w-full object-contain"
                        />
                      </Link>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="text-[11px] uppercase tracking-widest text-[#8B5CF6] font-bold">
                              {p.brand}
                            </div>
                            <Link
                              to={`/product/${p.slug}`}
                              className="text-base font-semibold hover:text-[#5546FF] dark:hover:text-indigo-300"
                            >
                              {p.name}
                            </Link>
                            <div className="text-xs mt-1">
                              {maxStock > 0 ? (
                                <span className="text-[#10B981] font-semibold">
                                  In Stock ({maxStock} available)
                                </span>
                              ) : (
                                <span className="text-[#FF647C] font-bold">Out of Stock</span>
                              )}
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="text-lg font-extrabold text-[#5546FF] dark:text-indigo-300">
                              {formatINR(p.selling_price * item.quantity)}
                            </div>
                            {p.original_price > p.selling_price && (
                              <div className="text-xs text-neutral-400 line-through">
                                {formatINR(p.original_price * item.quantity)}
                              </div>
                            )}
                            <div className="text-[11px] text-neutral-400">
                              {formatINR(p.selling_price)} each
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 mt-4">
                          <div className="inline-flex items-center border border-[#E2DDF8] dark:border-[#2A3556] rounded-full bg-[#F7F5FF] dark:bg-[#171E33] px-1 py-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                void updateCartItem(p.id, { quantity: item.quantity - 1 })
                              }
                              className="p-1.5 hover:bg-white dark:hover:bg-[#1E2740] rounded-full transition"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-3 text-sm font-bold">{item.quantity}</span>
                            <button
                              type="button"
                              disabled={item.quantity >= maxStock}
                              onClick={() =>
                                void updateCartItem(p.id, { quantity: item.quantity + 1 })
                              }
                              className="p-1.5 hover:bg-white dark:hover:bg-[#1E2740] rounded-full transition disabled:opacity-40"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => void removeFromCart(p.id)}
                            className="text-xs text-neutral-500 dark:text-slate-400 hover:text-[#FF647C] flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Remove
                          </button>

                          <button
                            type="button"
                            onClick={() => void updateCartItem(p.id, { savedForLater: true })}
                            className="text-xs text-[#5546FF] dark:text-indigo-300 hover:underline flex items-center gap-1 font-semibold"
                          >
                            <Bookmark className="w-3.5 h-3.5" /> Save for later
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {savedItems.length > 0 && (
            <div className="bg-white dark:bg-[#1E2740] rounded-3xl border border-[#E7E2FA] dark:border-[#2A3556] p-6 sm:p-8">
              <h2 className="font-editorial text-xl font-bold mb-4">
                Saved for Later ({savedItems.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {savedItems.map((item) => (
                  <div
                    key={item.id}
                    className="border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-4 flex gap-3.5"
                  >
                    <img
                      src={getPrimaryImage(item.product.images)}
                      alt={item.product.name}
                      className="w-16 h-16 object-contain bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl p-1.5"
                    />
                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/product/${item.product.slug}`}
                        className="text-sm font-medium line-clamp-2 hover:text-[#5546FF]"
                      >
                        {item.product.name}
                      </Link>
                      <div className="text-sm font-bold text-[#5546FF] dark:text-indigo-300 mt-1">
                        {formatINR(item.product.selling_price)}
                      </div>
                      <div className="flex gap-3 mt-2">
                        <button
                          type="button"
                          onClick={() =>
                            void updateCartItem(item.product.id, { savedForLater: false })
                          }
                          className="text-xs font-bold text-[#10B981] hover:underline"
                        >
                          Move to Bag
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeFromCart(item.product.id)}
                          className="text-xs text-[#FF647C] hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white dark:bg-[#1E2740] rounded-3xl border border-[#E7E2FA] dark:border-[#2A3556] p-6 space-y-5 sticky top-24">
            <h2 className="font-editorial text-xl font-bold">Order Summary</h2>

            <div className="bg-[#10B981]/10 border border-[#10B981]/25 rounded-2xl p-3.5 text-xs">
              {cartSummary.deliveryCharge === 0 && cartSummary.subtotal > 0 ? (
                <div className="flex items-center gap-2 text-[#10B981] font-bold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Your order qualifies for FREE Delivery!
                </div>
              ) : (
                <div>
                  <div className="font-medium">
                    Add{' '}
                    <span className="font-bold text-[#10B981]">
                      {formatINR(
                        Math.max(0, cartSummary.freeDeliveryThreshold - cartSummary.subtotal)
                      )}
                    </span>{' '}
                    more for free delivery
                  </div>
                  <div className="h-1.5 bg-[#E2DDF8] dark:bg-[#2A3556] rounded-full mt-2 overflow-hidden">
                    <div
                      className="h-full bg-[#10B981] transition-all"
                      style={{ width: `${freeProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="bg-[#F7F5FF] dark:bg-[#171E33] border border-[#E2DDF8] dark:border-[#2A3556] rounded-2xl p-4 space-y-3">
              <div className="text-xs font-bold flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#FF647C]" /> Apply Promo Coupon
              </div>
              {appliedCoupon ? (
                <div className="flex items-center justify-between bg-[#10B981]/15 text-[#10B981] px-3 py-2 rounded-xl text-xs font-bold">
                  <span>
                    {appliedCoupon} (-{formatINR(cartSummary.discountAmount)})
                  </span>
                  <button
                    type="button"
                    onClick={() => void removeCoupon()}
                    className="text-[#FF647C] underline"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="FESTIVE10"
                    className="flex-1 border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 text-xs bg-white dark:bg-[#1E2740] uppercase"
                  />
                  <button
                    type="button"
                    onClick={() => couponInput.trim() && void applyCoupon(couponInput.trim())}
                    className="px-4 py-2 bg-[#5546FF] hover:bg-[#4637EB] text-white rounded-xl text-xs font-bold transition"
                  >
                    Apply
                  </button>
                </div>
              )}
              {couponError && <p className="text-xs text-[#FF647C]">{couponError}</p>}

              {availableCoupons.length > 0 && !appliedCoupon && (
                <div className="flex flex-wrap gap-1.5">
                  {availableCoupons.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => {
                        setCouponInput(c.code);
                        void applyCoupon(c.code);
                      }}
                      className="text-[11px] bg-white dark:bg-[#1E2740] border border-dashed border-[#8B5CF6] hover:bg-[#8B5CF6]/10 px-2.5 py-0.5 rounded-full font-bold text-[#8B5CF6]"
                    >
                      {c.code}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2.5 text-sm border-t border-[#EFEBFD] dark:border-[#2A3556] pt-4">
              <div className="flex justify-between text-neutral-500 dark:text-slate-400">
                <span>Total MRP ({cartSummary.itemCount} items)</span>
                <span>{formatINR(cartSummary.mrpTotal)}</span>
              </div>
              <div className="flex justify-between text-[#10B981] font-medium">
                <span>Product Savings</span>
                <span>-{formatINR(cartSummary.productSavings)}</span>
              </div>
              {cartSummary.discountAmount > 0 && (
                <div className="flex justify-between text-[#10B981] font-medium">
                  <span>Coupon ({appliedCoupon})</span>
                  <span>-{formatINR(cartSummary.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-neutral-500 dark:text-slate-400">
                <span>Delivery</span>
                <span>
                  {cartSummary.deliveryCharge === 0 ? (
                    <span className="text-[#10B981] font-bold">FREE</span>
                  ) : (
                    formatINR(cartSummary.deliveryCharge)
                  )}
                </span>
              </div>
              <div className="flex justify-between text-xs text-neutral-400">
                <span>Included GST ({cartSummary.gstPercentage}%)</span>
                <span>{formatINR(cartSummary.gstIncluded)}</span>
              </div>
              <div className="border-t border-[#EFEBFD] dark:border-[#2A3556] pt-3 flex justify-between text-lg font-extrabold">
                <span>Total Payable</span>
                <span className="text-[#5546FF] dark:text-indigo-300">
                  {formatINR(cartSummary.totalAmount)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={cartItems.length === 0}
              onClick={() =>
                navigate('/checkout', {
                  state: { couponCode: appliedCoupon },
                })
              }
              className="w-full py-3.5 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] hover:from-[#4637EB] hover:to-[#7C4DFF] text-white font-bold text-sm rounded-full flex items-center justify-center gap-2 transition shadow-lg shadow-[#5546FF]/25 disabled:opacity-40"
            >
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-center gap-1.5 text-xs text-neutral-500 dark:text-slate-400">
              <ShieldCheck className="w-4 h-4 text-[#10B981]" />
              Encrypted Checkout • 100% Authentic Products
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
