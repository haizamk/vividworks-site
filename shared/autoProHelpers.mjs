/**
 * GOSME Suite — AutoPro Garage v1.0 (Car Service & Repair Template)
 * Pure, deterministic helpers shared between React frontend, demo mode, and unit tests.
 */

export const AUTOPRO_TEMPLATE_ID = "autopro-garage";
export const AUTOPRO_TEMPLATE_VERSION = "1.0";

export const AUTOPRO_STATUSES = [
  { key: "request_received", label: "Permohonan Diterima", step: 1, tone: "info" },
  { key: "confirmed", label: "Tempahan Disahkan", step: 2, tone: "primary" },
  { key: "vehicle_checked_in", label: "Kenderaan Diterima di Bengkel", step: 3, tone: "primary" },
  { key: "inspection_in_progress", label: "Pemeriksaan Dilakukan", step: 4, tone: "info" },
  { key: "quote_prepared", label: "Anggaran Kos Disediakan", step: 5, tone: "warning" },
  { key: "quote_approved", label: "Pelanggan Meluluskan Anggaran", step: 6, tone: "success" },
  { key: "repair_in_progress", label: "Kerja Pembaikan Bermula", step: 7, tone: "info" },
  { key: "awaiting_parts", label: "Menunggu Alat Ganti", step: 8, tone: "warning" },
  { key: "final_inspection", label: "Pemeriksaan Akhir", step: 9, tone: "info" },
  { key: "ready_for_pickup", label: "Kenderaan Siap Diambil", step: 10, tone: "success" },
  { key: "picked_up", label: "Kenderaan Telah Diambil", step: 11, tone: "success" },
  { key: "cancelled", label: "Dibatalkan", step: 0, tone: "danger" },
];

export const AUTOPRO_STATUS_MAP = Object.fromEntries(
  AUTOPRO_STATUSES.map((s) => [s.key, s]),
);

export const AUTOPRO_ALLOWED_STATUS_KEYS = AUTOPRO_STATUSES.map((s) => s.key);

export const MALAYSIA_CAR_BRANDS = {
  Perodua: ["Myvi", "Axia", "Bezza", "Alza", "Ativa", "Aruz"],
  Proton: ["Saga", "Persona", "Iriz", "X50", "X70", "X90", "S70"],
  Honda: ["City", "Civic", "HR-V", "CR-V", "BR-V", "WR-V", "Accord"],
  Toyota: ["Vios", "Yaris", "Corolla Cross", "Hilux", "Innova", "Veloz", "Camry"],
  Mazda: ["Mazda 2", "Mazda 3", "CX-3", "CX-5", "CX-8"],
  Nissan: ["Almera", "Serena", "X-Trail", "Navara"],
  Mitsubishi: ["Xpander", "Triton", "ASX"],
  Hyundai: ["Elantra", "Ioniq 5", "Staria", "Tucson"],
  Kia: ["Carnival", "Sorento", "Sportage"],
  BMW: ["3 Series", "5 Series", "X1", "X3", "X5"],
  "Mercedes-Benz": ["A-Class", "C-Class", "E-Class", "GLA", "GLC"],
  BYD: ["Atto 3", "Dolphin", "Seal"],
  Chery: ["Omoda 5", "Tiggo 8 Pro", "Tiggo 7 Pro"],
  "Lain-lain": ["Model Lain"],
};

export const DEFAULT_AUTOPRO_WA_TEMPLATES = {
  request_received:
    "Assalamualaikum {{nama}}, permohonan tempahan servis di {{bengkel}} telah diterima.\nNo. Rujukan: {{no_rujukan}}\nKenderaan: {{plat}}\nServis: {{servis}}\nTarikh: {{tarikh}}\nJejak status: {{pautan_tracking}}",
  confirmed:
    "Assalamualaikum {{nama}}, tempahan anda di {{bengkel}} telah DISAHKAN.\nNo. Rujukan: {{no_rujukan}}\nKenderaan: {{plat}}\nTarikh & Slot: {{tarikh}}\nJejak status: {{pautan_tracking}}",
  inspection_reminder:
    "Peringatan mesra {{nama}}: temujanji pemeriksaan kenderaan {{plat}} di {{bengkel}} dijadualkan pada {{tarikh}}.\nNo. Rujukan: {{no_rujukan}}\nJejak status: {{pautan_tracking}}",
  quote_prepared:
    "Assalamualaikum {{nama}}, anggaran kos pembaikan bagi kenderaan {{plat}} di {{bengkel}} telah siap.\nJumlah Anggaran: {{jumlah}}\nNo. Rujukan: {{no_rujukan}}\nSemak & luluskan di sini: {{pautan_tracking}}",
  quote_approval_request:
    "Tindakan diperlukan {{nama}}: sila semak dan luluskan sebut harga pembaikan kenderaan {{plat}} ({{jumlah}}) sebelum kerja pembaikan diteruskan.\nPautan kelulusan: {{pautan_tracking}}",
  status_update:
    "Kemaskini status {{bengkel}} bagi kenderaan {{plat}} ({{no_rujukan}}): {{status}}.\nPantau perkembangan penuh: {{pautan_tracking}}",
  ready_for_pickup:
    "Berita baik {{nama}}! Kenderaan {{plat}} anda di {{bengkel}} telah SIAP untuk diambil.\nNo. Rujukan: {{no_rujukan}}\nJumlah Akhir: {{jumlah}}\nBayaran dibuat di kaunter bengkel semasa pengambilan.\nStatus penuh: {{pautan_tracking}}",
};

