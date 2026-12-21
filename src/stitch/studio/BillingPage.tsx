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

type BillingCycle = "monthly" | "yearly" | "biennial" | "triennial";

const BILLING_CYCLES: ReadonlyArray<{ id: BillingCycle; label: string; months: number }> = [
  { id: "monthly", label: "Bulanan", months: 1 },
  { id: "yearly", label: "Tahunan", months: 12 },
  { id: "biennial", label: "2 Tahun", months: 24 },
  { id: "triennial", label: "3 Tahun", months: 36 },
];

const FIXED_LUMPSUM_PRICES: Record<string, Record<BillingCycle, number>> = {
  grow: { monthly: 49.9, yearly: 500, biennial: 900, triennial: 1100 },
  pro: { monthly: 99.9, yearly: 1000, biennial: 1900, triennial: 2300 },
};

function formatRm(amount: number): string {
  return Number.isInteger(amount) ? `RM${amount}` : `RM${amount.toFixed(2)}`;
}

export function BillingPage() {
  const { plans } = useMarketingPricing();
  const [cycle, setCycle] = useState<BillingCycle>("triennial");
  const [searchParams] = useSearchParams();
  const paypalState = searchParams.get("paypal");

  const [tenant, setTenant] = useState<TenantProfile | null>(null);
  const [consent, setConsent] = useState<GrowMonthlyConsent | null>(null);
  const [open, setOpen] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [consentChecked, setConsentChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetchTenantProfile()
      .then(setTenant)
      .catch(() => setTenant(null));
  }, []);

  useEffect(() => {
    void fetchGrowMonthlyConsent(cycle)
      .then(setConsent)
      .catch(() => {
        /* Labels stay neutral until checkout; button click refetches. */
      });
  }, [cycle]);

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

  const checkoutModalTitle =
    cycle === "monthly"
      ? isLiveBilling
        ? "Langganan Grow bulanan (PayPal Live)"
        : "Langganan Grow bulanan (PayPal Sandbox)"
      : isLiveBilling
        ? "Bayaran Pelan Grow (PayPal Live)"
        : "Bayaran Pelan Grow (PayPal Sandbox)";

  const checkoutModalDescription =
    consent === null
      ? "Memuatkan…"
      : cycle === "monthly"
        ? isLiveBilling
          ? `${consent.amount} ${consent.currency} — langganan bulanan dicaj melalui PayPal.`
          : `${consent.amount} ${consent.currency} — harga ujian, bukan harga komersial.`
        : isLiveBilling
          ? `${consent.amount} ${consent.currency} — bayaran lumpsum melalui PayPal.`
          : `${consent.amount} ${consent.currency} — harga ujian lumpsum.`;

  const loadConsent = useCallback(async () => {
    setError(null);
    try {
      const data = await fetchGrowMonthlyConsent(cycle);
      setConsent(data);
      setConsentChecked(false);
      setOpen(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuatkan checkout.");
    }
  }, [cycle]);

  const confirmCheckout = async () => {
    if (!consentChecked || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await startGrowMonthlyCheckout(true, cycle, promoCode);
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

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[11px] tracking-[0.08em] text-[#52525B] uppercase">Pilih Kitaran Bil</p>
        <div
          role="group"
          aria-label="Tempoh bil"
          className="grid w-full grid-cols-2 gap-1 rounded-2xl border border-line bg-white p-1 sm:inline-flex sm:w-auto sm:items-center sm:rounded-full"
        >
          {BILLING_CYCLES.map((item) => {
            const active = cycle === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCycle(item.id)}
                aria-pressed={active}
                className={cx(
                  "cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors sm:rounded-full",
                  active ? "bg-[#051303] text-white" : "text-muted hover:text-[#051303]",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((plan) => {
          const nameLower = plan.name.toLowerCase();
          const isFreeCard = plan.id === "free" || nameLower.includes("starter");
          const isGrowCard = nameLower.includes("grow");
          const isProCard = nameLower.includes("pro");
          const isCurrentPlan =
            (isFreeCard && (tenant?.plan_code === "free" || !tenant?.plan_code)) ||
            (isGrowCard && tenant?.plan_code === "grow");

          const fixed = isGrowCard
            ? FIXED_LUMPSUM_PRICES.grow
            : isProCard
              ? FIXED_LUMPSUM_PRICES.pro
              : undefined;
          const activeCycle = BILLING_CYCLES.find((c) => c.id === cycle) ?? BILLING_CYCLES[3];
          let priceDisplay = plan.price.display;
          let priceNote = plan.price.note;

          if (isFreeCard) {
            priceDisplay = "RM0";
            priceNote = "Percuma selamanya untuk 1 laman web.";
          } else if (fixed) {
            if (activeCycle.months > 1) {
              const total = fixed[cycle];
              const perMonth = total / activeCycle.months;
              const save = Math.round(fixed.monthly * activeCycle.months - total);
              priceDisplay = `${formatRm(Math.round(perMonth * 100) / 100)}/bln*`;
              priceNote = `Bayaran sekali ${formatRm(total)} untuk ${activeCycle.months} bulan · Jimat ${formatRm(save)}`;
            } else {
              priceDisplay = `${formatRm(fixed.monthly)}/bln`;
              priceNote = `Fleksibel, batal bila-bila masa — atau jimat dengan pakej 3 tahun (${formatRm(fixed.triennial)}).`;
            }
          }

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
                {priceDisplay}
              </p>
              <p className="mt-2 flex-1 text-sm leading-6 text-muted">{priceNote}</p>
              <div className="mt-5 border-t border-line pt-4">
                {isFreeCard ? (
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
                ) : isProCard ? (
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    className="inline-flex min-h-10 w-full cursor-not-allowed items-center justify-center rounded-full border border-line bg-[#F3F4F3] px-4 py-2 text-xs font-medium text-muted"
                  >
                    Akan Datang
                  </button>
                ) : (
                  <p className="text-sm text-muted">Custom — hubungi jualan.</p>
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
            {cycle !== "monthly" ? (
              <div>
                <label htmlFor="checkout-promo" className="block text-xs font-medium text-ink">
                  Kod Promosi (Pilihan)
                </label>
                <input
                  id="checkout-promo"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  placeholder="cth. GOSME15"
                  className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 font-mono text-sm uppercase focus:border-gosme focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-muted">
                  Diskaun akan dikira automatik sebelum anda diarahkan ke PayPal.
                </p>
              </div>
            ) : null}
            <label className="flex cursor-pointer items-start gap-2.5 text-ink">
              <input
                type="checkbox"
                className="mt-1 size-4 accent-gosme"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
              />
              <span>
                {cycle === "monthly"
                  ? "Saya bersetuju dengan langganan berulang bulanan seperti diterangkan di atas."
                  : "Saya bersetuju dengan bayaran lumpsum seperti diterangkan di atas."}
              </span>
            </label>
            {error ? (
              <Alert tone="danger">
                {error}
              </Alert>
            ) : null}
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
