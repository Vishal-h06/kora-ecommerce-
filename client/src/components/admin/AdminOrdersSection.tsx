import React, { useState } from 'react';
import { Printer, Search, Truck } from 'lucide-react';
import type { Order, OrderStatus } from '../../../../shared/types';
import { apiFetch } from '../../api/client';
import { formatDateTimeIN, formatINR } from '../../utils/format';
import { InvoiceModal } from '../../pages/AccountPage';

const ALL_STATUSES: OrderStatus[] = [
  'Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped',
  'Out for Delivery', 'Delivered', 'Cancelled', 'Returned', 'Refunded',
];

export const AdminOrdersSection: React.FC<{
  orders: Order[];
  onRefresh: () => Promise<void>;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}> = ({ orders, onRefresh, showToast }) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [nextStatus, setNextStatus] = useState<OrderStatus>('Confirmed');
  const [statusNote, setStatusNote] = useState('');
  const [statusLocation, setStatusLocation] = useState('Mumbai Fulfillment Hub, MH');
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  const filtered = orders.filter((o) => {
    const matchStatus = statusFilter === 'all' || o.order_status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      o.order_number.toLowerCase().includes(q) ||
      o.tracking_id.toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q) ||
      o.customer_email.toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    try {
      await apiFetch(`/api/admin/orders/${editingOrder.id}/status`, {
        method: 'PUT',
        body: JSON.stringify({
          status: nextStatus,
          note: statusNote || `Order marked as ${nextStatus}`,
          location: statusLocation,
        }),
      });
      await onRefresh();
      setEditingOrder(null);
      showToast(`Order ${editingOrder.order_number} updated to ${nextStatus}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update order', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-editorial text-2xl sm:text-3xl font-bold">Orders ({orders.length})</h1>
        <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
          Search orders, update shipment statuses, process returns/refunds &amp; print GST invoices
        </p>
      </div>

      <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#5546FF] absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID, Tracking ID, Customer..."
            className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl pl-10 pr-3 py-2 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3.5 py-2 text-sm bg-[#F7F5FF] dark:bg-[#171E33]"
        >
          <option value="all">All Statuses</option>
          {ALL_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[900px]">
          <thead className="bg-[#F7F5FF] dark:bg-[#171E33] border-b border-[#E7E2FA] dark:border-[#2A3556] text-neutral-500 dark:text-slate-400 uppercase text-[11px]">
            <tr>
              <th className="p-4">Order &amp; Tracking</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Items</th>
              <th className="p-4">Amount (INR)</th>
              <th className="p-4">Payment</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEBFD] dark:divide-[#2A3556]">
            {filtered.map((o) => (
              <tr key={o.id} className="hover:bg-[#F7F5FF]/60 dark:hover:bg-[#171E33]/60">
                <td className="p-4">
                  <div className="font-bold">{o.order_number}</div>
                  <div className="font-mono text-[11px] text-[#5546FF] dark:text-indigo-300">
                    {o.tracking_id}
                  </div>
                  <div className="text-[11px] text-neutral-400">
                    {formatDateTimeIN(o.order_date)}
                  </div>
                </td>
                <td className="p-4">
                  <div className="font-semibold">{o.customer_name}</div>
                  <div className="text-neutral-500 dark:text-slate-400">{o.customer_email}</div>
                  <div className="text-neutral-400">
                    {o.shipping_address.city}, {o.shipping_address.pincode}
                  </div>
                </td>
                <td className="p-4 max-w-[200px]">
                  {o.items.map((it) => (
                    <div key={it.id} className="truncate">
                      {it.quantity}× {it.product_name}
                    </div>
                  ))}
                </td>
                <td className="p-4 font-bold text-[#5546FF] dark:text-indigo-300">
                  {formatINR(o.total_amount)}
                </td>
                <td className="p-4">
                  <div>{o.payment_method}</div>
                  <span
                    className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      o.payment_status === 'Paid'
                        ? 'bg-[#10B981]/15 text-[#10B981]'
                        : o.payment_status === 'Refunded'
                          ? 'bg-[#8B5CF6]/15 text-[#8B5CF6]'
                          : 'bg-[#FF9F43]/15 text-[#FF9F43]'
                    }`}
                  >
                    {o.payment_status}
                  </span>
                </td>
                <td className="p-4">
                  <span className="px-2.5 py-1 rounded-full bg-[#F7F5FF] dark:bg-[#171E33] font-semibold text-[11px]">
                    {o.order_status}
                  </span>
                </td>
                <td className="p-4 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingOrder(o);
                      setNextStatus(o.order_status);
                      setStatusNote('');
                    }}
                    className="px-3 py-1.5 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    <Truck className="w-3 h-3" /> Update
                  </button>
                  <button
                    type="button"
                    onClick={() => setInvoiceOrder(o)}
                    className="px-3 py-1.5 border border-[#E2DDF8] dark:border-[#2A3556] rounded-full text-[11px] font-semibold inline-flex items-center gap-1"
                  >
                    <Printer className="w-3 h-3" /> Invoice
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleStatusUpdate}
            className="bg-white dark:bg-[#1E2740] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#E2DDF8] dark:border-[#2A3556]"
          >
            <h2 className="font-editorial text-xl font-bold">
              Update Order {editingOrder.order_number}
            </h2>
            <div>
              <label className="block text-xs font-bold mb-1.5">Order Status</label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                className="w-full border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 text-sm bg-[#F7F5FF] dark:bg-[#171E33]"
              >
                {ALL_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">Hub / Location</label>
              <input
                value={statusLocation}
                onChange={(e) => setStatusLocation(e.target.value)}
                className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">Tracking Note</label>
              <input
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="e.g. Dispatched via BlueDart Express"
                className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2 border border-[#E2DDF8] dark:border-[#2A3556] rounded-full text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-xs font-bold"
              >
                Save Status
              </button>
            </div>
          </form>
        </div>
      )}

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </div>
  );
};
