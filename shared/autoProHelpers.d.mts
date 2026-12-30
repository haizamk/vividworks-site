export declare const AUTOPRO_TEMPLATE_ID: "autopro-garage";
export declare const AUTOPRO_TEMPLATE_VERSION: "1.0";

export type AutoProStatusKey =
  | "request_received"
  | "confirmed"
  | "vehicle_checked_in"
  | "inspection_in_progress"
  | "quote_prepared"
  | "quote_approved"
  | "repair_in_progress"
  | "awaiting_parts"
  | "final_inspection"
  | "ready_for_pickup"
  | "picked_up"
  | "cancelled";

export type AutoProStatusMeta = {
  key: AutoProStatusKey;
  label: string;
  step: number;
  tone: "info" | "warning" | "primary" | "success" | "danger";
};

export declare const AUTOPRO_STATUSES: readonly AutoProStatusMeta[];
export declare const AUTOPRO_STATUS_MAP: Record<string, AutoProStatusMeta>;
export declare const AUTOPRO_ALLOWED_STATUS_KEYS: readonly AutoProStatusKey[];
export declare const MALAYSIA_CAR_BRANDS: Record<string, readonly string[]>;
export declare const DEFAULT_AUTOPRO_WA_TEMPLATES: Record<string, string>;

export declare function normalizePlateNumber(raw: string | null | undefined): string;
export declare function normalizePhoneDigits(phone: string | null | undefined): string;
export declare function matchesPhoneLast4(
  fullPhone: string | null | undefined,
  last4Input: string | null | undefined,
): boolean;
export declare function getAutoProStatusLabel(statusKey: string): string;
export declare function getAutoProProgressPercent(statusKey: string): number;
export declare function formatSenToMyr(sen: number): string;

export declare function calculateQuotationTotal(
  items: Array<{
    item_type?: "inspection" | "labour" | "part" | "addon";
    qty?: number;
    unit_price_sen?: number;
  }>,
): {
  items_count: number;
  total_sen: number;
  breakdown: {
    inspection_sen: number;
    labour_sen: number;
    part_sen: number;
    addon_sen: number;
  };
  normalized_items: Array<{
    item_type: "inspection" | "labour" | "part" | "addon";
    qty: number;
    unit_price_sen: number;
    line_total_sen: number;
  }>;
};

export declare function isQuotationExpired(
  validUntilIso: string | null | undefined,
  nowDate?: Date,
): boolean;

export declare function renderWhatsAppTemplate(
  templateText: string,
  vars: Record<string, string | number | null | undefined>,
): string;

export declare function buildAutoProWhatsAppUrl(
  phone: string | null | undefined,
  message: string,
): string | null;
