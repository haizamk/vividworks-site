import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Crown,
  ExternalLink,
  FileText,
  Gem,
  Headphones,
  Info,
  Layers,
  Mail,
  Minus,
  RefreshCw,
  Settings,
  Sprout,
  Star,
  Zap,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { Alert } from "../../components/ui/Alert.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Modal } from "../../components/ui/Modal.tsx";
import { useMarketingPricing } from "../../context/MarketingPricingContext.tsx";
import { pricingDisclaimer } from "../../data/pricing.ts";
import { site } from "../../data/site.ts";
import {
  capturePayPalOrder,
  fetchPlanConsent,
  fetchSuiteSlotConsent,
  startPlanCheckout,
  startSuiteSlotCheckout,
  type BillingPlanKey,
  type GrowMonthlyConsent,
  type SuiteSlotConsent,
} from "../../lib/billingApi.ts";
import { cx } from "../../lib/cx.ts";
import { fetchTenantProfile, type TenantProfile } from "../../lib/identityApi.ts";
import { fetchSuiteSlots, type SuiteSlotsSummary } from "../../lib/suiteSlotsApi.ts";
import { StudioShell } from "./Shell.tsx";

type BillingCycle = "monthly" | "yearly" | "biennial" | "triennial";

type PlanCodeKey = "starter" | "grow" | "pro" | "elite";

type BillingRecord = {
  id: string;
  date: string;
  reference: string;
  description: string;
  status: string;
  amount: string;
};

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

function normalizePlanKey(rawCode: string | null | undefined): PlanCodeKey {
  const code = (rawCode ?? "").trim().toLowerCase();
  if (code === "grow") return "grow";
  if (code === "pro" || code === "professional") return "pro";
  if (code === "elite" || code === "business") return "elite";
  return "starter";
}

function planDisplayMeta(key: PlanCodeKey): {
  label: string;
  isPaid: boolean;
  badgeText: string;
  cycleLabel: string;
  renewalLabel: string;
} {
  switch (key) {
    case "grow":
      return {
        label: "Grow",
        isPaid: true,
        badgeText: "Aktif",
        cycleLabel: "Bulanan",
        renewalLabel: "Mengikut rekod langganan",
      };
    case "pro":
      return {
        label: "GOSME Suite (Pro)",
        isPaid: true,
        badgeText: "Aktif",
        cycleLabel: "Mengikut rekod pelan",
        renewalLabel: "Mengikut rekod langganan",
      };
    case "elite":
      return {
        label: "Elite",
        isPaid: true,
        badgeText: "Aktif",
        cycleLabel: "Mengikut skop projek",
        renewalLabel: "Mengikut rekod langganan",
      };
    default:
      return {
        label: "Starter",
        isPaid: false,
        badgeText: "Percuma",
        cycleLabel: "Tiada caj berkala",
        renewalLabel: "Tiada tarikh tamat",
      };
  }
}

function renderPlanIcon(key: PlanCodeKey) {
  switch (key) {
    case "grow":
      return <Zap size={18} className="text-[#0B7A5C]" aria-hidden="true" />;
    case "pro":
      return <Star size={18} className="text-[#0B7A5C]" aria-hidden="true" />;
    case "elite":
      return <Gem size={18} className="text-[#0B7A5C]" aria-hidden="true" />;
    default:
      return <Sprout size={18} className="text-[#0B7A5C]" aria-hidden="true" />;
  }
}

function BillingLoadingSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Memuatkan maklumat pelan">
      <div className="flex items-start gap-4">
        <div className="hidden h-28 w-24 shrink-0 animate-pulse rounded-2xl bg-[#E5E3DC] sm:block" />
        <div className="flex-1 space-y-2.5">
          <div className="h-4 w-28 animate-pulse rounded bg-[#E5E3DC]" />
          <div className="h-7 w-36 animate-pulse rounded bg-[#E5E3DC]" />
          <div className="h-4 w-full max-w-sm animate-pulse rounded bg-[#E5E3DC]" />
          <div className="h-10 w-full animate-pulse rounded-xl bg-[#F3F2EC]" />
        </div>
      </div>
    </div>
  );
}

