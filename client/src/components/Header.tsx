import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  ChevronDown,
  Headphones,
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  Scale,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  TrendingUp,
  User as UserIcon,
  X,
  Zap,
} from 'lucide-react';
import type { Product } from '../../../shared/types';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../api/client';
import { FALLBACK_PRODUCT_IMAGE, formatINR, getPrimaryImage } from '../utils/format';

interface Suggestion {
  id: number;
  name: string;
  slug: string;
  brand: string;
  selling_price: number;
  category_name: string;
  image_url: string;
}

const PIN_PRESETS = [
  { city: 'Mumbai', pincode: '400050' },
  { city: 'Bengaluru', pincode: '560038' },
  { city: 'New Delhi', pincode: '110016' },
  { city: 'Hyderabad', pincode: '500081' },
  { city: 'Chennai', pincode: '600001' },
  { city: 'Pune', pincode: '411001' },
];

export const Header: React.FC = () => {
  const {
    user,
    categories,
    settings,
    cartSummary,
    wishlistItems,
    compareProducts,
    setCompareOpen,
    notifications,
    unreadNotifications,
    refreshNotifications,
    deliveryLocation,
    setDeliveryLocation,
    logout,
  } = useStore();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeDrawerCatSlug, setActiveDrawerCatSlug] = useState<string>('');
  const [drawerProducts, setDrawerProducts] = useState<Product[]>([]);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [locModalOpen, setLocModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState(deliveryLocation.pincode);
  const [cityInput, setCityInput] = useState(deliveryLocation.city);
  const [pinError, setPinError] = useState('');

  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (drawerOpen && categories.length > 0 && !activeDrawerCatSlug) {
      setActiveDrawerCatSlug(categories[0].slug);
    }
  }, [drawerOpen, categories, activeDrawerCatSlug]);

  useEffect(() => {
    if (!drawerOpen || !activeDrawerCatSlug) return;
    let active = true;
    setDrawerLoading(true);
    apiFetch<{ products: Product[] }>(
      `/api/products?category=${encodeURIComponent(activeDrawerCatSlug)}&limit=4`
    )
      .then((res) => {
        if (active) setDrawerProducts(res.products);
      })
      .catch(() => {
        if (active) setDrawerProducts([]);
      })
      .finally(() => {
        if (active) setDrawerLoading(false);
      });
    return () => {
      active = false;
    };
  }, [drawerOpen, activeDrawerCatSlug]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    const q = searchTerm.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await apiFetch<{ suggestions: Suggestion[] }>(
          `/api/products/suggestions?q=${encodeURIComponent(q)}`
        );
        setSuggestions(res.suggestions);
        setShowSuggestions(true);
      } catch {
        setSuggestions([]);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    setSearchOpen(false);
    const params = new URLSearchParams();
    if (searchTerm.trim()) params.set('q', searchTerm.trim());
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    navigate(`/search?${params.toString()}`);
  };

  const handleLocationSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pinInput.trim())) {
      setPinError('Enter a valid 6-digit Indian PIN code.');
      return;
    }
    setPinError('');
    setDeliveryLocation({
      city: cityInput.trim() || 'India',
      pincode: pinInput.trim(),
    });
    setLocModalOpen(false);
  };

  const markNotifRead = async (id: number, link?: string | null) => {
    try {
      await apiFetch(`/api/user/notifications/${id}/read`, { method: 'PUT' });
      await refreshNotifications();
    } catch {
      // ignore
    }
    setNotifOpen(false);
    if (link) navigate(link);
  };

  return (
    <header className="sticky top-0 z-40 no-print">
      {/* Vibrant Indigo-to-Purple Top Promo Strip */}
      <div className="bg-gradient-to-r from-[#5546FF] via-[#8B5CF6] to-[#FF647C] text-white text-[11px] tracking-wide py-1.5 px-4 flex items-center justify-between">
        <div className="max-w-[1380px] mx-auto w-full flex items-center justify-between gap-4">
          <span className="truncate font-semibold">
            {settings?.announcement_bar ||
              'Festive Savings Live! Extra 10% Off with FESTIVE10 • Free Delivery above ₹499'}
          </span>
          <div className="hidden sm:flex items-center gap-4 shrink-0 text-white/90">
            <button
              type="button"
              onClick={() => {
                setPinInput(deliveryLocation.pincode);
                setCityInput(deliveryLocation.city);
                setLocModalOpen(true);
              }}
              className="inline-flex items-center gap-1 hover:text-white font-medium transition"
            >
              <MapPin className="w-3 h-3" />
              {deliveryLocation.city} {deliveryLocation.pincode}
            </button>
            <Link to="/support" className="hover:text-white font-medium transition">
              Concierge Support
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="bg-white/95 dark:bg-[#171E33]/95 backdrop-blur-md border-b border-[#E7E2FA] dark:border-[#2A3556] transition-colors">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between gap-4">
          {/* Left: Three-Line "All" Explorer + KORA Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F7F5FF] dark:bg-[#1E2740] border border-[#E2DDF8] dark:border-[#2A3556] hover:bg-gradient-to-r hover:from-[#5546FF] hover:to-[#8B5CF6] hover:text-white hover:border-transparent text-xs font-bold text-[#20213A] dark:text-slate-200 transition"
              aria-label="Open All Collections Explorer"
            >
              <Menu className="w-4 h-4" />
              <span>All</span>
            </button>

            <Link to="/" className="inline-flex items-center gap-2 group">
              <span className="text-2xl sm:text-[26px] font-editorial font-bold tracking-tight bg-gradient-to-r from-[#5546FF] via-[#8B5CF6] to-[#FF647C] bg-clip-text text-transparent">
                KORA
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] group-hover:scale-125 transition-transform" />
            </Link>
          </div>

          {/* Center: Clean Category Links */}
          <nav className="hidden lg:flex items-center gap-6 text-[13px] font-semibold text-[#20213A] dark:text-slate-200">
            {categories.slice(0, 6).map((cat) => (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                className="hover:text-[#5546FF] dark:hover:text-indigo-300 transition-colors whitespace-nowrap"
              >
                {cat.name}
              </Link>
            ))}
            <Link
              to="/search?todaysDeal=true"
              className="text-[#FF647C] font-bold hover:opacity-80 transition whitespace-nowrap flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" /> Deals
            </Link>
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#F7F5FF] dark:bg-[#1E2740] border border-[#E2DDF8] dark:border-[#2A3556] hover:border-[#5546FF] text-xs font-semibold text-[#20213A] dark:text-slate-200 transition"
              aria-label="Search products"
            >
              <Search className="w-4 h-4 text-[#5546FF] dark:text-indigo-300" />
              <span className="hidden md:inline">Search</span>
            </button>

            {compareProducts.length > 0 && (
              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#8B5CF6]/15 text-[#8B5CF6] dark:text-purple-300 text-xs font-bold hover:bg-[#8B5CF6]/25 transition"
              >
                <Scale className="w-3.5 h-3.5" />
                <span>Compare ({compareProducts.length})</span>
              </button>
            )}

            {user && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative p-2 rounded-full hover:bg-[#F7F5FF] dark:hover:bg-[#1E2740] text-[#20213A] dark:text-slate-200 transition"
                  aria-label="Notifications"
                >
                  <Bell className="w-[18px] h-[18px]" />
                  {unreadNotifications > 0 && (
                    <span className="absolute top-1 right-1 bg-[#FF647C] text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                      {unreadNotifications}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-[#1E2740] text-[#20213A] dark:text-slate-100 rounded-2xl shadow-2xl border border-[#E2DDF8] dark:border-[#2A3556] z-50 overflow-hidden">
                    <div className="px-4 py-3 bg-[#F7F5FF] dark:bg-[#171E33] border-b border-[#E2DDF8] dark:border-[#2A3556] flex items-center justify-between">
                      <span className="text-xs font-bold">Notifications</span>
                      {unreadNotifications > 0 && (
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch('/api/user/notifications/read-all', { method: 'PUT' });
                            await refreshNotifications();
                          }}
                          className="text-[11px] text-[#5546FF] dark:text-indigo-300 font-semibold hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#EFEBFD] dark:divide-[#2A3556]">
                      {notifications.length === 0 ? (
                        <div className="p-5 text-xs text-neutral-500 dark:text-slate-400 text-center">
                          No notifications yet.
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => void markNotifRead(n.id, n.link)}
                            className={`w-full text-left p-3.5 hover:bg-[#F7F5FF] dark:hover:bg-[#171E33] transition ${
                              n.is_read ? 'opacity-65' : 'bg-[#5546FF]/5 dark:bg-[#5546FF]/15'
                            }`}
                          >
                            <div className="text-xs font-bold">{n.title}</div>
                            <div className="text-[11px] text-neutral-500 dark:text-slate-400 mt-0.5">
                              {n.message}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Account Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setAccountOpen(true)}
              onMouseLeave={() => setAccountOpen(false)}
            >
              <Link
                to={user ? '/account' : '/login'}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-full hover:bg-[#F7F5FF] dark:hover:bg-[#1E2740] text-xs font-semibold text-[#20213A] dark:text-slate-200 transition"
              >
                <UserIcon className="w-[18px] h-[18px] text-[#5546FF] dark:text-indigo-300" />
                <span className="hidden sm:inline">
                  {user ? user.name.split(' ')[0] : 'Sign In'}
                </span>
                <ChevronDown className="w-3 h-3 text-neutral-400 hidden sm:inline" />
              </Link>

              {accountOpen && (
                <div className="absolute right-0 top-full pt-1 w-64 z-50">
                  <div className="bg-white dark:bg-[#1E2740] text-[#20213A] dark:text-slate-100 rounded-2xl shadow-2xl border border-[#E2DDF8] dark:border-[#2A3556] p-3.5">
                    {!user ? (
                      <div className="text-center pb-3 border-b border-[#EFEBFD] dark:border-[#2A3556]">
                        <Link
                          to="/login"
                          onClick={() => setAccountOpen(false)}
                          className="block w-full py-2.5 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-xs font-bold transition shadow-sm"
                        >
                          Sign in to KORA
                        </Link>
                        <p className="text-[11px] text-neutral-500 dark:text-slate-400 mt-2">
                          New here?{' '}
                          <Link
                            to="/register"
                            onClick={() => setAccountOpen(false)}
                            className="text-[#5546FF] dark:text-indigo-300 hover:underline font-semibold"
                          >
                            Create an account
                          </Link>
                        </p>
                      </div>
                    ) : (
                      <div className="pb-2.5 mb-2 border-b border-[#EFEBFD] dark:border-[#2A3556]">
                        <div className="text-sm font-bold truncate">{user.name}</div>
                        <div className="text-xs text-neutral-500 dark:text-slate-400 truncate">
                          {user.email}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1 text-xs pt-1">
                      <Link
                        to="/account"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2 px-2.5 py-2 rounded-xl hover:bg-[#F7F5FF] dark:hover:bg-[#171E33]"
                      >
                        <UserIcon className="w-3.5 h-3.5 text-[#5546FF]" /> Profile, Theme &amp; Addresses
                      </Link>
                      <Link
                        to="/orders"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2 px-2.5 py-2 rounded-xl hover:bg-[#F7F5FF] dark:hover:bg-[#171E33]"
                      >
                        <Package className="w-3.5 h-3.5 text-[#8B5CF6]" /> Orders &amp; Tracking
                      </Link>
                      <Link
                        to="/wishlist"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2 px-2.5 py-2 rounded-xl hover:bg-[#F7F5FF] dark:hover:bg-[#171E33]"
                      >
                        <Heart className="w-3.5 h-3.5 text-[#FF647C]" /> Wishlist ({wishlistItems.length})
                      </Link>
                      {user?.role === 'admin' && (
                        <Link
                          to="/admin"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#10B981]/12 text-[#10B981] font-bold hover:bg-[#10B981]/20"
                        >
                          <LayoutDashboard className="w-3.5 h-3.5" /> Admin Studio
                        </Link>
                      )}
                      {user && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountOpen(false);
                            logout();
                            navigate('/');
                          }}
                          className="w-full text-left flex items-center gap-2 px-2.5 py-2 rounded-xl text-[#FF647C] hover:bg-[#FF647C]/10 mt-1"
                        >
                          <LogOut className="w-3.5 h-3.5" /> Sign Out
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Wishlist */}
            <Link
              to="/wishlist"
              className="relative p-2 rounded-full hover:bg-[#F7F5FF] dark:hover:bg-[#1E2740] text-[#20213A] dark:text-slate-200 transition"
              title="Wishlist"
            >
              <Heart className="w-[18px] h-[18px] text-[#FF647C]" />
              {wishlistItems.length > 0 && (
                <span className="absolute top-1 right-1 bg-[#FF647C] text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                  {wishlistItems.length}
                </span>
              )}
            </Link>

            {/* Bag Button */}
            <Link
              to="/cart"
              className="flex items-center gap-2 pl-3.5 pr-2.5 py-1.5 rounded-full bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] hover:from-[#4637EB] hover:to-[#7C4DFF] text-white text-xs font-bold transition shadow-md shadow-[#5546FF]/20"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Bag</span>
              <span className="bg-white/25 px-1.5 py-0.5 rounded-full text-[11px] font-extrabold">
                {cartSummary.itemCount}
              </span>
            </Link>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div
            ref={searchRef}
            className="border-t border-[#E7E2FA] dark:border-[#2A3556] bg-white dark:bg-[#171E33] py-3.5 px-4 sm:px-6"
          >
            <div className="max-w-3xl mx-auto relative">
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-center bg-[#F7F5FF] dark:bg-[#1E2740] border border-[#E2DDF8] dark:border-[#2A3556] rounded-full overflow-hidden focus-within:border-[#5546FF] focus-within:ring-2 focus-within:ring-[#5546FF]/20"
              >
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="hidden sm:block bg-transparent text-xs font-semibold text-neutral-600 dark:text-slate-300 pl-4 pr-2 py-2.5 border-r border-[#E2DDF8] dark:border-[#2A3556] focus:outline-none"
                >
                  <option value="all" className="dark:bg-[#1E2740]">
                    All Collections
                  </option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug} className="dark:bg-[#1E2740]">
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  autoFocus
                  value={searchTerm}
                  onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search smartphones, laptops, sneakers, skincare, books..."
                  className="flex-1 bg-transparent px-4 py-2.5 text-sm text-[#20213A] dark:text-white placeholder-neutral-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white px-5 py-2.5 text-xs font-bold transition"
                >
                  Search
                </button>
              </form>

              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-13 bg-white dark:bg-[#1E2740] rounded-2xl shadow-2xl border border-[#E2DDF8] dark:border-[#2A3556] z-50 overflow-hidden">
                  {suggestions.map((item) => (
                    <Link
                      key={item.id}
                      to={`/product/${item.slug}`}
                      onClick={() => {
                        setShowSuggestions(false);
                        setSearchOpen(false);
                      }}
                      className="flex items-center gap-3.5 px-4 py-2.5 hover:bg-[#F7F5FF] dark:hover:bg-[#171E33] border-b border-[#EFEBFD] dark:border-[#2A3556] last:border-none"
                    >
                      <img
                        src={item.image_url || FALLBACK_PRODUCT_IMAGE}
                        alt={item.name}
                        className="w-10 h-10 object-contain bg-[#F7F5FF] dark:bg-[#171E33] rounded-lg p-1 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-[#20213A] dark:text-white truncate">
                          {item.name}
                        </div>
                        <div className="text-xs text-neutral-500 dark:text-slate-400">
                          {item.brand} • {item.category_name}
                        </div>
                      </div>
                      <div className="text-sm font-bold text-[#5546FF] dark:text-indigo-300 shrink-0">
                        {formatINR(item.selling_price)}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Details-Wise "All" Collections Explorer Drawer */}
      {drawerOpen && (() => {
        const activeCat =
          categories.find((c) => c.slug === activeDrawerCatSlug) || categories[0];

        return (
          <div className="fixed inset-0 z-50 flex">
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
              onClick={() => setDrawerOpen(false)}
            />
            <div className="relative w-full max-w-4xl bg-[#F7F5FF] dark:bg-[#101426] h-full z-10 flex flex-col shadow-2xl overflow-hidden">
              <div className="bg-gradient-to-r from-[#5546FF] via-[#8B5CF6] to-[#FF647C] text-white px-6 py-4 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <span className="font-editorial text-xl font-bold tracking-tight flex items-center gap-2">
                    KORA <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                  </span>
                  <span className="text-xs text-white/90 border-l border-white/25 pl-3">
                    All Departments &amp; Detailed Explorer
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="p-1.5 rounded-full hover:bg-white/15"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12">
                {/* Left Pane */}
                <div className="md:col-span-5 bg-white dark:bg-[#171E33] border-r border-[#E2DDF8] dark:border-[#2A3556] p-4 space-y-5 overflow-y-auto">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-widest text-[#8B5CF6] px-2 mb-2.5">
                      Shop by Department ({categories.length})
                    </div>
                    <div className="space-y-2">
                      {categories.map((c) => {
                        const isSelected = activeCat?.slug === c.slug;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setActiveDrawerCatSlug(c.slug)}
                            onMouseEnter={() => setActiveDrawerCatSlug(c.slug)}
                            className={`w-full text-left p-2.5 rounded-2xl border flex items-center gap-3 transition ${
                              isSelected
                                ? 'border-[#5546FF] bg-[#5546FF]/10 dark:bg-[#5546FF]/20 shadow-xs'
                                : 'border-[#E7E2FA] dark:border-[#2A3556] hover:border-[#8B5CF6] bg-[#F7F5FF]/70 dark:bg-[#1E2740]'
                            }`}
                          >
                            <img
                              src={c.image_url || FALLBACK_PRODUCT_IMAGE}
                              alt={c.name}
                              className="w-12 h-12 rounded-xl object-contain bg-white p-1.5 border border-[#E7E2FA] shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-sm text-[#20213A] dark:text-white truncate">
                                  {c.name}
                                </span>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                    isSelected
                                      ? 'bg-[#5546FF] text-white'
                                      : 'bg-[#EFEBFD] dark:bg-[#2A3556] text-[#5546FF] dark:text-indigo-300'
                                  }`}
                                >
                                  {c.product_count} items
                                </span>
                              </div>
                              <p className="text-[11px] text-neutral-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                                {c.description}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Curated Highlights */}
                  <div className="border-t border-[#EFEBFD] dark:border-[#2A3556] pt-4 space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-widest text-[#FF647C] px-2">
                      Curated Highlights
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <Link
                        to="/search?todaysDeal=true"
                        onClick={() => setDrawerOpen(false)}
                        className="p-2.5 rounded-xl bg-[#F7F5FF] dark:bg-[#1E2740] border border-[#E2DDF8] dark:border-[#2A3556] hover:border-[#FF647C] transition"
                      >
                        <div className="font-bold text-[#FF647C] flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" /> Exclusive Deals
                        </div>
                        <div className="text-[11px] text-neutral-500 dark:text-slate-400 mt-0.5">
                          Curated INR markdowns
                        </div>
                      </Link>
                      <Link
                        to="/search?flashSale=true"
                        onClick={() => setDrawerOpen(false)}
                        className="p-2.5 rounded-xl bg-[#F7F5FF] dark:bg-[#1E2740] border border-[#E2DDF8] dark:border-[#2A3556] hover:border-[#FF9F43] transition"
                      >
                        <div className="font-bold text-[#FF9F43] flex items-center gap-1">
                          <Zap className="w-3.5 h-3.5" /> Flash Offers
                        </div>
                        <div className="text-[11px] text-neutral-500 dark:text-slate-400 mt-0.5">
                          Limited-time drops
                        </div>
                      </Link>
                      <Link
                        to="/search?bestSeller=true"
                        onClick={() => setDrawerOpen(false)}
                        className="p-2.5 rounded-xl bg-[#F7F5FF] dark:bg-[#1E2740] border border-[#E2DDF8] dark:border-[#2A3556] hover:border-[#10B981] transition"
                      >
                        <div className="font-bold text-[#10B981] flex items-center gap-1">
                          <Star className="w-3.5 h-3.5" /> Bestsellers
                        </div>
                        <div className="text-[11px] text-neutral-500 dark:text-slate-400 mt-0.5">
                          Most ordered in India
                        </div>
                      </Link>
                      <Link
                        to="/search?trending=true"
                        onClick={() => setDrawerOpen(false)}
                        className="p-2.5 rounded-xl bg-[#F7F5FF] dark:bg-[#1E2740] border border-[#E2DDF8] dark:border-[#2A3556] hover:border-[#5546FF] transition"
                      >
                        <div className="font-bold text-[#5546FF] dark:text-indigo-300 flex items-center gap-1">
                          <TrendingUp className="w-3.5 h-3.5" /> Trending
                        </div>
                        <div className="text-[11px] text-neutral-500 dark:text-slate-400 mt-0.5">
                          Popular this week
                        </div>
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Right Pane */}
                <div className="md:col-span-7 p-5 sm:p-6 space-y-6 overflow-y-auto bg-[#F7F5FF] dark:bg-[#101426]">
                  {activeCat && (
                    <>
                      <div className="bg-white dark:bg-[#1E2740] border border-[#E2DDF8] dark:border-[#2A3556] rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center gap-5">
                        <img
                          src={activeCat.image_url || FALLBACK_PRODUCT_IMAGE}
                          alt={activeCat.name}
                          className="w-24 h-24 rounded-2xl object-contain bg-[#F7F5FF] p-2.5 shrink-0"
                        />
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#5546FF] dark:text-indigo-300">
                              Department Overview
                            </span>
                            <span className="text-[11px] text-neutral-400">
                              • {activeCat.product_count} Products
                            </span>
                          </div>
                          <h2 className="font-editorial text-2xl font-semibold text-[#20213A] dark:text-white">
                            {activeCat.name}
                          </h2>
                          <p className="text-xs text-neutral-600 dark:text-slate-300 leading-relaxed">
                            {activeCat.description}
                          </p>
                          <Link
                            to={`/category/${activeCat.slug}`}
                            onClick={() => setDrawerOpen(false)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-xs font-bold transition mt-1 shadow-sm"
                          >
                            Explore All {activeCat.name} <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-widest text-neutral-400 mb-2.5">
                          Subcategories in {activeCat.name}
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          {activeCat.subcategories.map((sub) => (
                            <Link
                              key={sub}
                              to={`/category/${activeCat.slug}?subcategory=${encodeURIComponent(sub)}`}
                              onClick={() => setDrawerOpen(false)}
                              className="bg-white dark:bg-[#1E2740] border border-[#E2DDF8] dark:border-[#2A3556] hover:border-[#5546FF] rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-[#20213A] dark:text-slate-100 hover:text-[#5546FF] transition"
                            >
                              <span className="truncate">{sub}</span>
                              <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                            </Link>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-2.5">
                          <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-400">
                            Featured Pieces in {activeCat.name}
                          </span>
                          <Link
                            to={`/category/${activeCat.slug}`}
                            onClick={() => setDrawerOpen(false)}
                            className="text-xs font-semibold text-[#5546FF] dark:text-indigo-300 hover:underline"
                          >
                            View all →
                          </Link>
                        </div>

                        {drawerLoading ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {[1, 2, 3, 4].map((n) => (
                              <div
                                key={n}
                                className="bg-white dark:bg-[#1E2740] border border-[#E2DDF8] dark:border-[#2A3556] rounded-2xl p-3 h-24 animate-pulse"
                              />
                            ))}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {drawerProducts.map((p) => (
                              <Link
                                key={p.id}
                                to={`/product/${p.slug}`}
                                onClick={() => setDrawerOpen(false)}
                                className="bg-white dark:bg-[#1E2740] border border-[#E2DDF8] dark:border-[#2A3556] hover:border-[#5546FF] rounded-2xl p-3 flex items-center gap-3 transition group"
                              >
                                <img
                                  src={getPrimaryImage(p.images)}
                                  alt={p.name}
                                  className="w-16 h-16 object-contain bg-[#F7F5FF] rounded-xl p-1.5 shrink-0 group-hover:scale-105 transition"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="text-[10px] uppercase tracking-wider text-[#8B5CF6] font-bold">
                                    {p.brand}
                                  </div>
                                  <div className="text-xs font-semibold text-[#20213A] dark:text-white line-clamp-2 group-hover:text-[#5546FF]">
                                    {p.name}
                                  </div>
                                  <div className="flex items-center gap-2 mt-1">
                                    <span className="text-xs font-bold text-[#20213A] dark:text-slate-100">
                                      {formatINR(p.selling_price)}
                                    </span>
                                    {p.discount_percentage > 0 && (
                                      <span className="text-[10px] font-bold text-[#FF647C]">
                                        -{p.discount_percentage}%
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  <div className="border-t border-[#E2DDF8] dark:border-[#2A3556] pt-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    <Link
                      to="/orders"
                      onClick={() => setDrawerOpen(false)}
                      className="bg-white dark:bg-[#1E2740] border border-[#E2DDF8] dark:border-[#2A3556] hover:border-[#5546FF] rounded-xl p-3 flex items-center gap-2 font-semibold"
                    >
                      <Package className="w-4 h-4 text-[#5546FF]" /> Orders &amp; Tracking
                    </Link>
                    <Link
                      to="/wishlist"
                      onClick={() => setDrawerOpen(false)}
                      className="bg-white dark:bg-[#1E2740] border border-[#E2DDF8] dark:border-[#2A3556] hover:border-[#FF647C] rounded-xl p-3 flex items-center gap-2 font-semibold"
                    >
                      <Heart className="w-4 h-4 text-[#FF647C]" /> Wishlist ({wishlistItems.length})
                    </Link>
                    <Link
                      to="/support"
                      onClick={() => setDrawerOpen(false)}
                      className="bg-white dark:bg-[#1E2740] border border-[#E2DDF8] dark:border-[#2A3556] hover:border-[#10B981] rounded-xl p-3 flex items-center gap-2 font-semibold col-span-2 sm:col-span-1"
                    >
                      <Headphones className="w-4 h-4 text-[#10B981]" /> Concierge Care
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* PIN Code Location Modal */}
      {locModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1E2740] rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-[#E2DDF8] dark:border-[#2A3556]">
            <div className="bg-[#F7F5FF] dark:bg-[#171E33] px-6 py-4 border-b border-[#E2DDF8] dark:border-[#2A3556] flex items-center justify-between">
              <h3 className="font-bold text-sm">Select Delivery Location</h3>
              <button type="button" onClick={() => setLocModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleLocationSave} className="p-6 space-y-4">
              <p className="text-xs text-neutral-500 dark:text-slate-400">
                Enter your Indian PIN code to check express and same-day dispatch availability.
              </p>

              <div className="grid grid-cols-2 gap-2">
                {PIN_PRESETS.map((p) => (
                  <button
                    key={p.pincode}
                    type="button"
                    onClick={() => {
                      setCityInput(p.city);
                      setPinInput(p.pincode);
                      setDeliveryLocation(p);
                      setLocModalOpen(false);
                    }}
                    className="text-left px-3.5 py-2.5 border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl hover:border-[#5546FF] hover:bg-[#5546FF]/5 text-xs transition"
                  >
                    <div className="font-bold">{p.city}</div>
                    <div className="text-neutral-500 dark:text-slate-400">PIN: {p.pincode}</div>
                  </button>
                ))}
              </div>

              <div className="border-t border-[#E2DDF8] dark:border-[#2A3556] pt-4 space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold mb-1">City</label>
                    <input
                      type="text"
                      value={cityInput}
                      onChange={(e) => setCityInput(e.target.value)}
                      className="w-full border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 text-sm bg-[#F7F5FF] dark:bg-[#171E33]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">6-digit PIN Code</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      className="w-full border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 text-sm bg-[#F7F5FF] dark:bg-[#171E33]"
                    />
                  </div>
                </div>
                {pinError && <p className="text-xs text-[#FF647C]">{pinError}</p>}
                <button
                  type="submit"
                  className="w-full py-2.5 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-sm font-bold transition shadow-md"
                >
                  Apply Location
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  );
};
