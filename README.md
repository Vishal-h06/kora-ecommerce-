<div align="center">
  <img src="docs/banner.svg" alt="BazaarKart.in" width="100%" />
  <br/><br/>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-34D399?style=flat-square&labelColor=0F172A" alt="MIT License"/></a> <img src="https://img.shields.io/badge/Stack-React%20%2B%20Express%20%2B%20SQLite-F97316?style=flat-square&labelColor=0F172A" alt="Tech Stack"/>
</div>


A full-stack, production-oriented E-Commerce Product and Order Management System built with **React + TypeScript + Tailwind CSS**, **Node.js + Express**, and **SQLite (`node:sqlite`)** with Indian Rupee (`₹`) formatting, real product photography, role-based authentication, inventory management, and a full Admin Dashboard.

## Key Features

- **Amazon-Inspired Storefront**: Dark navy `#131921` header, secondary navigation bar, delivery PIN code selector, category-filtered search with autocomplete, promotional hero carousel, Lightning Flash Sales, Today's Deals, Best Sellers, Trending, Recommended, Recently Viewed, and Product Comparison.
- **INR (₹) Native Marketplace**: All prices, discounts, delivery charges, coupons, GST breakdowns, and printable tax invoices use Indian Rupee formatting (`₹999`, `₹1,25,000`).
- **Product Details Page**: Multi-image gallery with cursor zoom, technical specs, stock availability, PIN delivery estimate, Frequently Bought Together bundle builder, verified customer reviews, and related products.
- **Shopping Cart & Multi-Step Checkout**: Live quantity controls capped at available stock, Save for Later, promo coupons (`FESTIVE10`, `WELCOME100`, `BAZAAR500`), 5-step checkout (Address → Delivery Speed → Order Summary → Payment Method → Order Confirmation).
- **Payment Verification Policy**: Cash on Delivery (COD) places confirmed orders immediately. Online payment methods (UPI, Credit Card, Debit Card, Net Banking) integrate with Razorpay **only when** `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are configured in `.env`, and never fake payment success without cryptographic signature verification.
- **Admin Dashboard (`/admin`)**: Separate protected sidebar layout covering Dashboard KPIs & charts, Product CRUD + multi-image upload + JSON import/export, Categories, Order Management & status pipeline + printable GST invoices, Customers, Inventory Management + restock + movement audit logs, Reviews moderation, Coupons, Payments ledger, Sales Reports (CSV export), Website Settings, and Admin Profile.

## Setup Guide

### 1. Prerequisites
- **Node.js v22.5+ or v24+** (uses native `node:sqlite`)
- **npm**

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Available variables:
| Variable | Description | Default |
|---|---|---|
| `PORT` | Express API port | `5050` |
| `JWT_SECRET` | Secret for signing JWT session tokens | *(dev fallback)* |
| `ADMIN_DEFAULT_PASSWORD` | Initial seeded admin password | `Admin@123456` |
| `CLIENT_URL` | Frontend origin for CORS | `http://localhost:5173` |
| `DATABASE_PATH` | SQLite database file path | `./server/data/bazaarkart.sqlite` |
| `RAZORPAY_KEY_ID` | Optional Razorpay Key ID for live UPI/Card/NetBanking | *(empty)* |
| `RAZORPAY_KEY_SECRET` | Optional Razorpay Secret for HMAC verification | *(empty)* |

### 4. Run in Development
Runs both the Express backend (`http://localhost:5050`) and Vite frontend (`http://localhost:5173`) concurrently:
```bash
npm run dev
```

### 5. Build & Run in Production
```bash
npm run build
npm start
```
In production, Express serves both `/api/*` and the compiled Vite bundle from `client/dist` on `http://localhost:5050`.

## Seeded Test Accounts

The SQLite database auto-seeds on first startup with 34+ products across 6 categories (Electronics, Fashion, Home & Kitchen, Beauty & Personal Care, Sports & Fitness, Books), historical orders, coupons, and reviews.

- **Admin Account**: `admin@bazaarkart.in` / `Admin@123456`
- **Customer Account**: `arjun.sharma@example.in` / `Customer@123`


## Storefront Banners

<table>
  <tr>
    <td align="center" width="50%"><img src="client/public/images/banners/hero-electronics.jpg" alt="Electronics Banner" width="100%"/><br/><sub><strong>Electronics</strong></sub></td>
    <td align="center" width="50%"><img src="client/public/images/banners/hero-fashion.jpg" alt="Fashion Banner" width="100%"/><br/><sub><strong>Fashion</strong></sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="client/public/images/banners/hero-fitness.jpg" alt="Fitness Banner" width="100%"/><br/><sub><strong>Fitness</strong></sub></td>
    <td align="center" width="50%"><img src="client/public/images/banners/hero-home.jpg" alt="Home Banner" width="100%"/><br/><sub><strong>Home &amp; Living</strong></sub></td>
  </tr>
</table>