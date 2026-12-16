import { Router, Request, Response } from 'express';
import { db, getWebsiteSettings, recalculateProductRating } from '../db.js';
import { AuthenticatedRequest, optionalAuth, requireAuth } from '../middleware/auth.js';

const router = Router();

export function hydrateProducts(rows: Array<Record<string, unknown>>) {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => Number(r.id));
  const placeholders = ids.map(() => '?').join(',');
  const allImages = db
    .prepare(
      `SELECT * FROM product_images WHERE product_id IN (${placeholders}) ORDER BY is_primary DESC, sort_order ASC, id ASC`
    )
    .all(...ids) as Array<Record<string, unknown>>;

  const imageMap = new Map<number, Array<Record<string, unknown>>>();
  for (const img of allImages) {
    const pid = Number(img.product_id);
    if (!imageMap.has(pid)) imageMap.set(pid, []);
    imageMap.get(pid)!.push({
      id: Number(img.id),
      product_id: pid,
      image_url: String(img.image_url),
      is_primary: Boolean(img.is_primary),
      sort_order: Number(img.sort_order),
    });
  }

  return rows.map((row) => {
    let specs: Record<string, string> = {};
    try {
      specs = JSON.parse(String(row.specifications_json || '{}'));
    } catch {
      specs = {};
    }
    return {
      id: Number(row.id),
      sku: String(row.sku),
      name: String(row.name),
      slug: String(row.slug),
      description: String(row.description),
      brand: String(row.brand),
      category_id: Number(row.category_id),
      category_name: String(row.category_name || ''),
      category_slug: String(row.category_slug || ''),
      subcategory: String(row.subcategory || ''),
      original_price: Number(row.original_price),
      discount_percentage: Number(row.discount_percentage),
      selling_price: Number(row.selling_price),
      stock_quantity: Number(row.stock_quantity),
      reserved_stock: Number(row.reserved_stock || 0),
      sold_quantity: Number(row.sold_quantity || 0),
      low_stock_threshold: Number(row.low_stock_threshold || 10),
      availability_status: String(row.availability_status),
      is_featured: Boolean(row.is_featured),
      is_best_seller: Boolean(row.is_best_seller),
      is_todays_deal: Boolean(row.is_todays_deal),
      is_trending: Boolean(row.is_trending),
      is_flash_sale: Boolean(row.is_flash_sale),
      flash_sale_ends_at: row.flash_sale_ends_at ? String(row.flash_sale_ends_at) : null,
      seller_name: String(row.seller_name),
      delivery_days: Number(row.delivery_days),
      return_policy: String(row.return_policy),
      warranty_info: String(row.warranty_info),
      specifications: specs,
      average_rating: Number(row.average_rating),
      review_count: Number(row.review_count),
      images: imageMap.get(Number(row.id)) || [],
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
    };
  });
}

router.get('/settings', (_req: Request, res: Response) => {
  res.json({ settings: getWebsiteSettings() });
});

router.get('/categories', (_req: Request, res: Response) => {
  const rows = db
    .prepare(
      `SELECT c.*, COUNT(p.id) as product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.display_order ASC, c.id ASC`
    )
    .all() as Array<Record<string, unknown>>;

  res.json({
    categories: rows.map((r) => ({
      id: Number(r.id),
      name: String(r.name),
      slug: String(r.slug),
      description: String(r.description || ''),
      image_url: String(r.image_url || ''),
      subcategories: JSON.parse(String(r.subcategories_json || '[]')),
      display_order: Number(r.display_order),
      product_count: Number(r.product_count || 0),
    })),
  });
});

router.get('/brands', (_req: Request, res: Response) => {
  const rows = db
    .prepare('SELECT DISTINCT brand FROM products ORDER BY brand ASC')
    .all() as Array<{ brand: string }>;
  res.json({ brands: rows.map((r) => r.brand) });
});

