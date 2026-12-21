// pragma: allowlist secret
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus, ShieldCheck } from "lucide-react";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import { ErrorState, LoadingState } from "@/components/feedback/PageState";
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
  const isSuperAdmin = me?.staff.platform_role === "SUPER_ADMIN";
  const [rows, setRows] = useState<StaffRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("SUPPORT");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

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
    setSaving(true);
    try {
      await platformStaffApi.post("/staff", {
        name: name.trim(),
        email: email.trim(),
        password: password || undefined,
        platform_role: role,
      });
      setName("");
      setEmail("");
      setPassword("");
      setMsg({ tone: "ok", text: "Akaun admin baharu berjaya dicipta dan aktif." });
      await load();
    } catch (err) {
      setMsg({ tone: "err", text: (err as ApiError).message || "Gagal mencipta admin." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] tracking-[0.08em] text-[#52525B] uppercase">Kebenaran &amp; RBAC</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#051303]">Pasukan Admin</h1>
          <p className="mt-1 text-sm text-[#52525B]">
            {canMutate
              ? "Daftar akaun admin baharu secara terus dan kawal tahap akses mereka."
              : "Senarai pasukan admin (baca sahaja)."}
          </p>
        </div>
        {isSuperAdmin ? (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#051303] px-4 py-2 text-xs font-medium text-white hover:opacity-90"
          >
            <Plus size={14} />
            Cipta Admin
          </button>
        ) : null}
      </div>

      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}

      {canMutate && showForm ? (
        <form onSubmit={(e) => void createStaff(e)} className="border border-[#E8EAE8] bg-white p-6">
          <h2 className="text-sm font-semibold text-[#051303]">Daftar Admin Baharu</h2>
          <p className="mt-1 text-xs text-[#52525B]">
            Cipta akaun admin terus tanpa perlu mendaftar sebagai pelanggan biasa. Akaun akan terus disahkan dan aktif.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              placeholder="Nama penuh"
              className="border border-[#E8EAE8] bg-[#F9F9F8] px-3 py-2 text-sm focus:border-[#051303] focus:bg-white focus:outline-none"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <input
              type="email"
              required
              placeholder="emel@gosme.my"
              className="border border-[#E8EAE8] bg-[#F9F9F8] px-3 py-2 text-sm focus:border-[#051303] focus:bg-white focus:outline-none"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="Kata laluan (min 8 aksara)"
              className="border border-[#E8EAE8] bg-[#F9F9F8] px-3 py-2 text-sm focus:border-[#051303] focus:bg-white focus:outline-none"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <select
              className="border border-[#E8EAE8] bg-[#F9F9F8] px-3 py-2 text-sm focus:border-[#051303] focus:bg-white focus:outline-none"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="SUPPORT">SUPPORT (Sokongan)</option>
              <option value="BILLING_ADMIN">BILLING_ADMIN (Akaun &amp; Bil)</option>
              <option value="ADMIN">ADMIN (Pengurus)</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN (Penuh)</option>
            </select>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer rounded-full bg-[#0F6B54] px-5 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Mencipta…" : "Daftar & Aktifkan Admin"}
            </button>
            {msg ? (
              <p className={`text-xs font-medium ${msg.tone === "ok" ? "text-[#0F6B54]" : "text-red-700"}`}>
                {msg.text}
              </p>
            ) : null}
          </div>
        </form>
      ) : null}

      <div className="overflow-x-auto border border-[#E8EAE8] bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[#E8EAE8] bg-[#F9F9F8] font-mono text-[10px] tracking-wider text-[#52525B] uppercase">
            <tr>
              <th className="px-4 py-3">E-mel</th>
              <th className="px-4 py-3">Peranan</th>
              <th className="px-4 py-3">Status</th>
              {canMutate ? <th className="px-4 py-3 text-right">Tindakan</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EAE8]">
            {rows.map((row) => {
              const isProtected = row.platform_role === "SUPER_ADMIN";
              return (
                <tr key={row.id} className="hover:bg-[#F9F9F8]/70">
                  <td className="px-4 py-3 font-medium text-[#051303]">{row.email ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-[#051303]">
                      {isProtected ? <ShieldCheck size={13} className="text-[#0F6B54]" /> : null}
                      {row.platform_role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full border border-[#E8EAE8] px-2.5 py-0.5 text-[11px] font-medium">
                      {row.status === "active" ? "Aktif" : "Nyahaktif"}
                    </span>
                  </td>
                  {canMutate ? (
                    <td className="px-4 py-3 text-right">
                      {isProtected ? (
                        <span className="font-mono text-[10px] text-[#0F6B54] uppercase">Dilindungi</span>
                      ) : row.status === "active" ? (
                        <button
                          type="button"
                          className="cursor-pointer text-xs font-medium text-red-700 hover:underline"
                          onClick={() =>
                            void platformStaffApi.post(`/staff/${row.id}/deactivate`).then(() => load())
                          }
                        >
                          Nyahaktif
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="cursor-pointer text-xs font-medium text-[#0F6B54] hover:underline"
                          onClick={() =>
                            void platformStaffApi.post(`/staff/${row.id}/reactivate`).then(() => load())
                          }
                        >
                          Aktifkan Semula
                        </button>
                      )}
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
