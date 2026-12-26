// pragma: allowlist secret
import { AlertCircle, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import { readSession } from "@/lib/platformStaffSession";
import type { ApiError } from "@/lib/platformStaffTypes";

export function LoginPage() {
  const { login, me, loading } = usePlatformStaffAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && readSession() && me) {
    return <Navigate to={(location.state as { from?: string })?.from ?? "/"} replace />;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(email, password);
      navigate((location.state as { from?: string })?.from ?? "/", { replace: true });
    } catch (err) {
      const api = err as ApiError;
      setError(api.fields?.email?.[0] ?? api.message ?? "Log masuk gagal.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#070D19] px-4 py-12 text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/4 size-96 rounded-full bg-emerald-500/12 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-0 size-96 rounded-full bg-cyan-500/12 blur-[120px]"
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-400/20 bg-[#101B2E]/95 p-8 shadow-[0_24px_60px_-20px_rgba(2,6,23,0.9)] backdrop-blur-sm">
        <div className="flex items-center gap-3.5">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-xl font-extrabold text-slate-950 shadow-[0_0_24px_rgba(16,185,129,0.3)]">
            G
          </span>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-50">
              GOSME Admin Control Center
            </h1>
            <p className="text-xs font-medium text-emerald-300/90">
              admin.vividworks.my · Pusat Kawalan Pentadbir
            </p>
          </div>
        </div>

        <p className="mt-5 flex items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-200">
          <ShieldCheck size={16} className="shrink-0 text-emerald-400" aria-hidden="true" />
          <span>Akses terhad kepada pentadbir GOSME yang dibenarkan sahaja.</span>
        </p>

        <form className="mt-6 space-y-4" onSubmit={(e) => void onSubmit(e)}>
          <label className="block text-xs font-semibold tracking-wide text-slate-300">
            E-mel Pentadbir
            <input
              type="email"
              required
              autoComplete="username"
              placeholder="admin@gosme.my"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-400/25 bg-[#0B1324] px-3.5 py-2 text-sm text-slate-50 placeholder:text-slate-500 transition-colors focus:border-emerald-400 focus:outline-none"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="block text-xs font-semibold tracking-wide text-slate-300">
            Kata Laluan
            <input
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-400/25 bg-[#0B1324] px-3.5 py-2 text-sm text-slate-50 placeholder:text-slate-500 transition-colors focus:border-emerald-400 focus:outline-none"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error ? (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{error}</span>
            </p>
          ) : null}
          <button
            type="submit"
            disabled={submitting}
            className="min-h-11 w-full cursor-pointer rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-950/50 transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-55"
          >
            {submitting ? "Sedang log masuk…" : "Log Masuk"}
          </button>
        </form>
      </div>
    </div>
  );
}
