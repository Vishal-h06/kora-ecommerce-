import { Router, Response } from 'express';
import crypto from 'crypto';
import {
  computeAvailability,
  db,
  getWebsiteSettings,
} from '../db.js';
import { config, isRazorpayConfigured } from '../config.js';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth.js';
import { calculateCouponDiscount } from './cart.js';

const router = Router();

export function hydrateOrders(orderRows: Array<Record<string, unknown>>) {
  if (orderRows.length === 0) return [];
  const ids = orderRows.map((o) => Number(o.id));
  const placeholders = ids.map(() => '?').join(',');

  const items = db
    .prepare(`SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`)
    .all(...ids) as Array<Record<string, unknown>>;
  const history = db
    .prepare(
      `SELECT * FROM order_status_history WHERE order_id IN (${placeholders}) ORDER BY created_at ASC, id ASC`
    )
    .all(...ids) as Array<Record<string, unknown>>;

  const itemMap = new Map<number, Array<Record<string, unknown>>>();
  for (const item of items) {
    const oid = Number(item.order_id);
    if (!itemMap.has(oid)) itemMap.set(oid, []);
    itemMap.get(oid)!.push(item);
  }

  const historyMap = new Map<number, Array<Record<string, unknown>>>();
  for (const h of history) {
    const oid = Number(h.order_id);
    if (!historyMap.has(oid)) historyMap.set(oid, []);
    historyMap.get(oid)!.push(h);
  }

  return orderRows.map((o) => ({
    ...o,
    id: Number(o.id),
    user_id: Number(o.user_id),
    subtotal: Number(o.subtotal),
    discount_amount: Number(o.discount_amount),
    delivery_charge: Number(o.delivery_charge),
    gst_amount: Number(o.gst_amount),
    total_amount: Number(o.total_amount),
    shipping_address: JSON.parse(String(o.shipping_address_json)),
    items: itemMap.get(Number(o.id)) || [],
    status_history: historyMap.get(Number(o.id)) || [],
  }));
}

function computeOrderAmounts(
  userId: number,
  deliveryOption: 'standard' | 'express' | 'same_day',
  couponCode?: string | null
) {
  const cartRows = db
    .prepare(
      `SELECT ci.quantity, p.*
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.user_id = ? AND ci.saved_for_later = 0`
    )
    .all(userId) as Array<Record<string, unknown>>;

  if (cartRows.length === 0) {
    throw new Error('Your shopping cart is empty.');
  }

  for (const row of cartRows) {
    const qty = Number(row.quantity);
    const stock = Number(row.stock_quantity);
    if (row.availability_status === 'discontinued' || stock <= 0) {
      throw new Error(`${row.name} is currently out of stock.`);
    }
    if (qty > stock) {
      throw new Error(`Only ${stock} unit(s) of ${row.name} left in stock.`);
    }
  }

  const subtotal = cartRows.reduce(
    (sum, r) => sum + Number(r.selling_price) * Number(r.quantity),
    0
  );

  const couponRes = calculateCouponDiscount(couponCode, subtotal);
  if (!couponRes.valid) {
    throw new Error(couponRes.message || 'Invalid coupon.');
  }

  const settings = getWebsiteSettings();
  let deliveryCharge = 0;
  if (deliveryOption === 'express') {
    deliveryCharge = settings.express_delivery_charge;
  } else if (deliveryOption === 'same_day') {
    deliveryCharge = settings.same_day_delivery_charge;
  } else {
    deliveryCharge =
      subtotal >= settings.free_delivery_threshold ? 0 : settings.standard_delivery_charge;
  }

  const discountedSubtotal = Math.max(0, subtotal - couponRes.discountAmount);
  const gstAmount = Math.round(
    (discountedSubtotal * settings.gst_percentage) / (100 + settings.gst_percentage)
  );
  const totalAmount = discountedSubtotal + deliveryCharge;

  return {
    cartRows,
    subtotal,
    discountAmount: couponRes.discountAmount,
    couponCode: couponRes.couponCode,
    deliveryCharge,
    gstAmount,
    totalAmount,
  };
}

router.get('/payment-config', (_req, res: Response) => {
  res.json({
    razorpayConfigured: isRazorpayConfigured,
    razorpayKeyId: isRazorpayConfigured ? config.razorpayKeyId : null,
  });
});

