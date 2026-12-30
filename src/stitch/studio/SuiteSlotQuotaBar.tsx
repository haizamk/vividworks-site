import { useEffect, useState } from "react";
import { ExternalLink, Layers, Plus, PowerOff } from "lucide-react";
import { Link } from "react-router-dom";
import {
  fetchSuiteSlots,
  unpublishSuiteProject,
  type SuiteSlotsSummary,
} from "../../lib/suiteSlotsApi.ts";

export function SuiteSlotQuotaBar({
  refreshKey = 0,
  onSlotReleased,
}: {
  refreshKey?: number;
  onSlotReleased?: (projectId: string) => void;
}) {
  const [slots, setSlots] = useState<SuiteSlotsSummary | null>(null);
  const [busyProjectId, setBusyProjectId] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  async function loadSlots() {
    try {
      const res = await fetchSuiteSlots();
      setSlots(res);
      setLocalError(null);
    } catch {
      /* fail quietly so module workbench stays usable */
    }
  }

  useEffect(() => {
    void loadSlots();
  }, [refreshKey]);

  if (!slots || !slots.allowed) {
    return null;
  }

  const pct =
    slots.total_slots > 0
      ? Math.min(100, Math.round((slots.used_slots / slots.total_slots) * 100))
      : 100;
  const isFull = slots.used_slots >= slots.total_slots;

  async function handleRelease(projectId: string, slug: string) {
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        `Nyahaktifkan "${slug}" untuk membebaskan 1 Slot Sistem Aktif? Data kedai/tempahan anda tidak akan dipadam.`,
      )
    ) {
      return;
    }
    setBusyProjectId(projectId);
    setLocalError(null);
    try {
      await unpublishSuiteProject(projectId);
      await loadSlots();
      onSlotReleased?.(projectId);
    } catch (e) {
      setLocalError(
        e instanceof Error ? e.message : "Gagal menyahaktifkan sistem untuk membebaskan slot.",
      );
    } finally {
      setBusyProjectId(null);
    }
  }

  return (
    <section
      aria-label="Status Slot Sistem Aktif GOSME Suite"
      className="rounded-2xl border border-[#D4ECDF] bg-white p-4 shadow-xs"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid size-7 place-items-center rounded-lg bg-[#EDF7F2] text-[#0B7A5C]">
              <Layers size={15} aria-hidden="true" />
            </span>
            <p className="text-sm font-bold text-[#111827]">
              Slot Sistem Aktif:{" "}
              <span className={isFull ? "text-amber-700" : "text-[#0B7A5C]"}>
                {slots.used_slots} / {slots.total_slots}
              </span>
            </p>
            <span className="rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563]">
              {slots.included_slots} termasuk pelan
              {slots.addon_slots > 0 ? ` + ${slots.addon_slots} add-on` : ""}
            </span>
          </div>

          <div
            className="mt-2 h-2 w-full max-w-md overflow-hidden rounded-full bg-[#E5E7EB]"
            role="progressbar"
            aria-valuenow={slots.used_slots}
            aria-valuemin={0}
            aria-valuemax={Math.max(1, slots.total_slots)}
            aria-label="Penggunaan Slot Sistem Aktif"
          >
            <div
              className={`h-full rounded-full transition-all ${
                isFull ? "bg-amber-500" : "bg-[#0B7A5C]"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <p className="mt-1.5 text-[11px] text-[#6B7280]">
            {isFull
              ? "Semua slot sedang digunakan. Bebaskan 1 slot sedia ada atau tambah Slot Sistem Aktif untuk menerbitkan sistem tambahan."
              : `Baki ${slots.available_slots} slot tersedia. Bebas pilih mana-mana template industri.`}
          </p>
        </div>

        <Link
          to="/studio/langganan?addon=suite-slot"
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0F6B54] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#095640]"
        >
          <Plus size={14} aria-hidden="true" />
          Tambah Slot Sistem Aktif (RM29/bln · RM240/thn)
        </Link>
      </div>

      {localError ? (
        <p role="alert" className="mt-2 text-xs font-medium text-red-600">
          {localError}
        </p>
      ) : null}

      {slots.active_systems.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-[#E5E7EB] pt-3">
          {slots.active_systems.map((sys) => (
            <div
              key={sys.project_id}
              className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-1.5 text-xs"
            >
              <span className="rounded-md bg-[#E8F3EF] px-2 py-0.5 text-[10px] font-bold text-[#0F6B54]">
                {sys.module_label}
              </span>
              <a
                href={sys.site_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#111827] hover:text-[#0F6B54] hover:underline"
              >
                {sys.slug}.gosme.my
                <ExternalLink size={11} aria-hidden="true" />
              </a>
              <button
                type="button"
                disabled={busyProjectId === sys.project_id}
                onClick={() => void handleRelease(sys.project_id, sys.slug)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-50"
              >
                <PowerOff size={10} aria-hidden="true" />
                {busyProjectId === sys.project_id ? "Memproses…" : "Bebaskan Slot"}
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
