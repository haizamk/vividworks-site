import { useEffect, useState, type FormEvent } from "react";
import { Car, ExternalLink, MessageCircle, Plus, Wrench } from "lucide-react";
import { Link } from "react-router-dom";
import { AUTOPRO_STATUSES, DEFAULT_AUTOPRO_WA_TEMPLATES, formatSenToMyr } from "../../../shared/autoProHelpers.mjs";
import { Alert } from "../../components/ui/Alert.tsx";
import { useBackendProjectList } from "../../hooks/useBackendProjectList.ts";
import {
  createAutoProBay,
  createAutoProMechanic,
  createAutoProQuotation,
  fetchAutoProCatalog,
  fetchAutoProCustomers,
  fetchAutoProJobs,
  fetchAutoProResources,
  fetchAutoProWorkshop,
  publishAutoProWorkshop,
  updateAutoProJob,
  updateAutoProSlot,
  updateAutoProWorkshop,
  type AutoProAdminJob,
  type AutoProCustomerRow,
  type AutoProMechanic,
  type AutoProSlot,
  type AutoProWorkBay,
  type AutoProWorkshop,
} from "../../lib/autoProApi.ts";
import { parseMyrToSen } from "../../lib/commerceApi.ts";
import { getActiveProjectId } from "../../lib/projectSession.ts";
import { StudioShell } from "./Shell.tsx";
import { SuiteSlotQuotaBar } from "./SuiteSlotQuotaBar.tsx";

type TabId = "jobs" | "board" | "quotes" | "customers" | "catalog" | "settings";

