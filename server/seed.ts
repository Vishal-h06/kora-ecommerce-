import bcrypt from 'bcryptjs';
import {
  computeAvailability,
  computeSellingPrice,
  db,
  recalculateProductRating,
  slugify,
} from './db.js';
import { config } from './config.js';

interface SeedProductInput {
  sku: string;
  name: string;
  brand: string;
  categorySlug: string;
  subcategory: string;
  original_price: number;
  discount_percentage: number;
  stock_quantity: number;
  low_stock_threshold?: number;
  is_featured?: boolean;
  is_best_seller?: boolean;
  is_todays_deal?: boolean;
  is_trending?: boolean;
  is_flash_sale?: boolean;
  seller_name?: string;
  delivery_days?: number;
  warranty_info?: string;
  return_policy?: string;
  description: string;
  specifications: Record<string, string>;
  images: string[];
  sold_quantity?: number;
}

export function seedDatabaseIfEmpty(): void {
  const existingCatCount = (
    db.prepare('SELECT COUNT(*) as cnt FROM categories').get() as { cnt: number }
  ).cnt;

  if (existingCatCount > 0) {
    return;
  }

  console.log('Seeding BazaarKart India initial database...');

  // 1. Website Settings
  const defaultSettings: Record<string, string> = {
    store_name: 'BazaarKart.in',
    tagline: 'Har Ghar Ki Pasand — India’s Trusted Online Marketplace',
    support_email: 'care@bazaarkart.in',
    support_phone: '1800-120-4545',
    free_delivery_threshold: '499',
    standard_delivery_charge: '49',
    express_delivery_charge: '99',
    same_day_delivery_charge: '149',
    gst_percentage: '18',
    announcement_bar:
      'Great Indian Festive Deals! Extra 10% Off with code FESTIVE10 | Free Delivery on orders above ₹499',
  };
  const insertSetting = db.prepare(
    'INSERT OR IGNORE INTO website_settings (key, value) VALUES (?, ?)'
  );
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, v);
  }

  // 2. Users (Admin & Customers)
  const adminHash = bcrypt.hashSync(config.adminDefaultPassword, 10);
  const custHash = bcrypt.hashSync('Customer@123', 10);

  const adminRes = db
    .prepare(
      'INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)'
    )
    .run('Vikramaditya Mehta', 'admin@bazaarkart.in', '9820112233', adminHash, 'admin');
  const adminId = Number(adminRes.lastInsertRowid);

  const cust1Res = db
    .prepare(
      'INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)'
    )
    .run('Arjun Sharma', 'arjun.sharma@example.in', '9876543210', custHash, 'customer');
  const cust1Id = Number(cust1Res.lastInsertRowid);

  const cust2Res = db
    .prepare(
      'INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)'
    )
    .run('Priya Nair', 'priya.nair@example.in', '9845012345', custHash, 'customer');
  const cust2Id = Number(cust2Res.lastInsertRowid);

  const cust3Res = db
    .prepare(
      'INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)'
    )
    .run('Rohan Deshmukh', 'rohan.deshmukh@example.in', '9765432109', custHash, 'customer');
  const cust3Id = Number(cust3Res.lastInsertRowid);

  // Addresses
  db.prepare(
    `INSERT INTO addresses (user_id, full_name, phone, pincode, address_line1, address_line2, landmark, city, state, address_type, is_default)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
  ).run(
    cust1Id,
    'Arjun Sharma',
    '9876543210',
    '400050',
    'Flat 402, Sea Breeze Apartments, Pali Hill',
    'Bandra West',
    'Near Pali Market',
    'Mumbai',
    'Maharashtra',
    'Home'
  );
  db.prepare(
    `INSERT INTO addresses (user_id, full_name, phone, pincode, address_line1, address_line2, landmark, city, state, address_type, is_default)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
  ).run(
    cust2Id,
    'Priya Nair',
    '9845012345',
    '560038',
    'No. 18, 12th Main Road, HAL 2nd Stage',
    'Indiranagar',
    'Opposite Metro Station',
    'Bengaluru',
    'Karnataka',
    'Home'
  );
  db.prepare(
    `INSERT INTO addresses (user_id, full_name, phone, pincode, address_line1, address_line2, landmark, city, state, address_type, is_default)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
  ).run(
    cust3Id,
    'Rohan Deshmukh',
    '9765432109',
    '110016',
    'B-24, Hauz Khas Enclave',
    'South Delhi',
    'Near Deer Park',
    'New Delhi',
    'Delhi',
    'Work'
  );

  // 3. Categories
  const categoriesData = [
    {
      name: 'Electronics',
      slug: 'electronics',
      description: 'Smartphones, Laptops, Audio, Smartwatches, Tablets & Cameras',
      image_url: '/images/products/iphone-13-pro-1.webp',
      subcategories: ['Smartphones', 'Laptops', 'Headphones & Audio', 'Smartwatches', 'Cameras', 'Tablets'],
      display_order: 1,
    },
    {
      name: 'Fashion',
      slug: 'fashion',
      description: "Men's & Women's Apparel, Sneakers, Backpacks & Watches",
      image_url: '/images/products/nike-air-jordan-1.webp',
      subcategories: ["Men's Clothing", "Women's Clothing", 'Shoes & Sneakers', 'Bags & Accessories', 'Watches'],
      display_order: 2,
    },
    {
      name: 'Home & Kitchen',
      slug: 'home-kitchen',
      description: 'Furniture, Kitchen Appliances, Home Decor & Smart Lighting',
      image_url: '/images/products/kitchen-blender-1.webp',
      subcategories: ['Furniture', 'Kitchen Appliances', 'Home Decor', 'Lighting'],
      display_order: 3,
    },
    {
      name: 'Beauty & Personal Care',
      slug: 'beauty-personal-care',
      description: 'Skincare, Luxury Perfumes, Grooming & Cosmetics',
      image_url: '/images/products/ck-one-perfume-1.webp',
      subcategories: ['Skincare', 'Perfumes', 'Grooming', 'Makeup'],
      display_order: 4,
    },
    {
      name: 'Sports & Fitness',
      slug: 'sports-fitness',
      description: 'Cricket Gear, Gym Equipment, Yoga Mats & Sports Footwear',
      image_url: '/images/products/running-shoes-sports-1.jpg',
      subcategories: ['Sports Shoes', 'Gym Equipment', 'Cricket & Outdoor', 'Fitness Accessories'],
      display_order: 5,
    },
    {
      name: 'Books',
      slug: 'books',
      description: 'Bestselling Non-Fiction, Personal Finance & Self-Help Books',
      image_url: '/images/products/book-atomic-habits-1.jpg',
      subcategories: ['Self-Help', 'Finance & Investing', 'Mindfulness'],
      display_order: 6,
    },
  ];

  const catIdBySlug = new Map<string, number>();
  for (const cat of categoriesData) {
    const r = db
      .prepare(
        'INSERT INTO categories (name, slug, description, image_url, subcategories_json, display_order) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(
        cat.name,
        cat.slug,
        cat.description,
        cat.image_url,
        JSON.stringify(cat.subcategories),
        cat.display_order
      );
    catIdBySlug.set(cat.slug, Number(r.lastInsertRowid));
  }

  // 4. Realistic Indian Catalog Products
  const flashEnd = new Date(Date.now() + 36 * 60 * 60 * 1000).toISOString();

  const productsSeed: SeedProductInput[] = [
    // ELECTRONICS
    {
      sku: 'ELC-APL-IP15P',
      name: 'Apple iPhone 15 Pro (256 GB) - Natural Titanium',
      brand: 'Apple',
      categorySlug: 'electronics',
      subcategory: 'Smartphones',
      original_price: 134900,
      discount_percentage: 8,
      stock_quantity: 28,
      is_featured: true,
      is_best_seller: true,
      is_todays_deal: true,
      is_trending: true,
      seller_name: 'Appario Retail Pvt Ltd',
      delivery_days: 1,
      warranty_info: '1 Year Apple India Warranty',
      description:
        'Forged in aerospace-grade titanium with the A17 Pro chip, 48MP Main pro camera system, 5x Telephoto lens, Action button, and USB-C with USB 3 transfer speeds.',
      specifications: {
        Display: '6.1-inch Super Retina XDR ProMotion (120Hz)',
        Processor: 'Apple A17 Pro 6-core GPU',
        Storage: '256 GB NVMe',
        Camera: '48MP + 12MP Ultra Wide + 12MP Telephoto',
        Connectivity: '5G, Wi-Fi 6E, USB-C, MagSafe',
        'In the Box': 'iPhone, USB-C Charge Cable, Documentation',
      },
      images: [
        '/images/products/iphone-13-pro-1.webp',
        '/images/products/iphone-13-pro-2.webp',
        '/images/products/iphone-13-pro-3.webp',
      ],
      sold_quantity: 142,
    },
    {
      sku: 'ELC-SAM-S24U',
      name: 'Samsung Galaxy S24 5G (12GB RAM, 256GB) - Onyx Black',
      brand: 'Samsung',
      categorySlug: 'electronics',
      subcategory: 'Smartphones',
      original_price: 89999,
      discount_percentage: 22,
      stock_quantity: 35,
      is_featured: true,
      is_best_seller: true,
      is_todays_deal: true,
      is_flash_sale: true,
      seller_name: 'STPL Exclusive Online',
      delivery_days: 1,
      warranty_info: '1 Year Samsung India Warranty',
      description:
        'Galaxy AI is here. Experience Dynamic AMOLED 2X 120Hz display, Circle to Search, Live Translate, Nightography 50MP triple camera, and all-day adaptive battery.',
      specifications: {
        Display: '6.2-inch FHD+ Dynamic AMOLED 2X (120Hz)',
        RAM_Storage: '12 GB RAM | 256 GB Storage',
        Camera: '50MP OIS + 12MP Ultra-Wide + 10MP 3x Telephoto',
        Battery: '4000 mAh with 25W Super Fast Charging',
        OS: 'Android 14 with One UI 6.1',
      },
      images: [
        '/images/products/samsung-galaxy-s10-1.webp',
        '/images/products/samsung-galaxy-s10-2.webp',
        '/images/products/samsung-galaxy-s10-3.webp',
      ],
      sold_quantity: 118,
    },
    {
      sku: 'ELC-OPP-RENO12',
      name: 'OnePlus Nord / Reno Pro 5G Smartphone (8GB RAM, 128GB)',
      brand: 'OnePlus',
      categorySlug: 'electronics',
      subcategory: 'Smartphones',
      original_price: 34999,
      discount_percentage: 14,
      stock_quantity: 52,
      is_todays_deal: true,
      is_trending: true,
      seller_name: 'Darshita Etel India',
      delivery_days: 2,
      description:
        'Ultra-slim 5G smartphone featuring 120Hz AMOLED borderless screen, 80W SUPERVOOC fast charging (100% in 28 mins), and Sony IMX890 OIS camera sensor.',
      specifications: {
        Display: '6.7-inch 120Hz AMOLED',
        Charging: '80W SUPERVOOC Fast Charger Included',
        RAM_Storage: '8 GB RAM | 128 GB UFS 3.1',
        Battery: '5000 mAh',
      },
      images: [
        '/images/products/oppo-f19-pro-1.webp',
        '/images/products/oppo-f19-pro-2.webp',
        '/images/products/oppo-f19-pro-3.webp',
      ],
      sold_quantity: 96,
    },
    {
      sku: 'ELC-APL-MBP14',
      name: 'Apple MacBook Pro 14-inch M3 Chip (16GB RAM, 512GB SSD) - Space Grey',
      brand: 'Apple',
      categorySlug: 'electronics',
      subcategory: 'Laptops',
      original_price: 169900,
      discount_percentage: 10,
      stock_quantity: 14,
      is_featured: true,
      is_best_seller: true,
      seller_name: 'Appario Retail Pvt Ltd',
      delivery_days: 2,
      warranty_info: '1 Year Apple Care India',
      description:
        'Built for pro creators and developers. Features Liquid Retina XDR display, up to 22 hours battery life, studio-quality mics, and blazing-fast Apple M3 silicon.',
      specifications: {
        Processor: 'Apple M3 8-Core CPU, 10-Core GPU',
        Memory: '16 GB Unified Memory',
        Storage: '512 GB SSD',
        Display: '14.2-inch Liquid Retina XDR (3024x1964)',
        Ports: 'MagSafe 3, 2x Thunderbolt, HDMI, SDXC',
      },
      images: [
        '/images/products/macbook-pro-14-1.webp',
        '/images/products/macbook-pro-14-2.webp',
        '/images/products/macbook-pro-14-3.webp',
      ],
      sold_quantity: 48,
    },
    {
      sku: 'ELC-DEL-XPS13',
      name: 'Dell XPS 13 Intel Core Ultra 7 Laptop (16GB LPDDR5x, 512GB SSD)',
      brand: 'Dell',
      categorySlug: 'electronics',
      subcategory: 'Laptops',
      original_price: 119990,
      discount_percentage: 18,
      stock_quantity: 19,
      is_trending: true,
      seller_name: 'Clicktech Retail Pvt Ltd',
      delivery_days: 2,
      description:
        'Precision CNC machined aluminum ultrabook with InfinityEdge anti-reflective display, Windows 11 Home, backlit keyboard, and Microsoft Office Home & Student.',
      specifications: {
        Processor: 'Intel Core Ultra 7 155H',
        Memory: '16 GB LPDDR5x',
        Storage: '512 GB PCIe NVMe SSD',
        Weight: '1.19 kg Ultra-Light',
        OS: 'Windows 11 Home + MS Office 2021',
      },
      images: [
        '/images/products/dell-xps-13-1.webp',
        '/images/products/dell-xps-13-2.webp',
        '/images/products/dell-xps-13-3.webp',
      ],
      sold_quantity: 61,
    },
    {
      sku: 'ELC-ASU-ZEN14',
      name: 'ASUS Zenbook 14 OLED Ryzen 7 Thin & Light Laptop (16GB/512GB)',
      brand: 'ASUS',
      categorySlug: 'electronics',
      subcategory: 'Laptops',
      original_price: 74990,
      discount_percentage: 27,
      stock_quantity: 25,
      is_todays_deal: true,
      is_flash_sale: true,
      seller_name: 'Clicktech Retail Pvt Ltd',
      delivery_days: 2,
      description:
        'Stunning 2.8K 90Hz OLED Pantone Validated display in a sleek 1.35kg metallic chassis. Ideal for business, coding, and entertainment.',
      specifications: {
        Processor: 'AMD Ryzen 7 7730U',
        Display: '14-inch 2.8K OLED 100% DCI-P3',
        RAM: '16 GB RAM',
        Storage: '512 GB M.2 NVMe SSD',
      },
      images: [
        '/images/products/asus-zenbook-pro-1.webp',
        '/images/products/asus-zenbook-pro-2.webp',
        '/images/products/asus-zenbook-pro-3.webp',
      ],
      sold_quantity: 84,
    },
    {
      sku: 'ELC-BOA-MAX01',
      name: 'boAt Nirvana Studio ANC Over-Ear Bluetooth Headphones (50Hr Playtime)',
      brand: 'boAt',
      categorySlug: 'electronics',
      subcategory: 'Headphones & Audio',
      original_price: 12990,
      discount_percentage: 54,
      stock_quantity: 74,
      is_best_seller: true,
      is_todays_deal: true,
      is_trending: true,
      seller_name: 'Imagine Marketing India',
      delivery_days: 1,
      description:
        'Hybrid Active Noise Cancellation up to 42dB, Spatial Audio mode, ASAP fast charge (10 mins = 10 hrs), plush memory-foam ear cushions, and dual device pairing.',
      specifications: {
        Drivers: '40mm Dynamic Hi-Fi Drivers',
        ANC: 'Up to 42dB Hybrid Active Noise Cancellation',
        Playtime: 'Up to 50 Hours',
        Bluetooth: 'v5.3 with Dual Pairing',
      },
      images: ['/images/products/airpods-max-1.webp'],
      sold_quantity: 310,
    },
    {
      sku: 'ELC-BOA-AIR141',
      name: 'boAt Airdopes 141 Pro ANC Truly Wireless Earbuds with 42Hrs Playback',
      brand: 'boAt',
      categorySlug: 'electronics',
      subcategory: 'Headphones & Audio',
      original_price: 4490,
      discount_percentage: 67,
      stock_quantity: 145,
      is_best_seller: true,
      is_todays_deal: true,
      is_flash_sale: true,
      seller_name: 'Imagine Marketing India',
      delivery_days: 1,
      description:
        'India’s favourite TWS earbuds with ENx quad-mic clarity, BEAST low-latency gaming mode (50ms), IPX5 sweat resistance, and USB Type-C fast charging.',
      specifications: {
        Playback: '42 Hours Total with Case',
        Latency: '50ms Low-Latency Gaming Mode',
        WaterResistance: 'IPX5 Sweat & Splash Proof',
        Charging: 'USB Type-C ASAP Charge',
      },
      images: [
        '/images/products/apple-airpods-1.webp',
        '/images/products/apple-airpods-2.webp',
        '/images/products/apple-airpods-3.webp',
      ],
      sold_quantity: 625,
    },
    {
      sku: 'ELC-NOI-PRO5',
      name: 'Noise ColorFit Pro 5 Max 1.96" AMOLED Bluetooth Calling Smartwatch',
      brand: 'Noise',
      categorySlug: 'electronics',
      subcategory: 'Smartwatches',
      original_price: 7999,
      discount_percentage: 63,
      stock_quantity: 68,
      is_featured: true,
      is_best_seller: true,
      is_todays_deal: true,
      seller_name: 'Nexxbase Marketing Pvt Ltd',
      delivery_days: 1,
      description:
        'Designed in India. Edge-to-edge 1.96-inch Always-On AMOLED display, single-chip TruSync Bluetooth calling, SpO2 & heart rate tracking, and 100+ sports modes.',
      specifications: {
        Display: '1.96-inch AMOLED (410x502 px)',
        Battery: 'Up to 7 Days',
        Calling: 'Built-in Mic & Speaker (TruSync BT)',
        Waterproof: 'IP68 Dust & Water Resistant',
      },
      images: [
        '/images/products/smartwatch-gold-1.webp',
        '/images/products/smartwatch-gold-2.webp',
        '/images/products/smartwatch-gold-3.webp',
      ],
      sold_quantity: 412,
    },
    {
      sku: 'ELC-CAN-EOS7D',
      name: 'Canon EOS 24.2MP Mirrorless / DSLR Camera with 18-45mm Lens Kit',
      brand: 'Canon',
      categorySlug: 'electronics',
      subcategory: 'Cameras',
      original_price: 75995,
      discount_percentage: 16,
      stock_quantity: 9,
      low_stock_threshold: 10,
      is_featured: true,
      is_trending: true,
      seller_name: 'CameraCraft India',
      delivery_days: 2,
      warranty_info: '2 Years Canon India Warranty',
      description:
        'Capture crisp 4K UHD videos and fast 15fps bursts with Dual Pixel CMOS AF II, eye detection autofocus, and built-in Wi-Fi / Bluetooth transfer.',
      specifications: {
        Sensor: '24.2MP APS-C CMOS Sensor',
        Video: '4K UHD at 30fps / Full HD 120fps',
        Autofocus: 'Dual Pixel CMOS AF II',
        Weight: '375g Body Only',
      },
      images: [
        '/images/products/canon-dslr-camera-1.jpg',
        '/images/products/canon-dslr-camera-2.jpg',
      ],
      sold_quantity: 33,
    },
    {
      sku: 'ELC-SAM-TABS9',
      name: 'Samsung Galaxy Tab S9 FE+ 12.4" 128GB Wi-Fi Tablet with S Pen',
      brand: 'Samsung',
      categorySlug: 'electronics',
      subcategory: 'Tablets',
      original_price: 55999,
      discount_percentage: 25,
      stock_quantity: 22,
      is_trending: true,
      seller_name: 'STPL Exclusive Online',
      delivery_days: 2,
      description:
        'Includes IP68 S Pen in the box! Features 90Hz WQXGA display, dual AKG speakers with Dolby Atmos, Exynos 1380 processor, and 10,090 mAh battery.',
      specifications: {
        Display: '12.4-inch 90Hz LCD',
        Stylus: 'IP68 S Pen Included in Box',
        Memory: '8 GB RAM | 128 GB (Expandable 1TB)',
        Battery: '10,090 mAh',
      },
      images: [
        '/images/products/galaxy-tab-s8-1.webp',
        '/images/products/galaxy-tab-s8-2.webp',
        '/images/products/galaxy-tab-s8-3.webp',
        '/images/products/galaxy-tab-s8-4.webp',
      ],
      sold_quantity: 57,
    },

    // FASHION
    {
      sku: 'FSH-ALN-SHRT1',
      name: "Allen Solly Men's 100% Cotton Slim Fit Checkered Casual Shirt",
      brand: 'Allen Solly',
      categorySlug: 'fashion',
      subcategory: "Men's Clothing",
      original_price: 2499,
      discount_percentage: 44,
      stock_quantity: 85,
      is_best_seller: true,
      is_todays_deal: true,
      seller_name: 'Aditya Birla Fashion Retail',
      delivery_days: 2,
      warranty_info: '30 Days Easy Exchange',
      description:
        'Breathable combed cotton woven shirt crafted for Indian weather. Versatile checkered pattern pairs seamlessly with chinos or denim for office and weekend wear.',
      specifications: {
        Fabric: '100% Pure Combed Cotton',
        Fit: 'Slim Fit',
        Sleeve: 'Full Sleeve with Button Cuffs',
        WashCare: 'Machine Wash Cold',
      },
      images: [
        '/images/products/mens-plaid-shirt-1.webp',
        '/images/products/mens-plaid-shirt-2.webp',
        '/images/products/mens-plaid-shirt-3.webp',
        '/images/products/mens-plaid-shirt-4.webp',
      ],
      sold_quantity: 215,
    },
    {
      sku: 'FSH-RAY-SHRT2',
      name: "Raymond Men's Classic Tartan Formal & Smart-Casual Shirt",
      brand: 'Raymond',
      categorySlug: 'fashion',
      subcategory: "Men's Clothing",
      original_price: 2799,
      discount_percentage: 39,
      stock_quantity: 62,
      is_trending: true,
      seller_name: 'Raymond Apparel Official',
      delivery_days: 2,
      description:
        'Crisp tailored cotton-rich weave with signature spread collar and wrinkle-resistant finish. Designed for effortless all-day polish.',
      specifications: {
        Fabric: '100% Egyptian Cotton Blend',
        Collar: 'Classic Spread Collar',
        Fit: 'Tailored Regular Fit',
      },
      images: [
        '/images/products/mens-check-shirt-1.webp',
        '/images/products/mens-check-shirt-2.webp',
        '/images/products/mens-check-shirt-3.webp',
        '/images/products/mens-check-shirt-4.webp',
      ],
      sold_quantity: 140,
    },
    {
      sku: 'FSH-FAB-WMN01',
      name: "Fabindia Women's Festive Tailored Co-ord & Jacket Set",
      brand: 'Fabindia',
      categorySlug: 'fashion',
      subcategory: "Women's Clothing",
      original_price: 5499,
      discount_percentage: 35,
      stock_quantity: 38,
      is_featured: true,
      is_trending: true,
      seller_name: 'Fabindia Official Store',
      delivery_days: 2,
      description:
        'Contemporary tailored silhouette crafted with breathable blended cotton fabric, crisp lapels, and refined everyday elegance.',
      specifications: {
        Material: 'Cotton Viscose Blend',
        Occasion: 'Festive & Smart Formal',
        Care: 'Gentle Hand Wash / Dry Clean',
      },
      images: [
        '/images/products/womens-suit-dress-1.webp',
        '/images/products/womens-suit-dress-2.webp',
        '/images/products/womens-suit-dress-3.webp',
        '/images/products/womens-suit-dress-4.webp',
      ],
      sold_quantity: 92,
    },
    {
      sku: 'FSH-BIBA-DRS2',
      name: "Biba Women's A-Line Pleated Midi Dress - Classic Everyday Edit",
      brand: 'Biba',
      categorySlug: 'fashion',
      subcategory: "Women's Clothing",
      original_price: 3299,
      discount_percentage: 42,
      stock_quantity: 44,
      is_todays_deal: true,
      seller_name: 'Biba Apparels Pvt Ltd',
      delivery_days: 2,
      description:
        'Flattering A-line flare with soft inner lining, breathable fabric, and effortless day-to-evening styling.',
      specifications: {
        Fabric: 'Soft Crepe Cotton',
        Length: 'Midi Length',
        Fit: 'Regular Comfort Fit',
      },
      images: [
        '/images/products/womens-dress-pea-1.webp',
        '/images/products/womens-dress-pea-2.webp',
        '/images/products/womens-dress-pea-3.webp',
        '/images/products/womens-dress-pea-4.webp',
      ],
      sold_quantity: 112,
    },
    {
      sku: 'FSH-NIK-AJ1',
      name: 'Nike Court Vision / Air High-Top Sneakers - Red & Black Edition',
      brand: 'Nike',
      categorySlug: 'fashion',
      subcategory: 'Shoes & Sneakers',
      original_price: 10795,
      discount_percentage: 20,
      stock_quantity: 31,
      is_featured: true,
      is_best_seller: true,
      is_trending: true,
      seller_name: 'Nike India Official',
      delivery_days: 2,
      description:
        'Iconic street-court high-top sneakers featuring genuine leather overlays, perforated toe box, cushioned Air midsole, and pivot-circle rubber traction outsole.',
      specifications: {
        Upper: 'Full-Grain Leather & Synthetic',
        Sole: 'Encapsulated Air Cushioning + Rubber Outsole',
        Closure: 'Lace-Up High Top',
      },
      images: [
        '/images/products/nike-air-jordan-1.webp',
        '/images/products/nike-air-jordan-2.webp',
        '/images/products/nike-air-jordan-3.webp',
        '/images/products/nike-air-jordan-4.webp',
      ],
      sold_quantity: 184,
    },
    {
      sku: 'FSH-PUM-RIDER',
      name: "Puma Future Rider Play On Men's Retro Running Sneakers",
      brand: 'Puma',
      categorySlug: 'fashion',
      subcategory: 'Shoes & Sneakers',
      original_price: 6999,
      discount_percentage: 45,
      stock_quantity: 48,
      is_todays_deal: true,
      is_flash_sale: true,
      seller_name: 'PUMA Sports India',
      delivery_days: 2,
      description:
        'Ultra-lightweight nylon and suede upper paired with shock-absorbing Federbein outsole and Rider Foam midsole for all-day urban comfort.',
      specifications: {
        Upper: 'Breathable Ripstop Mesh + Suede Overlays',
        Midsole: 'IMEVA Rider Foam',
        Weight: '310g per shoe',
      },
      images: [
        '/images/products/puma-future-rider-1.webp',
        '/images/products/puma-future-rider-2.webp',
        '/images/products/puma-future-rider-3.webp',
        '/images/products/puma-future-rider-4.webp',
      ],
      sold_quantity: 230,
    },
    {
      sku: 'FSH-WLD-BPK1',
      name: 'Wildcraft Minimalist 28L Vegan Leather Laptop Backpack (15.6" Sleeve)',
      brand: 'Wildcraft',
      categorySlug: 'fashion',
      subcategory: 'Bags & Accessories',
      original_price: 2999,
      discount_percentage: 50,
      stock_quantity: 95,
      is_best_seller: true,
      seller_name: 'Wildcraft India Pvt Ltd',
      delivery_days: 2,
      warranty_info: '5 Years Wildcraft India Warranty',
      description:
        'Water-resistant textured faux leather backpack with padded 15.6-inch laptop compartment, ergonomic shoulder straps, and anti-theft rear zip pocket.',
      specifications: {
        Capacity: '28 Litres',
        LaptopCompatibility: 'Up to 15.6 inches',
        Material: 'Water-Resistant PU Vegan Leather',
      },
      images: [
        '/images/products/leather-backpack-1.webp',
        '/images/products/leather-backpack-2.webp',
        '/images/products/leather-backpack-3.webp',
      ],
      sold_quantity: 280,
    },
    {
      sku: 'FSH-HID-BAG2',
      name: "Hidesign Women's Handcrafted Genuine Leather Tote Handbag",
      brand: 'Hidesign',
      categorySlug: 'fashion',
      subcategory: 'Bags & Accessories',
      original_price: 6495,
      discount_percentage: 30,
      stock_quantity: 26,
      is_trending: true,
      seller_name: 'Hidesign India Official',
      delivery_days: 2,
      description:
        'Vegetable-tanned full-grain leather handbag with solid brass fittings, spacious zip compartments, and detachable shoulder strap.',
      specifications: {
        Material: '100% Vegetable-Tanned Genuine Leather',
        Hardware: 'Solid Sand-Cast Brass',
        Compartments: '2 Main + Zip Organizer',
      },
      images: [
        '/images/products/womens-leather-bag-1.webp',
        '/images/products/womens-leather-bag-2.webp',
        '/images/products/womens-leather-bag-3.webp',
      ],
      sold_quantity: 74,
    },
    {
      sku: 'FSH-TIT-WTC1',
      name: "Titan Neo Splash Men's Brown Leather Analog Chronograph Watch",
      brand: 'Titan',
      categorySlug: 'fashion',
      subcategory: 'Watches',
      original_price: 5995,
      discount_percentage: 25,
      stock_quantity: 41,
      is_best_seller: true,
      seller_name: 'Titan Company Ltd',
      delivery_days: 1,
      warranty_info: '24 Months Titan Pan-India Warranty',
      description:
        'Classic Indian heritage craftsmanship. Stainless steel case with scratch-resistant mineral glass, genuine brown leather strap, and 50m water resistance.',
      specifications: {
        Movement: 'Precision Japanese Quartz',
        WaterResistance: '50 Meters (5 ATM)',
        Strap: 'Genuine Stitched Calfskin Leather',
        CaseDiameter: '42 mm',
      },
      images: [
        '/images/products/mens-leather-watch-1.webp',
        '/images/products/mens-leather-watch-2.webp',
        '/images/products/mens-leather-watch-3.webp',
      ],
      sold_quantity: 165,
    },

    // HOME & KITCHEN
    {
      sku: 'HMK-WAK-CHR1',
      name: 'Wakefit Gravita Ergonomic High-Back Office & Study Chair',
      brand: 'Wakefit',
      categorySlug: 'home-kitchen',
      subcategory: 'Furniture',
      original_price: 12999,
      discount_percentage: 38,
      stock_quantity: 30,
      is_best_seller: true,
      is_todays_deal: true,
      seller_name: 'Wakefit Innovations India',
      delivery_days: 3,
      warranty_info: '3 Years Wakefit Manufacturer Warranty',
      description:
        'Engineered for long WFH hours. Features breathable lumbar support, 3D adjustable armrests, Class-4 heavy-duty hydraulic gas lift, and synchro-tilt lock.',
      specifications: {
        WeightCapacity: '125 kg Max Load',
        Mechanism: 'Multi-Lock Synchro Tilt',
        Frame: 'Heavy-Duty Chrome Base + Nylon Casters',
        Warranty: '3 Years Comprehensive',
      },
      images: [
        '/images/products/ergonomic-chair-1.webp',
        '/images/products/ergonomic-chair-2.webp',
        '/images/products/ergonomic-chair-3.webp',
      ],
      sold_quantity: 198,
    },
    {
      sku: 'HMK-PEP-SOF1',
      name: 'Wakefit Solimo 3-Seater Modern Velvet Living Room Sofa',
      brand: 'Wakefit',
      categorySlug: 'home-kitchen',
      subcategory: 'Furniture',
      original_price: 38999,
      discount_percentage: 31,
      stock_quantity: 8,
      low_stock_threshold: 10,
      is_featured: true,
      seller_name: 'Wakefit Innovations India',
      delivery_days: 4,
      warranty_info: '3 Years Frame & Foam Warranty',
      description:
        'Solid neem wood frame paired with 32-density responsive memory foam cushions and stain-resistant upholstery. Free doorstep assembly in major Indian cities.',
      specifications: {
        SeatingCapacity: '3 Adults',
        FrameMaterial: 'Seasoned Neem & Pine Wood',
        Dimensions: '205 cm x 86 cm x 82 cm',
      },
      images: [
        '/images/products/living-room-sofa-1.webp',
        '/images/products/living-room-sofa-2.webp',
        '/images/products/living-room-sofa-3.webp',
      ],
      sold_quantity: 42,
    },
    {
      sku: 'HMK-PHL-BLD1',
      name: 'Philips HL7756/00 750W Pro Mixer Grinder & Smoothie Blender',
      brand: 'Philips India',
      categorySlug: 'home-kitchen',
      subcategory: 'Kitchen Appliances',
      original_price: 5495,
      discount_percentage: 36,
      stock_quantity: 64,
      is_best_seller: true,
      is_todays_deal: true,
      seller_name: 'Philips Domestic Appliances India',
      delivery_days: 1,
      warranty_info: '2 Years Product & 5 Years Motor Warranty',
      description:
        'Powerful 750W Turbo copper motor built for tough Indian masalas, chutneys, smoothies, and batters. Advanced air ventilation prevents overheating.',
      specifications: {
        Power: '750 Watts Pure Copper Motor',
        Voltage: '230V AC, 50Hz (Indian Plug)',
        SpeedSettings: '3 Speed + Pulse',
        Safety: 'Auto Cut-off Overload Protection',
      },
      images: [
        '/images/products/kitchen-blender-1.webp',
        '/images/products/kitchen-blender-2.webp',
        '/images/products/kitchen-blender-3.webp',
        '/images/products/kitchen-blender-4.webp',
      ],
      sold_quantity: 390,
    },
    {
      sku: 'HMK-PRS-IND1',
      name: 'Prestige PIC 20.0 1600W Digital Induction Cooktop with Indian Menu Presets',
      brand: 'Prestige',
      categorySlug: 'home-kitchen',
      subcategory: 'Kitchen Appliances',
      original_price: 3995,
      discount_percentage: 45,
      stock_quantity: 90,
      is_best_seller: true,
      is_flash_sale: true,
      seller_name: 'TTK Prestige Official',
      delivery_days: 1,
      warranty_info: '1 Year TTK Prestige India Warranty',
      description:
        'Specially tailored for Indian cooking with one-touch presets for Roti/Dosa, Idli, Curry, Boil Milk, and Deep Fry. Automatic voltage regulator & anti-magnetic wall.',
      specifications: {
        Wattage: '1600 Watts',
        Presets: '7 Indian Cooking Presets',
        Surface: 'High-Grade Micro Crystal Glass',
        VoltageProtection: 'Up to 270V Surge Protection',
      },
      images: [
        '/images/products/electric-induction-stove-1.webp',
        '/images/products/electric-induction-stove-2.webp',
        '/images/products/electric-induction-stove-3.webp',
        '/images/products/electric-induction-stove-4.webp',
      ],
      sold_quantity: 440,
    },
    {
      sku: 'HMK-LG-MWO28',
      name: 'IFB / LG 28L Convection Microwave & Air Fryer Oven (Black Mirror)',
      brand: 'IFB',
      categorySlug: 'home-kitchen',
      subcategory: 'Kitchen Appliances',
      original_price: 16990,
      discount_percentage: 24,
      stock_quantity: 23,
      is_featured: true,
      seller_name: 'IFB Industries India',
      delivery_days: 2,
      warranty_info: '1 Year Comprehensive + 3 Years Magnetron',
      description:
        'Bake, grill, reheat, and oil-free air fry with 101 Indian auto-cook menus including Paneer Tikka, Tandoori Roti, and Cake.',
      specifications: {
        Capacity: '28 Litres (Ideal for 4-6 Members)',
        Cavity: 'Stainless Steel Hygiene Cavity',
        AutoCook: '101 Indian & Continental Menus',
      },
      images: [
        '/images/products/microwave-oven-1.webp',
        '/images/products/microwave-oven-2.webp',
        '/images/products/microwave-oven-3.webp',
        '/images/products/microwave-oven-4.webp',
      ],
      sold_quantity: 89,
    },
    {
      sku: 'HMK-WIP-LMP1',
      name: 'Wipro Garnet 9W Smart Touch LED Desk & Bedside Table Lamp',
      brand: 'Wipro',
      categorySlug: 'home-kitchen',
      subcategory: 'Lighting',
      original_price: 2199,
      discount_percentage: 41,
      stock_quantity: 78,
      is_todays_deal: true,
      seller_name: 'Wipro Consumer Lighting',
      delivery_days: 1,
      description:
        '3-grade touch dimming (Warm White, Neutral, Cool Day Light) with flicker-free eye-care diffuser. Ideal for study desks and bedrooms.',
      specifications: {
        Wattage: '9W High-CRI LED',
        ColorModes: '3000K / 4000K / 6500K',
        Control: 'Capacitive Touch Sensor',
      },
      images: ['/images/products/table-lamp-1.webp'],
      sold_quantity: 175,
    },
    {
      sku: 'HMK-CHO-POT1',
      name: 'Chumbak Handcrafted Ceramic Indoor Planter Pot with Wooden Stand',
      brand: 'Chumbak',
      categorySlug: 'home-kitchen',
      subcategory: 'Home Decor',
      original_price: 1499,
      discount_percentage: 33,
      stock_quantity: 55,
      is_trending: true,
      seller_name: 'Chumbak Design Pvt Ltd',
      delivery_days: 2,
      description:
        'Kiln-fired glazed ceramic planter with natural drainage hole and bamboo stand. Elevates living room corners, balconies, and office desks.',
      specifications: {
        Material: 'Glazed Ceramic + Bamboo Stand',
        Dimensions: '16 cm Diameter x 18 cm Height',
      },
      images: [
        '/images/products/ceramic-plant-pot-1.webp',
        '/images/products/ceramic-plant-pot-2.webp',
        '/images/products/ceramic-plant-pot-3.webp',
        '/images/products/ceramic-plant-pot-4.webp',
      ],
      sold_quantity: 120,
    },

    // BEAUTY & PERSONAL CARE
    {
      sku: 'BTY-CK-PRF1',
      name: 'Calvin Klein CK One Eau de Toilette Unisex Luxury Perfume (100 ml)',
      brand: 'Calvin Klein',
      categorySlug: 'beauty-personal-care',
      subcategory: 'Perfumes',
      original_price: 5400,
      discount_percentage: 35,
      stock_quantity: 47,
      is_best_seller: true,
      is_featured: true,
      seller_name: 'Luxe Fragrance India',
      delivery_days: 2,
      return_policy: 'Non-Returnable Hygiene Product (Damaged Replaced)',
      description:
        'Iconic crisp, citrus-green tea unisex fragrance with notes of bergamot, cardamom, fresh pineapple, and warm amber musk. Long-lasting everyday wear.',
      specifications: {
        Volume: '100 ml',
        Concentration: 'Eau de Toilette (EDT)',
        Notes: 'Bergamot, Green Tea, Amber Musk',
      },
      images: [
        '/images/products/ck-one-perfume-1.webp',
        '/images/products/ck-one-perfume-2.webp',
        '/images/products/ck-one-perfume-3.webp',
      ],
      sold_quantity: 204,
    },
    {
      sku: 'BTY-PHL-TRM1',
      name: 'Philips BT3231/15 Smart Beard Trimmer with 20 Lock-in Length Settings',
      brand: 'Philips India',
      categorySlug: 'beauty-personal-care',
      subcategory: 'Grooming',
      original_price: 2295,
      discount_percentage: 30,
      stock_quantity: 110,
      is_best_seller: true,
      is_todays_deal: true,
      seller_name: 'Philips Personal Health India',
      delivery_days: 1,
      warranty_info: '2 Years Worldwide Warranty',
      description:
        'DuraPower technology for 4x longer battery life (60 mins cordless use), self-sharpening titanium-coated blades, and Lift & Trim comb system.',
      specifications: {
        RunTime: '60 Minutes Cordless',
        LengthSettings: '0.5mm to 10mm (20 Settings)',
        Blades: 'Self-Sharpening Skin-Friendly Steel',
      },
      images: ['/images/products/beard-trimmer-1.jpg'],
      sold_quantity: 530,
    },
    {
      sku: 'BTY-MIN-LOT1',
      name: 'Minimalist & Vaseline Deep Hydrating Daily Body & Face Moisturiser (400 ml)',
      brand: 'Minimalist',
      categorySlug: 'beauty-personal-care',
      subcategory: 'Skincare',
      original_price: 599,
      discount_percentage: 25,
      stock_quantity: 140,
      is_todays_deal: true,
      seller_name: 'Uprising Science Pvt Ltd',
      delivery_days: 1,
      description:
        'Non-greasy dermatologist-tested formula enriched with Vitamin B3 (Niacinamide) and Hyaluronic Moisture Lock for 24-hour hydration in humid and dry Indian climates.',
      specifications: {
        Volume: '400 ml',
        SkinType: 'All Skin Types',
        KeyActives: 'Niacinamide + Glycerin',
      },
      images: [
        '/images/products/vaseline-skincare-lotion-1.webp',
        '/images/products/vaseline-skincare-lotion-2.webp',
        '/images/products/vaseline-skincare-lotion-3.webp',
      ],
      sold_quantity: 340,
    },
    {
      sku: 'BTY-OLY-SHW1',
      name: 'Olay Ultra Moisture Shea Butter Nourishing Body Wash (650 ml)',
      brand: 'Olay',
      categorySlug: 'beauty-personal-care',
      subcategory: 'Skincare',
      original_price: 799,
      discount_percentage: 28,
      stock_quantity: 82,
      seller_name: 'P&G Hygiene India',
      delivery_days: 2,
      description:
        'Rich creamy lather infused with Vitamin B3 Complex and natural Shea Butter that deeply cleanses while locking in skin moisture.',
      specifications: {
        Volume: '650 ml',
        Formula: 'Paraben-Free with Vitamin B3',
      },
      images: [
        '/images/products/olay-body-wash-1.webp',
        '/images/products/olay-body-wash-2.webp',
        '/images/products/olay-body-wash-3.webp',
      ],
      sold_quantity: 155,
    },
    {
      sku: 'BTY-NYK-LIP1',
      name: 'Nykaa So Matte! Creamy Long-Wear Crimson Lipstick (4.2g)',
      brand: 'Nykaa',
      categorySlug: 'beauty-personal-care',
      subcategory: 'Makeup',
      original_price: 499,
      discount_percentage: 20,
      stock_quantity: 125,
      is_trending: true,
      seller_name: 'Nykaa E-Retail Pvt Ltd',
      delivery_days: 1,
      description:
        'One-stroke intense pigment with rich matte finish enriched with Vitamin E and Jojoba oil so lips never feel dry.',
      specifications: {
        Finish: 'Velvet Matte',
        Weight: '4.2 g',
        CrueltyFree: '100% Cruelty-Free & Paraben-Free',
      },
      images: ['/images/products/matte-lipstick-1.webp'],
      sold_quantity: 270,
    },

    // SPORTS & FITNESS
    {
      sku: 'SPT-CMP-RUN1',
      name: "Campus / Nike Revolution Running & Gym Training Shoes (Men's)",
      brand: 'Campus',
      categorySlug: 'sports-fitness',
      subcategory: 'Sports Shoes',
      original_price: 3499,
      discount_percentage: 43,
      stock_quantity: 70,
      is_best_seller: true,
      is_todays_deal: true,
      seller_name: 'Campus Activewear Ltd',
      delivery_days: 2,
      description:
        'Breathable engineered knit mesh upper with YogaMax memory foam insole and high-grip Phylon outsole built for road running, treadmill, and gym training.',
      specifications: {
        Sole: 'High-Rebound EVA Phylon',
        Upper: 'Breathable Jacquard Mesh',
        Weight: '260g Lightweight Build',
      },
      images: ['/images/products/running-shoes-sports-1.jpg'],
      sold_quantity: 315,
    },
    {
      sku: 'SPT-BLD-DMB1',
      name: 'Boldfit Rubber Coated Hex Dumbbell Pair Set (2 x 5kg = 10kg Total)',
      brand: 'Boldfit',
      categorySlug: 'sports-fitness',
      subcategory: 'Gym Equipment',
      original_price: 2999,
      discount_percentage: 50,
      stock_quantity: 45,
      is_best_seller: true,
      is_flash_sale: true,
      seller_name: 'Boldfit Sports India',
      delivery_days: 2,
      description:
        'Anti-roll hexagonal heads with protective virgin rubber coating that shields home floors, paired with ergonomic knurled chrome handles.',
      specifications: {
        Weight: '10 kg Total (Pair of 5 kg)',
        Material: 'Cast Iron Core + Virgin Rubber Coating',
        Grip: 'Anti-Slip Knurled Chrome Handle',
      },
      images: ['/images/products/gym-dumbbells-1.jpg'],
      sold_quantity: 260,
    },
    {
      sku: 'SPT-BLD-YOG1',
      name: 'Boldfit 6mm Anti-Skid TPE Yoga & Exercise Mat with Carry Bag',
      brand: 'Boldfit',
      categorySlug: 'sports-fitness',
      subcategory: 'Fitness Accessories',
      original_price: 1499,
      discount_percentage: 53,
      stock_quantity: 120,
      is_todays_deal: true,
      seller_name: 'Boldfit Sports India',
      delivery_days: 1,
      description:
        'Eco-friendly dual-layer non-slip TPE foam yoga mat (183cm x 61cm) with alignment texture and sweat-resistant washable surface.',
      specifications: {
        Thickness: '6 mm High-Density Cushion',
        Dimensions: '183 cm x 61 cm',
        Material: 'Eco-Friendly Odorless TPE',
      },
      images: ['/images/products/yoga-mat-1.jpg'],
      sold_quantity: 410,
    },
    {
      sku: 'SPT-SG-CRK1',
      name: 'SG Scorer Classic Kashmir Willow Full-Size Cricket Bat with Cover',
      brand: 'SG Cricket',
      categorySlug: 'sports-fitness',
      subcategory: 'Cricket & Outdoor',
      original_price: 2699,
      discount_percentage: 30,
      stock_quantity: 36,
      is_featured: true,
      seller_name: 'Sanspareils Greenlands Official',
      delivery_days: 2,
      description:
        'Handcrafted Kashmir Willow blade with thick edges, curved blade sweet spot, and Singapore cane handle with shock-absorbing grip.',
      specifications: {
        WillowGrade: 'Seasoned Kashmir Willow',
        Size: 'Short Handle (Full Adult Size)',
        Weight: '1160 - 1200 grams',
      },
      images: ['/images/products/cricket-bat-1.webp'],
      sold_quantity: 188,
    },
    {
      sku: 'SPT-NIV-FTB1',
      name: 'Nivia Shining Star Hand-Stitched Size 5 Match Football (All Weather)',
      brand: 'Nivia',
      categorySlug: 'sports-fitness',
      subcategory: 'Cricket & Outdoor',
      original_price: 999,
      discount_percentage: 35,
      stock_quantity: 88,
      seller_name: 'Nivia Sports Jalandhar',
      delivery_days: 2,
      description:
        'AIFF-inspired 32-panel rubberised hand-stitched football with butyl bladder for superior air retention on grass and turf.',
      specifications: {
        Size: 'Size 5 (Official Match Size)',
        Panels: '32-Panel Hand Stitched',
        Bladder: 'High-Retention Butyl',
      },
      images: ['/images/products/football-pro-1.webp'],
      sold_quantity: 224,
    },

    // BOOKS
    {
      sku: 'BOK-PNG-ATM1',
      name: 'Atomic Habits: An Easy & Proven Way to Build Good Habits (Paperback)',
      brand: 'Penguin India',
      categorySlug: 'books',
      subcategory: 'Self-Help',
      original_price: 799,
      discount_percentage: 44,
      stock_quantity: 210,
      is_featured: true,
      is_best_seller: true,
      is_todays_deal: true,
      seller_name: 'uRead Store India',
      delivery_days: 1,
      return_policy: '10 Days Replacement Only',
      warranty_info: 'Original Publisher Edition',
      description:
        '#1 New York Times & Indian Bestseller by James Clear. Practical 1% daily improvement framework backed by psychology and neuroscience.',
      specifications: {
        Author: 'James Clear',
        Binding: 'Paperback (320 Pages)',
        Publisher: 'Penguin Random House India',
        ISBN: '9780735211292',
      },
      images: ['/images/products/book-atomic-habits-1.jpg'],
      sold_quantity: 980,
    },
    {
      sku: 'BOK-JAI-PSY1',
      name: 'The Psychology of Money by Morgan Housel (Indian Paperback Edition)',
      brand: 'Jaico Publishing',
      categorySlug: 'books',
      subcategory: 'Finance & Investing',
      original_price: 499,
      discount_percentage: 40,
      stock_quantity: 185,
      is_best_seller: true,
      is_todays_deal: true,
      is_trending: true,
      seller_name: 'uRead Store India',
      delivery_days: 1,
      return_policy: '10 Days Replacement Only',
      warranty_info: 'Original Publisher Edition',
      description:
        'Timeless lessons on wealth, greed, and happiness. Explains why doing well with money depends on behaviour rather than spreadsheets.',
      specifications: {
        Author: 'Morgan Housel',
        Binding: 'Paperback (256 Pages)',
        Publisher: 'Jaico Publishing House',
        ISBN: '9780857197689',
      },
      images: ['/images/products/book-psychology-of-money-1.jpg'],
      sold_quantity: 840,
    },
    {
      sku: 'BOK-PNG-IKI1',
      name: 'Ikigai: The Japanese Secret to a Long and Happy Life (Hardcover)',
      brand: 'Penguin India',
      categorySlug: 'books',
      subcategory: 'Mindfulness',
      original_price: 599,
      discount_percentage: 42,
      stock_quantity: 130,
      is_best_seller: true,
      seller_name: 'uRead Store India',
      delivery_days: 1,
      return_policy: '10 Days Replacement Only',
      warranty_info: 'Original Hardcover Edition',
      description:
        'Discover the lifestyle principles of Okinawa centenarians—finding purpose, joyful community, mindful nutrition, and flow in everyday work.',
      specifications: {
        Author: 'Héctor García & Francesc Miralles',
        Binding: 'Hardcover (208 Pages)',
        Publisher: 'Penguin Books India',
        ISBN: '9780143130727',
      },
      images: ['/images/products/book-ikigai-1.jpg'],
      sold_quantity: 670,
    },
    {
      sku: 'BOK-PLA-RDP1',
      name: 'Rich Dad Poor Dad by Robert T. Kiyosaki (25th Anniversary Edition)',
      brand: 'Plata Publishing',
      categorySlug: 'books',
      subcategory: 'Finance & Investing',
      original_price: 499,
      discount_percentage: 35,
      stock_quantity: 160,
      is_trending: true,
      seller_name: 'uRead Store India',
      delivery_days: 2,
      return_policy: '10 Days Replacement Only',
      warranty_info: 'Original Publisher Edition',
      description:
        'What the rich teach their kids about money that the poor and middle class do not. Classic primer on assets, liabilities, and financial literacy.',
      specifications: {
        Author: 'Robert T. Kiyosaki',
        Binding: 'Paperback (336 Pages)',
        ISBN: '9781612680194',
      },
      images: ['/images/products/book-rich-dad-poor-dad-1.jpg'],
      sold_quantity: 590,
    },

    // ADDITIONAL CATALOG EXPANSION
    {
      sku: 'ELC-APL-HPM1',
      name: 'Apple HomePod Mini Smart Speaker with Siri & 360° Spatial Audio',
      brand: 'Apple',
      categorySlug: 'electronics',
      subcategory: 'Headphones & Audio',
      original_price: 10900,
      discount_percentage: 12,
      stock_quantity: 38,
      is_featured: true,
      is_trending: true,
      seller_name: 'Appario Retail Pvt Ltd',
      delivery_days: 1,
      description:
        'Compact room-filling 360-degree acoustic waveguide powered by the Apple S5 chip with Intercom, HomeKit hub, and seamless iPhone handoff.',
      specifications: {
        Audio: '360° Computational Audio',
        Microphones: '4 Far-Field Siri Mics',
        Connectivity: 'Wi-Fi 802.11n, Bluetooth 5.0, UWB',
      },
      images: ['/images/products/homepod-mini-1.webp'],
      sold_quantity: 115,
    },
    {
      sku: 'ELC-APL-MGS1',
      name: 'Ambrane / Apple MagSafe 10,000mAh Magnetic Wireless Power Bank',
      brand: 'Ambrane',
      categorySlug: 'electronics',
      subcategory: 'Smartphones',
      original_price: 3999,
      discount_percentage: 38,
      stock_quantity: 95,
      is_todays_deal: true,
      is_best_seller: true,
      seller_name: 'Ambrane India Official',
      delivery_days: 1,
      description:
        'Snap-on 15W MagSafe wireless charging + 20W USB-C PD wired fast charge in a pocket-sized matte shell.',
      specifications: {
        Capacity: '10,000 mAh Li-Polymer',
        WirelessOutput: '15W MagSafe Magnetic',
        WiredOutput: '20W USB-C Power Delivery',
      },
      images: [
        '/images/products/magsafe-powerbank-1.webp',
        '/images/products/magsafe-powerbank-2.webp',
      ],
      sold_quantity: 290,
    },
    {
      sku: 'ELC-APL-IPM6',
      name: 'Apple iPad Mini (6th Gen) 8.3" Liquid Retina Wi-Fi 64GB - Starlight',
      brand: 'Apple',
      categorySlug: 'electronics',
      subcategory: 'Tablets',
      original_price: 49900,
      discount_percentage: 10,
      stock_quantity: 21,
      is_featured: true,
      seller_name: 'Appario Retail Pvt Ltd',
      delivery_days: 2,
      description:
        'Portable powerhouse with A15 Bionic chip, 8.3-inch Liquid Retina True Tone display, Touch ID, USB-C, and Apple Pencil (2nd gen) support.',
      specifications: {
        Display: '8.3-inch Liquid Retina',
        Chip: 'Apple A15 Bionic',
        Storage: '64 GB',
      },
      images: [
        '/images/products/ipad-mini-1.webp',
        '/images/products/ipad-mini-2.webp',
        '/images/products/ipad-mini-3.webp',
      ],
      sold_quantity: 74,
    },
    {
      sku: 'ELC-LEN-YOG1',
      name: 'Lenovo Yoga 2-in-1 Touchscreen Ultrabook Intel Core i7 (16GB/512GB)',
      brand: 'Lenovo',
      categorySlug: 'electronics',
      subcategory: 'Laptops',
      original_price: 94990,
      discount_percentage: 21,
      stock_quantity: 17,
      is_trending: true,
      seller_name: 'Clicktech Retail Pvt Ltd',
      delivery_days: 2,
      description:
        '360-degree convertible aluminum laptop with Dolby Vision touch display, rapid charge battery, and stylus support.',
      specifications: {
        Processor: 'Intel Core i7 13th Gen',
        RAM: '16 GB LPDDR5',
        Storage: '512 GB NVMe SSD',
      },
      images: [
        '/images/products/lenovo-yoga-laptop-1.webp',
        '/images/products/lenovo-yoga-laptop-2.webp',
        '/images/products/lenovo-yoga-laptop-3.webp',
      ],
      sold_quantity: 52,
    },
    {
      sku: 'FSH-TIT-SLV1',
      name: "Titan Edge / Heritage Men's Silver Dial Stainless Steel Dress Watch",
      brand: 'Titan',
      categorySlug: 'fashion',
      subcategory: 'Watches',
      original_price: 11995,
      discount_percentage: 22,
      stock_quantity: 33,
      is_featured: true,
      seller_name: 'Titan Company Ltd',
      delivery_days: 1,
      description:
        'Precision automatic-inspired dial with sapphire crystal clarity, butterfly clasp bracelet, and 50m water resistance.',
      specifications: {
        CaseMaterial: '316L Stainless Steel',
        WaterResistance: '50 Meters',
        DialColor: 'Sunray Silver',
      },
      images: [
        '/images/products/dress-watch-silver-1.webp',
        '/images/products/dress-watch-silver-2.webp',
        '/images/products/dress-watch-silver-3.webp',
      ],
      sold_quantity: 88,
    },
    {
      sku: 'FSH-LAV-BAG1',
      name: "Lavie Luxe Women's Structured Classic Black Tote Handbag",
      brand: 'Lavie',
      categorySlug: 'fashion',
      subcategory: 'Bags & Accessories',
      original_price: 3999,
      discount_percentage: 45,
      stock_quantity: 58,
      is_todays_deal: true,
      is_best_seller: true,
      seller_name: 'Lavie Official India',
      delivery_days: 2,
      description:
        'Roomy pebbled vegan leather tote with triple zippered compartments, gold-tone hardware, and tablet sleeve.',
      specifications: {
        Material: 'Premium Pebble Textured PU',
        Closure: 'Top Zip Closure',
        Dimensions: '34 cm x 13 cm x 27 cm',
      },
      images: [
        '/images/products/womens-black-handbag-1.webp',
        '/images/products/womens-black-handbag-2.webp',
        '/images/products/womens-black-handbag-3.webp',
      ],
      sold_quantity: 195,
    },
    {
      sku: 'FSH-MTR-HEL1',
      name: "Metro / Mochi Women's Cushioned Block Heel Party Sandals",
      brand: 'Metro Shoes',
      categorySlug: 'fashion',
      subcategory: 'Shoes & Sneakers',
      original_price: 3490,
      discount_percentage: 34,
      stock_quantity: 42,
      is_trending: true,
      seller_name: 'Metro Brands Ltd',
      delivery_days: 2,
      description:
        'Comfortable cushioned footbed with 2.5-inch block heel and anti-slip resin outsole tailored for festive evenings and workwear.',
      specifications: {
        HeelHeight: '2.5 Inches Block Heel',
        Upper: 'Soft Synthetic Suede',
        Sole: 'Anti-Skid Resin',
      },
      images: [
        '/images/products/womens-heels-1.webp',
        '/images/products/womens-heels-2.webp',
        '/images/products/womens-heels-3.webp',
      ],
      sold_quantity: 108,
    },
    {
      sku: 'HMK-HWK-WOK1',
      name: 'Hawkins / Prestige Heavy-Gauge Carbon Steel Induction Kadai & Wok (28 cm)',
      brand: 'Hawkins',
      categorySlug: 'home-kitchen',
      subcategory: 'Kitchen Appliances',
      original_price: 2850,
      discount_percentage: 30,
      stock_quantity: 74,
      is_best_seller: true,
      is_todays_deal: true,
      seller_name: 'Hawkins Cookers Official',
      delivery_days: 1,
      description:
        'Pre-seasoned heavy-gauge carbon steel wok for high-flame Indian stir-fries, sabzis, and Indo-Chinese cooking. Works on gas and induction.',
      specifications: {
        Diameter: '28 cm (3.5 Litres)',
        Material: 'Heavy-Gauge Carbon Steel',
        Compatibility: 'Gas Stove & Induction',
      },
      images: ['/images/products/carbon-steel-wok-1.webp'],
      sold_quantity: 270,
    },
    {
      sku: 'HMK-VIN-POT1',
      name: 'Vinod Tri-Ply Stainless Steel Deep Casserole Stockpot with Glass Lid (4L)',
      brand: 'Vinod',
      categorySlug: 'home-kitchen',
      subcategory: 'Kitchen Appliances',
      original_price: 3290,
      discount_percentage: 36,
      stock_quantity: 61,
      seller_name: 'Vinod Cookware India',
      delivery_days: 2,
      description:
        'SAS tri-ply construction prevents food burning while ensuring even heat distribution for biryanis, curries, and soups.',
      specifications: {
        Capacity: '4.0 Litres',
        Material: 'Food-Grade 18/8 Tri-Ply Steel',
        Lid: 'Toughened Glass with Steam Vent',
      },
      images: ['/images/products/steel-pot-glass-lid-1.webp'],
      sold_quantity: 148,
    },
    {
      sku: 'HMK-PEP-TBL1',
      name: 'Pepperfry / Urban Ladder Solid Sheesham Wood Bedside Nightstand',
      brand: 'Urban Ladder',
      categorySlug: 'home-kitchen',
      subcategory: 'Furniture',
      original_price: 11499,
      discount_percentage: 35,
      stock_quantity: 16,
      is_featured: true,
      seller_name: 'Urban Ladder Home Decor',
      delivery_days: 4,
      description:
        'Handcrafted solid wood bedside table with smooth-glide drawer and open lower shelf for books and bedside lamps.',
      specifications: {
        Wood: 'Seasoned Sheesham & Cherry Finish',
        Dimensions: '45 cm x 40 cm x 55 cm',
        Storage: '1 Drawer + 1 Open Shelf',
      },
      images: [
        '/images/products/wooden-bedside-table-1.webp',
        '/images/products/wooden-bedside-table-2.webp',
        '/images/products/wooden-bedside-table-3.webp',
      ],
      sold_quantity: 62,
    },
    {
      sku: 'BTY-BLV-PRF2',
      name: 'Chanel / Bella Vita Noir Reserve Long-Lasting Eau de Parfum (100 ml)',
      brand: 'Bella Vita Luxury',
      categorySlug: 'beauty-personal-care',
      subcategory: 'Perfumes',
      original_price: 4999,
      discount_percentage: 42,
      stock_quantity: 54,
      is_trending: true,
      is_flash_sale: true,
      seller_name: 'Bella Vita Official India',
      delivery_days: 1,
      description:
        'Rich evening extrait featuring grapefruit, rose, patchouli, and sandalwood notes crafted for 10-hour Indian weather longevity.',
      specifications: {
        Volume: '100 ml',
        Type: 'Eau de Parfum (EDP)',
        Occasion: 'Evening & Festive',
      },
      images: [
        '/images/products/noir-luxury-perfume-1.webp',
        '/images/products/noir-luxury-perfume-2.webp',
        '/images/products/noir-luxury-perfume-3.webp',
      ],
      sold_quantity: 190,
    },
    {
      sku: 'BTY-SUG-PAL1',
      name: 'SUGAR Cosmetics Blend The Rules 12-Shade Matte & Shimmer Eyeshadow Palette',
      brand: 'SUGAR Cosmetics',
      categorySlug: 'beauty-personal-care',
      subcategory: 'Makeup',
      original_price: 1199,
      discount_percentage: 25,
      stock_quantity: 88,
      is_todays_deal: true,
      seller_name: 'Vellvette Lifestyle Pvt Ltd',
      delivery_days: 1,
      description:
        'Ultra-pigmented, blendable 12-pan palette with built-in mirror and dual-ended applicator for everyday and bridal looks.',
      specifications: {
        Shades: '12 Rich Matte & Metallic Pans',
        CrueltyFree: '100% Vegan & Cruelty-Free',
      },
      images: ['/images/products/eyeshadow-palette-1.webp'],
      sold_quantity: 235,
    },
    {
      sku: 'SPT-YON-TEN1',
      name: 'Yonex / Cosco Graphite Pro Championship Tennis Racket with Full Cover',
      brand: 'Yonex',
      categorySlug: 'sports-fitness',
      subcategory: 'Cricket & Outdoor',
      original_price: 3499,
      discount_percentage: 31,
      stock_quantity: 44,
      seller_name: 'Sunrise Sports India',
      delivery_days: 2,
      description:
        'Isometric head shape expands the sweet spot by 7%, delivering crisp baseline power and control for intermediate and club players.',
      specifications: {
        Frame: 'Graphite Composite',
        Weight: '285g Strung',
        GripSize: 'G4 (4 1/4 inch)',
      },
      images: ['/images/products/tennis-racket-1.webp'],
      sold_quantity: 120,
    },
    {
      sku: 'SPT-COS-BSK1',
      name: 'Cosco / Nivia Pro Grip Size 7 Indoor & Outdoor Match Basketball',
      brand: 'Cosco',
      categorySlug: 'sports-fitness',
      subcategory: 'Cricket & Outdoor',
      original_price: 1199,
      discount_percentage: 33,
      stock_quantity: 76,
      is_todays_deal: true,
      seller_name: 'Cosco India Official',
      delivery_days: 2,
      description:
        'Deep-pebbled moulded rubber composite shell engineered for concrete, asphalt, and indoor wooden courts.',
      specifications: {
        Size: 'Size 7 (Official Men & Youth)',
        Material: 'High-Grip Moulded Rubber',
      },
      images: ['/images/products/pro-basketball-1.webp'],
      sold_quantity: 185,
    },
    {
      sku: 'BOK-PTH-DPW1',
      name: 'Deep Work: Rules for Focused Success in a Distracted World by Cal Newport',
      brand: 'Hachette India',
      categorySlug: 'books',
      subcategory: 'Self-Help',
      original_price: 599,
      discount_percentage: 38,
      stock_quantity: 145,
      is_best_seller: true,
      seller_name: 'uRead Store India',
      delivery_days: 1,
      return_policy: '10 Days Replacement Only',
      warranty_info: 'Original Publisher Edition',
      description:
        'Actionable training regimen for mastering cognitively demanding work without constant digital distraction.',
      specifications: {
        Author: 'Cal Newport',
        Binding: 'Paperback (304 Pages)',
        ISBN: '9781455586691',
      },
      images: ['/images/products/book-deep-work-1.jpg'],
      sold_quantity: 490,
    },
    {
      sku: 'BOK-HRP-ALC1',
      name: 'The Alchemist by Paulo Coelho (International Bestseller Paperback)',
      brand: 'HarperCollins India',
      categorySlug: 'books',
      subcategory: 'Mindfulness',
      original_price: 399,
      discount_percentage: 35,
      stock_quantity: 195,
      is_best_seller: true,
      is_trending: true,
      seller_name: 'uRead Store India',
      delivery_days: 1,
      return_policy: '10 Days Replacement Only',
      warranty_info: 'Original Publisher Edition',
      description:
        'Modern classic fable about Santiago, an Andalusian shepherd boy who journeys to Egypt in search of his Personal Legend.',
      specifications: {
        Author: 'Paulo Coelho',
        Binding: 'Paperback (192 Pages)',
        ISBN: '9780062315007',
      },
      images: ['/images/products/book-alchemist-1.jpg'],
      sold_quantity: 740,
    },
  ];

  const productIds: number[] = [];
  for (const item of productsSeed) {
    const catId = catIdBySlug.get(item.categorySlug)!;
    const sellingPrice = computeSellingPrice(item.original_price, item.discount_percentage);
    const lowThresh = item.low_stock_threshold ?? 10;
    const avail = computeAvailability(item.stock_quantity, lowThresh);
    const slug = slugify(item.name);

    const r = db
      .prepare(
        `INSERT INTO products (
          sku, name, slug, description, brand, category_id, subcategory,
          original_price, discount_percentage, selling_price, stock_quantity,
          sold_quantity, low_stock_threshold, availability_status,
          is_featured, is_best_seller, is_todays_deal, is_trending, is_flash_sale,
          flash_sale_ends_at, seller_name, delivery_days, return_policy, warranty_info,
          specifications_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        item.sku,
        item.name,
        slug,
        item.description,
        item.brand,
        catId,
        item.subcategory,
        item.original_price,
        item.discount_percentage,
        sellingPrice,
        item.stock_quantity,
        item.sold_quantity ?? 20,
        lowThresh,
        avail,
        item.is_featured ? 1 : 0,
        item.is_best_seller ? 1 : 0,
        item.is_todays_deal ? 1 : 0,
        item.is_trending ? 1 : 0,
        item.is_flash_sale ? 1 : 0,
        item.is_flash_sale ? flashEnd : null,
        item.seller_name || 'BazaarKart Retail India Pvt Ltd',
        item.delivery_days ?? 2,
        item.return_policy || '7 Days Replacement & Return Policy',
        item.warranty_info || '1 Year Manufacturer Warranty',
        JSON.stringify(item.specifications)
      );

    const pid = Number(r.lastInsertRowid);
    productIds.push(pid);

    item.images.forEach((imgUrl, idx) => {
      db.prepare(
        'INSERT INTO product_images (product_id, image_url, is_primary, sort_order) VALUES (?, ?, ?, ?)'
      ).run(pid, imgUrl, idx === 0 ? 1 : 0, idx);
    });

    db.prepare(
      `INSERT INTO inventory_movements (
        product_id, product_name, sku, change_type, quantity_change,
        previous_stock, new_stock, reference, note, created_by
      ) VALUES (?, ?, ?, 'restock', ?, 0, ?, ?, 'Opening catalog inventory', 'system')`
    ).run(pid, item.name, item.sku, item.stock_quantity, item.stock_quantity, item.sku);
  }

  // 5. Realistic Customer Reviews
  const reviewSamples = [
    {
      rating: 5,
      title: 'Genuine product and super fast next-day delivery!',
      comment:
        'Ordered yesterday afternoon in Mumbai and received original sealed packaging by 11 AM today. Quality and finish exceed expectations at this price.',
    },
    {
      rating: 4,
      title: 'Great value for money during the sale',
      comment:
        'Using it for two weeks now. Build quality is solid and works seamlessly. Packaging could have had an extra layer of bubble wrap, otherwise 5 stars.',
    },
    {
      rating: 5,
      title: 'Worth every rupee — highly recommended',
      comment:
        'Compared across several platforms and BazaarKart had the best INR pricing with GST invoice included. Works flawlessly.',
    },
  ];

  const reviewers = [
    { id: cust1Id, name: 'Arjun Sharma' },
    { id: cust2Id, name: 'Priya Nair' },
    { id: cust3Id, name: 'Rohan Deshmukh' },
  ];

  productIds.forEach((pid, idx) => {
    const rev1 = reviewers[idx % 3];
    const rev2 = reviewers[(idx + 1) % 3];
    const s1 = reviewSamples[idx % 3];
    const s2 = reviewSamples[(idx + 1) % 3];

    db.prepare(
      'INSERT INTO reviews (product_id, user_id, user_name, rating, title, comment, verified_purchase, helpful_count) VALUES (?, ?, ?, ?, ?, ?, 1, ?)'
    ).run(pid, rev1.id, rev1.name, s1.rating, s1.title, s1.comment, 12 + (idx % 15));

    db.prepare(
      'INSERT INTO reviews (product_id, user_id, user_name, rating, title, comment, verified_purchase, helpful_count) VALUES (?, ?, ?, ?, ?, ?, 1, ?)'
    ).run(pid, rev2.id, rev2.name, s2.rating, s2.title, s2.comment, 5 + (idx % 9));

    recalculateProductRating(pid);
  });

  // 6. Active Promo Coupons
  const futureDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
  const coupons = [
    {
      code: 'FESTIVE10',
      description: '10% Instant Discount (Max ₹2,000) on orders above ₹1,499',
      discount_type: 'percentage',
      discount_value: 10,
      min_order_amount: 1499,
      max_discount_amount: 2000,
    },
    {
      code: 'WELCOME100',
      description: 'Flat ₹100 OFF on your order above ₹999',
      discount_type: 'flat',
      discount_value: 100,
      min_order_amount: 999,
      max_discount_amount: null,
    },
    {
      code: 'BAZAAR500',
      description: 'Flat ₹500 OFF on Electronics & Home orders above ₹9,999',
      discount_type: 'flat',
      discount_value: 500,
      min_order_amount: 9999,
      max_discount_amount: null,
    },
  ];
  for (const c of coupons) {
    db.prepare(
      `INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_discount_amount, valid_until)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      c.code,
      c.description,
      c.discount_type,
      c.discount_value,
      c.min_order_amount,
      c.max_discount_amount,
      futureDate
    );
  }

  // 7. Seed Realistic Historical Orders across recent 7 days for live Analytics & Order History
  const sampleOrders = [
    {
      userId: cust1Id,
      name: 'Arjun Sharma',
      email: 'arjun.sharma@example.in',
      phone: '9876543210',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400050',
      addr: 'Flat 402, Sea Breeze Apartments, Pali Hill, Bandra West',
      productIndices: [0, 7],
      status: 'Delivered',
      paymentMethod: 'UPI',
      paymentStatus: 'Paid',
      daysAgo: 6,
    },
    {
      userId: cust2Id,
      name: 'Priya Nair',
      email: 'priya.nair@example.in',
      phone: '9845012345',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
      addr: 'No. 18, 12th Main Road, HAL 2nd Stage, Indiranagar',
      productIndices: [5, 19],
      status: 'Delivered',
      paymentMethod: 'Credit Card',
      paymentStatus: 'Paid',
      daysAgo: 4,
    },
    {
      userId: cust3Id,
      name: 'Rohan Deshmukh',
      email: 'rohan.deshmukh@example.in',
      phone: '9765432109',
      city: 'New Delhi',
      state: 'Delhi',
      pincode: '110016',
      addr: 'B-24, Hauz Khas Enclave, South Delhi',
      productIndices: [1, 8, 30],
      status: 'Out for Delivery',
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'Pending',
      daysAgo: 2,
    },
    {
      userId: cust1Id,
      name: 'Arjun Sharma',
      email: 'arjun.sharma@example.in',
      phone: '9876543210',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400050',
      addr: 'Flat 402, Sea Breeze Apartments, Pali Hill, Bandra West',
      productIndices: [15, 22, 31],
      status: 'Shipped',
      paymentMethod: 'Debit Card',
      paymentStatus: 'Paid',
      daysAgo: 1,
    },
    {
      userId: cust2Id,
      name: 'Priya Nair',
      email: 'priya.nair@example.in',
      phone: '9845012345',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
      addr: 'No. 18, 12th Main Road, HAL 2nd Stage, Indiranagar',
      productIndices: [26, 27],
      status: 'Confirmed',
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'Pending',
      daysAgo: 0,
    },
  ];

  sampleOrders.forEach((so, idx) => {
    const orderDate = new Date(Date.now() - so.daysAgo * 86400000);
    const expectedDate = new Date(orderDate.getTime() + 3 * 86400000);
    const orderNum = `BK-202612-100${idx + 1}4`;
    const trk = `TRK884210${idx + 1}9`;

    const items = so.productIndices.map((pIdx) => {
      const pid = productIds[pIdx] || productIds[0];
      const p = db.prepare('SELECT * FROM products WHERE id = ?').get(pid) as Record<string, unknown>;
      const img = db
        .prepare('SELECT image_url FROM product_images WHERE product_id = ? LIMIT 1')
        .get(pid) as { image_url: string };
      return {
        pid,
        name: String(p.name),
        sku: String(p.sku),
        brand: String(p.brand),
        img: img?.image_url || '',
        selling: Number(p.selling_price),
        original: Number(p.original_price),
      };
    });

    const subtotal = items.reduce((s, it) => s + it.selling, 0);
    const gstAmount = Math.round((subtotal * 18) / 118);

    const ins = db
      .prepare(
        `INSERT INTO orders (
          order_number, user_id, customer_name, customer_email, customer_phone,
          shipping_address_json, delivery_option, subtotal, discount_amount,
          delivery_charge, gst_amount, total_amount, payment_method, payment_status,
          payment_reference, tracking_id, order_status, order_date, expected_delivery_date, delivered_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'standard', ?, 0, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        orderNum,
        so.userId,
        so.name,
        so.email,
        so.phone,
        JSON.stringify({
          full_name: so.name,
          phone: so.phone,
          pincode: so.pincode,
          address_line1: so.addr,
          address_line2: '',
          landmark: '',
          city: so.city,
          state: so.state,
        }),
        subtotal,
        gstAmount,
        subtotal,
        so.paymentMethod,
        so.paymentStatus,
        so.paymentStatus === 'Paid' ? `pay_verified_${idx + 1001}` : null,
        trk,
        so.status,
        orderDate.toISOString(),
        expectedDate.toISOString(),
        so.status === 'Delivered' ? expectedDate.toISOString() : null
      );

    const oid = Number(ins.lastInsertRowid);
    for (const it of items) {
      db.prepare(
        `INSERT INTO order_items (
          order_id, product_id, product_name, product_sku, product_image, brand,
          quantity, unit_price, original_price, total_price
        ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`
      ).run(oid, it.pid, it.name, it.sku, it.img, it.brand, it.selling, it.original, it.selling);
    }

    const stages = ['Pending', 'Confirmed'];
    if (['Shipped', 'Out for Delivery', 'Delivered'].includes(so.status)) {
      stages.push('Processing', 'Packed', 'Shipped');
    }
    if (['Out for Delivery', 'Delivered'].includes(so.status)) {
      stages.push('Out for Delivery');
    }
    if (so.status === 'Delivered') {
      stages.push('Delivered');
    }

    stages.forEach((st, sIdx) => {
      db.prepare(
        'INSERT INTO order_status_history (order_id, status, note, location, created_at) VALUES (?, ?, ?, ?, ?)'
      ).run(
        oid,
        st,
        `Order ${st.toLowerCase()}`,
        st === 'Delivered' ? `${so.city}, ${so.state}` : 'Mumbai Bhiwandi Hub, MH',
        new Date(orderDate.getTime() + sIdx * 6 * 3600000).toISOString()
      );
    });
  });

  // Seed a welcome notification for admin & cust1
  db.prepare(
    'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)'
  ).run(
    adminId,
    'Admin Portal Ready',
    'Welcome Vikramaditya. Inventory alerts and daily order analytics are live.',
    'system'
  );
  db.prepare(
    'INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, ?, ?)'
  ).run(
    cust1Id,
    'Package Shipped!',
    'Your recent order BK-202612-10044 has been dispatched from Mumbai Hub.',
    'order',
    '/orders/BK-202612-10044'
  );

  console.log(`Seeded ${productsSeed.length} products across 6 categories and ${sampleOrders.length} orders.`);
}
