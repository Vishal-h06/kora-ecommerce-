import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  computeAvailability,
  computeSellingPrice,
  db,
  getWebsiteSettings,
  slugify,
} from '../db.js';
import { config } from '../config.js';
import { AuthenticatedRequest, requireAdmin, requireAuth } from '../middleware/auth.js';
import { hydrateProducts } from './products.js';
import { hydrateOrders } from './orders.js';

const router = Router();
router.use(requireAuth, requireAdmin);

const productUploadDir = path.join(config.uploadsDir, 'products');
fs.mkdirSync(productUploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, productUploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const base = slugify(path.basename(file.originalname, ext)).slice(0, 32) || 'product';
    cb(null, `${base}-${Date.now()}-${Math.floor(Math.random() * 1000)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 8 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed.'));
  },
});

// Dashboard KPIs & Analytics
router.get('/dashboard', (_req: AuthenticatedRequest, res: Response) => {
  const kpis = db
    .prepare(
      `SELECT
        COALESCE(SUM(CASE WHEN order_status NOT IN ('Cancelled', 'Refunded') THEN total_amount ELSE 0 END), 0) as total_revenue,
        COUNT(*) as total_orders,
        SUM(CASE WHEN order_status IN ('Pending', 'Confirmed', 'Processing', 'Packed') THEN 1 ELSE 0 END) as pending_orders,
        SUM(CASE WHEN order_status = 'Delivered' THEN 1 ELSE 0 END) as delivered_orders,
        SUM(CASE WHEN order_status = 'Cancelled' THEN 1 ELSE 0 END) as cancelled_orders
       FROM orders`
    )
    .get() as Record<string, number>;

  const totalProducts = (
    db.prepare('SELECT COUNT(*) as cnt FROM products').get() as { cnt: number }
  ).cnt;
  const totalCustomers = (
    db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'customer'").get() as {
      cnt: number;
    }
  ).cnt;
  const lowStockCount = (
    db
      .prepare("SELECT COUNT(*) as cnt FROM products WHERE stock_quantity <= low_stock_threshold")
      .get() as { cnt: number }
  ).cnt;

  // Monthly / Daily sales (last 14 days)
  const dailySales = db
    .prepare(
      `SELECT substr(order_date, 1, 10) as date,
              COUNT(*) as orders,
              COALESCE(SUM(CASE WHEN order_status NOT IN ('Cancelled', 'Refunded') THEN total_amount ELSE 0 END), 0) as revenue
       FROM orders
       GROUP BY substr(order_date, 1, 10)
       ORDER BY date DESC
       LIMIT 14`
    )
    .all()
    .reverse();

  // Category revenue breakdown
  const categoryBreakdown = db
    .prepare(
      `SELECT c.name as category, COALESCE(SUM(oi.total_price), 0) as revenue, COALESCE(SUM(oi.quantity), 0) as units
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       LEFT JOIN order_items oi ON oi.product_id = p.id
       GROUP BY c.id
       ORDER BY revenue DESC`
    )
    .all();

  const topSellingRows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ORDER BY p.sold_quantity DESC, p.average_rating DESC
       LIMIT 6`
    )
    .all() as Array<Record<string, unknown>>;

  const recentOrderRows = db
    .prepare('SELECT * FROM orders ORDER BY order_date DESC, id DESC LIMIT 6')
    .all() as Array<Record<string, unknown>>;

  const recentCustomers = db
    .prepare(
      "SELECT id, name, email, phone, created_at FROM users WHERE role = 'customer' ORDER BY created_at DESC LIMIT 5"
    )
    .all();

  const inventoryAlerts = db
    .prepare(
      `SELECT p.id, p.sku, p.name, p.stock_quantity, p.low_stock_threshold, p.availability_status, c.name as category_name
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.stock_quantity <= p.low_stock_threshold
       ORDER BY p.stock_quantity ASC
       LIMIT 10`
    )
    .all();

  res.json({
    kpis: {
      totalRevenue: Number(kpis.total_revenue || 0),
      totalOrders: Number(kpis.total_orders || 0),
      totalProducts,
      totalCustomers,
      pendingOrders: Number(kpis.pending_orders || 0),
      deliveredOrders: Number(kpis.delivered_orders || 0),
      lowStockProducts: lowStockCount,
      cancelledOrders: Number(kpis.cancelled_orders || 0),
    },
    dailySales,
    categoryBreakdown,
    topSellingProducts: hydrateProducts(topSellingRows),
    recentOrders: hydrateOrders(recentOrderRows),
    recentCustomers,
    inventoryAlerts,
  });
});

