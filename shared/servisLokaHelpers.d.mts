export declare const SERVISLOKA_TEMPLATE_ID: "servisloka-aircond";
export declare const SERVISLOKA_TEMPLATE_VERSION: "1.0";

export type ServisLokaStatusKey =
  | "request_received"
  | "awaiting_confirmation"
  | "confirmed"
  | "awaiting_schedule"
  | "technician_en_route"
  | "inspection_in_progress"
  | "work_in_progress"
  | "awaiting_parts"
  | "awaiting_quote_approval"
  | "completed"
  | "cancelled";

export type ServisLokaStatusMeta = {
  key: ServisLokaStatusKey;
  label: string;
  customerGroup: "received" | "confirmed" | "in_progress" | "pending_action" | "completed" | "cancelled";
  tone: "info" | "warning" | "primary" | "success" | "danger";
};

export declare const SERVISLOKA_STATUSES: readonly ServisLokaStatusMeta[];
export declare const SERVISLOKA_STATUS_MAP: Record<string, ServisLokaStatusMeta>;
export declare const SERVISLOKA_ALLOWED_STATUS_KEYS: readonly ServisLokaStatusKey[];
export declare const SERVISLOKA_PAYMENT_MODES: readonly ("pay_on_site" | "fpx_prepay")[];
export declare const SERVISLOKA_CONFIRMATION_MODES: readonly ("auto_confirm" | "owner_approval")[];

export declare function getServisLokaStatusLabel(statusKey: string): string;
export declare function formatSenToMyr(sen: number): string;

export declare function calculateServiceEstimate(input: {
  base_price_sen: number;
  price_type?: "fixed" | "starting_from" | "inspection";
  unit_count?: number;
  travel_fee_sen?: number;
}): {
  unit_count: number;
  unit_price_sen: number;
  subtotal_sen: number;
  travel_fee_sen: number;
  estimated_total_sen: number;
  is_inspection_fee: boolean;
  is_starting_from: boolean;
};

export declare function calculateQuoteTotal(
  items: Array<{ qty?: number; unit_price_sen?: number }>,
): {
  items_count: number;
  total_sen: number;
  normalized_items: Array<{ qty: number; unit_price_sen: number; line_total_sen: number }>;
};

export declare function maskServiceAddress(
  address: string | null | undefined,
  area: string | null | undefined,
  postcode: string | null | undefined,
): string;

export declare function normalizeWhatsAppDigits(phone: string | null | undefined): string;

export declare function buildServisLokaWhatsAppMessage(payload: {
  business_name?: string;
  booking_number: string;
  customer_name: string;
  service_name: string;
  preferred_date: string;
  slot_label?: string;
  unit_count?: number;
  area?: string;
  status?: string;
  estimated_total_sen?: number;
  tracking_url?: string;
  quote_total_sen?: number | null;
  context?: "received" | "confirmed" | "en_route" | "quote" | "completed" | "owner_notify";
}): string;

export declare function buildServisLokaWhatsAppUrl(
  phone: string | null | undefined,
  message: string,
): string | null;