/**
 * Normalizes a Malaysian license plate number for exact lookup/dedup.
 * e.g. `" wxy 1234 "` -> `"WXY1234"`
 * @param {string | null | undefined} raw
 */
export function normalizePlateNumber(raw) {
  return String(raw ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "");
}

/**
 * Normalizes Malaysian phone numbers into digits with `60` prefix.
 * @param {string | null | undefined} phone
 */
export function normalizePhoneDigits(phone) {
  const digits = String(phone ?? "").replace(/\D+/g, "");
  if (!digits) return "";
  if (digits.startsWith("60")) return digits;
  if (digits.startsWith("0")) return `6${digits}`;
  return digits;
}

/**
 * Verifies the last 4 digits of a customer's phone number for PDPA tracking unlock.
 * @param {string | null | undefined} fullPhone
 * @param {string | null | undefined} last4Input
 */
export function matchesPhoneLast4(fullPhone, last4Input) {
  const stored = normalizePhoneDigits(fullPhone);
  const candidate = String(last4Input ?? "").replace(/\D+/g, "");
  if (stored.length < 4 || candidate.length !== 4) return false;
  return stored.endsWith(candidate);
}

/**
 * Returns the canonical Bahasa Melayu status label.
 * @param {string} statusKey
 */
export function getAutoProStatusLabel(statusKey) {
  return AUTOPRO_STATUS_MAP[statusKey]?.label ?? String(statusKey || "Tidak Diketahui");
}

/**
 * Returns progress percentage (0..100) for a job status.
 * @param {string} statusKey
 */
export function getAutoProProgressPercent(statusKey) {
  const step = AUTOPRO_STATUS_MAP[statusKey]?.step ?? 0;
  if (step <= 0) return 0;
  return Math.min(100, Math.round((step / 11) * 100));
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
 * Calculates itemized quotation total in integer sen with category breakdown.
 * @param {Array<{ item_type?: 'inspection'|'labour'|'part'|'addon'; qty?: number; unit_price_sen?: number }>} items
 */
export function calculateQuotationTotal(items) {
  const breakdown = {
    inspection_sen: 0,
    labour_sen: 0,
    part_sen: 0,
    addon_sen: 0,
  };
  if (!Array.isArray(items) || items.length === 0) {
    return { items_count: 0, total_sen: 0, breakdown, normalized_items: [] };
  }

  let totalSen = 0;
  const normalized = items.map((item) => {
    const qty = Math.max(1, Math.min(999, Math.round(Number(item?.qty ?? 1))));
    const unitPriceSen = Math.max(0, Math.round(Number(item?.unit_price_sen ?? 0)));
    const lineTotalSen = qty * unitPriceSen;
    const itemType =
      item?.item_type === "inspection" ||
      item?.item_type === "labour" ||
      item?.item_type === "part" ||
      item?.item_type === "addon"
        ? item.item_type
        : "part";

    totalSen += lineTotalSen;
    breakdown[`${itemType}_sen`] += lineTotalSen;

    return {
      item_type: itemType,
      qty,
      unit_price_sen: unitPriceSen,
      line_total_sen: lineTotalSen,
    };
  });

  return {
    items_count: normalized.length,
    total_sen: totalSen,
    breakdown,
    normalized_items: normalized,
  };
}

/**
 * Returns true if a quotation `valid_until` ISO date/timestamp is already in the past.
 * @param {string | null | undefined} validUntilIso
 * @param {Date} [nowDate]
 */
export function isQuotationExpired(validUntilIso, nowDate = new Date()) {
  if (!validUntilIso) return false;
  const raw = String(validUntilIso).trim();
  if (!raw) return false;
  const end = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? new Date(`${raw}T23:59:59+08:00`)
    : new Date(raw);
  if (Number.isNaN(end.getTime())) return false;
  return nowDate.getTime() > end.getTime();
}

/**
 * Renders a customizable WhatsApp template with `{{token}}` placeholders.
 * @param {string} templateText
 * @param {Record<string, string | number | null | undefined>} vars
 */
export function renderWhatsAppTemplate(templateText, vars) {
  return String(templateText ?? "").replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, (_m, key) => {
    const val = vars?.[key];
    return val === null || val === undefined ? "" : String(val);
  });
}

/**
 * Generates a `https://wa.me/...` link safely or returns `null` if phone is empty.
 * @param {string | null | undefined} phone
 * @param {string} message
 */
export function buildAutoProWhatsAppUrl(phone, message) {
  const digits = normalizePhoneDigits(phone);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(String(message ?? ""))}`;
}
