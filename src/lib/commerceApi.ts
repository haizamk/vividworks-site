import { authRequestHeaders, getBearerToken } from "./authSession.ts";
import { IdentityApiError, laravelIdentityApiBase } from "./identityApi.ts";

export function formatMyrFromSen(sen: number | null | undefined): string {
  const safe = typeof sen === "number" && Number.isFinite(sen) ? sen : 0;
  return `RM${(safe / 100).toFixed(2)}`;
}

export function parseMyrToSen(raw: string): number {
  const cleaned = raw.replace(/[^\d.]/g, "").trim();
  if (!cleaned) return 0;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100);
}

export type ProBusinessModuleItem = {
  key: string;
  name: string;
  summary: string;
  status: "active" | "coming_soon" | "planned";
};

export type CommerceStatusResponse = {
  enabled: boolean;
  allowed: boolean;
  plan_code: string;
  max_products: number;
  modules?: ProBusinessModuleItem[];
  store: {
    id: string;
    store_name: string;
    status: "active" | "paused";
    products_count: number;
    orders_count: number;
    customers_count: number;
  } | null;
};

export type CommerceStore = {
  id: string;
  project_id: string;
  store_name: string;
  store_logo_url: string | null;
  primary_color: string;
  hero_title: string | null;
  hero_subtitle: string | null;
  hero_image_url: string | null;
  operating_hours: string | null;
  currency: string;
  whatsapp_number: string | null;
  whatsapp_order_enabled: boolean;
  online_payment_enabled: boolean;
  payment_provider: "toyyibpay" | "billplz" | null;
  payment_sandbox: boolean;
  payment_credentials_configured: boolean;
  shipping_west_my_sen: number;
  shipping_east_my_sen: number;
  free_shipping_min_sen: number | null;
  cod_enabled: boolean;
  cod_fee_sen: number;
  pickup_enabled: boolean;
  pickup_address: string | null;
  meta_pixel_id: string | null;
  tiktok_pixel_id: string | null;
  ga4_measurement_id: string | null;
  status: "active" | "paused";
  publication?: {
    slug: string;
    site_url: string;
  } | null;
  stats: {
    products_count: number;
    orders_count: number;
    paid_revenue_sen: number;
    customers_count: number;
  };
};

export type CommerceCategory = {
  id: string;
  store_id: string;
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
};

export type CommerceProduct = {
  id: string;
  store_id: string;
  category_id: string | null;
  category?: { id: string; name: string; slug: string } | null;
  name: string;
  slug: string;
  sku: string | null;
  description: string | null;
  price_sen: number;
  compare_at_price_sen: number | null;
  stock_qty: number | null;
  track_stock: boolean;
  image_url: string | null;
  gallery_urls?: string[] | null;
  variants?: Array<{ label: string; price_sen?: number | null }> | null;
  is_featured: boolean;
  is_active: boolean;
};

export type CommerceCoupon = {
  id: string;
  code: string;
  discount_type: "percent" | "fixed_sen";
  discount_value: number;
  min_order_sen: number;
  max_uses: number | null;
  used_count: number;
  expires_at: string | null;
  is_active: boolean;
};

export type CommerceOrder = {
  id: string;
  order_number: string;
  tracking_token: string;
  status: "pending_payment" | "paid" | "processing" | "shipped" | "completed" | "cancelled";
  payment_method: "whatsapp" | "toyyibpay" | "billplz" | "cod";
  payment_status: "unpaid" | "paid" | "failed" | "refunded";
  shipping_method: "west_my" | "east_my" | "cod" | "pickup";
  shipping_courier: string | null;
  shipping_tracking_number: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  shipping_address: string | null;
  coupon_code: string | null;
  subtotal_sen: number;
  discount_sen: number;
  shipping_sen: number;
  total_sen: number;
  created_at: string;
  items: Array<{
    id: string;
    product_name: string;
    variant_label: string | null;
    quantity: number;
    unit_price_sen: number;
    line_total_sen: number;
  }>;
};

export type CommerceCustomer = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  region: "west_my" | "east_my";
  default_address: string | null;
  orders_count: number;
  total_spent_sen: number;
  last_order_at: string | null;
};

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const base = laravelIdentityApiBase();
  if (!base) {
    throw new IdentityApiError("API tidak dikonfigurasi.", {}, 0);
  }
  const token = getBearerToken();
  if (!token) {
    throw new IdentityApiError("Sila log masuk semula.", {}, 401);
  }
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: authRequestHeaders({
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers as Record<string, string> | undefined),
    }),
  });
  const parsed = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok) {
    const msg =
      parsed && typeof parsed.message === "string"
        ? parsed.message
        : `Permintaan gagal (HTTP ${response.status}).`;
    throw new IdentityApiError(msg, {}, response.status);
  }
  return parsed as T;
}

export function fetchCommerceStatus(projectId?: string | null) {
  const qs = projectId ? `?project_id=${encodeURIComponent(projectId)}` : "";
  return apiRequest<CommerceStatusResponse>(`/api/commerce/status${qs}`);
}

export function fetchCommerceStore(projectId: string) {
  return apiRequest<CommerceStore>(`/api/commerce/${encodeURIComponent(projectId)}/store`);
}

