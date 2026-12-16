import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Boxes,
  CreditCard,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Package,
  Settings,
  ShieldAlert,
  ShoppingCart,
  Store,
  Sun,
  Tag,
  Trash2,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import type {
  Coupon,
  InventoryMovement,
  Order,
  Product,
  WebsiteSettings,
} from '../../../shared/types';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../api/client';
import { formatDateIN, formatDateTimeIN, formatINR } from '../utils/format';
import {
  AdminOverviewSection,
  type DashboardData,
} from '../components/admin/AdminOverviewSection';
import { AdminProductsSection } from '../components/admin/AdminProductsSection';
import { AdminOrdersSection } from '../components/admin/AdminOrdersSection';
import { AdminInventorySection } from '../components/admin/AdminInventorySection';
import { ThemeSelector } from '../components/ThemeSelector';

const SIDEBAR_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'categories', label: 'Categories', icon: FolderTree },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'reviews', label: 'Reviews', icon: MessageSquare },
  { id: 'coupons', label: 'Coupons & Discounts', icon: Tag },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Website Settings', icon: Settings },
  { id: 'profile', label: 'Admin Profile', icon: UserCog },
];

export const AdminPage: React.FC = () => {
  const {
    user,
    authLoading,
    categories,
    resolvedTheme,
    setThemePreference,
    refreshCategories,
    refreshSettings,
    refreshMe,
    logout,
    showToast,
  } = useStore();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<
    Array<{
      id: number;
      name: string;
      email: string;
      phone: string;
      role: string;
      order_count: number;
      total_spent: number;
      created_at: string;
    }>
  >([]);
  const [inventoryItems, setInventoryItems] = useState<
    Array<{
      id: number;
      sku: string;
      name: string;
      brand: string;
      stock_quantity: number;
      reserved_stock: number;
      sold_quantity: number;
      low_stock_threshold: number;
      availability_status: string;
      selling_price: number;
      category_name: string;
    }>
  >([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [reviews, setReviews] = useState<
    Array<{
      id: number;
      product_name: string;
      product_slug: string;
      user_name: string;
      rating: number;
      title: string;
      comment: string;
      created_at: string;
    }>
  >([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [payments, setPayments] = useState<
    Array<{
      id: number;
      order_number: string;
      customer_name: string;
      customer_email: string;
      total_amount: number;
      payment_method: string;
      payment_status: string;
      payment_reference: string | null;
      order_status: string;
      order_date: string;
    }>
  >([]);
  const [reports, setReports] = useState<{
    byPaymentMethod: Array<{ payment_method: string; count: number; total: number }>;
    byStatus: Array<{ order_status: string; count: number; total: number }>;
    monthlyRevenue: Array<{ month: string; orders: number; revenue: number }>;
  } | null>(null);
  const [siteSettings, setSiteSettings] = useState<WebsiteSettings | null>(null);

  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catSubs, setCatSubs] = useState('');

  const [newCoupon, setNewCoupon] = useState({
    code: '',
    description: '',
    discount_type: 'percentage',
    discount_value: '10',
    min_order_amount: '999',
    max_discount_amount: '1500',
    valid_until: new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10),
  });

  const [adminName, setAdminName] = useState(user?.name || '');
  const [adminPhone, setAdminPhone] = useState(user?.phone || '');
  const [adminCurrPwd, setAdminCurrPwd] = useState('');
  const [adminNewPwd, setAdminNewPwd] = useState('');

  const loadAllAdminData = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    try {
      const [dash, prods, ords, custs, inv, revs, coups, pays, reps, sets] =
        await Promise.all([
          apiFetch<DashboardData>('/api/admin/dashboard'),
          apiFetch<{ products: Product[] }>('/api/products?limit=100'),
          apiFetch<{ orders: Order[] }>('/api/admin/orders'),
          apiFetch<{ customers: typeof customers }>('/api/admin/customers'),
          apiFetch<{ items: typeof inventoryItems; movements: InventoryMovement[] }>(
            '/api/admin/inventory'
          ),
          apiFetch<{ reviews: typeof reviews }>('/api/admin/reviews'),
          apiFetch<{ coupons: Coupon[] }>('/api/admin/coupons'),
          apiFetch<{ payments: typeof payments }>('/api/admin/payments'),
          apiFetch<NonNullable<typeof reports>>('/api/admin/reports'),
          apiFetch<{ settings: WebsiteSettings }>('/api/admin/settings'),
        ]);
      setDashboard(dash);
      setProducts(prods.products);
      setOrders(ords.orders);
      setCustomers(custs.customers);
      setInventoryItems(inv.items);
      setMovements(inv.movements);
      setReviews(revs.reviews);
      setCoupons(coups.coupons);
      setPayments(pays.payments);
      setReports(reps);
      setSiteSettings(sets.settings);
      await refreshCategories();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load admin data', 'error');
    }
  }, [user, refreshCategories, showToast]);

  useEffect(() => {
    if (user) {
      setAdminName(user.name);
      setAdminPhone(user.phone);
      void loadAllAdminData();
    }
  }, [user, loadAllAdminData]);

  if (authLoading) {
    return (
      <div className="p-12 text-center text-sm text-neutral-500 dark:text-slate-400">
        Verifying admin session...
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#F7F5FF] dark:bg-[#101426] flex items-center justify-center p-4">
        <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-3xl max-w-md w-full p-8 text-center space-y-4 shadow-xl">
          <ShieldAlert className="w-12 h-12 text-[#FF647C] mx-auto" />
          <h1 className="font-editorial text-2xl font-bold">Admin Studio Restricted</h1>
          <p className="text-sm text-neutral-500 dark:text-slate-400">
            This operations portal is restricted to KORA administrators. Customer accounts cannot
            access admin routes.
          </p>
          <div className="flex justify-center gap-3 pt-1">
            <Link
              to="/login"
              className="px-6 py-2.5 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-xs font-bold"
            >
              Sign In as Admin
            </Link>
            <Link
              to="/"
              className="px-5 py-2.5 border border-[#E2DDF8] dark:border-[#2A3556] rounded-full text-xs font-semibold"
            >
              Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({
          name: catName,
          description: catDesc,
          subcategories: catSubs
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });
      setCatName('');
      setCatDesc('');
      setCatSubs('');
      await loadAllAdminData();
      showToast('Category created!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create category', 'error');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          ...newCoupon,
          discount_value: Number(newCoupon.discount_value),
          min_order_amount: Number(newCoupon.min_order_amount),
          max_discount_amount: newCoupon.max_discount_amount
            ? Number(newCoupon.max_discount_amount)
            : null,
        }),
      });
      setNewCoupon({ ...newCoupon, code: '', description: '' });
      await loadAllAdminData();
      showToast('Coupon created!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create coupon', 'error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteSettings) return;
    try {
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(siteSettings),
      });
      await refreshSettings();
      showToast('Website settings saved!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save settings', 'error');
    }
  };

  const exportSalesCsv = () => {
    const header =
      'OrderNumber,Date,Customer,Email,PaymentMethod,PaymentStatus,OrderStatus,TotalINR\n';
    const rows = orders
      .map(
        (o) =>
          `${o.order_number},${o.order_date},"${o.customer_name}",${o.customer_email},${o.payment_method},${o.payment_status},${o.order_status},${o.total_amount}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kora-sales-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#F7F5FF] dark:bg-[#101426] text-[#20213A] dark:text-[#F8FAFC] flex transition-colors duration-200">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-[#171E33] border-r border-[#E7E2FA] dark:border-[#2A3556] flex flex-col transition-transform lg:static lg:translate-x-0 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-6 py-5 border-b border-[#EFEBFD] dark:border-[#2A3556] flex items-center justify-between">
          <div>
            <div className="font-editorial text-xl font-bold tracking-tight flex items-center gap-2 bg-gradient-to-r from-[#5546FF] via-[#8B5CF6] to-[#FF647C] bg-clip-text text-transparent">
              KORA
            </div>
            <div className="text-[11px] text-neutral-400 font-semibold mt-0.5">
              Commerce Studio
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-neutral-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3.5 space-y-1 text-xs">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold transition ${
                  active
                    ? 'bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white shadow-md shadow-[#5546FF]/20'
                    : 'text-neutral-600 dark:text-slate-300 hover:bg-[#F7F5FF] dark:hover:bg-[#1E2740]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-3.5 border-t border-[#EFEBFD] dark:border-[#2A3556] space-y-1 text-xs">
          <Link
            to="/"
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[#10B981] font-semibold hover:bg-[#10B981]/10"
          >
            <Store className="w-4 h-4" /> Storefront
          </Link>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[#FF647C] font-semibold hover:bg-[#FF647C]/10"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white/90 dark:bg-[#171E33]/90 backdrop-blur border-b border-[#E7E2FA] dark:border-[#2A3556] px-4 sm:px-8 py-3.5 flex items-center justify-between no-print sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-[#E2DDF8] dark:border-[#2A3556]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#5546FF] dark:text-indigo-300">
              {activeTab.replace('-', ' ')}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() =>
                void setThemePreference(resolvedTheme === 'dark' ? 'light' : 'dark')
              }
              title="Toggle Light / Dark theme"
              className="p-2 rounded-full bg-[#F7F5FF] dark:bg-[#1E2740] border border-[#E2DDF8] dark:border-[#2A3556] hover:border-[#5546FF] transition"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FF9F43]" />
              ) : (
                <Moon className="w-4 h-4 text-[#5546FF]" />
              )}
            </button>
            <span className="hidden sm:inline text-neutral-500 dark:text-slate-400">
              Signed in as <strong className="text-[#20213A] dark:text-white">{user.name}</strong>
            </span>
            <Link
              to="/"
              className="px-4 py-1.5 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full font-bold transition"
            >
              View Storefront ↗
            </Link>
          </div>
        </header>

        <main className="p-4 sm:p-8 flex-1 max-w-[1400px] w-full">
          {activeTab === 'dashboard' && (
            <AdminOverviewSection data={dashboard} onNavigate={setActiveTab} />
          )}

          {activeTab === 'products' && (
            <AdminProductsSection
              products={products}
              categories={categories}
              onRefresh={loadAllAdminData}
              showToast={showToast}
            />
          )}

          {activeTab === 'orders' && (
            <AdminOrdersSection
              orders={orders}
              onRefresh={loadAllAdminData}
              showToast={showToast}
            />
          )}

          {activeTab === 'inventory' && (
            <AdminInventorySection
              items={inventoryItems}
              movements={movements}
              onRefresh={loadAllAdminData}
              showToast={showToast}
            />
          )}

          {activeTab === 'categories' && (
            <div className="space-y-6">
              <h1 className="font-editorial text-2xl sm:text-3xl font-bold">
                Category Management
              </h1>
              <form
                onSubmit={handleAddCategory}
                className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end text-sm"
              >
                <div>
                  <label className="block text-xs font-bold mb-1">Category Name *</label>
                  <input
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="e.g. Appliances"
                    className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Description</label>
                  <input
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    placeholder="Short collection summary"
                    className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Subcategories (comma-separated)
                  </label>
                  <input
                    value={catSubs}
                    onChange={(e) => setCatSubs(e.target.value)}
                    placeholder="AC, Refrigerators"
                    className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2"
                  />
                </div>
                <button
                  type="submit"
                  className="py-2.5 px-5 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-xs font-bold"
                >
                  + Add Category
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {categories.map((c) => (
                  <div
                    key={c.id}
                    className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-5 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h2 className="font-bold text-base">{c.name}</h2>
                        <span className="text-xs bg-[#5546FF]/15 text-[#5546FF] dark:text-indigo-300 px-2.5 py-0.5 rounded-full font-bold">
                          {c.product_count} products
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500 dark:text-slate-400 mt-1">
                        {c.description}
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {c.subcategories.map((s) => (
                          <span
                            key={s}
                            className="text-[11px] bg-[#8B5CF6]/12 text-[#8B5CF6] dark:text-purple-300 px-2.5 py-0.5 rounded-full font-semibold"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex justify-end border-t border-[#EFEBFD] dark:border-[#2A3556] pt-2.5">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await apiFetch(`/api/admin/categories/${c.id}`, { method: 'DELETE' });
                            await loadAllAdminData();
                            showToast('Category deleted');
                          } catch (err) {
                            showToast(
                              err instanceof Error ? err.message : 'Cannot delete',
                              'error'
                            );
                          }
                        }}
                        className="text-xs text-[#FF647C] hover:underline flex items-center gap-1 font-semibold"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'customers' && (
            <div className="space-y-4">
              <h1 className="font-editorial text-2xl sm:text-3xl font-bold">
                Customers ({customers.length})
              </h1>
              <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[680px]">
                  <thead className="bg-[#F7F5FF] dark:bg-[#171E33] border-b border-[#E7E2FA] dark:border-[#2A3556] text-neutral-500 dark:text-slate-400 uppercase text-[11px]">
                    <tr>
                      <th className="p-4">Customer</th>
                      <th className="p-4">Phone</th>
                      <th className="p-4">Role</th>
                      <th className="p-4">Orders</th>
                      <th className="p-4">Total Spent (INR)</th>
                      <th className="p-4">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEBFD] dark:divide-[#2A3556]">
                    {customers.map((c) => (
                      <tr key={c.id} className="hover:bg-[#F7F5FF]/60 dark:hover:bg-[#171E33]/60">
                        <td className="p-4">
                          <div className="font-bold">{c.name}</div>
                          <div className="text-neutral-500 dark:text-slate-400">{c.email}</div>
                        </td>
                        <td className="p-4">{c.phone || '—'}</td>
                        <td className="p-4 uppercase font-bold">{c.role}</td>
                        <td className="p-4 font-semibold">{c.order_count}</td>
                        <td className="p-4 font-bold text-[#10B981]">
                          {formatINR(c.total_spent)}
                        </td>
                        <td className="p-4 text-neutral-500 dark:text-slate-400">
                          {formatDateIN(c.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-4">
              <h1 className="font-editorial text-2xl sm:text-3xl font-bold">
                Customer Reviews ({reviews.length})
              </h1>
              <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl divide-y divide-[#EFEBFD] dark:divide-[#2A3556]">
                {reviews.map((r) => (
                  <div key={r.id} className="p-5 flex items-start justify-between gap-4 text-xs">
                    <div>
                      <div className="font-bold text-sm">{r.title}</div>
                      <div className="text-neutral-500 dark:text-slate-400 mt-0.5">
                        {r.rating}★ by <strong>{r.user_name}</strong> on{' '}
                        <span className="text-[#5546FF] dark:text-indigo-300 font-semibold">
                          {r.product_name}
                        </span>{' '}
                        • {formatDateIN(r.created_at)}
                      </div>
                      <p className="text-neutral-600 dark:text-slate-300 mt-1.5">{r.comment}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/admin/reviews/${r.id}`, { method: 'DELETE' });
                        await loadAllAdminData();
                        showToast('Review deleted');
                      }}
                      className="text-[#FF647C] hover:bg-[#FF647C]/10 p-2 rounded-full shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'coupons' && (
            <div className="space-y-6">
              <h1 className="font-editorial text-2xl sm:text-3xl font-bold">
                Coupons &amp; Privileges
              </h1>
              <form
                onSubmit={handleCreateCoupon}
                className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end text-xs"
              >
                <div>
                  <label className="block font-bold mb-1">Code *</label>
                  <input
                    required
                    value={newCoupon.code}
                    onChange={(e) =>
                      setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })
                    }
                    placeholder="SAVE20"
                    className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-2.5 py-2 uppercase font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold mb-1">Description *</label>
                  <input
                    required
                    value={newCoupon.description}
                    onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
                    placeholder="20% off up to ₹1,500"
                    className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Type &amp; Value</label>
                  <div className="flex gap-1">
                    <select
                      value={newCoupon.discount_type}
                      onChange={(e) =>
                        setNewCoupon({ ...newCoupon, discount_type: e.target.value })
                      }
                      className="border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-2 py-2"
                    >
                      <option value="percentage">%</option>
                      <option value="flat">₹</option>
                    </select>
                    <input
                      type="number"
                      required
                      value={newCoupon.discount_value}
                      onChange={(e) =>
                        setNewCoupon({ ...newCoupon, discount_value: e.target.value })
                      }
                      className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-2 py-2"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-bold mb-1">Min Order (₹)</label>
                  <input
                    type="number"
                    value={newCoupon.min_order_amount}
                    onChange={(e) =>
                      setNewCoupon({ ...newCoupon, min_order_amount: e.target.value })
                    }
                    className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-2.5 py-2"
                  />
                </div>
                <button
                  type="submit"
                  className="py-2.5 px-4 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full font-bold"
                >
                  Create Coupon
                </button>
              </form>

              <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[680px]">
                  <thead className="bg-[#F7F5FF] dark:bg-[#171E33] border-b border-[#E7E2FA] dark:border-[#2A3556] text-neutral-500 dark:text-slate-400 uppercase text-[11px]">
                    <tr>
                      <th className="p-4">Code</th>
                      <th className="p-4">Offer</th>
                      <th className="p-4">Min Order</th>
                      <th className="p-4">Used</th>
                      <th className="p-4">Valid Until</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEBFD] dark:divide-[#2A3556]">
                    {coupons.map((c) => (
                      <tr key={c.id}>
                        <td className="p-4 font-mono font-bold text-[#5546FF] dark:text-indigo-300">
                          {c.code}
                        </td>
                        <td className="p-4">{c.description}</td>
                        <td className="p-4">{formatINR(c.min_order_amount)}</td>
                        <td className="p-4">
                          {c.used_count} / {c.usage_limit}
                        </td>
                        <td className="p-4">{formatDateIN(c.valid_until)}</td>
                        <td className="p-4">
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/admin/coupons/${c.id}`, {
                                method: 'PUT',
                                body: JSON.stringify({ is_active: !c.is_active }),
                              });
                              await loadAllAdminData();
                            }}
                            className={`px-2.5 py-0.5 rounded-full font-bold ${
                              c.is_active
                                ? 'bg-[#10B981]/15 text-[#10B981]'
                                : 'bg-[#F7F5FF] dark:bg-[#171E33] text-neutral-500'
                            }`}
                          >
                            {c.is_active ? 'Active' : 'Paused'}
                          </button>
                        </td>
                        <td className="p-4 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/admin/coupons/${c.id}`, { method: 'DELETE' });
                              await loadAllAdminData();
                            }}
                            className="text-[#FF647C] hover:underline font-semibold"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'payments' && (
            <div className="space-y-4">
              <h1 className="font-editorial text-2xl sm:text-3xl font-bold">Payments Ledger</h1>
              <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[740px]">
                  <thead className="bg-[#F7F5FF] dark:bg-[#171E33] border-b border-[#E7E2FA] dark:border-[#2A3556] text-neutral-500 dark:text-slate-400 uppercase text-[11px]">
                    <tr>
                      <th className="p-4">Order ID</th>
                      <th className="p-4">Customer</th>
                      <th className="p-4">Method</th>
                      <th className="p-4">Reference</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Amount (INR)</th>
                      <th className="p-4">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEBFD] dark:divide-[#2A3556]">
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="p-4 font-bold">{p.order_number}</td>
                        <td className="p-4">{p.customer_name}</td>
                        <td className="p-4">{p.payment_method}</td>
                        <td className="p-4 font-mono text-neutral-400">
                          {p.payment_reference || 'COD / Pending'}
                        </td>
                        <td className="p-4 font-bold">{p.payment_status}</td>
                        <td className="p-4 font-bold text-[#5546FF] dark:text-indigo-300">
                          {formatINR(p.total_amount)}
                        </td>
                        <td className="p-4 text-neutral-500 dark:text-slate-400">
                          {formatDateTimeIN(p.order_date)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'reports' && reports && (
            <div className="space-y-6">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <h1 className="font-editorial text-2xl sm:text-3xl font-bold">
                  Reports &amp; Sales Analytics
                </h1>
                <button
                  type="button"
                  onClick={exportSalesCsv}
                  className="px-5 py-2.5 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-xs font-bold"
                >
                  Download CSV Report
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-6">
                  <h2 className="font-bold text-sm mb-3">Revenue by Payment Method</h2>
                  <div className="space-y-2.5 text-xs">
                    {reports.byPaymentMethod.map((r) => (
                      <div
                        key={r.payment_method}
                        className="flex justify-between py-1.5 border-b border-[#EFEBFD] dark:border-[#2A3556]"
                      >
                        <span>
                          {r.payment_method} ({r.count})
                        </span>
                        <strong>{formatINR(r.total)}</strong>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-6">
                  <h2 className="font-bold text-sm mb-3">Orders by Status</h2>
                  <div className="space-y-2.5 text-xs">
                    {reports.byStatus.map((r) => (
                      <div
                        key={r.order_status}
                        className="flex justify-between py-1.5 border-b border-[#EFEBFD] dark:border-[#2A3556]"
                      >
                        <span>
                          {r.order_status} ({r.count})
                        </span>
                        <strong>{formatINR(r.total)}</strong>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-6">
                  <h2 className="font-bold text-sm mb-3">Monthly Revenue</h2>
                  <div className="space-y-2.5 text-xs">
                    {reports.monthlyRevenue.map((r) => (
                      <div
                        key={r.month}
                        className="flex justify-between py-1.5 border-b border-[#EFEBFD] dark:border-[#2A3556]"
                      >
                        <span>
                          {r.month} ({r.orders} orders)
                        </span>
                        <strong className="text-[#10B981]">{formatINR(r.revenue)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && siteSettings && (
            <div className="max-w-2xl space-y-6">
              <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-6">
                <ThemeSelector />
              </div>

              <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-7 space-y-5">
                <h1 className="font-editorial text-2xl font-bold">Storefront Settings (INR)</h1>
                <form onSubmit={handleSaveSettings} className="space-y-4 text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold mb-1">Store Name</label>
                      <input
                        value={siteSettings.store_name}
                        onChange={(e) =>
                          setSiteSettings({ ...siteSettings, store_name: e.target.value })
                        }
                        className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Support Phone</label>
                      <input
                        value={siteSettings.support_phone}
                        onChange={(e) =>
                          setSiteSettings({ ...siteSettings, support_phone: e.target.value })
                        }
                        className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold mb-1">Announcement Bar</label>
                      <input
                        value={siteSettings.announcement_bar}
                        onChange={(e) =>
                          setSiteSettings({ ...siteSettings, announcement_bar: e.target.value })
                        }
                        className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">
                        Free Delivery Threshold (₹)
                      </label>
                      <input
                        type="number"
                        value={siteSettings.free_delivery_threshold}
                        onChange={(e) =>
                          setSiteSettings({
                            ...siteSettings,
                            free_delivery_threshold: Number(e.target.value),
                          })
                        }
                        className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Standard Delivery (₹)</label>
                      <input
                        type="number"
                        value={siteSettings.standard_delivery_charge}
                        onChange={(e) =>
                          setSiteSettings({
                            ...siteSettings,
                            standard_delivery_charge: Number(e.target.value),
                          })
                        }
                        className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Express Delivery (₹)</label>
                      <input
                        type="number"
                        value={siteSettings.express_delivery_charge}
                        onChange={(e) =>
                          setSiteSettings({
                            ...siteSettings,
                            express_delivery_charge: Number(e.target.value),
                          })
                        }
                        className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">GST Percentage (%)</label>
                      <input
                        type="number"
                        value={siteSettings.gst_percentage}
                        onChange={(e) =>
                          setSiteSettings({
                            ...siteSettings,
                            gst_percentage: Number(e.target.value),
                          })
                        }
                        className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-xs font-bold"
                  >
                    Save Settings
                  </button>
                </form>
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="max-w-xl space-y-6">
              <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-6">
                <ThemeSelector />
              </div>

              <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-7 space-y-4">
                <h1 className="font-editorial text-2xl font-bold">Admin Profile</h1>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await apiFetch('/api/auth/me', {
                        method: 'PUT',
                        body: JSON.stringify({
                          name: adminName,
                          phone: adminPhone,
                          ...(adminNewPwd
                            ? { currentPassword: adminCurrPwd, newPassword: adminNewPwd }
                            : {}),
                        }),
                      });
                      await refreshMe();
                      setAdminCurrPwd('');
                      setAdminNewPwd('');
                      showToast('Admin profile updated!');
                    } catch (err) {
                      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
                    }
                  }}
                  className="space-y-3 text-sm"
                >
                  <div>
                    <label className="block text-xs font-bold mb-1">Admin Name</label>
                    <input
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Admin Email</label>
                    <input
                      disabled
                      value={user.email}
                      className="w-full border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 bg-[#EFEBFD] dark:bg-[#171E33]/60 text-neutral-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Phone</label>
                    <input
                      value={adminPhone}
                      onChange={(e) => setAdminPhone(e.target.value)}
                      className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2"
                    />
                  </div>
                  <div className="border-t border-[#EFEBFD] dark:border-[#2A3556] pt-3 space-y-2">
                    <div className="text-xs font-bold text-neutral-500 dark:text-slate-400">
                      Change Password
                    </div>
                    <input
                      type="password"
                      placeholder="Current Password"
                      value={adminCurrPwd}
                      onChange={(e) => setAdminCurrPwd(e.target.value)}
                      className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2"
                    />
                    <input
                      type="password"
                      placeholder="New Password"
                      value={adminNewPwd}
                      onChange={(e) => setAdminNewPwd(e.target.value)}
                      className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-xs font-bold"
                  >
                    Update Profile
                  </button>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
