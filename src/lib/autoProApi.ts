import { getAuthSession } from "./authSession.ts";
import { laravelIdentityApiBase } from "./identityApi.ts";

export type AutoProWorkshop = {
  id: string;
  project_id: string;
  workshop_name: string;
  tagline: string | null;
  primary_color: string;
  hero_title: string | null;
  hero_subtitle: string | null;
  phone: string | null;
  email: string | null;
  whatsapp_number: string | null;
  whatsapp_enabled: boolean;
  notify_email: string | null;
  wa_templates_json: Record<string, string>;
  operating_days: string;
  operating_hours: string;
  service_areas: string | null;
  address: string | null;
  max_daily_vehicles: number;
  template_version: string;
  has_fonnte_token?: boolean;
  published_slug?: string | null;
  published_url?: string | null;
};

export type AutoProAdminJob = {
  id: string;
  job_number: string;
  preferred_date: string;
  slot_label: string | null;
  slot_locked: boolean;
  status: string;
  status_label: string;
  payment_status: "unpaid" | "paid";
  mechanic_id: string | null;
  bay_id: string | null;
  diagnosis_notes: string | null;
  estimated_total_sen: number;
  approved_total_sen: number;
  whatsapp_guest_url?: string | null;
  customer?: { id: string; name: string; phone: string };
  vehicle?: { id: string; plate_number: string; brand: string | null; model: string | null; latest_mileage: number | null };
  package?: { id: string; name: string };
  quotations?: Array<{ id: string; version_no: number; status: string; total_sen: number; valid_until: string | null }>;
};

export type AutoProMechanic = { id: string; name: string; specialty: string | null; phone: string | null; is_active: boolean };
export type AutoProWorkBay = { id: string; name: string; bay_type: string; is_active: boolean };
export type AutoProSlot = { id: string; label: string; start_time: string; end_time: string; capacity: number };
export type AutoProCustomerRow = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  vehicles: Array<{
    id: string;
    plate_number: string;
    brand: string | null;
    model: string | null;
    latest_mileage: number | null;
    jobs?: Array<{ id: string; job_number: string; status: string; preferred_date: string; approved_total_sen: number; estimated_total_sen: number }>;
  }>;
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
  const res = await fetch(`${laravelIdentityApiBase()}${path}`, {
    ...init,
    headers: { ...authHeaders(), ...(init.headers ?? {}) },
  });
  const json = (await res.json().catch(() => ({}))) as T & { message?: string };
  if (!res.ok) throw new Error(json.message || `Ralat pelayan (${res.status})`);
  return json;
}

export const fetchAutoProWorkshop = (pid: string) =>
  req<AutoProWorkshop>(`/api/autopro/${encodeURIComponent(pid)}/workshop`);

export const updateAutoProWorkshop = (pid: string, body: Record<string, unknown>) =>
  req<AutoProWorkshop>(`/api/autopro/${encodeURIComponent(pid)}/workshop`, { method: "PUT", body: JSON.stringify(body) });

export const publishAutoProWorkshop = (pid: string, slug?: string) =>
  req<{ published: boolean; site_url: string; slug: string }>(`/api/autopro/${encodeURIComponent(pid)}/publish`, {
    method: "POST",
    body: JSON.stringify(slug ? { slug } : {}),
  });

export const fetchAutoProCatalog = (pid: string) =>
  req<{
    categories: Array<{ id: string; name: string }>;
    packages: Array<{ id: string; name: string; price_type: string; base_price_sen: number; confirmation_mode: string }>;
    slots: AutoProSlot[];
    blocked_dates: Array<{ id: string; blocked_date: string; reason: string | null }>;
  }>(`/api/autopro/${encodeURIComponent(pid)}/catalog`);

export const updateAutoProSlot = (pid: string, slotId: string, body: Record<string, unknown>) =>
  req(`/api/autopro/${encodeURIComponent(pid)}/slots/${encodeURIComponent(slotId)}`, { method: "PUT", body: JSON.stringify(body) });

export const fetchAutoProResources = (pid: string) =>
  req<{ mechanics: AutoProMechanic[]; bays: AutoProWorkBay[] }>(`/api/autopro/${encodeURIComponent(pid)}/resources`);

export const createAutoProMechanic = (pid: string, body: { name: string; specialty?: string }) =>
  req<AutoProMechanic>(`/api/autopro/${encodeURIComponent(pid)}/mechanics`, { method: "POST", body: JSON.stringify(body) });

export const createAutoProBay = (pid: string, body: { name: string; bay_type?: string }) =>
  req<AutoProWorkBay>(`/api/autopro/${encodeURIComponent(pid)}/bays`, { method: "POST", body: JSON.stringify(body) });

export const fetchAutoProCustomers = (pid: string) =>
  req<{ data: AutoProCustomerRow[] }>(`/api/autopro/${encodeURIComponent(pid)}/customers`);

export const fetchAutoProJobs = (pid: string) =>
  req<{ data: AutoProAdminJob[] }>(`/api/autopro/${encodeURIComponent(pid)}/jobs`);

export const updateAutoProJob = (pid: string, jobId: string, body: Record<string, unknown>) =>
  req<{ job: AutoProAdminJob; notification?: { status: string; whatsapp_url: string | null } }>(
    `/api/autopro/${encodeURIComponent(pid)}/jobs/${encodeURIComponent(jobId)}`,
    { method: "PUT", body: JSON.stringify(body) },
  );

export const createAutoProQuotation = (
  pid: string,
  jobId: string,
  body: {
    valid_until?: string;
    workshop_note?: string;
    items: Array<{ item_type: "inspection" | "labour" | "part" | "addon"; label: string; qty: number; unit_price_sen: number }>;
  },
) =>
  req(`/api/autopro/${encodeURIComponent(pid)}/jobs/${encodeURIComponent(jobId)}/quotations`, {
    method: "POST",
    body: JSON.stringify(body),
  });