export function BillingPage() {
  const { plans } = useMarketingPricing();
  const [cycle, setCycle] = useState<BillingCycle>("triennial");
  const [searchParams] = useSearchParams();
  const paypalState = searchParams.get("paypal");
  const requestedPlan = (searchParams.get("plan") ?? "").trim().toLowerCase();
  const requestedAddon = (searchParams.get("addon") ?? "").trim().toLowerCase();
  const returnToken = searchParams.get("token");
  const returnSubscriptionId = searchParams.get("subscription_id");

  const [tenant, setTenant] = useState<TenantProfile | null>(null);
  const [tenantLoading, setTenantLoading] = useState(true);
  const [tenantError, setTenantError] = useState<string | null>(null);
  const [consent, setConsent] = useState<GrowMonthlyConsent | null>(null);
  const [checkoutPlan, setCheckoutPlan] = useState<BillingPlanKey>(requestedPlan === "pro" ? "pro" : "grow");
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [refreshingStatus, setRefreshingStatus] = useState(false);
  const [capturingOrder, setCapturingOrder] = useState(false);
  const [capturedOrderId, setCapturedOrderId] = useState<string | null>(null);

  // Suite Slot Add-on state
  const [suiteSlots, setSuiteSlots] = useState<SuiteSlotsSummary | null>(null);
  const [slotCycle, setSlotCycle] = useState<"monthly" | "yearly">("yearly");
  const [slotQty, setSlotQty] = useState<number>(1);
  const [slotModalOpen, setSlotModalOpen] = useState(false);
  const [slotConsent, setSlotConsent] = useState<SuiteSlotConsent | null>(null);
  const [slotConsentChecked, setSlotConsentChecked] = useState(false);
  const [slotBusy, setSlotBusy] = useState(false);
  const [slotError, setSlotError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [consentChecked, setConsentChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Invoice / payment history endpoint is not yet exposed by Laravel API.
  // Keep empty and honest — never fabricate customer transactions.
  const billingRecords: readonly BillingRecord[] = [];

  const loadTenant = useCallback(async () => {
    setTenantLoading(true);
    setTenantError(null);
    try {
      const profile = await fetchTenantProfile();
      setTenant(profile);
    } catch (e) {
      setTenant(null);
      setTenantError(
        e instanceof Error
          ? e.message
          : "Gagal memuatkan maklumat pelan dan langganan buat masa ini.",
      );
    } finally {
      setTenantLoading(false);
    }
  }, []);

  const loadSuiteSlots = useCallback(async () => {
    try {
      const data = await fetchSuiteSlots();
      setSuiteSlots(data);
    } catch {
      /* keep non-blocking if not allowed or network error */
    }
  }, []);

  useEffect(() => {
    void loadTenant();
    void loadSuiteSlots();
  }, [loadTenant, loadSuiteSlots]);

  useEffect(() => {
    if (requestedAddon === "suite-slot" && typeof document !== "undefined") {
      window.setTimeout(() => {
        document.getElementById("addon-slot-suite")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 250);
    }
  }, [requestedAddon]);

  useEffect(() => {
    const defaultPlan: BillingPlanKey = requestedPlan === "pro" ? "pro" : "grow";
    void fetchPlanConsent(defaultPlan, cycle)
      .then(setConsent)
      .catch(() => {
        /* Labels stay neutral until checkout; button click refetches. */
      });
  }, [cycle, requestedPlan]);

  // PayPal Orders v2 return (lumpsum 1y/2y/3y): has `token` and NO `subscription_id`.
  useEffect(() => {
    if (
      paypalState !== "return" ||
      !returnToken ||
      returnSubscriptionId ||
      capturedOrderId === returnToken
    ) {
      return;
    }

    setCapturedOrderId(returnToken);
    setCapturingOrder(true);
    setError(null);
    void capturePayPalOrder(returnToken)
      .then((res) => {
        if (res.kind === "suite_slot_addon") {
          setStatusNotice(
            `Pembayaran PayPal disahkan! +${res.quantity ?? 1} Slot Sistem Aktif GOSME Suite kini aktif.`,
          );
          if (res.suite_slots) {
            setSuiteSlots(res.suite_slots);
          } else {
            void loadSuiteSlots();
          }
          return;
        }
        const planLabel = res.plan_code === "pro" ? "GOSME Suite (Pro)" : "Grow";
        setStatusNotice(`Pembayaran PayPal disahkan! Pelan ${planLabel} anda kini aktif.`);
        void loadTenant();
        void loadSuiteSlots();
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : "Gagal mengesahkan pembayaran PayPal.");
      })
      .finally(() => {
        setCapturingOrder(false);
      });
  }, [capturedOrderId, loadTenant, paypalState, returnSubscriptionId, returnToken]);

  const refreshBillingState = useCallback(
    async (opts?: { scrollToHistory?: boolean; announce?: boolean }) => {
      setRefreshingStatus(true);
      setStatusNotice(null);
      try {
        await Promise.all([
          loadTenant(),
          fetchPlanConsent(checkoutPlan, cycle)
            .then(setConsent)
            .catch(() => null),
        ]);
        if (opts?.announce) {
          setStatusNotice(
            "Status langganan semasa telah disemak semula. Rekod invois terperinci belum tersedia daripada pelayan.",
          );
        }
        if (opts?.scrollToHistory && typeof document !== "undefined") {
          document.getElementById("sejarah-bil")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      } finally {
        setRefreshingStatus(false);
      }
    },
    [checkoutPlan, cycle, loadTenant],
  );

  const isLiveBilling = consent?.sandbox_test_only === false;
  const activePlanKey = normalizePlanKey(tenant?.plan_code);
  const activePlanMeta = planDisplayMeta(activePlanKey);
  const isProOrHigher = activePlanKey === "pro" || activePlanKey === "elite";
  const checkoutPlanLabel = checkoutPlan === "pro" ? "GOSME Suite (Pro)" : "Grow";

  const planSummary = useMemo(() => {
    if (activePlanKey === "grow") {
      return isLiveBilling
        ? "Langganan Grow aktif melalui PayPal. Naik taraf ke GOSME Suite (Pro) tersedia bila-bila masa."
        : consent !== null
          ? "Langganan Grow aktif (sandbox) melalui PayPal."
          : "Langganan Grow aktif mengikut rekod akaun anda.";
    }
    if (activePlanKey === "pro") {
      return "Akses penuh GOSME Suite (Pro) aktif! Semua modul perniagaan siap guna kini dibuka di Studio.";
    }
    if (activePlanKey === "elite") {
      return "Pelan Elite aktif mengikut skop projek yang dipersetujui bersama pasukan VividWorks.";
    }
    if (consent && isLiveBilling) {
      return `Pelan Starter (Percuma) — naik taraf ke Grow atau GOSME Suite (Pro) tersedia melalui PayPal Live.`;
    }
    if (consent && !isLiveBilling) {
      return `Pelan Starter (Percuma) — naik taraf ke Grow atau GOSME Suite (Pro) tersedia melalui PayPal Sandbox.`;
    }
    return "Pelan Starter (Percuma) — naik taraf ke Grow atau GOSME Suite tersedia melalui PayPal selepas onboarding siap.";
  }, [activePlanKey, consent, isLiveBilling]);

  const upgradeButtonLabel = useMemo(() => {
    if (consent === null) {
      return "Naik taraf Grow";
    }
    return isLiveBilling ? "Naik taraf Grow" : "Naik taraf Grow (sandbox)";
  }, [consent, isLiveBilling]);

  const checkoutModalTitle =
    cycle === "monthly"
      ? isLiveBilling
        ? `Langganan ${checkoutPlanLabel} bulanan (PayPal Live)`
        : `Langganan ${checkoutPlanLabel} bulanan (PayPal Sandbox)`
      : isLiveBilling
        ? `Bayaran ${checkoutPlanLabel} (PayPal Live)`
        : `Bayaran ${checkoutPlanLabel} (PayPal Sandbox)`;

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

  const loadConsent = useCallback(async (planCode: BillingPlanKey) => {
    setError(null);
    setCheckoutPlan(planCode);
    try {
      const data = await fetchPlanConsent(planCode, cycle);
      setConsent(data);
      setPromoCode("");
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
      const result = await startPlanCheckout(checkoutPlan, true, cycle, promoCode);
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

  const openSlotAddonCheckout = async () => {
    setSlotError(null);
    setSlotConsentChecked(false);
    try {
      const data = await fetchSuiteSlotConsent(slotCycle, slotQty);
      setSlotConsent(data);
      setSlotModalOpen(true);
    } catch (e) {
      setSlotError(e instanceof Error ? e.message : "Gagal memuatkan butiran add-on.");
    }
  };

  const confirmSlotAddonCheckout = async () => {
    if (!slotConsentChecked || slotBusy) return;
    setSlotBusy(true);
    setSlotError(null);
    try {
      const result = await startSuiteSlotCheckout(slotCycle, slotQty, true);
      if (result.approve_url) {
        window.location.assign(result.approve_url);
        return;
      }
      setSlotError("PayPal tidak mengembalikan pautan kelulusan untuk add-on ini.");
    } catch (e) {
      setSlotError(e instanceof Error ? e.message : "Checkout add-on gagal.");
    } finally {
      setSlotBusy(false);
    }
  };

  function scrollToPlans() {
    if (typeof document !== "undefined") {
      document.getElementById("pilihan-pelan")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <StudioShell title="Langganan & Bil" hidePageTitle>
      <div className="space-y-6">
        {/* Page Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#111827] sm:text-[1.75rem]">
            Langganan &amp; Bil
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Urus pelan, pembayaran dan rekod bil anda.
          </p>
          <div className="mt-3 h-1 w-10 rounded-full bg-[#0B7A5C]" />
        </div>

        {/* PayPal Return / Cancel & Error Alerts */}
        {capturingOrder ? (
          <Alert tone="info" title="Mengesahkan pembayaran PayPal…">
            Sila tunggu sebentar sementara kami mengaktifkan pelan anda.
          </Alert>
        ) : null}

        {paypalState === "return" && !capturingOrder && (!returnToken || returnSubscriptionId) ? (
          <Alert tone="warning" title="Kelulusan PayPal diterima">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm leading-6">
                Pelan anda akan diaktifkan selepas pengesahan server — muat semula halaman ini sebentar lagi.
              </p>
              <button
                type="button"
                disabled={refreshingStatus}
                onClick={() => void refreshBillingState({ announce: true })}
                className="inline-flex min-h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw size={13} className={refreshingStatus ? "animate-spin" : ""} aria-hidden="true" />
                Muat Semula Status
              </button>
            </div>
          </Alert>
        ) : null}

        {/* Direct GOSME Suite Upgrade Spotlight when arriving with ?plan=pro */}
        {requestedPlan === "pro" && !tenantLoading && !isProOrHigher ? (
          <section
            aria-label="Naik taraf GOSME Suite"
            className="flex flex-col gap-4 rounded-2xl border border-emerald-400/40 bg-gradient-to-r from-[#06152b] via-[#0b3d33] to-[#0f6b54] p-5 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold tracking-[0.12em] text-amber-200 uppercase">
                ★ Access Ke GOSME SUITE
              </p>
              <h2 className="mt-1 text-lg font-extrabold tracking-tight sm:text-xl">
                Aktifkan GOSME Suite (Pro) — 5 Modul Perniagaan Siap Guna
              </h2>
              <p className="mt-1 text-xs leading-5 text-emerald-100/90">
                Kedai Moden, Sajian Moden, StayLoka, ServisLoka &amp; AutoPro Garage lengkap dengan
                backend Laravel + PostgreSQL 18 dan 0% caj transaksi GOSME.
              </p>
            </div>
            <button
              type="button"
              disabled={!tenant?.onboarded}
              onClick={() => void loadConsent("pro")}
              className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 px-5 py-2.5 text-xs font-extrabold text-[#04231b] shadow-sm transition hover:from-emerald-300 hover:to-teal-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Crown size={15} aria-hidden="true" />
              <span>Bayar GOSME Suite via PayPal</span>
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </section>
        ) : null}

        {paypalState === "cancel" ? (
          <Alert tone="info">
            Checkout PayPal dibatalkan. Tiada caj dibuat.
          </Alert>
        ) : null}

        {error ? (
          <Alert tone="danger">
            {error}
          </Alert>
        ) : null}

        {statusNotice ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-2xl border border-[#D4ECDF] bg-[#EDF7F2] px-4 py-3 text-xs leading-5 text-[#0F3F30]"
          >
            <Info size={15} className="mt-0.5 shrink-0 text-[#0B7A5C]" aria-hidden="true" />
            <p>{statusNotice}</p>
          </div>
        ) : null}

        {/* Top Summary Row: Pelan Semasa / Kaedah Pembayaran / Bantuan bil */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Pelan Semasa */}
          <section
            aria-labelledby="pelan-semasa-title"
            className="rounded-2xl border border-[#E5E3DC] bg-white p-5 shadow-xs lg:col-span-6"
          >
            {tenantLoading ? (
              <BillingLoadingSkeleton />
            ) : tenantError ? (
              <div className="flex flex-col items-start gap-3">
                <div className="flex items-center gap-3">
                  <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-red-50 text-red-600">
                    <AlertCircle size={20} aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[#6B7280]">Pelan Semasa</p>
                    <h2 id="pelan-semasa-title" className="text-lg font-bold text-[#111827]">
                      Tidak dapat dimuatkan
                    </h2>
                  </div>
                </div>
                <p className="text-xs leading-5 text-[#6B7280]">{tenantError}</p>
                <button
                  type="button"
                  onClick={() => void loadTenant()}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0]"
                >
                  <RefreshCw size={13} aria-hidden="true" />
                  Cuba Semula
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-stretch">
                <div className="flex h-20 w-full shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0B7A5C] via-[#09644B] to-[#064E3B] text-amber-300 shadow-xs sm:h-auto sm:w-24">
                  <Crown size={36} aria-hidden="true" />
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#4B5563]">Pelan Semasa</p>
                      {consent !== null ? (
                        <span
                          className={cx(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                            isLiveBilling
                              ? "border border-[#D4ECDF] bg-[#EDF7F2] text-[#0B7A5C]"
                              : "border border-amber-200 bg-amber-50 text-amber-800",
                          )}
                        >
                          {isLiveBilling ? "PayPal Live" : "PayPal Sandbox"}
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-2.5">
                      <h2
                        id="pelan-semasa-title"
                        className="text-2xl font-bold tracking-tight text-[#0B7A5C]"
                      >
                        {activePlanMeta.label}
                      </h2>
                      <span
                        className={cx(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          activePlanMeta.isPaid
                            ? "bg-[#0B7A5C] text-white"
                            : "border border-[#D4ECDF] bg-[#EDF7F2] text-[#0B7A5C]",
                        )}
                      >
                        {activePlanMeta.isPaid ? (
                          <CheckCircle2 size={11} aria-hidden="true" />
                        ) : null}
                        {activePlanMeta.badgeText}
                      </span>
                    </div>

                    <p className="mt-1.5 text-xs leading-5 text-[#6B7280]">{planSummary}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E3DC] pt-3">
                    <div className="flex flex-wrap items-center gap-4 text-[11px]">
                      <div className="flex items-start gap-1.5">
                        <CalendarClock size={14} className="mt-0.5 shrink-0 text-[#6B7280]" aria-hidden="true" />
                        <div>
                          <p className="text-[#6B7280]">Kitaran bil</p>
                          <p className="font-semibold text-[#111827]">{activePlanMeta.cycleLabel}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <CalendarClock size={14} className="mt-0.5 shrink-0 text-[#6B7280]" aria-hidden="true" />
                        <div>
                          <p className="text-[#6B7280]">Tarikh pembaharuan</p>
                          <p className="font-semibold text-[#111827]">{activePlanMeta.renewalLabel}</p>
                        </div>
                      </div>
                    </div>

                    {activePlanKey === "pro" ? (
                      <Link
                        to="/studio/modul"
                        className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#0B7A5C] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#09644B]"
                      >
                        <Crown size={13} aria-hidden="true" />
                        Buka Modul GOSME Suite
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={scrollToPlans}
                        className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#D4ECDF] bg-[#EDF7F2]/60 px-3.5 py-1.5 text-xs font-semibold text-[#0F3F30] transition-colors hover:bg-[#EDF7F2]"
                      >
                        <Settings size={13} className="text-[#0B7A5C]" aria-hidden="true" />
                        Urus langganan
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Kaedah Pembayaran */}
          <section
            aria-labelledby="kaedah-pembayaran-title"
            className="flex flex-col justify-between rounded-2xl border border-[#E5E3DC] bg-white p-5 shadow-xs lg:col-span-3"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#EDF7F2] text-[#0B7A5C]">
                  <CreditCard size={16} aria-hidden="true" />
                </span>
                <h2 id="kaedah-pembayaran-title" className="text-sm font-bold text-[#111827]">
                  Kaedah Pembayaran
                </h2>
              </div>

              <div className="mt-4 rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] px-4 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-extrabold tracking-tight">
                    <span className="text-[#003087]">Pay</span>
                    <span className="text-[#0079C1]">Pal</span>
                  </span>
                  {consent !== null ? (
                    <span
                      className={cx(
                        "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        isLiveBilling
                          ? "bg-[#EDF7F2] text-[#0B7A5C]"
                          : "bg-amber-100 text-amber-800",
                      )}
                    >
                      {isLiveBilling ? "Live" : "Sandbox"}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs leading-5 text-[#4B5563]">
                  {activePlanMeta.isPaid
                    ? "Akaun PayPal berdaftar"
                    : "Tersedia untuk naik taraf pelan"}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={refreshingStatus}
              onClick={() => void refreshBillingState({ scrollToHistory: true, announce: true })}
              className="mt-4 inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ExternalLink size={13} className="text-[#0B7A5C]" aria-hidden="true" />
              {refreshingStatus ? "Menyemak…" : "Lihat status pembayaran"}
            </button>
          </section>

          {/* Bantuan bil */}
          <section
            aria-labelledby="bantuan-bil-title"
            className="flex flex-col justify-between rounded-2xl border border-[#D4ECDF] bg-[#EDF7F2]/75 p-5 shadow-xs lg:col-span-3"
          >
            <div>
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-[#0B7A5C] shadow-xs">
                  <Headphones size={16} aria-hidden="true" />
                </span>
                <h2 id="bantuan-bil-title" className="text-sm font-bold text-[#111827]">
                  Bantuan bil
                </h2>
              </div>
              <p className="mt-2.5 text-xs leading-5 text-[#2F5F4F]">
                Perlukan bantuan berkaitan langganan, pembayaran atau invois?
              </p>
            </div>

            <div className="mt-4 space-y-2">
              <Link
                to="/faq"
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#D4ECDF] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F9F8F5]"
              >
                <BookOpen size={14} className="text-[#0B7A5C]" aria-hidden="true" />
                Pusat Bantuan
              </Link>
              <Link
                to="/studio/tiket"
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0B7A5C] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B]"
              >
                <Mail size={14} aria-hidden="true" />
                Hantar Tiket
              </Link>
            </div>
          </section>
        </div>

        {/* Pilihan Pelan */}
        <section id="pilihan-pelan" aria-labelledby="pilihan-pelan-title" className="space-y-4 scroll-mt-20">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-[#EDF7F2] text-[#0B7A5C]">
                <Layers size={16} aria-hidden="true" />
              </span>
              <div>
                <h2 id="pilihan-pelan-title" className="text-base font-bold text-[#111827]">
                  Pilihan Pelan
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Pilih pelan yang sesuai dengan keperluan perniagaan anda.
                </p>
              </div>
            </div>

            <div
              role="group"
              aria-label="Tempoh bil"
              className="grid w-full grid-cols-2 gap-1 rounded-xl border border-[#E5E3DC] bg-white p-1 sm:inline-flex sm:w-auto sm:items-center"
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
                      "min-h-8 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                      active
                        ? "bg-[#0B7A5C] text-white"
                        : "text-[#4B5563] hover:bg-[#F5F4F0] hover:text-[#111827]",
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {plans.map((plan) => {
              const nameLower = plan.name.toLowerCase();
              const isFreeCard = plan.id === "free" || nameLower.includes("starter");
              const isGrowCard = nameLower.includes("grow");
              const isProCard = nameLower.includes("pro");
              const cardKey: PlanCodeKey = isFreeCard
                ? "starter"
                : isGrowCard
                  ? "grow"
                  : isProCard
                    ? "pro"
                    : "elite";
              const isCurrentPlan = !tenantLoading && !tenantError && activePlanKey === cardKey;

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

              const quotaList = plan.quotas && plan.quotas.length > 0 ? plan.quotas : [];

              return (
                <article
                  key={plan.id}
                  className={cx(
                    "flex h-full flex-col rounded-2xl border bg-white p-5 shadow-xs transition-colors",
                    isCurrentPlan || (isProCard && requestedPlan === "pro" && !isProOrHigher)
                      ? "border-[#0B7A5C] ring-2 ring-[#0B7A5C]/30"
                      : isProCard
                        ? "border-amber-300/80"
                        : isGrowCard
                          ? "border-[#CBE7D9]"
                          : "border-[#E5E3DC] hover:border-[#0B7A5C]/40",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#EDF7F2]">
                        {renderPlanIcon(cardKey)}
                      </span>
                      <h3 className="text-base font-bold text-[#111827]">
                        {isProCard ? "GOSME Suite (Pro)" : plan.name}
                      </h3>
                    </div>
                    {isCurrentPlan ? (
                      <span className="shrink-0 rounded-full bg-[#0B7A5C] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                        Pelan semasa
                      </span>
                    ) : isProCard ? (
                      <span className="shrink-0 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                        GOSME Suite
                      </span>
                    ) : isGrowCard ? (
                      <span className="shrink-0 rounded-full bg-[#EDF7F2] px-2.5 py-0.5 text-[10px] font-semibold text-[#0B7A5C]">
                        Disyorkan
                      </span>
                    ) : null}
                  </div>

                  {isProCard ? (
                    <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[#D4ECDF] bg-[#EDF7F2] px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-[#0B5542] uppercase">
                      <Crown size={11} className="text-amber-600" aria-hidden="true" />
                      Access Ke GOSME SUITE
                    </p>
                  ) : null}

                  <p className="mt-2 text-xs leading-5 text-[#6B7280]">{plan.summary}</p>

                  <div className="mt-4">
                    <p className="vw-tabular-nums text-2xl font-extrabold tracking-tight text-[#111827]">
                      {priceDisplay}
                    </p>
                    <p className="mt-1 text-[11px] leading-4.5 text-[#6B7280]">{priceNote}</p>
                  </div>

                  {quotaList.length > 0 ? (
                    <ul className="mt-4 flex-1 space-y-2 border-t border-[#E5E3DC] pt-3.5 text-xs text-[#374151]">
                      {quotaList.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <Check size={14} className="mt-0.5 shrink-0 text-[#0B7A5C]" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                      {(plan.excluded ?? []).map((item) => (
                        <li key={item} className="flex items-start gap-2 text-[#6B7280]">
                          <Minus size={14} className="mt-0.5 shrink-0 text-[#9CA3AF]" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="flex-1" />
                  )}

                  <div className="mt-5 pt-2">
                    {isFreeCard ? (
                      <div
                        className={cx(
                          "inline-flex min-h-10 w-full items-center justify-center rounded-xl border px-3.5 py-2 text-xs font-semibold",
                          isCurrentPlan
                            ? "border-[#D4ECDF] bg-[#EDF7F2] text-[#0F3F30]"
                            : "border-[#E5E3DC] bg-[#F9F8F5] text-[#6B7280]",
                        )}
                      >
                        {isCurrentPlan ? "Pelan semasa" : "Pelan asas"}
                      </div>
                    ) : isGrowCard ? (
                      isCurrentPlan ? (
                        <div className="inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-[#D4ECDF] bg-[#EDF7F2] px-3.5 py-2 text-xs font-semibold text-[#0F3F30]">
                          Pelan semasa
                        </div>
                      ) : isProOrHigher ? (
                        <div className="inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] px-3.5 py-2 text-xs font-semibold text-[#6B7280]">
                          Termasuk dalam pelan anda
                        </div>
                      ) : (
                        <div>
                          <button
                            type="button"
                            disabled={!tenant?.onboarded}
                            onClick={() => void loadConsent("grow")}
                            className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#0B7A5C] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <span>{upgradeButtonLabel}</span>
                            <ChevronRight size={14} aria-hidden="true" />
                          </button>
                          {!tenantLoading && !tenant?.onboarded ? (
                            <p className="mt-1.5 text-center text-[11px] text-[#6B7280]">
                              Lengkapkan onboarding untuk naik taraf.
                            </p>
                          ) : null}
                        </div>
                      )
                    ) : isProCard ? (
                      isCurrentPlan ? (
                        <div className="inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-[#D4ECDF] bg-[#EDF7F2] px-3.5 py-2 text-xs font-semibold text-[#0F3F30]">
                          Pelan semasa
                        </div>
                      ) : activePlanKey === "elite" ? (
                        <div className="inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] px-3.5 py-2 text-xs font-semibold text-[#6B7280]">
                          Termasuk dalam Elite
                        </div>
                      ) : (
                        <div>
                          <button
                            type="button"
                            disabled={!tenant?.onboarded}
                            onClick={() => void loadConsent("pro")}
                            className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#06152b] to-[#0B7A5C] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Crown size={14} className="text-amber-300" aria-hidden="true" />
                            <span>Langgan GOSME Suite (PayPal)</span>
                            <ChevronRight size={14} aria-hidden="true" />
                          </button>
                          {!tenantLoading && !tenant?.onboarded ? (
                            <p className="mt-1.5 text-center text-[11px] text-[#6B7280]">
                              Lengkapkan onboarding untuk naik taraf.
                            </p>
                          ) : null}
                        </div>
                      )
                    ) : isCurrentPlan ? (
                      <div className="inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-[#D4ECDF] bg-[#EDF7F2] px-3.5 py-2 text-xs font-semibold text-[#0F3F30]">
                        Pelan semasa
                      </div>
                    ) : (
                      <Link
                        to="/contact"
                        className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0]"
                      >
                        <span>Hubungi Jualan</span>
                        <ChevronRight size={14} className="text-[#0B7A5C]" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 pt-1 text-xs leading-5 text-[#6B7280] sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-3xl">{pricingDisclaimer}</p>
            <a
              href={`${site.marketingUrl}/bandingkan-pelan`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#0B7A5C] underline-offset-4 hover:underline"
            >
              Bandingkan semua pelan
              <ExternalLink size={12} aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* Add-on Slot Sistem Aktif (GOSME Suite) */}
        <section
          id="addon-slot-suite"
          aria-labelledby="addon-slot-suite-title"
          className={cx(
            "scroll-mt-20 rounded-2xl border bg-white p-5 shadow-xs sm:p-6",
            requestedAddon === "suite-slot"
              ? "border-[#0B7A5C] ring-2 ring-[#0B7A5C]/30"
              : "border-[#D4ECDF]",
          )}
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#EDF7F2] text-[#0B7A5C]">
                  <Layers size={16} aria-hidden="true" />
                </span>
                <h2 id="addon-slot-suite-title" className="text-base font-bold text-[#111827]">
                  Add-on Slot Sistem Aktif (GOSME Suite)
                </h2>
                <span className="rounded-full bg-[#EDF7F2] px-2.5 py-0.5 text-[10px] font-extrabold text-[#0B7A5C] uppercase">
                  Jimat 31% Tahunan
                </span>
              </div>
              <p className="max-w-2xl text-xs leading-5 text-[#6B7280]">
                Pelan <strong>GOSME Suite (Pro)</strong> termasuk{" "}
                <strong>1 Slot Sistem Aktif</strong> + <strong>10 laman web builder</strong>. Perlukan
                lebih daripada satu sistem perniagaan (Kedai Moden, Sajian Moden, StayLoka,
                ServisLoka atau AutoPro Garage) berjalan serentak? Tambah slot di sini tanpa mengubah
                langganan utama anda. Kuota 100 gambar AI &amp; 10 GB storan dikongsi satu akaun.
              </p>

              {suiteSlots && suiteSlots.allowed ? (
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                  <span className="rounded-lg border border-[#D4ECDF] bg-[#EDF7F2] px-3 py-1 font-bold text-[#0F3F30]">
                    Digunakan: {suiteSlots.used_slots} / {suiteSlots.total_slots} Slot Sistem Aktif
                  </span>
                  <span className="text-[#4B5563]">
                    ({suiteSlots.included_slots} termasuk pelan
                    {suiteSlots.addon_slots > 0 ? ` + ${suiteSlots.addon_slots} add-on` : ""})
                  </span>
                </div>
              ) : null}

              {suiteSlots && suiteSlots.addons.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {suiteSlots.addons.map((addon) => (
                    <span
                      key={addon.id}
                      className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 py-1 text-[11px] font-medium text-[#374151]"
                    >
                      +{addon.quantity} slot · {addon.billing_cycle === "yearly" ? "Tahunan" : addon.billing_cycle === "monthly" ? "Bulanan" : "Manual"} · RM{Number(addon.amount_myr).toFixed(2)}
                      {addon.expires_at ? ` · Tamat ${new Date(addon.expires_at).toLocaleDateString("ms-MY")}` : " · Berulang"}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="w-full shrink-0 rounded-2xl border border-[#E5E3DC] bg-[#F9FAFB] p-4 lg:w-80">
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="Pilih kitaran add-on slot">
                <button
                  type="button"
                  onClick={() => setSlotCycle("monthly")}
                  className={cx(
                    "cursor-pointer rounded-xl border px-3 py-2 text-left text-xs transition",
                    slotCycle === "monthly"
                      ? "border-[#0B7A5C] bg-[#EDF7F2] text-[#0F3F30]"
                      : "border-[#E5E7EB] bg-white text-[#4B5563]",
                  )}
                >
                  <span className="block font-bold">Bulanan</span>
                  <span className="block text-[11px]">RM29 / slot / bln</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSlotCycle("yearly")}
                  className={cx(
                    "cursor-pointer rounded-xl border px-3 py-2 text-left text-xs transition",
                    slotCycle === "yearly"
                      ? "border-[#0B7A5C] bg-[#EDF7F2] text-[#0F3F30]"
                      : "border-[#E5E7EB] bg-white text-[#4B5563]",
                  )}
                >
                  <span className="block font-bold">Tahunan ★</span>
                  <span className="block text-[11px]">RM240 / slot / thn</span>
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                <label htmlFor="suite-slot-qty" className="font-semibold text-[#374151]">
                  Bilangan slot
                </label>
                <select
                  id="suite-slot-qty"
                  value={slotQty}
                  onChange={(e) => setSlotQty(Number(e.target.value))}
                  className="h-9 rounded-lg border border-[#D1D5DB] bg-white px-2.5 font-semibold text-[#111827]"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      +{n} Slot Sistem Aktif
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-3 flex items-baseline justify-between border-t border-[#E5E7EB] pt-3">
                <span className="text-xs text-[#6B7280]">Jumlah</span>
                <strong className="text-lg font-extrabold text-[#111827]">
                  RM{((slotCycle === "yearly" ? 240 : 29) * slotQty).toFixed(2)}
                  <span className="text-[11px] font-medium text-[#6B7280]">
                    {slotCycle === "yearly" ? " /tahun" : " /bulan"}
                  </span>
                </strong>
              </div>

              {slotError ? (
                <p role="alert" className="mt-2 text-[11px] font-medium text-red-600">
                  {slotError}
                </p>
              ) : null}

              {isProOrHigher ? (
                <button
                  type="button"
                  onClick={() => void openSlotAddonCheckout()}
                  className="mt-3 inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#0F6B54] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#095640]"
                >
                  Tambah Slot via PayPal
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              ) : (
                <div className="mt-3 space-y-1.5">
                  <button
                    type="button"
                    disabled={!tenant?.onboarded}
                    onClick={() => void loadConsent("pro")}
                    className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#06152b] px-4 py-2 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-50"
                  >
                    <Crown size={13} className="text-amber-300" aria-hidden="true" />
                    Langgan GOSME Suite (Pro) Dahulu
                  </button>
                  <p className="text-center text-[10px] text-[#6B7280]">
                    Add-on tersedia untuk pelanggan Pelan Pro &amp; Elite.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Sejarah Bil & Pembayaran */}
        <section
          id="sejarah-bil"
          aria-labelledby="sejarah-bil-title"
          className="scroll-mt-20 rounded-2xl border border-[#E5E3DC] bg-white p-5 shadow-xs sm:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-[#EDF7F2] text-[#0B7A5C]">
                <FileText size={16} aria-hidden="true" />
              </span>
              <div>
                <h2 id="sejarah-bil-title" className="text-base font-bold text-[#111827]">
                  Sejarah Bil &amp; Pembayaran
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Rekod invois, pembayaran dan status langganan anda.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={refreshingStatus}
              onClick={() => void refreshBillingState({ announce: true })}
              className="inline-flex min-h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw size={13} className={refreshingStatus ? "animate-spin" : ""} aria-hidden="true" />
              Muat Semula
            </button>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby="sejarah-bil-title"
            className="mt-4 overflow-x-auto rounded-xl border border-[#E5E3DC]"
          >
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead className="bg-[#EDF7F2] text-[#0F3F30]">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Tarikh</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Rujukan</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Perkara</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {tenantLoading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8">
                      <div className="mx-auto max-w-md space-y-2" aria-busy="true">
                        <div className="h-4 animate-pulse rounded bg-[#E5E3DC]" />
                        <div className="h-4 w-3/4 animate-pulse rounded bg-[#F3F2EC]" />
                      </div>
                    </td>
                  </tr>
                ) : tenantError ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center">
                      <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
                        <AlertCircle size={18} aria-hidden="true" />
                      </div>
                      <p className="mt-3 text-xs font-semibold text-[#111827]">
                        Ralat memuatkan status bil
                      </p>
                      <p className="mx-auto mt-1 max-w-md text-xs text-[#6B7280]">
                        {tenantError}
                      </p>
                      <button
                        type="button"
                        onClick={() => void loadTenant()}
                        className="mt-3 inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#111827] hover:bg-[#F5F4F0]"
                      >
                        <RefreshCw size={13} aria-hidden="true" />
                        Cuba Semula
                      </button>
                    </td>
                  </tr>
                ) : billingRecords.length > 0 ? (
                  billingRecords.map((row) => (
                    <tr key={row.id} className="border-t border-[#E5E3DC] bg-white text-[#374151]">
                      <td className="px-4 py-3 whitespace-nowrap">{row.date}</td>
                      <td className="px-4 py-3 font-mono text-[11px]">{row.reference}</td>
                      <td className="px-4 py-3">{row.description}</td>
                      <td className="px-4 py-3">{row.status}</td>
                      <td className="vw-tabular-nums px-4 py-3 text-right font-semibold text-[#111827]">
                        {row.amount}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center">
                      <div className="mx-auto flex size-12 items-center justify-center rounded-2xl border border-[#D4ECDF] bg-[#EDF7F2] text-[#0B7A5C]">
                        <FileText size={22} aria-hidden="true" />
                      </div>
                      <p className="mt-3 text-sm font-semibold text-[#111827]">
                        Rekod bil akan dipaparkan di sini apabila tersedia.
                      </p>
                      <p className="mx-auto mt-1 max-w-md text-xs text-[#6B7280]">
                        Data sejarah invois belum tersedia daripada pelayan buat masa ini.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#D4ECDF] bg-[#EDF7F2]/60 px-4 py-3 text-xs leading-5 text-[#0F3F30]">
            <Info size={15} className="mt-0.5 shrink-0 text-[#0B7A5C]" aria-hidden="true" />
            <p>
              Status langganan akan dikemas kini selepas pengesahan daripada penyedia pembayaran (contoh: PayPal), bukan semata-mata selepas anda kembali dari halaman pembayaran.
            </p>
          </div>
        </section>
      </div>

      {/* PayPal Checkout Confirmation Modal (Preserved) */}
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

      {/* Suite Slot Add-on PayPal Checkout Modal */}
      <Modal
        open={slotModalOpen}
        size="md"
        title={
          slotConsent?.billing_cycle === "monthly"
            ? "Add-on Slot Sistem Aktif — Bulanan (PayPal)"
            : "Add-on Slot Sistem Aktif — Tahunan (PayPal)"
        }
        description={
          slotConsent
            ? `RM${slotConsent.amount} (${slotConsent.currency}) untuk +${slotConsent.quantity} Slot Sistem Aktif GOSME Suite.`
            : "Memuatkan…"
        }
        onClose={() => !slotBusy && setSlotModalOpen(false)}
      >
        {slotConsent ? (
          <div className="space-y-4 text-left text-sm leading-6 text-muted">
            <p className="rounded-xl border border-line bg-surface p-4 whitespace-pre-wrap text-ink">
              {slotConsent.consent_text}
            </p>
            <label className="flex cursor-pointer items-start gap-2.5 text-ink">
              <input
                type="checkbox"
                className="mt-1 size-4 accent-gosme"
                checked={slotConsentChecked}
                onChange={(e) => setSlotConsentChecked(e.target.checked)}
              />
              <span>
                {slotConsent.billing_cycle === "monthly"
                  ? "Saya bersetuju dengan langganan add-on bulanan Slot Sistem Aktif melalui PayPal."
                  : "Saya bersetuju dengan bayaran lumpsum tahunan add-on Slot Sistem Aktif melalui PayPal."}
              </span>
            </label>
            {slotError ? <Alert tone="danger">{slotError}</Alert> : null}
            <div className="flex flex-wrap gap-2 pt-2">
              <Button
                variant="gosme"
                loading={slotBusy}
                disabled={!slotConsentChecked || slotBusy}
                onClick={() => void confirmSlotAddonCheckout()}
              >
                {slotBusy ? "Menghubungkan PayPal…" : "Teruskan ke PayPal"}
              </Button>
              <Button variant="gosmeGhost" disabled={slotBusy} onClick={() => setSlotModalOpen(false)}>
                Batal
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </StudioShell>
  );
}
