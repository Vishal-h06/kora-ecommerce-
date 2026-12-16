import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { config } from './config.js';
import { initSchema } from './db.js';
import { seedDatabaseIfEmpty } from './seed.js';
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import cartRoutes from './routes/cart.js';
import orderRoutes from './routes/orders.js';
import userExtrasRoutes from './routes/userExtras.js';
import adminRoutes from './routes/admin.js';

initSchema();
seedDatabaseIfEmpty();

const app = express();

app.use(
  cors({
    origin: [config.clientUrl, 'http://localhost:5173', 'http://localhost:5050'],
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static assets: uploaded product images + public catalog images
app.use('/uploads', express.static(config.uploadsDir));
app.use('/images', express.static(path.join(config.publicDir, 'images')));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'BazaarKart.in API', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/user', userExtrasRoutes);
app.use('/api/admin', adminRoutes);

// Serve production frontend if built
if (fs.existsSync(config.distDir)) {
  app.use(express.static(config.distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      next();
      return;
    }
    res.sendFile(path.join(config.distDir, 'index.html'));
  });
}

app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
);

app.listen(config.port, () => {
  console.log(`BazaarKart.in API server running at http://localhost:${config.port}`);
});
