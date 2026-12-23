import { type FormEvent, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { completeLoginNavigation } from "../lib/authFlow.ts";
import { IdentityApiError, laravelIdentityApiBase, postLogin } from "../lib/identityApi.ts";
import { Alert } from "../components/ui/Alert.tsx";
import { Seo } from "../components/seo/Seo.tsx";
import { IdentityEmailField } from "../components/auth/IdentityEmailField.tsx";
import { PasswordField } from "../components/auth/PasswordField.tsx";

type FormState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "error"; message: string };

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const apiConfigured = laravelIdentityApiBase().length > 0;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formState, setFormState] = useState<FormState>({ kind: "idle" });

  const description = useMemo(
    () => "Log masuk dengan e-mel dan kata laluan akaun GOSME anda.",
    [],
  );

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setFieldErrors({ email: "E-mel diperlukan." });
      return;
    }
    if (!password) {
      setFieldErrors({ password: "Kata laluan diperlukan." });
      return;
    }

    setFormState({ kind: "saving" });
    try {
      const result = await postLogin({ email: trimmedEmail, password });
      await completeLoginNavigation(
        navigate,
        trimmedEmail,
        result.token,
        result.email_verified,
        from,
      );
    } catch (error) {
      if (error instanceof IdentityApiError) {
        const mapped: Record<string, string> = {};
        for (const [key, messages] of Object.entries(error.fieldErrors)) {
          if (messages?.[0]) mapped[key] = messages[0];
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

  const from = (location.state as { from?: string } | null)?.from;

  return (
    <>
      <Seo title="Log masuk" description={description} path="/login" noIndex />
      <section className="gosme-auth-section">
        <div className="gosme-auth-container">
          <div className="gosme-auth-header">
            <span className="gosme-auth-eyebrow">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Akaun GOSME
            </span>
            <h1>Selamat Kembali ke GOSME Studio</h1>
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
              <form onSubmit={onSubmit} className="space-y-5" noValidate>
                {from ? (
                  <Alert tone="info">Sila log masuk untuk meneruskan ke {from}.</Alert>
                ) : null}
                <IdentityEmailField
                  id="login-email"
                  value={email}
                  onValueChange={setEmail}
                  error={fieldErrors.email}
                  disabled={formState.kind === "saving"}
                />
                <PasswordField
                  id="login-password"
                  name="password"
                  label="Kata laluan"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  error={fieldErrors.password}
                  disabled={formState.kind === "saving"}
                />
                {formState.kind === "error" ? (
                  <Alert tone="danger">{formState.message}</Alert>
                ) : null}
                <button
                  type="submit"
                  className="gosme-auth-primary-btn"
                  disabled={formState.kind === "saving"}
                >
                  {formState.kind === "saving" ? "Sedang log masuk…" : "Log Masuk ke Studio"}
                </button>
                <div className="gosme-auth-divider">
                  <Link to="/forgot-password" className="gosme-auth-link">
                    Lupa kata laluan?
                  </Link>
                  <span>
                    Belum ada akaun?{" "}
                    <Link to="/register" className="gosme-auth-link">
                      Daftar percuma
                    </Link>
                  </span>
                </div>
              </form>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
