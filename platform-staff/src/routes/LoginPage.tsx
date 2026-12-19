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
      setError(api.fields?.email?.[0] ?? api.message ?? "Login failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-vivid-navy px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white p-8 shadow-2xl">
        <div className="flex items-center gap-3">
          <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <rect x="1" y="1" width="34" height="34" rx="10" fill="#1B4FD8" />
            <path d="M10 10.5L15.4 25.5H18.1L23.5 10.5H20.1L16.75 20.6L13.4 10.5H10Z" fill="#FFFFFF" />
            <circle cx="25.5" cy="23.5" r="2.2" fill="#8CD6BE" />
          </svg>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-vivid-navy">VividWorks Control Center</h1>
            <p className="text-xs font-medium text-muted">admin.vividworks.my · Staff Console</p>
          </div>
        </div>

        <p className="mt-4 flex items-center gap-2 rounded-xl border border-vivid-blue/20 bg-vivid-blue-soft px-3 py-2 text-xs font-medium text-vivid-blue-dark">
          <ShieldCheck size={15} className="shrink-0" aria-hidden="true" />
          <span>Authorized staff only. Manages GOSME &amp; future VividWorks products.</span>
        </p>

        <form className="mt-6 space-y-4" onSubmit={(e) => void onSubmit(e)}>
          <label className="block text-sm font-semibold text-vivid-navy">
            Email
            <input
              type="email"
              required
              autoComplete="username"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-border-strong/75 bg-white px-3.5 py-2 text-sm text-ink placeholder:text-subtle focus-visible:border-vivid-blue focus-visible:ring-3 focus-visible:ring-vivid-blue/20 focus-visible:outline-none"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="block text-sm font-semibold text-vivid-navy">
            Password
            <input
              type="password"
              required
              autoComplete="current-password"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-border-strong/75 bg-white px-3.5 py-2 text-sm text-ink placeholder:text-subtle focus-visible:border-vivid-blue focus-visible:ring-3 focus-visible:ring-vivid-blue/20 focus-visible:outline-none"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error ? (
            <p role="alert" className="flex items-start gap-1.5 rounded-xl border border-[#F2BCC6] bg-[#FDF1F3] px-3 py-2 text-sm font-medium text-[#9F1D35]">
              <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          ) : null}
          <button
            type="submit"
            disabled={submitting}
            className="min-h-11 w-full cursor-pointer rounded-xl bg-vivid-blue py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-vivid-blue-dark disabled:cursor-not-allowed disabled:opacity-55"
          >
            {submitting ? "Signing in…" : "Sign in to Control Center"}
          </button>
        </form>
      </div>
    </div>
  );
}
