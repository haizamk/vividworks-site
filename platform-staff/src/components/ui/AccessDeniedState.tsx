// pragma: allowlist secret
import { ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";

export type AccessDeniedStateProps = {
  title?: string;
  message?: string;
  showHomeLink?: boolean;
};

export function AccessDeniedState({
  title = "Akses Tidak Dibenarkan",
  message = "You do not have access to this section. Hubungi Super Admin jika anda memerlukan kebenaran untuk modul ini.",
  showHomeLink = true,
}: AccessDeniedStateProps) {
  return (
    <div
      role="alert"
      className="mx-auto my-8 flex max-w-lg flex-col items-center rounded-2xl border border-amber-500/30 bg-[#101B2E] p-8 text-center shadow-[0_12px_28px_-18px_rgba(2,6,23,0.75)]"
    >
      <span className="grid size-12 place-items-center rounded-2xl border border-amber-500/30 bg-amber-500/15 text-amber-300" aria-hidden="true">
        <ShieldAlert size={24} />
      </span>
      <h2 className="mt-4 text-lg font-semibold text-slate-50">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">{message}</p>
      {showHomeLink ? (
        <Link
          to="/"
          className="mt-5 inline-flex items-center rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/25"
        >
          Kembali ke Ringkasan Admin
        </Link>
      ) : null}
    </div>
  );
}