router.get('/suggestions', (req: Request, res: Response) => {
  const q = String(req.query.q || '').trim();
  if (!q) {
    res.json({ suggestions: [] });
    return;
  }
  const like = `%${q}%`;
  const rows = db
    .prepare(
      `SELECT p.id, p.name, p.slug, p.brand, p.selling_price, c.name as category_name,
              (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, sort_order ASC LIMIT 1) as image_url
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.name LIKE ? OR p.brand LIKE ? OR c.name LIKE ? OR p.subcategory LIKE ?
       ORDER BY p.is_best_seller DESC, p.sold_quantity DESC
       LIMIT 8`
    )
    .all(like, like, like, like) as Array<Record<string, unknown>>;

  res.json({ suggestions: rows });
});

router.get('/', (req: Request, res: Response) => {
  const {
    q,
    category,
    subcategory,
    brand,
    minPrice,
    maxPrice,
    minRating,
    minDiscount,
    inStock,
    featured,
    bestSeller,
    todaysDeal,
    trending,
    flashSale,
    sort = 'popularity',
    page = '1',
    limit = '40',
  } = req.query as Record<string, string | undefined>;

  const where: string[] = [];
  const params: Array<string | number> = [];

  if (q && q.trim()) {
    const like = `%${q.trim()}%`;
    where.push(
      '(p.name LIKE ? OR p.description LIKE ? OR p.brand LIKE ? OR c.name LIKE ? OR p.subcategory LIKE ?)'
    );
    params.push(like, like, like, like, like);
  }
  if (category && category !== 'all') {
    where.push('(c.slug = ? OR c.name = ? OR CAST(c.id AS TEXT) = ?)');
    params.push(category, category, category);
  }
  if (subcategory) {
    where.push('p.subcategory = ?');
    params.push(subcategory);
  }
  if (brand) {
    const brandList = brand.split(',').map((b) => b.trim()).filter(Boolean);
    if (brandList.length > 0) {
      where.push(`p.brand IN (${brandList.map(() => '?').join(',')})`);
      params.push(...brandList);
    }
  }
  if (minPrice !== undefined && minPrice !== '') {
    where.push('p.selling_price >= ?');
    params.push(Number(minPrice));
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    where.push('p.selling_price <= ?');
    params.push(Number(maxPrice));
  }
  if (minRating !== undefined && minRating !== '') {
    where.push('p.average_rating >= ?');
    params.push(Number(minRating));
  }
  if (minDiscount !== undefined && minDiscount !== '') {
    where.push('p.discount_percentage >= ?');
    params.push(Number(minDiscount));
  }
  if (inStock === 'true') {
    where.push("p.stock_quantity > 0 AND p.availability_status != 'discontinued'");
  }
  if (featured === 'true') where.push('p.is_featured = 1');
  if (bestSeller === 'true') where.push('p.is_best_seller = 1');
  if (todaysDeal === 'true') where.push('p.is_todays_deal = 1');
  if (trending === 'true') where.push('p.is_trending = 1');
  if (flashSale === 'true') where.push('p.is_flash_sale = 1');

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

  let orderSql = 'ORDER BY p.is_best_seller DESC, p.sold_quantity DESC, p.id DESC';
  switch (sort) {
    case 'price_asc':
      orderSql = 'ORDER BY p.selling_price ASC';
      break;
    case 'price_desc':
      orderSql = 'ORDER BY p.selling_price DESC';
      break;
    case 'newest':
      orderSql = 'ORDER BY p.created_at DESC, p.id DESC';
      break;
    case 'rating':
      orderSql = 'ORDER BY p.average_rating DESC, p.review_count DESC';
      break;
    case 'discount':
      orderSql = 'ORDER BY p.discount_percentage DESC';
      break;
    default:
      orderSql = 'ORDER BY p.is_best_seller DESC, p.sold_quantity DESC, p.average_rating DESC';
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 40));
  const offset = (pageNum - 1) * limitNum;

  const totalRow = db
    .prepare(
      `SELECT COUNT(*) as total FROM products p JOIN categories c ON c.id = p.category_id ${whereSql}`
    )
    .get(...params) as { total: number };

  const rows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ${whereSql}
       ${orderSql}
       LIMIT ? OFFSET ?`
    )
    .all(...params, limitNum, offset) as Array<Record<string, unknown>>;

  res.json({
    products: hydrateProducts(rows),
    total: totalRow.total,
    page: pageNum,
    totalPages: Math.ceil(totalRow.total / limitNum),
  });
});

router.get('/:idOrSlug', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  const param = String(req.params.idOrSlug);
  const row = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.slug = ? OR CAST(p.id AS TEXT) = ?`
    )
    .get(param, param) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const [product] = hydrateProducts([row]);

  if (req.user) {
    db.prepare(
      `INSERT INTO recently_viewed (user_id, product_id, viewed_at)
       VALUES (?, ?, datetime('now'))
       ON CONFLICT(user_id, product_id) DO UPDATE SET viewed_at = datetime('now')`
    ).run(req.user.userId, product.id);
  }

  const reviews = db
    .prepare('SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC')
    .all(product.id)
    .map((r: Record<string, unknown>) => ({
      ...r,
      verified_purchase: Boolean(r.verified_purchase),
    }));

  const relatedRows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.category_id = ? AND p.id != ?
       ORDER BY p.average_rating DESC, p.sold_quantity DESC
       LIMIT 6`
    )
    .all(product.category_id, product.id) as Array<Record<string, unknown>>;

  const fbtRows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.id != ? AND p.stock_quantity > 0 AND (p.category_id = ? OR p.is_best_seller = 1)
       ORDER BY CASE WHEN p.category_id = ? THEN 0 ELSE 1 END, p.sold_quantity DESC
       LIMIT 2`
    )
    .all(product.id, product.category_id, product.category_id) as Array<Record<string, unknown>>;

  res.json({
    product,
    reviews,
    relatedProducts: hydrateProducts(relatedRows),
    frequentlyBoughtTogether: hydrateProducts(fbtRows),
  });
});

