import { useId, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Database, Minus, ShieldCheck, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Seo } from "../components/seo/Seo.tsx";
import { useMarketingPricing } from "../context/MarketingPricingContext.tsx";
import { BILLING_CYCLES, formatRinggit, planPrice, type BillingCycle } from "../data/billingCycles.ts";
import { planComparisonGroups, pricingDisclaimer, type PricingPlan } from "../data/pricing.ts";
import { site } from "../data/site.ts";
import { FinalCtaSection } from "../frontpage/FinalCtaSection.tsx";
import { futureTarget } from "../lib/actions.ts";
import { breadcrumbNode, graph, organizationNodes } from "../lib/schema.ts";

const description =
  "Bandingkan semua ciri pelan Starter, Grow, Pro dan Elite GOSME secara terperinci termasuk AI Website Generation, GOSME Database Hosting (PostgreSQL 18), storan hosting, domain dan sokongan.";

const PLAN_IDS: readonly PricingPlan["id"][] = ["free", "starter", "professional", "business"];

function planBadge(id: PricingPlan["id"]): string | null {
  if (id === "free") return "Percuma selamanya";
  if (id === "starter") return "Paling popular";
  if (id === "professional") return "Access Ke GOSME SUITE";
  return "Custom";
}

function planCta(plan: PricingPlan) {
  if (plan.id === "professional") {
    return (
      <a
        href={`${site.studioBillingUrl}?plan=pro`}
        className="gosme-compare-plan-btn gosme-compare-plan-btn-primary"
      >
        Langgan GOSME Suite
        <ArrowRight size={14} aria-hidden="true" />
      </a>
    );
  }
  if (plan.id === "business") {
    return (
      <Link to="/contact" className="gosme-compare-plan-btn gosme-compare-plan-btn-outline">
        Hubungi Kami
        <ArrowRight size={14} aria-hidden="true" />
      </Link>
    );
  }
  const target = futureTarget("mula-percuma", { pakej: plan.id });
  const label = plan.id === "free" ? "Bina Website Percuma" : "Pilih Pelan Grow";
  const cls =
    plan.id === "starter"
      ? "gosme-compare-plan-btn gosme-compare-plan-btn-primary"
      : "gosme-compare-plan-btn gosme-compare-plan-btn-outline";
  return target.external ? (
    <a href={target.href} className={cls}>
      {label}
      <ArrowRight size={14} aria-hidden="true" />
    </a>
  ) : (
    <Link to={target.href} className={cls}>
      {label}
      <ArrowRight size={14} aria-hidden="true" />
    </Link>
  );
}