// Upload multiple product images
router.post('/upload', upload.array('images', 8), (req: AuthenticatedRequest, res: Response) => {
  const files = (req.files as Express.Multer.File[]) || [];
  const urls = files.map((f) => `/uploads/products/${f.filename}`);
  res.json({ urls });
});

// Create product
router.post('/products', (req: AuthenticatedRequest, res: Response) => {
  const body = req.body as Record<string, unknown>;
  const name = String(body.name || '').trim();
  const brand = String(body.brand || '').trim();
  const sku = String(body.sku || `BK-${Date.now().toString().slice(-6)}`).trim().toUpperCase();
  const categoryId = Number(body.category_id);
  const originalPrice = Number(body.original_price);
  const discountPercentage = Math.min(95, Math.max(0, Number(body.discount_percentage || 0)));
  const sellingPrice = body.selling_price
    ? Number(body.selling_price)
    : computeSellingPrice(originalPrice, discountPercentage);
  const stockQuantity = Math.max(0, Math.round(Number(body.stock_quantity || 0)));
  const lowStockThreshold = Math.max(1, Math.round(Number(body.low_stock_threshold || 10)));

  if (!name || !brand || !categoryId || !originalPrice || originalPrice <= 0) {
    res.status(400).json({ error: 'Product name, brand, category, and valid MRP are required.' });
    return;
  }

  const baseSlug = slugify(name) || `product-${Date.now()}`;
  let slug = baseSlug;
  let counter = 1;
  while (db.prepare('SELECT id FROM products WHERE slug = ?').get(slug)) {
    slug = `${baseSlug}-${counter++}`;
  }

  const avail =
    body.availability_status === 'discontinued'
      ? 'discontinued'
      : computeAvailability(stockQuantity, lowStockThreshold);

  const result = db
    .prepare(
      `INSERT INTO products (
        sku, name, slug, description, brand, category_id, subcategory,
        original_price, discount_percentage, selling_price, stock_quantity,
        low_stock_threshold, availability_status, is_featured, is_best_seller,
        is_todays_deal, is_trending, is_flash_sale, flash_sale_ends_at,
        seller_name, delivery_days, return_policy, warranty_info, specifications_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      sku,
      name,
      slug,
      String(body.description || `${brand} ${name}`).trim(),
      brand,
      categoryId,
      String(body.subcategory || '').trim(),
      originalPrice,
      discountPercentage,
      sellingPrice,
      stockQuantity,
      lowStockThreshold,
      avail,
      body.is_featured ? 1 : 0,
      body.is_best_seller ? 1 : 0,
      body.is_todays_deal ? 1 : 0,
      body.is_trending ? 1 : 0,
      body.is_flash_sale ? 1 : 0,
      body.flash_sale_ends_at ? String(body.flash_sale_ends_at) : null,
      String(body.seller_name || 'BazaarKart Retail India Pvt Ltd'),
      Number(body.delivery_days || 2),
      String(body.return_policy || '7 Days Replacement & Return Policy'),
      String(body.warranty_info || '1 Year Manufacturer Warranty'),
      JSON.stringify(body.specifications || {})
    );

  const productId = Number(result.lastInsertRowid);
  const images = Array.isArray(body.images) ? (body.images as string[]) : [];
  images.forEach((url, idx) => {
    if (url && url.trim()) {
      db.prepare(
        'INSERT INTO product_images (product_id, image_url, is_primary, sort_order) VALUES (?, ?, ?, ?)'
      ).run(productId, url.trim(), idx === 0 ? 1 : 0, idx);
    }
  });

  if (stockQuantity > 0) {
    db.prepare(
      `INSERT INTO inventory_movements (
        product_id, product_name, sku, change_type, quantity_change,
        previous_stock, new_stock, reference, note, created_by
      ) VALUES (?, ?, ?, 'restock', ?, 0, ?, ?, 'Initial stock on product creation', ?)`
    ).run(productId, name, sku, stockQuantity, stockQuantity, sku, req.user!.email);
  }

  const row = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?`
    )
    .get(productId) as Record<string, unknown>;
  const [product] = hydrateProducts([row]);
  res.status(201).json({ product });
});

