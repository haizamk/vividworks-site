import { ArrowRight, ArrowUpRight, ExternalLink, Globe, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { useBackendProjectList } from "../../hooks/useBackendProjectList.ts";
import { useTenantProfile } from "../../hooks/useTenantProfile.ts";
import { getAuthSession } from "../../lib/authSession.ts";
import { rememberStudioProject, studioEditorPath } from "../../lib/studioProjectRoutes.ts";
import { demoUser } from "../demo.ts";
import { StudioShell } from "./Shell.tsx";

const weeklyTraffic = [
  { day: "Isn", visits: 62, wa: 28 },
  { day: "Sel", visits: 78, wa: 34 },
  { day: "Rab", visits: 58, wa: 24 },
  { day: "Kha", visits: 86, wa: 42 },
  { day: "Jum", visits: 72, wa: 36 },
  { day: "Sab", visits: 68, wa: 30 },
  { day: "Aha", visits: 94, wa: 46 },
] as const;

const quickTemplateSectors = [
  { label: "F&B & Kafe", href: "/templates" },
  { label: "Butik & Fesyen", href: "/templates" },
  { label: "Klinik & Kesihatan", href: "/templates" },
  { label: "Servis & Konsultan", href: "/templates" },
] as const;

const OFFICIAL_TEMPLATES = new Set([
  "minimal-clean",
  "premium-luxury",
  "modern-commerce",
  "corporate-pro",
  "food-restaurant",
  "creative-tech",
  "klinik-kesihatan",
  "salon-kecantikan",
  "bengkel-automotif",
  "hartanah-ejen",
  "homestay-penginapan",
  "tuisyen-pendidikan",
  "katering-kenduri",
  "fesyen-muslimah",
  "gim-kecergasan",
  "servis-aircond",
  "guaman-akaun",
  "pelancongan-umrah",
  "kedai-bunga",
  "fotografi-kreatif",
]);

function previewImageFor(templateId: string | null | undefined): string {
  if (templateId && OFFICIAL_TEMPLATES.has(templateId)) {
    return `/templates/${templateId}-desktop.svg`;
  }
  return "/templates/food-restaurant-desktop.svg";
}

export function DashboardPage() {
  const session = getAuthSession();
  const { state: projectsState } = useBackendProjectList();
  const { state: tenantState, publishSlug } = useTenantProfile(Boolean(session));

  const projects = projectsState.kind === "ready" ? projectsState.result.data : [];
  const activeProject = projects[0] ?? null;

  const planCode =
    tenantState.kind === "ready" && "plan_code" in tenantState.profile
      ? String((tenantState.profile as { plan_code?: string }).plan_code ?? "starter").toLowerCase()
      : "starter";

  const isGrow = planCode === "grow";
  const isPro = planCode === "pro";

  const planLabel = isPro ? "Pelan Pro" : isGrow ? "Pelan Grow" : "Pelan Starter";
  const planPriceLabel = isPro ? "RM99.90 / bln" : isGrow ? "RM49.90 / bln" : "RM0 / bln";
  const maxAiGenerations = isPro ? 15 : isGrow ? 5 : 1;
  const maxAiImages = isPro ? 60 : isGrow ? 20 : 3;
  const usedGenerations = Math.min(projects.length, maxAiGenerations);
  const aiGenPct = Math.round((usedGenerations / maxAiGenerations) * 100);

  const projectName = activeProject?.display_name ?? demoUser.business;
  const hostDomain = publishSlug ? `${publishSlug}.gosme.my` : demoUser.host;
  const editorHref = activeProject ? studioEditorPath(activeProject.project_id) : studioEditorPath();

  return (
    <StudioShell title="Papan Pemuka">
      {/* Concept D — 12-column Modular Bento Command Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* TOP LEFT (8 cols): Active Project Spotlight */}
        <section
          aria-labelledby="projek-aktif-tajuk"
          className="flex flex-col justify-between border border-[#E8EAE8] bg-white p-6 lg:col-span-8"
        >
          {!activeProject ? (
            <div className="flex flex-col items-start justify-center py-8">
              <span className="font-mono text-[10px] font-medium tracking-[0.08em] text-[#52525B] uppercase">
                PROJEK AKTIF
              </span>
              <h2
                id="projek-aktif-tajuk"
                className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#051303]"
              >
                Website belum dibina
              </h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-[#52525B]">
                Anda belum mempunyai laman web aktif. Mulakan dengan memilih templat industri dan AI GOSME akan bina laman web pertama anda dalam kurang 5 minit.
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <Link
                  to="/wizard?new=1"
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-[#051303] px-5 py-2 text-xs font-medium text-white transition-opacity duration-150 hover:opacity-90"
                >
                  <Plus size={14} aria-hidden="true" />
                  Bina Laman Pertama
                </Link>
                <Link
                  to="/templates"
                  className="inline-flex min-h-10 items-center justify-center rounded-full border border-[#E8EAE8] bg-white px-5 py-2 text-xs font-medium text-[#051303] transition-colors duration-150 hover:bg-[#F3F4F3]"
                >
                  Lihat 20 Templat
                </Link>
              </div>
            </div>
          ) : (
          <div className="grid gap-6 md:grid-cols-12 md:items-center">
            <div className="md:col-span-6">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[10px] font-medium tracking-[0.08em] text-[#52525B] uppercase">
                  PROJEK AKTIF
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF5F0] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#0F6B54] uppercase">
                  <span className="size-1.5 rounded-full bg-[#0F6B54]" aria-hidden="true" />
                  {activeProject?.latest_generation?.has_sitespec ? "LANGSUNG" : "SEDIA"}
                </span>
              </div>

              <h2
                id="projek-aktif-tajuk"
                className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-[#051303] sm:text-[1.75rem]"
              >
                {projectName}
              </h2>

              <a
                href={`https://${hostDomain}`}
                target="_blank"
                rel="noreferrer"
                className="mt-2.5 inline-flex items-center gap-1.5 border border-[#E8EAE8] bg-[#F9F9F8] px-3 py-1.5 font-mono text-xs text-[#051303] transition-colors hover:border-[#051303]"
              >
                <Globe size={12} className="text-[#0F6B54]" aria-hidden="true" />
                {hostDomain}
                <ExternalLink size={11} className="text-[#71717A]" aria-hidden="true" />
              </a>

              <p className="mt-3 text-xs leading-5 text-[#52525B]">
                {isGrow || isPro
                  ? "Subdomain kekal aktif & sokongan Custom Domain tersedia."
                  : "Subdomain percuma kekal aktif. Naik taraf ke Grow untuk Custom Domain."}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <Link
                  to={editorHref}
                  onClick={() => {
                    if (activeProject) rememberStudioProject(activeProject.project_id);
                  }}
                  className="inline-flex min-h-10 items-center justify-center rounded-full bg-[#051303] px-5 py-2 text-xs font-medium text-white transition-opacity duration-150 hover:opacity-90"
                >
                  Buka Editor
                </Link>
                <Link
                  to="/studio/laman"
                  className="inline-flex min-h-10 items-center justify-center rounded-full border border-[#051303] bg-white px-5 py-2 text-xs font-medium text-[#051303] transition-colors duration-150 hover:bg-[#F3F4F3]"
                >
                  Urus Laman
                </Link>
              </div>
            </div>

            <div className="md:col-span-6">
              <div className="overflow-hidden border border-[#E8EAE8] bg-[#F9F9F8]">
                <img
                  src={previewImageFor(activeProject?.selected_template_id)}
                  alt={`Pratonton laman ${projectName}`}
                  className="aspect-[16/10] w-full object-cover object-top"
                />
              </div>
            </div>
          </div>
          )}
        </section>

        {/* TOP RIGHT (4 cols): Dark Studio Ink (#051303) AI Quota Tile */}
        <section
          aria-labelledby="kuota-ai-tajuk"
          className="flex flex-col justify-between bg-[#051303] p-6 text-white lg:col-span-4"
        >
          <div>
            <p className="font-mono text-[10px] tracking-[0.08em] text-white/60 uppercase">
              KUOTA AI · {planLabel.toUpperCase()}
            </p>
            <h2 id="kuota-ai-tajuk" className="mt-2 text-xl font-semibold tracking-[-0.02em] text-white">
              Kuota AI Bulanan
            </h2>

            <div className="mt-5 space-y-4">
              <div>
                <div className="flex items-baseline justify-between text-xs">
                  <span className="vw-tabular-nums text-base font-semibold text-white">
                    {usedGenerations} / {maxAiGenerations}
                  </span>
                  <span className="text-white/65">Janaan Laman AI</span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-[#0F6B54] transition-all duration-200"
                    style={{ width: `${Math.max(aiGenPct, 8)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between text-xs">
                  <span className="vw-tabular-nums text-base font-semibold text-white">0 / {maxAiImages}</span>
                  <span className="text-white/65">Gambar AI HD</span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-white/15">
                  <div className="h-full w-2 rounded-full bg-white/75" />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <Link
              to="/studio/langganan"
              className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#051303] transition-opacity duration-150 hover:opacity-90"
            >
              {isGrow ? "Naik Taraf ke Pro" : isPro ? "Urus Pelan Pro" : "Naik Taraf ke Grow"}
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* BOTTOM LEFT (5 cols): Traffic & WhatsApp Clicks Bento Tile */}
        <section
          aria-labelledby="trafik-tajuk"
          className="flex flex-col justify-between border border-[#E8EAE8] bg-white p-6 lg:col-span-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] tracking-[0.08em] text-[#52525B] uppercase">
                TRAFIK &amp; PENUKARAN
              </p>
              <h2 id="trafik-tajuk" className="mt-1.5 text-lg font-semibold tracking-tight text-[#051303]">
                Pelawat &amp; Klik WhatsApp
              </h2>
            </div>
            <Link
              to="/studio/analitik"
              className="inline-flex items-center gap-1 font-mono text-[11px] text-[#0F6B54] hover:underline"
            >
              Butiran
              <ArrowRight size={12} aria-hidden="true" />
            </Link>
          </div>

          {!activeProject ? (
            <div className="my-auto py-10 text-center">
              <p className="text-sm font-medium text-[#051303]">Data tidak dijumpai</p>
              <p className="mt-1 text-xs text-[#52525B]">
                Statistik pelawat dan klik WhatsApp akan dipaparkan selepas laman web anda diterbitkan.
              </p>
            </div>
          ) : (
          <>
          <div className="mt-4 flex items-baseline gap-6">
            <div>
              <p className="vw-tabular-nums text-2xl font-semibold tracking-tight text-[#051303]">1,284</p>
              <p className="text-[11px] text-[#52525B]">Pelawat (contoh)</p>
            </div>
            <div>
              <p className="vw-tabular-nums flex items-baseline gap-1.5 text-2xl font-semibold tracking-tight text-[#051303]">
                148
                <span className="rounded-full bg-[#EAF5F0] px-1.5 py-0.5 text-[10px] font-semibold text-[#0F6B54]">
                  +18%
                </span>
              </p>
              <p className="text-[11px] text-[#52525B]">Klik WhatsApp</p>
            </div>
          </div>

          <div className="mt-5 grid h-28 grid-cols-7 items-end gap-2 border-t border-[#E8EAE8] pt-4">
            {weeklyTraffic.map((item) => (
              <div key={item.day} className="flex h-full flex-col items-center justify-end gap-1.5">
                <div className="flex w-full flex-1 items-end justify-center gap-1">
                  <div className="w-2.5 bg-[#051303]" style={{ height: `${item.visits}%` }} />
                  <div className="w-2.5 bg-[#0F6B54]" style={{ height: `${item.wa}%` }} />
                </div>
                <span className="font-mono text-[10px] text-[#71717A]">{item.day}</span>
              </div>
            ))}
          </div>
          </>
          )}
        </section>

        {/* BOTTOM MIDDLE (4 cols): 20 Industry Templates Quick Launcher */}
        <section
          aria-labelledby="templat-pantas-tajuk"
          className="flex flex-col justify-between border border-[#E8EAE8] bg-white p-6 lg:col-span-4"
        >
          <div>
            <p className="font-mono text-[10px] tracking-[0.08em] text-[#52525B] uppercase">PELANCAR PANTAS</p>
            <h2 id="templat-pantas-tajuk" className="mt-1.5 text-lg font-semibold tracking-tight text-[#051303]">
              Templat Industri (20)
            </h2>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {quickTemplateSectors.map((sector) => (
                <Link
                  key={sector.label}
                  to={sector.href}
                  className="flex min-h-14 items-center border border-[#E8EAE8] bg-[#F9F9F8] px-3.5 py-2.5 text-xs font-medium text-[#051303] transition-colors duration-150 hover:border-[#051303] hover:bg-white"
                >
                  {sector.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[#E8EAE8] pt-4">
            <Link
              to="/templates"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#051303] hover:text-[#0F6B54]"
            >
              Lihat Semua 20
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
            <Link
              to="/wizard?new=1"
              className="inline-flex items-center gap-1 font-mono text-[11px] text-[#52525B] hover:text-[#051303]"
            >
              <Plus size={12} aria-hidden="true" />
              Wizard
            </Link>
          </div>
        </section>

        {/* BOTTOM RIGHT (3 cols): Subscription & PayPal Live Status Tile */}
        <section
          aria-labelledby="status-langganan-tajuk"
          className="flex flex-col justify-between border border-[#E8EAE8] bg-white p-6 lg:col-span-3"
        >
          <div>
            <p className="font-mono text-[10px] tracking-[0.08em] text-[#52525B] uppercase">BIL &amp; PEMBAYARAN</p>
            <h2 id="status-langganan-tajuk" className="mt-1.5 text-lg font-semibold tracking-tight text-[#051303]">
              Status Langganan
            </h2>

            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#EAF5F0] px-2.5 py-1 font-mono text-[10px] font-semibold text-[#0F6B54] uppercase">
              <span className="size-1.5 rounded-full bg-[#0F6B54]" aria-hidden="true" />
              {isGrow || isPro ? "AKTIF · PAYPAL LIVE" : "AKTIF · STARTER"}
            </span>

            <p className="mt-4 text-xs font-medium text-[#52525B]">{planLabel}</p>
            <p className="vw-tabular-nums mt-0.5 text-xl font-semibold tracking-tight text-[#051303]">
              {planPriceLabel}
            </p>
            <p className="mt-2 text-xs leading-5 text-[#52525B]">
              {isGrow || isPro
                ? "Tempoh ihsan 7 hari & polisi sifar pemadaman data aktif."
                : "Sedia untuk naik taraf bila-bila masa melalui PayPal Live."}
            </p>
          </div>

          <div className="mt-5 border-t border-[#E8EAE8] pt-4">
            <Link
              to="/studio/langganan"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#051303] hover:text-[#0F6B54]"
            >
              Urus Langganan
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </StudioShell>
  );
}
