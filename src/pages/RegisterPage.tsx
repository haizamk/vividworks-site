import { type FormEvent, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MailCheck, Sparkles } from "lucide-react";
import { IdentityApiError, laravelIdentityApiBase, postRegister } from "../lib/identityApi.ts";
import { Alert } from "../components/ui/Alert.tsx";
import { Seo } from "../components/seo/Seo.tsx";
import { IdentityEmailField } from "../components/auth/IdentityEmailField.tsx";
import { PasswordField } from "../components/auth/PasswordField.tsx";
import { TextField } from "../components/ui/Fields.tsx";

type FormState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "success"; message: string; userId: string }
  | { kind: "error"; message: string };

export default function RegisterPage() {
  const apiConfigured = laravelIdentityApiBase().length > 0;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formState, setFormState] = useState<FormState>({ kind: "idle" });

  const description = useMemo(
    () => "Daftar akaun percuma untuk mula menggunakan AI Website Builder & Visual Editor.",
    [],
  );

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const nextErrors: Record<string, string> = {};
    if (!trimmedName) nextErrors.name = "Nama diperlukan.";
    if (!trimmedEmail) nextErrors.email = "E-mel diperlukan.";
    if (!password) nextErrors.password = "Kata laluan diperlukan.";
    if (password !== passwordConfirmation) {
      nextErrors.password_confirmation = "Pengesahan kata laluan tidak sepadan.";
    }
    if (!acceptedTerms) {
      nextErrors.terms = "Sila baca dan bersetuju dengan Terma dan Syarat serta Polisi Privasi GOSME.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFormState({ kind: "saving" });
    try {
      const result = await postRegister({
        name: trimmedName,
        email: trimmedEmail,
        password,
        password_confirmation: passwordConfirmation,
      });
      setFormState({ kind: "success", message: result.message, userId: result.user_id });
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

  if (formState.kind === "success") {
    return (
      <>
        <Seo title="Pendaftaran berjaya" description={formState.message} path="/register" noIndex />
        <section className="gosme-auth-section">
          <div className="gosme-auth-container">
            <div className="gosme-auth-card text-center">
              <div className="gosme-auth-icon-badge mx-auto">
                <MailCheck className="size-7" aria-hidden="true" />
              </div>
              <h1 className="text-2xl font-black tracking-tight text-white">Semak e-mel anda</h1>
              <p className="mt-3 text-sm leading-relaxed text-[#c2d3e8]">{formState.message}</p>
              <p className="mt-3 text-sm leading-relaxed text-[#9bb3cf]">
                Kami telah hantar pautan pengesahan ke alamat e-mel anda. Sila tekan pautan di dalam e-mel tersebut untuk mengaktifkan akaun sebelum memulakan Studio.
              </p>
              <div className="mt-7 flex flex-col gap-3">
                <Link to="/login" className="gosme-auth-primary-btn">
                  Log Masuk ke Studio
                </Link>
                <Link to="/verify-email" className="gosme-auth-secondary-btn">
                  Halaman Pengesahan E-mel
                </Link>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <Seo title="Daftar" description={description} path="/register" noIndex />
      <section className="gosme-auth-section">
        <div className="gosme-auth-container">
          <div className="gosme-auth-header">
            <span className="gosme-auth-eyebrow">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Pendaftaran Percuma
            </span>
            <h1>Bina Laman Web AI Perniagaan Anda</h1>
            <p>{description}</p>
          </div>

          {!apiConfigured ? (
            <div className="gosme-auth-card text-sm text-[#c2d3e8]">
              <p>Halaman ini belum disambung ke API identiti pada build ini.</p>
            </div>
          ) : (
            <div className="gosme-auth-card">
              <form onSubmit={onSubmit} className="space-y-5" noValidate>
                <TextField
                  id="register-name"
                  name="name"
                  label="Nama"
                  tone="gosme"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  error={fieldErrors.name}
                  disabled={formState.kind === "saving"}
                />
                <IdentityEmailField
                  id="register-email"
                  value={email}
                  onValueChange={setEmail}
                  error={fieldErrors.email}
                  disabled={formState.kind === "saving"}
                />
                <PasswordField
                  id="register-password"
                  name="password"
                  label="Kata laluan"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  error={fieldErrors.password}
                  disabled={formState.kind === "saving"}
                />
                <PasswordField
                  id="register-password-confirmation"
                  name="password_confirmation"
                  label="Sahkan kata laluan"
                  autoComplete="new-password"
                  value={passwordConfirmation}
                  onChange={(event) => setPasswordConfirmation(event.target.value)}
                  error={fieldErrors.password_confirmation}
                  disabled={formState.kind === "saving"}
                />
                <div>
                  <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-5 !text-[#d6e4f5]">
                    <input
                      id="register-terms"
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(event) => setAcceptedTerms(event.target.checked)}
                      disabled={formState.kind === "saving"}
                      className="mt-0.5 size-4 shrink-0 rounded border-white/30 accent-[#00C987]"
                    />
                    <span>
                      Saya telah membaca dan bersetuju dengan{" "}
                      <Link
                        to="/terms"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="gosme-auth-link underline"
                      >
                        Terma dan Syarat
                      </Link>{" "}
                      serta{" "}
                      <Link
                        to="/privacy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="gosme-auth-link underline"
                      >
                        Polisi Privasi
                      </Link>{" "}
                      GOSME.
                    </span>
                  </label>
                  {fieldErrors.terms ? (
                    <p className="mt-1.5 text-xs font-medium text-rose-300" role="alert">
                      {fieldErrors.terms}
                    </p>
                  ) : null}
                </div>
                {formState.kind === "error" ? (
                  <Alert tone="danger">{formState.message}</Alert>
                ) : null}
                <button
                  type="submit"
                  className="gosme-auth-primary-btn"
                  disabled={formState.kind === "saving"}
                >
                  {formState.kind === "saving" ? "Sedang mendaftar…" : "Daftar Akaun Percuma"}
                </button>
                <div className="gosme-auth-divider">
                  <span>
                    Sudah ada akaun?{" "}
                    <Link to="/login" className="gosme-auth-link">
                      Log masuk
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
