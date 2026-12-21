// pragma: allowlist secret
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import { ErrorState, LoadingState, PageHeader } from "@/components/feedback/PageState";
import { hasPermission } from "@/lib/platformStaffPermissions";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError } from "@/lib/platformStaffTypes";

type StaffRow = {
  id: string;
  email?: string;
  platform_role: string;
  status: string;
};

export function StaffPage() {
  const { me } = usePlatformStaffAuth();
  const canMutate = hasPermission(me, "staff.manage");
  const [rows, setRows] = useState<StaffRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("SUPPORT");
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.paginated<StaffRow>("/staff", { per_page: 50 });
      setRows(res.data);
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createStaff(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await platformStaffApi.post("/staff", { email, platform_role: role });
      setEmail("");
      setMsg("Staff created.");
      await load();
    } catch (err) {
      setMsg((err as ApiError).message);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <p className="font-mono text-[11px] tracking-[0.08em] text-[#52525B] uppercase">Kebenaran &amp; RBAC</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#051303]">Pasukan Admin</h1>
        <p className="mt-1 text-sm text-[#52525B]">
          {canMutate ? "Urus ahli pasukan admin dan tahap akses mereka." : "Senarai pasukan admin (baca sahaja)."}
        </p>
      </div>
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {canMutate ? (
        <form onSubmit={(e) => void createStaff(e)} className="mb-6 rounded-lg border bg-white p-4 shadow-sm">
          <h2 className="font-medium text-slate-900">Link existing user</h2>
          <p className="mt-1 text-sm text-slate-600">Creates platform staff for an existing customer user (no password changes).</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <input
              type="email"
              required
              placeholder="user@example.com"
              className="rounded-md border px-3 py-2"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <select className="rounded-md border px-3 py-2" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option> // pragma: allowlist secret
              <option value="ADMIN">ADMIN</option> // pragma: allowlist secret
              <option value="BILLING_ADMIN">BILLING_ADMIN</option> // pragma: allowlist secret
              <option value="SUPPORT">SUPPORT</option>
            </select>
            <button type="submit" className="rounded-md bg-slate-900 px-4 py-2 text-white">
              Create staff
            </button>
          </div>
          {msg ? <p className="mt-2 text-sm text-slate-600">{msg}</p> : null}
        </form>
      ) : null}
      <div className="overflow-x-auto rounded-lg border bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              {canMutate ? <th className="px-4 py-3">Actions</th> : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t">
                <td className="px-4 py-3">{row.email ?? "—"}</td>
                <td className="px-4 py-3">{row.platform_role}</td>
                <td className="px-4 py-3">{row.status}</td>
                {canMutate ? (
                  <td className="px-4 py-3 space-x-2">
                    {row.status === "active" ? (
                      <button
                        type="button"
                        className="text-red-700 hover:underline"
                        onClick={() =>
                          void platformStaffApi.post(`/staff/${row.id}/deactivate`).then(() => load())
                        }
                      >
                        Deactivate
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="text-green-700 hover:underline"
                        onClick={() =>
                          void platformStaffApi.post(`/staff/${row.id}/reactivate`).then(() => load())
                        }
                      >
                        Reactivate
                      </button>
                    )}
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