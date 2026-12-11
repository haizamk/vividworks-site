import { type FormEvent, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "../components/ui/Button.tsx";
import { Container } from "../components/layout/Container.tsx";
import { PageHeader } from "../components/layout/PageHeader.tsx";
import { Seo } from "../components/seo/Seo.tsx";
import { IdentityEmailField } from "../components/auth/IdentityEmailField.tsx";
import { TextField } from "../components/ui/Fields.tsx";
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
      "Tetapkan kata laluan baharu untuk akaun anda. Pautan ini dikeluarkan daripada e-mel set semula kata laluan.",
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
      <Container className="py-14 sm:py-20">
        <PageHeader eyebrow="Akaun" title="Set semula kata laluan" description={description} />

        {linkInvalid ? (
          <div className="mt-8 max-w-xl rounded-2xl border border-line bg-surface p-6 text-sm text-muted">
            <p>Pautan set semula tidak lengkap atau tidak sah.</p>
            <p className="mt-3">
              <Link to="/forgot-password" className="font-semibold text-brand underline-offset-2 hover:underline">
                Minta pautan set semula baharu
              </Link>{" "}
              atau hubungi{" "}
              <Link to="/contact" className="font-semibold text-brand underline-offset-2 hover:underline">
                sokongan
              </Link>
              .
            </p>
          </div>
        ) : null}

        {!linkInvalid && !apiConfigured ? (
          <div className="mt-8 max-w-xl rounded-2xl border border-line bg-surface p-6 text-sm text-muted">
            <p>Halaman ini belum disambung ke API identiti pada build ini.</p>
            <p className="mt-3">
              Set <code className="text-navy">VITE_LARAVEL_API_URL</code> pada proses build untuk mengaktifkan borang.
            </p>
          </div>
        ) : null}

        {!linkInvalid && apiConfigured ? (
          <form onSubmit={onSubmit} className="mt-8 max-w-xl space-y-6" noValidate>
            <IdentityEmailField
              id="reset-email"
              value={email}
              onValueChange={() => {}}
              readOnly
              className="bg-surface text-muted"
            />

            <TextField
              id="reset-password"
              name="password"
              label="Kata laluan baharu"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (formState.kind === "error") setFormState({ kind: "idle" });
              }}
              error={fieldErrors.password}
              required
              minLength={8}
            />

            <TextField
              id="reset-password-confirmation"
              name="password_confirmation"
              label="Sahkan kata laluan"
              type="password"
              autoComplete="new-password"
              value={passwordConfirmation}
              onChange={(event) => {
                setPasswordConfirmation(event.target.value);
                if (formState.kind === "error") setFormState({ kind: "idle" });
              }}
              error={fieldErrors.password_confirmation ?? fieldErrors.email}
              required
              minLength={8}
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
              {formState.kind === "saving" ? "Menyimpan…" : "Simpan kata laluan"}
            </Button>

            {formState.kind === "success" ? (
              <p className="text-sm text-muted">
                Anda boleh{" "}
                <Link
                  to="/akan-datang?tindakan=login"
                  className="font-semibold text-brand underline-offset-2 hover:underline"
                >
                  log masuk
                </Link>{" "}
                dengan kata laluan baharu apabila platform pembina dibuka.
              </p>
            ) : null}
          </form>
        ) : null}
      </Container>
    </>
  );
}