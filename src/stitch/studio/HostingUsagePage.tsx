import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  Crown,
  HardDrive,
  Info,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useHostingUsage } from "../../hooks/useHostingUsage.ts";
import { useTenantProfile } from "../../hooks/useTenantProfile.ts";
import { getAuthSession } from "../../lib/authSession.ts";
import {
  computeUsageMetrics,
  formatBytes,
  resolvePlanQuota,
  type UsageThresholdLevel,
} from "../../lib/hostingUsageApi.ts";
import { StudioShell } from "./Shell.tsx";

function formatMalayDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("ms-MY", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function progressBarClass(level: UsageThresholdLevel): string {
  switch (level) {
    case "limit":
      return "bg-red-600";
    case "warning":
      return "bg-orange-500";
    case "high":
      return "bg-amber-500";
    default:
      return "bg-[#0B7A5C]";
  }
}

function statusPillMeta(level: UsageThresholdLevel): { label: string; className: string } {
  switch (level) {
    case "limit":
      return {
        label: "Had dicapai",
        className: "bg-red-100 text-red-800 border border-red-200",
      };
    case "warning":
      return {
        label: "Hampir had",
        className: "bg-orange-100 text-orange-800 border border-orange-200",
      };
    case "high":
      return {
        label: "Penggunaan tinggi",
        className: "bg-amber-100 text-amber-800 border border-amber-200",
      };
    default:
      return {
        label: "Normal",
        className: "bg-[#EDF7F2] text-[#0B7A5C] border border-[#D4ECDF]",
      };
  }
}

function highestLevel(a: UsageThresholdLevel, b: UsageThresholdLevel): UsageThresholdLevel {
  const rank: Record<UsageThresholdLevel, number> = {
    normal: 0,
    high: 1,
    warning: 2,
    limit: 3,
  };
  return rank[a] >= rank[b] ? a : b;
}

function UsageLoadingSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Memuatkan penggunaan hosting">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="h-64 animate-pulse rounded-2xl border border-[#E5E3DC] bg-white" />
        <div className="h-64 animate-pulse rounded-2xl border border-[#E5E3DC] bg-white" />
      </div>
      <div className="h-44 animate-pulse rounded-2xl border border-[#E5E3DC] bg-white" />
    </div>
  );
}

