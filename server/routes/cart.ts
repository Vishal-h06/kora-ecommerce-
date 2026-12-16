import { Router, Response } from 'express';
import { db, getWebsiteSettings } from '../db.js';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth.js';
import { hydrateProducts } from './products.js';

const router = Router();

export function calculateCouponDiscount(
  code: string | undefined | null,
  subtotal: number
): {
  valid: boolean;
  discountAmount: number;
  couponCode: string | null;
  message?: string;
} {
  if (!code || !code.trim()) {
    return { valid: true, discountAmount: 0, couponCode: null };
  }

  const coupon = db
    .prepare('SELECT * FROM coupons WHERE code = ? AND is_active = 1')
    .get(code.trim().toUpperCase()) as Record<string, unknown> | undefined;

  if (!coupon) {
    return {
      valid: false,
      discountAmount: 0,
      couponCode: null,
      message: 'Invalid or inactive coupon code.',
    };
  }

  const now = Date.now();
  if (new Date(String(coupon.valid_until)).getTime() < now) {
    return {
      valid: false,
      discountAmount: 0,
      couponCode: null,
      message: 'This coupon has expired.',
    };
  }
  if (Number(coupon.used_count) >= Number(coupon.usage_limit)) {
    return {
      valid: false,
      discountAmount: 0,
      couponCode: null,
      message: 'Coupon usage limit reached.',
    };
  }
  if (subtotal < Number(coupon.min_order_amount)) {
    return {
      valid: false,
      discountAmount: 0,
      couponCode: null,
      message: `Minimum order of ₹${Number(coupon.min_order_amount).toLocaleString('en-IN')} required for this coupon.`,
    };
  }

  let discount = 0;
  if (coupon.discount_type === 'percentage') {
    discount = Math.round((subtotal * Number(coupon.discount_value)) / 100);
    if (coupon.max_discount_amount) {
      discount = Math.min(discount, Number(coupon.max_discount_amount));
    }
  } else {
    discount = Math.round(Number(coupon.discount_value));
  }

  discount = Math.min(discount, subtotal);

  return {
    valid: true,
    discountAmount: discount,
    couponCode: String(coupon.code),
    message: `Coupon ${coupon.code} applied! You saved ₹${discount.toLocaleString('en-IN')}.`,
  };
}

function getCartResponse(userId: number, couponCode?: string) {
  const rows = db
    .prepare(
      `SELECT ci.id as cart_id, ci.quantity, ci.saved_for_later,
              p.*, c.name as category_name, c.slug as category_slug
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       JOIN categories c ON c.id = p.category_id
       WHERE ci.user_id = ?
       ORDER BY ci.updated_at DESC`
    )
    .all(userId) as Array<Record<string, unknown>>;

  const hydrated = hydrateProducts(rows);
  const items = rows.map((r, idx) => ({
    id: Number(r.cart_id),
    product_id: Number(r.id),
    quantity: Number(r.quantity),
    saved_for_later: Boolean(r.saved_for_later),
    product: hydrated[idx],
  }));

  const activeItems = items.filter((i) => !i.saved_for_later);
  const savedItems = items.filter((i) => i.saved_for_later);

  const mrpTotal = activeItems.reduce(
    (sum, item) => sum + item.product.original_price * item.quantity,
    0
  );
  const subtotal = activeItems.reduce(
    (sum, item) => sum + item.product.selling_price * item.quantity,
    0
  );
  const productSavings = mrpTotal - subtotal;

  const settings = getWebsiteSettings();
  const deliveryCharge =
    subtotal === 0 || subtotal >= settings.free_delivery_threshold
      ? 0
      : settings.standard_delivery_charge;

  const couponResult = calculateCouponDiscount(couponCode, subtotal);
  const discountedSubtotal = Math.max(0, subtotal - couponResult.discountAmount);
  // Prices in India are MRP/GST inclusive; show GST component breakdown transparently
  const gstIncluded = Math.round(
    (discountedSubtotal * settings.gst_percentage) / (100 + settings.gst_percentage)
  );
  const totalAmount = discountedSubtotal + deliveryCharge;

  return {
    items: activeItems,
    savedItems,
    summary: {
      itemCount: activeItems.reduce((s, i) => s + i.quantity, 0),
      mrpTotal,
      subtotal,
      productSavings,
      discountAmount: couponResult.discountAmount,
      couponCode: couponResult.couponCode,
      couponMessage: couponResult.message,
      couponValid: couponResult.valid,
      deliveryCharge,
      freeDeliveryThreshold: settings.free_delivery_threshold,
      gstIncluded,
      gstPercentage: settings.gst_percentage,
      totalAmount,
    },
  };
}

