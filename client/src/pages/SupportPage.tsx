import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Headphones, Mail, Package, Phone, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/format';

export const SupportPage: React.FC = () => {
  const { settings, showToast } = useStore();
  const [orderLookup, setOrderLookup] = useState('');
  const [ticketSent, setTicketSent] = useState(false);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="bg-gradient-to-r from-[#5546FF] via-[#8B5CF6] to-[#FF647C] text-white rounded-3xl p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl">
        <div>
          <span className="text-xs font-bold text-amber-200 uppercase tracking-[0.2em]">
            KORA Concierge
          </span>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold mt-1.5">
            How may we assist you?
          </h1>
          <p className="text-sm text-white/90 mt-1.5">
            24×7 Toll-Free: {settings?.support_phone || '1800-120-4545'} • Email:{' '}
            {settings?.support_email || 'care@kora.in'}
          </p>
        </div>
        <Link
          to="/orders"
          className="px-6 py-3 bg-white text-[#5546FF] hover:bg-[#FF9F43] hover:text-white font-bold text-sm rounded-full shrink-0 transition shadow-md"
        >
          Manage Orders
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-6 space-y-3">
          <Package className="w-6 h-6 text-[#5546FF]" />
          <h2 className="font-bold text-base">Track Shipment</h2>
          <p className="text-xs text-neutral-500 dark:text-slate-400">
            Enter your Order Number (e.g. BK-202612-10014) to inspect real-time courier updates.
          </p>
          <div className="flex gap-2 pt-1">
            <input
              type="text"
              value={orderLookup}
              onChange={(e) => setOrderLookup(e.target.value)}
              placeholder="BK-202612-..."
              className="flex-1 border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3 py-2 text-xs"
            />
            <Link
              to={orderLookup.trim() ? `/orders/${orderLookup.trim()}` : '/orders'}
              className="px-4 py-2 bg-[#5546FF] text-white rounded-xl text-xs font-bold transition"
            >
              Track
            </Link>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-6 space-y-2.5">
          <Truck className="w-6 h-6 text-[#10B981]" />
          <h2 className="font-bold text-base">Shipping Rates (INR)</h2>
          <ul className="text-xs text-neutral-600 dark:text-slate-300 space-y-1.5">
            <li>
              • Above {formatINR(settings?.free_delivery_threshold ?? 499)}:{' '}
              <strong className="text-[#10B981]">Free Standard Delivery</strong>
            </li>
            <li>• Standard (3-4 days): {formatINR(settings?.standard_delivery_charge ?? 49)}</li>
            <li>• Express Next-Day: {formatINR(settings?.express_delivery_charge ?? 99)}</li>
            <li>• Same-Day Courier: {formatINR(settings?.same_day_delivery_charge ?? 149)}</li>
          </ul>
        </div>

        <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-2xl p-6 space-y-2.5">
          <RotateCcw className="w-6 h-6 text-[#FF647C]" />
          <h2 className="font-bold text-base">Returns &amp; Refunds</h2>
          <p className="text-xs text-neutral-600 dark:text-slate-300 leading-relaxed">
            7-day doorstep replacement or refund across Electronics, Fashion, Home &amp; Sports
            items. Verified refunds settle in 3-5 business days.
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-3xl p-7 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-3">
          <h2 className="font-editorial text-2xl font-bold flex items-center gap-2.5">
            <Headphones className="w-5 h-5 text-[#5546FF]" /> Contact Concierge
          </h2>
          <p className="text-xs text-neutral-500 dark:text-slate-400 leading-relaxed">
            Questions about GST billing, bulk orders, warranty claims, or return pickups? Send us a
            message directly.
          </p>
          <div className="space-y-2 text-xs text-neutral-700 dark:text-slate-300 pt-2">
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#5546FF]" /> {settings?.support_phone || '1800-120-4545'}
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#8B5CF6]" /> {settings?.support_email || 'care@kora.in'}
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#10B981]" /> 100% Buyer Protection
            </div>
          </div>
        </div>

        {ticketSent ? (
          <div className="bg-[#10B981]/10 border border-[#10B981]/25 rounded-2xl p-6 text-center flex flex-col justify-center">
            <div className="font-bold text-[#10B981]">Request Received</div>
            <p className="text-xs text-neutral-600 dark:text-slate-300 mt-1">
              Our care team will respond within 4 business hours.
            </p>
            <button
              type="button"
              onClick={() => setTicketSent(false)}
              className="mt-3 text-xs underline text-[#5546FF]"
            >
              Send another inquiry
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setTicketSent(true);
              showToast('Support request submitted!');
            }}
            className="space-y-3 text-sm"
          >
            <input
              required
              placeholder="Your Name"
              className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3.5 py-2.5"
            />
            <input
              type="email"
              required
              placeholder="Your Email"
              className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3.5 py-2.5"
            />
            <textarea
              required
              rows={3}
              placeholder="How can we help?"
              className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl px-3.5 py-2.5"
            />
            <button
              type="submit"
              className="px-6 py-2.5 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] text-white rounded-full text-xs font-bold transition shadow-sm"
            >
              Submit Inquiry
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