// Update product
router.put('/products/:id', (req: AuthenticatedRequest, res: Response) => {
  const pid = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(pid) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const originalPrice = Number(body.original_price ?? existing.original_price);
  const discountPercentage = Math.min(
    95,
    Math.max(0, Number(body.discount_percentage ?? existing.discount_percentage))
  );
  const sellingPrice =
    body.selling_price !== undefined
      ? Number(body.selling_price)
      : computeSellingPrice(originalPrice, discountPercentage);

  const prevStock = Number(existing.stock_quantity);
  const nextStock =
    body.stock_quantity !== undefined ? Math.max(0, Math.round(Number(body.stock_quantity))) : prevStock;
  const lowThreshold = Number(body.low_stock_threshold ?? existing.low_stock_threshold);
  const discontinued =
    body.availability_status !== undefined
      ? body.availability_status === 'discontinued'
      : existing.availability_status === 'discontinued';
  const avail = computeAvailability(nextStock, lowThreshold, discontinued);

  db.prepare(
    `UPDATE products SET
      sku = ?, name = ?, description = ?, brand = ?, category_id = ?, subcategory = ?,
      original_price = ?, discount_percentage = ?, selling_price = ?, stock_quantity = ?,
      low_stock_threshold = ?, availability_status = ?, is_featured = ?, is_best_seller = ?,
      is_todays_deal = ?, is_trending = ?, is_flash_sale = ?, flash_sale_ends_at = ?,
      seller_name = ?, delivery_days = ?, return_policy = ?, warranty_info = ?,
      specifications_json = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    String(body.sku ?? existing.sku).toUpperCase(),
    String(body.name ?? existing.name),
    String(body.description ?? existing.description),
    String(body.brand ?? existing.brand),
    Number(body.category_id ?? existing.category_id),
    String(body.subcategory ?? existing.subcategory),
    originalPrice,
    discountPercentage,
    sellingPrice,
    nextStock,
    lowThreshold,
    avail,
    body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : Number(existing.is_featured),
    body.is_best_seller !== undefined ? (body.is_best_seller ? 1 : 0) : Number(existing.is_best_seller),
    body.is_todays_deal !== undefined ? (body.is_todays_deal ? 1 : 0) : Number(existing.is_todays_deal),
    body.is_trending !== undefined ? (body.is_trending ? 1 : 0) : Number(existing.is_trending),
    body.is_flash_sale !== undefined ? (body.is_flash_sale ? 1 : 0) : Number(existing.is_flash_sale),
    body.flash_sale_ends_at !== undefined
      ? (body.flash_sale_ends_at ? String(body.flash_sale_ends_at) : null)
      : (existing.flash_sale_ends_at ? String(existing.flash_sale_ends_at) : null),
    String(body.seller_name ?? existing.seller_name),
    Number(body.delivery_days ?? existing.delivery_days),
    String(body.return_policy ?? existing.return_policy),
    String(body.warranty_info ?? existing.warranty_info),
    body.specifications !== undefined
      ? JSON.stringify(body.specifications)
      : String(existing.specifications_json),
    pid
  );

  if (Array.isArray(body.images)) {
    db.prepare('DELETE FROM product_images WHERE product_id = ?').run(pid);
    (body.images as string[]).forEach((url, idx) => {
      if (url && url.trim()) {
        db.prepare(
          'INSERT INTO product_images (product_id, image_url, is_primary, sort_order) VALUES (?, ?, ?, ?)'
        ).run(pid, url.trim(), idx === 0 ? 1 : 0, idx);
      }
    });
  }

  if (nextStock !== prevStock) {
    db.prepare(
      `INSERT INTO inventory_movements (
        product_id, product_name, sku, change_type, quantity_change,
        previous_stock, new_stock, reference, note, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Admin product update', ?)`
    ).run(
      pid,
      String(body.name ?? existing.name),
      String(body.sku ?? existing.sku),
      nextStock > prevStock ? 'restock' : 'adjustment',
      nextStock - prevStock,
      prevStock,
      nextStock,
      String(body.sku ?? existing.sku),
      req.user!.email
    );
  }

  const row = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?`
    )
    .get(pid) as Record<string, unknown>;
  const [product] = hydrateProducts([row]);
  res.json({ product });
});

// Delete product
router.delete('/products/:id', (req: AuthenticatedRequest, res: Response) => {
  const pid = Number(req.params.id);
  const orderRefs = (
    db.prepare('SELECT COUNT(*) as cnt FROM order_items WHERE product_id = ?').get(pid) as {
      cnt: number;
    }
  ).cnt;

  if (orderRefs > 0) {
    // Discontinue if referenced by historical orders so invoices remain intact
    db.prepare(
      "UPDATE products SET availability_status = 'discontinued', stock_quantity = 0, updated_at = datetime('now') WHERE id = ?"
    ).run(pid);
    res.json({
      ok: true,
      discontinued: true,
      message: 'Product has historical orders, so it was archived/discontinued instead of hard-deleted.',
    });
    return;
  }

  const del = db.prepare('DELETE FROM products WHERE id = ?').run(pid);
  if (del.changes === 0) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ ok: true });
});

// Export products JSON
router.get('/products/export', (_req: AuthenticatedRequest, res: Response) => {
  const rows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p JOIN categories c ON c.id = p.category_id ORDER BY p.id ASC`
    )
    .all() as Array<Record<string, unknown>>;
  res.json({ products: hydrateProducts(rows), exportedAt: new Date().toISOString() });
});

