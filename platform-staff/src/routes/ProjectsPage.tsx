// pragma: allowlist secret
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import { ErrorState, LoadingState, PageHeader } from "@/components/feedback/PageState";
import { hasPermission } from "@/lib/platformStaffPermissions";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError } from "@/lib/platformStaffTypes";

type ProjectRow = { project_id: string; display_name: string; tenant_id: string };

export function ProjectsPage() {
  const { me } = usePlatformStaffAuth();
  const canManage = hasPermission(me, "projects.manage");
  const [params] = useSearchParams();
  const [tenantId, setTenantId] = useState(params.get("tenantId") ?? "");
  const [rows, setRows] = useState<ProjectRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");

  useEffect(() => {
    if (!tenantId) return;
    setLoading(true);
    void platformStaffApi
      .paginated<ProjectRow>(`/tenants/${tenantId}/projects`, { per_page: 50 })
      .then((r) => setRows(r.data))
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false));
  }, [tenantId]);

  return (
    <div>
      <div className="mb-6">
        <p className="font-mono text-[11px] tracking-[0.08em] text-[#52525B] uppercase">Operasi Laman</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#051303]">Laman Web</h1>
        <p className="mt-1 text-sm text-[#52525B]">Senarai dan pengurusan laman web pelanggan.</p>
      </div>
      <div className="mb-4 flex gap-2">
        <input
          className="min-w-[280px] rounded-md border px-3 py-2"
          placeholder="Tenant ID"
          value={tenantId}
          onChange={(e) => setTenantId(e.target.value)}
        />
      </div>
      {canManage && tenantId ? (
        <form
          className="mb-4 flex flex-wrap gap-2 rounded-lg border bg-white p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void platformStaffApi
              .post(`/tenants/${tenantId}/projects`, {
                display_name: displayName,
                selected_template_id: "minimal-clean",
              })
              .then(() => setDisplayName(""))
              .catch((err: ApiError) => setError(err.message));
          }}
        >
          <input
            className="rounded-md border px-3 py-2"
            placeholder="New project display name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />
          <button type="submit" className="rounded-md bg-slate-900 px-4 py-2 text-white">
            Create project
          </button>
        </form>
      ) : null}
      <p className="mb-3 text-xs text-amber-800">
        Deleting a project is irreversible in the API (hard delete). Asset/generation cleanup is not guaranteed by the backend.
      </p>
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      <div className="overflow-x-auto rounded-lg border bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left">
            <tr>
              <th className="px-4 py-3">Project ID</th>
              <th className="px-4 py-3">Name</th>
              {canManage ? <th className="px-4 py-3" /> : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.project_id} className="border-t">
                <td className="px-4 py-3 font-mono text-xs">{p.project_id}</td>
                <td className="px-4 py-3">{p.display_name}</td>
                {canManage ? (
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      className="text-red-700 hover:underline"
                      onClick={() => {
                        if (window.confirm("Delete this project? This may be irreversible.")) {
                          void platformStaffApi.delete(`/projects/${p.project_id}`);
                        }
                      }}
                    >
                      Delete
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}