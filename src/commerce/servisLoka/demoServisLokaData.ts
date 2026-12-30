export type ServisLokaBusinessConfig = {
  business_name: string;
  tagline?: string;
  logo_url?: string | null;
  primary_color: string;
  hero_title: string;
  hero_subtitle: string;
  hero_image_url?: string | null;
  phone: string;
  email: string;
  whatsapp_number: string;
  whatsapp_enabled?: boolean;
  operating_days: string;
  operating_hours: string;
  service_areas: string;
  online_payment_enabled: boolean;
  payment_provider?: "toyyibpay" | "billplz" | null;
  default_travel_fee_sen?: number;
  template_version?: string;
};

export type ServisLokaPackageItem = {
  id: string;
  category: "service" | "repair";
  name: string;
  slug: string;
  description: string;
  image_url?: string | null;
  price_type: "fixed" | "starting_from" | "inspection";
  base_price_sen: number;
  price_unit_label: string;
  duration_minutes: number;
  supported_ac_types: string[];
  included_items: string[];
  confirmation_mode: "auto_confirm" | "owner_approval";
  payment_mode: "pay_on_site" | "fpx_prepay";
  is_popular: boolean;
};

export type ServisLokaSlotItem = {
  id: string;
  label: string;
  start_time: string;
  end_time: string;
  capacity: number;
  booked_jobs?: number;
  remaining?: number;
  available?: boolean;
};

export type ServisLokaPublicTracking = {
  booking_number: string;
  tracking_token: string;
  service_name: string;
  service_category: string;
  preferred_date: string;
  slot_label: string | null;
  masked_address: string;
  area: string | null;
  status: string;
  status_label: string;
  confirmation_mode: "auto_confirm" | "owner_approval";
  payment_mode: "pay_on_site" | "fpx_prepay";
  payment_status: string;
  unit_count: number;
  ac_type: string | null;
  ac_brand_model: string | null;
  problem_description: string | null;
  estimated_total_sen: number;
  travel_fee_sen: number;
  final_total_sen: number;
  assigned_technician: string | null;
  status_logs: Array<{
    id: string;
    from_status: string | null;
    to_status: string;
    to_status_label: string;
    actor_name: string | null;
    public_note: string | null;
    created_at: string | null;
  }>;
  quote: {
    id: string;
    status: "pending" | "approved" | "rejected";
    total_sen: number;
    owner_note: string | null;
    customer_note: string | null;
    items: Array<{
      id: string;
      item_type: string;
      label: string;
      qty: number;
      unit_price_sen: number;
      line_total_sen: number;
    }>;
  } | null;
};

export const DEMO_SERVISLOKA_BUSINESS: ServisLokaBusinessConfig = {
  business_name: "ServisLoka Aircond",
  tagline: "Pakar Servis & Pembaikan Aircond",
  primary_color: "#0E746D",
  hero_title: "Servis Aircond Tanpa Pening Kepala",
  hero_subtitle:
    "Tempah servis dan pembaikan aircond dengan mudah. Kami uruskan selebihnya.",
  hero_image_url: "/images/servisloka/hero-aircond-tech.jpg",
  phone: "+60 12-345 6789",
  email: "info@servisloka.my",
  whatsapp_number: "60123456789",
  whatsapp_enabled: true,
  operating_days: "Isnin – Sabtu",
  operating_hours: "9.00 pagi – 6.00 petang",
  service_areas: "Kajang, Bangi, Putrajaya, Semenyih dan kawasan sekitar",
  online_payment_enabled: false,
  payment_provider: null,
  default_travel_fee_sen: 0,
  template_version: "1.0",
};

