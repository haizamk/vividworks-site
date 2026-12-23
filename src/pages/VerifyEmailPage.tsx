import { type FormEvent, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertTriangle, CheckCircle2, MailCheck } from "lucide-react";
import { completeLoginNavigation } from "../lib/authFlow.ts";
import { clearAuthSession, getAuthSession, setAuthSession } from "../lib/authSession.ts";
import { IdentityApiError, laravelIdentityApiBase, postLogin, postResendVerification } from "../lib/identityApi.ts";
import { Seo } from "../components/seo/Seo.tsx";
import { IdentityEmailField } from "../components/auth/IdentityEmailField.tsx";
import { PasswordField } from "../components/auth/PasswordField.tsx";

type ResendState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string };

export default function VerifyEmailPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const statusParam = params.get("status");
  const isExpiredOrInvalid = statusParam === "expired" || statusParam === "invalid";
  const isVerifiedParam = statusParam === "verified";

  const apiConfigured = laravelIdentityApiBase().length > 0;
  const session = getAuthSession();
  const [resendState, setResendState] = useState<ResendState>({ kind: "idle" });
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const description = useMemo(
    () =>
      "Pengesahan e-mel diperlukan sebelum onboarding dan ciri yang dilindungi. Buka pautan dalam e-mel pendaftaran, atau log masuk untuk menghantar semula pautan.",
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
  const isVerified = Boolean(session?.emailVerified) || isVerifiedParam;

  return (
    <>
      <Seo title="Sahkan e-mel" description={description} path="/verify-email" noIndex />
      <section className="gosme-auth-section">
        <div className="gosme-auth-container">
          <div className="gosme-auth-header">
            {isExpiredOrInvalid ? (
              <div className="gosme-auth-icon-badge is-danger mx-auto">
                <AlertTriangle className="size-7" aria-hidden="true" />
              </div>
            ) : isVerified ? (
              <div className="gosme-auth-icon-badge mx-auto">
                <CheckCircle2 className="size-7" aria-hidden="true" />
              </div>
            ) : (
              <div className="gosme-auth-icon-badge mx-auto">
                <MailCheck className="size-7" aria-hidden="true" />
              </div>
            )}

            <h1>
              {isExpiredOrInvalid
                ? "Pautan Pengesahan Tidak Sah atau Tamat Tempoh"
                : isVerified
                  ? "Akaun GOSME Anda Telah Disahkan"
                  : "Pengesahan E-mel"}
            </h1>
            <p>
              {isExpiredOrInvalid
                ? "Pautan pengesahan ini tidak lagi sah atau telah tamat tempoh. Sila log masuk di bawah untuk menghantar semula pautan pengesahan baharu."
                : description}
            </p>
          </div>

          <div className="gosme-auth-card space-y-5 text-sm text-[#c2d3e8]">
            {session?.email ? (
              <div className="rounded-xl border border-white/10 bg-[#0b1e38]/80 px-4 py-3">
                Akaun: <span className="font-bold text-white">{session.email}</span>
                {session.emailVerified ? (
                  <span className="ml-2 text-[#69f0ce]">— sudah disahkan</span>
                ) : (
                  <span className="ml-2 text-amber-300">— belum disahkan</span>
                )}
              </div>
            ) : null}

            {!apiConfigured ? (
              <p>Set VITE_LARAVEL_API_URL pada build untuk menghantar semula pautan.</p>
            ) : (
              <>
                {canResend ? (
                  <div className="space-y-3">
                    <button
                      type="button"
                      className="gosme-auth-primary-btn"
                      disabled={resendState.kind === "saving"}
                      onClick={onResend}
                    >
                      {resendState.kind === "saving" ? "Sedang dihantar…" : "Hantar Semula E-mel Pengesahan"}
                    </button>
                    {resendState.kind === "success" ? (
                      <p role="status" className="rounded-xl border border-[#00C987]/40 bg-[#00C987]/15 px-4 py-3 text-[#69f0ce]">
                        {resendState.message}
                      </p>
                    ) : null}
                    {resendState.kind === "error" ? (
                      <p role="alert" className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-rose-200">
                        {resendState.message}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {!session?.token && !isVerified ? (
                  <form onSubmit={onRefreshSessionLogin} className="space-y-4">
                    <p className="font-bold text-white">Log masuk untuk hantar semula pautan</p>
                    <IdentityEmailField
                      id="verify-login-email"
                      value={loginEmail}
                      onValueChange={setLoginEmail}
                    />
                    <PasswordField
                      id="verify-login-password"
                      name="password"
                      label="Kata laluan"
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(event) => setLoginPassword(event.target.value)}
                    />
                    {loginError ? (
                      <p role="alert" className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-rose-200">
                        {loginError}
                      </p>
                    ) : null}
                    <button type="submit" className="gosme-auth-primary-btn" disabled={loggingIn}>
                      {loggingIn ? "Sedang log masuk…" : "Log Masuk & Hantar Semula"}
                    </button>
                  </form>
                ) : null}

                {isVerified ? (
                  <div className="pt-2">
                    <Link to="/studio" className="gosme-auth-primary-btn">
                      Buka GOSME Studio
                    </Link>
                  </div>
                ) : (
                  <div className="gosme-auth-divider">
                    <span>
                      Sudah sahkan e-mel anda?{" "}
                      <Link to="/login" className="gosme-auth-link">
                        Log masuk sekarang
                      </Link>
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
