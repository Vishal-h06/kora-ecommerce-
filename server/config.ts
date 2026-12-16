import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(rootDir, '.env') });

export const config = {
  port: Number(process.env.PORT || 5050),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'bazaarkart_india_dev_secret_key_change_in_prod_2026',
  adminDefaultPassword: process.env.ADMIN_DEFAULT_PASSWORD || 'Admin@123456',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  databasePath: process.env.DATABASE_PATH
    ? path.resolve(rootDir, process.env.DATABASE_PATH)
    : path.join(rootDir, 'server', 'data', 'bazaarkart.sqlite'),
  uploadsDir: path.join(rootDir, 'server', 'uploads'),
  publicDir: path.join(rootDir, 'client', 'public'),
  distDir: path.join(rootDir, 'client', 'dist'),
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
};

export const isRazorpayConfigured = Boolean(
  config.razorpayKeyId && config.razorpayKeySecret
);