router.post('/razorpay-create', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  if (!isRazorpayConfigured) {
    res.status(400).json({
      error:
        'Razorpay credentials are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env to enable online payments.',
      requiresGatewayConfig: true,
    });
    return;
  }

  try {
    const { deliveryOption = 'standard', couponCode } = req.body as {
      deliveryOption?: 'standard' | 'express' | 'same_day';
      couponCode?: string;
    };
    const calc = computeOrderAmounts(req.user!.userId, deliveryOption, couponCode);
    const amountPaise = Math.round(calc.totalAmount * 100);

    const authHeader = Buffer.from(
      `${config.razorpayKeyId}:${config.razorpayKeySecret}`
    ).toString('base64');

    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: `rcpt_${Date.now()}_${req.user!.userId}`,
      }),
    });

    const data = (await rzpRes.json()) as Record<string, unknown>;
    if (!rzpRes.ok) {
      res.status(400).json({ error: 'Unable to initiate Razorpay order.', details: data });
      return;
    }

    res.json({
      razorpayOrderId: data.id,
      amountPaise,
      keyId: config.razorpayKeyId,
      currency: 'INR',
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Checkout error.' });
  }
});

router.post('/', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const {
    shippingAddress,
    deliveryOption = 'standard',
    couponCode,
    paymentMethod,
    razorpayPayment,
  } = req.body as {
    shippingAddress?: {
      full_name: string;
      phone: string;
      pincode: string;
      address_line1: string;
      address_line2?: string;
      landmark?: string;
      city: string;
      state: string;
    };
    deliveryOption?: 'standard' | 'express' | 'same_day';
    couponCode?: string;
    paymentMethod?: 'UPI' | 'Credit Card' | 'Debit Card' | 'Cash on Delivery' | 'Net Banking';
    razorpayPayment?: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    };
  };

  if (
    !shippingAddress ||
    !shippingAddress.full_name ||
    !shippingAddress.phone ||
    !shippingAddress.pincode ||
    !shippingAddress.address_line1 ||
    !shippingAddress.city ||
    !shippingAddress.state
  ) {
    res.status(400).json({ error: 'Complete shipping address is required.' });
    return;
  }

  const validMethods = ['UPI', 'Credit Card', 'Debit Card', 'Cash on Delivery', 'Net Banking'];
  if (!paymentMethod || !validMethods.includes(paymentMethod)) {
    res.status(400).json({ error: 'Please select a valid payment method.' });
    return;
  }

  // Strictly enforce real payment verification for online methods
  let paymentStatus: 'Pending' | 'Paid' = 'Pending';
  let paymentReference: string | null = null;

  if (paymentMethod !== 'Cash on Delivery') {
    if (!isRazorpayConfigured) {
      res.status(400).json({
        error:
          'Online payment gateway credentials are not configured on the server. Payment cannot be confirmed without verified gateway credentials. Please choose Cash on Delivery or configure Razorpay keys in .env.',
        requiresGatewayConfig: true,
      });
      return;
    }

    if (
      !razorpayPayment?.razorpay_order_id ||
      !razorpayPayment?.razorpay_payment_id ||
      !razorpayPayment?.razorpay_signature
    ) {
      res.status(400).json({
        error: 'Payment verification failed: missing Razorpay transaction signature.',
      });
      return;
    }

    const expectedSig = crypto
      .createHmac('sha256', config.razorpayKeySecret)
      .update(`${razorpayPayment.razorpay_order_id}|${razorpayPayment.razorpay_payment_id}`)
      .digest('hex');

    if (expectedSig !== razorpayPayment.razorpay_signature) {
      res.status(400).json({ error: 'Payment signature verification failed.' });
      return;
    }

    paymentStatus = 'Paid';
    paymentReference = razorpayPayment.razorpay_payment_id;
  }

  const user = db
    .prepare('SELECT id, name, email, phone FROM users WHERE id = ?')
    .get(req.user!.userId) as { id: number; name: string; email: string; phone: string };

  try {
    db.exec('BEGIN IMMEDIATE');

    const calc = computeOrderAmounts(req.user!.userId, deliveryOption, couponCode);
    const now = new Date();
    const deliveryOffsetDays =
      deliveryOption === 'same_day' ? 0 : deliveryOption === 'express' ? 1 : 3;
    const expectedDate = new Date(
      now.getTime() + deliveryOffsetDays * 24 * 60 * 60 * 1000
    ).toISOString();

    const orderNumber = `BK-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${Math.floor(100000 + Math.random() * 900000)}`;
    const trackingId = `TRK${Date.now().toString().slice(-8)}${Math.floor(10 + Math.random() * 89)}`;

    const orderStatus = paymentStatus === 'Paid' ? 'Confirmed' : 'Confirmed';

    const insertOrder = db
      .prepare(
        `INSERT INTO orders (
          order_number, user_id, customer_name, customer_email, customer_phone,
          shipping_address_json, delivery_option, subtotal, discount_amount, coupon_code,
          delivery_charge, gst_amount, total_amount, payment_method, payment_status,
          payment_reference, tracking_id, carrier_name, order_status, expected_delivery_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        orderNumber,
        user.id,
        shippingAddress.full_name,
        user.email,
        shippingAddress.phone,
        JSON.stringify({
          ...shippingAddress,
          address_line2: shippingAddress.address_line2 || '',
          landmark: shippingAddress.landmark || '',
        }),
        deliveryOption,
        calc.subtotal,
        calc.discountAmount,
        calc.couponCode,
        calc.deliveryCharge,
        calc.gstAmount,
        calc.totalAmount,
        paymentMethod,
        paymentStatus,
        paymentReference,
        trackingId,
        'BazaarKart Express Logistics',
        orderStatus,
        expectedDate
      );

    const orderId = Number(insertOrder.lastInsertRowid);

    for (const item of calc.cartRows) {
      const pid = Number(item.id);
      const qty = Number(item.quantity);
      const prevStock = Number(item.stock_quantity);
      const newStock = prevStock - qty;
      const newAvail = computeAvailability(
        newStock,
        Number(item.low_stock_threshold || 10),
        item.availability_status === 'discontinued'
      );

      const primaryImg = db
        .prepare(
          'SELECT image_url FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC LIMIT 1'
        )
        .get(pid) as { image_url: string } | undefined;

      db.prepare(
        `INSERT INTO order_items (
          order_id, product_id, product_name, product_sku, product_image, brand,
          quantity, unit_price, original_price, total_price
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        orderId,
        pid,
        String(item.name),
        String(item.sku),
        primaryImg?.image_url || '',
        String(item.brand),
        qty,
        Number(item.selling_price),
        Number(item.original_price),
        Number(item.selling_price) * qty
      );

      db.prepare(
        "UPDATE products SET stock_quantity = ?, sold_quantity = sold_quantity + ?, availability_status = ?, updated_at = datetime('now') WHERE id = ?"
      ).run(newStock, qty, newAvail, pid);

      db.prepare(
        `INSERT INTO inventory_movements (
          product_id, product_name, sku, change_type, quantity_change,
          previous_stock, new_stock, reference, note, created_by
        ) VALUES (?, ?, ?, 'sale', ?, ?, ?, ?, ?, ?)`
      ).run(
        pid,
        String(item.name),
        String(item.sku),
        -qty,
        prevStock,
        newStock,
        orderNumber,
        `Order ${orderNumber} (${qty} units sold)`,
        user.email
      );
    }

    if (calc.couponCode) {
      db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE code = ?').run(
        calc.couponCode
      );
    }

    db.prepare(
      'INSERT INTO order_status_history (order_id, status, note, location) VALUES (?, ?, ?, ?)'
    ).run(
      orderId,
      'Pending',
      'Order received by BazaarKart.in',
      'BazaarKart Digital Order Gateway'
    );
    db.prepare(
      'INSERT INTO order_status_history (order_id, status, note, location) VALUES (?, ?, ?, ?)'
    ).run(
      orderId,
      'Confirmed',
      paymentMethod === 'Cash on Delivery'
        ? 'Order confirmed (Cash on Delivery). Preparing for dispatch.'
        : `Payment verified (${paymentReference}). Order confirmed for dispatch.`,
      'Mumbai Fulfillment Center, MH'
    );

    db.prepare('DELETE FROM cart_items WHERE user_id = ? AND saved_for_later = 0').run(
      user.id
    );

    db.prepare(
      'INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, ?, ?)'
    ).run(
      user.id,
      `Order ${orderNumber} Confirmed`,
      `Your order of ₹${calc.totalAmount.toLocaleString('en-IN')} has been confirmed. Tracking ID: ${trackingId}`,
      'order',
      `/orders/${orderNumber}`
    );

    db.exec('COMMIT');

    const createdRow = db
      .prepare('SELECT * FROM orders WHERE id = ?')
      .get(orderId) as Record<string, unknown>;
    const [order] = hydrateOrders([createdRow]);
    res.status(201).json({ order });
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore if not in tx
    }
    res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to place order.' });
  }
});

