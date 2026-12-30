import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowRight,
  CalendarDays,
  Car,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Disc,
  Laptop,
  Lock,
  MapPin,
  Menu,
  MessageCircle,
  Search,
  ShieldCheck,
  Snowflake,
  Upload,
  UserCheck,
  Wrench,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  DEFAULT_AUTOPRO_WA_TEMPLATES,
  MALAYSIA_CAR_BRANDS,
  buildAutoProWhatsAppUrl,
  formatSenToMyr,
  getAutoProProgressPercent,
  getAutoProStatusLabel,
  isQuotationExpired,
  normalizePhoneDigits,
  normalizePlateNumber,
  renderWhatsAppTemplate,
} from "../../../shared/autoProHelpers.mjs";
import { laravelIdentityApiBase } from "../../lib/identityApi.ts";
import {
  DEMO_AUTOPRO_FULL_TRACKING,
  DEMO_AUTOPRO_SAFE_SUMMARY,
  DEMO_AUTOPRO_SLOTS,
  DEMO_PHONE_LAST4,
  type AutoProCategoryItem,
  type AutoProFullTracking,
  type AutoProPackageItem,
  type AutoProSafeSummary,
  type AutoProSlotItem,
  type AutoProWorkshopConfig,
} from "./demoAutoProData.ts";
import "./autopro.css";

type Props = {
  mode: "demo" | "live";
  slug: string;
  workshop: AutoProWorkshopConfig;
  categories: AutoProCategoryItem[];
  packages: AutoProPackageItem[];
  slots?: AutoProSlotItem[];
  showPreviewBanner?: boolean;
  initialTracking?: AutoProFullTracking | null;
};

function CategoryIcon({ iconKey }: { iconKey: string }) {
  if (iconKey === "laptop") return <Laptop size={16} aria-hidden="true" />;
  if (iconKey === "disc") return <Disc size={16} aria-hidden="true" />;
  if (iconKey === "snowflake") return <Snowflake size={16} aria-hidden="true" />;
  return <Wrench size={16} aria-hidden="true" />;
}

function defaultTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

const QUOTE_TYPE_LABEL: Record<string, string> = {
  inspection: "Pemeriksaan",
  labour: "Upah",
  part: "Alat Ganti",
  addon: "Tambahan",
};

