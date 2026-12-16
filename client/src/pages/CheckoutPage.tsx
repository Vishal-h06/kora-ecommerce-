import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Lock,
  MapPin,
  PackageCheck,
  Printer,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import type { Address, Order, PaymentMethod } from '../../../shared/types';
import { apiFetch } from '../api/client';
import { useStore } from '../context/StoreContext';
import { FALLBACK_PRODUCT_IMAGE, formatDateIN, formatINR, getPrimaryImage } from '../utils/format';

const STEPS = ['Address', 'Delivery', 'Summary', 'Payment', 'Confirmed'];

const INDIAN_STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala',
  'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

export const CheckoutPage: React.FC = () => {
  const { user, addresses, cartItems, cartSummary, settings, refreshMe, refreshCart, showToast } =
    useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const initialCoupon = (location.state as { couponCode?: string } | null)?.couponCode || '';

  const [step, setStep] = useState(0);
  const [selectedAddressId, setSelectedAddressId] = useState<number | 'new'>('new');
  const [newAddr, setNewAddr] = useState({
    full_name: user?.name || '',
    phone: user?.phone || '',
    pincode: '',
    address_line1: '',
    address_line2: '',
    landmark: '',
    city: '',
    state: 'Maharashtra',
    address_type: 'Home' as 'Home' | 'Work' | 'Other',
    saveAddress: true,
  });
  const [addrError, setAddrError] = useState('');

  const [deliveryOption, setDeliveryOption] = useState<'standard' | 'express' | 'same_day'>('standard');
  const [couponCode] = useState(initialCoupon);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash on Delivery');
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);

  const [placing, setPlacing] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (addresses.length > 0 && selectedAddressId === 'new') {
      const def = addresses.find((a) => a.is_default) || addresses[0];
      setSelectedAddressId(def.id);
    }
  }, [user, addresses, navigate, selectedAddressId]);

  useEffect(() => {
    if (initialCoupon) void refreshCart(initialCoupon);
    apiFetch<{ razorpayConfigured: boolean }>('/api/orders/payment-config')
      .then((d) => setRazorpayConfigured(d.razorpayConfigured))
      .catch(() => {});
  }, [initialCoupon, refreshCart]);

  if (!user) return null;

  if (cartItems.length === 0 && step < 4) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white dark:bg-[#1E2740] rounded-3xl border border-[#E7E2FA] dark:border-[#2A3556] p-10 space-y-4">
          <h1 className="font-editorial text-2xl font-bold">No items in your bag</h1>
          <Link
            to="/"
            className="inline-block px-7 py-3 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-sm font-bold"
          >
            Return to Storefront
          </Link>
        </div>
      </div>
    );
  }

  const getChosenShippingAddress = (): Address | Omit<Address, 'id' | 'user_id' | 'is_default'> | null => {
    if (selectedAddressId !== 'new') {
      return addresses.find((a) => a.id === selectedAddressId) || null;
    }
    return {
      full_name: newAddr.full_name,
      phone: newAddr.phone,
      pincode: newAddr.pincode,
      address_line1: newAddr.address_line1,
      address_line2: newAddr.address_line2,
      landmark: newAddr.landmark,
      city: newAddr.city,
      state: newAddr.state,
      address_type: newAddr.address_type,
    };
  };

  const handleContinueFromAddress = async () => {
    setAddrError('');
    if (selectedAddressId === 'new') {
      if (
        !newAddr.full_name.trim() ||
        !/^[6-9]\d{9}$/.test(newAddr.phone.trim()) ||
        !/^\d{6}$/.test(newAddr.pincode.trim()) ||
        !newAddr.address_line1.trim() ||
        !newAddr.city.trim() ||
        !newAddr.state.trim()
      ) {
        setAddrError(
          'Enter full name, valid 10-digit mobile number, 6-digit PIN code, address, city, and state.'
        );
        return;
      }
      if (newAddr.saveAddress) {
        try {
          const res = await apiFetch<{ address: Address }>('/api/auth/addresses', {
            method: 'POST',
            body: JSON.stringify({ ...newAddr, is_default: addresses.length === 0 }),
          });
          await refreshMe();
          setSelectedAddressId(res.address.id);
        } catch (err) {
          setAddrError(err instanceof Error ? err.message : 'Failed to save address');
          return;
        }
      }
    }
    setStep(1);
  };

  const deliveryFee =
    deliveryOption === 'same_day'
      ? settings?.same_day_delivery_charge ?? 149
      : deliveryOption === 'express'
        ? settings?.express_delivery_charge ?? 99
        : cartSummary.subtotal >= (settings?.free_delivery_threshold ?? 499)
          ? 0
          : settings?.standard_delivery_charge ?? 49;

  const finalTotal = Math.max(
    0,
    cartSummary.subtotal - cartSummary.discountAmount + deliveryFee
  );

  const loadRazorpayScript = () =>
    new Promise<boolean>((resolve) => {
      if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handlePlaceOrder = async () => {
    const shippingAddress = getChosenShippingAddress();
    if (!shippingAddress) return;
    setPaymentError('');

    if (paymentMethod !== 'Cash on Delivery' && !razorpayConfigured) {
      setPaymentError(
        `Online ${paymentMethod} payment requires live Razorpay API credentials (RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in .env). Payment cannot be marked successful without gateway confirmation. Select Cash on Delivery to place your order now.`
      );
      return;
    }

    setPlacing(true);
    try {
      if (paymentMethod === 'Cash on Delivery') {
        const res = await apiFetch<{ order: Order }>('/api/orders', {
          method: 'POST',
          body: JSON.stringify({
            shippingAddress,
            deliveryOption,
            couponCode: couponCode || cartSummary.couponCode,
            paymentMethod,
          }),
        });
        setConfirmedOrder(res.order);
        await refreshCart();
        setStep(4);
        showToast(`Order ${res.order.order_number} confirmed!`);
        return;
      }

      const ok = await loadRazorpayScript();
      if (!ok) throw new Error('Unable to load Razorpay Checkout SDK.');

      const rzpOrder = await apiFetch<{
        razorpayOrderId: string;
        amountPaise: number;
        keyId: string;
      }>('/api/orders/razorpay-create', {
        method: 'POST',
        body: JSON.stringify({
          deliveryOption,
          couponCode: couponCode || cartSummary.couponCode,
        }),
      });

      const RazorpayCtor = (
        window as unknown as {
          Razorpay: new (opts: Record<string, unknown>) => { open: () => void };
        }
      ).Razorpay;

      const rzp = new RazorpayCtor({
        key: rzpOrder.keyId,
        amount: rzpOrder.amountPaise,
        currency: 'INR',
        name: 'KORA India',
        description: 'Order Payment',
        order_id: rzpOrder.razorpayOrderId,
        prefill: {
          name: shippingAddress.full_name,
          email: user.email,
          contact: shippingAddress.phone,
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const res = await apiFetch<{ order: Order }>('/api/orders', {
              method: 'POST',
              body: JSON.stringify({
                shippingAddress,
                deliveryOption,
                couponCode: couponCode || cartSummary.couponCode,
                paymentMethod,
                razorpayPayment: response,
              }),
            });
            setConfirmedOrder(res.order);
            await refreshCart();
            setStep(4);
            showToast(`Payment verified! Order ${res.order.order_number} confirmed.`);
          } catch (e) {
            setPaymentError(e instanceof Error ? e.message : 'Payment verification failed');
          } finally {
            setPlacing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setPlacing(false);
            setPaymentError('Payment window was closed before completion.');
          },
        },
      });
      rzp.open();
    } catch (err) {
      setPaymentError(err instanceof Error ? err.message : 'Checkout failed.');
      setPlacing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-4 overflow-x-auto">
        <div className="flex items-center justify-between min-w-[520px]">
          {STEPS.map((label, idx) => {
            const done = idx < step;
            const current = idx === step;
            return (
              <React.Fragment key={label}>
                <div className="flex items-center gap-2">
                  <span
                    className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center ${
                      done
                        ? 'bg-[#10B981] text-white'
                        : current
                          ? 'bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white'
                          : 'bg-[#F7F5FF] dark:bg-[#171E33] text-neutral-400'
                    }`}
                  >
                    {done ? '✓' : idx + 1}
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      current
                        ? 'text-[#5546FF] dark:text-indigo-300'
                        : done
                          ? 'text-[#10B981]'
                          : 'text-neutral-400'
                    }`}
                  >
                    {label}
                  </span>
                </div>
                {idx < STEPS.length - 1 && (
                  <ChevronRight className="w-4 h-4 text-neutral-300 dark:text-[#2A3556]" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {step === 0 && (
        <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-3xl p-6 sm:p-8 space-y-6">
          <h1 className="font-editorial text-2xl font-bold flex items-center gap-2.5">
            <MapPin className="w-5 h-5 text-[#5546FF]" /> 1. Delivery Address
          </h1>

          {addresses.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {addresses.map((addr) => (
                <label
                  key={addr.id}
                  className={`border rounded-2xl p-4 cursor-pointer transition ${
                    selectedAddressId === addr.id
                      ? 'border-[#5546FF] bg-[#5546FF]/8 ring-1 ring-[#5546FF]'
                      : 'border-[#E7E2FA] dark:border-[#2A3556] hover:border-[#8B5CF6]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="addr"
                      checked={selectedAddressId === addr.id}
                      onChange={() => setSelectedAddressId(addr.id)}
                      className="mt-1 accent-[#5546FF]"
                    />
                    <div className="text-xs space-y-1">
                      <div className="font-bold text-sm">
                        {addr.full_name}{' '}
                        <span className="text-[10px] bg-[#5546FF]/15 text-[#5546FF] dark:text-indigo-300 px-2 py-0.5 rounded-full ml-1">
                          {addr.address_type}
                        </span>
                      </div>
                      <div className="text-neutral-600 dark:text-slate-300">
                        {addr.address_line1}
                        {addr.address_line2 ? `, ${addr.address_line2}` : ''}
                      </div>
                      <div className="font-medium">
                        {addr.city}, {addr.state} — {addr.pincode}
                      </div>
                      <div className="text-neutral-500 dark:text-slate-400">
                        Mobile: +91 {addr.phone}
                      </div>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          )}

          <div className="border-t border-[#EFEBFD] dark:border-[#2A3556] pt-5">
            <label className="flex items-center gap-2 font-bold text-sm cursor-pointer mb-4">
              <input
                type="radio"
                name="addr"
                checked={selectedAddressId === 'new'}
                onChange={() => setSelectedAddressId('new')}
                className="accent-[#5546FF]"
              />
              Add a new Indian delivery address
            </label>

            {selectedAddressId === 'new' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm bg-[#F7F5FF] dark:bg-[#171E33] p-5 rounded-2xl border border-[#E2DDF8] dark:border-[#2A3556]">
                <div>
                  <label className="block text-xs font-semibold mb-1">Full Name *</label>
                  <input
                    type="text"
                    value={newAddr.full_name}
                    onChange={(e) => setNewAddr({ ...newAddr, full_name: e.target.value })}
                    className="w-full border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 bg-white dark:bg-[#1E2740]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">10-digit Mobile *</label>
                  <input
                    type="text"
                    maxLength={10}
                    value={newAddr.phone}
                    onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                    placeholder="9876543210"
                    className="w-full border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 bg-white dark:bg-[#1E2740]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">6-digit PIN Code *</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={newAddr.pincode}
                    onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                    placeholder="400050"
                    className="w-full border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 bg-white dark:bg-[#1E2740]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">City *</label>
                  <input
                    type="text"
                    value={newAddr.city}
                    onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                    placeholder="Mumbai"
                    className="w-full border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 bg-white dark:bg-[#1E2740]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">
                    Flat, House no., Building *
                  </label>
                  <input
                    type="text"
                    value={newAddr.address_line1}
                    onChange={(e) => setNewAddr({ ...newAddr, address_line1: e.target.value })}
                    className="w-full border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 bg-white dark:bg-[#1E2740]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Area / Locality</label>
                  <input
                    type="text"
                    value={newAddr.address_line2}
                    onChange={(e) => setNewAddr({ ...newAddr, address_line2: e.target.value })}
                    className="w-full border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 bg-white dark:bg-[#1E2740]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">State *</label>
                  <select
                    value={newAddr.state}
                    onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                    className="w-full border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 bg-white dark:bg-[#1E2740]"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {addrError && <p className="text-xs text-[#FF647C] font-medium">{addrError}</p>}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => void handleContinueFromAddress()}
              className="px-7 py-3 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-sm font-bold transition shadow-md"
            >
              Continue to Delivery →
            </button>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-3xl p-6 sm:p-8 space-y-6">
          <h1 className="font-editorial text-2xl font-bold flex items-center gap-2.5">
            <Truck className="w-5 h-5 text-[#5546FF]" /> 2. Delivery Speed
          </h1>

          <div className="space-y-3">
            {[
              {
                id: 'standard' as const,
                title: 'Standard Delivery (3-4 Business Days)',
                desc:
                  cartSummary.subtotal >= (settings?.free_delivery_threshold ?? 499)
                    ? 'Free delivery on orders above ₹499'
                    : 'Reliable surface & air network across India',
                price:
                  cartSummary.subtotal >= (settings?.free_delivery_threshold ?? 499)
                    ? 0
                    : settings?.standard_delivery_charge ?? 49,
              },
              {
                id: 'express' as const,
                title: 'Express Next-Day Dispatch (1-2 Days)',
                desc: 'Priority air dispatch for metro & Tier-1 cities',
                price: settings?.express_delivery_charge ?? 99,
              },
              {
                id: 'same_day' as const,
                title: 'Same-Day Evening Courier',
                desc: 'Arrives today before 9 PM in eligible pin codes',
                price: settings?.same_day_delivery_charge ?? 149,
              },
            ].map((opt) => (
              <label
                key={opt.id}
                className={`flex items-center justify-between p-4 border rounded-2xl cursor-pointer transition ${
                  deliveryOption === opt.id
                    ? 'border-[#5546FF] bg-[#5546FF]/8 ring-1 ring-[#5546FF]'
                    : 'border-[#E7E2FA] dark:border-[#2A3556] hover:border-[#8B5CF6]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="delivery"
                    checked={deliveryOption === opt.id}
                    onChange={() => setDeliveryOption(opt.id)}
                    className="accent-[#5546FF]"
                  />
                  <div>
                    <div className="font-semibold text-sm">{opt.title}</div>
                    <div className="text-xs text-neutral-500 dark:text-slate-400">{opt.desc}</div>
                  </div>
                </div>
                <div className="font-bold text-sm text-[#10B981]">
                  {opt.price === 0 ? 'FREE' : formatINR(opt.price)}
                </div>
              </label>
            ))}
          </div>

          <div className="flex justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(0)}
              className="px-6 py-2.5 border border-[#E2DDF8] dark:border-[#2A3556] rounded-full text-sm font-semibold"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-7 py-3 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-sm font-bold transition shadow-md"
            >
              Review Summary →
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-3xl p-6 sm:p-8 space-y-6">
          <h1 className="font-editorial text-2xl font-bold">3. Order Summary</h1>

          <div className="divide-y divide-[#EFEBFD] dark:divide-[#2A3556] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl">
            {cartItems.map((item) => (
              <div key={item.id} className="p-4 flex items-center gap-4">
                <img
                  src={getPrimaryImage(item.product.images)}
                  alt={item.product.name}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = FALLBACK_PRODUCT_IMAGE;
                  }}
                  className="w-16 h-16 object-contain bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl p-1.5"
                />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm line-clamp-1">{item.product.name}</div>
                  <div className="text-xs text-neutral-500 dark:text-slate-400">
                    Qty: {item.quantity} × {formatINR(item.product.selling_price)}
                  </div>
                </div>
                <div className="font-bold text-sm">
                  {formatINR(item.product.selling_price * item.quantity)}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-[#F7F5FF] dark:bg-[#171E33] rounded-2xl p-5 space-y-2 text-sm border border-[#E2DDF8] dark:border-[#2A3556]">
            <div className="flex justify-between">
              <span>Items Subtotal</span>
              <span>{formatINR(cartSummary.subtotal)}</span>
            </div>
            {cartSummary.discountAmount > 0 && (
              <div className="flex justify-between text-[#10B981]">
                <span>Promo Savings ({couponCode || cartSummary.couponCode})</span>
                <span>-{formatINR(cartSummary.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Delivery ({deliveryOption.replace('_', ' ')})</span>
              <span>{deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}</span>
            </div>
            <div className="flex justify-between text-xs text-neutral-500 dark:text-slate-400">
              <span>Included GST ({cartSummary.gstPercentage}%)</span>
              <span>{formatINR(cartSummary.gstIncluded)}</span>
            </div>
            <div className="border-t border-[#E2DDF8] dark:border-[#2A3556] pt-2.5 flex justify-between text-lg font-extrabold">
              <span>Total Payable</span>
              <span className="text-[#5546FF] dark:text-indigo-300">{formatINR(finalTotal)}</span>
            </div>
          </div>

          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-6 py-2.5 border border-[#E2DDF8] dark:border-[#2A3556] rounded-full text-sm font-semibold"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="px-7 py-3 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-sm font-bold transition shadow-md"
            >
              Proceed to Payment →
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h1 className="font-editorial text-2xl font-bold flex items-center gap-2.5">
              <CreditCard className="w-5 h-5 text-[#5546FF]" /> 4. Payment Method
            </h1>
            <span className="text-xs font-bold text-[#5546FF] dark:text-indigo-300 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#10B981]" /> Payable: {formatINR(finalTotal)}
            </span>
          </div>

          {!razorpayConfigured && (
            <div className="bg-[#FF9F43]/12 border border-[#FF9F43]/30 rounded-2xl p-4 flex gap-3 text-xs">
              <ShieldAlert className="w-5 h-5 text-[#FF9F43] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Payment Gateway Configuration</div>
                <p className="mt-0.5 leading-relaxed opacity-90">
                  Razorpay credentials (<code>RAZORPAY_KEY_ID</code> &amp;{' '}
                  <code>RAZORPAY_KEY_SECRET</code>) are not configured in <code>.env</code>. Online
                  payments cannot be verified without real gateway confirmation.{' '}
                  <strong>Cash on Delivery (COD)</strong> is active for immediate checkout.
                </p>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {(
              [
                {
                  id: 'Cash on Delivery',
                  title: 'Cash on Delivery (COD) / Pay on Delivery',
                  desc: 'Pay via Cash or UPI QR upon doorstep arrival.',
                  badge: 'Available Now',
                },
                {
                  id: 'UPI',
                  title: 'UPI (GPay, PhonePe, Paytm, BHIM)',
                  desc: razorpayConfigured
                    ? 'Verified instant UPI payment via Razorpay'
                    : 'Requires Razorpay credentials in .env',
                  badge: razorpayConfigured ? 'Razorpay Ready' : 'Gateway Required',
                },
                {
                  id: 'Credit Card',
                  title: 'Credit Card (Visa, Mastercard, RuPay)',
                  desc: razorpayConfigured
                    ? 'Secured by 3D Secure & Razorpay'
                    : 'Requires Razorpay credentials in .env',
                  badge: razorpayConfigured ? 'Razorpay Ready' : 'Gateway Required',
                },
                {
                  id: 'Debit Card',
                  title: 'Debit Card',
                  desc: razorpayConfigured
                    ? 'Verified card checkout via Razorpay'
                    : 'Requires Razorpay credentials in .env',
                  badge: razorpayConfigured ? 'Razorpay Ready' : 'Gateway Required',
                },
                {
                  id: 'Net Banking',
                  title: 'Net Banking',
                  desc: razorpayConfigured
                    ? 'Verified bank portal redirect via Razorpay'
                    : 'Requires Razorpay credentials in .env',
                  badge: razorpayConfigured ? 'Razorpay Ready' : 'Gateway Required',
                },
              ] as const
            ).map((pm) => (
              <label
                key={pm.id}
                className={`flex items-center justify-between p-4 border rounded-2xl cursor-pointer transition ${
                  paymentMethod === pm.id
                    ? 'border-[#5546FF] bg-[#5546FF]/8 ring-1 ring-[#5546FF]'
                    : 'border-[#E7E2FA] dark:border-[#2A3556] hover:border-[#8B5CF6]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="pm"
                    checked={paymentMethod === pm.id}
                    onChange={() => {
                      setPaymentMethod(pm.id);
                      setPaymentError('');
                    }}
                    className="accent-[#5546FF]"
                  />
                  <div>
                    <div className="font-semibold text-sm">{pm.title}</div>
                    <div className="text-xs text-neutral-500 dark:text-slate-400">{pm.desc}</div>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-bold px-3 py-1 rounded-full ${
                    pm.badge === 'Available Now' || pm.badge === 'Razorpay Ready'
                      ? 'bg-[#10B981]/15 text-[#10B981]'
                      : 'bg-[#F7F5FF] dark:bg-[#171E33] text-neutral-500 dark:text-slate-400'
                  }`}
                >
                  {pm.badge}
                </span>
              </label>
            ))}
          </div>

          {paymentError && (
            <div className="bg-[#FF647C]/12 border border-[#FF647C]/30 text-[#FF647C] rounded-2xl p-3.5 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{paymentError}</span>
            </div>
          )}

          <div className="flex justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-6 py-2.5 border border-[#E2DDF8] dark:border-[#2A3556] rounded-full text-sm font-semibold"
            >
              ← Back
            </button>
            <button
              type="button"
              disabled={placing}
              onClick={() => void handlePlaceOrder()}
              className="px-8 py-3 bg-[#10B981] hover:bg-[#059669] text-white rounded-full text-sm font-bold shadow-lg shadow-[#10B981]/25 transition disabled:opacity-40"
            >
              {placing
                ? 'Processing...'
                : paymentMethod === 'Cash on Delivery'
                  ? `Confirm Order (${formatINR(finalTotal)})`
                  : `Verify & Pay ${formatINR(finalTotal)}`}
            </button>
          </div>
        </div>
      )}

      {step === 4 && confirmedOrder && (
        <div className="bg-white dark:bg-[#1E2740] border border-[#10B981]/40 rounded-3xl p-8 space-y-6">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="w-12 h-12 text-[#10B981] shrink-0" />
            <div>
              <h1 className="font-editorial text-3xl font-bold">Order Confirmed!</h1>
              <p className="text-sm text-neutral-500 dark:text-slate-400 mt-1">
                Confirmation recorded for <strong>{confirmedOrder.customer_email}</strong>.
              </p>
              <div className="mt-4 flex flex-wrap gap-4 text-xs bg-[#F7F5FF] dark:bg-[#171E33] border border-[#E2DDF8] dark:border-[#2A3556] rounded-2xl p-4">
                <div>
                  <span className="text-neutral-500 dark:text-slate-400">Order ID:</span>{' '}
                  <strong>{confirmedOrder.order_number}</strong>
                </div>
                <div>
                  <span className="text-neutral-500 dark:text-slate-400">Tracking ID:</span>{' '}
                  <strong className="text-[#5546FF] dark:text-indigo-300">
                    {confirmedOrder.tracking_id}
                  </strong>
                </div>
                <div>
                  <span className="text-neutral-500 dark:text-slate-400">ETA:</span>{' '}
                  <strong>{formatDateIN(confirmedOrder.expected_delivery_date)}</strong>
                </div>
                <div>
                  <span className="text-neutral-500 dark:text-slate-400">Total:</span>{' '}
                  <strong className="text-[#10B981]">
                    {formatINR(confirmedOrder.total_amount)}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to={`/orders/${confirmedOrder.order_number}`}
              className="px-6 py-3 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-sm font-bold flex items-center gap-2 transition"
            >
              <PackageCheck className="w-4 h-4" /> Track Order &amp; Invoice
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-6 py-3 border border-[#E2DDF8] dark:border-[#2A3556] rounded-full text-sm font-semibold flex items-center gap-2"
            >
              <Printer className="w-4 h-4" /> Print Summary
            </button>
            <Link
              to="/"
              className="px-6 py-3 border border-[#E2DDF8] dark:border-[#2A3556] rounded-full text-sm font-semibold"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
