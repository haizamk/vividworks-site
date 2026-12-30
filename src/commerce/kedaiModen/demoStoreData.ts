export type StorefrontCategory = {
  id: string;
  name: string;
  slug: string;
};

export type StorefrontVariant = {
  label: string;
  price_sen?: number | null;
};

export type StorefrontProduct = {
  id: string;
  category_id: string | null;
  category?: { id: string; name: string; slug: string } | null;
  name: string;
  slug: string;
  sku: string | null;
  description: string | null;
  price_sen: number;
  compare_at_price_sen: number | null;
  stock_qty: number | null;
  track_stock: boolean;
  image_url: string | null;
  gallery_urls?: string[] | null;
  variants?: StorefrontVariant[] | null;
  is_featured: boolean;
};

export type StorefrontStoreConfig = {
  store_name: string;
  store_logo_url?: string | null;
  primary_color: string;
  hero_title?: string | null;
  hero_subtitle?: string | null;
  hero_image_url?: string | null;
  operating_hours?: string | null;
  currency: string;
  site_url?: string | null;
  whatsapp_number?: string | null;
  whatsapp_order_enabled: boolean;
  online_payment_enabled: boolean;
  payment_provider: "toyyibpay" | "billplz" | null;
  shipping: {
    west_my_sen: number;
    east_my_sen: number;
    free_shipping_min_sen: number | null;
    cod_enabled: boolean;
    cod_fee_sen: number;
    pickup_enabled: boolean;
    pickup_address: string | null;
  };
};

export type StorefrontOrder = {
  order_number: string;
  tracking_token: string;
  status: "pending_payment" | "paid" | "processing" | "shipped" | "completed" | "cancelled";
  payment_method: "whatsapp" | "toyyibpay" | "billplz" | "cod";
  payment_status: "unpaid" | "paid" | "failed" | "refunded";
  shipping_method: "west_my" | "east_my" | "cod" | "pickup";
  shipping_courier: string | null;
  shipping_tracking_number: string | null;
  customer_name: string;
  coupon_code: string | null;
  subtotal_sen: number;
  discount_sen: number;
  shipping_sen: number;
  total_sen: number;
  created_at: string | null;
  items: Array<{
    product_name: string;
    variant_label: string | null;
    quantity: number;
    unit_price_sen: number;
    line_total_sen: number;
    image_url?: string | null;
  }>;
};

export const DEMO_STORE_CONFIG: StorefrontStoreConfig = {
  store_name: "KEDAI SEGAR",
  store_logo_url: null,
  primary_color: "#0F6B54",
  hero_title: "Pilihan Harian, Mudah Dibeli",
  hero_subtitle: "Produk pilihan berkualiti untuk keperluan keluarga anda setiap hari.",
  hero_image_url: "/images/kedai-moden/hero-fresh.jpg",
  operating_hours: "Isnin – Sabtu, 9.00 pagi – 6.00 petang (Ahad: Tutup)",
  currency: "MYR",
  whatsapp_number: "+60123456789",
  whatsapp_order_enabled: true,
  online_payment_enabled: true,
  payment_provider: "toyyibpay",
  shipping: {
    west_my_sen: 800,
    east_my_sen: 1500,
    free_shipping_min_sen: 10000,
    cod_enabled: true,
    cod_fee_sen: 0,
    pickup_enabled: true,
    pickup_address: "No. 18, Jalan Niaga Utama, 43000 Kajang, Selangor",
  },
};

export const DEMO_CATEGORIES: StorefrontCategory[] = [
  { id: "cat-makanan", name: "Makanan", slug: "makanan" },
  { id: "cat-minuman", name: "Minuman", slug: "minuman" },
  { id: "cat-penjagaan", name: "Penjagaan", slug: "penjagaan" },
  { id: "cat-fesyen", name: "Fesyen", slug: "fesyen" },
  { id: "cat-rumah", name: "Rumah", slug: "rumah" },
];

