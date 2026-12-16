import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  Address,
  CartItem,
  Category,
  NotificationItem,
  Product,
  ThemePreference,
  User,
  WebsiteSettings,
} from '../../../shared/types';
import { apiFetch, getStoredToken, setStoredToken } from '../api/client';

export interface CartSummary {
  itemCount: number;
  mrpTotal: number;
  subtotal: number;
  productSavings: number;
  discountAmount: number;
  couponCode: string | null;
  couponMessage?: string;
  couponValid: boolean;
  deliveryCharge: number;
  freeDeliveryThreshold: number;
  gstIncluded: number;
  gstPercentage: number;
  totalAmount: number;
}

interface DeliveryLocation {
  city: string;
  pincode: string;
}

interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  user: User | null;
  addresses: Address[];
  categories: Category[];
  settings: WebsiteSettings | null;
  cartItems: CartItem[];
  savedItems: CartItem[];
  cartSummary: CartSummary;
  wishlistItems: Product[];
  wishlistIds: Set<number>;
  compareProducts: Product[];
  notifications: NotificationItem[];
  unreadNotifications: number;
  deliveryLocation: DeliveryLocation;
  authLoading: boolean;
  setDeliveryLocation: (loc: DeliveryLocation) => void;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: { name: string; email: string; phone: string; password: string }) => Promise<User>;
  logout: () => void;
  refreshMe: () => Promise<void>;
  refreshCart: (coupon?: string) => Promise<void>;
  refreshCategories: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  addToCart: (product: Product, quantity?: number) => Promise<boolean>;
  updateCartItem: (productId: number, payload: { quantity?: number; savedForLater?: boolean }) => Promise<void>;
  removeFromCart: (productId: number) => Promise<void>;
  toggleWishlist: (product: Product) => Promise<void>;
  toggleCompare: (product: Product) => void;
  clearCompare: () => void;
  isCompareOpen: boolean;
  setCompareOpen: (open: boolean) => void;
  themePreference: ThemePreference;
  resolvedTheme: 'light' | 'dark';
  setThemePreference: (pref: ThemePreference) => Promise<void>;
}