router.get('/', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const coupon = req.query.coupon ? String(req.query.coupon) : undefined;
  res.json(getCartResponse(req.user!.userId, coupon));
});

router.post('/', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { productId, quantity = 1 } = req.body as {
    productId?: number;
    quantity?: number;
  };
  const pid = Number(productId);
  const qty = Math.max(1, Math.round(Number(quantity) || 1));

  const product = db
    .prepare('SELECT id, name, stock_quantity, availability_status FROM products WHERE id = ?')
    .get(pid) as
    | { id: number; name: string; stock_quantity: number; availability_status: string }
    | undefined;

  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  if (product.availability_status === 'discontinued' || product.stock_quantity <= 0) {
    res.status(400).json({ error: `${product.name} is currently out of stock.` });
    return;
  }

  const existing = db
    .prepare('SELECT id, quantity, saved_for_later FROM cart_items WHERE user_id = ? AND product_id = ?')
    .get(req.user!.userId, pid) as
    | { id: number; quantity: number; saved_for_later: number }
    | undefined;

  const targetQty = existing && !existing.saved_for_later ? existing.quantity + qty : qty;

  if (targetQty > product.stock_quantity) {
    res.status(400).json({
      error: `Only ${product.stock_quantity} unit(s) of ${product.name} available in stock.`,
    });
    return;
  }

  db.prepare(
    `INSERT INTO cart_items (user_id, product_id, quantity, saved_for_later)
     VALUES (?, ?, ?, 0)
     ON CONFLICT(user_id, product_id) DO UPDATE SET
       quantity = ?,
       saved_for_later = 0,
       updated_at = datetime('now')`
  ).run(req.user!.userId, pid, targetQty, targetQty);

  res.json(getCartResponse(req.user!.userId));
});

router.put('/:productId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const pid = Number(req.params.productId);
  const { quantity, savedForLater } = req.body as {
    quantity?: number;
    savedForLater?: boolean;
  };

  const existing = db
    .prepare('SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?')
    .get(req.user!.userId, pid) as Record<string, unknown> | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Item not found in cart.' });
    return;
  }

  const product = db
    .prepare('SELECT id, name, stock_quantity FROM products WHERE id = ?')
    .get(pid) as { id: number; name: string; stock_quantity: number };

  let nextQty = Number(existing.quantity);
  if (quantity !== undefined) {
    nextQty = Math.round(Number(quantity));
    if (nextQty <= 0) {
      db.prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?').run(
        req.user!.userId,
        pid
      );
      res.json(getCartResponse(req.user!.userId));
      return;
    }
    if (nextQty > product.stock_quantity) {
      res.status(400).json({
        error: `Cannot exceed available stock (${product.stock_quantity} units available).`,
      });
      return;
    }
  }

  const nextSaved =
    savedForLater !== undefined ? (savedForLater ? 1 : 0) : Number(existing.saved_for_later);

  if (nextSaved === 0 && nextQty > product.stock_quantity) {
    res.status(400).json({
      error: `Only ${product.stock_quantity} unit(s) available in stock.`,
    });
    return;
  }

  db.prepare(
    "UPDATE cart_items SET quantity = ?, saved_for_later = ?, updated_at = datetime('now') WHERE user_id = ? AND product_id = ?"
  ).run(nextQty, nextSaved, req.user!.userId, pid);

  res.json(getCartResponse(req.user!.userId));
});

router.delete('/:productId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const pid = Number(req.params.productId);
  db.prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?').run(
    req.user!.userId,
    pid
  );
  res.json(getCartResponse(req.user!.userId));
});

router.post('/coupon/validate', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { code } = req.body as { code?: string };
  const cart = getCartResponse(req.user!.userId, code);
  if (!cart.summary.couponValid) {
    res.status(400).json({ error: cart.summary.couponMessage, ...cart });
    return;
  }
  res.json(cart);
});

router.get('/coupons/available', (_req, res: Response) => {
  const coupons = db
    .prepare(
      "SELECT code, description, discount_type, discount_value, min_order_amount, max_discount_amount, valid_until FROM coupons WHERE is_active = 1 AND datetime(valid_until) > datetime('now') ORDER BY min_order_amount ASC"
    )
    .all();
  res.json({ coupons });
});

export default router;
