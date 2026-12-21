// pragma: allowlist secret
import { useEffect, useState } from "react";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import { JsonDiagnostic } from "@/components/data-display/JsonDiagnostic";
import { PaginationBar } from "@/components/data-display/PaginationBar";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/feedback/PageState";
import { formatDateTime } from "@/lib/format";
import { auditEndpoint } from "@/lib/platformStaffPermissions";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError, PaginationMeta } from "@/lib/platformStaffTypes";

type AuditRow = {
  id: string;
  action: string;
  actor_user_id: string | null;
  target_type: string | null;
  target_id: string | null;
  metadata?: Record<string, unknown>;
  created_at: string | null;
};

export function AuditPage() {
  const { me } = usePlatformStaffAuth();
  const path = auditEndpoint(me);
  const supportOnly = path === "/audit-events/support";
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!path) return;
    void (async () => {
      setLoading(true);
      try {
        const res = await platformStaffApi.paginated<AuditRow>(path, {
          per_page: 25,
          page,
          action: action || undefined,
        });
        setRows(res.data);
        setMeta(res.meta);
      } catch (e) {
        setError((e as ApiError).message);
      } finally {
        setLoading(false);
      }
    })();
  }, [path, page, action]);

  if (!path) {
    return <ErrorState message="No audit access for your role." />;
  }

  return (
    <div>
      <div className="mb-6">
        <p className="font-mono text-[11px] tracking-[0.08em] text-[#52525B] uppercase">Jejak Audit</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#051303]">
          {supportOnly ? "Aktiviti Sokongan" : "Rekod Aktiviti"}
        </h1>
        <p className="mt-1 text-sm text-[#52525B]">
          {supportOnly ? "Rekod aktiviti sokongan yang dibenarkan." : "Sejarah lengkap tindakan semua admin di GOSME."}
        </p>
      </div>
      <input
        className="mb-4 rounded-md border px-3 py-2 text-sm"
        placeholder="Filter action (optional)"
        value={action}
        onChange={(e) => {
          setAction(e.target.value);
          setPage(1);
        }}
      />
      {error ? <ErrorState message={error} /> : null}
      {loading ? <LoadingState /> : null}
      {!loading && !error && rows.length === 0 ? <EmptyState>No audit events match filters.</EmptyState> : null}
      {rows.length > 0 ? (
        <div className="overflow-x-auto rounded-lg border bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left">
              <tr>
                <th className="px-3 py-2">Action</th>
                <th className="px-3 py-2">Actor</th>
                <th className="px-3 py-2">Target</th>
                <th className="px-3 py-2">When</th>
                <th className="px-3 py-2">Metadata</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t align-top">
                  <td className="px-3 py-2 font-mono text-xs">{r.action}</td>
                  <td className="px-3 py-2 font-mono text-xs">{r.actor_user_id ?? "—"}</td>
                  <td className="px-3 py-2 font-mono text-xs">
                    {r.target_type}:{r.target_id}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">{formatDateTime(r.created_at)}</td>
                  <td className="px-3 py-2">
                    {r.metadata && Object.keys(r.metadata).length > 0 ? (
                      <JsonDiagnostic label="Event metadata" value={r.metadata} />
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <PaginationBar meta={meta} onPage={setPage} />
        </div>
      ) : null}
    </div>
  );
}