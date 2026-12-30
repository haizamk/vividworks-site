export type AutoProWorkshopConfig = {
  workshop_name: string;
  tagline?: string;
  logo_url?: string | null;
  primary_color: string;
  hero_title: string;
  hero_subtitle: string;
  hero_image_url?: string | null;
  phone: string;
  email: string;
  whatsapp_number: string;
  operating_days: string;
  operating_hours: string;
  service_areas: string;
  max_daily_vehicles?: number;
  template_version?: string;
};

export type AutoProCategoryItem = {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url?: string | null;
  icon_key: string;
};

export type AutoProPackageItem = {
  id: string;
  category_id?: string | null;
  name: string;
  slug: string;
  description: string;
  price_type: "fixed" | "starting_from" | "inspection";
  base_price_sen: number;
  estimated_minutes: number;
  confirmation_mode: "auto_confirm" | "owner_approval";
};

export type AutoProSlotItem = {
  id: string;
  label: string;
  start_time: string;
  end_time: string;
  capacity: number;
  remaining?: number;
  available?: boolean;
};

export type AutoProSafeSummary = {
  job_number: string;
  plate_number: string;
  vehicle_label: string;
  service_name: string;
  status: string;
  status_label: string;
  progress_percent: number;
  updated_at: string | null;
};

export type AutoProQuotation = {
  id: string;
  version_no: number;
  status: "draft" | "sent" | "approved" | "rejected" | "superseded";
  valid_until: string | null;
  total_sen: number;
  workshop_note: string | null;
  customer_note: string | null;
  decided_at: string | null;
  items: Array<{
    id: string;
    item_type: "inspection" | "labour" | "part" | "addon";
    part_code: string | null;
    label: string;
    qty: number;
    unit_price_sen: number;
    line_total_sen: number;
  }>;
};

export type AutoProFullTracking = {
  job_number: string;
  tracking_token: string;
  plate_number: string;
  vehicle_label: string;
  vehicle_type: string | null;
  mileage_at_service: number | null;
  service_name: string;
  preferred_date: string;
  slot_label: string | null;
  confirmation_mode: "auto_confirm" | "owner_approval";
  status: string;
  status_label: string;
  progress_percent: number;
  payment_status: "unpaid" | "paid";
  mechanic_name: string | null;
  bay_name: string | null;
  problem_description: string | null;
  diagnosis_notes: string | null;
  estimated_total_sen: number;
  approved_total_sen: number;
  updated_at: string | null;
  quotations: AutoProQuotation[];
  status_logs: Array<{
    id: string;
    to_status: string;
    to_status_label: string;
    actor_name: string | null;
    note: string | null;
    created_at: string | null;
  }>;
};

export const DEMO_AUTOPRO_WORKSHOP: AutoProWorkshopConfig = {
  workshop_name: "AutoPro Garage",
  tagline: "Bengkel Servis & Pembaikan Kereta",
  primary_color: "#F06418",
  hero_title: "Pembaikan Kereta",
  hero_subtitle:
    "Tempah pemeriksaan, dapatkan anggaran kos dan pantau status servis kenderaan anda.",
  hero_image_url: "/images/autopro/hero-mechanic.jpg",
  phone: "+60 12-345 6789",
  email: "servis@autoprogarage.my",
  whatsapp_number: "60123456789",
  operating_days: "Isnin – Sabtu",
  operating_hours: "9.00 pagi – 6.00 petang",
  service_areas: "Bandar dan kawasan sekitar",
  max_daily_vehicles: 12,
  template_version: "1.0",
};

