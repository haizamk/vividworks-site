// pragma: allowlist secret
import { Building2, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError } from "@/lib/platformStaffTypes";

type CustomerOption = {
  id: string;
  name?: string | null;
  email: string;
  account_status: string;
};

export type CreatedBusinessAccount = {
  id: string;
  name: string;
  slug: string;
  status: string;
};

type CreateBusinessAccountDialogProps = {
  open: boolean;
  onClose: () => void;
  onCreated: (account: CreatedBusinessAccount) => void;
};

export function CreateBusinessAccountDialog({
  open,
  onClose,
  onCreated,
}: CreateBusinessAccountDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [customersLoading, setCustomersLoading] = useState(true);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [ownerUserId, setOwnerUserId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!open) {
      setName("");
      setSlug("");
      setOwnerUserId("");
      setError(null);
      setFieldErrors({});
      setSubmitting(false);
      return;
    }

    setCustomersLoading(true);
    void platformStaffApi
      .paginated<CustomerOption>("/users", { per_page: 100 })
      .then((res) => {
        setCustomers(res.data);
        if (res.data.length > 0) {
          setOwnerUserId(res.data[0].id);
        }
      })
      .catch((err: ApiError) => {
        setError(err.message || "Gagal memuatkan senarai pelanggan.");
      })
      .finally(() => setCustomersLoading(false));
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
      setFieldErrors({ name: ["Nama Akaun Perniagaan mesti sekurang-kurangnya 2 aksara."] });
      return;
    }
    if (!ownerUserId.trim()) {
      setFieldErrors({ owner_user_id: ["Sila pilih pelanggan pemilik."] });
      return;
    }

    setSubmitting(true);
    try {
      const res = await platformStaffApi.post<{ data: CreatedBusinessAccount }>("/tenants", {
        name: name.trim(),
        slug: slug.trim() || undefined,
        owner_user_id: ownerUserId.trim(),
      });
      onCreated(res.data);
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.fields) {
        setFieldErrors(apiErr.fields);
      }
      setError(apiErr.message || "Gagal mencipta Akaun Perniagaan.");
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
              className="grid size-10 shrink-0 place-items-center rounded-xl border border-cyan-500/30 bg-cyan-500/15 text-cyan-300"
              aria-hidden="true"
            >
              <Building2 size={20} />
            </span>
            <div className="min-w-0">
              <h1 id={titleId} className="text-base font-semibold text-slate-50">
                Tambah Akaun Perniagaan
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Cipta Akaun Perniagaan baharu dan kaitkan dengan pelanggan sedia ada sebagai pemilik.
                Tiada rekod langganan atau bil dicipta.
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
            <label htmlFor="create-biz-name" className="block text-xs font-medium text-slate-200">
              Nama Akaun Perniagaan <span className="text-rose-400">*</span>
            </label>
            <input
              id="create-biz-name"
              type="text"
              required
              autoComplete="off"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Rahmah Bakery Sdn Bhd"
              className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-400/25 bg-[#0B1324] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/70 focus:outline-none"
            />
            {fieldErrors.name?.[0] ? (
              <p className="mt-1 text-xs text-rose-300">{fieldErrors.name[0]}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="create-biz-slug" className="block text-xs font-medium text-slate-200">
              Slug Pengecam (Pilihan)
            </label>
            <input
              id="create-biz-slug"
              type="text"
              autoComplete="off"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="rahmah-bakery (dijana automatik jika kosong)"
              className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-400/25 bg-[#0B1324] px-3.5 py-2 font-mono text-sm text-slate-100 placeholder:font-sans placeholder:text-slate-500 focus:border-emerald-400/70 focus:outline-none"
            />
            {fieldErrors.slug?.[0] ? (
              <p className="mt-1 text-xs text-rose-300">{fieldErrors.slug[0]}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="create-biz-owner" className="block text-xs font-medium text-slate-200">
              Pemilik (Pelanggan Sedia Ada) <span className="text-rose-400">*</span>
            </label>
            <select
              id="create-biz-owner"
              value={ownerUserId}
              disabled={customersLoading || submitting}
              onChange={(e) => setOwnerUserId(e.target.value)}
              className="mt-1.5 h-10 w-full cursor-pointer rounded-xl border border-slate-400/25 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/70 focus:outline-none disabled:opacity-60"
            >
              {customersLoading ? (
                <option value="">Memuatkan senarai pelanggan…</option>
              ) : customers.length === 0 ? (
                <option value="">Tiada pelanggan ditemui</option>
              ) : (
                customers.map((c) => {
                  const statusLabel = c.account_status === "active" ? "Aktif" : "Digantung";
                  return (
                    <option key={c.id} value={c.id}>
                      {(c.name?.trim() || c.email)} ({c.email}) - {statusLabel}
                    </option>
                  );
                })
              )}
            </select>
            {fieldErrors.owner_user_id?.[0] ? (
              <p className="mt-1 text-xs text-rose-300">{fieldErrors.owner_user_id[0]}</p>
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
            disabled={submitting || customersLoading || customers.length === 0}
            className="min-h-10 cursor-pointer rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Menyimpan…" : "Cipta Akaun Perniagaan"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
