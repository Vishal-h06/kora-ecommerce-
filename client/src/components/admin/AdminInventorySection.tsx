import React, { useState } from 'react';
import { AlertTriangle, History, PackagePlus } from 'lucide-react';
import type { InventoryMovement } from '../../../../shared/types';
import { apiFetch } from '../../api/client';
import { formatDateTimeIN, formatINR } from '../../utils/format';

interface InventoryRow {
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
}

export const AdminInventorySection: React.FC<{
  items: InventoryRow[];
  movements: InventoryMovement[];
  onRefresh: () => Promise<void>;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}> = ({ items, movements, onRefresh, showToast }) => {
  const [selected, setSelected] = useState<InventoryRow | null>(null);
  const [changeType, setChangeType] = useState<'restock' | 'adjustment'>('restock');
  const [quantity, setQuantity] = useState('15');
  const [note, setNote] = useState('');

  const lowOrOut = items.filter((i) => i.stock_quantity <= i.low_stock_threshold);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    try {
      await apiFetch('/api/admin/inventory/adjust', {
        method: 'POST',
        body: JSON.stringify({
          productId: selected.id,
          changeType,
          quantity: Number(quantity),
          note: note || (changeType === 'restock' ? 'Vendor restock' : 'Stock count adjustment'),
        }),
      });
      await onRefresh();
      setSelected(null);
      setNote('');
      showToast(`Stock updated for ${selected.sku}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Stock adjustment failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl sm:text-3xl font-bold">
          Inventory &amp; Stock Control
        </h1>
        <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
          Available units, sold counts, low/out-of-stock indicators, restocks &amp; audit logs
        </p>
      </div>

      {lowOrOut.length > 0 && (
        <div className="bg-[#FF9F43]/12 border border-[#FF9F43]/35 rounded-2xl p-4 flex items-center gap-3 text-xs text-[#FF9F43]">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <div>
            <strong>{lowOrOut.length} product(s)</strong> are at or below their low-stock threshold.
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[780px]">
          <thead className="bg-[#F7F5FF] dark:bg-[#171E33] border-b border-[#E7E2FA] dark:border-[#2A3556] text-neutral-500 dark:text-slate-400 uppercase text-[11px]">
            <tr>
              <th className="p-4">SKU &amp; Product</th>
              <th className="p-4">Category</th>
              <th className="p-4">Unit Price</th>
              <th className="p-4">Available</th>
              <th className="p-4">Sold</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEBFD] dark:divide-[#2A3556]">
            {items.map((it) => (
              <tr key={it.id} className="hover:bg-[#F7F5FF]/60 dark:hover:bg-[#171E33]/60">
                <td className="p-4">
                  <div className="font-semibold">{it.name}</div>
                  <div className="font-mono text-[11px] text-neutral-400">
                    {it.sku} • {it.brand}
                  </div>
                </td>
                <td className="p-4">{it.category_name}</td>
                <td className="p-4 font-semibold">{formatINR(it.selling_price)}</td>
                <td className="p-4 font-bold text-sm">{it.stock_quantity}</td>
                <td className="p-4 text-neutral-500 dark:text-slate-400">{it.sold_quantity}</td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                      it.stock_quantity <= 0
                        ? 'bg-[#FF647C]/15 text-[#FF647C]'
                        : it.stock_quantity <= it.low_stock_threshold
                          ? 'bg-[#FF9F43]/15 text-[#FF9F43]'
                          : 'bg-[#10B981]/15 text-[#10B981]'
                    }`}
                  >
                    {it.availability_status.replace('_', ' ').toUpperCase()}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(it);
                      setChangeType('restock');
                      setQuantity('20');
                    }}
                    className="px-3.5 py-1.5 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    <PackagePlus className="w-3.5 h-3.5" /> Adjust / Restock
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-6">
        <h2 className="font-bold text-sm mb-3 flex items-center gap-2">
          <History className="w-4 h-4 text-[#5546FF]" /> Stock Movement Audit Log
        </h2>
        <div className="overflow-x-auto max-h-80 overflow-y-auto">
          <table className="w-full text-left text-xs min-w-[700px]">
            <thead className="bg-[#F7F5FF] dark:bg-[#171E33] border-b border-[#E7E2FA] dark:border-[#2A3556] text-neutral-500 dark:text-slate-400">
              <tr>
                <th className="p-2.5">Date</th>
                <th className="p-2.5">Product (SKU)</th>
                <th className="p-2.5">Type</th>
                <th className="p-2.5">Delta</th>
                <th className="p-2.5">Prev → New</th>
                <th className="p-2.5">Reference / Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEBFD] dark:divide-[#2A3556]">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="p-2.5 text-neutral-500 dark:text-slate-400 whitespace-nowrap">
                    {formatDateTimeIN(m.created_at)}
                  </td>
                  <td className="p-2.5">
                    <span className="font-semibold">{m.product_name}</span>{' '}
                    <span className="font-mono text-neutral-400">({m.sku})</span>
                  </td>
                  <td className="p-2.5 uppercase font-bold">{m.change_type}</td>
                  <td
                    className={`p-2.5 font-bold ${
                      m.quantity_change >= 0 ? 'text-[#10B981]' : 'text-[#FF647C]'
                    }`}
                  >
                    {m.quantity_change > 0 ? `+${m.quantity_change}` : m.quantity_change}
                  </td>
                  <td className="p-2.5">
                    {m.previous_stock} → <strong>{m.new_stock}</strong>
                  </td>
                  <td className="p-2.5 text-neutral-500 dark:text-slate-400">
                    {m.note || m.reference}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAdjust}
            className="bg-white dark:bg-[#1E2740] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#E2DDF8] dark:border-[#2A3556]"
          >
            <h2 className="font-editorial text-xl font-bold">
              Stock Adjustment — {selected.sku}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-slate-400">
              {selected.name} (Current: <strong>{selected.stock_quantity}</strong>)
            </p>
            <div>
              <label className="block text-xs font-bold mb-1.5">Action Type</label>
              <select
                value={changeType}
                onChange={(e) => setChangeType(e.target.value as 'restock' | 'adjustment')}
                className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2 text-sm"
              >
                <option value="restock">Restock (Add Units)</option>
                <option value="adjustment">Manual Adjustment (+/- Units)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">Quantity</label>
              <input
                type="number"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">Note</label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Received PO #442"
                className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="px-4 py-2 border border-[#E2DDF8] dark:border-[#2A3556] rounded-full text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-xs font-bold"
              >
                Update Inventory
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