export function HostingUsagePage() {
  const session = getAuthSession();
  const { state: tenantState } = useTenantProfile(Boolean(session));
  const tenantPlanCode =
    tenantState.kind === "ready" && "plan_code" in tenantState.profile
      ? String(tenantState.profile.plan_code ?? "starter").toLowerCase()
      : "starter";

  const { state: usageState, refresh } = useHostingUsage(Boolean(session), tenantPlanCode);

  const effectivePlanCode =
    usageState.kind === "ready" || usageState.kind === "unavailable"
      ? usageState.data.plan_code || tenantPlanCode
      : tenantPlanCode;

  const planQuota = resolvePlanQuota(effectivePlanCode);

  const diskData =
    usageState.kind === "ready" ? usageState.data.disk : null;
  const bwData =
    usageState.kind === "ready" ? usageState.data.bandwidth : null;
  const historyRows =
    usageState.kind === "ready" ? usageState.data.history ?? [] : [];

  const diskAvailable = Boolean(diskData?.available && diskData.used_bytes !== null);
  const bwAvailable = Boolean(bwData?.available && bwData.used_bytes !== null);

  const diskQuotaBytes = diskData?.quota_bytes ?? planQuota.diskQuotaBytes;
  const bwQuotaBytes = bwData?.quota_bytes ?? planQuota.bandwidthQuotaBytes;

  const diskMetrics = diskAvailable
    ? computeUsageMetrics(diskData!.used_bytes!, diskQuotaBytes)
    : null;
  const bwMetrics = bwAvailable
    ? computeUsageMetrics(bwData!.used_bytes!, bwQuotaBytes)
    : null;

  const overallLevel = highestLevel(
    diskMetrics?.level ?? "normal",
    bwMetrics?.level ?? "normal",
  );

  const diskUpdatedLabel = formatMalayDate(diskData?.updated_at);
  const bwResetLabel = formatMalayDate(bwData?.reset_at);

  const isLoading = usageState.kind === "loading" || usageState.kind === "idle";
  const isError = usageState.kind === "error";

  return (
    <StudioShell title="Penggunaan Hosting">
      <div className="space-y-6">
        <p className="max-w-2xl text-sm leading-6 text-[#6B7280]">
          Pantau ruang storan (Disk Space) dan bandwidth bulanan laman web anda mengikut kuota pelan langganan semasa.
        </p>

        {isLoading ? (
          <UsageLoadingSkeleton />
        ) : isError ? (
          <section className="rounded-2xl border border-red-200 bg-white p-8 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <AlertCircle size={22} aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-[#111827]">
              Gagal memuatkan maklumat penggunaan hosting
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#6B7280]">
              Kami tidak dapat mendapatkan data penggunaan buat masa ini. Sila cuba semula sebentar lagi.
            </p>
            <button
              type="button"
              onClick={() => void refresh()}
              className="mt-5 inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-[#0B7A5C] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B]"
            >
              <RefreshCw size={14} aria-hidden="true" />
              Cuba Semula
            </button>
          </section>
        ) : (
          <>
            {/* Policy Alert Banner (80% / 90% / 100%) */}
            {overallLevel !== "normal" ? (
              <section
                role="status"
                className={`rounded-2xl border p-4 sm:p-5 ${
                  overallLevel === "limit"
                    ? "border-red-200 bg-red-50 text-red-900"
                    : overallLevel === "warning"
                      ? "border-orange-200 bg-orange-50 text-orange-900"
                      : "border-amber-200 bg-amber-50 text-amber-900"
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <AlertTriangle
                      size={18}
                      className={`mt-0.5 shrink-0 ${
                        overallLevel === "limit"
                          ? "text-red-600"
                          : overallLevel === "warning"
                            ? "text-orange-600"
                            : "text-amber-600"
                      }`}
                      aria-hidden="true"
                    />
                    <div className="space-y-1 text-xs leading-5 sm:text-sm">
                      <p className="font-semibold">
                        {overallLevel === "limit"
                          ? "Had kuota pelan telah dicapai (100%)"
                          : overallLevel === "warning"
                            ? "Amaran: Penggunaan hampir mencapai had kuota (90%+)"
                            : "Notifikasi: Penggunaan sumber pada tahap tinggi (80%+)"}
                      </p>
                      {diskMetrics?.level === "limit" ? (
                        <p>
                          {diskData?.upload_blocked === true
                            ? "Ruang storan penuh. Muat naik baharu disekat buat sementara waktu mengikut polisi pelan, namun fail sedia ada anda tidak akan dipadam secara automatik."
                            : "Ruang storan telah mencapai had kuota rujukan (100%). Mengikut polisi produk GOSME, sekatan muat naik baharu akan berkuat kuasa apabila penguatkuasaan pelayan diaktifkan, dan fail sedia ada anda tidak akan dipadam secara automatik."}
                        </p>
                      ) : null}
                      {bwMetrics?.level === "limit" ? (
                        <p>
                          Kuota bandwidth bulanan telah dicapai. Mengikut polisi produk GOSME, laman web anda kekal aktif dan tiada caj lebihan automatik dikenakan.
                        </p>
                      ) : null}
                      {overallLevel !== "limit" ? (
                        <p>
                          Pertimbangkan untuk mengurus aset laman atau menaik taraf pelan supaya prestasi laman web kekal lancar.
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <Link
                    to="/studio/langganan"
                    className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#111827] shadow-xs transition-colors hover:bg-[#F5F4F0]"
                  >
                    Lihat Pilihan Pelan
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </Link>
                </div>
              </section>
            ) : null}

            {/* Primary Resource Cards: Disk Space & Bandwidth */}
            <div className="grid gap-5 md:grid-cols-2">
              {/* Disk Space Card */}
              <section
                aria-labelledby="disk-space-title"
                className="flex flex-col justify-between rounded-2xl border border-[#E5E3DC] bg-white p-5 sm:p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                        <HardDrive size={19} aria-hidden="true" />
                      </div>
                      <div>
                        <h2 id="disk-space-title" className="text-base font-bold text-[#111827]">
                          Ruang Storan (Disk Space)
                        </h2>
                        <p className="text-xs text-[#6B7280]">Fail, gambar &amp; kandungan laman</p>
                      </div>
                    </div>
                    {diskMetrics ? (
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          statusPillMeta(diskMetrics.level).className
                        }`}
                      >
                        {statusPillMeta(diskMetrics.level).label}
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full border border-[#E5E3DC] bg-[#F9F8F5] px-2.5 py-1 text-[11px] font-semibold text-[#6B7280]">
                        Belum tersedia
                      </span>
                    )}
                  </div>

                  {diskAvailable && diskMetrics ? (
                    <>
                      <div className="mt-5 flex items-baseline justify-between gap-2">
                        <p className="vw-tabular-nums text-2xl font-bold text-[#111827]">
                          {formatBytes(diskData!.used_bytes!)}
                          <span className="ml-1.5 text-sm font-medium text-[#6B7280]">
                            / {diskQuotaBytes !== null ? formatBytes(diskQuotaBytes) : "Custom"}
                          </span>
                        </p>
                        {diskQuotaBytes !== null ? (
                          <span className="vw-tabular-nums text-sm font-bold text-[#111827]">
                            {diskMetrics.percent}%
                          </span>
                        ) : null}
                      </div>

                      {diskQuotaBytes !== null ? (
                        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#EFECE4]">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${progressBarClass(
                              diskMetrics.level,
                            )}`}
                            style={{ width: `${Math.max(diskMetrics.barPercent, 2)}%` }}
                          />
                        </div>
                      ) : null}

                      <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] p-3.5 text-xs">
                        <div>
                          <dt className="text-[#6B7280]">Kuota</dt>
                          <dd className="vw-tabular-nums mt-0.5 font-semibold text-[#111827]">
                            {diskQuotaBytes !== null ? formatBytes(diskQuotaBytes) : "Custom"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#6B7280]">Baki tersedia</dt>
                          <dd className="vw-tabular-nums mt-0.5 font-semibold text-[#111827]">
                            {diskMetrics.remainingBytes !== null
                              ? formatBytes(diskMetrics.remainingBytes)
                              : "Custom"}
                          </dd>
                        </div>
                      </dl>

                      {diskUpdatedLabel ? (
                        <p className="mt-3 text-[11px] text-[#6B7280]">
                          Dikemas kini: {diskUpdatedLabel}
                        </p>
                      ) : null}
                    </>
                  ) : (
                    <div className="mt-5 rounded-xl border border-dashed border-[#D8D5CC] bg-[#F9F8F5] p-4">
                      <div className="flex items-start gap-2.5">
                        <Info size={16} className="mt-0.5 shrink-0 text-[#0B7A5C]" aria-hidden="true" />
                        <div className="text-xs leading-5 text-[#4B5563]">
                          <p className="font-semibold text-[#111827]">Data belum tersedia</p>
                          <p className="mt-0.5">
                            Statistik penggunaan storan sedang disediakan. Kuota rujukan pelan semasa anda ialah{" "}
                            <span className="font-semibold text-[#111827]">{planQuota.diskLabel}</span>.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <p className="mt-5 flex items-center gap-1.5 border-t border-[#E5E3DC] pt-3.5 text-[11px] text-[#6B7280]">
                  <ShieldCheck size={13} className="shrink-0 text-[#0B7A5C]" aria-hidden="true" />
                  Fail pelanggan tidak dipadam secara automatik apabila ruang storan penuh.
                </p>
              </section>

              {/* Bandwidth Card */}
              <section
                aria-labelledby="bandwidth-title"
                className="flex flex-col justify-between rounded-2xl border border-[#E5E3DC] bg-white p-5 sm:p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                        <Activity size={19} aria-hidden="true" />
                      </div>
                      <div>
                        <h2 id="bandwidth-title" className="text-base font-bold text-[#111827]">
                          Bandwidth Bulanan
                        </h2>
                        <p className="text-xs text-[#6B7280]">
                          {bwData?.period_label ?? "Trafik laman web bulan semasa"}
                        </p>
                      </div>
                    </div>
                    {bwMetrics ? (
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          statusPillMeta(bwMetrics.level).className
                        }`}
                      >
                        {statusPillMeta(bwMetrics.level).label}
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full border border-[#E5E3DC] bg-[#F9F8F5] px-2.5 py-1 text-[11px] font-semibold text-[#6B7280]">
                        Belum tersedia
                      </span>
                    )}
                  </div>

                  {bwAvailable && bwMetrics ? (
                    <>
                      <div className="mt-5 flex items-baseline justify-between gap-2">
                        <p className="vw-tabular-nums text-2xl font-bold text-[#111827]">
                          {formatBytes(bwData!.used_bytes!)}
                          <span className="ml-1.5 text-sm font-medium text-[#6B7280]">
                            / {bwQuotaBytes !== null ? formatBytes(bwQuotaBytes) : "Custom"}
                          </span>
                        </p>
                        {bwQuotaBytes !== null ? (
                          <span className="vw-tabular-nums text-sm font-bold text-[#111827]">
                            {bwMetrics.percent}%
                          </span>
                        ) : null}
                      </div>

                      {bwQuotaBytes !== null ? (
                        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#EFECE4]">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${progressBarClass(
                              bwMetrics.level,
                            )}`}
                            style={{ width: `${Math.max(bwMetrics.barPercent, 2)}%` }}
                          />
                        </div>
                      ) : null}

                      <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] p-3.5 text-xs">
                        <div>
                          <dt className="text-[#6B7280]">Kuota bulanan</dt>
                          <dd className="vw-tabular-nums mt-0.5 font-semibold text-[#111827]">
                            {bwQuotaBytes !== null ? formatBytes(bwQuotaBytes) : "Custom"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#6B7280]">Baki bandwidth</dt>
                          <dd className="vw-tabular-nums mt-0.5 font-semibold text-[#111827]">
                            {bwMetrics.remainingBytes !== null
                              ? formatBytes(bwMetrics.remainingBytes)
                              : "Custom"}
                          </dd>
                        </div>
                      </dl>

                      {bwResetLabel ? (
                        <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-[#6B7280]">
                          <CalendarClock size={12} aria-hidden="true" />
                          Reset seterusnya: {bwResetLabel}
                        </p>
                      ) : null}
                    </>
                  ) : (
                    <div className="mt-5 rounded-xl border border-dashed border-[#D8D5CC] bg-[#F9F8F5] p-4">
                      <div className="flex items-start gap-2.5">
                        <Info size={16} className="mt-0.5 shrink-0 text-[#0B7A5C]" aria-hidden="true" />
                        <div className="text-xs leading-5 text-[#4B5563]">
                          <p className="font-semibold text-[#111827]">Data belum tersedia</p>
                          <p className="mt-0.5">
                            Statistik bandwidth bulanan sedang disediakan. Kuota rujukan pelan semasa anda ialah{" "}
                            <span className="font-semibold text-[#111827]">{planQuota.bandwidthLabel} / bulan</span>.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <p className="mt-5 flex items-center gap-1.5 border-t border-[#E5E3DC] pt-3.5 text-[11px] text-[#6B7280]">
                  <ShieldCheck size={13} className="shrink-0 text-[#0B7A5C]" aria-hidden="true" />
                  Tiada caj lebihan automatik. Laman web kekal aktif walaupun kuota dicapai.
                </p>
              </section>
            </div>

            {/* Plan Quota Reference Card */}
            <section
              aria-labelledby="kuota-pelan-title"
              className="rounded-2xl border border-[#E5E3DC] bg-white p-5 sm:p-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-500">
                    <Crown size={20} aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[#6B7280]">Pelan semasa</p>
                    <h2 id="kuota-pelan-title" className="text-lg font-bold text-[#111827]">
                      {planQuota.label}
                    </h2>
                  </div>
                </div>
                <Link
                  to="/studio/langganan"
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0]"
                >
                  Urus / Naik Taraf Pelan
                  <ArrowUpRight size={14} className="text-[#0B7A5C]" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[26rem] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5E3DC] text-[#6B7280]">
                      <th className="py-2.5 pr-4 font-semibold">Pelan</th>
                      <th className="py-2.5 pr-4 font-semibold">Disk Space (Rujukan)</th>
                      <th className="py-2.5 font-semibold">Bandwidth / Bulan (Rujukan)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE4]">
                    {(["starter", "grow", "pro", "elite"] as const).map((code) => {
                      const row = resolvePlanQuota(code);
                      const isCurrent = row.planCode === planQuota.planCode;
                      return (
                        <tr
                          key={code}
                          className={isCurrent ? "bg-[#EDF7F2]/60 font-semibold text-[#0F3F30]" : "text-[#374151]"}
                        >
                          <td className="py-2.5 pr-4">
                            {row.label}
                            {isCurrent ? (
                              <span className="ml-2 rounded-full bg-[#0B7A5C] px-2 py-0.5 text-[10px] font-semibold text-white">
                                Semasa
                              </span>
                            ) : null}
                          </td>
                          <td className="vw-tabular-nums py-2.5 pr-4">{row.diskLabel}</td>
                          <td className="vw-tabular-nums py-2.5">{row.bandwidthLabel}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-[11px] text-[#6B7280]">
                Nota: Had kuota di atas ialah rujukan produk GOSME. Penguatkuasaan automatik bergantung pada pengesahan entitlement pelayan.
              </p>
            </section>

            {/* Usage History Card */}
            <section
              aria-labelledby="sejarah-penggunaan-title"
              className="rounded-2xl border border-[#E5E3DC] bg-white p-5 sm:p-6"
            >
              <h2 id="sejarah-penggunaan-title" className="text-base font-bold text-[#111827]">
                Sejarah Penggunaan
              </h2>
              {historyRows.length === 0 ? (
                <p className="mt-2 text-xs leading-5 text-[#6B7280]">
                  Sejarah penggunaan belum tersedia. Rekod bulanan akan dipaparkan selepas kitaran pengukuran aktif.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[22rem] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E3DC] text-[#6B7280]">
                        <th className="py-2.5 pr-4 font-semibold">Tempoh</th>
                        <th className="py-2.5 pr-4 font-semibold">Disk Space</th>
                        <th className="py-2.5 font-semibold">Bandwidth</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE4] text-[#374151]">
                      {historyRows.map((row) => (
                        <tr key={row.period}>
                          <td className="py-2.5 pr-4 font-medium text-[#111827]">{row.period}</td>
                          <td className="vw-tabular-nums py-2.5 pr-4">
                            {row.disk_used_bytes !== null ? formatBytes(row.disk_used_bytes) : "—"}
                          </td>
                          <td className="vw-tabular-nums py-2.5">
                            {row.bandwidth_used_bytes !== null
                              ? formatBytes(row.bandwidth_used_bytes)
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </StudioShell>
  );
}