export function updateCommerceStore(projectId: string, payload: Record<string, unknown>) {
  return apiRequest<CommerceStore>(`/api/commerce/${encodeURIComponent(projectId)}/store`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function fetchCommerceCategories(projectId: string) {
  return apiRequest<{ data: CommerceCategory[] }>(
    `/api/commerce/${encodeURIComponent(projectId)}/categories`,
  );
}

export function createCommerceCategory(projectId: string, name: string) {
  return apiRequest<CommerceCategory>(
    `/api/commerce/${encodeURIComponent(projectId)}/categories`,
    { method: "POST", body: JSON.stringify({ name }) },
  );
}

export function deleteCommerceCategory(projectId: string, categoryId: string) {
  return apiRequest<{ deleted: boolean }>(
    `/api/commerce/${encodeURIComponent(projectId)}/categories/${encodeURIComponent(categoryId)}`,
    { method: "DELETE" },
  );
}

export function fetchCommerceProducts(projectId: string) {
  return apiRequest<{ data: CommerceProduct[] }>(
    `/api/commerce/${encodeURIComponent(projectId)}/products`,
  );
}

export function createCommerceProduct(projectId: string, payload: Record<string, unknown>) {
  return apiRequest<CommerceProduct>(
    `/api/commerce/${encodeURIComponent(projectId)}/products`,
    { method: "POST", body: JSON.stringify(payload) },
  );
}

export function updateCommerceProduct(
  projectId: string,
  productId: string,
  payload: Record<string, unknown>,
) {
  return apiRequest<CommerceProduct>(
    `/api/commerce/${encodeURIComponent(projectId)}/products/${encodeURIComponent(productId)}`,
    { method: "PUT", body: JSON.stringify(payload) },
  );
}

export function deleteCommerceProduct(projectId: string, productId: string) {
  return apiRequest<{ deleted: boolean }>(
    `/api/commerce/${encodeURIComponent(projectId)}/products/${encodeURIComponent(productId)}`,
    { method: "DELETE" },
  );
}

export function fetchCommerceCoupons(projectId: string) {
  return apiRequest<{ data: CommerceCoupon[] }>(
    `/api/commerce/${encodeURIComponent(projectId)}/coupons`,
  );
}

export function createCommerceCoupon(projectId: string, payload: Record<string, unknown>) {
  return apiRequest<CommerceCoupon>(`/api/commerce/${encodeURIComponent(projectId)}/coupons`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function toggleCommerceCoupon(projectId: string, couponId: string, is_active: boolean) {
  return apiRequest<CommerceCoupon>(
    `/api/commerce/${encodeURIComponent(projectId)}/coupons/${encodeURIComponent(couponId)}`,
    { method: "PUT", body: JSON.stringify({ is_active }) },
  );
}

export function deleteCommerceCoupon(projectId: string, couponId: string) {
  return apiRequest<{ deleted: boolean }>(
    `/api/commerce/${encodeURIComponent(projectId)}/coupons/${encodeURIComponent(couponId)}`,
    { method: "DELETE" },
  );
}

export function fetchCommerceOrders(projectId: string) {
  return apiRequest<{ data: CommerceOrder[] }>(
    `/api/commerce/${encodeURIComponent(projectId)}/orders`,
  );
}

export function updateCommerceOrder(
  projectId: string,
  orderId: string,
  payload: Record<string, unknown>,
) {
  return apiRequest<CommerceOrder>(
    `/api/commerce/${encodeURIComponent(projectId)}/orders/${encodeURIComponent(orderId)}`,
    { method: "PUT", body: JSON.stringify(payload) },
  );
}

export function fetchCommerceCustomers(projectId: string) {
  return apiRequest<{ data: CommerceCustomer[] }>(
    `/api/commerce/${encodeURIComponent(projectId)}/customers`,
  );
}

export async function downloadCustomersCsv(projectId: string): Promise<void> {
  const base = laravelIdentityApiBase();
  const response = await fetch(
    `${base}/api/commerce/${encodeURIComponent(projectId)}/customers/export`,
    { headers: authRequestHeaders({ Accept: "text/csv" }) },
  );
  if (!response.ok) {
    throw new IdentityApiError("Gagal mengeksport CSV pelanggan.", {}, response.status);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `pelanggan-${projectId}.csv`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function publishCommerceStore(
  projectId: string,
  slug?: string,
  template: "kedai-moden" | "sajian-moden" = "kedai-moden",
) {
  return apiRequest<{
    published: boolean;
    template: string;
    release_id: string;
    slug: string;
    site_url: string;
  }>(`/api/commerce/${encodeURIComponent(projectId)}/publish`, {
    method: "POST",
    body: JSON.stringify({
      ...(slug && slug.trim() ? { slug: slug.trim() } : {}),
      template,
    }),
  });
}

export async function fetchPublicStorefront(slug: string) {
  const base = laravelIdentityApiBase();
  if (!base) {
    throw new IdentityApiError("API tidak dikonfigurasi.", {}, 0);
  }
  const response = await fetch(`${base}/api/public/stores/${encodeURIComponent(slug)}`, {
    headers: { Accept: "application/json" },
  });
  const parsed = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok || !parsed) {
    const msg =
      parsed && typeof parsed.message === "string"
        ? parsed.message
        : "Kedai tidak ditemui atau belum diterbitkan.";
    throw new IdentityApiError(msg, {}, response.status);
  }
  return parsed as {
    store: import("../commerce/kedaiModen/demoStoreData.ts").StorefrontStoreConfig;
    categories: import("../commerce/kedaiModen/demoStoreData.ts").StorefrontCategory[];
    products: import("../commerce/kedaiModen/demoStoreData.ts").StorefrontProduct[];
  };
}