export const DEMO_AUTOPRO_CATEGORIES: AutoProCategoryItem[] = [
  {
    id: "cat-periodic",
    name: "Servis Berkala",
    slug: "servis-berkala",
    description: "Servis mengikut jadual untuk prestasi enjin yang optimum.",
    image_url: "/images/autopro/service-periodic.jpg",
    icon_key: "wrench",
  },
  {
    id: "cat-diagnostic",
    name: "Pemeriksaan & Diagnostik",
    slug: "pemeriksaan-diagnostik",
    description: "Pengesanan masalah dengan peralatan diagnostik moden.",
    image_url: "/images/autopro/service-diagnostic.jpg",
    icon_key: "laptop",
  },
  {
    id: "cat-brake",
    name: "Sistem Brek & Suspensi",
    slug: "brek-suspensi",
    description: "Servis dan pembaikan brek, absorber serta sistem suspensi.",
    image_url: "/images/autopro/service-brake.jpg",
    icon_key: "disc",
  },
  {
    id: "cat-ac",
    name: "Enjin & Penyaman Udara",
    slug: "enjin-aircond",
    description: "Pemeriksaan, penyelenggaraan dan pembaikan sistem aircond.",
    image_url: "/images/autopro/service-engine-ac.jpg",
    icon_key: "snowflake",
  },
];

export const DEMO_AUTOPRO_PACKAGES: AutoProPackageItem[] = [
  {
    id: "pkg-periodic",
    category_id: "cat-periodic",
    name: "Servis Berkala (Minyak & Penapis)",
    slug: "servis-berkala",
    description: "Tukar minyak enjin, penapis minyak dan pemeriksaan 20-poin.",
    price_type: "starting_from",
    base_price_sen: 18000,
    estimated_minutes: 60,
    confirmation_mode: "auto_confirm",
  },
  {
    id: "pkg-diagnostic",
    category_id: "cat-diagnostic",
    name: "Pemeriksaan & Diagnostic Scan",
    slug: "diagnostic-scan",
    description: "Imbasan OBD & semakan amaran dashboard sebelum pembaikan.",
    price_type: "inspection",
    base_price_sen: 6000,
    estimated_minutes: 45,
    confirmation_mode: "owner_approval",
  },
  {
    id: "pkg-brake",
    category_id: "cat-brake",
    name: "Pemeriksaan Brek & Suspensi",
    slug: "brek-suspensi",
    description: "Semakan brake pad, disc, absorber dan sistem suspensi.",
    price_type: "inspection",
    base_price_sen: 5000,
    estimated_minutes: 60,
    confirmation_mode: "owner_approval",
  },
  {
    id: "pkg-ac",
    category_id: "cat-ac",
    name: "Pemeriksaan Enjin & Aircond",
    slug: "enjin-aircond",
    description: "Diagnosis overheating, kebocoran enjin dan aircond kurang sejuk.",
    price_type: "inspection",
    base_price_sen: 6000,
    estimated_minutes: 60,
    confirmation_mode: "owner_approval",
  },
];

export const DEMO_AUTOPRO_SLOTS: AutoProSlotItem[] = [
  { id: "slot-09", label: "9.00 pagi", start_time: "09:00", end_time: "11:00", capacity: 2, remaining: 1, available: true },
  { id: "slot-11", label: "11.00 pagi", start_time: "11:00", end_time: "13:00", capacity: 2, remaining: 2, available: true },
  { id: "slot-14", label: "2.00 ptg", start_time: "14:00", end_time: "16:00", capacity: 2, remaining: 1, available: true },
  { id: "slot-16", label: "4.00 ptg", start_time: "16:00", end_time: "18:00", capacity: 2, remaining: 0, available: false },
];