export const DEMO_SERVISLOKA_SERVICES = [
  {
    id: "cat-biasa",
    title: "Servis Biasa",
    description: "Penyelenggaraan rutin untuk prestasi pendinginan optimum.",
    image: "/images/servisloka/service-basic.jpg",
    packageSlug: "servis-asas",
    icon: "fan" as const,
  },
  {
    id: "cat-chemical",
    title: "Chemical Cleaning",
    description: "Pembersihan menyeluruh menggunakan chemical khusus.",
    image: "/images/servisloka/service-chemical.jpg",
    packageSlug: "chemical-wash",
    icon: "droplet" as const,
  },
  {
    id: "cat-overhaul",
    title: "Overhaul",
    description: "Servis lengkap untuk reset prestasi aircond seperti baharu.",
    image: "/images/servisloka/service-overhaul.jpg",
    packageSlug: "chemical-wash",
    icon: "wrench" as const,
  },
  {
    id: "cat-repair",
    title: "Pembaikan",
    description: "Pengesanan masalah dan pembaikan komponen secara telus.",
    image: "/images/servisloka/service-repair.jpg",
    packageSlug: "pemeriksaan-pembaikan",
    icon: "tool" as const,
  },
] as const;

export const DEMO_SERVISLOKA_PACKAGES: ServisLokaPackageItem[] = [
  {
    id: "pkg-asas",
    category: "service",
    name: "Servis Asas",
    slug: "servis-asas",
    description: "Servis rutin untuk penjagaan prestasi aircond anda.",
    image_url: "/images/servisloka/service-basic.jpg",
    price_type: "fixed",
    base_price_sen: 8000,
    price_unit_label: "/unit",
    duration_minutes: 45,
    supported_ac_types: ["Wall-Mounted Split", "Inverter"],
    included_items: [
      "Pembersihan penapis udara",
      "Pemeriksaan fungsi asas & suhu",
      "Pemeriksaan aliran udara & saliran",
    ],
    confirmation_mode: "auto_confirm",
    payment_mode: "pay_on_site",
    is_popular: false,
  },
  {
    id: "pkg-chemical",
    category: "service",
    name: "Chemical Wash",
    slug: "chemical-wash",
    description: "Pembersihan mendalam untuk kerja pendinginan lebih berkesan.",
    image_url: "/images/servisloka/service-chemical.jpg",
    price_type: "fixed",
    base_price_sen: 15000,
    price_unit_label: "/unit",
    duration_minutes: 75,
    supported_ac_types: ["Wall-Mounted Split", "Inverter", "Cassette"],
    included_items: [
      "Pembersihan coil (chemical)",
      "Pembersihan blower & takungan air",
      "Pemeriksaan tekanan gas",
    ],
    confirmation_mode: "auto_confirm",
    payment_mode: "pay_on_site",
    is_popular: true,
  },
  {
    id: "pkg-repair",
    category: "repair",
    name: "Pemeriksaan & Pembaikan",
    slug: "pemeriksaan-pembaikan",
    description: "Penyelesaian untuk masalah aircond yang tidak berfungsi.",
    image_url: "/images/servisloka/service-repair.jpg",
    price_type: "inspection",
    base_price_sen: 5000,
    price_unit_label: "(yuran pemeriksaan)",
    duration_minutes: 60,
    supported_ac_types: ["Wall-Mounted Split", "Inverter", "Cassette", "Ceiling Exposed"],
    included_items: [
      "Diagnosis masalah di lokasi",
      "Sebut harga pembaikan telus",
      "Pembaikan dan ujian fungsi",
    ],
    confirmation_mode: "owner_approval",
    payment_mode: "pay_on_site",
    is_popular: false,
  },
];

export const DEMO_SERVISLOKA_SLOTS: ServisLokaSlotItem[] = [
  {
    id: "slot-0900",
    label: "9.00 pagi",
    start_time: "09:00",
    end_time: "11:00",
    capacity: 2,
    booked_jobs: 1,
    remaining: 1,
    available: true,
  },
  {
    id: "slot-1100",
    label: "11.00 pagi",
    start_time: "11:00",
    end_time: "13:00",
    capacity: 2,
    booked_jobs: 0,
    remaining: 2,
    available: true,
  },
  {
    id: "slot-1400",
    label: "2.00 ptg",
    start_time: "14:00",
    end_time: "16:00",
    capacity: 2,
    booked_jobs: 1,
    remaining: 1,
    available: true,
  },
  {
    id: "slot-1600",
    label: "4.00 ptg",
    start_time: "16:00",
    end_time: "18:00",
    capacity: 2,
    booked_jobs: 2,
    remaining: 0,
    available: false,
  },
];

