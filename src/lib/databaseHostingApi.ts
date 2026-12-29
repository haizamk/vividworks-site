import { authRequestHeaders, clearAuthSession, getBearerToken } from "./authSession.ts";
import { IdentityApiError, laravelIdentityApiBase, type IdentityFieldErrors } from "./identityApi.ts";

export type DatabaseServerSummary = {
  id: string;
  code: string;
  name: string;
  region: string;
  engine: string;
  engine_version: string;
  public_host: string | null;
  private_host: string;
  pgbouncer_tx_port: number;
  pgbouncer_session_port: number;
  status: string;
};

export type DatabaseConnectionInfo = {
  host: string;
  private_host: string;
  database: string;
  username: string;
  password: string;
  port_transaction: number;
  port_session: number;
  sslmode: string;
  connection_string_transaction: string;
  connection_string_session: string;
};

export type DatabaseInstanceItem = {
  id: string;
  display_name: string;
  db_name: string;
  owner_role: string;
  project_id: string | null;
  engine_version: string;
  status: string;
  enforcement_state: string;
  last_size_bytes: number;
  active_connections: number;
  grace_until: string | null;
  server: DatabaseServerSummary | null;
  created_at: string | null;
};

export type DatabaseQuotaSummary = {
  plan_code: string;
  source: string;
  max_databases: number;
  used_databases: number;
  max_storage_bytes: number;
  used_storage_bytes: number;
  usage_percent: number;
  max_connections_per_db: number;
  allow_external_access: boolean;
};

export type TenantDatabasesResponse = {
  quota: DatabaseQuotaSummary;
  data: DatabaseInstanceItem[];
};

export type DatabaseInstanceDetail = {
  id: string;
  display_name: string;
  db_name: string;
  owner_role: string;
  status: string;
  enforcement_state: string;
  last_size_bytes: number;
  active_connections: number;
  grace_until: string | null;
  connection: DatabaseConnectionInfo | null;
};

export type CreateTenantDatabasePayload = {
  display_name: string;
  project_id?: string | null;
  idempotency_key?: string | null;
};

export type CreateTenantDatabaseResponse = {
  data: {
    id: string;
    display_name: string;
    db_name: string;
    status: string;
    enforcement_state: string;
    connection: DatabaseConnectionInfo;
  };
};

export type RotateDatabaseCredentialsResponse = {
  data: {
    id: string;
    rotated_at: string | null;
    connection: DatabaseConnectionInfo;
  };
};

export type DeleteDatabaseResponse = {
  data: {
    id: string;
    status: string;
    deleted_at: string | null;
  };
};

function missingApiError(): IdentityApiError {
  return new IdentityApiError(
    "Konfigurasi API belum disediakan. Hubungi sokongan jika masalah berterusan.",
    {},
    0,
  );
}

function requireToken(): void {
  const token = getBearerToken();
  if (!token) {
    clearAuthSession();
    throw new IdentityApiError("Sesi tamat. Sila log masuk semula.", {}, 401);
  }
}

async function parseJson(response: Response): Promise<Record<string, unknown> | null> {
  return (await response.json().catch(() => null)) as Record<string, unknown> | null;
}

function throwFromResponse(
  response: Response,
  body: Record<string, unknown> | null,
  fallback: string,
): never {
  if (response.status === 401) {
    clearAuthSession();
    throw new IdentityApiError("Sesi tamat. Sila log masuk semula.", {}, 401);
  }
  const errors = (body?.errors as IdentityFieldErrors | undefined) ?? {};
  const firstField = Object.values(errors)
    .flat()
    .find((entry) => typeof entry === "string");
  const message =
    (typeof body?.message === "string" && body.message.trim().length > 0
      ? body.message
      : firstField) ?? fallback;
  throw new IdentityApiError(message, errors, response.status);
}

export async function listTenantDatabases(): Promise<TenantDatabasesResponse> {
  const base = laravelIdentityApiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(`${base}/api/databases`, {
    headers: authRequestHeaders({ Accept: "application/json" }),
  });
  const body = await parseJson(response);
  if (!response.ok || !body) {
    throwFromResponse(response, body, "Gagal memuatkan senarai pangkalan data.");
  }
  return body as unknown as TenantDatabasesResponse;
}

export async function createTenantDatabase(
  payload: CreateTenantDatabasePayload,
): Promise<CreateTenantDatabaseResponse> {
  const base = laravelIdentityApiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(`${base}/api/databases`, {
    method: "POST",
    headers: authRequestHeaders({
      Accept: "application/json",
      "Content-Type": "application/json",
    }),
    body: JSON.stringify(payload),
  });
  const body = await parseJson(response);
  if ((response.status === 201 || response.status === 200) && body) {
    return body as unknown as CreateTenantDatabaseResponse;
  }
  throwFromResponse(response, body, "Gagal mencipta pangkalan data baharu.");
}

export async function getTenantDatabase(
  instanceId: string,
): Promise<{ data: DatabaseInstanceDetail }> {
  const base = laravelIdentityApiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(`${base}/api/databases/${encodeURIComponent(instanceId)}`, {
    headers: authRequestHeaders({ Accept: "application/json" }),
  });
  const body = await parseJson(response);
  if (!response.ok || !body) {
    throwFromResponse(response, body, "Gagal memuatkan kredential pangkalan data.");
  }
  return body as unknown as { data: DatabaseInstanceDetail };
}

export async function rotateDatabaseCredentials(
  instanceId: string,
): Promise<RotateDatabaseCredentialsResponse> {
  const base = laravelIdentityApiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(
    `${base}/api/databases/${encodeURIComponent(instanceId)}/credentials/rotate`,
    {
      method: "POST",
      headers: authRequestHeaders({ Accept: "application/json" }),
    },
  );
  const body = await parseJson(response);
  if (!response.ok || !body) {
    throwFromResponse(response, body, "Gagal menukar kata laluan pangkalan data.");
  }
  return body as unknown as RotateDatabaseCredentialsResponse;
}

export async function deleteTenantDatabase(
  instanceId: string,
): Promise<DeleteDatabaseResponse> {
  const base = laravelIdentityApiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(`${base}/api/databases/${encodeURIComponent(instanceId)}`, {
    method: "DELETE",
    headers: authRequestHeaders({ Accept: "application/json" }),
  });
  const body = await parseJson(response);
  if (!response.ok || !body) {
    throwFromResponse(response, body, "Gagal memadam pangkalan data.");
  }
  return body as unknown as DeleteDatabaseResponse;
}
