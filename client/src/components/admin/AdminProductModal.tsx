import React, { useState } from 'react';
import { Plus, Trash2, Upload, X } from 'lucide-react';
import type { Category, Product } from '../../../../shared/types';
import { apiFetch } from '../../api/client';
import { formatINR } from '../../utils/format';

interface AdminProductModalProps {
  product: Product | null;
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const AdminProductModal: React.FC<AdminProductModalProps> = ({
  product,
  categories,
  onClose,
  onSaved,
  showToast,
}) => {
  const [name, setName] = useState(product?.name || '');
  const [sku, setSku] = useState(
    product?.sku || `BK-${Math.floor(100000 + Math.random() * 900000)}`
  );
  const [brand, setBrand] = useState(product?.brand || '');
  const [categoryId, setCategoryId] = useState<number>(
    product?.category_id || categories[0]?.id || 1
  );
  const [subcategory, setSubcategory] = useState(product?.subcategory || '');
  const [originalPrice, setOriginalPrice] = useState(String(product?.original_price || 1999));
  const [discountPct, setDiscountPct] = useState(String(product?.discount_percentage ?? 20));
  const [stockQty, setStockQty] = useState(String(product?.stock_quantity ?? 25));
  const [lowThreshold, setLowThreshold] = useState(String(product?.low_stock_threshold ?? 10));
  const [sellerName, setSellerName] = useState(
    product?.seller_name || 'Kora Collective India Pvt Ltd'
  );
  const [deliveryDays, setDeliveryDays] = useState(String(product?.delivery_days ?? 2));
  const [warrantyInfo, setWarrantyInfo] = useState(
    product?.warranty_info || '1 Year Manufacturer Warranty'
  );
  const [returnPolicy, setReturnPolicy] = useState(
    product?.return_policy || '7 Days Replacement & Return Policy'
  );
  const [description, setDescription] = useState(product?.description || '');
  const [isFeatured, setIsFeatured] = useState(product?.is_featured || false);
  const [isBestSeller, setIsBestSeller] = useState(product?.is_best_seller || false);
  const [isTodaysDeal, setIsTodaysDeal] = useState(product?.is_todays_deal || false);
  const [isTrending, setIsTrending] = useState(product?.is_trending || false);
  const [isFlashSale, setIsFlashSale] = useState(product?.is_flash_sale || false);

  const [images, setImages] = useState<string[]>(
    product?.images?.map((i) => i.image_url) || []
  );
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const [specs, setSpecs] = useState<Array<{ key: string; value: string }>>(() => {
    const entries = Object.entries(product?.specifications || {});
    return entries.length > 0
      ? entries.map(([key, value]) => ({ key, value: String(value) }))
      : [{ key: 'Origin', value: 'India' }];
  });

  const [saving, setSaving] = useState(false);

  const mrpNum = Number(originalPrice) || 0;
  const discNum = Math.min(95, Math.max(0, Number(discountPct) || 0));
  const computedSelling = Math.max(1, Math.round(mrpNum * (1 - discNum / 100)));

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('images', f));
      const res = await apiFetch<{ urls: string[] }>('/api/admin/upload', {
        method: 'POST',
        body: fd,
      });
      setImages((prev) => [...prev, ...res.urls]);
      showToast(`Uploaded ${res.urls.length} image(s)`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const specsObj: Record<string, string> = {};
      specs.forEach((s) => {
        if (s.key.trim() && s.value.trim()) specsObj[s.key.trim()] = s.value.trim();
      });

      const payload = {
        name,
        sku,
        brand,
        category_id: categoryId,
        subcategory,
        original_price: mrpNum,
        discount_percentage: discNum,
        selling_price: computedSelling,
        stock_quantity: Number(stockQty) || 0,
        low_stock_threshold: Number(lowThreshold) || 10,
        seller_name: sellerName,
        delivery_days: Number(deliveryDays) || 2,
        warranty_info: warrantyInfo,
        return_policy: returnPolicy,
        description,
        is_featured: isFeatured,
        is_best_seller: isBestSeller,
        is_todays_deal: isTodaysDeal,
        is_trending: isTrending,
        is_flash_sale: isFlashSale,
        images,
        specifications: specsObj,
      };

      if (product) {
        await apiFetch(`/api/admin/products/${product.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Product updated in database!');
      } else {
        await apiFetch('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('New product created!');
      }
      onSaved();
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save product', 'error');
    } finally {
      setSaving(false);
    }
  };

  const selectedCat = categories.find((c) => c.id === categoryId);
  const inputCls =
    'w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2';

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-[#1E2740] rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-[#E2DDF8] dark:border-[#2A3556]">
        <div className="px-6 py-4 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white flex items-center justify-between">
          <h2 className="font-bold text-base">
            {product ? `Edit Product — ${product.sku}` : 'Add New Product (INR ₹)'}
          </h2>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold mb-1">Product Title *</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Brand *</label>
              <input required value={brand} onChange={(e) => setBrand(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">SKU *</label>
              <input
                required
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                className={`${inputCls} font-mono`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Category *</label>
              <select
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(Number(e.target.value));
                  setSubcategory('');
                }}
                className={inputCls}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Subcategory</label>
              <input
                list="subcat-list"
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                placeholder="e.g. Smartphones"
                className={inputCls}
              />
              <datalist id="subcat-list">
                {selectedCat?.subcategories.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">MRP / Original Price (₹) *</label>
              <input
                type="number"
                min={1}
                required
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">
                Discount (%) — Selling:{' '}
                <strong className="text-[#10B981]">{formatINR(computedSelling)}</strong>
              </label>
              <input
                type="number"
                min={0}
                max={95}
                value={discountPct}
                onChange={(e) => setDiscountPct(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Stock Quantity *</label>
              <input
                type="number"
                min={0}
                required
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Low Stock Threshold</label>
              <input
                type="number"
                min={1}
                value={lowThreshold}
                onChange={(e) => setLowThreshold(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Seller Name</label>
              <input value={sellerName} onChange={(e) => setSellerName(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Delivery Estimate (Days)</label>
              <input
                type="number"
                min={1}
                value={deliveryDays}
                onChange={(e) => setDeliveryDays(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Warranty Info</label>
              <input value={warrantyInfo} onChange={(e) => setWarrantyInfo(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Return Policy</label>
              <input value={returnPolicy} onChange={(e) => setReturnPolicy(e.target.value)} className={inputCls} />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold mb-1">Description *</label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs bg-[#F7F5FF] dark:bg-[#171E33] p-3.5 rounded-xl border border-[#E2DDF8] dark:border-[#2A3556]">
            {[
              { label: 'Featured', val: isFeatured, set: setIsFeatured },
              { label: 'Best Seller', val: isBestSeller, set: setIsBestSeller },
              { label: 'Exclusive Deal', val: isTodaysDeal, set: setIsTodaysDeal },
              { label: 'Trending', val: isTrending, set: setIsTrending },
              { label: 'Flash Sale', val: isFlashSale, set: setIsFlashSale },
            ].map((f) => (
              <label key={f.label} className="flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={f.val}
                  onChange={(e) => f.set(e.target.checked)}
                  className="accent-[#5546FF]"
                />
                {f.label}
              </label>
            ))}
          </div>

          <div className="border border-[#E2DDF8] dark:border-[#2A3556] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold">Product Images ({images.length})</span>
              <label className="px-4 py-1.5 bg-[#5546FF] text-white rounded-full text-xs font-bold cursor-pointer flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Uploading...' : 'Upload Image Files'}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="Or paste image URL"
                className="flex-1 border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (newImageUrl.trim()) {
                    setImages((prev) => [...prev, newImageUrl.trim()]);
                    setNewImageUrl('');
                  }
                }}
                className="px-3.5 py-1.5 bg-[#EFEBFD] dark:bg-[#171E33] rounded-xl text-xs font-semibold"
              >
                Add URL
              </button>
            </div>

            <div className="flex flex-wrap gap-3">
              {images.map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="relative w-20 h-20 border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl bg-[#F7F5FF] p-1.5"
                >
                  <img src={url} alt="" className="w-full h-full object-contain" />
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute -top-2 -right-2 bg-[#FF647C] text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="border border-[#E2DDF8] dark:border-[#2A3556] rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">Specifications</span>
              <button
                type="button"
                onClick={() => setSpecs((prev) => [...prev, { key: '', value: '' }])}
                className="text-xs text-[#5546FF] dark:text-indigo-300 font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Spec
              </button>
            </div>
            {specs.map((s, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                <input
                  placeholder="Attribute"
                  value={s.key}
                  onChange={(e) =>
                    setSpecs((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, key: e.target.value } : row))
                    )
                  }
                  className="w-2/5 border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="Value"
                  value={s.value}
                  onChange={(e) =>
                    setSpecs((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, value: e.target.value } : row))
                    )
                  }
                  className="flex-1 border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setSpecs((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-[#FF647C] p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-[#E2DDF8] dark:border-[#2A3556]">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 border border-[#E2DDF8] dark:border-[#2A3556] rounded-full text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-xs font-bold"
            >
              {saving ? 'Saving...' : product ? 'Update Product' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