export function AutoProPage() {
  const { state: projectsState } = useBackendProjectList();
  const projects = projectsState.kind === "ready" ? projectsState.result.data : [];
  const [projectId, setProjectId] = useState(() => getActiveProjectId() ?? "");

  const [tab, setTab] = useState<TabId>("jobs");
  const [workshop, setWorkshop] = useState<AutoProWorkshop | null>(null);
  const [jobs, setJobs] = useState<AutoProAdminJob[]>([]);
  const [mechanics, setMechanics] = useState<AutoProMechanic[]>([]);
  const [bays, setBays] = useState<AutoProWorkBay[]>([]);
  const [customers, setCustomers] = useState<AutoProCustomerRow[]>([]);
  const [slots, setSlots] = useState<AutoProSlot[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [slotRefreshKey, setSlotRefreshKey] = useState(0);

  // Quick drafts
  const [mechName, setMechName] = useState("");
  const [mechSpec, setMechSpec] = useState("");
  const [bayName, setBayName] = useState("");
  const [pubSlug, setPubSlug] = useState("");
  const [fonnteToken, setFonnteToken] = useState("");

  // Quick quotation draft
  const [quoteJobId, setQuoteJobId] = useState("");
  const [quoteLabel, setQuoteLabel] = useState("Servis / Alat Ganti");
  const [quoteType, setQuoteType] = useState<"inspection" | "labour" | "part" | "addon">("part");
  const [quotePriceRm, setQuotePriceRm] = useState("150.00");
  const [quoteNote, setQuoteNote] = useState("");

  useEffect(() => {
    if (!projectId && projects.length > 0 && projects[0]) {
      setProjectId(projects[0].project_id);
    }
  }, [projectId, projects]);

  async function loadAll(pid: string) {
    if (!pid) return;
    setError(null);
    try {
      const [ws, j, res, cust, cat] = await Promise.all([
        fetchAutoProWorkshop(pid),
        fetchAutoProJobs(pid),
        fetchAutoProResources(pid),
        fetchAutoProCustomers(pid),
        fetchAutoProCatalog(pid),
      ]);
      setWorkshop(ws);
      setJobs(j.data);
      setMechanics(res.mechanics);
      setBays(res.bays);
      setCustomers(cust.data);
      setSlots(cat.slots);
      if (!quoteJobId && j.data[0]) setQuoteJobId(j.data[0].id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuatkan data AutoPro Garage.");
    }
  }

  useEffect(() => {
    if (projectId) void loadAll(projectId);
  }, [projectId]);

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    if (!workshop || !projectId) return;
    setError(null);
    setNotice(null);
    try {
      const payload: Record<string, unknown> = {
        workshop_name: workshop.workshop_name,
        primary_color: workshop.primary_color,
        hero_title: workshop.hero_title,
        hero_subtitle: workshop.hero_subtitle,
        phone: workshop.phone,
        email: workshop.email,
        whatsapp_number: workshop.whatsapp_number,
        whatsapp_enabled: workshop.whatsapp_enabled,
        notify_email: workshop.notify_email,
        wa_templates_json: workshop.wa_templates_json,
        operating_days: workshop.operating_days,
        operating_hours: workshop.operating_hours,
        service_areas: workshop.service_areas,
        max_daily_vehicles: workshop.max_daily_vehicles,
      };
      if (fonnteToken.trim()) payload.fonnte_token = fonnteToken.trim();
      const updated = await updateAutoProWorkshop(projectId, payload);
      setWorkshop(updated);
      setFonnteToken("");
      setNotice("Tetapan AutoPro Garage & templat WhatsApp berjaya disimpan.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan tetapan.");
    }
  }

  async function handlePublish() {
    if (!projectId) return;
    try {
      const res = await publishAutoProWorkshop(projectId, pubSlug || undefined);
      setNotice(`AutoPro Garage v1.0 diterbitkan di ${res.site_url}`);
      setSlotRefreshKey((k) => k + 1);
      void loadAll(projectId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menerbitkan laman.");
    }
  }

  async function handleSendQuote(e: FormEvent) {
    e.preventDefault();
    if (!projectId || !quoteJobId) return;
    try {
      await createAutoProQuotation(projectId, quoteJobId, {
        workshop_note: quoteNote || undefined,
        items: [{ item_type: quoteType, label: quoteLabel, qty: 1, unit_price_sen: parseMyrToSen(quotePriceRm) }],
      });
      setNotice("Sebut harga versi baharu berjaya dihantar untuk kelulusan pelanggan.");
      setQuoteNote("");
      void loadAll(projectId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghantar sebut harga.");
    }
  }

  return (
    <StudioShell title="AutoPro Garage — Bengkel & Pembaikan" activeProjectId={projectId || null}>
      <div className="space-y-5">
        <SuiteSlotQuotaBar
          refreshKey={slotRefreshKey}
          onSlotReleased={() => {
            if (projectId) void loadAll(projectId);
          }}
        />
        {/* GOSME Suite Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E3DC] bg-white p-3">
          <div className="flex flex-wrap gap-1.5">
            <Link to="/studio/modul" className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[#374151] hover:bg-[#F5F4F0]">
              Kedai / Sajian Moden
            </Link>
            <Link to="/studio/stayloka" className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[#374151] hover:bg-[#F5F4F0]">
              StayLoka
            </Link>
            <Link to="/studio/servisloka" className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[#374151] hover:bg-[#F5F4F0]">
              ServisLoka
            </Link>
            <span className="rounded-xl bg-[#F06418] px-3 py-1.5 text-xs font-bold text-white">
              AutoPro Garage · v1.0
            </span>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="h-9 rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] px-3 text-xs font-semibold"
            >
              {projects.map((p) => (
                <option key={p.project_id} value={p.project_id}>{p.display_name}</option>
              ))}
            </select>
            <Link
              to="/autopro-demo"
              target="_blank"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#FED7AA] bg-[#FFF7ED] px-3 text-xs font-bold text-[#C2410C]"
            >
              Demo Live <ExternalLink size={13} />
            </Link>
          </div>
        </div>

        {error ? <Alert tone="danger">{error}</Alert> : null}
        {notice ? <Alert tone="success">{notice}</Alert> : null}

        {/* 6 Management Tabs */}
        <div className="flex flex-wrap gap-2">
          {([
            ["jobs", "Tempahan & Kerja"],
            ["board", "Papan Bengkel"],
            ["quotes", "Sebut Harga"],
            ["customers", "Pelanggan & Kenderaan"],
            ["catalog", "Slot & Kapasiti"],
            ["settings", "Tetapan, WhatsApp & Terbit"],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                tab === id
                  ? "bg-[#141920] text-white"
                  : "border border-[#E5E3DC] bg-white text-[#374151] hover:bg-[#F5F4F0]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Tab 1: Tempahan & Kerja */}
        {tab === "jobs" ? (
          <div className="overflow-x-auto rounded-2xl border border-[#E5E3DC] bg-white p-4">
            {jobs.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#6B7280]">
                <Car size={24} className="mx-auto mb-2 text-[#F06418]" />
                Tiada rekod kerja lagi. Terbitkan laman bengkel untuk mula menerima tempahan.
              </div>
            ) : (
              <table className="w-full min-w-[880px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E3DC] text-[#6B7280]">
                    <th className="py-2 pr-3">No. Kerja / Plat</th>
                    <th className="py-2 pr-3">Pelanggan</th>
                    <th className="py-2 pr-3">Tarikh / Slot</th>
                    <th className="py-2 pr-3">Mekanik &amp; Bay</th>
                    <th className="py-2 pr-3">Status (11 Fasa)</th>
                    <th className="py-2">Bayaran &amp; WA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EFEA]">
                  {jobs.map((j) => (
                    <tr key={j.id}>
                      <td className="py-3 pr-3">
                        <div className="font-mono font-bold text-[#141920]">{j.job_number}</div>
                        <div className="text-[11px] font-semibold text-[#C2410C]">
                          {j.vehicle?.plate_number} · {j.vehicle?.brand} {j.vehicle?.model}
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-semibold">{j.customer?.name}</div>
                        <div className="text-[11px] text-[#6B7280]">{j.customer?.phone}</div>
                      </td>
                      <td className="py-3 pr-3">
                        <div>{j.preferred_date} · {j.slot_label}</div>
                        <div className="text-[11px] text-[#6B7280]">{j.package?.name}</div>
                      </td>
                      <td className="py-3 pr-3 space-y-1">
                        <select
                          value={j.mechanic_id || ""}
                          onChange={(e) => void updateAutoProJob(projectId, j.id, { mechanic_id: e.target.value || null, notify_whatsapp: false }).then(() => loadAll(projectId))}
                          className="h-7 w-full rounded border border-[#E5E3DC] px-1.5 text-[11px]"
                        >
                          <option value="">- Mekanik -</option>
                          {mechanics.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                        </select>
                        <select
                          value={j.bay_id || ""}
                          onChange={(e) => void updateAutoProJob(projectId, j.id, { bay_id: e.target.value || null, notify_whatsapp: false }).then(() => loadAll(projectId))}
                          className="h-7 w-full rounded border border-[#E5E3DC] px-1.5 text-[11px]"
                        >
                          <option value="">- Work Bay -</option>
                          {bays.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                        </select>
                      </td>
                      <td className="py-3 pr-3">
                        <select
                          value={j.status}
                          onChange={(e) => void updateAutoProJob(projectId, j.id, { status: e.target.value, notify_whatsapp: true }).then(() => loadAll(projectId))}
                          className="h-8 rounded-lg border border-[#E5E3DC] px-2 text-[11px] font-semibold"
                        >
                          {AUTOPRO_STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                        </select>
                      </td>
                      <td className="py-3 space-y-1">
                        <button
                          type="button"
                          onClick={() => void updateAutoProJob(projectId, j.id, { mark_paid: true, notify_whatsapp: false }).then(() => loadAll(projectId))}
                          className={`block rounded px-2 py-1 text-[10.5px] font-bold ${j.payment_status === "paid" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-900"}`}
                        >
                          {j.payment_status === "paid" ? "Dibayar (Bengkel)" : "Tanda Bayar"}
                        </button>
                        {j.whatsapp_guest_url ? (
                          <a href={j.whatsapp_guest_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-bold text-[#C2410C]">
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

        {/* Tab 2: Papan Bengkel (Mekanik & Bay) */}
        {tab === "board" ? (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-[#E5E3DC] bg-white p-5">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#141920]"><Wrench size={15} className="text-[#F06418]" /> Senarai Mekanik</h2>
              {mechanics.map((m) => (
                <div key={m.id} className="rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] px-3 py-2 text-xs">
                  <strong>{m.name}</strong> <span className="text-[#6B7280]">· {m.specialty || "Umum"}</span>
                </div>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!mechName.trim()) return;
                  void createAutoProMechanic(projectId, { name: mechName, specialty: mechSpec }).then(() => {
                    setMechName("");
                    setMechSpec("");
                    void loadAll(projectId);
                  });
                }}
                className="flex gap-2 pt-2"
              >
                <input value={mechName} onChange={(e) => setMechName(e.target.value)} placeholder="Nama mekanik" className="h-9 flex-1 rounded-xl border border-[#E5E3DC] px-3 text-xs" required />
                <input value={mechSpec} onChange={(e) => setMechSpec(e.target.value)} placeholder="Kepakaran" className="h-9 w-36 rounded-xl border border-[#E5E3DC] px-3 text-xs" />
                <button type="submit" className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#F06418] px-3 text-xs font-bold text-white"><Plus size={14} /> Tambah</button>
              </form>
            </div>

            <div className="space-y-3 rounded-2xl border border-[#E5E3DC] bg-white p-5">
              <h2 className="text-sm font-extrabold text-[#141920]">Work Bay Bengkel (Pilihan)</h2>
              {bays.map((b) => (
                <div key={b.id} className="rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] px-3 py-2 text-xs">
                  <strong>{b.name}</strong> <span className="text-[#6B7280]">· {b.bay_type}</span>
                </div>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!bayName.trim()) return;
                  void createAutoProBay(projectId, { name: bayName }).then(() => {
                    setBayName("");
                    void loadAll(projectId);
                  });
                }}
                className="flex gap-2 pt-2"
              >
                <input value={bayName} onChange={(e) => setBayName(e.target.value)} placeholder="Cth: Bay 3 (Aircond)" className="h-9 flex-1 rounded-xl border border-[#E5E3DC] px-3 text-xs" required />
                <button type="submit" className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#141920] px-3 text-xs font-bold text-white"><Plus size={14} /> Tambah</button>
              </form>
            </div>
          </div>
        ) : null}

        {/* Tab 3: Sebut Harga Berversi */}
        {tab === "quotes" ? (
          <form onSubmit={handleSendQuote} className="max-w-xl space-y-3 rounded-2xl border border-[#E5E3DC] bg-white p-5">
            <h2 className="text-sm font-extrabold text-[#141920]">Hantar Sebut Harga Versi Baharu</h2>
            <select value={quoteJobId} onChange={(e) => setQuoteJobId(e.target.value)} className="h-9 w-full rounded-xl border border-[#E5E3DC] px-3 text-xs" required>
              <option value="">-- Pilih Kerja / Plat --</option>
              {jobs.map((j) => <option key={j.id} value={j.id}>{j.job_number} · {j.vehicle?.plate_number}</option>)}
            </select>
            <div className="grid grid-cols-3 gap-2">
              <select value={quoteType} onChange={(e) => setQuoteType(e.target.value as "inspection" | "labour" | "part" | "addon")} className="h-9 rounded-xl border border-[#E5E3DC] px-2 text-xs">
                <option value="inspection">Pemeriksaan</option>
                <option value="labour">Upah</option>
                <option value="part">Alat Ganti</option>
                <option value="addon">Tambahan</option>
              </select>
              <input value={quoteLabel} onChange={(e) => setQuoteLabel(e.target.value)} placeholder="Item" className="h-9 rounded-xl border border-[#E5E3DC] px-3 text-xs" required />
              <input value={quotePriceRm} onChange={(e) => setQuotePriceRm(e.target.value)} placeholder="RM" className="h-9 rounded-xl border border-[#E5E3DC] px-3 text-xs" required />
            </div>
            <textarea value={quoteNote} onChange={(e) => setQuoteNote(e.target.value)} rows={2} placeholder="Nota jaminan / tempoh kerja" className="w-full rounded-xl border border-[#E5E3DC] px-3 py-2 text-xs" />
            <button type="submit" className="h-10 rounded-xl bg-[#F06418] px-5 text-xs font-bold text-white">Hantar Sebut Harga ke Pelanggan</button>
          </form>
        ) : null}

        {/* Tab 4: Pelanggan & Kenderaan */}
        {tab === "customers" ? (
          <div className="space-y-3 rounded-2xl border border-[#E5E3DC] bg-white p-5">
            <h2 className="text-sm font-extrabold text-[#141920]">Direktori Pelanggan &amp; Pelbagai Kenderaan</h2>
            {customers.length === 0 ? (
              <p className="text-xs text-[#6B7280]">Tiada rekod pelanggan lagi.</p>
            ) : customers.map((c) => (
              <div key={c.id} className="rounded-xl border border-[#E5E3DC] p-3 text-xs">
                <div className="font-bold">{c.name} <span className="font-normal text-[#6B7280]">· {c.phone}</span></div>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {c.vehicles.map((v) => (
                    <span key={v.id} className="rounded-lg bg-[#FFF7ED] px-2.5 py-1 text-[11px] font-semibold text-[#9A3412]">
                      {v.plate_number} · {v.brand} {v.model} ({v.latest_mileage ? `${v.latest_mileage.toLocaleString()} km` : "—"}) · {v.jobs?.length || 0} rekod
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {/* Tab 5: Slot & Kapasiti */}
        {tab === "catalog" ? (
          <div className="space-y-3 rounded-2xl border border-[#E5E3DC] bg-white p-5">
            <h2 className="text-sm font-extrabold text-[#141920]">Kapasiti Slot Masa Bengkel</h2>
            {slots.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] px-4 py-3 text-xs">
                <span className="font-bold">{s.label} ({s.start_time} – {s.end_time})</span>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={s.capacity}
                  onChange={(e) => {
                    const cap = Math.max(1, Number(e.target.value || 1));
                    setSlots((prev) => prev.map((x) => x.id === s.id ? { ...x, capacity: cap } : x));
                    void updateAutoProSlot(projectId, s.id, { capacity: cap });
                  }}
                  className="h-8 w-16 rounded border border-[#E5E3DC] bg-white text-center text-xs"
                />
              </div>
            ))}
          </div>
        ) : null}

        {/* Tab 6: Tetapan, Templat WhatsApp, Fonnte & Terbit */}
        {tab === "settings" && workshop ? (
          <div className="grid gap-5 lg:grid-cols-3">
            <form onSubmit={handleSaveSettings} className="space-y-3 rounded-2xl border border-[#E5E3DC] bg-white p-5 lg:col-span-2">
              <h2 className="text-sm font-extrabold text-[#141920]">Profil Bengkel &amp; WhatsApp Hibrid (Pilihan 3 + BYO Fonnte)</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold">Nama Bengkel
                  <input value={workshop.workshop_name} onChange={(e) => setWorkshop({ ...workshop, workshop_name: e.target.value })} className="mt-1 h-9 w-full rounded-xl border border-[#E5E3DC] px-3 text-xs" />
                </label>
                <label className="text-xs font-semibold">Had Kenderaan Sehari
                  <input type="number" min={1} max={200} value={workshop.max_daily_vehicles} onChange={(e) => setWorkshop({ ...workshop, max_daily_vehicles: Number(e.target.value || 12) })} className="mt-1 h-9 w-full rounded-xl border border-[#E5E3DC] px-3 text-xs" />
                </label>
                <label className="text-xs font-semibold">No. WhatsApp
                  <input value={workshop.whatsapp_number || ""} onChange={(e) => setWorkshop({ ...workshop, whatsapp_number: e.target.value })} className="mt-1 h-9 w-full rounded-xl border border-[#E5E3DC] px-3 text-xs" />
                </label>
                <label className="text-xs font-semibold">Token API Fonnte (BYO · Pilihan)
                  <input type="password" value={fonnteToken} onChange={(e) => setFonnteToken(e.target.value)} placeholder={workshop.has_fonnte_token ? "Disimpan (isi jika mahu tukar)" : "Kosongkan jika guna wa.me"} className="mt-1 h-9 w-full rounded-xl border border-[#E5E3DC] px-3 text-xs" />
                </label>
              </div>
              <label className="block text-xs font-semibold">
                Templat Mesej: Sebut Harga &amp; Kelulusan ({`{{nama}}, {{plat}}, {{jumlah}}, {{pautan_tracking}}`})
                <textarea
                  rows={3}
                  value={workshop.wa_templates_json?.quote_approval_request ?? DEFAULT_AUTOPRO_WA_TEMPLATES.quote_approval_request}
                  onChange={(e) => setWorkshop({
                    ...workshop,
                    wa_templates_json: { ...workshop.wa_templates_json, quote_approval_request: e.target.value },
                  })}
                  className="mt-1 w-full rounded-xl border border-[#E5E3DC] px-3 py-2 text-xs"
                />
              </label>
              <button type="submit" className="h-10 rounded-xl bg-[#F06418] px-5 text-xs font-bold text-white">Simpan Tetapan</button>
            </form>

            <div className="space-y-3 rounded-2xl border border-[#FED7AA] bg-[#FFF7ED] p-5">
              <h2 className="text-sm font-extrabold text-[#141920]">Terbitkan 1-Klik</h2>
              <p className="text-xs text-[#9A3412]">Terbitkan template <strong>AutoPro Garage v1.0</strong> terus ke subdomain anda.</p>
              <input value={pubSlug} onChange={(e) => setPubSlug(e.target.value)} placeholder={workshop.published_slug || "cth: bengkelautopro"} className="h-9 w-full rounded-xl border border-[#FED7AA] bg-white px-3 text-xs" />
              <button type="button" onClick={() => void handlePublish()} className="h-10 w-full rounded-xl bg-[#141920] text-xs font-bold text-white">Terbitkan Sekarang</button>
              {workshop.published_url ? (
                <a href={workshop.published_url} target="_blank" rel="noreferrer" className="block text-center text-xs font-bold text-[#C2410C] underline">Lihat Laman Live →</a>
              ) : null}
              <p className="text-[11px] text-[#7C2D12]">Pembayaran ditetapkan kepada <strong>Bayar di Bengkel sahaja</strong> ({formatSenToMyr(0)} deposit awal).</p>
            </div>
          </div>
        ) : null}
      </div>
    </StudioShell>
  );
}