export const DEMO_TRACKING_RECORD: ServisLokaPublicTracking = {
  booking_number: "SLK-250115-0087",
  tracking_token: "demo-slk-250115-0087",
  service_name: "Pemeriksaan & Pembaikan",
  service_category: "repair",
  preferred_date: "2027-01-15",
  slot_label: "11.00 pagi",
  masked_address: "No. ***, *** · 43000 Kajang",
  area: "Kajang",
  status: "awaiting_quote_approval",
  status_label: "Menunggu Kelulusan Sebut Harga",
  confirmation_mode: "owner_approval",
  payment_mode: "pay_on_site",
  payment_status: "unpaid",
  unit_count: 1,
  ac_type: "Wall-Mounted Split (1.5 HP)",
  ac_brand_model: "Daikin Inverter",
  problem_description: "Aircond hidup tetapi tidak sejuk dan lampu timer berkelip.",
  estimated_total_sen: 5000,
  travel_fee_sen: 0,
  final_total_sen: 23000,
  assigned_technician: "En. Haziq (Juruteknik Kanan)",
  status_logs: [
    {
      id: "log-1",
      from_status: null,
      to_status: "request_received",
      to_status_label: "Permohonan Diterima",
      actor_name: "Pelanggan",
      public_note: "Permohonan pemeriksaan aircond tidak sejuk diterima.",
      created_at: "2027-01-15T09:10:00+08:00",
    },
    {
      id: "log-2",
      from_status: "request_received",
      to_status: "confirmed",
      to_status_label: "Tempahan Disahkan",
      actor_name: "Admin ServisLoka",
      public_note: "Slot 11.00 pagi disahkan dan dikunci untuk anda.",
      created_at: "2027-01-15T09:25:00+08:00",
    },
    {
      id: "log-3",
      from_status: "confirmed",
      to_status: "technician_en_route",
      to_status_label: "Juruteknik Dalam Perjalanan",
      actor_name: "En. Haziq",
      public_note: "Dijangka tiba dalam 15 minit.",
      created_at: "2027-01-15T10:45:00+08:00",
    },
    {
      id: "log-4",
      from_status: "technician_en_route",
      to_status: "inspection_in_progress",
      to_status_label: "Pemeriksaan Sedang Dijalankan",
      actor_name: "En. Haziq",
      public_note: "Kapasitor outdoor lemah & tekanan gas R32 rendah.",
      created_at: "2027-01-15T11:12:00+08:00",
    },
    {
      id: "log-5",
      from_status: "inspection_in_progress",
      to_status: "awaiting_quote_approval",
      to_status_label: "Menunggu Kelulusan Sebut Harga",
      actor_name: "Admin ServisLoka",
      public_note: "Sebut harga pembaikan dihantar (RM230.00). Sila sahkan sebelum kerja diteruskan.",
      created_at: "2027-01-15T11:20:00+08:00",
    },
  ],
  quote: {
    id: "qt-demo-1",
    status: "pending",
    total_sen: 23000,
    owner_note: "Kerja pembaikan siap dalam 45 minit beserta jaminan 30 hari.",
    customer_note: null,
    items: [
      { id: "qi-1", item_type: "inspection", label: "Yuran Pemeriksaan & Diagnosis", qty: 1, unit_price_sen: 5000, line_total_sen: 5000 },
      { id: "qi-2", item_type: "part", label: "Ganti Kapasitor Outdoor 35µF", qty: 1, unit_price_sen: 9500, line_total_sen: 9500 },
      { id: "qi-3", item_type: "addon", label: "Top-Up Gas R32 (20 psi)", qty: 1, unit_price_sen: 8500, line_total_sen: 8500 },
    ],
  },
};