export function AutoProStorefront({
  mode,
  slug,
  workshop,
  categories,
  packages,
  slots: initialSlots,
  showPreviewBanner = false,
  initialTracking = null,
}: Props) {
  const apiBase = laravelIdentityApiBase();
  const baseSlots = initialSlots && initialSlots.length > 0 ? initialSlots : DEMO_AUTOPRO_SLOTS;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Dialog refs
  const bookDlgRef = useRef<HTMLDialogElement>(null);
  const trackDlgRef = useRef<HTMLDialogElement>(null);

  // Inline 6-field booking form (100% matching Master Mockup)
  const [vehicleType, setVehicleType] = useState("Kereta");
  const [brand, setBrand] = useState("Honda");
  const [model, setModel] = useState("Civic");
  const [plateNumber, setPlateNumber] = useState("");
  const [pkgId, setPkgId] = useState<string>(packages[0]?.id ?? "");
  const [preferredDate, setPreferredDate] = useState<string>(
    mode === "demo" ? "2027-01-17" : defaultTomorrowIso(),
  );
  const [slots, setSlots] = useState<AutoProSlotItem[]>(baseSlots);
  const [dailyRemaining, setDailyRemaining] = useState<number | null>(null);
  const [dateBlockedMsg, setDateBlockedMsg] = useState<string | null>(null);
  const [slotId, setSlotId] = useState<string>(
    baseSlots.find((s) => s.available !== false)?.id ?? baseSlots[0]?.id ?? "",
  );

  // Step-2 modal fields
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [mileage, setMileage] = useState("");
  const [problemDesc, setProblemDesc] = useState("");
  const [damagePhotos, setDamagePhotos] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bookError, setBookError] = useState<string | null>(null);
  const [bookResult, setBookResult] = useState<{
    job: AutoProFullTracking;
    whatsappUrl: string | null;
    notificationStatus: string;
  } | null>(null);

  // Tracking & PDPA 4-digit unlock state
  const [lookupInput, setLookupInput] = useState("");
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [safeSummary, setSafeSummary] = useState<AutoProSafeSummary | null>(null);
  const [unlockLast4, setUnlockLast4] = useState("");
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [fullTracking, setFullTracking] = useState<AutoProFullTracking | null>(initialTracking);
  const [quoteBusy, setQuoteBusy] = useState(false);

  const selectedPkg = useMemo(
    () => packages.find((p) => p.id === pkgId) ?? packages[0] ?? null,
    [packages, pkgId],
  );

  const brandModels = useMemo(() => {
    const map = MALAYSIA_CAR_BRANDS as Record<string, readonly string[]>;
    return Object.entries(map).flatMap(([b, ms]) => ms.map((m) => ({ brand: b, model: m, label: `${b} ${m}` })));
  }, []);

  const waDigits = normalizePhoneDigits(workshop.whatsapp_number);
  const waDirectUrl = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(`Halo ${workshop.workshop_name}, saya ingin bertanya mengenai servis kenderaan.`)}`
    : "#";

  // Refresh live slot + daily vehicle capacity when date changes
  useEffect(() => {
    if (mode !== "live" || !preferredDate || !apiBase) return;
    let cancelled = false;
    setDateBlockedMsg(null);
    fetch(
      `${apiBase}/api/public/autopro/${encodeURIComponent(slug)}/availability?date=${encodeURIComponent(preferredDate)}`,
      { headers: { Accept: "application/json" } },
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { blocked?: boolean; block_reason?: string; daily_remaining?: number; slots?: AutoProSlotItem[] } | null) => {
        if (cancelled || !j) return;
        if (typeof j.daily_remaining === "number") setDailyRemaining(j.daily_remaining);
        if (j.blocked) setDateBlockedMsg(j.block_reason || "Bengkel ditutup / hari cuti pada tarikh ini.");
        if (Array.isArray(j.slots) && j.slots.length > 0) {
          setSlots(j.slots);
          const firstAvail = j.slots.find((s) => s.available !== false);
          if (firstAvail && !j.slots.some((s) => s.id === slotId && s.available !== false)) {
            setSlotId(firstAvail.id);
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [mode, slug, preferredDate, apiBase]);

  // Auto-open tracking modal on direct `/autopro/:slug/jejak/:token` link
  useEffect(() => {
    if (initialTracking) {
      setFullTracking(initialTracking);
      setSafeSummary(null);
      if (trackDlgRef.current && !trackDlgRef.current.open) {
        trackDlgRef.current.showModal();
      }
    }
  }, [initialTracking]);

  function openBookingStep2(e?: FormEvent) {
    if (e) e.preventDefault();
    setBookError(null);
    setBookResult(null);
    bookDlgRef.current?.showModal();
  }

  function handleSelectCategory(cat: AutoProCategoryItem) {
    const matched = packages.find((p) => p.category_id === cat.id);
    if (matched) setPkgId(matched.id);
    const el = document.getElementById("tempahan");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }

  async function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (damagePhotos.length >= 5) {
      setBookError("Maksimum 5 gambar kerosakan sahaja dibenarkan.");
      return;
    }
    setBookError(null);

    if (mode === "demo") {
      setDamagePhotos((prev) => [...prev, URL.createObjectURL(file)]);
      e.target.value = "";
      return;
    }

    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`${apiBase}/api/public/autopro/${encodeURIComponent(slug)}/damage-photos`, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: fd,
      });
      const json = (await res.json().catch(() => ({}))) as { url?: string; message?: string };
      if (!res.ok || !json.url) throw new Error(json.message || "Gagal memuat naik gambar.");
      setDamagePhotos((prev) => [...prev, json.url!]);
    } catch (err) {
      setBookError(err instanceof Error ? err.message : "Gagal memuat naik gambar.");
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  }

  async function handleSubmitFinalBooking(e: FormEvent) {
    e.preventDefault();
    if (!selectedPkg) return;
    const cleanPlate = plateNumber.trim().toUpperCase();
    if (normalizePlateNumber(cleanPlate).length < 2) {
      setBookError("Sila masukkan nombor pendaftaran kenderaan yang sah (cth. ABC1234).");
      return;
    }

    setBookError(null);
    setSubmitting(true);
    const chosenSlot = slots.find((s) => s.id === slotId);

    if (mode === "demo") {
      const ref = `APG-DEMO-${String(Math.floor(1000 + Math.random() * 9000))}`;
      const isAuto = selectedPkg.confirmation_mode === "auto_confirm";
      const status = isAuto ? "confirmed" : "request_received";
      const demoJob: AutoProFullTracking = {
        job_number: ref,
        tracking_token: `demo-${ref}`,
        plate_number: cleanPlate,
        vehicle_label: `${brand} ${model}`.trim(),
        vehicle_type: vehicleType,
        mileage_at_service: mileage ? Number(mileage) : null,
        service_name: selectedPkg.name,
        preferred_date: preferredDate,
        slot_label: chosenSlot?.label ?? "11.00 pagi",
        confirmation_mode: selectedPkg.confirmation_mode,
        status,
        status_label: getAutoProStatusLabel(status),
        progress_percent: getAutoProProgressPercent(status),
        payment_status: "unpaid",
        mechanic_name: null,
        bay_name: null,
        problem_description: problemDesc || null,
        diagnosis_notes: null,
        estimated_total_sen: selectedPkg.base_price_sen,
        approved_total_sen: 0,
        updated_at: new Date().toISOString(),
        quotations: [],
        status_logs: [
          {
            id: "dl-1",
            to_status: "request_received",
            to_status_label: "Permohonan Diterima",
            actor_name: customerName || "Pelanggan",
            note: `Permohonan tempahan kenderaan ${cleanPlate} diterima.`,
            created_at: new Date().toISOString(),
          },
          ...(isAuto
            ? [
                {
                  id: "dl-2",
                  to_status: "confirmed",
                  to_status_label: "Tempahan Disahkan",
                  actor_name: "Sistem AutoPro",
                  note: "Slot servis berkala disahkan secara automatik dan dikunci dalam jadual.",
                  created_at: new Date().toISOString(),
                },
              ]
            : []),
        ],
      };
      const msg = renderWhatsAppTemplate(
        isAuto ? DEFAULT_AUTOPRO_WA_TEMPLATES.confirmed : DEFAULT_AUTOPRO_WA_TEMPLATES.request_received,
        {
          nama: customerName || "Pelanggan",
          bengkel: workshop.workshop_name,
          plat: cleanPlate,
          no_rujukan: ref,
          servis: selectedPkg.name,
          tarikh: `${preferredDate} · ${chosenSlot?.label ?? ""}`,
          pautan_tracking: window.location.href,
        },
      );
      setBookResult({
        job: demoJob,
        whatsappUrl: buildAutoProWhatsAppUrl(workshop.whatsapp_number, msg),
        notificationStatus: "manual_link",
      });
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch(`${apiBase}/api/public/autopro/${encodeURIComponent(slug)}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          package_id: selectedPkg.id,
          time_slot_id: slotId,
          preferred_date: preferredDate,
          vehicle_type: vehicleType,
          brand,
          model,
          plate_number: cleanPlate,
          mileage: mileage ? Number(mileage) : null,
          customer_name: customerName,
          customer_phone: customerPhone,
          customer_email: customerEmail || null,
          problem_description: problemDesc || null,
          damage_photo_urls: damagePhotos,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        message?: string;
        job?: AutoProFullTracking;
        whatsapp_url?: string | null;
        notification_status?: string;
      };
      if (!res.ok || !json.job) throw new Error(json.message || "Gagal menghantar tempahan.");
      setBookResult({
        job: json.job,
        whatsappUrl: json.whatsapp_url ?? null,
        notificationStatus: json.notification_status ?? "manual_link",
      });
    } catch (err) {
      setBookError(err instanceof Error ? err.message : "Gagal menghantar tempahan.");
    } finally {
      setSubmitting(false);
    }
  }

  async function runLookup(queryRaw: string, last4?: string) {
    const q = queryRaw.trim().toUpperCase();
    if (!q) return;
    setLookupError(null);
    setUnlockError(null);

    if (mode === "demo") {
      const qNorm = normalizePlateNumber(q);
      const isMatch =
        q === "APG-250117-0008" ||
        qNorm === "WXY1234" ||
        qNorm === "ABC1234" ||
        (bookResult && (q === bookResult.job.job_number || qNorm === normalizePlateNumber(bookResult.job.plate_number)));

      if (!isMatch) {
        setLookupError("Untuk demo, cuba plat WXY 1234 atau rujukan APG-250117-0008.");
        return;
      }

      if (last4 && last4.trim() !== "") {
        if (last4.replace(/\D+/g, "") === DEMO_PHONE_LAST4) {
          setSafeSummary(null);
          setFullTracking(DEMO_AUTOPRO_FULL_TRACKING);
        } else {
          setUnlockError("4 digit terakhir tidak sepadan. (Kod demo: 6789)");
        }
        return;
      }

      setFullTracking(null);
      setSafeSummary(DEMO_AUTOPRO_SAFE_SUMMARY);
      trackDlgRef.current?.showModal();
      return;
    }

    setLookupBusy(true);
    try {
      const res = await fetch(`${apiBase}/api/public/autopro/${encodeURIComponent(slug)}/lookup`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ query: q, phone_last4: last4 || null }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        message?: string;
        verified?: boolean;
        error_hint?: string | null;
        summary?: AutoProSafeSummary;
        job?: AutoProFullTracking;
      };
      if (!res.ok) throw new Error(json.message || "Rekod tidak ditemui.");
      if (json.verified && json.job) {
        setSafeSummary(null);
        setFullTracking(json.job);
      } else if (json.summary) {
        setFullTracking(null);
        setSafeSummary(json.summary);
        if (json.error_hint) setUnlockError(json.error_hint);
      }
      if (trackDlgRef.current && !trackDlgRef.current.open) {
        trackDlgRef.current.showModal();
      }
    } catch (err) {
      if (last4) setUnlockError(err instanceof Error ? err.message : "Gagal mengesahkan.");
      else setLookupError(err instanceof Error ? err.message : "Gagal menyemak status.");
    } finally {
      setLookupBusy(false);
    }
  }

  async function handleQuoteDecision(decision: "approve" | "reject") {
    if (!fullTracking) return;
    const activeQuote = fullTracking.quotations.find((q) => q.status === "sent");
    if (!activeQuote) return;
    setQuoteBusy(true);

    if (mode === "demo") {
      const approved = decision === "approve";
      const nextStatus = approved ? "quote_approved" : "quote_prepared";
      setFullTracking({
        ...fullTracking,
        status: nextStatus,
        status_label: getAutoProStatusLabel(nextStatus),
        progress_percent: getAutoProProgressPercent(nextStatus),
        approved_total_sen: approved ? activeQuote.total_sen : fullTracking.approved_total_sen,
        quotations: fullTracking.quotations.map((q) =>
          q.id === activeQuote.id
            ? { ...q, status: approved ? "approved" : "rejected", decided_at: new Date().toISOString() }
            : q,
        ),
        status_logs: [
          ...fullTracking.status_logs,
          {
            id: `dl-${Date.now()}`,
            to_status: nextStatus,
            to_status_label: getAutoProStatusLabel(nextStatus),
            actor_name: "Pelanggan (Demo)",
            note: approved
              ? `Sebut harga v${activeQuote.version_no} (${formatSenToMyr(activeQuote.total_sen)}) diluluskan.`
              : `Pelanggan meminta semakan semula sebut harga v${activeQuote.version_no}.`,
            created_at: new Date().toISOString(),
          },
        ],
      });
      setQuoteBusy(false);
      return;
    }

    try {
      const res = await fetch(
        `${apiBase}/api/public/autopro/${encodeURIComponent(slug)}/tracking/${encodeURIComponent(fullTracking.tracking_token)}/quote-decision`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ decision }),
        },
      );
      const json = (await res.json().catch(() => ({}))) as { job?: AutoProFullTracking };
      if (res.ok && json.job) setFullTracking(json.job);
    } finally {
      setQuoteBusy(false);
    }
  }

  const activeQuote = fullTracking?.quotations.find((q) => q.status === "sent")
    ?? fullTracking?.quotations[0]
    ?? null;
  const rootStyle = { "--ap-orange": workshop.primary_color || "#F06418" } as React.CSSProperties;

  return (
    <div className="ap-root" style={rootStyle}>
      {/* Preview Banner */}
      {showPreviewBanner ? (
        <div className="ap-preview-bar">
          <div className="ap-preview-inner">
            <span className="ap-preview-pill">
              <Car size={12} aria-hidden="true" />
              GOSME Suite · AutoPro Garage v{workshop.template_version || "1.0"} (Demo Interaktif)
            </span>
            <div className="ap-preview-links">
              <button
                type="button"
                onClick={() => {
                  setLookupInput("WXY 1234");
                  setSafeSummary(DEMO_AUTOPRO_SAFE_SUMMARY);
                  setFullTracking(null);
                  setUnlockLast4("");
                  setUnlockError(null);
                  trackDlgRef.current?.showModal();
                }}
              >
                Pratonton Tracking (WXY 1234 · PIN 6789)
              </button>
              <Link to="/suite">← Kembali ke GOSME Suite</Link>
            </div>
          </div>
        </div>
      ) : null}

      {/* 1. Top Info Bar */}
      <div className="ap-topbar">
        <div className="ap-container">
          <div className="ap-topbar-row">
            <div className="ap-topbar-group">
              <span className="ap-topbar-item">
                <Clock size={13} aria-hidden="true" />
                Waktu Operasi: {workshop.operating_days}, {workshop.operating_hours}
              </span>
              <span className="ap-topbar-item">
                <MapPin size={13} aria-hidden="true" />
                Kawasan Servis: {workshop.service_areas}
              </span>
            </div>
            <button
              type="button"
              className="ap-topbar-link"
              onClick={() => {
                document.getElementById("semak-status")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              <Search size={13} aria-hidden="true" />
              Semak Status Kenderaan
            </button>
          </div>
        </div>
      </div>

      {/* 2. Sticky Charcoal Header */}
      <header className="ap-header">
        <div className="ap-container">
          <div className="ap-header-row">
            <a href="#utama" className="ap-brand">
              <span className="ap-brand-mark">
                <Car size={20} aria-hidden="true" />
              </span>
              <span>
                <span className="ap-brand-title">AUTOPRO</span>
                <span className="ap-brand-sub">GARAGE</span>
              </span>
            </a>

            <nav className="ap-nav" aria-label="Navigasi utama">
              <a href="#utama" className="active">Utama</a>
              <a href="#servis">Servis</a>
              <a href="#servis">Pakej</a>
              <a href="#tempahan">Tempahan</a>
              <a href="#hubungi">Hubungi</a>
            </nav>

            <a href="#tempahan" className="ap-btn ap-btn-primary ap-btn-sm ap-header-cta">
              <CalendarDays size={15} aria-hidden="true" />
              Tempah Servis
            </a>

            <div className="ap-mobile-actions">
              <button
                type="button"
                className="ap-mobile-cal-btn"
                aria-label="Tempah Servis"
                onClick={() => document.getElementById("tempahan")?.scrollIntoView({ behavior: "smooth" })}
              >
                <CalendarDays size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="ap-mobile-menu-btn"
                aria-label="Buka menu navigasi"
                onClick={() => setMobileMenuOpen((v) => !v)}
              >
                {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </div>
        </div>
        {mobileMenuOpen ? (
          <div className="ap-mobile-drawer">
            <a href="#utama" onClick={() => setMobileMenuOpen(false)}>Utama</a>
            <a href="#servis" onClick={() => setMobileMenuOpen(false)}>Servis &amp; Pembaikan</a>
            <a href="#tempahan" onClick={() => setMobileMenuOpen(false)}>Tempahan Servis</a>
            <a href="#semak-status" onClick={() => setMobileMenuOpen(false)}>Semak Status Kenderaan</a>
            <a href="#hubungi" onClick={() => setMobileMenuOpen(false)}>Hubungi Kami</a>
          </div>
        ) : null}
      </header>

      {/* 3. Hero Section */}
      <section id="utama" className="ap-hero">
        <img
          src={workshop.hero_image_url || "/images/autopro/hero-mechanic.jpg"}
          alt={`Mekanik ${workshop.workshop_name} memeriksa enjin kenderaan`}
          className="ap-hero-bg-img"
        />
        <div className="ap-hero-scrim" />
        <div className="ap-hero-stripe" aria-hidden="true" />
        <div className="ap-container">
          <div className="ap-hero-inner">
            <h1>
              {workshop.hero_title}
              <span>Lebih Mudah &amp; Telus</span>
            </h1>
            <p>{workshop.hero_subtitle}</p>
            <div className="ap-hero-actions">
              <a href="#tempahan" className="ap-btn ap-btn-primary">
                Tempah Sekarang
                <ArrowRight size={16} aria-hidden="true" />
              </a>
              <a href="#servis" className="ap-btn ap-btn-outline-light">
                Lihat Servis
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Three Floating Advantages */}
      <section className="ap-trust-wrap" aria-label="Kelebihan bengkel">
        <div className="ap-container">
          <div className="ap-trust-card">
            <div className="ap-trust-item">
              <span className="ap-trust-icon">
                <UserCheck size={20} aria-hidden="true" />
              </span>
              <div>
                <strong>Mekanik Berpengalaman</strong>
                <span>Servis oleh pasukan yang mahir.</span>
              </div>
            </div>
            <div className="ap-trust-item">
              <span className="ap-trust-icon">
                <ClipboardCheck size={20} aria-hidden="true" />
              </span>
              <div>
                <strong>Anggaran Kos Jelas</strong>
                <span>Pemeriksaan dan sebut harga telus.</span>
              </div>
            </div>
            <div className="ap-trust-item">
              <span className="ap-trust-icon">
                <ShieldCheck size={20} aria-hidden="true" />
              </span>
              <div>
                <strong>Kemaskini Status Servis</strong>
                <span>Pantau perkembangan kereta anda.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Servis & Pembaikan (4 Cards) */}
      <section id="servis" className="ap-section">
        <div className="ap-container">
          <div className="ap-section-head">
            <h2>Servis &amp; Pembaikan</h2>
            <p>Pelbagai servis untuk memastikan kereta anda sentiasa dalam keadaan terbaik.</p>
          </div>

          <div className="ap-services-grid">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className="ap-svc-card"
                onClick={() => handleSelectCategory(cat)}
              >
                <img
                  src={cat.image_url || "/images/autopro/service-periodic.jpg"}
                  alt={cat.name}
                  className="ap-svc-img"
                  loading="lazy"
                />
                <div className="ap-svc-body">
                  <div>
                    <div className="ap-svc-title-row">
                      <span className="ap-svc-icon">
                        <CategoryIcon iconKey={cat.icon_key} />
                      </span>
                      <h3>{cat.name}</h3>
                    </div>
                    <p className="ap-svc-desc">{cat.description}</p>
                  </div>
                  <span className="ap-svc-mobile-arrow" aria-hidden="true">
                    <ArrowRight size={14} />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Tempahan Servis Banner (Dark Left + 2x3 Form Right) */}
      <section id="tempahan" className="ap-section" style={{ paddingTop: 10 }}>
        <div className="ap-container">
          <div className="ap-book-banner">
            <div className="ap-book-side">
              <img src="/images/autopro/booking-car-front.jpg" alt="" aria-hidden="true" />
              <div className="ap-book-side-content">
                <h2>Tempahan Servis</h2>
                <p>Isi maklumat kenderaan dan servis yang anda perlukan. Tiada bayaran awal — bayar di bengkel semasa ambil kereta.</p>
              </div>
            </div>

            <form className="ap-book-form-wrap" onSubmit={openBookingStep2}>
              <div className="ap-book-grid">
                <div className="ap-field">
                  <label htmlFor="ap-f-type">Jenis Kenderaan *</label>
                  <select
                    id="ap-f-type"
                    className="ap-input"
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                  >
                    <option>Kereta</option>
                    <option>SUV / MPV</option>
                    <option>4x4 / Pikap</option>
                    <option>Van Komersial</option>
                  </select>
                </div>

                <div className="ap-field">
                  <label htmlFor="ap-f-model">Model *</label>
                  <select
                    id="ap-f-model"
                    className="ap-input"
                    value={`${brand}|${model}`}
                    onChange={(e) => {
                      const [b, m] = e.target.value.split("|");
                      setBrand(b || "Honda");
                      setModel(m || "Civic");
                    }}
                  >
                    {brandModels.map((item) => (
                      <option key={`${item.brand}|${item.model}`} value={`${item.brand}|${item.model}`}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="ap-field">
                  <label htmlFor="ap-f-plate">Nombor Pendaftaran *</label>
                  <input
                    id="ap-f-plate"
                    className="ap-input"
                    value={plateNumber}
                    onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                    placeholder="Cth. ABC1234"
                    required
                  />
                </div>

                <div className="ap-field">
                  <label htmlFor="ap-f-svc">Pilih Servis *</label>
                  <select
                    id="ap-f-svc"
                    className="ap-input"
                    value={pkgId}
                    onChange={(e) => setPkgId(e.target.value)}
                  >
                    {packages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="ap-field">
                  <label htmlFor="ap-f-date">Tarikh Pilihan *</label>
                  <input
                    id="ap-f-date"
                    type="date"
                    className="ap-input"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    required
                  />
                </div>

                <div className="ap-field">
                  <label htmlFor="ap-f-slot">Masa Pilihan *</label>
                  <select
                    id="ap-f-slot"
                    className="ap-input"
                    value={slotId}
                    onChange={(e) => setSlotId(e.target.value)}
                  >
                    {slots.map((s) => (
                      <option key={s.id} value={s.id} disabled={s.available === false}>
                        {s.label}{s.available === false ? " (Penuh)" : typeof s.remaining === "number" ? ` (${s.remaining} baki)` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {dateBlockedMsg ? <div className="ap-alert-error">{dateBlockedMsg}</div> : null}
              <button type="submit" className="ap-btn ap-btn-primary" style={{ width: "100%" }}>
                <CalendarDays size={16} aria-hidden="true" />
                Hantar Tempahan
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* 7. Cara Tempahan Berfungsi */}
      <section className="ap-section" style={{ paddingTop: 12 }}>
        <div className="ap-container">
          <div className="ap-section-head">
            <h2>Cara Tempahan Berfungsi</h2>
          </div>

          <div className="ap-steps-grid">
            <article className="ap-step-card">
              <span className="ap-step-num">1</span>
              <span className="ap-step-icon">
                <CalendarDays size={20} aria-hidden="true" />
              </span>
              <div>
                <h3>Buat Tempahan</h3>
                <p>Pilih servis, tarikh dan masa yang sesuai untuk pemeriksaan kenderaan anda.</p>
              </div>
            </article>

            <span className="ap-step-arrow" aria-hidden="true">
              <ArrowRight size={20} />
            </span>

            <article className="ap-step-card">
              <span className="ap-step-num">2</span>
              <span className="ap-step-icon">
                <ClipboardCheck size={20} aria-hidden="true" />
              </span>
              <div>
                <h3>Pemeriksaan &amp; Sebut Harga</h3>
                <p>Kami periksa kenderaan anda dan berikan anggaran kos untuk kelulusan terlebih dahulu.</p>
              </div>
            </article>

            <span className="ap-step-arrow" aria-hidden="true">
              <ArrowRight size={20} />
            </span>

            <article className="ap-step-card">
              <span className="ap-step-num">3</span>
              <span className="ap-step-icon">
                <Car size={20} aria-hidden="true" />
              </span>
              <div>
                <h3>Baiki &amp; Ambil Kereta</h3>
                <p>Kerja pembaikan dilakukan selepas diluluskan dan kenderaan sedia untuk diambil.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 8. Semak Status Kenderaan Bar */}
      <section id="semak-status" className="ap-section" style={{ paddingTop: 6, paddingBottom: 18 }}>
        <div className="ap-container">
          <div className="ap-status-bar">
            <div className="ap-status-head">
              <span className="ap-trust-icon">
                <Search size={19} aria-hidden="true" />
              </span>
              <div>
                <h2>Semak Status Kenderaan</h2>
                <p>Masukkan nombor pendaftaran atau nombor rujukan tempahan untuk melihat status terkini.</p>
                {mode === "demo" ? (
                  <button
                    type="button"
                    className="ap-demo-chip"
                    onClick={() => {
                      setLookupInput("WXY 1234");
                      void runLookup("WXY 1234");
                    }}
                  >
                    Cuba Demo: WXY 1234 / APG-250117-0008 →
                  </button>
                ) : null}
              </div>
            </div>

            <div>
              <form
                className="ap-status-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void runLookup(lookupInput);
                }}
              >
                <input
                  className="ap-input"
                  value={lookupInput}
                  onChange={(e) => setLookupInput(e.target.value.toUpperCase())}
                  placeholder="Cth. ABC1234 / APG-250117-0008"
                  aria-label="Nombor pendaftaran atau rujukan tempahan"
                  required
                />
                <button type="submit" className="ap-btn ap-btn-primary ap-btn-sm" disabled={lookupBusy}>
                  {lookupBusy ? "Menyemak…" : "Semak Status"}
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </form>
              {lookupError ? <div className="ap-alert-error" style={{ marginTop: 8 }}>{lookupError}</div> : null}
            </div>
          </div>
        </div>
      </section>

      {/* 9. Charcoal Footer */}
      <footer id="hubungi" className="ap-footer">
        <div className="ap-container">
          <div className="ap-footer-grid">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span className="ap-brand-mark">
                  <Car size={20} aria-hidden="true" />
                </span>
                <div>
                  <span className="ap-brand-title" style={{ color: "#fff" }}>AUTOPRO</span>
                  <span className="ap-brand-sub">GARAGE</span>
                </div>
              </div>
              <a href={waDirectUrl} target="_blank" rel="noreferrer" className="ap-footer-wa">
                <MessageCircle size={14} aria-hidden="true" />
                WhatsApp {workshop.phone}
              </a>
            </div>

            <div>
              <h4>Tentang Kami</h4>
              <p>Bengkel servis dan pembaikan kenderaan yang profesional, telus dan dipercayai.</p>
            </div>

            <div>
              <h4>Waktu Operasi</h4>
              <p>
                {workshop.operating_days}
                <br />
                {workshop.operating_hours}
              </p>
            </div>

            <div>
              <h4>Capaian Pantas</h4>
              <ul>
                <li><a href="#servis">→ Servis</a></li>
                <li><a href="#servis">→ Pakej</a></li>
                <li><a href="#tempahan">→ Tempahan</a></li>
                <li><a href="#semak-status">→ Semak Status</a></li>
              </ul>
            </div>
          </div>

          <div className="ap-footer-bottom">
            <span>© {new Date().getFullYear()} {workshop.workshop_name}. Hak cipta terpelihara.</span>
            <span>Dikuasakan oleh GOSME Suite · AutoPro Garage v{workshop.template_version || "1.0"}</span>
          </div>
        </div>
      </footer>

      {/* Modal 1: Step-2 Booking Confirmation */}
      <dialog ref={bookDlgRef} className="ap-dialog" {...({ closedby: "any" } as object)}>
        <div className="ap-dlg-head">
          <h3>{bookResult ? "Tempahan Berjaya Direkodkan" : "Lengkapkan Maklumat Tempahan"}</h3>
          <button type="button" className="ap-dlg-close" aria-label="Tutup" onClick={() => bookDlgRef.current?.close()}>
            <X size={16} />
          </button>
        </div>

        <div className="ap-dlg-body">
          {bookResult ? (
            <>
              <div className="ap-track-hero">
                <div className="ap-track-top">
                  <span className="ap-plate-badge">{bookResult.job.plate_number}</span>
                  <span className={`ap-status-chip${bookResult.job.status === "confirmed" ? " ok" : ""}`}>
                    {bookResult.job.status_label}
                  </span>
                </div>
                <strong style={{ fontSize: 15 }}>{bookResult.job.job_number}</strong>
                <p style={{ margin: 0, fontSize: 12.5, opacity: 0.9 }}>
                  {bookResult.job.vehicle_label} · {bookResult.job.service_name} · {bookResult.job.preferred_date} ({bookResult.job.slot_label})
                </p>
              </div>
              <div className="ap-alert-info">
                <strong>Bayaran di Bengkel Sahaja:</strong> Tiada caj pendahuluan dikenakan sekarang. Pembayaran (Tunai / DuitNow QR / Kad) dibuat semasa mengambil kenderaan.
              </div>
              <div style={{ display: "grid", gap: 8 }}>
                {bookResult.whatsappUrl ? (
                  <a href={bookResult.whatsappUrl} target="_blank" rel="noreferrer" className="ap-btn ap-btn-primary">
                    <MessageCircle size={16} /> Hantar Ringkasan via WhatsApp
                  </a>
                ) : null}
                <button
                  type="button"
                  className="ap-btn ap-btn-outline-dark"
                  onClick={() => {
                    bookDlgRef.current?.close();
                    setFullTracking(bookResult.job);
                    setSafeSummary(null);
                    trackDlgRef.current?.showModal();
                  }}
                >
                  Lihat Status &amp; Tracking Kenderaan →
                </button>
              </div>
            </>
          ) : (
            <form onSubmit={handleSubmitFinalBooking} style={{ display: "grid", gap: 12 }}>
              {bookError ? <div className="ap-alert-error">{bookError}</div> : null}

              <div className="ap-summary-box">
                <div className="ap-summary-row">
                  <span>Kenderaan</span>
                  <strong>{brand} {model} ({plateNumber || "-"})</strong>
                </div>
                <div className="ap-summary-row">
                  <span>Servis &amp; Tarikh</span>
                  <strong>{selectedPkg?.name} · {preferredDate}</strong>
                </div>
                <div className="ap-summary-row">
                  <span>Mod Pengesahan</span>
                  <strong>
                    {selectedPkg?.confirmation_mode === "auto_confirm"
                      ? "Automatik (Slot Terus Dikunci)"
                      : "Pengesahan Manual Bengkel"}
                  </strong>
                </div>
                {dailyRemaining !== null ? (
                  <div className="ap-summary-row">
                    <span>Baki Kapasiti Harian</span>
                    <strong>{dailyRemaining} kenderaan</strong>
                  </div>
                ) : null}
              </div>

              <div className="ap-form-grid-2">
                <div className="ap-field">
                  <label htmlFor="ap-m-name">Nama Penuh *</label>
                  <input id="ap-m-name" className="ap-input" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Ahmad bin Rahman" required />
                </div>
                <div className="ap-field">
                  <label htmlFor="ap-m-phone">No. Telefon / WhatsApp *</label>
                  <input id="ap-m-phone" type="tel" className="ap-input" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="012-345 6789" required />
                </div>
              </div>

              <div className="ap-form-grid-2">
                <div className="ap-field">
                  <label htmlFor="ap-m-email">E-mel (Pilihan)</label>
                  <input id="ap-m-email" type="email" className="ap-input" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} placeholder="anda@email.com" />
                </div>
                <div className="ap-field">
                  <label htmlFor="ap-m-mile">Mileage Semasa (km)</label>
                  <input id="ap-m-mile" type="number" min={0} className="ap-input" value={mileage} onChange={(e) => setMileage(e.target.value)} placeholder="Cth. 68400" />
                </div>
              </div>

              <div className="ap-field">
                <label htmlFor="ap-m-prob">Penerangan Masalah / Permintaan</label>
                <textarea id="ap-m-prob" rows={2} className="ap-input" value={problemDesc} onChange={(e) => setProblemDesc(e.target.value)} placeholder="Cth. Ada bunyi bila brek atau lampu amaran enjin menyala." />
              </div>

              <div className="ap-field">
                <label>Gambar Kerosakan / Dashboard (Pilihan · maks 5 MB)</label>
                <label className="ap-upload-drop">
                  <Upload size={18} style={{ color: "var(--ap-orange)" }} aria-hidden="true" />
                  <span>{uploadingPhoto ? "Sedang memuat naik…" : "Klik untuk muat naik gambar"}</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} disabled={uploadingPhoto} style={{ display: "none" }} />
                </label>
                {damagePhotos.length > 0 ? (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                    {damagePhotos.map((u, i) => (
                      <img key={`${u}-${i}`} src={u} alt={`Gambar ${i + 1}`} style={{ width: 62, height: 62, objectFit: "cover", borderRadius: 8, border: "1px solid var(--ap-border)" }} />
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="ap-alert-info">
                <strong>Nota Penting:</strong> Tempahan ini hanya untuk slot pemeriksaan/servis. Sebarang kerja pembaikan tambahan memerlukan kelulusan sebut harga daripada anda terlebih dahulu. <strong>Bayaran dibuat di bengkel.</strong>
              </div>

              <button type="submit" className="ap-btn ap-btn-primary" disabled={submitting}>
                {submitting ? "Sedang menghantar…" : "Sahkan & Hantar Tempahan →"}
              </button>
            </form>
          )}
        </div>
      </dialog>

      {/* Modal 2: PDPA-Safe Vehicle Status & Quote Approval */}
      <dialog ref={trackDlgRef} className="ap-dialog" {...({ closedby: "any" } as object)}>
        <div className="ap-dlg-head">
          <h3>Status Kenderaan &amp; Sebut Harga</h3>
          <button type="button" className="ap-dlg-close" aria-label="Tutup" onClick={() => trackDlgRef.current?.close()}>
            <X size={16} />
          </button>
        </div>

        <div className="ap-dlg-body">
          {/* STAGE 1: PDPA-SAFE SUMMARY (Plate search without token / phone last 4) */}
          {safeSummary && !fullTracking ? (
            <>
              <div className="ap-track-hero">
                <div className="ap-track-top">
                  <span className="ap-plate-badge">{safeSummary.plate_number}</span>
                  <span className="ap-status-chip">{safeSummary.status_label}</span>
                </div>
                <p style={{ margin: 0, fontSize: 13.5, fontWeight: 700 }}>{safeSummary.vehicle_label}</p>
                <p style={{ margin: 0, fontSize: 12, opacity: 0.85 }}>
                  {safeSummary.service_name} · Kemajuan {safeSummary.progress_percent}%
                </p>
                <div className="ap-progress-track">
                  <div className="ap-progress-fill" style={{ width: `${safeSummary.progress_percent}%` }} />
                </div>
              </div>

              <div className="ap-summary-box">
                <div style={{ display: "flex", alignItems: "center", gap: 7, fontWeight: 800, fontSize: 13 }}>
                  <Lock size={15} style={{ color: "var(--ap-orange)" }} aria-hidden="true" />
                  Perlindungan Privasi (PDPA)
                </div>
                <p style={{ margin: 0, fontSize: 12.5, color: "var(--ap-muted)" }}>
                  Untuk melihat pecahan sebut harga, sejarah kerja dan meluluskan pembaikan, sila masukkan <strong>4 digit terakhir nombor telefon</strong> yang didaftarkan.
                </p>
                <form
                  style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", gap: 8, marginTop: 4 }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    void runLookup(safeSummary.job_number, unlockLast4);
                  }}
                >
                  <input
                    className="ap-input"
                    inputMode="numeric"
                    maxLength={4}
                    value={unlockLast4}
                    onChange={(e) => setUnlockLast4(e.target.value.replace(/\D+/g, "").slice(0, 4))}
                    placeholder={mode === "demo" ? "Demo: 6789" : "Cth. 6789"}
                    required
                  />
                  <button type="submit" className="ap-btn ap-btn-primary ap-btn-sm">
                    Buka Penuh
                  </button>
                </form>
                {unlockError ? <div className="ap-alert-error">{unlockError}</div> : null}
              </div>
            </>
          ) : null}

          {/* STAGE 2: FULL TRACKING + VERSIONED QUOTE APPROVAL */}
          {fullTracking ? (
            <>
              <div className="ap-track-hero">
                <div className="ap-track-top">
                  <span className="ap-plate-badge">{fullTracking.plate_number}</span>
                  <span className={`ap-status-chip${fullTracking.status === "ready_for_pickup" || fullTracking.status === "picked_up" || fullTracking.status === "quote_approved" ? " ok" : ""}`}>
                    {fullTracking.status_label}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 13.5, fontWeight: 700 }}>
                  {fullTracking.vehicle_label} · {fullTracking.job_number}
                </p>
                <p style={{ margin: 0, fontSize: 12, opacity: 0.88 }}>
                  {fullTracking.service_name}
                  {fullTracking.mileage_at_service ? ` · ${fullTracking.mileage_at_service.toLocaleString("en-MY")} km` : ""}
                  {fullTracking.mechanic_name ? ` · ${fullTracking.mechanic_name}` : ""}
                  {fullTracking.bay_name ? ` · ${fullTracking.bay_name}` : ""}
                </p>
                <div className="ap-progress-track">
                  <div className="ap-progress-fill" style={{ width: `${fullTracking.progress_percent}%` }} />
                </div>
              </div>

              {fullTracking.diagnosis_notes ? (
                <div className="ap-summary-box">
                  <strong style={{ fontSize: 12.5 }}>Penemuan Pemeriksaan / Diagnosis</strong>
                  <p style={{ margin: 0, fontSize: 12.5, color: "var(--ap-muted)" }}>{fullTracking.diagnosis_notes}</p>
                </div>
              ) : null}

              {activeQuote ? (
                <div className={`ap-quote-box${activeQuote.status === "approved" ? " approved" : ""}`}>
                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                    <strong style={{ fontSize: 13.5 }}>Sebut Harga v{activeQuote.version_no}</strong>
                    <span className={`ap-status-chip${activeQuote.status === "approved" ? " ok" : ""}`}>
                      {activeQuote.status === "approved"
                        ? "Diluluskan"
                        : activeQuote.status === "rejected"
                          ? "Perlu Semakan"
                          : isQuotationExpired(activeQuote.valid_until)
                            ? "Tamat Tempoh"
                            : "Menunggu Kelulusan"}
                    </span>
                  </div>
                  <div style={{ display: "grid", gap: 5 }}>
                    {activeQuote.items.map((it) => (
                      <div key={it.id} className="ap-quote-item">
                        <span>
                          [{QUOTE_TYPE_LABEL[it.item_type] || it.item_type}] {it.label} × {it.qty}
                        </span>
                        <strong>{formatSenToMyr(it.line_total_sen)}</strong>
                      </div>
                    ))}
                    <div className="ap-summary-row ap-summary-total">
                      <span>Jumlah Keseluruhan</span>
                      <span>{formatSenToMyr(activeQuote.total_sen)}</span>
                    </div>
                  </div>
                  {activeQuote.valid_until ? (
                    <small style={{ color: "var(--ap-muted)" }}>Sah sehingga: {activeQuote.valid_until}</small>
                  ) : null}
                  {activeQuote.workshop_note ? (
                    <p style={{ margin: 0, fontSize: 12, color: "var(--ap-muted)" }}>{activeQuote.workshop_note}</p>
                  ) : null}
                  {activeQuote.status === "sent" && !isQuotationExpired(activeQuote.valid_until) ? (
                    <div className="ap-quote-actions">
                      <button type="button" className="ap-btn ap-btn-outline-dark ap-btn-sm" disabled={quoteBusy} onClick={() => void handleQuoteDecision("reject")}>
                        Tolak / Semak Semula
                      </button>
                      <button type="button" className="ap-btn ap-btn-primary ap-btn-sm" disabled={quoteBusy} onClick={() => void handleQuoteDecision("approve")}>
                        <CheckCircle2 size={14} /> Luluskan Sebut Harga
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div>
                <strong style={{ fontSize: 13, display: "block", marginBottom: 10 }}>Sejarah Kemaskini Kenderaan</strong>
                <div className="ap-timeline">
                  {fullTracking.status_logs.map((log) => (
                    <div key={log.id} className="ap-tl-item">
                      <span className="ap-tl-dot" aria-hidden="true" />
                      <strong>{log.to_status_label}</strong>
                      {log.note ? <small>{log.note}</small> : null}
                      {log.created_at ? (
                        <small style={{ opacity: 0.72 }}>
                          {new Date(log.created_at).toLocaleString("ms-MY", { dateStyle: "medium", timeStyle: "short" })}
                          {log.actor_name ? ` · ${log.actor_name}` : ""}
                        </small>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>

              <a href={waDirectUrl} target="_blank" rel="noreferrer" className="ap-btn ap-btn-primary">
                <MessageCircle size={16} /> Hubungi Bengkel via WhatsApp
              </a>
            </>
          ) : null}
        </div>
      </dialog>
    </div>
  );
}