// Import products JSON
router.post('/products/import', (req: AuthenticatedRequest, res: Response) => {
  const { products } = req.body as { products?: Array<Record<string, unknown>> };
  if (!Array.isArray(products) || products.length === 0) {
    res.status(400).json({ error: 'Provide a non-empty array of products to import.' });
    return;
  }

  let imported = 0;
  for (const item of products) {
    const name = String(item.name || '').trim();
    const brand = String(item.brand || 'Generic').trim();
    const originalPrice = Number(item.original_price || item.selling_price || 999);
    const discount = Number(item.discount_percentage || 0);
    const sellingPrice = Number(item.selling_price || computeSellingPrice(originalPrice, discount));
    const stock = Math.max(0, Math.round(Number(item.stock_quantity || 20)));
    if (!name) continue;

    let catId = Number(item.category_id || 1);
    if (item.category_name) {
      const cat = db
        .prepare('SELECT id FROM categories WHERE name = ? OR slug = ?')
        .get(String(item.category_name), slugify(String(item.category_name))) as
        | { id: number }
        | undefined;
      if (cat) catId = cat.id;
    }

    const sku = String(item.sku || `IMP-${Date.now()}-${imported}`).toUpperCase();
    const slug = `${slugify(name)}-${Date.now().toString().slice(-4)}-${imported}`;
    const existingSku = db.prepare('SELECT id FROM products WHERE sku = ?').get(sku);
    if (existingSku) continue;

    const r = db
      .prepare(
        `INSERT INTO products (
          sku, name, slug, description, brand, category_id, subcategory,
          original_price, discount_percentage, selling_price, stock_quantity,
          availability_status, specifications_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        sku,
        name,
        slug,
        String(item.description || name),
        brand,
        catId,
        String(item.subcategory || ''),
        originalPrice,
        discount,
        sellingPrice,
        stock,
        computeAvailability(stock, 10),
        JSON.stringify(item.specifications || {})
      );

    const pid = Number(r.lastInsertRowid);
    const imgs = Array.isArray(item.images) ? item.images : [];
    imgs.forEach((img: unknown, idx: number) => {
      const url = typeof img === 'string' ? img : (img as { image_url?: string })?.image_url;
      if (url) {
        db.prepare(
          'INSERT INTO product_images (product_id, image_url, is_primary, sort_order) VALUES (?, ?, ?, ?)'
        ).run(pid, url, idx === 0 ? 1 : 0, idx);
      }
    });
    imported++;
  }

  res.json({ ok: true, importedCount: imported });
});

// Categories CRUD
router.post('/categories', (req: AuthenticatedRequest, res: Response) => {
  const { name, description = '', image_url = '', subcategories = [] } = req.body as {
    name?: string;
    description?: string;
    image_url?: string;
    subcategories?: string[];
  };
  if (!name || !name.trim()) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  const slug = slugify(name);
  const existing = db.prepare('SELECT id FROM categories WHERE slug = ? OR name = ?').get(slug, name.trim());
  if (existing) {
    res.status(409).json({ error: 'Category already exists.' });
    return;
  }
  const r = db
    .prepare(
      'INSERT INTO categories (name, slug, description, image_url, subcategories_json) VALUES (?, ?, ?, ?, ?)'
    )
    .run(name.trim(), slug, description, image_url, JSON.stringify(subcategories));

  const created = db
    .prepare('SELECT * FROM categories WHERE id = ?')
    .get(Number(r.lastInsertRowid)) as Record<string, unknown>;
  res.status(201).json({
    category: {
      ...created,
      subcategories: JSON.parse(String(created.subcategories_json || '[]')),
    },
  });
});

router.put('/categories/:id', (req: AuthenticatedRequest, res: Response) => {
  const cid = Number(req.params.id);
  const { name, description, image_url, subcategories } = req.body as {
    name?: string;
    description?: string;
    image_url?: string;
    subcategories?: string[];
  };
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(cid) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }
  const nextName = name?.trim() || String(existing.name);
  db.prepare(
    'UPDATE categories SET name = ?, slug = ?, description = ?, image_url = ?, subcategories_json = ? WHERE id = ?'
  ).run(
    nextName,
    slugify(nextName),
    description ?? String(existing.description),
    image_url ?? String(existing.image_url),
    subcategories !== undefined ? JSON.stringify(subcategories) : String(existing.subcategories_json),
    cid
  );
  const updated = db.prepare('SELECT * FROM categories WHERE id = ?').get(cid) as Record<
    string,
    unknown
  >;
  res.json({
    category: {
      ...updated,
      subcategories: JSON.parse(String(updated.subcategories_json || '[]')),
    },
  });
});

router.delete('/categories/:id', (req: AuthenticatedRequest, res: Response) => {
  const cid = Number(req.params.id);
  const cnt = (
    db.prepare('SELECT COUNT(*) as cnt FROM products WHERE category_id = ?').get(cid) as {
      cnt: number;
    }
  ).cnt;
  if (cnt > 0) {
    res.status(400).json({
      error: `Cannot delete category because ${cnt} products belong to it. Move or delete those products first.`,
    });
    return;
  }
  db.prepare('DELETE FROM categories WHERE id = ?').run(cid);
  res.json({ ok: true });
});

// Orders Management
router.get('/orders', (req: AuthenticatedRequest, res: Response) => {
  const { status, q } = req.query as { status?: string; q?: string };
  const where: string[] = [];
  const params: Array<string> = [];

  if (status && status !== 'all') {
    where.push('order_status = ?');
    params.push(status);
  }
  if (q && q.trim()) {
    const like = `%${q.trim()}%`;
    where.push(
      '(order_number LIKE ? OR tracking_id LIKE ? OR customer_name LIKE ? OR customer_email LIKE ?)'
    );
    params.push(like, like, like, like);
  }
  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM orders ${whereSql} ORDER BY order_date DESC, id DESC`)
    .all(...params) as Array<Record<string, unknown>>;
  res.json({ orders: hydrateOrders(rows) });
});

router.put('/orders/:id/status', (req: AuthenticatedRequest, res: Response) => {
  const oid = Number(req.params.id);
  const { status, note, location, paymentStatus } = req.body as {
    status?: string;
    note?: string;
    location?: string;
    paymentStatus?: string;
  };

  const validStatuses = [
    'Pending',
    'Confirmed',
    'Processing',
    'Packed',
    'Shipped',
    'Out for Delivery',
    'Delivered',
    'Cancelled',
    'Returned',
    'Refunded',
  ];
  if (!status || !validStatuses.includes(status)) {
    res.status(400).json({ error: 'Invalid order status.' });
    return;
  }

  const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(oid) as
    | Record<string, unknown>
    | undefined;
  if (!orderRow) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  let nextPayStatus = paymentStatus || String(orderRow.payment_status);
  if (status === 'Delivered' && orderRow.payment_method === 'Cash on Delivery') {
    nextPayStatus = 'Paid';
  }
  if (status === 'Refunded') {
    nextPayStatus = 'Refunded';
  }

  const deliveredAt =
    status === 'Delivered'
      ? new Date().toISOString()
      : orderRow.delivered_at
        ? String(orderRow.delivered_at)
        : null;

  db.prepare(
    'UPDATE orders SET order_status = ?, payment_status = ?, delivered_at = ? WHERE id = ?'
  ).run(status, nextPayStatus, deliveredAt, oid);

  db.prepare(
    'INSERT INTO order_status_history (order_id, status, note, location) VALUES (?, ?, ?, ?)'
  ).run(
    oid,
    status,
    note || `Order status updated to ${status}`,
    location || 'BazaarKart Logistics Hub'
  );

  // Restore stock if moved to Cancelled or Returned/Refunded from active status
  const inactive = ['Cancelled', 'Returned', 'Refunded'];
  if (inactive.includes(status) && !inactive.includes(String(orderRow.order_status))) {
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
        const prev = Number(prod.stock_quantity);
        const next = prev + qty;
        db.prepare(
          "UPDATE products SET stock_quantity = ?, sold_quantity = MAX(0, sold_quantity - ?), availability_status = ?, updated_at = datetime('now') WHERE id = ?"
        ).run(
          next,
          qty,
          computeAvailability(next, Number(prod.low_stock_threshold || 10), prod.availability_status === 'discontinued'),
          pid
        );
        db.prepare(
          `INSERT INTO inventory_movements (
            product_id, product_name, sku, change_type, quantity_change,
            previous_stock, new_stock, reference, note, created_by
          ) VALUES (?, ?, ?, 'return', ?, ?, ?, ?, ?, ?)`
        ).run(
          pid,
          String(prod.name),
          String(prod.sku),
          qty,
          prev,
          next,
          String(orderRow.order_number),
          `Stock restored on ${status}`,
          req.user!.email
        );
      }
    }
  }

  db.prepare(
    'INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, ?, ?)'
  ).run(
    Number(orderRow.user_id),
    `Order ${orderRow.order_number}: ${status}`,
    note || `Your order is now ${status}. Tracking ID: ${orderRow.tracking_id}`,
    'order',
    `/orders/${orderRow.order_number}`
  );

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(oid) as Record<string, unknown>;
  const [order] = hydrateOrders([updated]);
  res.json({ order });
});

