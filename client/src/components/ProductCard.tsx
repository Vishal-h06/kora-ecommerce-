import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Plus, Scale, Zap } from 'lucide-react';
import type { Product } from '../../../shared/types';
import { FALLBACK_PRODUCT_IMAGE, formatINR, getPrimaryImage } from '../utils/format';
import { useStore } from '../context/StoreContext';
import { RatingStars } from './RatingStars';

interface ProductCardProps {
  product: Product;
  compact?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, compact = false }) => {
  const { addToCart, toggleWishlist, wishlistIds, toggleCompare, compareProducts, user } =
    useStore();
  const navigate = useNavigate();

  const imgSrc = getPrimaryImage(product.images);
  const isWishlisted = wishlistIds.has(product.id);
  const isCompared = compareProducts.some((p) => p.id === product.id);
  const outOfStock =
    product.stock_quantity <= 0 || product.availability_status === 'discontinued';

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    await addToCart(product, 1);
  };

  return (
    <div className="group bg-white dark:bg-[#1E2740] rounded-2xl border border-[#E7E2FA] dark:border-[#2A3556] overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_45px_-15px_rgba(85,70,255,0.22)] dark:hover:shadow-[0_20px_45px_-15px_rgba(0,0,0,0.5)] relative">
      {/* Vibrant Discount & Flash Badges */}
      <div className="absolute top-3.5 left-3.5 z-10 flex items-center gap-1.5">
        {product.discount_percentage > 0 && (
          <span className="bg-gradient-to-r from-[#FF647C] to-[#FF9F43] text-white text-[11px] font-bold tracking-wide px-2.5 py-0.5 rounded-full shadow-sm">
            {product.discount_percentage}% OFF
          </span>
        )}
        {product.is_flash_sale && (
          <span className="bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
            <Zap className="w-2.5 h-2.5 fill-current" /> Flash
          </span>
        )}
      </div>

      {/* Wishlist & Compare */}
      <div className="absolute top-3.5 right-3.5 z-10 flex flex-col gap-1.5 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!user) {
              navigate('/login');
              return;
            }
            void toggleWishlist(product);
          }}
          title={isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}
          className={`w-8 h-8 rounded-full flex items-center justify-center border backdrop-blur-sm transition shadow-xs ${
            isWishlisted
              ? 'bg-[#FF647C]/15 border-[#FF647C]/40 text-[#FF647C]'
              : 'bg-white/95 dark:bg-[#171E33]/90 border-[#E7E2FA] dark:border-[#2A3556] text-neutral-500 dark:text-slate-300 hover:text-[#FF647C]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#FF647C]' : ''}`} />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleCompare(product);
          }}
          title="Compare"
          className={`w-8 h-8 rounded-full flex items-center justify-center border backdrop-blur-sm transition shadow-xs ${
            isCompared
              ? 'bg-[#5546FF] border-[#5546FF] text-white'
              : 'bg-white/95 dark:bg-[#171E33]/90 border-[#E7E2FA] dark:border-[#2A3556] text-neutral-500 dark:text-slate-300 hover:text-[#5546FF]'
          }`}
        >
          <Scale className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Product Photography Canvas */}
      <Link
        to={`/product/${product.slug}`}
        className={`block bg-gradient-to-br from-[#F7F5FF] to-[#EFEBFD] dark:from-[#171E33] dark:to-[#1A2238] ${
          compact ? 'h-52 p-5' : 'h-64 p-6'
        } flex items-center justify-center overflow-hidden`}
      >
        <img
          src={imgSrc}
          alt={product.name}
          loading="lazy"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = FALLBACK_PRODUCT_IMAGE;
          }}
          className="max-h-full max-w-full object-contain transition-transform duration-500 ease-out group-hover:scale-105"
        />
      </Link>

      {/* Product Info */}
      <div className="p-5 flex flex-col flex-1 justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] uppercase tracking-[0.14em] font-bold text-[#8B5CF6] dark:text-purple-300">
              {product.brand}
            </span>
            <RatingStars rating={product.average_rating} />
          </div>

          <Link
            to={`/product/${product.slug}`}
            className="text-[15px] font-semibold text-[#20213A] dark:text-[#F8FAFC] hover:text-[#5546FF] dark:hover:text-indigo-300 line-clamp-2 leading-snug transition-colors"
          >
            {product.name}
          </Link>
        </div>

        <div className="flex items-end justify-between gap-2 pt-3 border-t border-[#F0ECFE] dark:border-[#2A3556]">
          <div>
            <div className="text-lg font-extrabold text-[#20213A] dark:text-white tracking-tight">
              {formatINR(product.selling_price)}
            </div>
            {product.original_price > product.selling_price && (
              <div className="text-xs text-neutral-400 dark:text-slate-400 line-through">
                {formatINR(product.original_price)}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={handleAdd}
            className={`px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1 transition-all shadow-xs ${
              outOfStock
                ? 'bg-neutral-200 dark:bg-[#2A3556] text-neutral-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] hover:from-[#4637EB] hover:to-[#7C4DFF] text-white active:scale-95 shadow-[#5546FF]/20'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            {outOfStock ? 'Sold Out' : 'Add'}
          </button>
        </div>
      </div>
    </div>
  );
};