router.post('/:id/reviews', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const productId = Number(req.params.id);
  const { rating, title, comment } = req.body as {
    rating?: number;
    title?: string;
    comment?: string;
  };

  if (!rating || rating < 1 || rating > 5) {
    res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
    return;
  }
  if (!title || !comment) {
    res.status(400).json({ error: 'Review headline and comment are required.' });
    return;
  }

  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const verifiedRow = db
    .prepare(
      `SELECT o.id FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       WHERE o.user_id = ? AND oi.product_id = ? AND o.order_status = 'Delivered'
       LIMIT 1`
    )
    .get(req.user!.userId, productId);

  db.prepare(
    `INSERT INTO reviews (product_id, user_id, user_name, rating, title, comment, verified_purchase)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(product_id, user_id) DO UPDATE SET
       rating = excluded.rating,
       title = excluded.title,
       comment = excluded.comment,
       verified_purchase = excluded.verified_purchase,
       created_at = datetime('now')`
  ).run(
    productId,
    req.user!.userId,
    req.user!.name,
    Math.round(rating),
    title.trim(),
    comment.trim(),
    verifiedRow ? 1 : 0
  );

  recalculateProductRating(productId);

  const reviews = db
    .prepare('SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC')
    .all(productId)
    .map((r: Record<string, unknown>) => ({
      ...r,
      verified_purchase: Boolean(r.verified_purchase),
    }));

  const updatedProduct = db
    .prepare('SELECT average_rating, review_count FROM products WHERE id = ?')
    .get(productId);

  res.status(201).json({ reviews, stats: updatedProduct });
});

router.post('/reviews/:reviewId/helpful', (req: Request, res: Response) => {
  const reviewId = Number(req.params.reviewId);
  db.prepare('UPDATE reviews SET helpful_count = helpful_count + 1 WHERE id = ?').run(reviewId);
  const updated = db.prepare('SELECT id, helpful_count FROM reviews WHERE id = ?').get(reviewId);
  res.json({ review: updated });
});

export default router;
