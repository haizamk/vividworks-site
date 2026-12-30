import { useEffect, useState, type FormEvent } from "react";
import { CalendarDays, ExternalLink, Home, MessageCircle, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Alert } from "../../components/ui/Alert.tsx";
import { useBackendProjectList } from "../../hooks/useBackendProjectList.ts";
import { fetchAiRoutingQuota, type AiRoutingQuotaResponse } from "../../lib/aiRoutingApi.ts";
import { formatMyrFromSen, parseMyrToSen } from "../../lib/commerceApi.ts";
import {
  blockStayLokaDates,
  createStayLokaSeasonalRate,
  createStayLokaUnit,
  deleteStayLokaUnit,
  fetchStayLokaBookings,
  fetchStayLokaProperty,
  fetchStayLokaUnits,
  publishStayLokaProperty,
  updateStayLokaBooking,
  updateStayLokaProperty,
  type StayLokaAdminBooking,
  type StayLokaProperty,
  type StayLokaUnit,
} from "../../lib/stayLokaApi.ts";
import { getActiveProjectId } from "../../lib/projectSession.ts";
import { StudioShell } from "./Shell.tsx";
import { SuiteAiImageButton } from "./SuiteAiImageModal.tsx";
import { SuiteSlotQuotaBar } from "./SuiteSlotQuotaBar.tsx";

type TabId = "bookings" | "units" | "settings";

