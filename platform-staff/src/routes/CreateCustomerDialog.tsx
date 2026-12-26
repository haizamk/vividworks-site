// pragma: allowlist secret
import { Eye, EyeOff, KeyRound, UserPlus, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError } from "@/lib/platformStaffTypes";

export type CreatedCustomerRecord = {
  id: string;
  email: string;
  name: string;
  account_status: string;
  email_verified: boolean;
  email_verified_at?: string | null;
  created_at?: string | null;
};

type CreateCustomerDialogProps = {
  open: boolean;
  onClose: () => void;
  onCreated: (customer: CreatedCustomerRecord) => void;
};

function generateStrongPassword(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%&*";
  const all = upper + lower + digits + symbols;
  const pick = (pool: string) => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return pool[arr[0] % pool.length];
  };
  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  for (let i = 0; i < 8; i += 1) {
    chars.push(pick(all));
  }
  return chars.join("");
}

export function CreateCustomerDialog({ open, onClose, onCreated }: CreateCustomerDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [markVerified, setMarkVerified] = useState(false);
  const [sendVerification, setSendVerification] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!open) {
      setName("");
      setEmail("");
      setPassword("");
      setShowPassword(false);
      setMarkVerified(false);
      setSendVerification(true);
      setSubmitting(false);
      setError(null);
      setFieldErrors({});
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") {
          dialog.showModal();
        } else {
          dialog.setAttribute("open", "");
        }
      }
    } else if (dialog.open || dialog.hasAttribute("open")) {
      if (typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
      dialog.returnValue = "";
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    if (name.trim().length < 2) {
      setFieldErrors({ name: ["Nama penuh mesti sekurang-kurangnya 2 aksara."] });
      return;
    }
    if (!email.trim()) {
      setFieldErrors({ email: ["Sila masukkan alamat e-mel yang sah."] });
      return;
    }
    if (password.length < 8) {
      setFieldErrors({ password: ["Kata laluan awal mesti sekurang-kurangnya 8 aksara."] });
      return;
    }

    setSubmitting(true);
    try {
      const res = await platformStaffApi.post<{ data: CreatedCustomerRecord }>("/users", {
        name: name.trim(),
        email: email.trim(),
        password,
        mark_email_verified: markVerified,
        send_verification_email: !markVerified && sendVerification,
      });
      onCreated(res.data);
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.fields) {
        setFieldErrors(apiErr.fields);
      }
      setError(apiErr.message || "Gagal mencipta akaun pelanggan.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!submitting) onClose();
      }}
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = "";
        }
      }}
      className="m-auto w-[min(94vw,32rem)] rounded-2xl border border-slate-400/25 bg-[#101B2E] p-0 text-slate-100 shadow-2xl"
    >
      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <span
              className="grid size-10 shrink-0 place-items-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
              aria-hidden="true"
            >
              <UserPlus size={20} />
            </span>
            <div className="min-w-0">
              <h1 id={titleId} className="text-base font-semibold text-slate-50">
                Tambah Pelanggan Baharu
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Cipta akaun pelanggan secara manual. E-mel akan diselaraskan kepada huruf kecil dan
                direkodkan dalam log audit.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Tutup dialog"
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100 disabled:opacity-40"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {error ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
          >
            {error}
          </div>
        ) : null}

        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="create-customer-name" className="block text-xs font-medium text-slate-200">
              Nama Penuh <span className="text-rose-400">*</span>
            </label>
            <input
              id="create-customer-name"
              type="text"
              required
              autoComplete="off"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Ahmad Faris bin Hamdan"
              className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-400/25 bg-[#0B1324] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/70 focus:outline-none"
            />
            {fieldErrors.name?.[0] ? (
              <p className="mt-1 text-xs text-rose-300">{fieldErrors.name[0]}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="create-customer-email" className="block text-xs font-medium text-slate-200">
              E-mel Pelanggan <span className="text-rose-400">*</span>
            </label>
            <input
              id="create-customer-email"
              type="email"
              required
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="pelanggan@contoh.my"
              className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-400/25 bg-[#0B1324] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/70 focus:outline-none"
            />
            {fieldErrors.email?.[0] ? (
              <p className="mt-1 text-xs text-rose-300">{fieldErrors.email[0]}</p>
            ) : null}
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="create-customer-password" className="block text-xs font-medium text-slate-200">
                Kata Laluan Awal <span className="text-rose-400">*</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setPassword(generateStrongPassword());
                  setShowPassword(true);
                }}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-cyan-300 transition-colors hover:text-cyan-200"
              >
                <KeyRound size={12} aria-hidden="true" />
                <span>Jana Kata Laluan Rawak</span>
              </button>
            </div>
            <div className="relative mt-1.5">
              <input
                id="create-customer-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 aksara"
                className="min-h-10 w-full rounded-xl border border-slate-400/25 bg-[#0B1324] py-2 pr-10 pl-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/70 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Sembunyikan kata laluan" : "Paparkan kata laluan"}
                className="absolute top-1/2 right-2.5 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-slate-400 hover:text-slate-100"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {fieldErrors.password?.[0] ? (
              <p className="mt-1 text-xs text-rose-300">{fieldErrors.password[0]}</p>
            ) : (
              <p className="mt-1 text-[11px] text-slate-500">
                Kata laluan tidak akan disimpan dalam log audit atau dipaparkan semula selepas dialog ditutup.
              </p>
            )}
          </div>

          <div className="space-y-2.5 rounded-xl border border-slate-400/15 bg-[#0B1324] p-3.5">
            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={markVerified}
                onChange={(e) => setMarkVerified(e.target.checked)}
                className="mt-0.5 size-4 rounded border-slate-500 accent-emerald-500"
              />
              <span>
                <span className="font-medium">Tandakan e-mel sebagai disahkan</span>
                <span className="mt-0.5 block text-[11px] text-slate-400">
                  Gunakan hanya jika identiti pelanggan telah disahkan di luar sistem.
                </span>
              </span>
            </label>

            {!markVerified ? (
              <label className="flex cursor-pointer items-start gap-2.5 border-t border-slate-400/10 pt-2.5 text-xs text-slate-200">
                <input
                  type="checkbox"
                  checked={sendVerification}
                  onChange={(e) => setSendVerification(e.target.checked)}
                  className="mt-0.5 size-4 rounded border-slate-500 accent-emerald-500"
                />
                <span>
                  <span className="font-medium">Hantar e-mel pengesahan kepada pelanggan</span>
                  <span className="mt-0.5 block text-[11px] text-slate-400">
                    Pautan pengesahan akan dihantar mengikut konfigurasi mel platform.
                  </span>
                </span>
              </label>
            ) : null}
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="min-h-10 cursor-pointer rounded-xl border border-slate-400/25 bg-transparent px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/5 disabled:opacity-40"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-10 cursor-pointer rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Menyimpan…" : "Cipta Akaun Pelanggan"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
