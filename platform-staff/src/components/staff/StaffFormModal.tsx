// pragma: allowlist secret
import { AlertCircle, Lock, ShieldCheck, UserPlus, UserRoundPen, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError, PlatformRole, StaffItem } from "@/lib/platformStaffTypes";

export type StaffFormModalProps = {
  open: boolean;
  mode: "create" | "edit";
  staff?: StaffItem | null;
  actorIsSuperAdmin: boolean;
  actorUserId?: string;
  onClose: () => void;
  onSuccess: (message: string, saved?: StaffItem) => void;
};

const ROLE_OPTIONS: { value: PlatformRole; label: string; desc: string }[] = [
  { value: "SUPPORT", label: "Sokongan (SUPPORT)", desc: "Tiket, pertanyaan dan semakan asas." },
  { value: "BILLING_ADMIN", label: "Admin Bil (BILLING_ADMIN)", desc: "Promosi, harga sandbox, langganan dan akaunting." },
  { value: "ADMIN", label: "Admin (ADMIN)", desc: "Pengurusan pelanggan, laman web, sokongan dan komersial." },
  { value: "SUPER_ADMIN", label: "Super Admin (SUPER_ADMIN)", desc: "Akses penuh sistem & perlindungan tertinggi." },
];

export function StaffFormModal({
  open,
  mode,
  staff,
  actorIsSuperAdmin,
  actorUserId,
  onClose,
  onSuccess,
}: StaffFormModalProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<PlatformRole>("SUPPORT");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEditingSelf = mode === "edit" && Boolean(staff && actorUserId && staff.user_id === actorUserId);
  const isProtected = mode === "edit" && Boolean(staff?.is_protected_super_admin);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (mode === "edit" && staff) {
      setName(staff.name ?? "");
      setEmail(staff.email ?? "");
      setPassword("");
      setRole(staff.platform_role);
    } else {
      setName("");
      setEmail("");
      setPassword("");
      setRole("SUPPORT");
    }
  }, [open, mode, staff]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, saving, onClose]);

  if (!open) return null;

  const allowedRoleOptions = ROLE_OPTIONS.filter(
    (opt) => opt.value !== "SUPER_ADMIN" || actorIsSuperAdmin || role === "SUPER_ADMIN",
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      if (mode === "create") {
        const payload: Record<string, unknown> = {
          name: name.trim(),
          email: email.trim(),
          platform_role: role,
        };
        if (password.trim() !== "") {
          payload.password = password;
        }
        const res = await platformStaffApi.post<{ data: StaffItem }>("/staff", payload);
        onSuccess("Akaun admin baharu berjaya ditambah dan diaktifkan.", res.data);
      } else if (staff) {
        const payload: Record<string, unknown> = {};
        if (name.trim() !== (staff.name ?? "").trim()) {
          payload.name = name.trim();
        }
        if (!isEditingSelf && !isProtected && role !== staff.platform_role) {
          payload.platform_role = role;
        }
        if (Object.keys(payload).length === 0) {
          onClose();
          return;
        }
        const res = await platformStaffApi.patch<{ data: StaffItem }>(`/staff/${staff.id}`, payload);
        onSuccess("Maklumat admin berjaya dikemas kini.", res.data);
      }
      onClose();
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message || "Operasi gagal disimpan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020817]/80 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="staff-form-modal-title"
        className="w-full max-w-lg rounded-2xl border border-slate-400/20 bg-[#0F1B30] shadow-[0_24px_60px_-20px_rgba(2,6,23,0.95)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-400/15 px-6 py-5">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30">
              {mode === "create" ? <UserPlus size={18} /> : <UserRoundPen size={18} />}
            </span>
            <div>
              <h2 id="staff-form-modal-title" className="text-lg font-bold text-slate-50">
                {mode === "create" ? "Tambah Admin Baharu" : "Edit Maklumat Admin"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                {mode === "create"
                  ? "Cipta akaun admin terus atau pautkan pengguna sedia ada yang telah disahkan."
                  : "Kemas kini nama paparan dan peranan admin ini."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Tutup modal"
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-slate-100 disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 px-6 py-5">
          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-3 text-xs text-rose-200"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0 text-rose-300" />
              <span>{error}</span>
            </div>
          ) : null}

          <div>
            <label htmlFor="staff-modal-name" className="mb-1.5 block text-xs font-semibold text-slate-200">
              Nama Penuh
            </label>
            <input
              id="staff-modal-name"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Ahmad Razif bin Rahman"
              className="min-h-10 w-full rounded-xl border border-slate-400/20 bg-[#0B1324] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="staff-modal-email" className="mb-1.5 block text-xs font-semibold text-slate-200">
              E-mel Admin
            </label>
            <input
              id="staff-modal-email"
              type="email"
              required={mode === "create"}
              disabled={mode === "edit"}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@gosme.my"
              className="min-h-10 w-full rounded-xl border border-slate-400/20 bg-[#0B1324] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>

          {mode === "create" ? (
            <div>
              <label htmlFor="staff-modal-password" className="mb-1.5 block text-xs font-semibold text-slate-200">
                Kata Laluan Awal{" "}
                <span className="font-normal text-slate-400">(pilihan jika e-mel sudah berdaftar)</span>
              </label>
              <input
                id="staff-modal-password"
                type="password"
                minLength={8}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 aksara untuk akaun baharu"
                className="min-h-10 w-full rounded-xl border border-slate-400/20 bg-[#0B1324] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
              />
            </div>
          ) : null}

          <div>
            <label htmlFor="staff-modal-role" className="mb-1.5 block text-xs font-semibold text-slate-200">
              Peranan Admin
            </label>
            <select
              id="staff-modal-role"
              value={role}
              disabled={isEditingSelf || isProtected}
              onChange={(e) => setRole(e.target.value as PlatformRole)}
              className="min-h-10 w-full rounded-xl border border-slate-400/20 bg-[#0B1324] px-3.5 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            >
              {allowedRoleOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {isProtected ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-emerald-300">
                <Lock size={12} />
                Peranan Super Admin terlindung tidak boleh diturunkan.
              </p>
            ) : isEditingSelf ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-amber-300">
                <ShieldCheck size={12} />
                Anda tidak boleh menukar peranan akaun anda sendiri.
              </p>
            ) : (
              <p className="mt-1.5 text-[11px] text-slate-400">
                {ROLE_OPTIONS.find((opt) => opt.value === role)?.desc}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-400/15 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-10 cursor-pointer rounded-xl border border-slate-400/25 px-4 text-sm font-medium text-slate-200 transition-colors hover:bg-white/5 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-10 cursor-pointer rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-[#041410] transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Menyimpan..."
                : mode === "create"
                  ? "Tambah & Aktifkan Admin"
                  : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