// Customers list
router.get('/customers', (_req: AuthenticatedRequest, res: Response) => {
  const customers = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.created_at,
              COUNT(o.id) as order_count,
              COALESCE(SUM(CASE WHEN o.order_status NOT IN ('Cancelled', 'Refunded') THEN o.total_amount ELSE 0 END), 0) as total_spent
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    )
    .all();
  res.json({ customers });
});

// Inventory management
router.get('/inventory', (_req: AuthenticatedRequest, res: Response) => {
  const items = db
    .prepare(
      `SELECT p.id, p.sku, p.name, p.brand, p.stock_quantity, p.reserved_stock, p.sold_quantity,
              p.low_stock_threshold, p.availability_status, p.selling_price, c.name as category_name
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ORDER BY p.stock_quantity ASC, p.name ASC`
    )
    .all();
  const movements = db
    .prepare('SELECT * FROM inventory_movements ORDER BY created_at DESC, id DESC LIMIT 100')
    .all();
  res.json({ items, movements });
});

router.post('/inventory/adjust', (req: AuthenticatedRequest, res: Response) => {
  const { productId, changeType, quantity, note } = req.body as {
    productId?: number;
    changeType?: 'restock' | 'adjustment';
    quantity?: number;
    note?: string;
  };
  const pid = Number(productId);
  const delta = Math.round(Number(quantity || 0));

  const prod = db.prepare('SELECT * FROM products WHERE id = ?').get(pid) as
    | Record<string, unknown>
    | undefined;
  if (!prod) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const prev = Number(prod.stock_quantity);
  const next = Math.max(0, changeType === 'restock' ? prev + Math.abs(delta) : prev + delta);
  const avail = computeAvailability(
    next,
    Number(prod.low_stock_threshold || 10),
    prod.availability_status === 'discontinued'
  );

  db.prepare(
    "UPDATE products SET stock_quantity = ?, availability_status = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(next, avail, pid);

  db.prepare(
    `INSERT INTO inventory_movements (
      product_id, product_name, sku, change_type, quantity_change,
      previous_stock, new_stock, reference, note, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'MANUAL', ?, ?)`
  ).run(
    pid,
    String(prod.name),
    String(prod.sku),
    changeType || 'adjustment',
    next - prev,
    prev,
    next,
    note || 'Manual inventory update by admin',
    req.user!.email
  );

  res.json({ ok: true, previousStock: prev, newStock: next, availability_status: avail });
});

// Reviews moderation
router.get('/reviews', (_req: AuthenticatedRequest, res: Response) => {
  const reviews = db
    .prepare(
      `SELECT r.*, p.name as product_name, p.slug as product_slug
       FROM reviews r
       JOIN products p ON p.id = r.product_id
       ORDER BY r.created_at DESC`
    )
    .all()
    .map((r: Record<string, unknown>) => ({
      ...r,
      verified_purchase: Boolean(r.verified_purchase),
    }));
  res.json({ reviews });
});

router.delete('/reviews/:id', (req: AuthenticatedRequest, res: Response) => {
  const rid = Number(req.params.id);
  const row = db.prepare('SELECT product_id FROM reviews WHERE id = ?').get(rid) as
    | { product_id: number }
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Review not found.' });
    return;
  }
  db.prepare('DELETE FROM reviews WHERE id = ?').run(rid);
  const stats = db
    .prepare(
      'SELECT COUNT(*) as cnt, COALESCE(AVG(rating), 0) as avg_rating FROM reviews WHERE product_id = ?'
    )
    .get(row.product_id) as { cnt: number; avg_rating: number };
  db.prepare('UPDATE products SET average_rating = ?, review_count = ? WHERE id = ?').run(
    Number(stats.avg_rating.toFixed(1)),
    stats.cnt,
    row.product_id
  );
  res.json({ ok: true });
});

