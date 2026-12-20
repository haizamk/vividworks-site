import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Alert } from "../../components/ui/Alert.tsx";
import { Badge } from "../../components/ui/Badge.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Card } from "../../components/ui/Card.tsx";
import { Modal } from "../../components/ui/Modal.tsx";
import { pricingDisclaimer } from "../../data/pricing.ts";
import { site } from "../../data/site.ts";
import { useMarketingPricing } from "../../context/MarketingPricingContext.tsx";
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
        <Alert tone="warning" title="Kelulusan PayPal diterima" className="mb-4">
          Pelan Grow diaktifkan selepas pengesahan server — muat semula halaman ini sebentar lagi.
        </Alert>
      ) : null}
      {paypalState === "cancel" ? (
        <Alert tone="info" className="mb-4">
          Checkout PayPal dibatalkan. Tiada caj dibuat.
        </Alert>
      ) : null}
      {error ? (
        <Alert tone="danger" className="mb-4">
          {error}
        </Alert>
      ) : null}

      <Card as="section" variant="gosme">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone={tenant?.plan_code === "grow" ? "success" : "gosme"} dot>
            Pelan semasa
          </Badge>
          {consent !== null ? (
            <Badge tone={isLiveBilling ? "success" : "warning"} size="sm">
              {isLiveBilling ? "PayPal Live" : "PayPal Sandbox"}
            </Badge>
          ) : null}
        </div>
        <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-vivid-navy">{currentPlanLabel}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/90">{planSummary}</p>
      </Card>

      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((plan) => {
          const isGrowCard = plan.id === "starter";
          const isCurrentPlan =
            (plan.id === "free" && (tenant?.plan_code === "free" || !tenant?.plan_code)) ||
            (isGrowCard && tenant?.plan_code === "grow");
          return (
            <Card
              as="article"
              key={plan.id}
              padding="md"
              className={cx(
                "flex flex-col",
                isGrowCard && "border-gosme ring-1 ring-gosme/30",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-lg font-bold text-vivid-navy">{plan.name}</h3>
                {isCurrentPlan ? <Badge tone="gosme" size="sm">Aktif</Badge> : null}
              </div>
              <p className="vw-tabular-nums mt-3 text-2xl font-extrabold tracking-tight text-vivid-navy">
                {plan.price.display}
              </p>
              <p className="mt-2 flex-1 text-sm leading-6 text-muted">{plan.price.note}</p>
              <div className="mt-5 border-t border-line pt-4">
                {plan.id === "free" ? (
                  <p className="text-sm font-semibold text-gosme-dark">
                    {tenant?.plan_code === "free" || !tenant?.plan_code ? "Pelan semasa" : "Termasuk dalam sejarah pelan"}
                  </p>
                ) : isGrowCard ? (
                  tenant?.plan_code === "grow" ? (
                    <p className="text-sm font-semibold text-gosme-dark">Pelan semasa</p>
                  ) : (
                    <Button
                      type="button"
                      variant="gosme"
                      fullWidth
                      disabled={!tenant?.onboarded}
                      onClick={() => void loadConsent()}
                    >
                      {upgradeButtonLabel}
                    </Button>
                  )
                ) : plan.id === "business" ? (
                  <p className="text-sm text-muted">Custom — hubungi jualan.</p>
                ) : (
                  <p className="text-sm text-muted">Belum tersedia dalam MVP M3.</p>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <p className="mt-5 text-sm leading-6 text-muted">{pricingDisclaimer}</p>
      <a
        href={`${site.marketingUrl}/pricing`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-flex text-sm font-semibold text-gosme underline-offset-4 hover:underline"
      >
        Bandingkan di halaman harga
      </a>

      <Modal
        open={open}
        size="md"
        title={checkoutModalTitle}
        description={checkoutModalDescription}
        onClose={() => !busy && setOpen(false)}
      >
        {consent ? (
          <div className="space-y-4 text-left text-sm leading-6 text-muted">
            <p className="rounded-xl border border-line bg-surface p-4 whitespace-pre-wrap text-ink">
              {consent.consent_text}
            </p>
            <label className="flex cursor-pointer items-start gap-2.5 text-ink">
              <input
                type="checkbox"
                className="mt-1 size-4 accent-gosme"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
              />
              <span>Saya bersetuju dengan langganan berulang bulanan seperti diterangkan di atas.</span>
            </label>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button variant="gosme" loading={busy} disabled={!consentChecked || busy} onClick={() => void confirmCheckout()}>
                {busy ? "Menghubungkan PayPal…" : "Teruskan ke PayPal"}
              </Button>
              <Button variant="gosmeGhost" disabled={busy} onClick={() => setOpen(false)}>
                Batal
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="gosme" onClick={() => setOpen(false)}>
            Tutup
          </Button>
        )}
      </Modal>
    </StudioShell>
  );
}
