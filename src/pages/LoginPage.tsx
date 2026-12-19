import { type FormEvent, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { completeLoginNavigation } from "../lib/authFlow.ts";
import { IdentityApiError, laravelIdentityApiBase, postLogin } from "../lib/identityApi.ts";
import { Alert } from "../components/ui/Alert.tsx";
import { Button } from "../components/ui/Button.tsx";
import { Card } from "../components/ui/Card.tsx";
import { Container } from "../components/layout/Container.tsx";
import { PageHeader } from "../components/layout/PageHeader.tsx";
import { Seo } from "../components/seo/Seo.tsx";
import { IdentityEmailField } from "../components/auth/IdentityEmailField.tsx";
import { TextField } from "../components/ui/Fields.tsx";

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
      <Container className="py-14 sm:py-20">
        <PageHeader eyebrow="Akaun" title="Log masuk" description={description} />

        {!apiConfigured ? (
          <div className="mt-8 max-w-xl rounded-2xl border border-line bg-surface p-6 text-sm text-muted">
            <p>Halaman ini belum disambung ke API identiti pada build ini.</p>
            <p className="mt-3">
              Set <code className="text-navy">VITE_LARAVEL_API_URL</code> pada proses build untuk mengaktifkan borang.
            </p>
          </div>
        ) : (
          <Card as="div" padding="lg" className="mt-8 max-w-xl">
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
              <TextField
                id="login-password"
                name="password"
                label="Kata laluan"
                type="password"
                tone="gosme"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                error={fieldErrors.password}
                disabled={formState.kind === "saving"}
              />
              {formState.kind === "error" ? (
                <Alert tone="danger">{formState.message}</Alert>
              ) : null}
              <Button type="submit" variant="gosme" size="lg" fullWidth loading={formState.kind === "saving"}>
                {formState.kind === "saving" ? "Sedang log masuk…" : "Log masuk"}
              </Button>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-sm text-muted">
                <Link to="/forgot-password" className="font-semibold text-gosme underline-offset-4 hover:underline">
                  Lupa kata laluan?
                </Link>
                <span>
                  Belum ada akaun?{" "}
                  <Link to="/register" className="font-semibold text-gosme underline-offset-4 hover:underline">
                    Daftar
                  </Link>
                </span>
              </div>
            </form>
          </Card>
        )}
      </Container>
    </>
  );
}