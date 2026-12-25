// pragma: allowlist secret
import { Globe, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError } from "@/lib/platformStaffTypes";

export type TemplateOption = {
  id: string;
  name: string;
  category: string;
};

type BusinessAccountOption = {
  id: string;
  name: string;
  status: string;
};

export type CreatedWebsiteRecord = {
  project_id: string;
  display_name: string;
  tenant_id: string;
  selected_template_id: string | null;
};

type CreateWebsiteDialogProps = {
  open: boolean;
  initialTenantId?: string;
  templates: TemplateOption[];
  onClose: () => void;
  onCreated: (website: CreatedWebsiteRecord) => void;
};

const FALLBACK_TEMPLATES: TemplateOption[] = [
  { id: "minimal-clean", name: "Minimal Clean", category: "Servis Profesional" },
];

export function CreateWebsiteDialog({
  open,
  initialTenantId = "",
  templates,
  onClose,
  onCreated,
}: CreateWebsiteDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [accounts, setAccounts] = useState<BusinessAccountOption[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [tenantId, setTenantId] = useState(initialTenantId);
  const [displayName, setDisplayName] = useState("");
  const [templateId, setTemplateId] = useState("minimal-clean");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const templateList = templates.length > 0 ? templates : FALLBACK_TEMPLATES;

  useEffect(() => {
    if (!open) {
      setDisplayName("");
      setTemplateId("minimal-clean");
      setError(null);
      setFieldErrors({});
      setSubmitting(false);
      return;
    }

    setTenantId(initialTenantId);
    setAccountsLoading(true);
    void platformStaffApi
      .paginated<BusinessAccountOption>("/tenants", { per_page: 100 })
      .then((res) => {
        setAccounts(res.data);
        if (!initialTenantId && res.data.length > 0) {
          setTenantId(res.data[0].id);
        }
      })
      .catch((err: ApiError) => {
        setError(err.message || "Gagal memuatkan senarai Akaun Perniagaan.");
      })
      .finally(() => setAccountsLoading(false));
  }, [open, initialTenantId]);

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

    if (!tenantId.trim()) {
      setFieldErrors({ tenant_id: ["Sila pilih Akaun Perniagaan terlebih dahulu."] });
      return;
    }
    if (displayName.trim().length < 2) {
      setFieldErrors({ display_name: ["Nama laman web mesti sekurang-kurangnya 2 aksara."] });
      return;
    }

    setSubmitting(true);
    try {
      const res = await platformStaffApi.post<{ data: CreatedWebsiteRecord }>(
        `/tenants/${tenantId.trim()}/projects`,
        {
          display_name: displayName.trim(),
          selected_template_id: templateId,
        },
      );
      onCreated(res.data);
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.fields) {
        setFieldErrors(apiErr.fields);
      }
      setError(apiErr.message || "Gagal menambah laman web baharu.");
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
              <Globe size={20} />
            </span>
            <div className="min-w-0">
              <h1 id={titleId} className="text-base font-semibold text-slate-50">
                Tambah Laman Web Baharu
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Cipta rekod laman web draf di bawah Akaun Perniagaan pelanggan. Kuota pelan semasa
                akan disahkan oleh backend.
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
            <label htmlFor="create-website-business" className="block text-xs font-medium text-slate-200">
              Akaun Perniagaan <span className="text-rose-400">*</span>
            </label>
            <select
              id="create-website-business"
              value={tenantId}
              disabled={accountsLoading || submitting}
              onChange={(e) => setTenantId(e.target.value)}
              className="mt-1.5 h-10 w-full cursor-pointer rounded-xl border border-slate-400/25 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/70 focus:outline-none disabled:opacity-60"
            >
              {accountsLoading ? (
                <option value="">Memuatkan Akaun Perniagaan…</option>
              ) : accounts.length === 0 ? (
                <option value="">Tiada Akaun Perniagaan ditemui</option>
              ) : (
                accounts.map((acc) => {
                  const statusLabel =
                    acc.status === "active"
                      ? "Aktif"
                      : acc.status === "suspended"
                        ? "Digantung"
                        : acc.status === "closed"
                          ? "Ditutup"
                          : acc.status;
                  return (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({statusLabel})
                    </option>
                  );
                })
              )}
            </select>
            {fieldErrors.tenant_id?.[0] ? (
              <p className="mt-1 text-xs text-rose-300">{fieldErrors.tenant_id[0]}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="create-website-name" className="block text-xs font-medium text-slate-200">
              Nama Laman Web <span className="text-rose-400">*</span>
            </label>
            <input
              id="create-website-name"
              type="text"
              required
              autoComplete="off"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Contoh: Kafe & Bistro Farhan"
              className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-400/25 bg-[#0B1324] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/70 focus:outline-none"
            />
            {fieldErrors.display_name?.[0] ? (
              <p className="mt-1 text-xs text-rose-300">{fieldErrors.display_name[0]}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="create-website-template" className="block text-xs font-medium text-slate-200">
              Templat Asas
            </label>
            <select
              id="create-website-template"
              value={templateId}
              disabled={submitting}
              onChange={(e) => setTemplateId(e.target.value)}
              className="mt-1.5 h-10 w-full cursor-pointer rounded-xl border border-slate-400/25 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/70 focus:outline-none"
            >
              {templateList.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name} - {tpl.category}
                </option>
              ))}
            </select>
            {fieldErrors.selected_template_id?.[0] ? (
              <p className="mt-1 text-xs text-rose-300">{fieldErrors.selected_template_id[0]}</p>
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
            disabled={submitting || accountsLoading || accounts.length === 0}
            className="min-h-10 cursor-pointer rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Menyimpan…" : "Cipta Laman Web"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
