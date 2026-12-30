import { getAuthSession } from "./authSession.ts";
import { laravelIdentityApiBase } from "./identityApi.ts";

export type StayLokaProperty = {
  id: string;
  project_id: string;
  property_name: string;
  logo_url: string | null;
  primary_color: string;
  hero_title: string | null;
  hero_subtitle: string | null;
  hero_image_url: string | null;
  address: string | null;
  google_maps_url: string | null;
  operating_hours: string | null;
  whatsapp_number: string | null;
  whatsapp_booking_enabled: boolean;
  whatsapp_webhook_url: string | null;
  online_payment_enabled: boolean;
  payment_provider: "toyyibpay" | "billplz" | null;
  payment_sandbox: boolean;
  deposit_percent: number;
  weekend_days_json: number[];
  check_in_time: string;
  check_out_time: string;
  cancellation_policy: string | null;
  hold_minutes: number;
  min_lead_days: number;
  max_advance_days: number;
  template_version: string;
  status: "active" | "paused";
  credentials_status?: Record<string, boolean>;
  has_payment_credentials?: boolean;
  published_slug?: string | null;
  published_url?: string | null;
};

export type StayLokaUnit = {
  id: string;
  name: string;
  slug: string;
  unit_type: string;
  description: string | null;
  bedrooms: number;
  max_guests: number;
  amenities_json: string[] | null;
  address: string | null;
  google_maps_url: string | null;
  image_url: string | null;
  gallery_urls: string[] | null;
  weekday_rate_sen: number;
  weekend_rate_sen: number;
  cleaning_fee_sen: number;
  min_nights: number;
  is_active: boolean;
  seasonal_rates?: Array<{
    id: string;
    label: string;
    start_date: string;
    end_date: string;
    nightly_rate_sen: number;
  }>;
};

export type StayLokaAdminBooking = {
  id: string;
  booking_number: string;
  guest_name: string;
  guest_phone: string;
  guest_email: string | null;
  unit_id: string;
  unit?: { id: string; name: string; google_maps_url?: string | null };
  check_in_date: string;
  check_out_date: string;
  nights_count: number;
  guests_count: number;
  total_sen: number;
  deposit_percent: number;
  deposit_sen: number;
  balance_sen: number;
  balance_paid_at: string | null;
  status: string;
  payment_method: string;
  payment_status: string;
  whatsapp_guest_url?: string | null;
  created_at: string;
};

function authHeaders(): HeadersInit {
  const token = getAuthSession()?.token ?? "";
  return {
    Accept: "application/json",
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function req<T>(path: string, init: RequestInit = {}): Promise<T> {
  const base = laravelIdentityApiBase();
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: { ...authHeaders(), ...(init.headers ?? {}) },
  });
  const json = (await res.json().catch(() => ({}))) as T & { message?: string };
  if (!res.ok) {
    throw new Error(json.message || `Ralat pelayan (${res.status})`);
  }
  return json;
}

export function fetchStayLokaProperty(projectId: string) {
  return req<StayLokaProperty>(`/api/stayloka/${encodeURIComponent(projectId)}/property`);
}

export function updateStayLokaProperty(projectId: string, body: Record<string, unknown>) {
  return req<StayLokaProperty>(`/api/stayloka/${encodeURIComponent(projectId)}/property`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function publishStayLokaProperty(projectId: string, slug?: string) {
  return req<{ published: boolean; site_url: string; slug: string; template: string }>(
    `/api/stayloka/${encodeURIComponent(projectId)}/publish`,
    { method: "POST", body: JSON.stringify(slug ? { slug } : {}) },
  );
}

export function fetchStayLokaUnits(projectId: string) {
  return req<{ data: StayLokaUnit[] }>(`/api/stayloka/${encodeURIComponent(projectId)}/units`);
}

export function createStayLokaUnit(projectId: string, body: Record<string, unknown>) {
  return req<StayLokaUnit>(`/api/stayloka/${encodeURIComponent(projectId)}/units`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function deleteStayLokaUnit(projectId: string, unitId: string) {
  return req<{ deleted: boolean }>(
    `/api/stayloka/${encodeURIComponent(projectId)}/units/${encodeURIComponent(unitId)}`,
    { method: "DELETE" },
  );
}

export function createStayLokaSeasonalRate(projectId: string, unitId: string, body: Record<string, unknown>) {
  return req(`/api/stayloka/${encodeURIComponent(projectId)}/units/${encodeURIComponent(unitId)}/seasonal-rates`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function blockStayLokaDates(projectId: string, unitId: string, body: { start_date: string; end_date: string; reason?: string }) {
  return req<{ blocked_nights: number }>(
    `/api/stayloka/${encodeURIComponent(projectId)}/units/${encodeURIComponent(unitId)}/block-dates`,
    { method: "POST", body: JSON.stringify(body) },
  );
}

export function fetchStayLokaBookings(projectId: string) {
  return req<{ data: StayLokaAdminBooking[] }>(`/api/stayloka/${encodeURIComponent(projectId)}/bookings`);
}

export function updateStayLokaBooking(
  projectId: string,
  bookingId: string,
  action: "confirm" | "check_in" | "complete" | "cancel" | "mark_balance_paid" | "mark_refunded",
) {
  return req<StayLokaAdminBooking>(
    `/api/stayloka/${encodeURIComponent(projectId)}/bookings/${encodeURIComponent(bookingId)}`,
    { method: "PUT", body: JSON.stringify({ action }) },
  );
}
