import { getAuthSession } from "./authSession.ts";
import { laravelIdentityApiBase } from "./identityApi.ts";

export type ServisLokaBusiness = {
  id: string;
  project_id: string;
  business_name: string;
  tagline: string | null;
  logo_url: string | null;
  primary_color: string;
  hero_title: string | null;
  hero_subtitle: string | null;
  hero_image_url: string | null;
  phone: string | null;
  email: string | null;
  whatsapp_number: string | null;
  whatsapp_enabled: boolean;
  fonnte_device_label: string | null;
  notify_email: string | null;
  operating_days: string;
  operating_hours: string;
  service_areas: string | null;
  address: string | null;
  online_payment_enabled: boolean;
  payment_provider: "toyyibpay" | "billplz" | null;
  payment_sandbox: boolean;
  default_travel_fee_sen: number;
  template_version: string;
  status: "active" | "paused";
  has_fonnte_token?: boolean;
  has_payment_credentials?: boolean;
  credentials_status?: Record<string, boolean>;
  published_slug?: string | null;
  published_url?: string | null;
};

export type ServisLokaPackage = {
  id: string;
  category: "service" | "repair";
  name: string;
  slug: string;
  description: string | null;
  price_type: "fixed" | "starting_from" | "inspection";
  base_price_sen: number;
  price_unit_label: string;
  duration_minutes: number;
  included_items_json: string[] | null;
  confirmation_mode: "auto_confirm" | "owner_approval";
  payment_mode: "pay_on_site" | "fpx_prepay";
  is_popular: boolean;
  is_active: boolean;
};

export type ServisLokaSlot = {
  id: string;
  label: string;
  start_time: string;
  end_time: string;
  capacity: number;
  is_active: boolean;
};

export type ServisLokaAdminBooking = {
  id: string;
  booking_number: string;
  tracking_token: string;
  tracking_url?: string;
  customer_name: string;
  customer_phone: string;
  service_address: string;
  area: string | null;
  preferred_date: string;
  slot_label: string | null;
  slot_locked: boolean;
  status: string;
  status_label: string;
  payment_mode: string;
  payment_status: string;
  unit_count: number;
  estimated_total_sen: number;
  final_total_sen: number;
  assigned_technician: string | null;
  whatsapp_guest_url?: string | null;
  package?: { id: string; name: string; category: string };
  quote?: { id: string; status: string; total_sen: number; owner_note: string | null } | null;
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

export function fetchServisLokaBusiness(projectId: string) {
  return req<ServisLokaBusiness>(`/api/servisloka/${encodeURIComponent(projectId)}/business`);
}

export function updateServisLokaBusiness(projectId: string, body: Record<string, unknown>) {
  return req<ServisLokaBusiness>(`/api/servisloka/${encodeURIComponent(projectId)}/business`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function publishServisLokaBusiness(projectId: string, slug?: string) {
  return req<{ published: boolean; site_url: string; slug: string; template: string }>(
    `/api/servisloka/${encodeURIComponent(projectId)}/publish`,
    { method: "POST", body: JSON.stringify(slug ? { slug } : {}) },
  );
}

export function fetchServisLokaPackages(projectId: string) {
  return req<{ data: ServisLokaPackage[] }>(`/api/servisloka/${encodeURIComponent(projectId)}/packages`);
}

export function createServisLokaPackage(projectId: string, body: Record<string, unknown>) {
  return req<ServisLokaPackage>(`/api/servisloka/${encodeURIComponent(projectId)}/packages`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function deleteServisLokaPackage(projectId: string, packageId: string) {
  return req<{ deleted: boolean }>(
    `/api/servisloka/${encodeURIComponent(projectId)}/packages/${encodeURIComponent(packageId)}`,
    { method: "DELETE" },
  );
}

export function fetchServisLokaSlots(projectId: string) {
  return req<{ slots: ServisLokaSlot[]; blocked_dates: Array<{ id: string; blocked_date: string; reason: string | null }> }>(
    `/api/servisloka/${encodeURIComponent(projectId)}/slots`,
  );
}

export function updateServisLokaSlot(projectId: string, slotId: string, body: Record<string, unknown>) {
  return req<ServisLokaSlot>(
    `/api/servisloka/${encodeURIComponent(projectId)}/slots/${encodeURIComponent(slotId)}`,
    { method: "PUT", body: JSON.stringify(body) },
  );
}

export function fetchServisLokaBookings(projectId: string) {
  return req<{ data: ServisLokaAdminBooking[] }>(`/api/servisloka/${encodeURIComponent(projectId)}/bookings`);
}

export function updateServisLokaBookingStatus(
  projectId: string,
  bookingId: string,
  body: { status: string; public_note?: string; assigned_technician?: string; notify_whatsapp?: boolean },
) {
  return req<{
    booking: ServisLokaAdminBooking;
    notification?: { channel: string; status: string; whatsapp_url: string | null };
  }>(`/api/servisloka/${encodeURIComponent(projectId)}/bookings/${encodeURIComponent(bookingId)}/status`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function upsertServisLokaQuote(
  projectId: string,
  bookingId: string,
  body: {
    owner_note?: string;
    items: Array<{ item_type: "package" | "inspection" | "travel" | "part" | "addon"; label: string; qty: number; unit_price_sen: number }>;
  },
) {
  return req(`/api/servisloka/${encodeURIComponent(projectId)}/bookings/${encodeURIComponent(bookingId)}/quote`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}
