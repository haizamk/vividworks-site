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
  store_name: "KEDAI RUNCIT SEGAR",
  store_logo_url: null,
  primary_color: "#0F6B54",
  hero_title: "Barangan Runcit Segar, Terus ke Dapur Anda",
  hero_subtitle:
    "Beras, minyak masak, telur, sayur segar dan keperluan harian rumah pada harga berpatutan setiap hari.",
  hero_image_url: "/templates/media/retail-avenue/hero-grocery-basket.jpg",
  operating_hours: "Setiap Hari, 8.00 pagi – 9.00 malam",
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
    pickup_address: "No. 18, Jalan Niaga Utama, Taman Seri Indah, 43000 Kajang, Selangor",
  },
};

export const DEMO_CATEGORIES: StorefrontCategory[] = [
  { id: "cat-dapur", name: "Barangan Dapur", slug: "barangan-dapur" },
  { id: "cat-segar", name: "Hasil Segar", slug: "hasil-segar" },
  { id: "cat-tenusu", name: "Tenusu & Roti", slug: "tenusu-roti" },
  { id: "cat-minuman", name: "Minuman", slug: "minuman" },
  { id: "cat-rumah", name: "Penjagaan Rumah", slug: "penjagaan-rumah" },
];

export const DEMO_PRODUCTS: StorefrontProduct[] = [
  {
    id: "demo-beras",
    category_id: "cat-dapur",
    category: { id: "cat-dapur", name: "Barangan Dapur", slug: "barangan-dapur" },
    name: "Beras Wangi Tempatan 5kg",
    slug: "beras-wangi-tempatan-5kg",
    sku: "BRS-5KG",
    description:
      "Beras wangi tempatan gred terbaik, biji panjang dan lembut apabila dimasak. Sesuai untuk hidangan harian seisi keluarga.",
    price_sen: 2690,
    compare_at_price_sen: 3190,
    stock_qty: 42,
    track_stock: true,
    image_url: "/templates/media/retail-avenue/product-rice-bag.jpg",
    variants: [
      { label: "Pek 5kg", price_sen: 2690 },
      { label: "Pek 10kg", price_sen: 5190 },
    ],
    is_featured: true,
  },
  {
    id: "demo-minyak",
    category_id: "cat-dapur",
    category: { id: "cat-dapur", name: "Barangan Dapur", slug: "barangan-dapur" },
    name: "Minyak Masak Tulen 2kg",
    slug: "minyak-masak-tulen-2kg",
    sku: "MYK-2KG",
    description:
      "Minyak masak sawit bertapis berkualiti tinggi, jernih dan sesuai untuk menggoreng, menumis serta pelbagai masakan rumah.",
    price_sen: 1490,
    compare_at_price_sen: null,
    stock_qty: 35,
    track_stock: true,
    image_url: "/templates/media/retail-avenue/product-cooking-oil.jpg",
    variants: [
      { label: "Botol 1kg", price_sen: 790 },
      { label: "Botol 2kg", price_sen: 1490 },
    ],
    is_featured: true,
  },
  {
    id: "demo-telur",
    category_id: "cat-segar",
    category: { id: "cat-segar", name: "Hasil Segar", slug: "hasil-segar" },
    name: "Telur Ayam Segar Gred B (30 Biji)",
    slug: "telur-ayam-segar-gred-b",
    sku: "TLR-30B",
    description:
      "Telur ayam ladang segar yang dihantar setiap minggu dan disusun kemas dalam papan telur supaya selamat sampai.",
    price_sen: 1350,
    compare_at_price_sen: null,
    stock_qty: 50,
    track_stock: true,
    image_url: "/templates/media/retail-avenue/product-fresh-eggs.jpg",
    variants: [
      { label: "10 Biji", price_sen: 550 },
      { label: "30 Biji (1 Papan)", price_sen: 1350 },
    ],
    is_featured: true,
  },
  {
    id: "demo-sayur",
    category_id: "cat-segar",
    category: { id: "cat-segar", name: "Hasil Segar", slug: "hasil-segar" },
    name: "Set Sayur Segar Harian",
    slug: "set-sayur-segar-harian",
    sku: "SYR-SET",
    description:
      "Pilihan sayur-sayuran segar seperti sawi, kangkung, tomato, cili dan herba dapur yang dipetik rapi setiap pagi.",
    price_sen: 1590,
    compare_at_price_sen: 1990,
    stock_qty: 20,
    track_stock: true,
    image_url: "/templates/media/freshharvest/item-1.jpg",
    variants: [
      { label: "Set Sawi, Kangkung & Tomato", price_sen: 1590 },
      { label: "Set Masak Kampung", price_sen: 1890 },
    ],
    is_featured: true,
  },
  {
    id: "demo-epal",
    category_id: "cat-segar",
    category: { id: "cat-segar", name: "Hasil Segar", slug: "hasil-segar" },
    name: "Epal Merah Segar (1kg)",
    slug: "epal-merah-segar-1kg",
    sku: "EPL-1KG",
    description:
      "Epal merah rangup dan manis segar, sesuai dijadikan snek harian atau jus sihat untuk keluarga.",
    price_sen: 1290,
    compare_at_price_sen: null,
    stock_qty: 28,
    track_stock: true,
    image_url: "/templates/media/urban-mart/deal-epal-merah.jpg",
    variants: [
      { label: "Pek 1kg", price_sen: 1290 },
      { label: "Pek 2kg", price_sen: 2390 },
    ],
    is_featured: false,
  },
  {
    id: "demo-susu",
    category_id: "cat-tenusu",
    category: { id: "cat-tenusu", name: "Tenusu & Roti", slug: "tenusu-roti" },
    name: "Susu Segar Penuh Krim 1L",
    slug: "susu-segar-penuh-krim-1l",
    sku: "SSU-1L",
    description:
      "Susu segar berkrim yang kaya dengan kalsium dan protein. Sesuai untuk sarapan pagi atau bancuhan minuman harian.",
    price_sen: 850,
    compare_at_price_sen: null,
    stock_qty: 32,
    track_stock: true,
    image_url: "/templates/media/urban-mart/deal-susu-segar.jpg",
    variants: [
      { label: "Penuh Krim 1L", price_sen: 850 },
      { label: "Rendah Lemak 1L", price_sen: 890 },
    ],
    is_featured: false,
  },
  {
    id: "demo-roti",
    category_id: "cat-tenusu",
    category: { id: "cat-tenusu", name: "Tenusu & Roti", slug: "tenusu-roti" },
    name: "Roti Gandum Penuh Segar",
    slug: "roti-gandum-penuh-segar",
    sku: "RTI-GP",
    description:
      "Roti gandum penuh lembut dibakar segar setiap hari. Tinggi serat dan sedap untuk sandwic serta sarapan ringkas.",
    price_sen: 520,
    compare_at_price_sen: null,
    stock_qty: 24,
    track_stock: true,
    image_url: "/templates/media/urban-mart/deal-roti-sandwic.jpg",
    variants: null,
    is_featured: false,
  },
  {
    id: "demo-sabun",
    category_id: "cat-rumah",
    category: { id: "cat-rumah", name: "Penjagaan Rumah", slug: "penjagaan-rumah" },
    name: "Sabun Pencuci Pakaian 2L",
    slug: "sabun-pencuci-pakaian-2l",
    sku: "SBN-2L",
    description:
      "Cecair pencuci pakaian pekat yang berkesan menanggalkan kotoran degil dan mengekalkan haruman segar tahan lama.",
    price_sen: 1890,
    compare_at_price_sen: 2390,
    stock_qty: 26,
    track_stock: true,
    image_url: "/templates/media/retail-avenue/product-detergent.jpg",
    variants: [
      { label: "Botol 2L", price_sen: 1890 },
      { label: "Pek Isian Semula 1.5L", price_sen: 1290 },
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
  subtotal_sen: 5390,
  discount_sen: 500,
  shipping_sen: 800,
  total_sen: 5690,
  created_at: new Date().toISOString(),
  items: [
    {
      product_name: "Beras Wangi Tempatan 5kg",
      variant_label: "Pek 5kg",
      quantity: 1,
      unit_price_sen: 2690,
      line_total_sen: 2690,
      image_url: "/templates/media/retail-avenue/product-rice-bag.jpg",
    },
    {
      product_name: "Telur Ayam Segar Gred B (30 Biji)",
      variant_label: "30 Biji (1 Papan)",
      quantity: 2,
      unit_price_sen: 1350,
      line_total_sen: 2700,
      image_url: "/templates/media/retail-avenue/product-fresh-eggs.jpg",
    },
  ],
};
