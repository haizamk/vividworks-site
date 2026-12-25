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
    name?: string;
    email: string;
    email_verified: boolean;
    account_status: string;
  };
  staff: {
    id: string;
    platform_role: PlatformRole;
    status: string;
    is_protected_super_admin?: boolean;
  };
  permissions: string[];
};

export type StaffPermissionsOverride = {
  grant: string[];
  revoke: string[];
};

export type StaffSummary = {
  total: number;
  active: number;
  inactive: number;
  super_admins: number;
  custom_permissions: number;
};

export type StaffActivityItem = {
  id: string;
  action: string;
  target_type?: string | null;
  target_id?: string | null;
  actor_user_id?: string | null;
  metadata?: Record<string, unknown>;
  created_at?: string | null;
};

export type StaffItem = {
  id: string;
  user_id: string;
  name?: string | null;
  email?: string | null;
  platform_role: PlatformRole;
  status: "active" | "inactive" | string;
  is_protected_super_admin?: boolean;
  permissions_override?: StaffPermissionsOverride | null;
  effective_permissions?: string[];
  permissions_count?: number;
  has_custom_permissions?: boolean;
  last_activity_at?: string | null;
  created_at?: string | null;
  deactivated_at?: string | null;
};

export type StaffDetail = StaffItem & {
  role_default_permissions?: string[];
  created_by?: { id: string; name?: string | null; email?: string | null } | null;
  deactivated_by?: { id: string; name?: string | null; email?: string | null } | null;
  recent_activity?: StaffActivityItem[];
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

export type AuditActor = {
  id: string;
  name?: string | null;
  email?: string | null;
};

export type AuditSummary = {
  total: number;
  today: number;
  blocked: number;
  modules_count: number;
};

export type AuditEventItem = {
  id: string;
  action: string;
  actor_user_id: string | null;
  actor?: AuditActor | null;
  target_type: string | null;
  target_id: string | null;
  target_label?: string | null;
  module?: string;
  category?: "security" | "mutation" | "view" | string;
  outcome?: "blocked" | "success" | string;
  metadata?: Record<string, unknown>;
  created_at: string | null;
};

export type AuditEventDetail = AuditEventItem & {
  request_id?: string | null;
  ip_address?: string | null;
};

export type AuditListResponse = {
  data: AuditEventItem[];
  meta: PaginationMeta & {
    summary?: AuditSummary;
    actors?: AuditActor[];
  };
};