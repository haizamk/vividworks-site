// pragma: allowlist secret
import { clearSession, readSession } from "./platformStaffSession";
import type { ApiError, LoginResponse, MeResponse, Paginated } from "./platformStaffTypes";

const baseUrl = () => {
  const configured = import.meta.env.VITE_PLATFORM_STAFF_API_URL as string | undefined;
  if (!configured?.trim()) {
    throw new Error("VITE_PLATFORM_STAFF_API_URL is not set");
  }
  return configured.replace(/\/$/, "");
};

type RequestOptions = {
  method?: string;
  body?: unknown;
  searchParams?: Record<string, string | number | undefined>;
  skipAuth?: boolean;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const session = options.skipAuth ? null : readSession();
  const url = new URL(`${baseUrl()}${path}`, window.location.origin);
  if (options.searchParams) {
    for (const [key, value] of Object.entries(options.searchParams)) {
      if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
    }
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (session?.token) headers.Authorization = `Bearer ${session.token}`;

  const response = await fetch(url.pathname + url.search, {
    method: options.method ?? (options.body !== undefined ? "POST" : "GET"),
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await response.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = { message: text };
    }
  }

  if (response.status === 401) {
    clearSession();
    const err: ApiError = {
      message: (json as { message?: string })?.message ?? "Unauthorized",
      status: 401,
    };
    throw err;
  }

  if (!response.ok) {
    const fields = (json as { errors?: Record<string, string[]> })?.errors;
    const err: ApiError = {
      message: (json as { message?: string })?.message ?? `Request failed (${response.status})`,
      status: response.status,
      fields,
    };
    throw err;
  }

  return json as T;
}

export const platformStaffApi = {
  login(email: string, password: string) {
    return request<LoginResponse>("/login", {
      method: "POST",
      skipAuth: true,
      body: { email, password, device_name: "gosme-platform-staff-console" },
    });
  },
  logout() {
    return request<{ message: string }>("/logout", { method: "POST" });
  },
  me() {
    return request<MeResponse>("/me");
  },
  get<T>(path: string, searchParams?: Record<string, string | number | undefined>) {
    return request<T>(path, { searchParams });
  },
  post<T>(path: string, body?: unknown) {
    return request<T>(path, { method: "POST", body });
  },
  patch<T>(path: string, body: unknown) {
    return request<T>(path, { method: "PATCH", body });
  },
  put<T>(path: string, body: unknown) {
    return request<T>(path, { method: "PUT", body });
  },
  delete<T>(path: string, body?: unknown) {
    return request<T>(path, { method: "DELETE", body });
  },
  paginated<T>(path: string, searchParams?: Record<string, string | number | undefined>) {
    return request<Paginated<T>>(path, { searchParams });
  },
  async downloadBlob(
    path: string,
    searchParams?: Record<string, string | number | undefined>,
  ): Promise<Blob> {
    const session = readSession();
    const url = new URL(`${baseUrl()}${path}`, window.location.origin);
    if (searchParams) {
      for (const [key, value] of Object.entries(searchParams)) {
        if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
      }
    }
    const headers: Record<string, string> = {};
    if (session?.token) headers.Authorization = `Bearer ${session.token}`;
    const response = await fetch(url.pathname + url.search, { headers });
    if (response.status === 401) {
      clearSession();
      throw { message: "Unauthorized", status: 401 } satisfies ApiError;
    }
    if (!response.ok) {
      const json = (await response.json().catch(() => ({}))) as { message?: string };
      throw {
        message: json.message ?? `Request failed (${response.status})`,
        status: response.status,
      } satisfies ApiError;
    }
    return response.blob();
  },
};