// pragma: allowlist secret
export type PlatformRole = "SUPER_ADMIN" | "ADMIN" | "BILLING_ADMIN" | "SUPPORT"; // pragma: allowlist secret

export type PaginationMeta = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

export type Paginated<T> = {
  data: T[];
  meta: PaginationMeta;
};

export type MeResponse = {
  user: {
    id: string;
    email: string;
    email_verified: boolean;
    account_status: string;
  };
  staff: {
    id: string;
    platform_role: PlatformRole;
    status: string;
  };
  permissions: string[];
};

export type LoginResponse = {
  token: string;
  platform_role: PlatformRole;
  staff: {
    id: string;
    user_id: string;
    email: string;
    platform_role: PlatformRole;
    status: string;
  };
};

export type ApiError = {
  message: string;
  status: number;
  fields?: Record<string, string[]>;
};