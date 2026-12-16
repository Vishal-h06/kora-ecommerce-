import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  IndianRupee,
  Package,
  ShoppingBag,
  Users,
  XCircle,
} from 'lucide-react';
import type { Order, Product } from '../../../../shared/types';
import { formatDateIN, formatINR } from '../../utils/format';

export interface DashboardData {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    totalProducts: number;
    totalCustomers: number;
    pendingOrders: number;
    deliveredOrders: number;
    lowStockProducts: number;
    cancelledOrders: number;
  };
  dailySales: Array<{ date: string; orders: number; revenue: number }>;
  categoryBreakdown: Array<{ category: string; revenue: number; units: number }>;
  topSellingProducts: Product[];
  recentOrders: Order[];
  recentCustomers: Array<{
    id: number;
    name: string;
    email: string;
    phone: string;
    created_at: string;
  }>;
  inventoryAlerts: Array<{
    id: number;
    sku: string;
    name: string;
    stock_quantity: number;
    low_stock_threshold: number;
    availability_status: string;
    category_name: string;
  }>;
}

export const AdminOverviewSection: React.FC<{
  data: DashboardData | null;
  onNavigate: (tab: string) => void;
}> = ({ data, onNavigate }) => {
  if (!data) {
    return (
      <div className="p-10 text-center text-sm text-neutral-500 dark:text-slate-400">
        Loading analytics...
      </div>
    );
  }

  const cards = [
    {
      label: 'Total Revenue',
      value: formatINR(data.kpis.totalRevenue),
      icon: IndianRupee,
      color: 'bg-[#10B981]/15 text-[#10B981]',
    },
    {
      label: 'Total Orders',
      value: String(data.kpis.totalOrders),
      icon: ShoppingBag,
      color: 'bg-[#5546FF]/15 text-[#5546FF] dark:text-indigo-300',
    },
    {
      label: 'Total Products',
      value: String(data.kpis.totalProducts),
      icon: Package,
      color: 'bg-[#8B5CF6]/15 text-[#8B5CF6] dark:text-purple-300',
    },
    {
      label: 'Total Customers',
      value: String(data.kpis.totalCustomers),
      icon: Users,
      color: 'bg-[#5546FF]/15 text-[#5546FF] dark:text-indigo-300',
    },
    {
      label: 'Pending Orders',
      value: String(data.kpis.pendingOrders),
      icon: Clock,
      color: 'bg-[#FF9F43]/15 text-[#FF9F43]',
    },
    {
      label: 'Delivered Orders',
      value: String(data.kpis.deliveredOrders),
      icon: CheckCircle2,
      color: 'bg-[#10B981]/15 text-[#10B981]',
    },
    {
      label: 'Low Stock Alerts',
      value: String(data.kpis.lowStockProducts),
      icon: AlertTriangle,
      color: 'bg-[#FF9F43]/15 text-[#FF9F43]',
    },
    {
      label: 'Cancelled Orders',
      value: String(data.kpis.cancelledOrders),
      icon: XCircle,
      color: 'bg-[#FF647C]/15 text-[#FF647C]',
    },
  ];

  const maxRev = Math.max(1, ...data.dailySales.map((d) => d.revenue));
  const maxCatRev = Math.max(1, ...data.categoryBreakdown.map((c) => c.revenue));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#20213A] dark:text-white">
          Executive Overview
        </h1>
        <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
          Real-time INR revenue metrics, category demand, orders, and stock health
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-5 flex items-center justify-between shadow-xs"
            >
              <div>
                <div className="text-xs font-medium text-neutral-500 dark:text-slate-400">
                  {c.label}
                </div>
                <div className="text-xl font-extrabold text-[#20213A] dark:text-white mt-1">
                  {c.value}
                </div>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${c.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-6">
          <div className="mb-4">
            <h2 className="font-bold text-sm">Daily Revenue &amp; Orders</h2>
            <p className="text-[11px] text-neutral-400 dark:text-slate-400">
              Gross INR volume across active orders
            </p>
          </div>
          {data.dailySales.length === 0 ? (
            <div className="py-12 text-center text-xs text-neutral-400">No sales data yet.</div>
          ) : (
            <div className="h-52 flex items-end gap-3 pt-4">
              {data.dailySales.map((d) => {
                const hPct = Math.max(8, Math.round((d.revenue / maxRev) * 100));
                return (
                  <div key={d.date} className="flex-1 flex flex-col items-center gap-1.5 group">
                    <div className="text-[10px] font-bold text-[#5546FF] dark:text-indigo-300">
                      {formatINR(d.revenue)}
                    </div>
                    <div className="w-full max-w-[44px] bg-[#F7F5FF] dark:bg-[#171E33] rounded-t-xl h-36 flex items-end overflow-hidden border border-[#E2DDF8] dark:border-[#2A3556]">
                      <div
                        className="w-full bg-gradient-to-t from-[#5546FF] via-[#8B5CF6] to-[#FF647C] rounded-t-lg transition-all"
                        style={{ height: `${hPct}%` }}
                        title={`${d.date}: ${formatINR(d.revenue)} (${d.orders} orders)`}
                      />
                    </div>
                    <div className="text-[10px] text-neutral-500 dark:text-slate-400 truncate max-w-full">
                      {d.date.slice(5)} ({d.orders})
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-6">
          <h2 className="font-bold text-sm mb-1">Revenue by Department</h2>
          <p className="text-[11px] text-neutral-400 dark:text-slate-400 mb-5">
            Contribution across curated collections
          </p>
          <div className="space-y-3.5">
            {data.categoryBreakdown.map((cat, idx) => {
              const pct = Math.round((cat.revenue / maxCatRev) * 100);
              const barGrads = [
                'from-[#5546FF] to-[#8B5CF6]',
                'from-[#FF647C] to-[#FF9F43]',
                'from-[#10B981] to-[#34D399]',
                'from-[#8B5CF6] to-[#EC4899]',
              ];
              return (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold">{cat.category}</span>
                    <span className="font-bold">
                      {formatINR(cat.revenue)} ({cat.units} sold)
                    </span>
                  </div>
                  <div className="h-2 bg-[#F7F5FF] dark:bg-[#171E33] rounded-full overflow-hidden">
                    <div
                      className={`h-full bg-gradient-to-r ${barGrads[idx % barGrads.length]} rounded-full`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm">Recent Orders</h2>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="text-xs text-[#5546FF] dark:text-indigo-300 font-bold hover:underline"
            >
              Manage all →
            </button>
          </div>
          <div className="divide-y divide-[#EFEBFD] dark:divide-[#2A3556] text-xs">
            {data.recentOrders.map((o) => (
              <div key={o.id} className="py-3 flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold">{o.order_number}</div>
                  <div className="text-neutral-500 dark:text-slate-400">
                    {o.customer_name} • {formatDateIN(o.order_date)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-[#5546FF] dark:text-indigo-300">
                    {formatINR(o.total_amount)}
                  </div>
                  <span className="inline-block px-2 py-0.5 rounded-full bg-[#F7F5FF] dark:bg-[#171E33] text-[10px] font-semibold mt-0.5">
                    {o.order_status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-[#FF9F43]" /> Inventory Alerts
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="text-xs text-[#5546FF] dark:text-indigo-300 font-bold hover:underline"
            >
              Restock →
            </button>
          </div>
          {data.inventoryAlerts.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#10B981] font-semibold">
              All products are sufficiently stocked.
            </div>
          ) : (
            <div className="divide-y divide-[#EFEBFD] dark:divide-[#2A3556] text-xs">
              {data.inventoryAlerts.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{item.name}</div>
                    <div className="text-neutral-500 dark:text-slate-400">
                      SKU: {item.sku} • {item.category_name}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold shrink-0 ${
                      item.stock_quantity === 0
                        ? 'bg-[#FF647C]/15 text-[#FF647C]'
                        : 'bg-[#FF9F43]/15 text-[#FF9F43]'
                    }`}
                  >
                    {item.stock_quantity} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-6">
          <h2 className="font-bold text-sm mb-3">Top-Selling Products</h2>
          <div className="divide-y divide-[#EFEBFD] dark:divide-[#2A3556] text-xs">
            {data.topSellingProducts.map((p) => (
              <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold truncate">{p.name}</div>
                  <div className="text-neutral-500 dark:text-slate-400">
                    {p.brand} • {formatINR(p.selling_price)}
                  </div>
                </div>
                <div className="font-bold text-[#10B981] shrink-0">{p.sold_quantity} sold</div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-6">
          <h2 className="font-bold text-sm mb-3">Recent Customer Signups</h2>
          <div className="divide-y divide-[#EFEBFD] dark:divide-[#2A3556] text-xs">
            {data.recentCustomers.map((c) => (
              <div key={c.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="font-semibold">{c.name}</div>
                  <div className="text-neutral-500 dark:text-slate-400">{c.email}</div>
                </div>
                <div className="text-neutral-400">{formatDateIN(c.created_at)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
