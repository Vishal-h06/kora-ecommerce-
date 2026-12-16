import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { db } from '../db.js';
import {
  AuthenticatedRequest,
  requireAuth,
  signToken,
} from '../middleware/auth.js';

const router = Router();

function sanitizeUser(row: Record<string, unknown>) {
  const pref = String(row.theme_preference || 'system');
  return {
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    phone: String(row.phone || ''),
    role: String(row.role) as 'customer' | 'admin',
    theme_preference: (['light', 'dark', 'system'].includes(pref) ? pref : 'system') as
      | 'light'
      | 'dark'
      | 'system',
    avatar_url: row.avatar_url ? String(row.avatar_url) : null,
    created_at: String(row.created_at),
  };
}

router.post('/register', (req, res: Response) => {
  const { name, email, phone, password } = req.body as {
    name?: string;
    email?: string;
    phone?: string;
    password?: string;
  };

  if (!name || name.trim().length < 2) {
    res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    return;
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  if (!phone || !/^[6-9]\d{9}$/.test(phone.replace(/\s+/g, ''))) {
    res.status(400).json({ error: 'Please provide a valid 10-digit Indian mobile number.' });
    return;
  }
  if (!password || password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.trim());
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare(
      'INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)'
    )
    .run(name.trim(), email.trim().toLowerCase(), phone.trim(), passwordHash, 'customer');

  const userId = Number(result.lastInsertRowid);
  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<
    string,
    unknown
  >;

  db.prepare(
    'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)'
  ).run(
    userId,
    'Welcome to BazaarKart.in!',
    'Your account is ready. Use code WELCOME100 on orders above ₹999 for ₹100 off.',
    'promo'
  );

  const token = signToken({
    userId,
    email: String(userRow.email),
    role: 'customer',
    name: String(userRow.name),
  });

  res.status(201).json({ token, user: sanitizeUser(userRow) });
});

router.post('/login', (req, res: Response) => {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim()) as
    | Record<string, unknown>
    | undefined;

  if (!userRow || !bcrypt.compareSync(password, String(userRow.password_hash))) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signToken({
    userId: Number(userRow.id),
    email: String(userRow.email),
    role: String(userRow.role) as 'customer' | 'admin',
    name: String(userRow.name),
  });

  res.json({ token, user: sanitizeUser(userRow) });
});

router.post('/forgot-password', (req, res: Response) => {
  const { email } = req.body as { email?: string };
  if (!email) {
    res.status(400).json({ error: 'Email address is required.' });
    return;
  }

  const user = db.prepare('SELECT id, email FROM users WHERE email = ?').get(email.trim()) as
    | { id: number; email: string }
    | undefined;

  if (user) {
    const token = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    db.prepare(
      'UPDATE users SET reset_token = ?, reset_token_expires_at = ? WHERE id = ?'
    ).run(token, expiresAt, user.id);

    res.json({
      message:
        'If an account exists for this email, password reset instructions have been issued.',
      devResetToken: process.env.NODE_ENV !== 'production' ? token : undefined,
    });
    return;
  }

  res.json({
    message:
      'If an account exists for this email, password reset instructions have been issued.',
  });
});

router.post('/reset-password', (req, res: Response) => {
  const { token, newPassword } = req.body as { token?: string; newPassword?: string };
  if (!token || !newPassword || newPassword.length < 6) {
    res.status(400).json({ error: 'Valid reset token and password (min 6 chars) required.' });
    return;
  }

  const user = db
    .prepare('SELECT id, reset_token_expires_at FROM users WHERE reset_token = ?')
    .get(token) as { id: number; reset_token_expires_at: string } | undefined;

  if (!user || new Date(user.reset_token_expires_at).getTime() < Date.now()) {
    res.status(400).json({ error: 'Reset token is invalid or expired.' });
    return;
  }

  const hash = bcrypt.hashSync(newPassword, 10);
  db.prepare(
    "UPDATE users SET password_hash = ?, reset_token = NULL, reset_token_expires_at = NULL, updated_at = datetime('now') WHERE id = ?"
  ).run(hash, user.id);

  res.json({ message: 'Password updated successfully. You can now log in.' });
});

router.get('/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userRow = db
    .prepare('SELECT * FROM users WHERE id = ?')
    .get(req.user!.userId) as Record<string, unknown> | undefined;

  if (!userRow) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }

  const addresses = db
    .prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC')
    .all(req.user!.userId)
    .map((a: Record<string, unknown>) => ({
      ...a,
      is_default: Boolean(a.is_default),
    }));

  res.json({ user: sanitizeUser(userRow), addresses });
});

