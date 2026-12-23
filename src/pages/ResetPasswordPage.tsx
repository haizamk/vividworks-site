import { type FormEvent, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { Seo } from "../components/seo/Seo.tsx";
import { IdentityEmailField } from "../components/auth/IdentityEmailField.tsx";
import { PasswordField } from "../components/auth/PasswordField.tsx";
import { normalizeIdentityEmailInput } from "../lib/identityEmailInput.ts";
import { IdentityApiError, laravelIdentityApiBase, postResetPassword } from "../lib/identityApi.ts";

type FormState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string };

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token")?.trim() ?? "";
  const email = useMemo(() => normalizeIdentityEmailInput(params.get("email") ?? ""), [params]);

  const linkInvalid = token.length === 0 || email.length === 0;
  const apiConfigured = laravelIdentityApiBase().length > 0;

  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formState, setFormState] = useState<FormState>({ kind: "idle" });

  const description = useMemo(
    () =>
      "Tetapkan kata laluan baharu untuk akaun GOSME anda.",
    [],
  );

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});

    const nextErrors: Record<string, string> = {};
    if (password.length < 8) {
      nextErrors.password = "Kata laluan mesti sekurang-kurangnya 8 aksara.";
    }
    if (password !== passwordConfirmation) {
      nextErrors.password_confirmation = "Pengesahan kata laluan tidak sepadan.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFormState({ kind: "saving" });
    try {
      const result = await postResetPassword({
        token,
        email,
        password,
        password_confirmation: passwordConfirmation,
      });
      setPassword("");
      setPasswordConfirmation("");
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
      <Seo title="Set Semula Kata Laluan" description={description} path="/reset-password" noIndex />
      <section className="gosme-auth-section">
        <div className="gosme-auth-container">
          <div className="gosme-auth-header">
            <span className="gosme-auth-eyebrow">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              Keselamatan Akaun
            </span>
            <h1>Tetapkan Kata Laluan Baharu</h1>
            <p>{description}</p>
          </div>

          {linkInvalid ? (
            <div className="gosme-auth-card text-sm text-[#c2d3e8]">
              <p>Pautan set semula tidak lengkap atau tidak sah.</p>
              <div className="mt-5 flex flex-col gap-3">
                <Link to="/forgot-password" className="gosme-auth-primary-btn">
                  Minta Pautan Set Semula Baharu
                </Link>
                <Link to="/contact" className="gosme-auth-secondary-btn">
                  Hubungi Sokongan
                </Link>
              </div>
            </div>
          ) : null}

          {!linkInvalid && !apiConfigured ? (
            <div className="gosme-auth-card text-sm text-[#c2d3e8]">
              <p>Halaman ini belum disambung ke API identiti pada build ini.</p>
              <p className="mt-3">
                Set <code className="text-[#69f0ce]">VITE_LARAVEL_API_URL</code> pada proses build untuk mengaktifkan borang.
              </p>
            </div>
          ) : null}

          {!linkInvalid && apiConfigured ? (
            <div className="gosme-auth-card">
              <form onSubmit={onSubmit} className="space-y-5" noValidate>
                <IdentityEmailField
                  id="reset-email"
                  value={email}
                  onValueChange={() => {}}
                  readOnly
                />

                <PasswordField
                  id="reset-password"
                  name="password"
                  label="Kata laluan baharu"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  error={fieldErrors.password}
                  disabled={formState.kind === "saving" || formState.kind === "success"}
                />

                <PasswordField
                  id="reset-password-confirmation"
                  name="password_confirmation"
                  label="Sahkan kata laluan baharu"
                  autoComplete="new-password"
                  value={passwordConfirmation}
                  onChange={(event) => setPasswordConfirmation(event.target.value)}
                  error={fieldErrors.password_confirmation}
                  disabled={formState.kind === "saving" || formState.kind === "success"}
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
                  {formState.kind === "saving" ? "Menyimpan…" : "Simpan Kata Laluan Baharu"}
                </button>
              </form>

              {formState.kind === "success" ? (
                <div className="gosme-auth-divider">
                  <Link to="/login" className="gosme-auth-primary-btn">
                    Log Masuk Sekarang
                  </Link>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}