export function StayLokaPage() {
  const { state: projectsState } = useBackendProjectList();
  const projects = projectsState.kind === "ready" ? projectsState.result.data : [];
  const [projectId, setProjectId] = useState(() => getActiveProjectId() ?? "");

  const [tab, setTab] = useState<TabId>("settings");
  const [property, setProperty] = useState<StayLokaProperty | null>(null);
  const [units, setUnits] = useState<StayLokaUnit[]>([]);
  const [bookings, setBookings] = useState<StayLokaAdminBooking[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [aiQuota, setAiQuota] = useState<AiRoutingQuotaResponse | null>(null);
  const [slotRefreshKey, setSlotRefreshKey] = useState(0);

  const refreshAiQuota = async () => {
    try {
      const q = await fetchAiRoutingQuota();
      setAiQuota(q);
    } catch {
      /* ignore optional quota load error */
    }
  };

  useEffect(() => {
    void refreshAiQuota();
  }, []);

  // New Unit form
  const [unitName, setUnitName] = useState("");
  const [unitType, setUnitType] = useState("Chalet");
  const [unitBedrooms, setUnitBedrooms] = useState("2");
  const [unitMaxGuests, setUnitMaxGuests] = useState("6");
  const [unitWeekday, setUnitWeekday] = useState("280.00");
  const [unitWeekend, setUnitWeekend] = useState("350.00");
  const [unitImageUrl, setUnitImageUrl] = useState("");
  const [unitMapsUrl, setUnitMapsUrl] = useState("");

  // Block / Seasonal quick inputs
  const [targetUnitId, setTargetUnitId] = useState("");
  const [blockStart, setBlockStart] = useState("");
  const [blockEnd, setBlockEnd] = useState("");
  const [blockReason, setBlockReason] = useState("Penyelenggaraan");
  const [seasonLabel, setSeasonLabel] = useState("");
  const [seasonStart, setSeasonStart] = useState("");
  const [seasonEnd, setSeasonEnd] = useState("");
  const [seasonRate, setSeasonRate] = useState("420.00");

  // Publish slug
  const [pubSlug, setPubSlug] = useState("");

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
      const [p, u, b] = await Promise.all([
        fetchStayLokaProperty(pid),
        fetchStayLokaUnits(pid),
        fetchStayLokaBookings(pid),
      ]);
      setProperty(p);
      setUnits(u.data);
      setBookings(b.data);
      if (!targetUnitId && u.data[0]) setTargetUnitId(u.data[0].id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuatkan data StayLoka.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (projectId) void loadAll(projectId);
  }, [projectId]);

  async function handleSaveProperty(e: FormEvent) {
    e.preventDefault();
    if (!property || !projectId) return;
    setError(null);
    setNotice(null);
    try {
      const updated = await updateStayLokaProperty(projectId, {
        property_name: property.property_name,
        primary_color: property.primary_color,
        hero_title: property.hero_title,
        hero_subtitle: property.hero_subtitle,
        hero_image_url: property.hero_image_url || null,
        address: property.address,
        google_maps_url: property.google_maps_url || null,
        operating_hours: property.operating_hours,
        whatsapp_number: property.whatsapp_number,
        whatsapp_webhook_url: property.whatsapp_webhook_url || null,
        deposit_percent: property.deposit_percent,
        weekend_days_json: property.weekend_days_json,
        check_in_time: property.check_in_time,
        check_out_time: property.check_out_time,
        cancellation_policy: property.cancellation_policy,
        hold_minutes: property.hold_minutes,
        online_payment_enabled: property.online_payment_enabled,
        payment_provider: property.payment_provider,
        payment_sandbox: property.payment_sandbox,
      });
      setProperty(updated);
      setNotice("Tetapan StayLoka berjaya disimpan.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan tetapan.");
    }
  }

  async function handlePublish() {
    if (!projectId) return;
    setError(null);
    setNotice(null);
    try {
      const res = await publishStayLokaProperty(projectId, pubSlug.trim() || undefined);
      setNotice(`StayLoka v1.0 berjaya diterbitkan ke ${res.site_url}`);
      setSlotRefreshKey((k) => k + 1);
      void loadAll(projectId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menerbitkan laman StayLoka.");
    }
  }

  async function handleCreateUnit(e: FormEvent) {
    e.preventDefault();
    if (!projectId) return;
    try {
      await createStayLokaUnit(projectId, {
        name: unitName.trim(),
        unit_type: unitType,
        bedrooms: Number(unitBedrooms || 1),
        max_guests: Number(unitMaxGuests || 4),
        weekday_rate_sen: parseMyrToSen(unitWeekday) ?? 28000,
        weekend_rate_sen: parseMyrToSen(unitWeekend) ?? 35000,
        image_url: unitImageUrl.trim() || null,
        google_maps_url: unitMapsUrl.trim() || null,
      });
      setUnitName("");
      setUnitImageUrl("");
      setUnitMapsUrl("");
      setNotice("Unit penginapan berjaya ditambah.");
      void loadAll(projectId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah unit.");
    }
  }

  async function handleBlockDates(e: FormEvent) {
    e.preventDefault();
    if (!projectId || !targetUnitId) return;
    try {
      const res = await blockStayLokaDates(projectId, targetUnitId, {
        start_date: blockStart,
        end_date: blockEnd,
        reason: blockReason,
      });
      setNotice(`${res.blocked_nights} malam berjaya disekat pada kalendar unit.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyekat tarikh.");
    }
  }

  async function handleAddSeason(e: FormEvent) {
    e.preventDefault();
    if (!projectId || !targetUnitId) return;
    try {
      await createStayLokaSeasonalRate(projectId, targetUnitId, {
        label: seasonLabel.trim(),
        start_date: seasonStart,
        end_date: seasonEnd,
        nightly_rate_sen: parseMyrToSen(seasonRate) ?? 40000,
      });
      setSeasonLabel("");
      setNotice("Harga khas musim berjaya disimpan.");
      void loadAll(projectId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah harga musim.");
    }
  }

  return (
    <StudioShell title="StayLoka v1.0 — Homestay & Chalet">
      <div className="space-y-5">
        <SuiteSlotQuotaBar
          refreshKey={slotRefreshKey}
          onSlotReleased={() => {
            if (projectId) void loadAll(projectId);
          }}
        />
        {/* Module Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full border border-[#E2E8E5] bg-white p-1">
            <Link
              to="/studio/modul"
              className="rounded-full px-4 py-1.5 text-xs font-semibold text-[#52525B] hover:text-[#111827]"
            >
              E-Commerce &amp; F&amp;B
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#075B46] px-4 py-1.5 text-xs font-bold text-white">
              <Home size={13} aria-hidden="true" />
              StayLoka v1.0 (Homestay)
            </span>
            <Link
              to="/studio/servisloka"
              className="rounded-full px-4 py-1.5 text-xs font-semibold text-[#52525B] hover:text-[#0E746D]"
            >
              ServisLoka v1.0 (Aircond)
            </Link>
            <Link
              to="/studio/autopro"
              className="rounded-full px-4 py-1.5 text-xs font-semibold text-[#52525B] hover:text-[#F06418]"
            >
              AutoPro Garage v1.0
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {projects.length > 0 ? (
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="h-9 rounded-full border border-[#E2E8E5] bg-white px-3 text-xs font-semibold"
              >
                {projects.map((p) => (
                  <option key={p.project_id} value={p.project_id}>{p.display_name}</option>
                ))}
              </select>
            ) : null}
            <a
              href="/stayloka-demo"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#075B46]/30 bg-white px-4 text-xs font-semibold text-[#075B46]"
            >
              <ExternalLink size={13} aria-hidden="true" />
              Lihat Demo StayLoka
            </a>
          </div>
        </div>

        {error ? <Alert tone="danger">{error}</Alert> : null}
        {notice ? <Alert tone="success">{notice}</Alert> : null}

        {/* Publish Bar */}
        {property ? (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#075B46]/30 bg-white p-4">
            <div>
              <div className="text-sm font-bold text-[#17211D]">
                {property.property_name} · Template Pelancongan #1 (v{property.template_version})
              </div>
              <div className="text-xs text-[#66736D]">
                {property.published_url ? (
                  <>
                    Live di{" "}
                    <a href={property.published_url} target="_blank" rel="noreferrer" className="font-semibold text-[#075B46] underline">
                      {property.published_url}
                    </a>
                  </>
                ) : "Belum diterbitkan ke subdomain."}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!property.published_url ? (
                <input
                  value={pubSlug}
                  onChange={(e) => setPubSlug(e.target.value)}
                  placeholder="cth. chalettasik"
                  className="h-9 rounded-full border border-[#E2E8E5] px-3 text-xs"
                />
              ) : null}
              <button
                type="button"
                onClick={() => void handlePublish()}
                className="h-9 rounded-full bg-[#C94F24] px-5 text-xs font-bold text-white hover:bg-[#A83E19]"
              >
                Terbitkan 1-Klik
              </button>
            </div>
          </section>
        ) : null}

        {/* Tabs */}
        <div className="flex gap-2 border-b border-[#E2E8E5]">
          {([
            ["settings", "Tetapan & Polisi"],
            ["units", `Unit & Kalendar (${units.length})`],
            ["bookings", `Tempahan (${bookings.length})`],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`border-b-2 px-4 py-2.5 text-sm font-bold ${
                tab === id
                  ? "border-[#075B46] text-[#075B46]"
                  : "border-transparent text-[#66736D] hover:text-[#17211D]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? <p className="text-sm text-[#66736D]">Memuatkan…</p> : null}

        {tab === "settings" && property ? (
          <form onSubmit={(e) => void handleSaveProperty(e)} className="grid gap-4 rounded-2xl border border-[#E2E8E5] bg-white p-5 md:grid-cols-2">
            <label className="text-xs font-bold">
              Nama Penginapan
              <input value={property.property_name} onChange={(e) => setProperty({ ...property, property_name: e.target.value })} className="mt-1 w-full rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm font-normal" />
            </label>
            <label className="text-xs font-bold">
              Warna Jenama (Hex)
              <input value={property.primary_color} onChange={(e) => setProperty({ ...property, primary_color: e.target.value })} className="mt-1 w-full rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm font-normal" />
            </label>
            <label className="text-xs font-bold">
              Deposit (%)
              <input type="number" min={0} max={100} value={property.deposit_percent} onChange={(e) => setProperty({ ...property, deposit_percent: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm font-normal" />
            </label>
            <label className="text-xs font-bold">
              Tempoh Pegangan Sementara (Minit)
              <input type="number" min={5} max={60} value={property.hold_minutes} onChange={(e) => setProperty({ ...property, hold_minutes: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm font-normal" />
            </label>
            <label className="text-xs font-bold">
              No. WhatsApp Pemilik
              <input value={property.whatsapp_number ?? ""} onChange={(e) => setProperty({ ...property, whatsapp_number: e.target.value })} placeholder="+60123456789" className="mt-1 w-full rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm font-normal" />
            </label>
            <label className="text-xs font-bold">
              Pautan Google Maps Utama
              <input value={property.google_maps_url ?? ""} onChange={(e) => setProperty({ ...property, google_maps_url: e.target.value })} placeholder="https://maps.google.com/..." className="mt-1 w-full rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm font-normal" />
            </label>
            <label className="text-xs font-bold md:col-span-2">
              Webhook WhatsApp Automatik (n8n.vividai.my — pilihan)
              <input value={property.whatsapp_webhook_url ?? ""} onChange={(e) => setProperty({ ...property, whatsapp_webhook_url: e.target.value })} placeholder="https://n8n.vividai.my/webhook/..." className="mt-1 w-full rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm font-normal" />
            </label>
            <label className="text-xs font-bold md:col-span-2">
              Alamat Penginapan
              <input value={property.address ?? ""} onChange={(e) => setProperty({ ...property, address: e.target.value })} className="mt-1 w-full rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm font-normal" />
            </label>
            <div className="space-y-1.5 md:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold">Gambar Banner Hero</label>
                <SuiteAiImageButton
                  slot="hero"
                  projectId={projectId}
                  defaultSubject={`${property.property_name} — ${property.hero_title || "homestay chalet tenang di Malaysia"}`}
                  brandColor={property.primary_color}
                  quota={aiQuota}
                  onQuotaRefresh={refreshAiQuota}
                  onSelectImage={(url) => {
                    setProperty({ ...property, hero_image_url: url });
                    setNotice("Gambar hero AI dipasang. Klik 'Simpan Tetapan' untuk menyimpan.");
                  }}
                />
              </div>
              <input
                value={property.hero_image_url ?? ""}
                onChange={(e) => setProperty({ ...property, hero_image_url: e.target.value })}
                placeholder="https://... atau klik Jana AI"
                className="w-full rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm font-normal"
              />
            </div>
            <label className="text-xs font-bold md:col-span-2">
              Polisi Pembatalan
              <textarea rows={2} value={property.cancellation_policy ?? ""} onChange={(e) => setProperty({ ...property, cancellation_policy: e.target.value })} className="mt-1 w-full rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm font-normal" />
            </label>
            <div className="md:col-span-2">
              <button type="submit" className="rounded-full bg-[#075B46] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#054535]">
                Simpan Tetapan
              </button>
            </div>
          </form>
        ) : null}

        {tab === "units" ? (
          <div className="space-y-5">
            <form onSubmit={(e) => void handleCreateUnit(e)} className="grid gap-3 rounded-2xl border border-[#E2E8E5] bg-white p-5 md:grid-cols-4">
              <h3 className="text-sm font-extrabold md:col-span-4">Tambah Unit Penginapan Baharu</h3>
              <input required placeholder="Nama unit (cth. Chalet Tasik)" value={unitName} onChange={(e) => setUnitName(e.target.value)} className="rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm" />
              <select value={unitType} onChange={(e) => setUnitType(e.target.value)} className="rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm">
                <option value="Chalet">Chalet</option>
                <option value="Homestay">Homestay</option>
                <option value="Villa">Villa</option>
              </select>
              <input type="number" min={0} placeholder="Bilik tidur" value={unitBedrooms} onChange={(e) => setUnitBedrooms(e.target.value)} className="rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm" />
              <input type="number" min={1} placeholder="Maks tetamu" value={unitMaxGuests} onChange={(e) => setUnitMaxGuests(e.target.value)} className="rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm" />
              <input placeholder="Kadar Hari Biasa (RM)" value={unitWeekday} onChange={(e) => setUnitWeekday(e.target.value)} className="rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm" />
              <input placeholder="Kadar Hujung Minggu (RM)" value={unitWeekend} onChange={(e) => setUnitWeekend(e.target.value)} className="rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm" />
              <div className="flex items-center gap-1.5">
                <input placeholder="URL Gambar Utama (R2)" value={unitImageUrl} onChange={(e) => setUnitImageUrl(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm" />
                <SuiteAiImageButton
                  slot="product"
                  projectId={projectId}
                  defaultSubject={`${unitName || "Chalet homestay"} — ${unitType} moden dan selesa di Malaysia`}
                  brandColor={property?.primary_color}
                  quota={aiQuota}
                  onQuotaRefresh={refreshAiQuota}
                  onSelectImage={(url) => {
                    setUnitImageUrl(url);
                    setNotice("Gambar unit AI dipasang.");
                  }}
                />
              </div>
              <input placeholder="Pautan Google Maps Unit" value={unitMapsUrl} onChange={(e) => setUnitMapsUrl(e.target.value)} className="rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm" />
              <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#075B46] px-4 py-2 text-xs font-bold text-white md:col-span-4 md:w-fit">
                <Plus size={14} aria-hidden="true" /> Tambah Unit
              </button>
            </form>

            <div className="grid gap-3 md:grid-cols-2">
              {units.map((u) => (
                <article key={u.id} className="flex items-start justify-between gap-3 rounded-2xl border border-[#E2E8E5] bg-white p-4">
                  <div>
                    <div className="text-xs font-bold text-[#075B46]">{u.unit_type}</div>
                    <h4 className="text-base font-extrabold">{u.name}</h4>
                    <p className="text-xs text-[#66736D]">
                      {u.bedrooms} bilik · Maks {u.max_guests} tetamu · {formatMyrFromSen(u.weekday_rate_sen)} / {formatMyrFromSen(u.weekend_rate_sen)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteStayLokaUnit(projectId, u.id).then(() => loadAll(projectId)).catch((e: Error) => setError(e.message))}
                    className="rounded-lg p-2 text-[#DC2626] hover:bg-red-50"
                    aria-label={`Padam ${u.name}`}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </article>
              ))}
            </div>

            {units.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                <form onSubmit={(e) => void handleBlockDates(e)} className="space-y-3 rounded-2xl border border-[#E2E8E5] bg-white p-5">
                  <h3 className="flex items-center gap-2 text-sm font-extrabold">
                    <CalendarDays size={16} aria-hidden="true" /> Sekat Tarikh (Tutup Kalendar)
                  </h3>
                  <select value={targetUnitId} onChange={(e) => setTargetUnitId(e.target.value)} className="w-full rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm">
                    {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input type="date" required value={blockStart} onChange={(e) => setBlockStart(e.target.value)} className="rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm" />
                    <input type="date" required value={blockEnd} onChange={(e) => setBlockEnd(e.target.value)} className="rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm" />
                  </div>
                  <input value={blockReason} onChange={(e) => setBlockReason(e.target.value)} placeholder="Sebab (cth. Penyelenggaraan)" className="w-full rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm" />
                  <button type="submit" className="rounded-full bg-[#C94F24] px-5 py-2 text-xs font-bold text-white">Sekat Tarikh</button>
                </form>

                <form onSubmit={(e) => void handleAddSeason(e)} className="space-y-3 rounded-2xl border border-[#E2E8E5] bg-white p-5">
                  <h3 className="text-sm font-extrabold">Harga Khas / Musim</h3>
                  <input required value={seasonLabel} onChange={(e) => setSeasonLabel(e.target.value)} placeholder="Label (cth. Cuti Sekolah)" className="w-full rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm" />
                  <div className="grid grid-cols-2 gap-2">
                    <input type="date" required value={seasonStart} onChange={(e) => setSeasonStart(e.target.value)} className="rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm" />
                    <input type="date" required value={seasonEnd} onChange={(e) => setSeasonEnd(e.target.value)} className="rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm" />
                  </div>
                  <input value={seasonRate} onChange={(e) => setSeasonRate(e.target.value)} placeholder="Kadar Semalam (RM)" className="w-full rounded-lg border border-[#E2E8E5] px-3 py-2 text-sm" />
                  <button type="submit" className="rounded-full bg-[#075B46] px-5 py-2 text-xs font-bold text-white">Simpan Harga Musim</button>
                </form>
              </div>
            ) : null}
          </div>
        ) : null}

        {tab === "bookings" ? (
          <div className="space-y-3">
            {bookings.length === 0 ? (
              <p className="rounded-2xl border border-[#E2E8E5] bg-white p-8 text-center text-sm text-[#66736D]">
                Belum ada rekod tempahan lagi.
              </p>
            ) : bookings.map((b) => (
              <article key={b.id} className="rounded-2xl border border-[#E2E8E5] bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <strong className="text-sm text-[#17211D]">{b.booking_number} · {b.unit?.name}</strong>
                    <div className="text-xs text-[#66736D]">
                      {b.guest_name} ({b.guest_phone}) · {b.check_in_date} → {b.check_out_date} ({b.nights_count} malam)
                    </div>
                  </div>
                  <span className="rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#C94F24]">
                    {b.status} · {b.payment_status}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span>Jumlah: <strong>{formatMyrFromSen(b.total_sen)}</strong></span>
                  <span>Deposit ({b.deposit_percent}%): <strong>{formatMyrFromSen(b.deposit_sen)}</strong></span>
                  <span>Baki: <strong>{formatMyrFromSen(b.balance_sen)}</strong></span>
                  <div className="ml-auto flex flex-wrap gap-2">
                    {b.whatsapp_guest_url ? (
                      <a href={b.whatsapp_guest_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-[#16A34A] px-3 py-1 font-bold text-[#166534]">
                        <MessageCircle size={13} aria-hidden="true" /> Hantar Maps (WA)
                      </a>
                    ) : null}
                    {!b.balance_paid_at ? (
                      <button type="button" onClick={() => void updateStayLokaBooking(projectId, b.id, "mark_balance_paid").then(() => loadAll(projectId))} className="rounded-full bg-[#075B46] px-3 py-1 font-bold text-white">
                        Tanda Baki Dibayar
                      </button>
                    ) : null}
                    {b.status !== "cancelled" ? (
                      <button type="button" onClick={() => void updateStayLokaBooking(projectId, b.id, "cancel").then(() => loadAll(projectId))} className="rounded-full border border-[#DC2626] px-3 py-1 font-bold text-[#DC2626]">
                        Batal
                      </button>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </div>
    </StudioShell>
  );
}
