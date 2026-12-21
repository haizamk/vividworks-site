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

type UserRow = {
  id: string;
  email: string;
  name?: string;
  account_status: string;
  tenant_count: number;
};

type MembershipRow = {
  membership_id: string;
  tenant_id: string;
  tenant_name: string | null;
  tenant_status: string | null;
  role: string;
  joined_at: string | null;
};

type UserDetail = {
  id: string;
  email: string;
  name?: string;
  account_status: string;
  email_verified_at?: string | null;
  created_at?: string | null;
  tenant_memberships?: MembershipRow[];
};

export function UsersPage() {
  const [email, setEmail] = useState("");
  const [rows, setRows] = useState<UserRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        const res = await platformStaffApi.paginated<UserRow>("/users", {
          per_page: 25,
          page,
          email: email || undefined,
        });
        setRows(res.data);
        setMeta(res.meta);
      } catch (e) {
        setError((e as ApiError).message);
      } finally {
        setLoading(false);
      }
    })();
  }, [email, page]);

  return (
    <div>
      <div className="mb-6">
        <p className="font-mono text-[11px] tracking-[0.08em] text-[#52525B] uppercase">Direktori Akaun</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#051303]">Pelanggan</h1>
        <p className="mt-1 text-sm text-[#52525B]">Urus akaun pelanggan berdaftar di GOSME.</p>
      </div>
      <div className="mb-4">
        <input
          className="rounded-md border px-3 py-2"
          placeholder="Filter by email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setPage(1);
          }}
        />
      </div>
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!loading && !error && rows.length === 0 ? <EmptyState>No users match filters.</EmptyState> : null}
      {rows.length > 0 ? (
        <>
          <div className="overflow-x-auto rounded-lg border bg-white shadow-sm">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-600">
                <tr>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Tenants</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="px-4 py-3">
                      <Link className="text-blue-700 hover:underline" to={`/users/${r.id}`}>
                        {r.email}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.account_status} />
                    </td>
                    <td className="px-4 py-3">{r.tenant_count}</td>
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

export function UserDetailPage() {
  const { userId } = useParams();
  const { me } = usePlatformStaffAuth();
  const canManage = hasPermission(me, "users.manage");
  const [data, setData] = useState<UserDetail | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    void platformStaffApi
      .get<{ data: UserDetail }>(`/users/${userId}`)
      .then((res) => {
        setData(res.data);
        setName(String(res.data.name ?? ""));
      })
      .catch((e: ApiError) => setError(e.message));
  }, [userId]);

  if (error) return <ErrorState message={error} />;
  if (!data) return <LoadingState />;

  const memberships = data.tenant_memberships ?? [];

  return (
    <div>
      <PageHeader title={data.email} subtitle="User detail" />
      {notice ? <p className="mb-3 text-sm text-green-800">{notice}</p> : null}
      <div className="grid gap-4 lg:grid-cols-2">
        <dl className="space-y-3 rounded-lg border bg-white p-4 text-sm">
          <div>
            <dt className="text-slate-500">Account status</dt>
            <dd className="mt-1">
              <StatusBadge status={data.account_status} />
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Name</dt>
            <dd>{data.name ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Created</dt>
            <dd>{formatDateTime(data.created_at ?? null)}</dd>
          </div>
        </dl>
        <div className="rounded-lg border bg-white p-4">
          <h2 className="font-medium text-slate-900">Tenant memberships</h2>
          {memberships.length === 0 ? (
            <EmptyState>No tenant memberships.</EmptyState>
          ) : (
            <table className="mt-2 min-w-full text-sm">
              <thead className="text-left text-slate-600">
                <tr>
                  <th className="py-2 pr-2">Tenant</th>
                  <th className="py-2 pr-2">Role</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {memberships.map((m) => (
                  <tr key={m.membership_id} className="border-t">
                    <td className="py-2 pr-2">
                      <Link className="text-blue-700 hover:underline" to={`/tenants/${m.tenant_id}`}>
                        {m.tenant_name ?? m.tenant_id}
                      </Link>
                    </td>
                    <td className="py-2 pr-2">{m.role}</td>
                    <td className="py-2">{m.tenant_status ? <StatusBadge status={m.tenant_status} /> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {canManage ? (
        <form
          className="mt-4 space-y-3 rounded-lg border bg-white p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void platformStaffApi
              .patch(`/users/${userId}`, { name })
              .then(() => {
                setError(null);
                setNotice("Profile updated.");
              })
              .catch((err: ApiError) => setError(err.message));
          }}
        >
          <label className="block text-sm">
            Name
            <input className="mt-1 w-full rounded-md border px-3 py-2" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="rounded-md bg-slate-900 px-4 py-2 text-white">
              Save name
            </button>
            {data.account_status === "active" ? (
              <button
                type="button"
                className="rounded-md border border-red-300 px-4 py-2 text-red-700"
                onClick={() => {
                  if (window.confirm("Suspend this user? Tokens will be revoked.")) {
                    void platformStaffApi
                      .post(`/users/${userId}/suspend`, { reason: "Staff console UI" })
                      .then(() => setNotice("User suspended."))
                      .catch((err: ApiError) => setError(err.message));
                  }
                }}
              >
                Suspend
              </button>
            ) : (
              <button
                type="button"
                className="rounded-md border px-4 py-2"
                onClick={() =>
                  void platformStaffApi
                    .post(`/users/${userId}/unsuspend`)
                    .then(() => setNotice("User unsuspended."))
                    .catch((err: ApiError) => setError(err.message))
                }
              >
                Unsuspend
              </button>
            )}
          </div>
        </form>
      ) : null}
      <JsonDiagnostic label="Raw user payload" value={data} />
    </div>
  );
}