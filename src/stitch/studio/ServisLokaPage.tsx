import { useEffect, useState, type FormEvent } from "react";
import { CalendarDays, ExternalLink, MessageCircle, Plus, Snowflake, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { SERVISLOKA_STATUSES, formatSenToMyr } from "../../../shared/servisLokaHelpers.mjs";
import { Alert } from "../../components/ui/Alert.tsx";
import { useBackendProjectList } from "../../hooks/useBackendProjectList.ts";
import { parseMyrToSen } from "../../lib/commerceApi.ts";
import { getActiveProjectId } from "../../lib/projectSession.ts";
import {
  createServisLokaPackage,
  deleteServisLokaPackage,
  fetchServisLokaBookings,
  fetchServisLokaBusiness,
  fetchServisLokaPackages,
  fetchServisLokaSlots,
  publishServisLokaBusiness,
  updateServisLokaBookingStatus,
  updateServisLokaBusiness,
  updateServisLokaSlot,
  type ServisLokaAdminBooking,
  type ServisLokaBusiness,
  type ServisLokaPackage,
  type ServisLokaSlot,
} from "../../lib/servisLokaApi.ts";
import { StudioShell } from "./Shell.tsx";
import { SuiteSlotQuotaBar } from "./SuiteSlotQuotaBar.tsx";

type TabId = "bookings" | "packages" | "settings";

export function ServisLokaPage() {
  const { state: projectsState } = useBackendProjectList();
  const projects = projectsState.kind === "ready" ? projectsState.result.data : [];
  const [projectId, setProjectId] = useState(() => getActiveProjectId() ?? "");

  const [tab, setTab] = useState<TabId>("bookings");
  const [business, setBusiness] = useState<ServisLokaBusiness | null>(null);
  const [packages, setPackages] = useState<ServisLokaPackage[]>([]);
  const [slots, setSlots] = useState<ServisLokaSlot[]>([]);
  const [bookings, setBookings] = useState<ServisLokaAdminBooking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [slotRefreshKey, setSlotRefreshKey] = useState(0);

  // Publish + Fonnte token input (never prefilled for security)
  const [pubSlug, setPubSlug] = useState("");
  const [fonnteTokenInput, setFonnteTokenInput] = useState("");

  // New Package draft
  const [pkgName, setPkgName] = useState("");
  const [pkgCategory, setPkgCategory] = useState<"service" | "repair">("service");
  const [pkgPriceType, setPkgPriceType] = useState<"fixed" | "starting_from" | "inspection">("fixed");
  const [pkgPriceRm, setPkgPriceRm] = useState("150.00");
  const [pkgConfirmMode, setPkgConfirmMode] = useState<"auto_confirm" | "owner_approval">("auto_confirm");
  const [pkgPayMode, setPkgPayMode] = useState<"pay_on_site" | "fpx_prepay">("pay_on_site");

  useEffect(() => {
    if (!projectId && projects.length > 0 && projects[0]) {
      setProjectId(projects[0].project_id);
    }
  }, [projectId, projects]);

  async function loadAll(pid: string) {
    if (!pid) return;
    setLoading(true);
    setError(null);
    try {
      const [b, p, s, bk] = await Promise.all([
        fetchServisLokaBusiness(pid),
        fetchServisLokaPackages(pid),
        fetchServisLokaSlots(pid),
        fetchServisLokaBookings(pid),
      ]);
      setBusiness(b);
      setPackages(p.data);
      setSlots(s.slots);
      setBookings(bk.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuatkan data ServisLoka.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (projectId) void loadAll(projectId);
  }, [projectId]);

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    if (!business || !projectId) return;
    setError(null);
    setNotice(null);
    try {
      const payload: Record<string, unknown> = {
        business_name: business.business_name,
        tagline: business.tagline,
        primary_color: business.primary_color,
        hero_title: business.hero_title,
        hero_subtitle: business.hero_subtitle,
        phone: business.phone,
        email: business.email,
        whatsapp_number: business.whatsapp_number,
        whatsapp_enabled: business.whatsapp_enabled,
        fonnte_device_label: business.fonnte_device_label,
        notify_email: business.notify_email,
        operating_days: business.operating_days,
        operating_hours: business.operating_hours,
        service_areas: business.service_areas,
        default_travel_fee_sen: business.default_travel_fee_sen,
        online_payment_enabled: business.online_payment_enabled,
        payment_provider: business.payment_provider,
        payment_sandbox: business.payment_sandbox,
      };
      if (fonnteTokenInput.trim()) {
        payload.fonnte_token = fonnteTokenInput.trim();
      }
      const updated = await updateServisLokaBusiness(projectId, payload);
      setBusiness(updated);
      setFonnteTokenInput("");
      setNotice("Tetapan ServisLoka & WhatsApp/Fonnte berjaya disimpan.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan tetapan.");
    }
  }

  async function handlePublish() {
    if (!projectId) return;
    setError(null);
    setNotice(null);
    try {
      const res = await publishServisLokaBusiness(projectId, pubSlug || undefined);
      setNotice(`Laman ServisLoka v1.0 berjaya diterbitkan di ${res.site_url}`);
      setSlotRefreshKey((k) => k + 1);
      void loadAll(projectId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menerbitkan laman.");
    }
  }

  async function handleCreatePackage(e: FormEvent) {
    e.preventDefault();
    if (!projectId || !pkgName.trim()) return;
    try {
      await createServisLokaPackage(projectId, {
        name: pkgName.trim(),
        category: pkgCategory,
        price_type: pkgPriceType,
        base_price_sen: parseMyrToSen(pkgPriceRm),
        price_unit_label: pkgPriceType === "inspection" ? "(yuran pemeriksaan)" : "/unit",
        confirmation_mode: pkgConfirmMode,
        payment_mode: pkgPayMode,
      });
      setPkgName("");
      setNotice("Pakej servis baharu ditambah.");
      void loadAll(projectId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah pakej.");
    }
  }

  async function handleStatusChange(bookingId: string, nextStatus: string) {
    if (!projectId) return;
    try {
      const res = await updateServisLokaBookingStatus(projectId, bookingId, {
        status: nextStatus,
        notify_whatsapp: true,
      });
      const waNote =
        res.notification?.status === "confirmed_sent"
          ? "Notifikasi Fonnte disahkan dihantar."
          : "Guna pautan wa.me pada jadual untuk hantar pengesahan manual.";
      setNotice(`Status dikemaskini. ${waNote}`);
      void loadAll(projectId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengemaskini status.");
    }
  }

  return (
    <StudioShell title="ServisLoka — Aircond & Pembaikan" activeProjectId={projectId || null}>
      <div className="space-y-5">
        <SuiteSlotQuotaBar
          refreshKey={slotRefreshKey}
          onSlotReleased={() => {
            if (projectId) void loadAll(projectId);
          }}
        />
        {/* 3-Tab GOSME Suite Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E3DC] bg-white p-3">
          <div className="flex flex-wrap gap-2">
            <Link
              to="/studio/modul"
              className="rounded-xl px-3.5 py-2 text-xs font-semibold text-[#374151] hover:bg-[#F5F4F0]"
            >
              Kedai Moden / Sajian Moden
            </Link>
            <Link
              to="/studio/stayloka"
              className="rounded-xl px-3.5 py-2 text-xs font-semibold text-[#374151] hover:bg-[#F5F4F0]"
            >
              StayLoka (Homestay)
            </Link>
            <span className="rounded-xl bg-[#0E746D] px-3.5 py-2 text-xs font-bold text-white">
              ServisLoka (Aircond) · v1.0
            </span>
            <Link
              to="/studio/autopro"
              className="rounded-xl px-3.5 py-2 text-xs font-semibold text-[#374151] hover:bg-[#FFF7ED]"
            >
              AutoPro Garage · v1.0
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="h-9 rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] px-3 text-xs font-semibold text-[#111827]"
            >
              {projects.map((p) => (
                <option key={p.project_id} value={p.project_id}>
                  {p.display_name}
                </option>
              ))}
            </select>
            <Link
              to="/servisloka-demo"
              target="_blank"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#D9E6E5] bg-[#E6F4F3] px-3 text-xs font-bold text-[#0A5650]"
            >
              Demo Live <ExternalLink size={13} />
            </Link>
          </div>
        </div>

        {error ? <Alert tone="danger">{error}</Alert> : null}
        {notice ? <Alert tone="success">{notice}</Alert> : null}

        {/* Inner Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["bookings", "Tempahan & Status"],
              ["packages", "Pakej & Slot Masa"],
              ["settings", "Tetapan, Fonnte & Terbit"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === id
                  ? "bg-[#0F2D3A] text-white"
                  : "border border-[#E5E3DC] bg-white text-[#374151] hover:bg-[#F5F4F0]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading && !business ? (
          <div className="rounded-2xl border border-[#E5E3DC] bg-white p-8 text-center text-xs text-[#6B7280]">
            Memuatkan panel ServisLoka…
          </div>
        ) : null}

        {/* Tab 1: Bookings */}
        {tab === "bookings" ? (
          <div className="overflow-x-auto rounded-2xl border border-[#E5E3DC] bg-white p-4">
            {bookings.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#6B7280]">
                <Snowflake size={24} className="mx-auto mb-2 text-[#0E746D]" />
                Tiada tempahan servis lagi. Terbitkan laman anda untuk mula menerima tempahan.
              </div>
            ) : (
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E3DC] text-[#6B7280]">
                    <th className="py-2 pr-3">No. Rujukan</th>
                    <th className="py-2 pr-3">Pelanggan</th>
                    <th className="py-2 pr-3">Pakej / Slot</th>
                    <th className="py-2 pr-3">Jumlah</th>
                    <th className="py-2 pr-3">Status (11 Fasa)</th>
                    <th className="py-2">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EFEA]">
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="py-3 pr-3 font-mono font-bold text-[#0F2D3A]">{b.booking_number}</td>
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-[#111827]">{b.customer_name}</div>
                        <div className="text-[11px] text-[#6B7280]">{b.customer_phone}</div>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-semibold">{b.package?.name || "Servis"}</div>
                        <div className="text-[11px] text-[#6B7280]">
                          {b.preferred_date} · {b.slot_label} {b.slot_locked ? "🔒" : "⏳"}
                        </div>
                      </td>
                      <td className="py-3 pr-3 font-bold">
                        {formatSenToMyr(b.final_total_sen > 0 ? b.final_total_sen : b.estimated_total_sen)}
                      </td>
                      <td className="py-3 pr-3">
                        <select
                          value={b.status}
                          onChange={(e) => void handleStatusChange(b.id, e.target.value)}
                          className="h-8 rounded-lg border border-[#D9E6E5] bg-[#F7FAFA] px-2 text-[11px] font-semibold"
                        >
                          {SERVISLOKA_STATUSES.map((st) => (
                            <option key={st.key} value={st.key}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3">
                        {b.whatsapp_guest_url ? (
                          <a
                            href={b.whatsapp_guest_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#E6F4F3] px-2.5 py-1.5 text-[11px] font-bold text-[#0A5650]"
                          >
                            <MessageCircle size={12} /> wa.me
                          </a>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : null}

        {/* Tab 2: Packages & Time Slots */}
        {tab === "packages" ? (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-4 rounded-2xl border border-[#E5E3DC] bg-white p-5">
              <h2 className="text-sm font-extrabold text-[#0F2D3A]">Pakej Servis &amp; Pembaikan</h2>
              <div className="space-y-2.5">
                {packages.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#D9E6E5] bg-[#F7FAFA] p-3"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#0F2D3A]">{p.name}</p>
                      <p className="text-[11px] text-[#52656D]">
                        {formatSenToMyr(p.base_price_sen)} {p.price_unit_label} ·{" "}
                        {p.confirmation_mode === "auto_confirm" ? "Automatik" : "Semakan Pemilik"} ·{" "}
                        {p.payment_mode === "fpx_prepay" ? "FPX" : "Lokasi"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (projectId) void deleteServisLokaPackage(projectId, p.id).then(() => loadAll(projectId));
                      }}
                      className="grid size-8 place-items-center rounded-lg text-red-600 hover:bg-red-50"
                      aria-label={`Padam ${p.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleCreatePackage} className="grid gap-2.5 border-t border-[#E5E3DC] pt-4">
                <p className="text-xs font-bold text-[#0F2D3A]">Tambah Pakej Baharu</p>
                <input
                  value={pkgName}
                  onChange={(e) => setPkgName(e.target.value)}
                  placeholder="Nama pakej (cth: Overhaul Penuh)"
                  className="h-9 rounded-xl border border-[#E5E3DC] px-3 text-xs"
                  required
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={pkgCategory}
                    onChange={(e) => setPkgCategory(e.target.value as "service" | "repair")}
                    className="h-9 rounded-xl border border-[#E5E3DC] px-2 text-xs"
                  >
                    <option value="service">Servis</option>
                    <option value="repair">Pembaikan</option>
                  </select>
                  <select
                    value={pkgPriceType}
                    onChange={(e) => setPkgPriceType(e.target.value as "fixed" | "starting_from" | "inspection")}
                    className="h-9 rounded-xl border border-[#E5E3DC] px-2 text-xs"
                  >
                    <option value="fixed">Harga Tetap</option>
                    <option value="starting_from">Bermula Dari</option>
                    <option value="inspection">Yuran Pemeriksaan</option>
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    value={pkgPriceRm}
                    onChange={(e) => setPkgPriceRm(e.target.value)}
                    placeholder="Harga (RM)"
                    className="h-9 rounded-xl border border-[#E5E3DC] px-3 text-xs"
                  />
                  <select
                    value={pkgConfirmMode}
                    onChange={(e) => setPkgConfirmMode(e.target.value as "auto_confirm" | "owner_approval")}
                    className="h-9 rounded-xl border border-[#E5E3DC] px-2 text-xs"
                  >
                    <option value="auto_confirm">Auto Confirm</option>
                    <option value="owner_approval">Owner Approval</option>
                  </select>
                  <select
                    value={pkgPayMode}
                    onChange={(e) => setPkgPayMode(e.target.value as "pay_on_site" | "fpx_prepay")}
                    className="h-9 rounded-xl border border-[#E5E3DC] px-2 text-xs"
                  >
                    <option value="pay_on_site">Bayar Lokasi</option>
                    <option value="fpx_prepay">FPX Online</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#0E746D] px-4 text-xs font-bold text-white"
                >
                  <Plus size={14} /> Tambah Pakej
                </button>
              </form>
            </div>

            <div className="space-y-4 rounded-2xl border border-[#E5E3DC] bg-white p-5">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#0F2D3A]">
                <CalendarDays size={16} className="text-[#0E746D]" /> Slot Masa &amp; Kapasiti Juruteknik
              </h2>
              <div className="space-y-2.5">
                {slots.map((slot) => (
                  <div
                    key={slot.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#D9E6E5] bg-[#F7FAFA] p-3"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#0F2D3A]">{slot.label}</p>
                      <p className="text-[11px] text-[#52656D]">
                        {slot.start_time} – {slot.end_time}
                      </p>
                    </div>
                    <label className="flex items-center gap-2 text-xs font-semibold">
                      Kapasiti:
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={slot.capacity}
                        onChange={(e) => {
                          const cap = Math.max(1, Number(e.target.value || 1));
                          setSlots((prev) => prev.map((x) => (x.id === slot.id ? { ...x, capacity: cap } : x)));
                          if (projectId) void updateServisLokaSlot(projectId, slot.id, { capacity: cap });
                        }}
                        className="h-8 w-16 rounded-lg border border-[#D9E6E5] bg-white px-2 text-center text-xs"
                      />
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {/* Tab 3: Settings, BYO Fonnte & Publish */}
        {tab === "settings" && business ? (
          <div className="grid gap-5 lg:grid-cols-3">
            <form
              onSubmit={handleSaveSettings}
              className="space-y-3 rounded-2xl border border-[#E5E3DC] bg-white p-5 lg:col-span-2"
            >
              <h2 className="text-sm font-extrabold text-[#0F2D3A]">Identiti &amp; Notifikasi WhatsApp (Pilihan 3 + BYO Fonnte)</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold">
                  Nama Perniagaan
                  <input
                    value={business.business_name}
                    onChange={(e) => setBusiness({ ...business, business_name: e.target.value })}
                    className="mt-1 h-9 w-full rounded-xl border border-[#E5E3DC] px-3 text-xs"
                  />
                </label>
                <label className="text-xs font-semibold">
                  No. WhatsApp Perniagaan
                  <input
                    value={business.whatsapp_number || ""}
                    onChange={(e) => setBusiness({ ...business, whatsapp_number: e.target.value })}
                    placeholder="60123456789"
                    className="mt-1 h-9 w-full rounded-xl border border-[#E5E3DC] px-3 text-xs"
                  />
                </label>
                <label className="text-xs font-semibold">
                  E-mel Notifikasi Pemilik (Pilihan)
                  <input
                    type="email"
                    value={business.notify_email || ""}
                    onChange={(e) => setBusiness({ ...business, notify_email: e.target.value })}
                    placeholder="admin@bisnesanda.my"
                    className="mt-1 h-9 w-full rounded-xl border border-[#E5E3DC] px-3 text-xs"
                  />
                </label>
                <label className="text-xs font-semibold">
                  Token API Fonnte (BYO · Pilihan)
                  <input
                    type="password"
                    value={fonnteTokenInput}
                    onChange={(e) => setFonnteTokenInput(e.target.value)}
                    placeholder={
                      business.has_fonnte_token ? "Disimpan (isi jika mahu tukar)" : "Kosongkan jika guna wa.me"
                    }
                    className="mt-1 h-9 w-full rounded-xl border border-[#E5E3DC] px-3 text-xs"
                  />
                </label>
              </div>
              <label className="block text-xs font-semibold">
                Kawasan Perkhidmatan
                <input
                  value={business.service_areas || ""}
                  onChange={(e) => setBusiness({ ...business, service_areas: e.target.value })}
                  className="mt-1 h-9 w-full rounded-xl border border-[#E5E3DC] px-3 text-xs"
                />
              </label>
              <button
                type="submit"
                className="inline-flex h-10 items-center rounded-xl bg-[#0E746D] px-5 text-xs font-bold text-white"
              >
                Simpan Tetapan
              </button>
            </form>

            <div className="space-y-3 rounded-2xl border border-[#D9E6E5] bg-[#F2F9F9] p-5">
              <h2 className="text-sm font-extrabold text-[#0F2D3A]">Terbitkan Laman 1-Klik</h2>
              <p className="text-xs text-[#52656D]">
                Terbitkan template <strong>ServisLoka v1.0</strong> terus ke subdomain anda.
              </p>
              <input
                value={pubSlug}
                onChange={(e) => setPubSlug(e.target.value)}
                placeholder={business.published_slug || "cth: sejukaircond"}
                className="h-9 w-full rounded-xl border border-[#D9E6E5] bg-white px-3 text-xs"
              />
              <button
                type="button"
                onClick={() => void handlePublish()}
                className="h-10 w-full rounded-xl bg-[#0F2D3A] text-xs font-bold text-white"
              >
                Terbitkan Sekarang
              </button>
              {business.published_url ? (
                <a
                  href={business.published_url}
                  target="_blank"
                  rel="noreferrer"
                  className="block text-center text-xs font-bold text-[#0E746D] underline"
                >
                  Lihat Laman Live →
                </a>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </StudioShell>
  );
}
