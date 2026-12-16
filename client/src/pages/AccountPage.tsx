import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Heart,
  MapPin,
  Package,
  Plus,
  Printer,
  RotateCcw,
  Settings,
  Trash2,
  Truck,
  User as UserIcon,
  X,
  XCircle,
} from 'lucide-react';
import type { Order, Product } from '../../../shared/types';
import { apiFetch } from '../api/client';
import { useStore } from '../context/StoreContext';
import {
  FALLBACK_PRODUCT_IMAGE,
  formatDateIN,
  formatDateTimeIN,
  formatINR,
} from '../utils/format';
import { ProductCard } from '../components/ProductCard';
import { ThemeSelector } from '../components/ThemeSelector';

type AccountTab = 'orders' | 'profile' | 'addresses' | 'wishlist' | 'recent';

export const InvoiceModal: React.FC<{ order: Order | null; onClose: () => void }> = ({
  order,
  onClose,
}) => {
  if (!order) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-[#1E2740] rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden border border-[#E2DDF8] dark:border-[#2A3556]">
        <div className="px-6 py-4 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white flex items-center justify-between no-print">
          <span className="font-bold text-sm">Tax Invoice — {order.order_number}</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-1.5 bg-white text-[#5546FF] rounded-full text-xs font-bold flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" /> Print / Save PDF
            </button>
            <button type="button" onClick={onClose}>
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8 text-xs space-y-6">
          <div className="flex justify-between items-start border-b border-[#EFEBFD] dark:border-[#2A3556] pb-4">
            <div>
              <div className="font-editorial text-2xl font-bold text-[#5546FF]">KORA</div>
              <div className="text-neutral-500 dark:text-slate-400 mt-1">
                Kora Collective India Pvt. Ltd.
                <br />
                Bhiwandi Fulfillment Park, Mumbai, MH 421302
                <br />
                GSTIN: 27AABCB4821M1Z5
              </div>
            </div>
            <div className="text-right">
              <div className="text-base font-bold uppercase">Tax Invoice</div>
              <div>Invoice No: INV-{order.order_number}</div>
              <div>Order Date: {formatDateIN(order.order_date)}</div>
              <div>Tracking ID: {order.tracking_id}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="font-bold text-neutral-600 dark:text-slate-300 mb-1">
                Billing &amp; Shipping To:
              </div>
              <div className="font-semibold">{order.shipping_address.full_name}</div>
              <div>{order.shipping_address.address_line1}</div>
              {order.shipping_address.address_line2 && (
                <div>{order.shipping_address.address_line2}</div>
              )}
              <div>
                {order.shipping_address.city}, {order.shipping_address.state} —{' '}
                {order.shipping_address.pincode}
              </div>
              <div>Phone: +91 {order.shipping_address.phone}</div>
            </div>
            <div className="text-right">
              <div className="font-bold text-neutral-600 dark:text-slate-300 mb-1">
                Payment Details:
              </div>
              <div>Method: {order.payment_method}</div>
              <div>Status: {order.payment_status}</div>
              {order.payment_reference && <div>Ref: {order.payment_reference}</div>}
              <div>Order Status: {order.order_status}</div>
            </div>
          </div>

          <table className="w-full border-collapse border border-[#E2DDF8] dark:border-[#2A3556]">
            <thead className="bg-[#F7F5FF] dark:bg-[#171E33]">
              <tr>
                <th className="border border-[#E2DDF8] dark:border-[#2A3556] p-2.5 text-left">
                  Item &amp; SKU
                </th>
                <th className="border border-[#E2DDF8] dark:border-[#2A3556] p-2.5 text-center">
                  Qty
                </th>
                <th className="border border-[#E2DDF8] dark:border-[#2A3556] p-2.5 text-right">
                  Unit Price
                </th>
                <th className="border border-[#E2DDF8] dark:border-[#2A3556] p-2.5 text-right">
                  Total (INR)
                </th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((it) => (
                <tr key={it.id}>
                  <td className="border border-[#E2DDF8] dark:border-[#2A3556] p-2.5">
                    <div className="font-semibold">{it.product_name}</div>
                    <div className="text-[10px] text-neutral-400">
                      SKU: {it.product_sku} | Brand: {it.brand}
                    </div>
                  </td>
                  <td className="border border-[#E2DDF8] dark:border-[#2A3556] p-2.5 text-center">
                    {it.quantity}
                  </td>
                  <td className="border border-[#E2DDF8] dark:border-[#2A3556] p-2.5 text-right">
                    {formatINR(it.unit_price)}
                  </td>
                  <td className="border border-[#E2DDF8] dark:border-[#2A3556] p-2.5 text-right font-semibold">
                    {formatINR(it.total_price)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-64 space-y-1.5">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              {order.discount_amount > 0 && (
                <div className="flex justify-between text-[#10B981]">
                  <span>Discount ({order.coupon_code}):</span>
                  <span>-{formatINR(order.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Delivery:</span>
                <span>
                  {order.delivery_charge === 0 ? 'FREE' : formatINR(order.delivery_charge)}
                </span>
              </div>
              <div className="flex justify-between text-neutral-400">
                <span>Included GST (18%):</span>
                <span>{formatINR(order.gst_amount)}</span>
              </div>
              <div className="flex justify-between border-t border-[#E2DDF8] dark:border-[#2A3556] pt-2 font-bold text-sm">
                <span>Grand Total:</span>
                <span>{formatINR(order.total_amount)}</span>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-neutral-400 border-t border-[#E2DDF8] dark:border-[#2A3556] pt-3 text-center">
            This is a computer-generated GST tax invoice.
          </div>
        </div>
      </div>
    </div>
  );
};

export const AccountPage: React.FC<{ defaultTab?: AccountTab }> = ({
  defaultTab = 'orders',
}) => {
  const { orderNumber } = useParams();
  const navigate = useNavigate();
  const { user, addresses, wishlistItems, refreshMe, showToast, logout } = useStore();

  const [tab, setTab] = useState<AccountTab>(defaultTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [recentItems, setRecentItems] = useState<Product[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  const [profName, setProfName] = useState(user?.name || '');
  const [profPhone, setProfPhone] = useState(user?.phone || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrForm, setAddrForm] = useState({
    full_name: '',
    phone: '',
    pincode: '',
    address_line1: '',
    address_line2: '',
    landmark: '',
    city: '',
    state: 'Maharashtra',
    address_type: 'Home',
    is_default: false,
  });

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    setProfName(user.name);
    setProfPhone(user.phone);
  }, [user, navigate]);

  const loadOrders = async () => {
    setLoadingOrders(true);
    try {
      const res = await apiFetch<{ orders: Order[] }>('/api/orders');
      setOrders(res.orders);
      if (orderNumber) {
        const match = res.orders.find((o) => o.order_number === orderNumber);
        if (match) setSelectedOrder(match);
      }
    } catch {
      // ignore
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    void loadOrders();
    apiFetch<{ items: Product[] }>('/api/user/recently-viewed')
      .then((d) => setRecentItems(d.items))
      .catch(() => {});
  }, [user, orderNumber]);

  if (!user) return null;

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/auth/me', {
        method: 'PUT',
        body: JSON.stringify({
          name: profName,
          phone: profPhone,
          ...(newPassword ? { currentPassword, newPassword } : {}),
        }),
      });
      await refreshMe();
      setCurrentPassword('');
      setNewPassword('');
      showToast('Account settings updated!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/auth/addresses', {
        method: 'POST',
        body: JSON.stringify(addrForm),
      });
      await refreshMe();
      setShowAddrForm(false);
      setAddrForm({
        full_name: '',
        phone: '',
        pincode: '',
        address_line1: '',
        address_line2: '',
        landmark: '',
        city: '',
        state: 'Maharashtra',
        address_type: 'Home',
        is_default: false,
      });
      showToast('Address added!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save address', 'error');
    }
  };

  const handleCancelOrder = async (orderId: number) => {
    const reason = window.prompt('Reason for cancelling this order:', 'Changed my mind');
    if (reason === null) return;
    try {
      const res = await apiFetch<{ order: Order }>(`/api/orders/${orderId}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      if (selectedOrder?.id === orderId) setSelectedOrder(res.order);
      showToast('Order cancelled and inventory restored.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to cancel', 'error');
    }
  };

  const handleReturnOrder = async (orderId: number) => {
    const reason = window.prompt('Reason for return request:', 'Item not as expected');
    if (reason === null) return;
    try {
      const res = await apiFetch<{ order: Order }>(`/api/orders/${orderId}/return`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      if (selectedOrder?.id === orderId) setSelectedOrder(res.order);
      showToast('Return request submitted!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit return', 'error');
    }
  };

  const statusBadgeColor = (status: string) => {
    if (status === 'Delivered') return 'bg-[#10B981]/15 text-[#10B981]';
    if (status === 'Cancelled' || status === 'Returned' || status === 'Refunded')
      return 'bg-[#FF647C]/15 text-[#FF647C]';
    if (status === 'Shipped' || status === 'Out for Delivery')
      return 'bg-[#5546FF]/15 text-[#5546FF] dark:text-indigo-300';
    return 'bg-[#FF9F43]/15 text-[#FF9F43]';
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        <aside className="w-full lg:w-72 bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-3xl p-5 shrink-0 space-y-1.5">
          <div className="pb-4 mb-3 border-b border-[#EFEBFD] dark:border-[#2A3556]">
            <div className="font-bold text-base">{user.name}</div>
            <div className="text-xs text-neutral-500 dark:text-slate-400 truncate">
              {user.email}
            </div>
          </div>

          {[
            { id: 'orders' as const, label: 'Orders & Tracking', icon: Package },
            { id: 'wishlist' as const, label: `Wishlist (${wishlistItems.length})`, icon: Heart },
            { id: 'addresses' as const, label: 'Saved Addresses', icon: MapPin },
            { id: 'recent' as const, label: 'Recently Viewed', icon: Clock },
            { id: 'profile' as const, label: 'Profile & Theme Settings', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setSelectedOrder(null);
                }}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                  tab === item.id
                    ? 'bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white shadow-sm'
                    : 'text-neutral-600 dark:text-slate-300 hover:bg-[#F7F5FF] dark:hover:bg-[#171E33]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#FF647C] hover:bg-[#FF647C]/10 mt-2"
          >
            Sign Out
          </button>
        </aside>

        <div className="flex-1 min-w-0 w-full space-y-6">
          {tab === 'orders' && (
            <div className="space-y-4">
              {selectedOrder ? (
                <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-3xl p-6 sm:p-8 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEBFD] dark:border-[#2A3556] pb-4">
                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOrder(null);
                          navigate('/orders');
                        }}
                        className="text-xs text-[#5546FF] dark:text-indigo-300 hover:underline font-bold mb-1.5 block"
                      >
                        ← Back to All Orders
                      </button>
                      <h1 className="font-editorial text-2xl font-bold">
                        Order {selectedOrder.order_number}
                      </h1>
                      <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
                        Placed {formatDateTimeIN(selectedOrder.order_date)} • Tracking:{' '}
                        <strong>{selectedOrder.tracking_id}</strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(selectedOrder)}
                        className="px-4 py-2 border border-[#E2DDF8] dark:border-[#2A3556] rounded-full text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Printer className="w-4 h-4" /> Invoice
                      </button>
                      {['Pending', 'Confirmed', 'Processing', 'Packed'].includes(
                        selectedOrder.order_status
                      ) && (
                        <button
                          type="button"
                          onClick={() => void handleCancelOrder(selectedOrder.id)}
                          className="px-4 py-2 bg-[#FF647C]/12 border border-[#FF647C]/30 text-[#FF647C] rounded-full text-xs font-bold flex items-center gap-1.5"
                        >
                          <XCircle className="w-4 h-4" /> Cancel Order
                        </button>
                      )}
                      {selectedOrder.order_status === 'Delivered' && (
                        <button
                          type="button"
                          onClick={() => void handleReturnOrder(selectedOrder.id)}
                          className="px-4 py-2 bg-[#F7F5FF] dark:bg-[#171E33] border border-[#E2DDF8] dark:border-[#2A3556] rounded-full text-xs font-semibold flex items-center gap-1.5"
                        >
                          <RotateCcw className="w-4 h-4" /> Request Return
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="bg-[#F7F5FF] dark:bg-[#171E33] border border-[#E2DDF8] dark:border-[#2A3556] rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="font-bold text-sm flex items-center gap-2">
                        <Truck className="w-4 h-4 text-[#5546FF]" /> Live Shipment Tracking
                      </h2>
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full ${statusBadgeColor(
                          selectedOrder.order_status
                        )}`}
                      >
                        {selectedOrder.order_status}
                      </span>
                    </div>

                    <div className="space-y-4 border-l-2 border-[#5546FF] ml-2 pl-4">
                      {selectedOrder.status_history.map((h) => (
                        <div key={h.id} className="relative">
                          <span className="w-3 h-3 rounded-full bg-[#5546FF] absolute -left-[23px] top-1 border-2 border-white dark:border-[#171E33]" />
                          <div className="text-xs font-bold">{h.status}</div>
                          <div className="text-xs text-neutral-600 dark:text-slate-300">
                            {h.note}
                          </div>
                          <div className="text-[11px] text-neutral-400">
                            {h.location} • {formatDateTimeIN(h.created_at)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-5">
                    <div>
                      <div className="font-bold text-sm mb-1.5">Shipping Address</div>
                      <div className="font-semibold">
                        {selectedOrder.shipping_address.full_name}
                      </div>
                      <div>{selectedOrder.shipping_address.address_line1}</div>
                      <div>
                        {selectedOrder.shipping_address.city},{' '}
                        {selectedOrder.shipping_address.state} —{' '}
                        {selectedOrder.shipping_address.pincode}
                      </div>
                      <div>Phone: +91 {selectedOrder.shipping_address.phone}</div>
                    </div>
                    <div className="space-y-1.5">
                      <div className="font-bold text-sm mb-1.5">Payment Summary (INR)</div>
                      <div className="flex justify-between">
                        <span>Method:</span>
                        <span className="font-semibold">{selectedOrder.payment_method}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Payment Status:</span>
                        <span className="font-semibold">{selectedOrder.payment_status}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Subtotal:</span>
                        <span>{formatINR(selectedOrder.subtotal)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-sm border-t border-[#EFEBFD] dark:border-[#2A3556] pt-1.5">
                        <span>Total Amount:</span>
                        <span className="text-[#5546FF] dark:text-indigo-300">
                          {formatINR(selectedOrder.total_amount)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="divide-y divide-[#EFEBFD] dark:divide-[#2A3556] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl">
                    {selectedOrder.items.map((it) => (
                      <div key={it.id} className="p-4 flex items-center gap-4">
                        <img
                          src={it.product_image || FALLBACK_PRODUCT_IMAGE}
                          alt={it.product_name}
                          className="w-16 h-16 object-contain bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl p-1.5"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-sm">{it.product_name}</div>
                          <div className="text-xs text-neutral-500 dark:text-slate-400">
                            Qty: {it.quantity} × {formatINR(it.unit_price)}
                          </div>
                        </div>
                        <div className="font-bold text-sm">{formatINR(it.total_price)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-3xl p-6 sm:p-8">
                  <h1 className="font-editorial text-2xl font-bold mb-5">Your Orders</h1>
                  {loadingOrders ? (
                    <div className="py-10 text-center text-sm text-neutral-500">
                      Loading your order history...
                    </div>
                  ) : orders.length === 0 ? (
                    <div className="py-14 text-center space-y-4">
                      <Package className="w-12 h-12 text-[#8B5CF6]/40 mx-auto" />
                      <p className="text-sm text-neutral-500 dark:text-slate-400">
                        You haven&apos;t placed any orders yet.
                      </p>
                      <Link
                        to="/"
                        className="inline-block px-6 py-2.5 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-xs font-bold"
                      >
                        Explore Collection
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {orders.map((ord) => (
                        <div
                          key={ord.id}
                          className="border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl overflow-hidden"
                        >
                          <div className="bg-[#F7F5FF] dark:bg-[#171E33] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs border-b border-[#E7E2FA] dark:border-[#2A3556]">
                            <div className="flex flex-wrap gap-6">
                              <div>
                                <div className="text-neutral-400 uppercase text-[10px] font-bold">
                                  Order Placed
                                </div>
                                <div className="font-semibold">{formatDateIN(ord.order_date)}</div>
                              </div>
                              <div>
                                <div className="text-neutral-400 uppercase text-[10px] font-bold">
                                  Total
                                </div>
                                <div className="font-bold text-[#5546FF] dark:text-indigo-300">
                                  {formatINR(ord.total_amount)}
                                </div>
                              </div>
                              <div>
                                <div className="text-neutral-400 uppercase text-[10px] font-bold">
                                  Ship To
                                </div>
                                <div className="font-semibold">
                                  {ord.shipping_address.full_name} ({ord.shipping_address.city})
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-neutral-400">#{ord.order_number}</div>
                              <div className="flex items-center gap-2.5 mt-1 justify-end">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${statusBadgeColor(
                                    ord.order_status
                                  )}`}
                                >
                                  {ord.order_status}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setSelectedOrder(ord)}
                                  className="text-[#5546FF] dark:text-indigo-300 font-bold hover:underline"
                                >
                                  Track
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setInvoiceOrder(ord)}
                                  className="font-bold hover:underline"
                                >
                                  Invoice
                                </button>
                              </div>
                            </div>
                          </div>

                          <div className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                              {ord.items.slice(0, 3).map((it) => (
                                <img
                                  key={it.id}
                                  src={it.product_image || FALLBACK_PRODUCT_IMAGE}
                                  alt={it.product_name}
                                  className="w-16 h-16 object-contain bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl p-1.5"
                                />
                              ))}
                              <div>
                                <div className="text-sm font-semibold">
                                  {ord.items[0]?.product_name}
                                  {ord.items.length > 1 && ` + ${ord.items.length - 1} more`}
                                </div>
                                <div className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
                                  Tracking: {ord.tracking_id} • {ord.payment_method} (
                                  {ord.payment_status})
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(ord)}
                              className="px-5 py-2.5 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-xs font-bold shrink-0 transition"
                            >
                              Track Package
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'wishlist' && (
            <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-3xl p-6 sm:p-8">
              <h1 className="font-editorial text-2xl font-bold mb-5">
                Saved Wishlist ({wishlistItems.length})
              </h1>
              {wishlistItems.length === 0 ? (
                <div className="py-12 text-center text-sm text-neutral-500 dark:text-slate-400">
                  Your wishlist is empty. Tap the heart icon on any item to save it here.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {wishlistItems.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'recent' && (
            <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-3xl p-6 sm:p-8">
              <h1 className="font-editorial text-2xl font-bold mb-5">Recently Viewed</h1>
              {recentItems.length === 0 ? (
                <div className="py-12 text-center text-sm text-neutral-500 dark:text-slate-400">
                  No recently viewed items yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {recentItems.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'addresses' && (
            <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between">
                <h1 className="font-editorial text-2xl font-bold">Saved Addresses</h1>
                <button
                  type="button"
                  onClick={() => setShowAddrForm((v) => !v)}
                  className="px-5 py-2.5 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-xs font-bold flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Add Address
                </button>
              </div>

              {showAddrForm && (
                <form
                  onSubmit={handleAddAddress}
                  className="bg-[#F7F5FF] dark:bg-[#171E33] border border-[#E2DDF8] dark:border-[#2A3556] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm"
                >
                  <input
                    required
                    placeholder="Full Name"
                    value={addrForm.full_name}
                    onChange={(e) => setAddrForm({ ...addrForm, full_name: e.target.value })}
                    className="border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 bg-white dark:bg-[#1E2740]"
                  />
                  <input
                    required
                    maxLength={10}
                    placeholder="10-digit Mobile"
                    value={addrForm.phone}
                    onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                    className="border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 bg-white dark:bg-[#1E2740]"
                  />
                  <input
                    required
                    maxLength={6}
                    placeholder="6-digit PIN Code"
                    value={addrForm.pincode}
                    onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
                    className="border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 bg-white dark:bg-[#1E2740]"
                  />
                  <input
                    required
                    placeholder="City"
                    value={addrForm.city}
                    onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                    className="border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 bg-white dark:bg-[#1E2740]"
                  />
                  <input
                    required
                    placeholder="Address Line 1"
                    value={addrForm.address_line1}
                    onChange={(e) => setAddrForm({ ...addrForm, address_line1: e.target.value })}
                    className="border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 bg-white dark:bg-[#1E2740] sm:col-span-2"
                  />
                  <input
                    required
                    placeholder="State"
                    value={addrForm.state}
                    onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                    className="border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 bg-white dark:bg-[#1E2740]"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="px-5 py-2 bg-[#5546FF] text-white rounded-full text-xs font-bold"
                    >
                      Save Address
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddrForm(false)}
                      className="px-4 py-2 border border-[#E2DDF8] dark:border-[#2A3556] rounded-full text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {addresses.map((a) => (
                  <div
                    key={a.id}
                    className="border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-5 text-xs space-y-1.5"
                  >
                    {a.is_default && (
                      <span className="inline-flex items-center gap-1 bg-[#10B981]/15 text-[#10B981] px-2.5 py-0.5 rounded-full font-bold text-[10px] mb-1">
                        <CheckCircle2 className="w-3 h-3" /> Default
                      </span>
                    )}
                    <div className="font-bold text-sm">{a.full_name}</div>
                    <div>{a.address_line1}</div>
                    {a.address_line2 && <div>{a.address_line2}</div>}
                    <div>
                      {a.city}, {a.state} — {a.pincode}
                    </div>
                    <div>Mobile: +91 {a.phone}</div>
                    <div className="pt-2 flex gap-4">
                      {!a.is_default && (
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/auth/addresses/${a.id}`, {
                              method: 'PUT',
                              body: JSON.stringify({ is_default: true }),
                            });
                            await refreshMe();
                          }}
                          className="text-[#5546FF] dark:text-indigo-300 font-bold hover:underline"
                        >
                          Set Default
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/auth/addresses/${a.id}`, { method: 'DELETE' });
                          await refreshMe();
                        }}
                        className="text-[#FF647C] hover:underline flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'profile' && (
            <div className="space-y-6 max-w-2xl">
              {/* Theme Settings inside Customer Profile */}
              <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-3xl p-6 sm:p-8">
                <ThemeSelector />
              </div>

              {/* Profile & Password */}
              <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-3xl p-6 sm:p-8">
                <h1 className="font-editorial text-2xl font-bold mb-5 flex items-center gap-2.5">
                  <UserIcon className="w-5 h-5 text-[#5546FF]" /> Profile &amp; Security Settings
                </h1>
                <form onSubmit={handleProfileSave} className="space-y-4 text-sm">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Full Name</label>
                    <input
                      type="text"
                      required
                      value={profName}
                      onChange={(e) => setProfName(e.target.value)}
                      className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3.5 py-2.5"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Email Address</label>
                    <input
                      type="email"
                      disabled
                      value={user.email}
                      className="w-full border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3.5 py-2.5 bg-[#EFEBFD] dark:bg-[#171E33]/60 text-neutral-500 dark:text-slate-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Mobile Number</label>
                    <input
                      type="text"
                      value={profPhone}
                      onChange={(e) => setProfPhone(e.target.value)}
                      className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3.5 py-2.5"
                    />
                  </div>

                  <div className="border-t border-[#EFEBFD] dark:border-[#2A3556] pt-4 space-y-3">
                    <div className="text-xs font-bold text-neutral-500 dark:text-slate-400">
                      Change Password (optional)
                    </div>
                    <input
                      type="password"
                      placeholder="Current Password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3.5 py-2.5"
                    />
                    <input
                      type="password"
                      placeholder="New Password (min 6 chars)"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3.5 py-2.5"
                    />
                  </div>

                  <button
                    type="submit"
                    className="px-7 py-3 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-sm font-bold transition shadow-md"
                  >
                    Save Changes
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </div>
  );
};