export const DEMO_PRODUCTS: StorefrontProduct[] = [
  {
    id: "demo-epal",
    category_id: "cat-makanan",
    category: { id: "cat-makanan", name: "Makanan", slug: "makanan" },
    name: "Epal Merah Segar (1kg)",
    slug: "epal-merah-segar-1kg",
    sku: "EPL-1KG",
    description: "Epal merah segar yang rangup dan manis, dipilih rapi setiap hari untuk kesegaran maksimum.",
    price_sen: 1890,
    compare_at_price_sen: 2390,
    stock_qty: 28,
    track_stock: true,
    image_url: "/templates/media/urban-mart/deal-epal-merah.jpg",
    variants: [
      { label: "Pek 1kg", price_sen: 1890 },
      { label: "Pek Keluarga 2kg", price_sen: 3490 },
    ],
    is_featured: true,
  },
  {
    id: "demo-madu",
    category_id: "cat-makanan",
    category: { id: "cat-makanan", name: "Makanan", slug: "makanan" },
    name: "Madu Asli 350g",
    slug: "madu-asli-350g",
    sku: "MDU-350",
    description: "Madu asli tulen tanpa gula tambahan dalam balang kaca berkedap udara. Sesuai untuk minuman harian dan masakan.",
    price_sen: 2490,
    compare_at_price_sen: null,
    stock_qty: 19,
    track_stock: true,
    image_url: "/images/kedai-moden/madu-asli.jpg",
    variants: [
      { label: "Biasa 350g", price_sen: 2490 },
      { label: "Hutan 500g", price_sen: 3890 },
    ],
    is_featured: true,
  },
  {
    id: "demo-latte",
    category_id: "cat-minuman",
    category: { id: "cat-minuman", name: "Minuman", slug: "minuman" },
    name: "Latte Karamel Sejuk (Botol)",
    slug: "latte-karamel-sejuk",
    sku: "LTE-01",
    description: "Bancuhan kopi espresso bersama susu segar dan karamel yang lembut, sedia dinikmati sejuk.",
    price_sen: 1490,
    compare_at_price_sen: null,
    stock_qty: 34,
    track_stock: true,
    image_url: "/templates/media/urban-bistro/menu-latte-karamel.jpg",
    variants: [
      { label: "Kurang Manis", price_sen: 1490 },
      { label: "Biasa", price_sen: 1490 },
    ],
    is_featured: false,
  },
  {
    id: "demo-beg",
    category_id: "cat-fesyen",
    category: { id: "cat-fesyen", name: "Fesyen", slug: "fesyen" },
    name: "Beg Tangan Klasik",
    slug: "beg-tangan-klasik",
    sku: "BEG-001",
    description: "Rekaan beg tangan hitam minimalis dengan kemasan logam emas lembut untuk gaya harian dan formal.",
    price_sen: 4990,
    compare_at_price_sen: null,
    stock_qty: 16,
    track_stock: true,
    image_url: "/templates/media/maison-elegance/product-beg-klasik.jpg",
    variants: null,
    is_featured: false,
  },
  {
    id: "demo-sabun",
    category_id: "cat-penjagaan",
    category: { id: "cat-penjagaan", name: "Penjagaan", slug: "penjagaan" },
    name: "Sabun Botani Semula Jadi 300ml",
    slug: "sabun-botani-300ml",
    sku: "SBN-300",
    description: "Pencuci tangan & badan berasaskan ekstrak botani lembut yang sesuai untuk seisi keluarga.",
    price_sen: 3990,
    compare_at_price_sen: 4990,
    stock_qty: 14,
    track_stock: true,
    image_url: "/templates/media/daily-essentials/item-sabun-botani.jpg",
    variants: null,
    is_featured: true,
  },
  {
    id: "demo-tudung",
    category_id: "cat-fesyen",
    category: { id: "cat-fesyen", name: "Fesyen", slug: "fesyen" },
    name: "Tudung Satin Sutera",
    slug: "tudung-satin-sutera",
    sku: "TDG-STN",
    description: "Fabrik satin lembut beralun cantik, tidak mudah renyuk dan selesa dipakai sepanjang hari.",
    price_sen: 2590,
    compare_at_price_sen: null,
    stock_qty: 40,
    track_stock: true,
    image_url: "/templates/media/maison-elegance/product-tudung-satin.jpg",
    variants: [
      { label: "Dusty Pink", price_sen: 2590 },
      { label: "Sage Green", price_sen: 2590 },
      { label: "Hitam", price_sen: 2590 },
    ],
    is_featured: true,
  },
  {
    id: "demo-balang",
    category_id: "cat-rumah",
    category: { id: "cat-rumah", name: "Rumah", slug: "rumah" },
    name: "Set Balang Seramik (3 Unit)",
    slug: "set-balang-seramik",
    sku: "BLG-003",
    description: "Set 3 balang penyimpanan dapur seramik matte dengan penutup kayu kedap udara yang kemas.",
    price_sen: 5890,
    compare_at_price_sen: null,
    stock_qty: 9,
    track_stock: true,
    image_url: "/templates/media/daily-essentials/item-balang-seramik.jpg",
    variants: null,
    is_featured: false,
  },
  {
    id: "demo-kuih",
    category_id: "cat-makanan",
    category: { id: "cat-makanan", name: "Makanan", slug: "makanan" },
    name: "Set Kuih Tradisi (12 keping)",
    slug: "set-kuih-tradisi",
    sku: "KUH-012",
    description: "Koleksi kuih lapis, seri muka dan onde-onde segar yang disediakan setiap pagi.",
    price_sen: 1590,
    compare_at_price_sen: null,
    stock_qty: 52,
    track_stock: true,
    image_url: "/templates/media/rasa-artisan/product-kuih-tradisi.jpg",
    variants: [
      { label: "Campuran 12 keping", price_sen: 1590 },
      { label: "Seri Muka Sahaja", price_sen: 1590 },
      { label: "Onde-Onde Sahaja", price_sen: 1290 },
    ],
    is_featured: false,
  },
];

export const DEMO_COUPONS: Record<string, { type: "fixed_sen" | "percent"; value: number; minSen: number }> = {
  JIMAT5: { type: "fixed_sen", value: 500, minSen: 2000 },
  RAYA10: { type: "percent", value: 10, minSen: 3000 },
};

export const DEMO_SAMPLE_ORDER: StorefrontOrder = {
  order_number: "GS-DEMO01",
  tracking_token: "demo-token-01",
  status: "processing",
  payment_method: "toyyibpay",
  payment_status: "paid",
  shipping_method: "west_my",
  shipping_courier: "J&T Express",
  shipping_tracking_number: "MYJT6001234567",
  customer_name: "Ahmad bin Rahman",
  coupon_code: "JIMAT5",
  subtotal_sen: 6870,
  discount_sen: 500,
  shipping_sen: 800,
  total_sen: 7170,
  created_at: new Date().toISOString(),
  items: [
    {
      product_name: "Epal Merah Segar (1kg)",
      variant_label: "Pek 1kg",
      quantity: 1,
      unit_price_sen: 1890,
      line_total_sen: 1890,
      image_url: "/templates/media/urban-mart/deal-epal-merah.jpg",
    },
    {
      product_name: "Madu Asli 350g",
      variant_label: "Biasa 350g",
      quantity: 2,
      unit_price_sen: 2490,
      line_total_sen: 4980,
      image_url: "/images/kedai-moden/madu-asli.jpg",
    },
  ],
};
