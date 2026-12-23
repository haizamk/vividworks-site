import { type FormEvent, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { KeyRound } from "lucide-react";
import { Seo } from "../components/seo/Seo.tsx";
import { IdentityEmailField } from "../components/auth/IdentityEmailField.tsx";
import { IdentityApiError, laravelIdentityApiBase, postForgotPassword } from "../lib/identityApi.ts";

type FormState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string };

export default function ForgotPasswordPage() {
  const apiConfigured = laravelIdentityApiBase().length > 0;
  const [email, setEmail] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formState, setFormState] = useState<FormState>({ kind: "idle" });

  const description = useMemo(
    () =>
      "Masukkan e-mel akaun GOSME anda dan kami akan menghantar pautan pengesahan untuk menetapkan semula kata laluan anda.",
    [],
  );

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});

    const trimmed = email.trim();
    if (!trimmed) {
      setFieldErrors({ email: "E-mel diperlukan." });
      return;
    }

    setFormState({ kind: "saving" });
    try {
      const result = await postForgotPassword(trimmed);
      setFormState({ kind: "success", message: result.message });
    } catch (error) {
      if (error instanceof IdentityApiError) {
        const mapped: Record<string, string> = {};
        for (const [key, messages] of Object.entries(error.fieldErrors)) {
          if (messages?.[0]) {
            mapped[key] = messages[0];
          }
        }
        setFieldErrors(mapped);
        setFormState({ kind: "error", message: error.message });
        return;
      }
      setFormState({
        kind: "error",
        message: "Ralat rangkaian atau pelayan. Sila cuba lagi kemudian.",
      });
    }
  }

  return (
    <>
      <Seo title="Lupa Kata Laluan" description={description} path="/forgot-password" noIndex />
      <section className="gosme-auth-section">
        <div className="gosme-auth-container">
          <div className="gosme-auth-header">
            <span className="gosme-auth-eyebrow">
              <KeyRound className="size-3.5" aria-hidden="true" />
              Pemulihan Akaun
            </span>
            <h1>Set Semula Kata Laluan</h1>
            <p>{description}</p>
          </div>

          {!apiConfigured ? (
            <div className="gosme-auth-card text-sm text-[#c2d3e8]">
              <p>Halaman ini belum disambung ke API identiti pada build ini.</p>
              <p className="mt-3">
                Set <code className="text-[#69f0ce]">VITE_LARAVEL_API_URL</code> pada proses build untuk mengaktifkan borang.
              </p>
            </div>
          ) : (
            <div className="gosme-auth-card">
              <form onSubmit={onSubmit} className="space-y-6" noValidate>
                <IdentityEmailField
                  id="forgot-email"
                  value={email}
                  onValueChange={(next) => {
                    setEmail(next);
                    if (formState.kind === "error") setFormState({ kind: "idle" });
                  }}
                  error={fieldErrors.email}
                  required
                  disabled={formState.kind === "success"}
                />

                {formState.kind === "success" ? (
                  <p
                    role="status"
                    className="rounded-xl border border-[#00C987]/40 bg-[#00C987]/15 px-4 py-3 text-sm text-[#69f0ce]"
                  >
                    {formState.message}
                  </p>
                ) : null}

                {formState.kind === "error" ? (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200"
                  >
                    {formState.message}
                  </p>
                ) : null}

                <button
                  type="submit"
                  className="gosme-auth-primary-btn"
                  disabled={formState.kind === "saving" || formState.kind === "success"}
                >
                  {formState.kind === "saving" ? "Menghantar…" : "Hantar Pautan Set Semula"}
                </button>
              </form>

              <div className="gosme-auth-divider">
                <Link to="/login" className="gosme-auth-link">
                  ← Kembali ke Log Masuk
                </Link>
                <Link to="/reset-password" className="gosme-auth-link">
                  Sudah ada token?
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
