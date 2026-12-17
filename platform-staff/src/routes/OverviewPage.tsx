// pragma: allowlist secret
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import { ErrorState, LoadingState, PageHeader } from "@/components/feedback/PageState";
import { hasPermission } from "@/lib/platformStaffPermissions";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError } from "@/lib/platformStaffTypes";

export function OverviewPage() {
  const { me } = usePlatformStaffAuth();
  const [stats, setStats] = useState<{ users?: number; tenants?: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      if (!me) return;
      setLoading(true);
      setError(null);
      try {
        const next: { users?: number; tenants?: number } = {};
        if (hasPermission(me, "users.view")) {
          const u = await platformStaffApi.paginated<{ id: string }>("/users", { per_page: 1 });
          next.users = u.meta.total;
        }
        if (hasPermission(me, "tenants.view")) {
          const t = await platformStaffApi.paginated<{ id: string }>("/tenants", { per_page: 1 });
          next.tenants = t.meta.total;
        }
        setStats(next);
      } catch (e) {
        setError((e as ApiError).message);
      } finally {
        setLoading(false);
      }
    })();
  }, [me]);

  return (
    <div>
      <PageHeader title="Overview" subtitle="Platform control center snapshot" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-medium text-slate-500">Signed in as</h2>
          <p className="mt-2 text-lg font-semibold text-slate-900">{me?.user.email}</p>
          <p className="text-sm text-slate-600">Role: {me?.staff.platform_role}</p>
        </div>
        {loading ? <LoadingState label="Loading counts…" /> : null}
        {error ? <ErrorState message={error} /> : null}
        {stats?.users !== undefined ? (
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-medium text-slate-500">Customers (users)</h2>
            <p className="mt-2 text-3xl font-semibold">{stats.users}</p>
            <Link to="/users" className="mt-2 inline-block text-sm text-blue-700 hover:underline">
              View users
            </Link>
          </div>
        ) : null}
        {stats?.tenants !== undefined ? (
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-medium text-slate-500">Tenants</h2>
            <p className="mt-2 text-3xl font-semibold">{stats.tenants}</p>
            <Link to="/tenants" className="mt-2 inline-block text-sm text-blue-700 hover:underline">
              View tenants
            </Link>
          </div>
        ) : null}
        {!loading && !error && stats && stats.users === undefined && stats.tenants === undefined ? (
          <div className="rounded-lg border border-slate-200 bg-white p-5 text-slate-600">
            Overview data unavailable for your role.
          </div>
        ) : null}
      </div>
    </div>
  );
}