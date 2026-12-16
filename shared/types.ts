export type UserRole = 'customer' | 'admin';
export type ThemePreference = 'light' | 'dark' | 'system';

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  theme_preference: ThemePreference;
  avatar_url?: string | null;
  created_at: string;
}

export interface Address {
  id: number;
  user_id: number;
  full_name: string;
  phone: string;
  pincode: string;
  address_line1: string;
  address_line2: string;
  landmark: string;
  city: string;
  state: string;
  address_type: 'Home' | 'Work' | 'Other';
  is_default: boolean;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  subcategories: string[];
  display_order: number;
  product_count?: number;
}

export interface ProductImage {
  id: number;
  product_id: number;
  image_url: string;
  is_primary: boolean;
  sort_order: number;
}

export interface ProductReview {
  id: number;
  product_id: number;
  user_id: number;
  user_name: string;
  rating: number;
  title: string;
  comment: string;
  verified_purchase: boolean;
  helpful_count: number;
  created_at: string;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  slug: string;
  description: string;
  brand: string;
  category_id: number;
  category_name: string;
  category_slug: string;
  subcategory: string;
  original_price: number;
  discount_percentage: number;
  selling_price: number;
  stock_quantity: number;
  reserved_stock: number;
  sold_quantity: number;
  low_stock_threshold: number;
  availability_status: 'in_stock' | 'low_stock' | 'out_of_stock' | 'discontinued';
  is_featured: boolean;
  is_best_seller: boolean;
  is_todays_deal: boolean;
  is_trending: boolean;
  is_flash_sale: boolean;
  flash_sale_ends_at?: string | null;
  seller_name: string;
  delivery_days: number;
  return_policy: string;
  warranty_info: string;
  specifications: Record<string, string>;
  average_rating: number;
  review_count: number;
  images: ProductImage[];
  created_at: string;
  updated_at: string;
}

export interface CartItem {
  id: number;
  product_id: number;
  quantity: number;
  saved_for_later: boolean;
  product: Product;
}

export interface Coupon {
  id: number;
  code: string;
  description: string;
  discount_type: 'percentage' | 'flat';
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  usage_limit: number;
  used_count: number;
  valid_from: string;
  valid_until: string;
  is_active: boolean;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned'
  | 'Refunded';

export type PaymentMethod = 'UPI' | 'Credit Card' | 'Debit Card' | 'Cash on Delivery' | 'Net Banking';
export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded' | 'Awaiting Verification';

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  product_sku: string;
  product_image: string;
  brand: string;
  quantity: number;
  unit_price: number;
  original_price: number;
  total_price: number;
}

export interface OrderStatusHistory {
  id: number;
  order_id: number;
  status: OrderStatus;
  note: string;
  location: string;
  created_at: string;
}

export interface Order {
  id: number;
  order_number: string;
  user_id: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: {
    full_name: string;
    phone: string;
    pincode: string;
    address_line1: string;
    address_line2: string;
    landmark: string;
    city: string;
    state: string;
  };
  delivery_option: 'standard' | 'express' | 'same_day';
  subtotal: number;
  discount_amount: number;
  coupon_code: string | null;
  delivery_charge: number;
  gst_amount: number;
  total_amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  payment_reference: string | null;
  tracking_id: string;
  carrier_name: string;
  order_status: OrderStatus;
  cancellation_reason?: string | null;
  return_reason?: string | null;
  order_date: string;
  expected_delivery_date: string;
  delivered_at?: string | null;
  items: OrderItem[];
  status_history: OrderStatusHistory[];
}

export interface InventoryMovement {
  id: number;
  product_id: number;
  product_name: string;
  sku: string;
  change_type: 'restock' | 'sale' | 'reserved' | 'released' | 'adjustment' | 'return';
  quantity_change: number;
  previous_stock: number;
  new_stock: number;
  reference: string;
  note: string;
  created_by: string;
  created_at: string;
}

export interface NotificationItem {
  id: number;
  user_id: number;
  title: string;
  message: string;
  type: 'order' | 'promo' | 'inventory' | 'system';
  is_read: boolean;
  link?: string | null;
  created_at: string;
}

export interface WebsiteSettings {
  store_name: string;
  tagline: string;
  support_email: string;
  support_phone: string;
  free_delivery_threshold: number;
  standard_delivery_charge: number;
  express_delivery_charge: number;
  same_day_delivery_charge: number;
  gst_percentage: number;
  announcement_bar: string;
  razorpay_enabled: boolean;
}
