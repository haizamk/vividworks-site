export type StayLokaPropertyConfig = {
  property_name: string;
  logo_url: string | null;
  primary_color: string;
  hero_title: string;
  hero_subtitle: string;
  hero_image_url: string | null;
  address: string | null;
  google_maps_url?: string | null;
  operating_hours: string;
  currency: string;
  whatsapp_number: string | null;
  whatsapp_booking_enabled: boolean;
  online_payment_enabled: boolean;
  payment_provider: "toyyibpay" | "billplz" | null;
  deposit_percent: number;
  weekend_days: number[];
  check_in_time: string;
  check_out_time: string;
  cancellation_policy: string | null;
  hold_minutes: number;
};

export type StayLokaUnitItem = {
  id: string;
  name: string;
  slug: string;
  unit_type: string;
  description: string | null;
  bedrooms: number;
  max_guests: number;
  amenities: string[];
  address: string | null;
  google_maps_url?: string | null;
  image_url: string | null;
  gallery_urls: string[];
  weekday_rate_sen: number;
  weekend_rate_sen: number;
  cleaning_fee_sen: number;
  min_nights: number;
  seasonal_rates: Array<{
    id?: string;
    label: string;
    start_date: string;
    end_date: string;
    nightly_rate_sen: number;
  }>;
  demo_unavailable_dates?: string[];
};

export type StayLokaBookingRecord = {
  booking_number: string;
  tracking_token: string;
  unit_id: string;
  unit_name: string;
  unit_image_url: string | null;
  guest_name: string;
  adults_count: number;
  children_count: number;
  guests_count: number;
  check_in_date: string;
  check_out_date: string;
  nights_count: number;
  total_sen: number;
  deposit_percent: number;
  deposit_sen: number;
  balance_sen: number;
  status: string;
  payment_method: string;
  payment_status: string;
  paid_at?: string | null;
};

export const DEMO_STAYLOKA_PROPERTY: StayLokaPropertyConfig = {
  property_name: "StayLoka",
  logo_url: null,
  primary_color: "#075B46",
  hero_title: "Percutian Tenang, Kenangan Indah",
  hero_subtitle:
    "Homestay & chalet selesa di tengah alam semula jadi Malaysia. Sesuai untuk keluarga, kumpulan atau percutian santai.",
  hero_image_url: "/templates/media/villa-serenity/hero.jpg",
  address: "Kg. Sungai Serai, 28700 Bentong, Pahang, Malaysia",
  google_maps_url: "https://maps.google.com/?q=3.522,101.908",
  operating_hours: "8.00 pagi – 10.00 malam",
  currency: "MYR",
  whatsapp_number: "+60123456789",
  whatsapp_booking_enabled: true,
  online_payment_enabled: true,
  payment_provider: "toyyibpay",
  deposit_percent: 30,
  weekend_days: [5, 6],
  check_in_time: "15:00",
  check_out_time: "12:00",
  cancellation_policy:
    "Pembatalan sekurang-kurangnya 7 hari sebelum tarikh check-in layak untuk penjadualan semula. Pembatalan kurang daripada 7 hari tidak layak pemulangan deposit.",
  hold_minutes: 15,
};

export const DEMO_STAYLOKA_UNITS: StayLokaUnitItem[] = [
  {
    id: "sl-chalet-tasik",
    name: "Chalet Tasik",
    slug: "chalet-tasik",
    unit_type: "Chalet",
    description: "Chalet tepi tasik dengan pemandangan semula jadi yang menenangkan.",
    bedrooms: 2,
    max_guests: 6,
    amenities: ["Wi-Fi", "Penyaman Udara", "Parkir", "Dapur Ringkas"],
    address: "Lot A, Kg. Sungai Serai, 28700 Bentong, Pahang",
    google_maps_url: "https://maps.google.com/?q=3.5221,101.9085",
    image_url: "/templates/media/wanderlust/hero.jpg",
    gallery_urls: [
      "/templates/media/wanderlust/hero.jpg",
      "/templates/media/villa-serenity/item-1.jpg",
      "/templates/media/stayvista/item-1.jpg",
    ],
    weekday_rate_sen: 28000,
    weekend_rate_sen: 35000,
    cleaning_fee_sen: 0,
    min_nights: 1,
    seasonal_rates: [],
    demo_unavailable_dates: ["2027-01-12", "2027-01-13"],
  },
  {
    id: "sl-homestay-keluarga",
    name: "Homestay Keluarga",
    slug: "homestay-keluarga",
    unit_type: "Homestay",
    description: "Rumah lengkap, luas dan selesa untuk percutian bersama keluarga.",
    bedrooms: 3,
    max_guests: 8,
    amenities: ["Parkir", "Wi-Fi", "Penyaman Udara", "Ruang BBQ"],
    address: "Lot B, Kg. Sungai Serai, 28700 Bentong, Pahang",
    google_maps_url: "https://maps.google.com/?q=3.5225,101.9092",
    image_url: "/templates/media/stayvista/hero.jpg",
    gallery_urls: [
      "/templates/media/stayvista/hero.jpg",
      "/templates/media/rumah-impian/hero.jpg",
      "/templates/media/rumah-impian/item-1.jpg",
    ],
    weekday_rate_sen: 35000,
    weekend_rate_sen: 42000,
    cleaning_fee_sen: 0,
    min_nights: 1,
    seasonal_rates: [],
    demo_unavailable_dates: ["2027-01-09", "2027-01-10"],
  },
  {
    id: "sl-chalet-forest",
    name: "Chalet Forest",
    slug: "chalet-forest",
    unit_type: "Chalet",
    description: "Chalet moden dengan suasana hutan yang nyaman dan privasi.",
    bedrooms: 1,
    max_guests: 4,
    amenities: ["Penyaman Udara", "Wi-Fi", "Balkoni Hutan", "Parkir"],
    address: "Lot C, Kg. Sungai Serai, 28700 Bentong, Pahang",
    google_maps_url: "https://maps.google.com/?q=3.5230,101.9101",
    image_url: "/templates/media/stayvista/about.jpg",
    gallery_urls: [
      "/templates/media/stayvista/about.jpg",
      "/templates/media/stayvista/item-1.jpg",
    ],
    weekday_rate_sen: 22000,
    weekend_rate_sen: 28000,
    cleaning_fee_sen: 0,
    min_nights: 1,
    seasonal_rates: [],
    demo_unavailable_dates: ["2027-01-22", "2027-01-23"],
  },
];

export const DEMO_STAYLOKA_SAMPLE_BOOKING: StayLokaBookingRecord = {
  booking_number: "STY-250117-0008",
  tracking_token: "sty-demo-08",
  unit_id: "sl-chalet-tasik",
  unit_name: "Chalet Tasik",
  unit_image_url: "/templates/media/wanderlust/hero.jpg",
  guest_name: "Ahmad bin Rahman",
  adults_count: 2,
  children_count: 2,
  guests_count: 4,
  check_in_date: "2027-01-14",
  check_out_date: "2027-01-16",
  nights_count: 2,
  total_sen: 63000,
  deposit_percent: 30,
  deposit_sen: 18900,
  balance_sen: 44100,
  status: "confirmed",
  payment_method: "toyyibpay",
  payment_status: "paid",
  paid_at: "2026-12-30T10:00:00Z",
};
