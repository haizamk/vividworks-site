// pragma: allowlist secret
import { ArrowUpRight, Plus, ShieldCheck, Store, Users } from "lucide-react";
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
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] tracking-[0.08em] text-[#52525B] uppercase">GOSME Admin Center</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#051303]">Ringkasan</h1>
          <p className="mt-1 text-sm text-[#52525B]">Gambaran operasi langsung platform GOSME.</p>
        </div>
        {me?.staff.platform_role === "SUPER_ADMIN" ? (
          <Link
            to="/staff"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#051303] px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
          >
            <Plus size={14} aria-hidden="true" />
            Cipta Admin
          </Link>
        ) : null}
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border border-line bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">Signed in as</h2>
            <span className="grid size-8 place-items-center rounded-lg bg-vivid-blue-soft text-vivid-blue">
              <ShieldCheck size={16} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 truncate text-lg font-bold text-vivid-navy">{me?.user.email}</p>
          <span className="mt-2 inline-flex rounded-full border border-vivid-blue/20 bg-vivid-blue-soft px-2.5 py-0.5 text-xs font-semibold text-vivid-blue-dark">
            Role: {me?.staff.platform_role}
          </span>
        </div>

        {loading ? <LoadingState label="Loading counts…" /> : null}
        {error ? <ErrorState message={error} /> : null}

        {stats?.users !== undefined ? (
          <div className="rounded-2xl border border-line bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">Customers (users)</h2>
              <span className="grid size-8 place-items-center rounded-lg bg-gosme-soft text-gosme">
                <Users size={16} aria-hidden="true" />
              </span>
            </div>
            <p className="vw-tabular-nums mt-3 text-3xl font-extrabold tracking-tight text-vivid-navy">
              {stats.users}
            </p>
            <Link
              to="/users"
              className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-vivid-blue hover:underline"
            >
              View users
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        ) : null}

        {stats?.tenants !== undefined ? (
          <div className="rounded-2xl border border-line bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">Tenants</h2>
              <span className="grid size-8 place-items-center rounded-lg bg-gosme-soft text-gosme">
                <Store size={16} aria-hidden="true" />
              </span>
            </div>
            <p className="vw-tabular-nums mt-3 text-3xl font-extrabold tracking-tight text-vivid-navy">
              {stats.tenants}
            </p>
            <Link
              to="/tenants"
              className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-vivid-blue hover:underline"
            >
              View tenants
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        ) : null}

        {!loading && !error && stats && stats.users === undefined && stats.tenants === undefined ? (
          <div className="rounded-2xl border border-line bg-white p-5 text-sm text-muted shadow-card">
            Overview data unavailable for your role.
          </div>
        ) : null}
      </div>

      <section className="mt-6 rounded-2xl border border-line bg-white p-5 shadow-card">
        <h2 className="text-sm font-bold text-vivid-navy">Connected Architecture</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-line bg-surface p-3.5">
            <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">Customer SaaS</p>
            <p className="mt-1 font-mono text-xs font-semibold text-gosme">gosme.my</p>
          </div>
          <div className="rounded-xl border border-line bg-surface p-3.5">
            <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">Admin Console</p>
            <p className="mt-1 font-mono text-xs font-semibold text-vivid-blue-dark">admin.vividworks.my</p>
          </div>
          <div className="rounded-xl border border-line bg-surface p-3.5">
            <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">Production API</p>
            <p className="mt-1 font-mono text-xs font-semibold text-vivid-navy">api.vividworks.my</p>
          </div>
          <div className="rounded-xl border border-line bg-surface p-3.5">
            <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">Published Sites</p>
            <p className="mt-1 font-mono text-xs font-semibold text-vivid-navy">*.gosme.my</p>
          </div>
        </div>
      </section>
    </div>
  );
}
