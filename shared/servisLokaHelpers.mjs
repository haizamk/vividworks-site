/**
 * GOSME Suite — ServisLoka v1.0 (Aircond & Pembaikan)
 * Pure, deterministic helpers shared between React frontend, demo mode, and unit tests.
 */

export const SERVISLOKA_TEMPLATE_ID = "servisloka-aircond";
export const SERVISLOKA_TEMPLATE_VERSION = "1.0";

export const SERVISLOKA_STATUSES = [
  { key: "request_received", label: "Permohonan Diterima", customerGroup: "received", tone: "info" },
  { key: "awaiting_confirmation", label: "Menunggu Pengesahan", customerGroup: "received", tone: "warning" },
  { key: "confirmed", label: "Tempahan Disahkan", customerGroup: "confirmed", tone: "primary" },
  { key: "awaiting_schedule", label: "Menunggu Jadual Juruteknik", customerGroup: "confirmed", tone: "primary" },
  { key: "technician_en_route", label: "Juruteknik Dalam Perjalanan", customerGroup: "in_progress", tone: "info" },
  { key: "inspection_in_progress", label: "Pemeriksaan Sedang Dijalankan", customerGroup: "in_progress", tone: "info" },
  { key: "work_in_progress", label: "Kerja Sedang Dilakukan", customerGroup: "in_progress", tone: "info" },
  { key: "awaiting_parts", label: "Menunggu Alat Ganti", customerGroup: "pending_action", tone: "warning" },
  { key: "awaiting_quote_approval", label: "Menunggu Kelulusan Sebut Harga", customerGroup: "pending_action", tone: "warning" },
  { key: "completed", label: "Kerja Selesai", customerGroup: "completed", tone: "success" },
  { key: "cancelled", label: "Dibatalkan", customerGroup: "cancelled", tone: "danger" },
];

export const SERVISLOKA_STATUS_MAP = Object.fromEntries(
  SERVISLOKA_STATUSES.map((s) => [s.key, s]),
);

export const SERVISLOKA_ALLOWED_STATUS_KEYS = SERVISLOKA_STATUSES.map((s) => s.key);

export const SERVISLOKA_PAYMENT_MODES = ["pay_on_site", "fpx_prepay"];
export const SERVISLOKA_CONFIRMATION_MODES = ["auto_confirm", "owner_approval"];

/**
 * Returns the canonical Bahasa Melayu status label.
 * @param {string} statusKey
 */
export function getServisLokaStatusLabel(statusKey) {
  return SERVISLOKA_STATUS_MAP[statusKey]?.label ?? String(statusKey || "Tidak Diketahui");
}

/**
 * Formats integer sen into `RM1,234.56`.
 * @param {number} sen
 */
export function formatSenToMyr(sen) {
  const safe = Number.isFinite(sen) ? Math.round(sen) : 0;
  const neg = safe < 0 ? "-" : "";
  const abs = Math.abs(safe);
  const rm = Math.floor(abs / 100);
  const dec = String(abs % 100).padStart(2, "0");
  return `${neg}RM${rm.toLocaleString("en-MY")}.${dec}`;
}

/**
 * Calculates estimated total (integer sen) for a booking request.
 * For inspection/starting_from repair packages, `base_price_sen` is the inspection fee
 * (charged per visit, not multiplied by unit_count). For fixed per-unit packages,
 * multiplies `base_price_sen * unitCount`.
 *
 * @param {{
 *   base_price_sen: number;
 *   price_type?: 'fixed' | 'starting_from' | 'inspection';
 *   unit_count?: number;
 *   travel_fee_sen?: number;
 * }} input
 */
export function calculateServiceEstimate(input) {
  const basePrice = Math.max(0, Math.round(Number(input?.base_price_sen ?? 0)));
  const priceType = input?.price_type ?? "fixed";
  const unitCount = Math.max(1, Math.min(20, Math.round(Number(input?.unit_count ?? 1))));
  const travelFee = Math.max(0, Math.round(Number(input?.travel_fee_sen ?? 0)));

  const isPerVisit = priceType === "inspection";
  const subtotalSen = isPerVisit ? basePrice : basePrice * unitCount;
  const totalSen = subtotalSen + travelFee;

  return {
    unit_count: unitCount,
    unit_price_sen: basePrice,
    subtotal_sen: subtotalSen,
    travel_fee_sen: travelFee,
    estimated_total_sen: totalSen,
    is_inspection_fee: isPerVisit,
    is_starting_from: priceType === "starting_from",
  };
}

/**
 * Calculates itemized repair quotation total in integer sen.
 *
 * @param {Array<{ qty?: number; unit_price_sen?: number }>} items
 */