export default function ComparePlansPage() {
  const { plans } = useMarketingPricing();
  const [cycle, setCycle] = useState<BillingCycle>("triennial");
  const tableCaptionId = useId();
  const orderedPlans = PLAN_IDS.map((id) => plans.find((plan) => plan.id === id)).filter(
    (plan): plan is PricingPlan => Boolean(plan),
  );
  const activeCycle = BILLING_CYCLES.find((item) => item.id === cycle) ?? BILLING_CYCLES[3];

  return (
    <div className="gosme-marketing-page">
      <Seo
        title="Bandingkan Pelan GOSME"
        description={description}
        path="/bandingkan-pelan"
        jsonLd={graph([
          ...organizationNodes("/bandingkan-pelan"),
          breadcrumbNode([
            { name: "Utama", path: "/" },
            { name: "Pakej", path: "/pricing" },
            { name: "Bandingkan Pelan", path: "/bandingkan-pelan" },
          ]),
        ])}
      />

      <header className="gosme-page-hero">
        <div className="gosme-page-hero-orb gosme-page-hero-orb-a" />
        <div className="gosme-page-hero-orb gosme-page-hero-orb-b" />
        <div className="gosme-page-hero-inner">
          <span className="gosme-eyebrow">
            <Sparkles size={14} aria-hidden="true" />
            PERBANDINGAN TELUS &amp; TERPERINCI
          </span>
          <h1>
            Bandingkan <span>Pelan Kami</span>
          </h1>
          <p>
            Lihat perbezaan lengkap antara Starter, Grow, Pro dan Elite — termasuk kuota AI,
            GOSME Database Hosting (PostgreSQL 18), storan hosting, domain serta tahap sokongan.
          </p>
        </div>
      </header>

      <section className="gosme-marketing-light-section gosme-pricing-page-section">
        <div className="gosme-marketing-container">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <Link to="/pricing" className="gosme-back-link">
              <ArrowLeft size={15} aria-hidden="true" />
              Kembali ke Pakej &amp; Harga
            </Link>
            <p className="text-xs font-medium text-[#52657e]">
              Kitaran bil aktif: <strong className="text-[#0b2344]">{activeCycle.label}</strong>
            </p>
          </div>

          <div className="gosme-billing-switch" role="group" aria-label="Pilih tempoh bil">
            {BILLING_CYCLES.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={cycle === item.id}
                className={cycle === item.id ? "is-active" : ""}
                onClick={() => setCycle(item.id)}
              >
                {item.label}
                {item.id === "triennial" ? <span>Nilai terbaik</span> : null}
              </button>
            ))}
          </div>

          <div className="gosme-comparison-wrap">
            <div
              tabIndex={0}
              role="region"
              aria-labelledby={tableCaptionId}
              className="gosme-comparison-scroll gosme-comparison-scroll-tall"
            >
              <table className="gosme-comparison-table gosme-comparison-table-sticky">
                <caption id={tableCaptionId} className="sr-only">
                  Perbandingan terperinci pelan Starter, Grow, Pro dan Elite GOSME mengikut kategori ciri dan tempoh bil.
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="gosme-sticky-col">
                      <span>Ciri &amp; kapasiti</span>
                      <small className="gosme-thead-note">Skrol mendatar pada skrin kecil</small>
                    </th>
                    {orderedPlans.map((plan) => {
                      const price = planPrice(plan.name, cycle);
                      const badge = planBadge(plan.id);
                      return (
                        <th
                          scope="col"
                          key={plan.id}
                          className={plan.id === "starter" ? "gosme-th-popular" : undefined}
                        >
                          <span>{plan.name}</span>
                          {badge ? <small>{badge}</small> : null}
                          <div className="gosme-th-price">
                            {price
                              ? `${price.display}${plan.id === "free" ? "" : "/bln"}`
                              : plan.price.display}
                          </div>
                          {price && cycle !== "monthly" && plan.id !== "free" ? (
                            <div className="gosme-th-total">
                              Sekali {formatRinggit(price.total)} · Jimat {formatRinggit(price.savings)}
                            </div>
                          ) : null}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {planComparisonGroups.map((group) => (
                    <ComparisonGroupRows key={group.id} group={group} plans={orderedPlans} />
                  ))}
                  <tr className="gosme-comparison-cta-row">
                    <th scope="row" className="gosme-sticky-col">
                      Sedia untuk bermula?
                    </th>
                    {orderedPlans.map((plan) => (
                      <td key={plan.id}>{planCta(plan)}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <p className="gosme-pricing-disclaimer">{pricingDisclaimer}</p>

          <aside className="gosme-db-callout" aria-labelledby="gdh-callout-title">
            <div className="gosme-db-callout-icon" aria-hidden="true">
              <Database size={24} />
            </div>
            <div className="min-w-0 flex-1">
              <h2 id="gdh-callout-title">GOSME Database Hosting (PostgreSQL 18)</h2>
              <p>
                Setiap akaun pada pelan <strong>Grow</strong>, <strong>Pro</strong> dan{" "}
                <strong>Elite</strong> menerima database PostgreSQL 18 yang terasing dengan
                sambungan <strong>TLS wajib</strong> melalui PgBouncer (Transaction Pool{" "}
                <code>:6432</code> &amp; Session Pool <code>:6433</code>), boleh diakses daripada
                laman web mahupun aplikasi luaran anda, serta disokong backup fizikal{" "}
                <strong>pgBackRest</strong> dan logikal <strong>Restic</strong> harian ke{" "}
                <strong>OVHcloud S3</strong>.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-semibold text-[#0b5542]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={15} aria-hidden="true" />
                  Kredential terasing &amp; boleh ditukar bila-bila masa
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check size={15} aria-hidden="true" />
                  Storan merentas semua DB dalam akaun anda
                </span>
              </div>
            </div>
            <Link to="/pricing" className="gosme-outline-button shrink-0">
              Lihat Ringkasan Pakej
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </aside>
        </div>
      </section>

      <FinalCtaSection />
    </div>
  );
}

function ComparisonGroupRows({
  group,
  plans,
}: {
  group: (typeof planComparisonGroups)[number];
  plans: PricingPlan[];
}) {
  const isSuiteGroup = group.id === "gosme-suite";
  return (
    <>
      <tr className="gosme-comparison-group-row">
        <th
          scope="colgroup"
          colSpan={plans.length + 1}
          className={
            isSuiteGroup
              ? "!bg-gradient-to-r !from-[#06152b] !via-[#0b3d33] !to-[#0f6b54] !text-amber-200"
              : undefined
          }
        >
          {isSuiteGroup ? `★ ${group.title}` : group.title}
        </th>
      </tr>
      {group.rows.map((row) => (
        <tr key={row.id}>
          <th scope="row" className="gosme-sticky-col">
            {row.label}
          </th>
          {plans.map((plan) => {
            const cell = row.values[plan.id];
            return (
              <td
                key={plan.id}
                className={cell.included ? undefined : "gosme-cell-excluded"}
              >
                <span>
                  {cell.included ? (
                    <Check size={15} aria-hidden="true" />
                  ) : (
                    <Minus size={15} aria-hidden="true" />
                  )}
                  <span>{cell.text}</span>
                </span>
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}
