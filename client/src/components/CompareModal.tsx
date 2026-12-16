import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { FALLBACK_PRODUCT_IMAGE, formatINR, getPrimaryImage } from '../utils/format';
import { RatingStars } from './RatingStars';

export const CompareModal: React.FC = () => {
  const {
    compareProducts,
    isCompareOpen,
    setCompareOpen,
    toggleCompare,
    clearCompare,
    addToCart,
  } = useStore();

  if (!isCompareOpen) return null;

  const allSpecKeys = Array.from(
    new Set(compareProducts.flatMap((p) => Object.keys(p.specifications || {})))
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#1E2740] rounded-2xl max-w-6xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-[#E2DDF8] dark:border-[#2A3556]">
        <div className="px-6 py-4 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white flex items-center justify-between">
          <div>
            <h2 className="text-lg font-editorial font-semibold">
              Side-by-Side Comparison ({compareProducts.length}/4)
            </h2>
            <p className="text-xs text-indigo-100">
              Specifications, Indian Rupee pricing, and verified ratings
            </p>
          </div>
          <div className="flex items-center gap-4">
            {compareProducts.length > 0 && (
              <button
                type="button"
                onClick={clearCompare}
                className="text-xs text-white/90 hover:underline flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear all
              </button>
            )}
            <button
              type="button"
              onClick={() => setCompareOpen(false)}
              className="p-1.5 rounded-full hover:bg-white/15"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-auto flex-1 bg-[#F7F5FF] dark:bg-[#101426]">
          {compareProducts.length === 0 ? (
            <div className="text-center py-14 text-neutral-500 dark:text-slate-400 text-sm">
              Select up to 4 items using the compare icon on any product card to view specifications side by side.
            </div>
          ) : (
            <div className="bg-white dark:bg-[#1E2740] rounded-2xl border border-[#E2DDF8] dark:border-[#2A3556] overflow-hidden">
              <table className="w-full border-collapse text-sm min-w-[640px]">
                <thead>
                  <tr>
                    <th className="w-44 text-left p-4 bg-[#F7F5FF] dark:bg-[#171E33] border-b border-r border-[#E2DDF8] dark:border-[#2A3556] font-semibold text-neutral-600 dark:text-slate-300 align-top">
                      Product
                    </th>
                    {compareProducts.map((p) => (
                      <th
                        key={p.id}
                        className="p-4 border-b border-r last:border-r-0 border-[#E2DDF8] dark:border-[#2A3556] align-top text-left min-w-[200px]"
                      >
                        <div className="flex justify-end mb-1">
                          <button
                            type="button"
                            onClick={() => toggleCompare(p)}
                            className="text-xs text-neutral-400 hover:text-[#FF647C]"
                          >
                            Remove
                          </button>
                        </div>
                        <Link
                          to={`/product/${p.slug}`}
                          onClick={() => setCompareOpen(false)}
                          className="block h-36 bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl p-3 mb-3 flex items-center justify-center"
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
                        <Link
                          to={`/product/${p.slug}`}
                          onClick={() => setCompareOpen(false)}
                          className="font-semibold text-[#20213A] dark:text-white hover:text-[#5546FF] line-clamp-2 text-sm"
                        >
                          {p.name}
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2DDF8] dark:divide-[#2A3556]">
                  <tr>
                    <td className="p-3.5 bg-[#F7F5FF] dark:bg-[#171E33] border-r border-[#E2DDF8] dark:border-[#2A3556] font-semibold text-xs text-neutral-600 dark:text-slate-300">
                      Price (INR)
                    </td>
                    {compareProducts.map((p) => (
                      <td
                        key={p.id}
                        className="p-3.5 border-r last:border-r-0 border-[#E2DDF8] dark:border-[#2A3556]"
                      >
                        <div className="text-base font-bold text-[#5546FF] dark:text-indigo-300">
                          {formatINR(p.selling_price)}
                        </div>
                        {p.discount_percentage > 0 && (
                          <div className="text-xs text-neutral-500 dark:text-slate-400">
                            <span className="line-through">{formatINR(p.original_price)}</span>{' '}
                            <span className="text-[#FF647C] font-semibold">
                              (-{p.discount_percentage}%)
                            </span>
                          </div>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3.5 bg-[#F7F5FF] dark:bg-[#171E33] border-r border-[#E2DDF8] dark:border-[#2A3556] font-semibold text-xs text-neutral-600 dark:text-slate-300">
                      Rating
                    </td>
                    {compareProducts.map((p) => (
                      <td
                        key={p.id}
                        className="p-3.5 border-r last:border-r-0 border-[#E2DDF8] dark:border-[#2A3556]"
                      >
                        <RatingStars rating={p.average_rating} count={p.review_count} />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3.5 bg-[#F7F5FF] dark:bg-[#171E33] border-r border-[#E2DDF8] dark:border-[#2A3556] font-semibold text-xs text-neutral-600 dark:text-slate-300">
                      Brand
                    </td>
                    {compareProducts.map((p) => (
                      <td
                        key={p.id}
                        className="p-3.5 border-r last:border-r-0 border-[#E2DDF8] dark:border-[#2A3556]"
                      >
                        {p.brand}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3.5 bg-[#F7F5FF] dark:bg-[#171E33] border-r border-[#E2DDF8] dark:border-[#2A3556] font-semibold text-xs text-neutral-600 dark:text-slate-300">
                      Availability
                    </td>
                    {compareProducts.map((p) => (
                      <td
                        key={p.id}
                        className="p-3.5 border-r last:border-r-0 border-[#E2DDF8] dark:border-[#2A3556]"
                      >
                        {p.stock_quantity > 0 ? (
                          <span className="text-[#10B981] font-semibold text-xs">
                            In Stock ({p.stock_quantity} units)
                          </span>
                        ) : (
                          <span className="text-[#FF647C] font-semibold text-xs">Out of Stock</span>
                        )}
                      </td>
                    ))}
                  </tr>
                  {allSpecKeys.map((key) => (
                    <tr key={key}>
                      <td className="p-3.5 bg-[#F7F5FF] dark:bg-[#171E33] border-r border-[#E2DDF8] dark:border-[#2A3556] font-semibold text-xs text-neutral-600 dark:text-slate-300">
                        {key}
                      </td>
                      {compareProducts.map((p) => (
                        <td
                          key={p.id}
                          className="p-3.5 border-r last:border-r-0 border-[#E2DDF8] dark:border-[#2A3556] text-xs text-neutral-700 dark:text-slate-300"
                        >
                          {p.specifications?.[key] || '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    <td className="p-3.5 bg-[#F7F5FF] dark:bg-[#171E33] border-r border-[#E2DDF8] dark:border-[#2A3556] font-semibold text-xs text-neutral-600 dark:text-slate-300">
                      Action
                    </td>
                    {compareProducts.map((p) => (
                      <td
                        key={p.id}
                        className="p-3.5 border-r last:border-r-0 border-[#E2DDF8] dark:border-[#2A3556]"
                      >
                        <button
                          type="button"
                          disabled={p.stock_quantity <= 0}
                          onClick={() => void addToCart(p, 1)}
                          className="w-full py-2.5 px-4 rounded-full text-xs font-semibold bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white flex items-center justify-center gap-1.5 transition disabled:opacity-40"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" /> Add to Bag
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
