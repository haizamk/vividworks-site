import { type FormEvent, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { completeLoginNavigation } from "../lib/authFlow.ts";
import { clearAuthSession, getAuthSession, setAuthSession } from "../lib/authSession.ts";
import { IdentityApiError, laravelIdentityApiBase, postLogin, postResendVerification } from "../lib/identityApi.ts";
import { Button } from "../components/ui/Button.tsx";
import { Container } from "../components/layout/Container.tsx";
import { PageHeader } from "../components/layout/PageHeader.tsx";
import { Seo } from "../components/seo/Seo.tsx";
import { TextField } from "../components/ui/Fields.tsx";

type ResendState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string };

export default function VerifyEmailPage() {
  const navigate = useNavigate();
  const apiConfigured = laravelIdentityApiBase().length > 0;
  const session = getAuthSession();
  const [resendState, setResendState] = useState<ResendState>({ kind: "idle" });
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const description = useMemo(
    () =>
      "Pengesahan e-mel diperlukan sebelum onboarding dan ciri yang dilindungi. Buka pautan dalam e-mel pendaftaran, kemudian log masuk semula jika perlu.",
    [],
  );

  async function onResend() {
    if (!session?.token) {
      setResendState({
        kind: "error",
        message: "Log masuk dahulu untuk menghantar semula pautan pengesahan.",
      });
      return;
    }

    setResendState({ kind: "saving" });
    try {
      const result = await postResendVerification();
      setResendState({ kind: "success", message: result.message });
    } catch (error) {
      if (error instanceof IdentityApiError && error.httpStatus === 401) {
        clearAuthSession();
        setResendState({
          kind: "error",
          message: "Sesi tamat. Sila log masuk semula untuk menghantar pautan.",
        });
        return;
      }
      setResendState({
        kind: "error",
        message:
          error instanceof IdentityApiError
            ? error.message
            : "Gagal menghantar semula. Sila cuba lagi kemudian.",
      });
    }
  }

  async function onRefreshSessionLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const result = await postLogin({ email: loginEmail.trim(), password: loginPassword });
      if (result.email_verified) {
        await completeLoginNavigation(navigate, loginEmail.trim(), result.token, true);
        return;
      }
      setAuthSession({
        token: result.token,
        email: loginEmail.trim(),
        emailVerified: false,
      });
      setResendState({
        kind: "success",
        message: "Log masuk berjaya. E-mel masih belum disahkan — hantar semula pautan jika perlu.",
      });
    } catch (error) {
      setLoginError(
        error instanceof IdentityApiError ? error.message : "Log masuk gagal. Sila cuba lagi.",
      );
    } finally {
      setLoggingIn(false);
    }
  }

  const canResend = Boolean(session?.token) && !session?.emailVerified;

  return (
    <>
      <Seo title="Sahkan e-mel" description={description} path="/verify-email" noIndex />
      <Container className="py-14 sm:py-20">
        <PageHeader eyebrow="Akaun" title="Pengesahan e-mel" description={description} />

        <div className="mt-8 max-w-xl space-y-6 text-sm leading-7 text-muted">
          {session?.email ? (
            <p>
              Akaun: <span className="font-semibold text-navy">{session.email}</span>
              {session.emailVerified ? " — sudah disahkan." : " — belum disahkan."}
            </p>
          ) : (
            <p>Anda belum log masuk. Daftar atau log masuk untuk menghantar semula pautan pengesahan.</p>
          )}

          {!apiConfigured ? (
            <p>Set VITE_LARAVEL_API_URL pada build untuk menghantar semula pautan.</p>
          ) : (
            <>
              {canResend ? (
                <div className="space-y-3">
                  <Button type="button" variant="primary" disabled={resendState.kind === "saving"} onClick={onResend}>
                    {resendState.kind === "saving" ? "Sedang dihantar…" : "Hantar semula e-mel pengesahan"}
                  </Button>
                  {resendState.kind === "success" ? (
                    <p role="status" className="text-[#166534]">
                      {resendState.message}
                    </p>
                  ) : null}
                  {resendState.kind === "error" ? (
                    <p role="alert" className="text-[#9f1239]">
                      {resendState.message}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {!session?.token ? (
                <form onSubmit={onRefreshSessionLogin} className="space-y-4 rounded-2xl border border-line bg-surface p-5">
                  <p className="font-semibold text-navy">Log masuk untuk hantar semula pautan</p>
                  <TextField
                    id="verify-login-email"
                    name="email"
                    label="E-mel"
                    type="email"
                    value={loginEmail}
                    onChange={(event) => setLoginEmail(event.target.value)}
                  />
                  <TextField
                    id="verify-login-password"
                    name="password"
                    label="Kata laluan"
                    type="password"
                    value={loginPassword}
                    onChange={(event) => setLoginPassword(event.target.value)}
                  />
                  {loginError ? (
                    <p role="alert" className="text-[#9f1239]">
                      {loginError}
                    </p>
                  ) : null}
                  <Button type="submit" variant="secondary" disabled={loggingIn}>
                    {loggingIn ? "Sedang log masuk…" : "Log masuk"}
                  </Button>
                </form>
              ) : null}

              {session?.emailVerified ? (
                <Link to="/studio" className="font-semibold text-navy underline-offset-4 hover:underline">
                  Teruskan ke studio
                </Link>
              ) : (
                <p>
                  Selepas mengklik pautan dalam e-mel,{" "}
                  <Link to="/login" className="font-semibold text-navy underline-offset-4 hover:underline">
                    log masuk
                  </Link>{" "}
                  untuk mengemas kini status dan meneruskan onboarding.
                </p>
              )}
            </>
          )}
        </div>
      </Container>
    </>
  );
}