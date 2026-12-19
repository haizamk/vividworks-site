import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { pricingDisclaimer } from "../../data/pricing.ts";
import { useMarketingPricing } from "../../context/MarketingPricingContext.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Modal } from "../../components/ui/Modal.tsx";
import { cx } from "../../lib/cx.ts";
import { fetchGrowMonthlyConsent, startGrowMonthlyCheckout, type GrowMonthlyConsent } from "../../lib/billingApi.ts";
import { fetchTenantProfile, type TenantProfile } from "../../lib/identityApi.ts";
import { StudioShell } from "./Shell.tsx";

export function BillingPage() {
  const { plans } = useMarketingPricing();
  const [searchParams] = useSearchParams();
  const paypalState = searchParams.get("paypal");

  const [tenant, setTenant] = useState<TenantProfile | null>(null);
  const [consent, setConsent] = useState<GrowMonthlyConsent | null>(null);
  const [open, setOpen] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetchTenantProfile()
      .then(setTenant)
      .catch(() => setTenant(null));
  }, []);

  useEffect(() => {
    void fetchGrowMonthlyConsent()
      .then(setConsent)
      .catch(() => {
        /* Labels stay neutral until checkout; button click refetches. */
      });
  }, []);

  const isLiveBilling = consent?.sandbox_test_only === false;

  const currentPlanLabel = useMemo(() => {
    const code = tenant?.plan_code;
    if (code === "grow") return "Grow";
    if (code === "free") return "Starter";
    return "Starter";
  }, [tenant?.plan_code]);

  const planSummary = useMemo(() => {
    if (tenant?.plan_code === "grow") {
      return isLiveBilling
        ? "Langganan Grow bulanan aktif melalui PayPal."
        : "Langganan Grow bulanan aktif (sandbox) melalui PayPal.";
    }
    if (consent && isLiveBilling) {
      return `Starter (Free) — naik taraf ke Grow bulanan (${consent.amount} ${consent.currency}/bulan) melalui PayPal Live.`;
    }
    if (consent && !isLiveBilling) {
      return `Starter (Free) — naik taraf ke Grow bulanan tersedia dengan harga ujian sandbox ${consent.amount} ${consent.currency}.`;
    }
    return "Starter (Free) — naik taraf ke Grow bulanan tersedia melalui PayPal selepas onboarding siap.";
  }, [tenant?.plan_code, consent, isLiveBilling]);

  const upgradeButtonLabel = useMemo(() => {
    if (consent === null) {
      return "Naik taraf Grow";
    }
    return isLiveBilling ? "Naik taraf Grow" : "Naik taraf Grow (sandbox)";
  }, [consent, isLiveBilling]);

  const checkoutModalTitle = isLiveBilling
    ? "Langganan Grow bulanan (PayPal Live)"
    : "Langganan Grow bulanan (PayPal Sandbox)";

  const checkoutModalDescription =
    consent === null
      ? "Memuatkan…"
      : isLiveBilling
        ? `${consent.amount} ${consent.currency} — langganan bulanan dicaj melalui PayPal.`
        : `${consent.amount} ${consent.currency} — harga ujian, bukan harga komersial.`;

  const loadConsent = useCallback(async () => {
    setError(null);
    try {
      const data = await fetchGrowMonthlyConsent();
      setConsent(data);
      setConsentChecked(false);
      setOpen(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuatkan checkout.");
    }
  }, []);

  const confirmCheckout = async () => {
    if (!consentChecked || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await startGrowMonthlyCheckout(true);
      if (result.approve_url) {
        window.location.assign(result.approve_url);
        return;
      }
      setError("PayPal tidak mengembalikan pautan kelulusan.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout gagal.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <StudioShell title="Langganan dan bil">
      {paypalState === "return" ? (
        <p className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Kelulusan PayPal diterima. Pelan Grow diaktifkan selepas pengesahan server — muat semula halaman ini sebentar lagi.
        </p>
      ) : null}
      {paypalState === "cancel" ? (
        <p className="mb-4 rounded-2xl border border-fp-line bg-white px-4 py-3 text-sm text-fp-muted">
          Checkout PayPal dibatalkan. Tiada caj dibuat.
        </p>
      ) : null}
      {error ? (
        <p className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>
      ) : null}
      <section className="rounded-3xl border border-fp-line bg-white p-5">
        <p className="text-sm font-semibold text-fp-indigo">Pelan semasa</p>
        <h2 className="mt-1 text-2xl font-bold">{currentPlanLabel}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-fp-muted">{planSummary}</p>
      </section>
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((plan) => (
          <article key={plan.id} className={cx("flex flex-col rounded-3xl border bg-white p-4", plan.id === "starter" ? "border-fp-indigo" : "border-fp-line")}>
            <h3 className="text-lg font-bold">{plan.name}</h3>
            <p className="mt-2 text-xl font-extrabold">{plan.price.display}</p>
            <p className="mt-2 flex-1 text-sm leading-6 text-fp-muted">{plan.price.note}</p>
            {plan.id === "free" ? (
              <p className="mt-4 text-sm font-semibold text-fp-indigo">
                {tenant?.plan_code === "free" || !tenant?.plan_code ? "Pelan semasa" : "Termasuk dalam sejarah pelan"}
              </p>
            ) : plan.id === "starter" ? (
              tenant?.plan_code === "grow" ? (
                <p className="mt-4 text-sm font-semibold text-fp-indigo">Pelan semasa</p>
              ) : (
                <button
                  type="button"
                  className="mt-4 h-11 rounded-xl bg-fp-indigo text-sm font-semibold text-white disabled:opacity-50"
                  disabled={!tenant?.onboarded}
                  onClick={() => void loadConsent()}
                >
                  {upgradeButtonLabel}
                </button>
              )
            ) : plan.id === "business" ? (
              <p className="mt-4 text-sm text-fp-muted">Custom — hubungi jualan.</p>
            ) : (
              <p className="mt-4 text-sm text-fp-muted">Belum tersedia dalam MVP M3.</p>
            )}
          </article>
        ))}
      </div>
      <p className="mt-4 text-sm leading-6 text-fp-muted">{pricingDisclaimer}</p>
      <Link to="/pricing" className="mt-2 inline-flex text-sm font-semibold text-fp-indigo">
        Bandingkan di halaman harga
      </Link>
      <Modal
        open={open}
        title={checkoutModalTitle}
        description={checkoutModalDescription}
        onClose={() => !busy && setOpen(false)}
      >
        {consent ? (
          <div className="space-y-4 text-left text-sm leading-6 text-fp-muted">
            <p className="whitespace-pre-wrap">{consent.consent_text}</p>
            <label className="flex cursor-pointer items-start gap-2">
              <input
                type="checkbox"
                className="mt-1"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
              />
              <span>Saya bersetuju dengan langganan berulang bulanan seperti diterangkan di atas.</span>
            </label>
            <div className="flex flex-wrap gap-2">
              <Button variant="indigo" disabled={!consentChecked || busy} onClick={() => void confirmCheckout()}>
                {busy ? "Menghubungkan PayPal…" : "Teruskan ke PayPal"}
              </Button>
              <Button variant="ghost" disabled={busy} onClick={() => setOpen(false)}>
                Batal
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="indigo" onClick={() => setOpen(false)}>
            Tutup
          </Button>
        )}
      </Modal>
    </StudioShell>
  );
}