const EMPTY_SUMMARY: CartSummary = {
  itemCount: 0,
  mrpTotal: 0,
  subtotal: 0,
  productSavings: 0,
  discountAmount: 0,
  couponCode: null,
  couponValid: true,
  deliveryCharge: 0,
  freeDeliveryThreshold: 499,
  gstIncluded: 0,
  gstPercentage: 18,
  totalAmount: 0,
};

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [savedItems, setSavedItems] = useState<CartItem[]>([]);
  const [cartSummary, setCartSummary] = useState<CartSummary>(EMPTY_SUMMARY);
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);
  const [compareProducts, setCompareProducts] = useState<Product[]>([]);
  const [isCompareOpen, setCompareOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [authLoading, setAuthLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(() => {
    try {
      const saved = localStorage.getItem('kora_theme');
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {
      // ignore
    }
    return 'system';
  });

  const [systemDark, setSystemDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    themePreference === 'dark' || (themePreference === 'system' && systemDark)
      ? 'dark'
      : 'light';

  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
  }, [resolvedTheme]);

  const applyLocalTheme = useCallback((pref: ThemePreference) => {
    setThemePreferenceState(pref);
    try {
      localStorage.setItem('kora_theme', pref);
    } catch {
      // ignore
    }
  }, []);

  const showToast = useCallback((text: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const setThemePreference = useCallback(
    async (pref: ThemePreference) => {
      applyLocalTheme(pref);
      if (getStoredToken()) {
        try {
          const res = await apiFetch<{ user: User }>('/api/auth/me', {
            method: 'PUT',
            body: JSON.stringify({ theme_preference: pref }),
          });
          setUser(res.user);
        } catch {
          // keep local setting even if network fails
        }
      }
      showToast(
        `Theme updated to ${pref === 'system' ? 'System Default' : pref === 'dark' ? 'Dark Mode' : 'Light Mode'}`,
        'info'
      );
    },
    [applyLocalTheme, showToast]
  );

  const [deliveryLocation, setDeliveryLocationState] = useState<DeliveryLocation>(() => {
    try {
      const saved = localStorage.getItem('bk_delivery_loc');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return { city: 'Mumbai', pincode: '400001' };
  });

  const setDeliveryLocation = useCallback((loc: DeliveryLocation) => {
    setDeliveryLocationState(loc);
    localStorage.setItem('bk_delivery_loc', JSON.stringify(loc));
  }, []);

  const refreshCategories = useCallback(async () => {
    try {
      const data = await apiFetch<{ categories: Category[] }>('/api/products/categories');
      setCategories(data.categories);
    } catch {
      // ignore initial error
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await apiFetch<{ settings: WebsiteSettings }>('/api/products/settings');
      setSettings(data.settings);
    } catch {
      // ignore
    }
  }, []);

  const refreshCart = useCallback(async (coupon?: string) => {
    if (!getStoredToken()) {
      setCartItems([]);
      setSavedItems([]);
      setCartSummary(EMPTY_SUMMARY);
      return;
    }
    try {
      const q = coupon ? `?coupon=${encodeURIComponent(coupon)}` : '';
      const data = await apiFetch<{
        items: CartItem[];
        savedItems: CartItem[];
        summary: CartSummary;
      }>(`/api/cart${q}`);
      setCartItems(data.items);
      setSavedItems(data.savedItems);
      setCartSummary(data.summary);
    } catch {
      // ignore
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    if (!getStoredToken()) {
      setWishlistItems([]);
      return;
    }
    try {
      const data = await apiFetch<{ items: Product[] }>('/api/user/wishlist');
      setWishlistItems(data.items);
    } catch {
      // ignore
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!getStoredToken()) {
      setNotifications([]);
      setUnreadNotifications(0);
      return;
    }
    try {
      const data = await apiFetch<{
        notifications: NotificationItem[];
        unreadCount: number;
      }>('/api/user/notifications');
      setNotifications(data.notifications);
      setUnreadNotifications(data.unreadCount);
    } catch {
      // ignore
    }
  }, []);

  const refreshMe = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setAddresses([]);
      setAuthLoading(false);
      return;
    }
    try {
      const data = await apiFetch<{ user: User; addresses: Address[] }>('/api/auth/me');
      setUser(data.user);
      setAddresses(data.addresses);
      if (data.user.theme_preference) {
        applyLocalTheme(data.user.theme_preference);
      }
      await Promise.all([refreshCart(), refreshWishlist(), refreshNotifications()]);
    } catch {
      setStoredToken(null);
      setUser(null);
      setAddresses([]);
    } finally {
      setAuthLoading(false);
    }
  }, [refreshCart, refreshNotifications, refreshWishlist]);

  useEffect(() => {
    void refreshCategories();
    void refreshSettings();
    void refreshMe();
  }, [refreshCategories, refreshSettings, refreshMe]);

  const login = async (email: string, password: string): Promise<User> => {
    const data = await apiFetch<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.token);
    setUser(data.user);
    await refreshMe();
    showToast(`Welcome back, ${data.user.name}!`);
    return data.user;
  };

  const register = async (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<User> => {
    const data = await apiFetch<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredToken(data.token);
    setUser(data.user);
    await refreshMe();
    showToast('Account created successfully!');
    return data.user;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setAddresses([]);
    setCartItems([]);
    setSavedItems([]);
    setCartSummary(EMPTY_SUMMARY);
    setWishlistItems([]);
    setNotifications([]);
    setUnreadNotifications(0);
    showToast('You have been signed out.', 'info');
  };

  const addToCart = async (product: Product, quantity = 1): Promise<boolean> => {
    if (!getStoredToken()) {
      showToast('Please sign in to add items to your cart.', 'info');
      return false;
    }
    try {
      const data = await apiFetch<{
        items: CartItem[];
        savedItems: CartItem[];
        summary: CartSummary;
      }>('/api/cart', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id, quantity }),
      });
      setCartItems(data.items);
      setSavedItems(data.savedItems);
      setCartSummary(data.summary);
      showToast(`Added "${product.name.slice(0, 32)}..." to Cart`);
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add to cart', 'error');
      return false;
    }
  };

  const updateCartItem = async (
    productId: number,
    payload: { quantity?: number; savedForLater?: boolean }
  ) => {
    try {
      const data = await apiFetch<{
        items: CartItem[];
        savedItems: CartItem[];
        summary: CartSummary;
      }>(`/api/cart/${productId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setCartItems(data.items);
      setSavedItems(data.savedItems);
      setCartSummary(data.summary);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update cart', 'error');
    }
  };

  const removeFromCart = async (productId: number) => {
    try {
      const data = await apiFetch<{
        items: CartItem[];
        savedItems: CartItem[];
        summary: CartSummary;
      }>(`/api/cart/${productId}`, {
        method: 'DELETE',
      });
      setCartItems(data.items);
      setSavedItems(data.savedItems);
      setCartSummary(data.summary);
      showToast('Item removed from cart', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to remove item', 'error');
    }
  };

  const wishlistIds = new Set(wishlistItems.map((w) => w.id));

  const toggleWishlist = async (product: Product) => {
    if (!getStoredToken()) {
      showToast('Please sign in to save items to your Wishlist.', 'info');
      return;
    }
    const isSaved = wishlistIds.has(product.id);
    try {
      if (isSaved) {
        await apiFetch(`/api/user/wishlist/${product.id}`, { method: 'DELETE' });
        setWishlistItems((prev) => prev.filter((p) => p.id !== product.id));
        showToast('Removed from Wishlist', 'info');
      } else {
        await apiFetch(`/api/user/wishlist/${product.id}`, { method: 'POST' });
        setWishlistItems((prev) => [product, ...prev]);
        showToast('Saved to Wishlist');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Wishlist error', 'error');
    }
  };

  const toggleCompare = (product: Product) => {
    setCompareProducts((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) {
        showToast('Removed from comparison', 'info');
        return prev.filter((p) => p.id !== product.id);
      }
      if (prev.length >= 4) {
        showToast('You can compare up to 4 products at once.', 'error');
        return prev;
      }
      showToast(`Added "${product.brand}" to compare (${prev.length + 1}/4)`);
      return [...prev, product];
    });
  };

  const clearCompare = () => setCompareProducts([]);

  return (
    <StoreContext.Provider
      value={{
        user,
        addresses,
        categories,
        settings,
        cartItems,
        savedItems,
        cartSummary,
        wishlistItems,
        wishlistIds,
        compareProducts,
        notifications,
        unreadNotifications,
        deliveryLocation,
        authLoading,
        setDeliveryLocation,
        showToast,
        login,
        register,
        logout,
        refreshMe,
        refreshCart,
        refreshCategories,
        refreshSettings,
        refreshWishlist,
        refreshNotifications,
        addToCart,
        updateCartItem,
        removeFromCart,
        toggleWishlist,
        toggleCompare,
        clearCompare,
        isCompareOpen,
        setCompareOpen,
        themePreference,
        resolvedTheme,
        setThemePreference,
      }}
    >
      {children}
      {/* Global Toast Stack */}
      <div className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2 max-w-sm no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-2xl shadow-xl text-sm font-medium text-white flex items-center gap-2 transition-all ${
              t.type === 'error'
                ? 'bg-[#FF647C]'
                : t.type === 'info'
                  ? 'bg-[#5546FF]'
                  : 'bg-[#10B981]'
            }`}
          >
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
