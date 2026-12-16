import React from 'react';
import { Link } from 'react-router-dom';
import { Headphones, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const Footer: React.FC = () => {
  const { settings, categories } = useStore();

  return (
    <footer className="mt-20 no-print border-t border-[#E6E0FC] dark:border-[#2A3556] bg-white dark:bg-[#171E33] transition-colors">
      {/* Colorful Value Pillars */}
      <div className="max-w-[1380px] mx-auto px-6 py-10 grid grid-cols-2 lg:grid-cols-4 gap-8 border-b border-[#EFEBFD] dark:border-[#2A3556]">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#5546FF]/10 text-[#5546FF] dark:bg-[#5546FF]/25 dark:text-indigo-300 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-sm text-[#20213A] dark:text-white">Pan-India Dispatch</div>
            <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              Free delivery above ₹{settings?.free_delivery_threshold || 499}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#10B981]/12 text-[#10B981] dark:bg-[#10B981]/20 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-sm text-[#20213A] dark:text-white">
              Authentic &amp; GST Billed
            </div>
            <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              100% genuine brands with official warranty
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#FF647C]/12 text-[#FF647C] dark:bg-[#FF647C]/20 flex items-center justify-center shrink-0">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-sm text-[#20213A] dark:text-white">7-Day Easy Returns</div>
            <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              Hassle-free doorstep pickup &amp; refunds
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#FF9F43]/15 text-[#FF9F43] dark:bg-[#FF9F43]/20 flex items-center justify-center shrink-0">
            <Headphones className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-sm text-[#20213A] dark:text-white">Concierge Care</div>
            <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              {settings?.support_phone || '1800-120-4545'} • {settings?.support_email || 'care@kora.in'}
            </p>
          </div>
        </div>
      </div>

      {/* Footer Columns */}
      <div className="max-w-[1380px] mx-auto px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-4 space-y-4">
          <Link to="/" className="inline-flex items-center gap-2">
            <span className="text-2xl font-editorial font-bold tracking-tight bg-gradient-to-r from-[#5546FF] via-[#8B5CF6] to-[#FF647C] bg-clip-text text-transparent">
              KORA
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
          </Link>
          <p className="text-sm text-neutral-500 dark:text-slate-400 max-w-xs leading-relaxed">
            India&apos;s vibrant curated marketplace for flagship tech, contemporary apparel,
            crafted livingware, and timeless books — priced transparently in INR (₹).
          </p>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#5546FF] dark:text-indigo-300 bg-[#F7F5FF] dark:bg-[#1E2740] border border-[#E2DDF8] dark:border-[#2A3556] px-3.5 py-1.5 rounded-full">
            <span>🇮🇳 India</span>
            <span>•</span>
            <span>INR (₹)</span>
          </div>
        </div>

        <div className="md:col-span-2 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-widest text-[#8B5CF6]">
            Collections
          </h3>
          <ul className="space-y-2 text-sm text-neutral-600 dark:text-slate-300">
            {categories.slice(0, 6).map((c) => (
              <li key={c.id}>
                <Link
                  to={`/category/${c.slug}`}
                  className="hover:text-[#5546FF] dark:hover:text-indigo-300 transition"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-3 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-widest text-[#FF647C]">
            Curated Edits
          </h3>
          <ul className="space-y-2 text-sm text-neutral-600 dark:text-slate-300">
            <li>
              <Link to="/search?todaysDeal=true" className="hover:text-[#5546FF] transition">
                Exclusive Deals
              </Link>
            </li>
            <li>
              <Link to="/search?bestSeller=true" className="hover:text-[#5546FF] transition">
                Most Loved Bestsellers
              </Link>
            </li>
            <li>
              <Link to="/search?trending=true" className="hover:text-[#5546FF] transition">
                Trending Now
              </Link>
            </li>
            <li>
              <Link to="/search?sort=newest" className="hover:text-[#5546FF] transition">
                New Arrivals
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-widest text-[#10B981]">
            Client Services
          </h3>
          <ul className="space-y-2 text-sm text-neutral-600 dark:text-slate-300">
            <li>
              <Link to="/account" className="hover:text-[#5546FF] transition">
                Profile, Theme &amp; Addresses
              </Link>
            </li>
            <li>
              <Link to="/orders" className="hover:text-[#5546FF] transition">
                Orders &amp; Live Tracking
              </Link>
            </li>
            <li>
              <Link to="/wishlist" className="hover:text-[#5546FF] transition">
                Saved Wishlist
              </Link>
            </li>
            <li>
              <Link to="/support" className="hover:text-[#5546FF] transition">
                Help &amp; Return Policy
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="bg-[#F7F5FF] dark:bg-[#101426] border-t border-[#E6E0FC] dark:border-[#2A3556] py-5 px-6">
        <div className="max-w-[1380px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-500 dark:text-slate-400">
          <span>© 2026 Kora Collective India Pvt. Ltd. All prices in Indian Rupees (₹).</span>
          <span>Privacy • Terms of Sale • GST Compliant Marketplace</span>
        </div>
      </div>
    </footer>
  );
};