export function calculateQuoteTotal(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return { items_count: 0, total_sen: 0, normalized_items: [] };
  }

  let totalSen = 0;
  const normalized = items.map((item) => {
    const qty = Math.max(1, Math.min(999, Math.round(Number(item?.qty ?? 1))));
    const unitPriceSen = Math.max(0, Math.round(Number(item?.unit_price_sen ?? 0)));
    const lineTotalSen = qty * unitPriceSen;
    totalSen += lineTotalSen;
    return {
      qty,
      unit_price_sen: unitPriceSen,
      line_total_sen: lineTotalSen,
    };
  });

  return {
    items_count: normalized.length,
    total_sen: totalSen,
    normalized_items: normalized,
  };
}

/**
 * Masks full street address on unauthenticated public tracking links.
 * Preserves postcode and city/area (e.g. `No. ***, *** • 43000 Kajang`).
 *
 * @param {string | null | undefined} address
 * @param {string | null | undefined} area
 * @param {string | null | undefined} postcode
 */
export function maskServiceAddress(address, area, postcode) {
  const cleanArea = String(area ?? "").trim();
  const cleanPostcode = String(postcode ?? "").trim();
  const suffix = [cleanPostcode, cleanArea].filter(Boolean).join(" ");

  const raw = String(address ?? "").trim();
  if (!raw) {
    return suffix || "Alamat dirahsiakan untuk privasi";
  }

  const maskedPrefix = /^(?:no\.?\s*\d|\d)/i.test(raw) ? "No. ***, ***" : "Alamat ***";

  return suffix ? `${maskedPrefix} · ${suffix}` : maskedPrefix;
}

/**
 * Normalizes a Malaysian phone number into digits for `wa.me/<digits>`.
 * @param {string | null | undefined} phone
 */
export function normalizeWhatsAppDigits(phone) {
  const digits = String(phone ?? "").replace(/\D+/g, "");
  if (!digits) return "";
  if (digits.startsWith("60")) return digits;
  if (digits.startsWith("0")) return `6${digits}`;
  return digits;
}

/**
 * Builds a structured Bahasa Melayu WhatsApp message for ServisLoka.
 *
 * @param {{
 *   business_name?: string;
 *   booking_number: string;
 *   customer_name: string;
 *   service_name: string;
 *   preferred_date: string;
 *   slot_label?: string;
 *   unit_count?: number;
 *   area?: string;
 *   status?: string;
 *   estimated_total_sen?: number;
 *   tracking_url?: string;
 *   quote_total_sen?: number | null;
 *   context?: 'received' | 'confirmed' | 'en_route' | 'quote' | 'completed' | 'owner_notify';
 * }} payload
 */
export function buildServisLokaWhatsAppMessage(payload) {
  const biz = payload.business_name || "ServisLoka Aircond";
  const statusLabel = payload.status ? getServisLokaStatusLabel(payload.status) : "Permohonan Diterima";
  const lines = [];

  if (payload.context === "en_route") {
    lines.push(`Assalamualaikum ${payload.customer_name}, juruteknik ${biz} sedang dalam perjalanan ke lokasi anda.`);
  } else if (payload.context === "quote") {
    lines.push(`Assalamualaikum ${payload.customer_name}, sebut harga pembaikan daripada ${biz} sedia untuk semakan anda.`);
  } else if (payload.context === "completed") {
    lines.push(`Terima kasih ${payload.customer_name}! Kerja servis oleh ${biz} telah selesai.`);
  } else if (payload.context === "confirmed") {
    lines.push(`Assalamualaikum ${payload.customer_name}, tempahan servis aircond anda dengan ${biz} telah DISAHKAN.`);
  } else {
    lines.push(`Halo ${biz}, saya ingin menghantar/mengesahkan tempahan servis aircond.`);
  }

  lines.push("");
  lines.push(`No. Rujukan: ${payload.booking_number}`);
  lines.push(`Servis: ${payload.service_name}${payload.unit_count && payload.unit_count > 1 ? ` (${payload.unit_count} unit)` : ""}`);
  lines.push(`Tarikh & Slot: ${payload.preferred_date}${payload.slot_label ? ` · ${payload.slot_label}` : ""}`);
  if (payload.area) {
    lines.push(`Kawasan: ${payload.area}`);
  }
  lines.push(`Status: ${statusLabel}`);
  if (typeof payload.quote_total_sen === "number" && payload.quote_total_sen > 0) {
    lines.push(`Jumlah Sebut Harga: ${formatSenToMyr(payload.quote_total_sen)}`);
  } else if (typeof payload.estimated_total_sen === "number" && payload.estimated_total_sen > 0) {
    lines.push(`Anggaran: ${formatSenToMyr(payload.estimated_total_sen)}`);
  }
  if (payload.tracking_url) {
    lines.push("");
    lines.push(`Jejak status kerja: ${payload.tracking_url}`);
  }

  return lines.join("\n");
}

/**
 * Generates a `https://wa.me/...` link safely or returns `null` if phone is empty.
 * @param {string | null | undefined} phone
 * @param {string} message
 */
export function buildServisLokaWhatsAppUrl(phone, message) {
  const digits = normalizeWhatsAppDigits(phone);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(String(message ?? ""))}`;
}
