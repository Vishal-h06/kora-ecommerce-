import { Router, Response } from 'express';
import { db } from '../db.js';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth.js';
import { hydrateProducts } from './products.js';

const router = Router();

// Wishlist
router.get('/wishlist', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const rows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM wishlist_items w
       JOIN products p ON p.id = w.product_id
       JOIN categories c ON c.id = p.category_id
       WHERE w.user_id = ?
       ORDER BY w.created_at DESC`
    )
    .all(req.user!.userId) as Array<Record<string, unknown>>;
  res.json({ items: hydrateProducts(rows) });
});

router.post('/wishlist/:productId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const pid = Number(req.params.productId);
  const exists = db.prepare('SELECT id FROM products WHERE id = ?').get(pid);
  if (!exists) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  db.prepare(
    'INSERT OR IGNORE INTO wishlist_items (user_id, product_id) VALUES (?, ?)'
  ).run(req.user!.userId, pid);
  res.json({ ok: true, wishlisted: true });
});

router.delete('/wishlist/:productId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const pid = Number(req.params.productId);
  db.prepare('DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?').run(
    req.user!.userId,
    pid
  );
  res.json({ ok: true, wishlisted: false });
});

// Recently Viewed
router.get('/recently-viewed', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const rows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM recently_viewed rv
       JOIN products p ON p.id = rv.product_id
       JOIN categories c ON c.id = p.category_id
       WHERE rv.user_id = ?
       ORDER BY rv.viewed_at DESC
       LIMIT 12`
    )
    .all(req.user!.userId) as Array<Record<string, unknown>>;
  res.json({ items: hydrateProducts(rows) });
});

// Notifications
router.get('/notifications', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const notifications = db
    .prepare(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 30'
    )
    .all(req.user!.userId)
    .map((n: Record<string, unknown>) => ({ ...n, is_read: Boolean(n.is_read) }));
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  res.json({ notifications, unreadCount });
});

router.put('/notifications/:id/read', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const nid = Number(req.params.id);
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(
    nid,
    req.user!.userId
  );
  res.json({ ok: true });
});

router.put('/notifications/read-all', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user!.userId);
  res.json({ ok: true });
});

export default router;
