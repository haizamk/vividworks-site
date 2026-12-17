// pragma: allowlist secret
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import { JsonDiagnostic } from "@/components/data-display/JsonDiagnostic";
import { PaginationBar } from "@/components/data-display/PaginationBar";
import { StatusBadge } from "@/components/data-display/StatusBadge";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/feedback/PageState";
import { formatDateTime } from "@/lib/format";
import { hasPermission } from "@/lib/platformStaffPermissions";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError, PaginationMeta } from "@/lib/platformStaffTypes";

type TenantRow = {
  id: string;
  name: string;
  status: string;
  membership_count?: number;
  created_at?: string | null;
};

type MembershipRow = {
  id: string;
  user_id: string;
  email: string | null;
  role: string;
  joined_at: string | null;
};

export function TenantsPage() {
  const [rows, setRows] = useState<TenantRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void platformStaffApi
      .paginated<TenantRow>("/tenants", { per_page: 25, page, name: name || undefined })
      .then((res) => {
        setRows(res.data);
        setMeta(res.meta);
      })
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false));
  }, [page, name]);

  return (
    <div>
      <PageHeader title="Tenants" />
      <input
        className="mb-4 rounded-md border px-3 py-2"
        placeholder="Filter by name"
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setPage(1);
        }}
      />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!loading && !error && rows.length === 0 ? <EmptyState>No tenants found.</EmptyState> : null}
      {rows.length > 0 ? (
        <>
          <div className="overflow-x-auto rounded-lg border bg-white shadow-sm">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Members</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id} className="border-t">
                    <td className="px-4 py-3">
                      <Link to={`/tenants/${t.id}`} className="text-blue-700 hover:underline">
                        {t.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="px-4 py-3">{t.membership_count ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar meta={meta} onPage={setPage} />
        </>
      ) : null}
    </div>
  );
}

export function TenantDetailPage() {
  const { tenantId } = useParams();
  const { me } = usePlatformStaffAuth();
  const canManage = hasPermission(me, "tenants.manage");
  const [tenant, setTenant] = useState<TenantRow | null>(null);
  const [memberships, setMemberships] = useState<MembershipRow[]>([]);
  const [status, setStatus] = useState("active");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!tenantId) return;
    void platformStaffApi.get<{ data: TenantRow }>(`/tenants/${tenantId}`).then((r) => {
      setTenant(r.data);
      setStatus(r.data.status);
    });
    void platformStaffApi.get<{ data: MembershipRow[] }>(`/tenants/${tenantId}/memberships`).then((r) => setMemberships(r.data));
  }, [tenantId]);

  if (!tenant) return <LoadingState />;

  return (
    <div>
      <PageHeader title={tenant.name} subtitle="Tenant detail" />
      {notice ? <p className="mb-2 text-sm text-green-800">{notice}</p> : null}
      <dl className="mb-4 grid gap-3 rounded-lg border bg-white p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-slate-500">Status</dt>
          <dd className="mt-1">
            <StatusBadge status={tenant.status} />
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Created</dt>
          <dd>{formatDateTime(tenant.created_at ?? null)}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Members</dt>
          <dd>{tenant.membership_count ?? memberships.length}</dd>
        </div>
      </dl>
      {canManage ? (
        <form
          className="mb-4 flex flex-wrap gap-2 rounded-lg border bg-white p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void platformStaffApi
              .patch<{ data: TenantRow }>(`/tenants/${tenantId}`, { status, reason: "Staff console UI" })
              .then((r) => {
                setTenant(r.data);
                setNotice("Tenant status updated.");
                setError(null);
              })
              .catch((err: ApiError) => setError(err.message));
          }}
        >
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-md border px-3 py-2">
            <option value="active">active</option>
            <option value="suspended">suspended</option>
            <option value="closed">closed</option>
          </select>
          <button type="submit" className="rounded-md bg-slate-900 px-4 py-2 text-white">
            Update status
          </button>
        </form>
      ) : null}
      {error ? <ErrorState message={error} /> : null}
      <section className="mb-4 rounded-lg border bg-white p-4">
        <h2 className="font-medium">Memberships</h2>
        {memberships.length === 0 ? (
          <EmptyState>No memberships.</EmptyState>
        ) : (
          <table className="mt-2 min-w-full text-sm">
            <thead className="text-left text-slate-600">
              <tr>
                <th className="py-2">Email</th>
                <th className="py-2">Role</th>
                <th className="py-2">Joined</th>
              </tr>
            </thead>
            <tbody>
              {memberships.map((m) => (
                <tr key={m.id} className="border-t">
                  <td className="py-2">{m.email ?? m.user_id}</td>
                  <td className="py-2">{m.role}</td>
                  <td className="py-2">{formatDateTime(m.joined_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <Link className="text-blue-700 hover:underline" to={`/projects?tenantId=${tenantId}`}>
        View projects
      </Link>
      <JsonDiagnostic label="Raw tenant payload" value={tenant} />
    </div>
  );
}