// Coupons CRUD
router.get('/coupons', (_req: AuthenticatedRequest, res: Response) => {
  const coupons = db
    .prepare('SELECT * FROM coupons ORDER BY id DESC')
    .all()
    .map((c: Record<string, unknown>) => ({ ...c, is_active: Boolean(c.is_active) }));
  res.json({ coupons });
});

router.post('/coupons', (req: AuthenticatedRequest, res: Response) => {
  const body = req.body as Record<string, unknown>;
  const code = String(body.code || '').trim().toUpperCase();
  if (!code || !body.discount_value || !body.valid_until) {
    res.status(400).json({ error: 'Coupon code, discount value, and expiry date are required.' });
    return;
  }
  const r = db
    .prepare(
      `INSERT INTO coupons (
        code, description, discount_type, discount_value, min_order_amount,
        max_discount_amount, usage_limit, valid_until, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      code,
      String(body.description || `${code} Promo Offer`),
      body.discount_type === 'flat' ? 'flat' : 'percentage',
      Number(body.discount_value),
      Number(body.min_order_amount || 0),
      body.max_discount_amount ? Number(body.max_discount_amount) : null,
      Number(body.usage_limit || 500),
      String(body.valid_until),
      body.is_active !== false ? 1 : 0
    );
  const created = db
    .prepare('SELECT * FROM coupons WHERE id = ?')
    .get(Number(r.lastInsertRowid)) as Record<string, unknown>;
  res.status(201).json({ coupon: { ...created, is_active: Boolean(created.is_active) } });
});

router.put('/coupons/:id', (req: AuthenticatedRequest, res: Response) => {
  const cid = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM coupons WHERE id = ?').get(cid) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Coupon not found.' });
    return;
  }
  const body = req.body as Record<string, unknown>;
  db.prepare(
    `UPDATE coupons SET
      description = ?, discount_type = ?, discount_value = ?, min_order_amount = ?,
      max_discount_amount = ?, usage_limit = ?, valid_until = ?, is_active = ?
     WHERE id = ?`
  ).run(
    String(body.description ?? existing.description),
    String(body.discount_type ?? existing.discount_type),
    Number(body.discount_value ?? existing.discount_value),
    Number(body.min_order_amount ?? existing.min_order_amount),
    body.max_discount_amount !== undefined
      ? (body.max_discount_amount ? Number(body.max_discount_amount) : null)
      : (existing.max_discount_amount ? Number(existing.max_discount_amount) : null),
    Number(body.usage_limit ?? existing.usage_limit),
    String(body.valid_until ?? existing.valid_until),
    body.is_active !== undefined ? (body.is_active ? 1 : 0) : Number(existing.is_active),
    cid
  );
  const updated = db.prepare('SELECT * FROM coupons WHERE id = ?').get(cid) as Record<string, unknown>;
  res.json({ coupon: { ...updated, is_active: Boolean(updated.is_active) } });
});

router.delete('/coupons/:id', (req: AuthenticatedRequest, res: Response) => {
  db.prepare('DELETE FROM coupons WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// Payments ledger & Reports
router.get('/payments', (_req: AuthenticatedRequest, res: Response) => {
  const payments = db
    .prepare(
      `SELECT id, order_number, customer_name, customer_email, total_amount,
              payment_method, payment_status, payment_reference, order_status, order_date
       FROM orders
       ORDER BY order_date DESC, id DESC`
    )
    .all();
  res.json({ payments });
});

router.get('/reports', (_req: AuthenticatedRequest, res: Response) => {
  const byPaymentMethod = db
    .prepare(
      `SELECT payment_method, COUNT(*) as count, COALESCE(SUM(total_amount), 0) as total
       FROM orders WHERE order_status NOT IN ('Cancelled', 'Refunded')
       GROUP BY payment_method`
    )
    .all();

  const byStatus = db
    .prepare(
      `SELECT order_status, COUNT(*) as count, COALESCE(SUM(total_amount), 0) as total
       FROM orders GROUP BY order_status`
    )
    .all();

  const monthlyRevenue = db
    .prepare(
      `SELECT substr(order_date, 1, 7) as month, COUNT(*) as orders,
              COALESCE(SUM(CASE WHEN order_status NOT IN ('Cancelled', 'Refunded') THEN total_amount ELSE 0 END), 0) as revenue
       FROM orders GROUP BY substr(order_date, 1, 7) ORDER BY month ASC`
    )
    .all();

  res.json({ byPaymentMethod, byStatus, monthlyRevenue });
});

// Website settings
router.get('/settings', (_req: AuthenticatedRequest, res: Response) => {
  res.json({ settings: getWebsiteSettings() });
});

router.put('/settings', (req: AuthenticatedRequest, res: Response) => {
  const body = req.body as Record<string, unknown>;
  const allowed = [
    'store_name',
    'tagline',
    'support_email',
    'support_phone',
    'free_delivery_threshold',
    'standard_delivery_charge',
    'express_delivery_charge',
    'same_day_delivery_charge',
    'gst_percentage',
    'announcement_bar',
  ];
  const upsert = db.prepare(
    'INSERT INTO website_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );
  for (const key of allowed) {
    if (body[key] !== undefined) {
      upsert.run(key, String(body[key]));
    }
  }
  res.json({ settings: getWebsiteSettings() });
});

export default router;