export const DEMO_AUTOPRO_FULL_TRACKING: AutoProFullTracking = {
  job_number: "APG-250117-0008",
  tracking_token: "demo-apg-250117-0008",
  plate_number: "WXY 1234",
  vehicle_label: "Honda Civic 1.5 Turbo",
  vehicle_type: "Kereta",
  mileage_at_service: 68400,
  service_name: "Pemeriksaan Brek & Suspensi",
  preferred_date: "2027-01-17",
  slot_label: "11.00 pagi",
  confirmation_mode: "owner_approval",
  status: "quote_prepared",
  status_label: "Anggaran Kos Disediakan",
  progress_percent: 45,
  payment_status: "unpaid",
  mechanic_name: "En. Faizal (Mekanik Kanan)",
  bay_name: "Bay 2 (Lift Pembaikan)",
  problem_description: "Bunyi berdecit apabila menekan brek di jalan menuruni bukit.",
  diagnosis_notes: "Brake pad hadapan tinggal 15% dan permukaan disc sedikit bergaris.",
  estimated_total_sen: 46000,
  approved_total_sen: 0,
  updated_at: "2027-01-17T11:45:00+08:00",
  quotations: [
    {
      id: "qt-apg-v1",
      version_no: 1,
      status: "sent",
      valid_until: "2027-01-20",
      total_sen: 46000,
      workshop_note: "Menggunakan brake pad OEM beserta jaminan pemasangan 30 hari.",
      customer_note: null,
      decided_at: null,
      items: [
        { id: "qi-1", item_type: "inspection", part_code: null, label: "Pemeriksaan Sistem Brek & Suspensi", qty: 1, unit_price_sen: 5000, line_total_sen: 5000 },
        { id: "qi-2", item_type: "part", part_code: "BRK-HND-01", label: "Brake Pad Hadapan (Set OEM)", qty: 1, unit_price_sen: 23000, line_total_sen: 23000 },
        { id: "qi-3", item_type: "part", part_code: null, label: "Skim Disc Brek Hadapan (Sepasang)", qty: 1, unit_price_sen: 10000, line_total_sen: 10000 },
        { id: "qi-4", item_type: "labour", part_code: null, label: "Upah Pemasangan & Ujian Brek", qty: 1, unit_price_sen: 8000, line_total_sen: 8000 },
      ],
    },
  ],
  status_logs: [
    { id: "l1", to_status: "request_received", to_status_label: "Permohonan Diterima", actor_name: "Pelanggan", note: "Permohonan pemeriksaan brek kenderaan WXY 1234 diterima.", created_at: "2027-01-17T08:40:00+08:00" },
    { id: "l2", to_status: "confirmed", to_status_label: "Tempahan Disahkan", actor_name: "Admin Bengkel", note: "Slot 11.00 pagi disahkan untuk Bay 2.", created_at: "2027-01-17T09:05:00+08:00" },
    { id: "l3", to_status: "vehicle_checked_in", to_status_label: "Kenderaan Diterima di Bengkel", actor_name: "En. Faizal", note: "Mileage masuk direkodkan: 68,400 km.", created_at: "2027-01-17T11:02:00+08:00" },
    { id: "l4", to_status: "inspection_in_progress", to_status_label: "Pemeriksaan Dilakukan", actor_name: "En. Faizal", note: "Brake pad hadapan haus (15%) dan permukaan disc perlu skim.", created_at: "2027-01-17T11:30:00+08:00" },
    { id: "l5", to_status: "quote_prepared", to_status_label: "Anggaran Kos Disediakan", actor_name: "Admin Bengkel", note: "Sebut harga v1 dihantar (RM460.00). Menunggu kelulusan pelanggan.", created_at: "2027-01-17T11:45:00+08:00" },
  ],
};

export const DEMO_AUTOPRO_SAFE_SUMMARY: AutoProSafeSummary = {
  job_number: DEMO_AUTOPRO_FULL_TRACKING.job_number,
  plate_number: DEMO_AUTOPRO_FULL_TRACKING.plate_number,
  vehicle_label: DEMO_AUTOPRO_FULL_TRACKING.vehicle_label,
  service_name: DEMO_AUTOPRO_FULL_TRACKING.service_name,
  status: DEMO_AUTOPRO_FULL_TRACKING.status,
  status_label: DEMO_AUTOPRO_FULL_TRACKING.status_label,
  progress_percent: DEMO_AUTOPRO_FULL_TRACKING.progress_percent,
  updated_at: DEMO_AUTOPRO_FULL_TRACKING.updated_at,
};

export const DEMO_PHONE_LAST4 = "6789";
