import { type FormEvent, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { IdentityApiError, laravelIdentityApiBase, postRegister } from "../lib/identityApi.ts";
import { Alert } from "../components/ui/Alert.tsx";
import { Button } from "../components/ui/Button.tsx";
import { Card } from "../components/ui/Card.tsx";
import { Container } from "../components/layout/Container.tsx";
import { PageHeader } from "../components/layout/PageHeader.tsx";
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
    () => "Daftar akaun percuma untuk mula membina laman web anda di Studio GOSME.",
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
        <Container className="py-14 sm:py-20">
          <PageHeader eyebrow="Akaun" title="Semak e-mel anda" description={formState.message} />
          <div className="mt-8 max-w-xl space-y-4 text-sm leading-7 text-muted">
            <p>
              Kami telah hantar pautan pengesahan ke alamat e-mel anda. Klik pautan dalam e-mel untuk mengaktifkan
              akaun sebelum onboarding.
            </p>
            <p>
              Pautan dalam e-mel membuka pelayan API dan memaparkan mesej JSON apabila berjaya — ini tingkah laku
              semasa sehingga pemberitahuan e-mel dialihkan ke halaman aplikasi.
            </p>
            <p>
              Selepas mengesahkan,{" "}
              <Link to="/login" className="font-semibold text-navy underline-offset-4 hover:underline">
                log masuk
              </Link>{" "}
              untuk meneruskan.
            </p>
          </div>
        </Container>
      </>
    );
  }

  return (
    <>
      <Seo title="Daftar" description={description} path="/register" noIndex />
      <Container className="py-14 sm:py-20">
        <PageHeader eyebrow="Akaun" title="Daftar akaun" description={description} />

        {!apiConfigured ? (
          <div className="mt-8 max-w-xl rounded-2xl border border-line bg-surface p-6 text-sm text-muted">
            <p>Halaman ini belum disambung ke API identiti pada build ini.</p>
          </div>
        ) : (
          <Card as="div" padding="lg" className="mt-8 max-w-xl">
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
                <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-5 text-ink">
                  <input
                    id="register-terms"
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(event) => setAcceptedTerms(event.target.checked)}
                    disabled={formState.kind === "saving"}
                    className="mt-0.5 size-4 shrink-0 rounded border-line accent-gosme"
                  />
                  <span>
                    Saya telah membaca dan bersetuju dengan{" "}
                    <Link
                      to="/terms"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-gosme underline underline-offset-2 hover:opacity-80"
                    >
                      Terma dan Syarat
                    </Link>{" "}
                    serta{" "}
                    <Link
                      to="/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-gosme underline underline-offset-2 hover:opacity-80"
                    >
                      Polisi Privasi
                    </Link>{" "}
                    GOSME.
                  </span>
                </label>
                {fieldErrors.terms ? (
                  <p className="mt-1.5 text-xs font-medium text-danger" role="alert">
                    {fieldErrors.terms}
                  </p>
                ) : null}
              </div>
              {formState.kind === "error" ? (
                <Alert tone="danger">{formState.message}</Alert>
              ) : null}
              <Button type="submit" variant="gosme" size="lg" fullWidth loading={formState.kind === "saving"}>
                {formState.kind === "saving" ? "Sedang mendaftar…" : "Daftar akaun GOSME"}
              </Button>
              <p className="border-t border-line pt-4 text-sm text-muted">
                Sudah ada akaun?{" "}
                <Link to="/login" className="font-semibold text-gosme underline-offset-4 hover:underline">
                  Log masuk
                </Link>
              </p>
            </form>
          </Card>
        )}
      </Container>
    </>
  );
}