router.get('/', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const rows = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY order_date DESC, id DESC')
    .all(req.user!.userId) as Array<Record<string, unknown>>;
  res.json({ orders: hydrateOrders(rows) });
});

router.get('/:orderNumber', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const param = String(req.params.orderNumber);
  const row = db
    .prepare('SELECT * FROM orders WHERE order_number = ? OR CAST(id AS TEXT) = ?')
    .get(param, param) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  if (Number(row.user_id) !== req.user!.userId && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }

  const [order] = hydrateOrders([row]);
  res.json({ order });
});

router.post('/:id/cancel', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const oid = Number(req.params.id);
  const { reason } = req.body as { reason?: string };

  const orderRow = db
    .prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?')
    .get(oid, req.user!.userId) as Record<string, unknown> | undefined;

  if (!orderRow) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  const cancellable = ['Pending', 'Confirmed', 'Processing', 'Packed'];
  if (!cancellable.includes(String(orderRow.order_status))) {
    res.status(400).json({
      error: `Order cannot be cancelled once it is ${orderRow.order_status}. You may request a return after delivery.`,
    });
    return;
  }

  db.exec('BEGIN IMMEDIATE');
  try {
    const items = db
      .prepare('SELECT * FROM order_items WHERE order_id = ?')
      .all(oid) as Array<Record<string, unknown>>;

    for (const item of items) {
      const pid = Number(item.product_id);
      const qty = Number(item.quantity);
      const prod = db
        .prepare('SELECT stock_quantity, low_stock_threshold, availability_status, name, sku FROM products WHERE id = ?')
        .get(pid) as Record<string, unknown> | undefined;

      if (prod) {
        const prevStock = Number(prod.stock_quantity);
        const newStock = prevStock + qty;
        const newAvail = computeAvailability(
          newStock,
          Number(prod.low_stock_threshold || 10),
          prod.availability_status === 'discontinued'
        );
        db.prepare(
          "UPDATE products SET stock_quantity = ?, sold_quantity = MAX(0, sold_quantity - ?), availability_status = ?, updated_at = datetime('now') WHERE id = ?"
        ).run(newStock, qty, newAvail, pid);

        db.prepare(
          `INSERT INTO inventory_movements (
            product_id, product_name, sku, change_type, quantity_change,
            previous_stock, new_stock, reference, note, created_by
          ) VALUES (?, ?, ?, 'released', ?, ?, ?, ?, ?, ?)`
        ).run(
          pid,
          String(prod.name),
          String(prod.sku),
          qty,
          prevStock,
          newStock,
          String(orderRow.order_number),
          `Order cancelled by customer`,
          req.user!.email
        );
      }
    }

    const nextPayStatus =
      orderRow.payment_status === 'Paid' ? 'Refunded' : String(orderRow.payment_status);

    db.prepare(
      'UPDATE orders SET order_status = ?, payment_status = ?, cancellation_reason = ? WHERE id = ?'
    ).run('Cancelled', nextPayStatus, reason || 'Cancelled by customer', oid);

    db.prepare(
      'INSERT INTO order_status_history (order_id, status, note, location) VALUES (?, ?, ?, ?)'
    ).run(
      oid,
      'Cancelled',
      reason || 'Cancelled by customer before dispatch',
      'Customer Portal'
    );

    db.exec('COMMIT');

    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(oid) as Record<
      string,
      unknown
    >;
    const [order] = hydrateOrders([updated]);
    res.json({ order });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: 'Failed to cancel order.' });
  }
});

router.post('/:id/return', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const oid = Number(req.params.id);
  const { reason } = req.body as { reason?: string };

  const orderRow = db
    .prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?')
    .get(oid, req.user!.userId) as Record<string, unknown> | undefined;

  if (!orderRow) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  if (orderRow.order_status !== 'Delivered') {
    res.status(400).json({ error: 'Only delivered orders are eligible for return requests.' });
    return;
  }

  db.prepare('UPDATE orders SET order_status = ?, return_reason = ? WHERE id = ?').run(
    'Returned',
    reason || 'Return requested by customer',
    oid
  );
  db.prepare(
    'INSERT INTO order_status_history (order_id, status, note, location) VALUES (?, ?, ?, ?)'
  ).run(
    oid,
    'Returned',
    reason || 'Return pickup scheduled by customer',
    'Customer Portal'
  );

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(oid) as Record<
    string,
    unknown
  >;
  const [order] = hydrateOrders([updated]);
  res.json({ order });
});

export default router;