router.put('/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { name, phone, currentPassword, newPassword, theme_preference } = req.body as {
    name?: string;
    phone?: string;
    currentPassword?: string;
    newPassword?: string;
    theme_preference?: string;
  };

  const userRow = db
    .prepare('SELECT * FROM users WHERE id = ?')
    .get(req.user!.userId) as Record<string, unknown> | undefined;

  if (!userRow) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  let newHash = String(userRow.password_hash);
  if (newPassword) {
    if (!currentPassword || !bcrypt.compareSync(currentPassword, newHash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }
    newHash = bcrypt.hashSync(newPassword, 10);
  }

  const nextTheme =
    theme_preference && ['light', 'dark', 'system'].includes(theme_preference)
      ? theme_preference
      : String(userRow.theme_preference || 'system');

  db.prepare(
    "UPDATE users SET name = ?, phone = ?, password_hash = ?, theme_preference = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(
    name?.trim() || String(userRow.name),
    phone?.trim() ?? String(userRow.phone),
    newHash,
    nextTheme,
    req.user!.userId
  );

  const updated = db
    .prepare('SELECT * FROM users WHERE id = ?')
    .get(req.user!.userId) as Record<string, unknown>;

  res.json({ user: sanitizeUser(updated) });
});

router.get('/addresses', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const addresses = db
    .prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC')
    .all(req.user!.userId)
    .map((a: Record<string, unknown>) => ({ ...a, is_default: Boolean(a.is_default) }));
  res.json({ addresses });
});

router.post('/addresses', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const {
    full_name,
    phone,
    pincode,
    address_line1,
    address_line2,
    landmark,
    city,
    state,
    address_type,
    is_default,
  } = req.body as Record<string, unknown>;

  if (!full_name || !phone || !pincode || !address_line1 || !city || !state) {
    res.status(400).json({ error: 'Please complete all required address fields.' });
    return;
  }
  if (!/^\d{6}$/.test(String(pincode).trim())) {
    res.status(400).json({ error: 'Please enter a valid 6-digit Indian PIN code.' });
    return;
  }

  const shouldDefault = Boolean(is_default);
  if (shouldDefault) {
    db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user!.userId);
  }

  const existingCount = (
    db
      .prepare('SELECT COUNT(*) as cnt FROM addresses WHERE user_id = ?')
      .get(req.user!.userId) as { cnt: number }
  ).cnt;

  const finalDefault = shouldDefault || existingCount === 0 ? 1 : 0;

  const resInsert = db
    .prepare(
      `INSERT INTO addresses (user_id, full_name, phone, pincode, address_line1, address_line2, landmark, city, state, address_type, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user!.userId,
      String(full_name).trim(),
      String(phone).trim(),
      String(pincode).trim(),
      String(address_line1).trim(),
      String(address_line2 || '').trim(),
      String(landmark || '').trim(),
      String(city).trim(),
      String(state).trim(),
      ['Home', 'Work', 'Other'].includes(String(address_type)) ? String(address_type) : 'Home',
      finalDefault
    );

  const created = db
    .prepare('SELECT * FROM addresses WHERE id = ?')
    .get(Number(resInsert.lastInsertRowid)) as Record<string, unknown>;

  res.status(201).json({ address: { ...created, is_default: Boolean(created.is_default) } });
});

router.put('/addresses/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const addrId = Number(req.params.id);
  const existing = db
    .prepare('SELECT * FROM addresses WHERE id = ? AND user_id = ?')
    .get(addrId, req.user!.userId) as Record<string, unknown> | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Address not found.' });
    return;
  }

  const body = req.body as Record<string, unknown>;
  if (body.is_default) {
    db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user!.userId);
  }

  db.prepare(
    `UPDATE addresses SET
      full_name = ?, phone = ?, pincode = ?, address_line1 = ?, address_line2 = ?,
      landmark = ?, city = ?, state = ?, address_type = ?, is_default = ?
     WHERE id = ? AND user_id = ?`
  ).run(
    String(body.full_name ?? existing.full_name),
    String(body.phone ?? existing.phone),
    String(body.pincode ?? existing.pincode),
    String(body.address_line1 ?? existing.address_line1),
    String(body.address_line2 ?? existing.address_line2),
    String(body.landmark ?? existing.landmark),
    String(body.city ?? existing.city),
    String(body.state ?? existing.state),
    String(body.address_type ?? existing.address_type),
    body.is_default ? 1 : Number(existing.is_default),
    addrId,
    req.user!.userId
  );

  const updated = db.prepare('SELECT * FROM addresses WHERE id = ?').get(addrId) as Record<
    string,
    unknown
  >;
  res.json({ address: { ...updated, is_default: Boolean(updated.is_default) } });
});

router.delete('/addresses/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const addrId = Number(req.params.id);
  const resDel = db
    .prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?')
    .run(addrId, req.user!.userId);
  if (resDel.changes === 0) {
    res.status(404).json({ error: 'Address not found.' });
    return;
  }
  res.json({ ok: true });
});

export default router;
