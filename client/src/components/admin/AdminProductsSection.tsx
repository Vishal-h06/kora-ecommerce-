import React, { useState } from 'react';
import { Download, Edit3, Plus, Search, Trash2, Upload } from 'lucide-react';
import type { Category, Product } from '../../../../shared/types';
import { apiFetch } from '../../api/client';
import { FALLBACK_PRODUCT_IMAGE, formatINR, getPrimaryImage } from '../../utils/format';
import { AdminProductModal } from './AdminProductModal';

interface AdminProductsSectionProps {
  products: Product[];
  categories: Category[];
  onRefresh: () => Promise<void>;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const AdminProductsSection: React.FC<AdminProductsSectionProps> = ({
  products,
  categories,
  onRefresh,
  showToast,
}) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [modalProduct, setModalProduct] = useState<Product | null | undefined>(undefined);

  const filtered = products.filter((p) => {
    const matchCat = catFilter === 'all' || String(p.category_id) === catFilter;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const handleDelete = async (p: Product) => {
    if (!window.confirm(`Delete or archive "${p.name}" (${p.sku})?`)) return;
    try {
      const res = await apiFetch<{ message?: string }>(`/api/admin/products/${p.id}`, {
        method: 'DELETE',
      });
      await onRefresh();
      showToast(res.message || 'Product removed.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete', 'error');
    }
  };

  const handleExport = async () => {
    try {
      const data = await apiFetch('/api/admin/products/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kora-products-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Exported product catalog JSON');
    } catch {
      showToast('Export failed', 'error');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : parsed.products;
      const res = await apiFetch<{ importedCount: number }>('/api/admin/products/import', {
        method: 'POST',
        body: JSON.stringify({ products: list }),
      });
      await onRefresh();
      showToast(`Imported ${res.importedCount} product(s)!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid JSON import file', 'error');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold">
            Products ({products.length})
          </h1>
          <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
            Manage catalog, INR pricing, discounts, multi-images, and import/export
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="px-4 py-2 border border-[#E2DDF8] dark:border-[#2A3556] bg-white dark:bg-[#1E2740] rounded-full text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#5546FF]" /> Export JSON
          </button>
          <label className="px-4 py-2 border border-[#E2DDF8] dark:border-[#2A3556] bg-white dark:bg-[#1E2740] rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[#8B5CF6]" /> Import JSON
            <input type="file" accept=".json" onChange={handleImport} className="hidden" />
          </label>
          <button
            type="button"
            onClick={() => setModalProduct(null)}
            className="px-5 py-2 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-xs font-bold flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#5546FF] absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, SKU, or brand..."
            className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl pl-10 pr-3 py-2 text-sm"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3.5 py-2 text-sm bg-[#F7F5FF] dark:bg-[#171E33]"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[820px]">
          <thead className="bg-[#F7F5FF] dark:bg-[#171E33] border-b border-[#E7E2FA] dark:border-[#2A3556] text-neutral-500 dark:text-slate-400 uppercase text-[11px]">
            <tr>
              <th className="p-4">Product</th>
              <th className="p-4">SKU / Brand</th>
              <th className="p-4">Category</th>
              <th className="p-4">MRP / Selling (INR)</th>
              <th className="p-4">Stock</th>
              <th className="p-4">Badges</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEBFD] dark:divide-[#2A3556]">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-[#F7F5FF]/60 dark:hover:bg-[#171E33]/60">
                <td className="p-4 flex items-center gap-3 max-w-xs">
                  <img
                    src={getPrimaryImage(p.images)}
                    alt={p.name}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = FALLBACK_PRODUCT_IMAGE;
                    }}
                    className="w-12 h-12 object-contain bg-[#F7F5FF] rounded-xl p-1.5 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-semibold line-clamp-1">{p.name}</div>
                    <div className="text-[11px] text-neutral-400">
                      Rating: {p.average_rating.toFixed(1)}★ ({p.review_count})
                    </div>
                  </div>
                </td>
                <td className="p-4">
                  <div className="font-mono font-semibold">{p.sku}</div>
                  <div className="text-neutral-500 dark:text-slate-400">{p.brand}</div>
                </td>
                <td className="p-4">
                  <div>{p.category_name}</div>
                  <div className="text-neutral-400">{p.subcategory}</div>
                </td>
                <td className="p-4">
                  <div className="font-bold text-[#5546FF] dark:text-indigo-300">
                    {formatINR(p.selling_price)}
                  </div>
                  <div className="text-neutral-400 line-through">{formatINR(p.original_price)}</div>
                  {p.discount_percentage > 0 && (
                    <span className="text-[10px] font-bold text-[#10B981]">
                      {p.discount_percentage}% OFF
                    </span>
                  )}
                </td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold ${
                      p.stock_quantity === 0
                        ? 'bg-[#FF647C]/15 text-[#FF647C]'
                        : p.stock_quantity <= p.low_stock_threshold
                          ? 'bg-[#FF9F43]/15 text-[#FF9F43]'
                          : 'bg-[#10B981]/15 text-[#10B981]'
                    }`}
                  >
                    {p.stock_quantity} in stock
                  </span>
                </td>
                <td className="p-4">
                  <div className="flex flex-wrap gap-1">
                    {p.is_featured && (
                      <span className="px-2 py-0.5 bg-[#5546FF] text-white rounded-full text-[10px]">
                        Featured
                      </span>
                    )}
                    {p.is_best_seller && (
                      <span className="px-2 py-0.5 bg-[#8B5CF6]/15 text-[#8B5CF6] dark:text-purple-300 rounded-full text-[10px]">
                        Bestseller
                      </span>
                    )}
                    {p.is_flash_sale && (
                      <span className="px-2 py-0.5 bg-[#FF647C]/15 text-[#FF647C] rounded-full text-[10px]">
                        Flash
                      </span>
                    )}
                  </div>
                </td>
                <td className="p-4 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => setModalProduct(p)}
                    className="p-2 border border-[#E2DDF8] dark:border-[#2A3556] rounded-full hover:border-[#5546FF] text-[#5546FF] dark:text-indigo-300"
                    title="Edit"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(p)}
                    className="p-2 border border-[#E2DDF8] dark:border-[#2A3556] rounded-full hover:bg-[#FF647C]/10 text-[#FF647C]"
                    title="Delete / Archive"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalProduct !== undefined && (
        <AdminProductModal
          product={modalProduct}
          categories={categories}
          onClose={() => setModalProduct(undefined)}
          onSaved={() => void onRefresh()}
          showToast={showToast}
        />
      )}
    </div>
  );
};
