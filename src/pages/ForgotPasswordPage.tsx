import { type FormEvent, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button.tsx";
import { Container } from "../components/layout/Container.tsx";
import { PageHeader } from "../components/layout/PageHeader.tsx";
import { Seo } from "../components/seo/Seo.tsx";
import { TextField } from "../components/ui/Fields.tsx";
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
      "Masukkan e-mel akaun anda. Jika berdaftar, kami akan hantar pautan set semula kata laluan (sama respons sama ada e-mel wujud atau tidak).",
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
      <Container className="py-14 sm:py-20">
        <PageHeader eyebrow="Akaun" title="Lupa kata laluan" description={description} />

        {!apiConfigured ? (
          <div className="mt-8 max-w-xl rounded-2xl border border-line bg-surface p-6 text-sm text-muted">
            <p>Halaman ini belum disambung ke API identiti pada build ini.</p>
            <p className="mt-3">
              Set <code className="text-navy">VITE_LARAVEL_API_URL</code> pada proses build untuk mengaktifkan borang.
            </p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-8 max-w-xl space-y-6" noValidate>
            <TextField
              id="forgot-email"
              name="email"
              label="E-mel"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (formState.kind === "error") setFormState({ kind: "idle" });
              }}
              error={fieldErrors.email}
              required
              disabled={formState.kind === "success"}
            />

            {formState.kind === "success" ? (
              <p
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
              >
                {formState.message}
              </p>
            ) : null}

            {formState.kind === "error" ? (
              <p
                role="alert"
                className="rounded-xl border border-[#9f1239]/30 bg-rose-50 px-4 py-3 text-sm text-[#9f1239]"
              >
                {formState.message}
              </p>
            ) : null}

            <Button type="submit" disabled={formState.kind === "saving" || formState.kind === "success"}>
              {formState.kind === "saving" ? "Menghantar…" : "Hantar pautan set semula"}
            </Button>
          </form>
        )}

        <p className="mt-8 text-sm text-muted">
          Sudah ada pautan set semula?{" "}
          <Link to="/reset-password" className="font-semibold text-brand underline-offset-2 hover:underline">
            Buka halaman set semula kata laluan
          </Link>{" "}
          (perlukan token dan e-mel dalam URL daripada e-mel).
        </p>
      </Container>
    </>
  );
}