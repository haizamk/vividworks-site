import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Crown,
  Droplets,
  Fan,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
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
  buildServisLokaWhatsAppMessage,
  buildServisLokaWhatsAppUrl,
  calculateServiceEstimate,
  formatSenToMyr,
  getServisLokaStatusLabel,
  maskServiceAddress,
  normalizeWhatsAppDigits,
} from "../../../shared/servisLokaHelpers.mjs";
import { laravelIdentityApiBase } from "../../lib/identityApi.ts";
import {
  DEMO_SERVISLOKA_SERVICES,
  DEMO_SERVISLOKA_SLOTS,
  DEMO_TRACKING_RECORD,
  type ServisLokaBusinessConfig,
  type ServisLokaPackageItem,
  type ServisLokaPublicTracking,
  type ServisLokaSlotItem,
} from "./demoServisLokaData.ts";
import "./servisloka.css";

type Props = {
  mode: "demo" | "live";
  slug: string;
  business: ServisLokaBusinessConfig;
  packages: ServisLokaPackageItem[];
  slots?: ServisLokaSlotItem[];
  showPreviewBanner?: boolean;
  initialTracking?: ServisLokaPublicTracking | null;
};

function defaultTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function ServiceIcon({ name }: { name: "fan" | "droplet" | "wrench" | "tool" }) {
  if (name === "droplet") return <Droplets size={17} aria-hidden="true" />;
  if (name === "wrench") return <Wrench size={17} aria-hidden="true" />;
  if (name === "tool") return <Wrench size={17} aria-hidden="true" />;
  return <Fan size={17} aria-hidden="true" />;
}

export function ServisLokaStorefront({
  mode,
  slug,
  business,
  packages,
  slots: initialSlots,
  showPreviewBanner = false,
  initialTracking = null,
}: Props) {
  const apiBase = laravelIdentityApiBase();
  const baseSlots = initialSlots && initialSlots.length > 0 ? initialSlots : DEMO_SERVISLOKA_SLOTS;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Dialog refs (native <dialog>)
  const bookDlgRef = useRef<HTMLDialogElement>(null);
  const detailDlgRef = useRef<HTMLDialogElement>(null);
  const trackDlgRef = useRef<HTMLDialogElement>(null);

  // Selected package / detail
  const [detailPkg, setDetailPkg] = useState<ServisLokaPackageItem | null>(null);

  // Inline mobile quick book + booking modal state
  const [pkgId, setPkgId] = useState<string>(packages[1]?.id ?? packages[0]?.id ?? "");
  const [unitCount, setUnitCount] = useState<number>(1);
  const [preferredDate, setPreferredDate] = useState<string>(
    mode === "demo" ? "2027-01-15" : defaultTomorrowIso(),
  );
  const [slots, setSlots] = useState<ServisLokaSlotItem[]>(baseSlots);
  const [dateBlockedMsg, setDateBlockedMsg] = useState<string | null>(null);
  const [slotId, setSlotId] = useState<string>(
    baseSlots.find((s) => s.available !== false)?.id ?? baseSlots[0]?.id ?? "",
  );

  // Customer fields
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [serviceAddress, setServiceAddress] = useState("");
  const [postcode, setPostcode] = useState("");
  const [area, setArea] = useState("");
  const [acType, setAcType] = useState("Wall-Mounted Split (1.5 HP)");
  const [acBrandModel, setAcBrandModel] = useState("");
  const [problemDesc, setProblemDesc] = useState("");
  const [damagePhotos, setDamagePhotos] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [bookError, setBookError] = useState<string | null>(null);
  const [bookResult, setBookResult] = useState<{
    booking: ServisLokaPublicTracking;
    whatsappUrl: string | null;
    trackingUrl: string;
    notificationStatus: string;
  } | null>(null);

  // Tracking & Lookup state
  const [lookupNo, setLookupNo] = useState("");
  const [lookupPhone, setLookupPhone] = useState("");
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [activeTracking, setActiveTracking] = useState<ServisLokaPublicTracking | null>(initialTracking);
  const [quoteBusy, setQuoteBusy] = useState(false);

  const selectedPkg = useMemo(
    () => packages.find((p) => p.id === pkgId) ?? packages[0] ?? null,
    [packages, pkgId],
  );

  const estimate = useMemo(
    () =>
      calculateServiceEstimate({
        base_price_sen: selectedPkg?.base_price_sen ?? 0,
        price_type: selectedPkg?.price_type ?? "fixed",
        unit_count: unitCount,
        travel_fee_sen: business.default_travel_fee_sen ?? 0,
      }),
    [selectedPkg, unitCount, business.default_travel_fee_sen],
  );

  const heroImage = business.hero_image_url || "/images/servisloka/hero-aircond-tech.jpg";
  const waBusinessDigits = normalizeWhatsAppDigits(business.whatsapp_number);
  const waDirectUrl = waBusinessDigits
    ? `https://wa.me/${waBusinessDigits}?text=${encodeURIComponent(`Halo ${business.business_name}, saya ingin bertanya mengenai servis aircond.`)}`
    : "#";

  // Refresh live slot availability when date changes
  useEffect(() => {
    if (mode !== "live" || !preferredDate || !apiBase) return;
    let cancelled = false;
    setDateBlockedMsg(null);
    fetch(
      `${apiBase}/api/public/servisloka/${encodeURIComponent(slug)}/availability?date=${encodeURIComponent(preferredDate)}`,
      { headers: { Accept: "application/json" } },
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { blocked?: boolean; block_reason?: string; slots?: ServisLokaSlotItem[] } | null) => {
        if (cancelled || !j) return;
        if (j.blocked) {
          setDateBlockedMsg(j.block_reason || "Tarikh ini ditutup / cuti operasi.");
        }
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

  // Open tracking modal automatically when an initialTracking prop is passed
  useEffect(() => {
    if (initialTracking) {
      setActiveTracking(initialTracking);
      if (trackDlgRef.current && !trackDlgRef.current.open) {
        trackDlgRef.current.showModal();
      }
    }
  }, [initialTracking]);

  function openBookingModal(targetPkgId?: string) {
    if (targetPkgId) setPkgId(targetPkgId);
    setBookError(null);
    setBookResult(null);
    bookDlgRef.current?.showModal();
  }

  function openDetailModal(pkg: ServisLokaPackageItem) {
    setDetailPkg(pkg);
    detailDlgRef.current?.showModal();
  }

  function openTrackingModal(record?: ServisLokaPublicTracking) {
    if (record) setActiveTracking(record);
    setLookupError(null);
    trackDlgRef.current?.showModal();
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
      const preview = URL.createObjectURL(file);
      setDamagePhotos((prev) => [...prev, preview]);
      e.target.value = "";
      return;
    }

    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`${apiBase}/api/public/servisloka/${encodeURIComponent(slug)}/damage-photos`, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: fd,
      });
      const json = (await res.json().catch(() => ({}))) as { url?: string; message?: string };
      if (!res.ok || !json.url) {
        throw new Error(json.message || "Gagal memuat naik gambar.");
      }
      setDamagePhotos((prev) => [...prev, json.url!]);
    } catch (err) {
      setBookError(err instanceof Error ? err.message : "Gagal memuat naik gambar.");
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  }

  async function handleSubmitBooking(e: FormEvent) {
    e.preventDefault();
    if (!selectedPkg) return;
    setBookError(null);
    setSubmitting(true);

    const chosenSlot = slots.find((s) => s.id === slotId);

    if (mode === "demo") {
      const rand = String(Math.floor(1000 + Math.random() * 9000));
      const ref = `SLK-DEMO-${rand}`;
      const isAuto = selectedPkg.confirmation_mode === "auto_confirm";
      const status = isAuto ? "confirmed" : "awaiting_confirmation";
      const demoBooking: ServisLokaPublicTracking = {
        booking_number: ref,
        tracking_token: `demo-${rand}`,
        service_name: selectedPkg.name,
        service_category: selectedPkg.category,
        preferred_date: preferredDate,
        slot_label: chosenSlot?.label ?? "11.00 pagi",
        masked_address: maskServiceAddress(serviceAddress, area, postcode),
        area: area || "Kajang",
        status,
        status_label: getServisLokaStatusLabel(status),
        confirmation_mode: selectedPkg.confirmation_mode,
        payment_mode: selectedPkg.payment_mode,
        payment_status: "unpaid",
        unit_count: unitCount,
        ac_type: acType,
        ac_brand_model: acBrandModel || null,
        problem_description: problemDesc || null,
        estimated_total_sen: estimate.estimated_total_sen,
        travel_fee_sen: estimate.travel_fee_sen,
        final_total_sen: 0,
        assigned_technician: isAuto ? "En. Haziq" : null,
        status_logs: [
          {
            id: "l1",
            from_status: null,
            to_status: "request_received",
            to_status_label: "Permohonan Diterima",
            actor_name: customerName || "Pelanggan",
            public_note: "Permohonan tempahan berjaya dihantar.",
            created_at: new Date().toISOString(),
          },
          {
            id: "l2",
            from_status: "request_received",
            to_status: status,
            to_status_label: getServisLokaStatusLabel(status),
            actor_name: "Sistem ServisLoka",
            public_note: isAuto
              ? "Slot disahkan secara automatik dan dikunci dalam jadual."
              : "Menunggu semakan dan pengesahan pemilik.",
            created_at: new Date().toISOString(),
          },
        ],
        quote: null,
      };
      const msg = buildServisLokaWhatsAppMessage({
        business_name: business.business_name,
        booking_number: ref,
        customer_name: customerName || "Pelanggan",
        service_name: selectedPkg.name,
        preferred_date: preferredDate,
        slot_label: chosenSlot?.label,
        unit_count: unitCount,
        area: area || "Kajang",
        status,
        estimated_total_sen: estimate.estimated_total_sen,
        context: isAuto ? "confirmed" : "received",
      });
      setBookResult({
        booking: demoBooking,
        whatsappUrl: buildServisLokaWhatsAppUrl(business.whatsapp_number, msg),
        trackingUrl: window.location.href,
        notificationStatus: "manual_link",
      });
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch(`${apiBase}/api/public/servisloka/${encodeURIComponent(slug)}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          package_id: selectedPkg.id,
          time_slot_id: slotId,
          preferred_date: preferredDate,
          customer_name: customerName,
          customer_phone: customerPhone,
          customer_email: customerEmail || null,
          service_address: serviceAddress,
          postcode: postcode || null,
          area: area || null,
          unit_count: unitCount,
          ac_type: acType,
          ac_brand_model: acBrandModel || null,
          problem_description: problemDesc || null,
          damage_photo_urls: damagePhotos,
          return_url: `${window.location.origin}/servisloka/${slug}`,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        message?: string;
        booking?: ServisLokaPublicTracking;
        payment_url?: string | null;
        whatsapp_url?: string | null;
        tracking_url?: string;
        notification_status?: string;
      };
      if (!res.ok || !json.booking) {
        throw new Error(json.message || "Gagal menghantar tempahan.");
      }
      if (json.payment_url) {
        window.location.href = json.payment_url;
        return;
      }
      setBookResult({
        booking: json.booking,
        whatsappUrl: json.whatsapp_url ?? null,
        trackingUrl: json.tracking_url ?? "",
        notificationStatus: json.notification_status ?? "manual_link",
      });
    } catch (err) {
      setBookError(err instanceof Error ? err.message : "Gagal menghantar tempahan.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    setLookupError(null);
    const refTrim = lookupNo.trim().toUpperCase();

    if (mode === "demo") {
      if (refTrim === "SLK-250115-0087" || refTrim === "" || refTrim === bookResult?.booking.booking_number) {
        openTrackingModal(
          refTrim === bookResult?.booking.booking_number && bookResult
            ? bookResult.booking
            : DEMO_TRACKING_RECORD,
        );
        return;
      }
      setLookupError("Untuk demo, gunakan No. Rujukan SLK-250115-0087.");
      return;
    }

    setLookupLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/public/servisloka/${encodeURIComponent(slug)}/lookup`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ booking_number: refTrim, customer_phone: lookupPhone }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        booking?: ServisLokaPublicTracking;
        message?: string;
      };
      if (!res.ok || !json.booking) {
        throw new Error(json.message || "Tempahan tidak ditemui.");
      }
      openTrackingModal(json.booking);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : "Gagal menyemak status.");
    } finally {
      setLookupLoading(false);
    }
  }

  async function handleQuoteDecision(decision: "approve" | "reject") {
    if (!activeTracking || !activeTracking.quote) return;
    setQuoteBusy(true);

    if (mode === "demo") {
      const approved = decision === "approve";
      const nextStatus = approved ? "work_in_progress" : "awaiting_confirmation";
      setActiveTracking({
        ...activeTracking,
        status: nextStatus,
        status_label: getServisLokaStatusLabel(nextStatus),
        quote: { ...activeTracking.quote, status: approved ? "approved" : "rejected" },
        status_logs: [
          ...activeTracking.status_logs,
          {
            id: `log-${Date.now()}`,
            from_status: activeTracking.status,
            to_status: nextStatus,
            to_status_label: getServisLokaStatusLabel(nextStatus),
            actor_name: "Pelanggan (Demo)",
            public_note: approved
              ? `Pelanggan meluluskan sebut harga ${formatSenToMyr(activeTracking.quote.total_sen)}.`
              : "Pelanggan meminta semakan semula sebut harga.",
            created_at: new Date().toISOString(),
          },
        ],
      });
      setQuoteBusy(false);
      return;
    }

    try {
      const res = await fetch(
        `${apiBase}/api/public/servisloka/${encodeURIComponent(slug)}/tracking/${encodeURIComponent(activeTracking.tracking_token)}/quote-decision`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ decision }),
        },
      );
      const json = (await res.json().catch(() => ({}))) as { booking?: ServisLokaPublicTracking };
      if (res.ok && json.booking) {
        setActiveTracking(json.booking);
      }
    } finally {
      setQuoteBusy(false);
    }
  }

  const rootStyle = {
    "--sv-primary": business.primary_color || "#0E746D",
  } as React.CSSProperties;

  return (
    <div className="sv-root" style={rootStyle}>
      {/* Optional Demo Ribbon */}
      {showPreviewBanner ? (
        <div className="sv-preview-bar">
          <div className="sv-preview-inner">
            <span className="sv-preview-pill">
              <Snowflake size={12} aria-hidden="true" />
              GOSME Suite · ServisLoka Aircond v{business.template_version || "1.0"} (Demo Interaktif)
            </span>
            <div className="sv-preview-links">
              <button
                type="button"
                onClick={() => openTrackingModal(DEMO_TRACKING_RECORD)}
                style={{
                  background: "none",
                  border: 0,
                  color: "#CCFBF1",
                  fontWeight: 700,
                  fontSize: 12,
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                Pratonton Tracking (SLK-250115-0087)
              </button>
              <Link to="/suite">← Kembali ke GOSME Suite</Link>
            </div>
          </div>
        </div>
      ) : null}

      {/* Header */}
      <header className="sv-header">
        <div className="sv-container">
          <div className="sv-header-row">
            <button
              type="button"
              className="sv-mobile-menu-btn"
              aria-label="Buka menu navigasi"
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>

            <a href="#utama" className="sv-brand">
              <span className="sv-brand-mark">
                <Snowflake size={20} aria-hidden="true" />
              </span>
              <span>
                {business.business_name}
                <span className="sv-brand-sub">Aircond &amp; Pembaikan</span>
              </span>
            </a>

            <nav className="sv-nav" aria-label="Navigasi utama">
              <a href="#utama">Utama</a>
              <a href="#pakej">Pakej Servis</a>
              <button type="button" onClick={() => openTrackingModal(DEMO_TRACKING_RECORD)}>
                Status
              </button>
              <a href="#hubungi">Hubungi</a>
            </nav>

            <a href={waDirectUrl} target="_blank" rel="noreferrer" className="sv-header-wa">
              <MessageCircle size={15} aria-hidden="true" />
              WhatsApp {business.phone}
            </a>

            <a
              href={waDirectUrl}
              target="_blank"
              rel="noreferrer"
              className="sv-mobile-wa-btn"
              aria-label="WhatsApp Kami"
            >
              <MessageCircle size={18} aria-hidden="true" />
            </a>
          </div>
        </div>

        {mobileMenuOpen ? (
          <div className="sv-mobile-drawer">
            <a href="#utama" onClick={() => setMobileMenuOpen(false)}>Utama</a>
            <a href="#pakej" onClick={() => setMobileMenuOpen(false)}>Pakej Servis</a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openTrackingModal(DEMO_TRACKING_RECORD);
              }}
            >
              Semak Status Tempahan
            </button>
            <a href="#hubungi" onClick={() => setMobileMenuOpen(false)}>Hubungi Kami</a>
          </div>
        ) : null}
      </header>

      {/* Hero Section */}
      <section id="utama" className="sv-hero">
        {/* Mobile Hero */}
        <div className="sv-hero-mobile">
          <img
            src={heroImage}
            alt={`Juruteknik ${business.business_name} menyelenggara unit aircond`}
            className="sv-hero-mobile-img"
          />
          <div className="sv-hero-mobile-scrim" />
          <div className="sv-hero-mobile-content">
            <h1>{business.hero_title}</h1>
            <p>{business.hero_subtitle}</p>
            <div className="sv-hero-mobile-actions">
              <button type="button" className="sv-btn sv-btn-primary" onClick={() => openBookingModal()}>
                <CalendarDays size={16} aria-hidden="true" />
                Tempah Servis
                <ArrowRight size={15} aria-hidden="true" />
              </button>
              <a href="#pakej" className="sv-btn sv-btn-outline">
                Lihat Pakej
              </a>
            </div>
          </div>
        </div>

        {/* Desktop Hero */}
        <div className="sv-container">
          <div className="sv-hero-desktop">
            <div className="sv-hero-copy">
              <h1>{business.hero_title}</h1>
              <p>{business.hero_subtitle}</p>
              <div className="sv-hero-actions">
                <button type="button" className="sv-btn sv-btn-primary" onClick={() => openBookingModal()}>
                  <CalendarDays size={16} aria-hidden="true" />
                  Tempah Servis
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
                <a href="#pakej" className="sv-btn sv-btn-outline">
                  Lihat Pakej
                </a>
              </div>
            </div>

            <div className="sv-hero-media">
              <img
                src={heroImage}
                alt={`Juruteknik ${business.business_name} menyelenggara unit aircond`}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      <section className="sv-trust" aria-label="Jaminan perkhidmatan">
        <div className="sv-container">
          <div className="sv-trust-grid">
            <div className="sv-trust-item">
              <span className="sv-trust-icon">
                <CalendarDays size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>Jadual Fleksibel</strong>
                <span>Pilih tarikh &amp; masa yang sesuai</span>
              </div>
            </div>
            <div className="sv-trust-item">
              <span className="sv-trust-icon">
                <UserCheck size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>Juruteknik Berpengalaman</strong>
                <span>Servis dengan teliti dan kemas</span>
              </div>
            </div>
            <div className="sv-trust-item">
              <span className="sv-trust-icon">
                <ClipboardCheck size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>Kemaskini Status</strong>
                <span>Jejaki perkembangan kerja anda</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Jenis Servis Aircond Kami */}
      <section className="sv-section">
        <div className="sv-container">
          <div className="sv-section-head">
            <h2>Jenis Servis Aircond Kami</h2>
            <p>Pilih servis yang anda perlukan untuk rumah atau pejabat anda.</p>
          </div>

          {/* Mobile 4 Icon Tiles */}
          <div className="sv-services-mobile">
            {DEMO_SERVISLOKA_SERVICES.map((svc) => (
              <button
                key={svc.id}
                type="button"
                className="sv-service-tile"
                onClick={() => {
                  const found = packages.find((p) => p.slug === svc.packageSlug);
                  openBookingModal(found?.id);
                }}
              >
                <span className="sv-service-tile-icon">
                  <ServiceIcon name={svc.icon} />
                </span>
                <span>{svc.title}</span>
              </button>
            ))}
          </div>

          {/* Desktop 4 Photo Cards */}
          <div className="sv-services-desktop">
            {DEMO_SERVISLOKA_SERVICES.map((svc) => (
              <button
                key={svc.id}
                type="button"
                className="sv-service-card"
                onClick={() => {
                  const found = packages.find((p) => p.slug === svc.packageSlug);
                  openBookingModal(found?.id);
                }}
              >
                <img src={svc.image} alt={svc.title} className="sv-service-card-img" loading="lazy" />
                <div className="sv-service-card-body">
                  <span className="sv-service-card-icon">
                    <ServiceIcon name={svc.icon} />
                  </span>
                  <div>
                    <h3>{svc.title}</h3>
                    <p>{svc.description}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Pakej Servis Pilihan + Inline Tracking Lookup Card */}
      <section id="pakej" className="sv-section sv-section-alt">
        <div className="sv-container">
          <div className="sv-section-head">
            <h2>Pakej Servis Pilihan</h2>
            <p>Harga jelas, juruteknik bertauliah — pilih pakej yang sesuai dengan keperluan anda.</p>
          </div>

          <div className="sv-packages-grid">
            {packages.map((pkg) => {
              const isAuto = pkg.confirmation_mode === "auto_confirm";
              return (
                <article
                  key={pkg.id}
                  className={`sv-pkg-card${pkg.is_popular ? " popular" : ""}`}
                >
                  {pkg.is_popular ? (
                    <span className="sv-popular-badge">
                      <Crown size={12} aria-hidden="true" />
                      Pilihan Popular
                    </span>
                  ) : null}

                  <div className="sv-pkg-head">
                    <span className="sv-pkg-icon">
                      {pkg.category === "repair" ? (
                        <Wrench size={18} aria-hidden="true" />
                      ) : pkg.is_popular ? (
                        <Droplets size={18} aria-hidden="true" />
                      ) : (
                        <Fan size={18} aria-hidden="true" />
                      )}
                    </span>
                    <div>
                      <h3>{pkg.name}</h3>
                      <p>{pkg.description}</p>
                    </div>
                  </div>

                  <div className="sv-pkg-price">
                    <strong>{formatSenToMyr(pkg.base_price_sen).replace(".00", "")}</strong>
                    <span>{pkg.price_unit_label}</span>
                  </div>

                  <div className="sv-pkg-tags">
                    <span className={`sv-tag${isAuto ? "" : " sv-tag-amber"}`}>
                      {isAuto ? "Sah Automatik" : "Semakan Pemilik"}
                    </span>
                    <span className="sv-tag">
                      {pkg.payment_mode === "fpx_prepay" ? "FPX Online" : "Bayar di Lokasi"}
                    </span>
                  </div>

                  <ul className="sv-pkg-list">
                    {pkg.included_items.slice(0, 4).map((item) => (
                      <li key={item}>
                        <Check size={14} aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="sv-pkg-actions">
                    <button
                      type="button"
                      className="sv-btn sv-btn-outline sv-btn-sm"
                      onClick={() => openDetailModal(pkg)}
                    >
                      Lihat Butiran
                    </button>
                    <button
                      type="button"
                      className="sv-btn sv-btn-primary sv-btn-sm"
                      onClick={() => openBookingModal(pkg.id)}
                    >
                      Pilih Pakej
                    </button>
                  </div>
                </article>
              );
            })}

            {/* 4th Card: Semak Status Tempahan */}
            <aside className="sv-lookup-card" aria-label="Semak Status Tempahan">
              <div className="sv-lookup-head">
                <span className="sv-pkg-icon">
                  <Search size={17} aria-hidden="true" />
                </span>
                <h3>Semak Status Tempahan</h3>
              </div>

              <form onSubmit={handleLookup} style={{ display: "grid", gap: 10 }}>
                <div className="sv-field">
                  <label htmlFor="sv-lookup-no">No. Rujukan Tempahan</label>
                  <input
                    id="sv-lookup-no"
                    className="sv-input"
                    value={lookupNo}
                    onChange={(e) => setLookupNo(e.target.value)}
                    placeholder="Cth: SLK-250115-0087"
                  />
                </div>
                <div className="sv-field">
                  <label htmlFor="sv-lookup-phone">No. WhatsApp</label>
                  <input
                    id="sv-lookup-phone"
                    className="sv-input"
                    type="tel"
                    value={lookupPhone}
                    onChange={(e) => setLookupPhone(e.target.value)}
                    placeholder="+60 12-345 6789"
                  />
                </div>
                {lookupError ? <div className="sv-alert-error">{lookupError}</div> : null}
                <button type="submit" className="sv-btn sv-btn-primary sv-btn-sm" disabled={lookupLoading}>
                  {lookupLoading ? "Menyemak…" : "Semak Status"}
                </button>
              </form>

              {mode === "demo" ? (
                <button
                  type="button"
                  className="sv-demo-ref-btn"
                  onClick={() => {
                    setLookupNo("SLK-250115-0087");
                    setLookupPhone("+60123456789");
                    openTrackingModal(DEMO_TRACKING_RECORD);
                  }}
                >
                  Cuba Demo: SLK-250115-0087 →
                </button>
              ) : null}
            </aside>
          </div>

          {/* Mobile Quick Booking Card (mirrors mockup bottom card on 390px) */}
          <div className="sv-mobile-quick-book">
            <h3
              className="sv-heading"
              style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 800, display: "flex", alignItems: "center", gap: 7 }}
            >
              <CalendarDays size={17} style={{ color: "var(--sv-primary)" }} aria-hidden="true" />
              Tempah Servis Sekarang
            </h3>
            <div style={{ display: "grid", gap: 11 }}>
              <div className="sv-field">
                <label htmlFor="sv-qb-pkg">Pilih Servis / Pakej *</label>
                <select
                  id="sv-qb-pkg"
                  className="sv-input"
                  value={pkgId}
                  onChange={(e) => setPkgId(e.target.value)}
                >
                  {packages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({formatSenToMyr(p.base_price_sen)})
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 12, fontWeight: 700 }}>Bilangan Unit *</span>
                <div className="sv-qty-row">
                  <button
                    type="button"
                    aria-label="Kurangkan unit"
                    onClick={() => setUnitCount((v) => Math.max(1, v - 1))}
                  >
                    −
                  </button>
                  <span>{unitCount}</span>
                  <button
                    type="button"
                    aria-label="Tambah unit"
                    onClick={() => setUnitCount((v) => Math.min(20, v + 1))}
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="sv-field">
                <label htmlFor="sv-qb-date">Tarikh Servis *</label>
                <input
                  id="sv-qb-date"
                  type="date"
                  className="sv-input"
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                />
              </div>
              <div className="sv-field">
                <label>Slot Masa *</label>
                <div className="sv-slot-pills">
                  {slots.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      disabled={s.available === false}
                      className={`sv-slot-pill${slotId === s.id ? " active" : ""}`}
                      onClick={() => setSlotId(s.id)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                className="sv-btn sv-btn-primary"
                onClick={() => openBookingModal(pkgId)}
              >
                <CalendarDays size={16} aria-hidden="true" />
                Hantar Tempahan
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Cara Tempahan Berfungsi */}
      <section className="sv-section">
        <div className="sv-container">
          <div className="sv-section-head">
            <h2>Cara Tempahan Berfungsi</h2>
            <p>Hanya 3 langkah mudah untuk mendapatkan servis aircond yang kemas &amp; pantas.</p>
          </div>

          <div className="sv-steps-grid">
            <article className="sv-step-card">
              <span className="sv-step-num">1</span>
              <span className="sv-step-icon">
                <CalendarDays size={20} aria-hidden="true" />
              </span>
              <div>
                <h3>Pilih Servis &amp; Masa</h3>
                <p>Pilih pakej, tarikh dan slot masa yang masih mempunyai kekosongan.</p>
              </div>
            </article>

            <span className="sv-step-arrow" aria-hidden="true">
              <ArrowRight size={20} />
            </span>

            <article className="sv-step-card">
              <span className="sv-step-num">2</span>
              <span className="sv-step-icon">
                <ClipboardCheck size={20} aria-hidden="true" />
              </span>
              <div>
                <h3>Sahkan Tempahan</h3>
                <p>Tempahan disahkan automatik atau melalui semakan pemilik, ikut jenis pakej.</p>
              </div>
            </article>

            <span className="sv-step-arrow" aria-hidden="true">
              <ArrowRight size={20} />
            </span>

            <article className="sv-step-card">
              <span className="sv-step-num">3</span>
              <span className="sv-step-icon">
                <UserCheck size={20} aria-hidden="true" />
              </span>
              <div>
                <h3>Servis di Lokasi Anda</h3>
                <p>Juruteknik datang tepat pada masa dijadualkan &amp; kemaskini status secara langsung.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Deep Navy Footer */}
      <footer id="hubungi" className="sv-footer">
        <div className="sv-container">
          <div className="sv-footer-grid">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: "rgba(255,255,255,0.12)",
                    color: "#5EEAD4",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <Snowflake size={19} aria-hidden="true" />
                </span>
                <div>
                  <strong style={{ display: "block", fontSize: 15, color: "#FFFFFF" }}>
                    {business.business_name}
                  </strong>
                  <span style={{ fontSize: 11.5, color: "#99F6E4" }}>
                    {business.tagline || "Pakar Servis & Pembaikan Aircond"}
                  </span>
                </div>
              </div>
              <a href={waDirectUrl} target="_blank" rel="noreferrer" className="sv-footer-wa">
                <MessageCircle size={14} aria-hidden="true" />
                WhatsApp Kami
              </a>
            </div>

            <div>
              <h4>Hubungi Kami</h4>
              <ul>
                <li style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <Phone size={13} aria-hidden="true" />
                  <span>{business.phone}</span>
                </li>
                <li style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <Mail size={13} aria-hidden="true" />
                  <span>{business.email}</span>
                </li>
              </ul>
            </div>

            <div>
              <h4>Waktu Operasi</h4>
              <p style={{ display: "flex", alignItems: "flex-start", gap: 7 }}>
                <Clock size={14} style={{ marginTop: 3, flexShrink: 0 }} aria-hidden="true" />
                <span>
                  {business.operating_days}
                  <br />
                  {business.operating_hours}
                </span>
              </p>
            </div>

            <div>
              <h4>Kawasan Perkhidmatan</h4>
              <p style={{ display: "flex", alignItems: "flex-start", gap: 7 }}>
                <MapPin size={14} style={{ marginTop: 3, flexShrink: 0 }} aria-hidden="true" />
                <span>{business.service_areas}</span>
              </p>
            </div>

            <div>
              <h4>Pautan Pantas</h4>
              <ul>
                <li><a href="#pakej">→ Pakej Servis</a></li>
                <li>
                  <a
                    href="#status"
                    onClick={(e) => {
                      e.preventDefault();
                      openTrackingModal(DEMO_TRACKING_RECORD);
                    }}
                  >
                    → Semak Tempahan
                  </a>
                </li>
                <li><a href="#hubungi">→ Hubungi Kami</a></li>
              </ul>
            </div>
          </div>

          <div className="sv-footer-bottom">
            <span>© {new Date().getFullYear()} {business.business_name}. Hak cipta terpelihara.</span>
            <span>Dikuasakan oleh GOSME Suite · ServisLoka v{business.template_version || "1.0"}</span>
          </div>
        </div>
      </footer>

      {/* Modal 1: Package Details */}
      <dialog ref={detailDlgRef} className="sv-dialog" {...({ closedby: "any" } as object)}>
        <div className="sv-dlg-head">
          <h3>{detailPkg?.name || "Butiran Pakej"}</h3>
          <button type="button" className="sv-dlg-close" aria-label="Tutup" onClick={() => detailDlgRef.current?.close()}>
            <X size={16} />
          </button>
        </div>
        {detailPkg ? (
          <div className="sv-dlg-body">
            {detailPkg.image_url ? (
              <img
                src={detailPkg.image_url}
                alt={detailPkg.name}
                style={{ width: "100%", aspectRatio: "16/9", objectFit: "cover", borderRadius: 12 }}
              />
            ) : null}
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--sv-muted)", lineHeight: 1.55 }}>
              {detailPkg.description}
            </p>
            <div className="sv-summary-box">
              <div className="sv-summary-row">
                <span>Harga</span>
                <strong>
                  {formatSenToMyr(detailPkg.base_price_sen)} {detailPkg.price_unit_label}
                </strong>
              </div>
              <div className="sv-summary-row">
                <span>Anggaran Tempoh</span>
                <strong>{detailPkg.duration_minutes} minit</strong>
              </div>
              <div className="sv-summary-row">
                <span>Pengesahan</span>
                <strong>
                  {detailPkg.confirmation_mode === "auto_confirm"
                    ? "Automatik (slot terus dikunci)"
                    : "Semakan & pengesahan pemilik"}
                </strong>
              </div>
              <div className="sv-summary-row">
                <span>Kaedah Bayaran</span>
                <strong>
                  {detailPkg.payment_mode === "fpx_prepay"
                    ? "Bayar Online (FPX)"
                    : "Bayar di Lokasi (Tunai / QR)"}
                </strong>
              </div>
            </div>
            <div>
              <strong style={{ fontSize: 13, display: "block", marginBottom: 8 }}>
                Termasuk dalam pakej:
              </strong>
              <ul className="sv-pkg-list">
                {detailPkg.included_items.map((it) => (
                  <li key={it}>
                    <Check size={14} aria-hidden="true" />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              className="sv-btn sv-btn-primary"
              onClick={() => {
                detailDlgRef.current?.close();
                openBookingModal(detailPkg.id);
              }}
            >
              Tempah Pakej Ini
              <ArrowRight size={15} />
            </button>
          </div>
        ) : null}
      </dialog>

      {/* Modal 2: Booking Form */}
      <dialog ref={bookDlgRef} className="sv-dialog" {...({ closedby: "any" } as object)}>
        <div className="sv-dlg-head">
          <h3>{bookResult ? "Tempahan Berjaya Direkodkan" : "Tempah Servis Aircond"}</h3>
          <button type="button" className="sv-dlg-close" aria-label="Tutup" onClick={() => bookDlgRef.current?.close()}>
            <X size={16} />
          </button>
        </div>

        <div className="sv-dlg-body">
          {bookResult ? (
            <>
              <div className="sv-track-hero">
                <div className="sv-track-hero-top">
                  <span className="sv-track-ref">{bookResult.booking.booking_number}</span>
                  <span className={`sv-status-chip${bookResult.booking.status === "confirmed" ? " ok" : ""}`}>
                    {bookResult.booking.status_label}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 13, opacity: 0.92 }}>
                  {bookResult.booking.service_name} · {bookResult.booking.preferred_date} ·{" "}
                  {bookResult.booking.slot_label}
                </p>
              </div>
              <div className="sv-alert-info">
                <strong>Saluran WhatsApp:</strong>{" "}
                {bookResult.notificationStatus === "confirmed_sent"
                  ? "Pengesahan telah dihantar automatik melalui Fonnte."
                  : "Klik butang WhatsApp di bawah untuk pengesahan pantas terus bersama pasukan kami."}
              </div>
              <div className="sv-summary-box">
                <div className="sv-summary-row">
                  <span>Anggaran Jumlah</span>
                  <strong>{formatSenToMyr(bookResult.booking.estimated_total_sen)}</strong>
                </div>
                <div className="sv-summary-row">
                  <span>Bayaran</span>
                  <strong>
                    {bookResult.booking.payment_mode === "fpx_prepay"
                      ? "FPX Online"
                      : "Bayar di Lokasi (Tunai / QR)"}
                  </strong>
                </div>
              </div>
              <div style={{ display: "grid", gap: 8 }}>
                {bookResult.whatsappUrl ? (
                  <a
                    href={bookResult.whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="sv-btn sv-btn-primary"
                  >
                    <MessageCircle size={16} />
                    Hantar Ringkasan ke WhatsApp
                  </a>
                ) : null}
                <button
                  type="button"
                  className="sv-btn sv-btn-outline"
                  onClick={() => {
                    bookDlgRef.current?.close();
                    openTrackingModal(bookResult.booking);
                  }}
                >
                  Lihat Status &amp; Tracking Kerja →
                </button>
              </div>
            </>
          ) : (
            <form onSubmit={handleSubmitBooking} style={{ display: "grid", gap: 12 }}>
              {bookError ? <div className="sv-alert-error">{bookError}</div> : null}

              <div className="sv-form-grid sv-form-grid-2">
                <div className="sv-field">
                  <label htmlFor="sv-m-pkg">Pakej Servis *</label>
                  <select
                    id="sv-m-pkg"
                    className="sv-input"
                    value={pkgId}
                    onChange={(e) => setPkgId(e.target.value)}
                    required
                  >
                    {packages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatSenToMyr(p.base_price_sen)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sv-field">
                  <label htmlFor="sv-m-date">Tarikh Pilihan *</label>
                  <input
                    id="sv-m-date"
                    type="date"
                    className="sv-input"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              {dateBlockedMsg ? <div className="sv-alert-error">{dateBlockedMsg}</div> : null}

              <div className="sv-field">
                <label>Pilih Slot Masa (Kapasiti Langsung) *</label>
                <div className="sv-slot-pills">
                  {slots.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      disabled={s.available === false}
                      className={`sv-slot-pill${slotId === s.id ? " active" : ""}`}
                      onClick={() => setSlotId(s.id)}
                    >
                      {s.label}
                      <span className="sv-slot-cap">
                        {s.available === false
                          ? "Penuh"
                          : typeof s.remaining === "number"
                            ? `${s.remaining} baki`
                            : "Tersedia"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="sv-form-grid sv-form-grid-2">
                <div className="sv-field">
                  <label htmlFor="sv-m-name">Nama Penuh *</label>
                  <input
                    id="sv-m-name"
                    className="sv-input"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ahmad bin Rahman"
                    required
                  />
                </div>
                <div className="sv-field">
                  <label htmlFor="sv-m-phone">No. WhatsApp *</label>
                  <input
                    id="sv-m-phone"
                    type="tel"
                    className="sv-input"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="012-345 6789"
                    required
                  />
                </div>
              </div>

              <div className="sv-field">
                <label htmlFor="sv-m-addr">Alamat Servis *</label>
                <textarea
                  id="sv-m-addr"
                  rows={2}
                  className="sv-input"
                  value={serviceAddress}
                  onChange={(e) => setServiceAddress(e.target.value)}
                  placeholder="No. 18, Jalan Bukit 3, Taman Maju"
                  required
                />
              </div>

              <div className="sv-form-grid sv-form-grid-2">
                <div className="sv-field">
                  <label htmlFor="sv-m-pc">Poskod</label>
                  <input
                    id="sv-m-pc"
                    className="sv-input"
                    value={postcode}
                    onChange={(e) => setPostcode(e.target.value)}
                    placeholder="43000"
                  />
                </div>
                <div className="sv-field">
                  <label htmlFor="sv-m-area">Kawasan</label>
                  <input
                    id="sv-m-area"
                    className="sv-input"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="Kajang / Bangi"
                  />
                </div>
              </div>

              <div className="sv-form-grid sv-form-grid-2">
                <div className="sv-field">
                  <label>Bilangan Unit Aircond</label>
                  <div className="sv-qty-row">
                    <button type="button" onClick={() => setUnitCount((v) => Math.max(1, v - 1))}>
                      −
                    </button>
                    <span>{unitCount}</span>
                    <button type="button" onClick={() => setUnitCount((v) => Math.min(20, v + 1))}>
                      +
                    </button>
                  </div>
                </div>
                <div className="sv-field">
                  <label htmlFor="sv-m-type">Jenis Aircond</label>
                  <select
                    id="sv-m-type"
                    className="sv-input"
                    value={acType}
                    onChange={(e) => setAcType(e.target.value)}
                  >
                    <option>Wall-Mounted Split (1.0 HP)</option>
                    <option>Wall-Mounted Split (1.5 HP)</option>
                    <option>Wall-Mounted Split (2.0 HP)</option>
                    <option>Inverter</option>
                    <option>Cassette / Siling</option>
                  </select>
                </div>
              </div>

              <div className="sv-form-grid sv-form-grid-2">
                <div className="sv-field">
                  <label htmlFor="sv-m-brand">Jenama / Model (Pilihan)</label>
                  <input
                    id="sv-m-brand"
                    className="sv-input"
                    value={acBrandModel}
                    onChange={(e) => setAcBrandModel(e.target.value)}
                    placeholder="Cth: Daikin / Panasonic"
                  />
                </div>
                <div className="sv-field">
                  <label htmlFor="sv-m-email">E-mel Notifikasi (Pilihan)</label>
                  <input
                    id="sv-m-email"
                    type="email"
                    className="sv-input"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="anda@email.com"
                  />
                </div>
              </div>

              <div className="sv-field">
                <label htmlFor="sv-m-prob">Penerangan Masalah / Nota Tambahan</label>
                <textarea
                  id="sv-m-prob"
                  rows={2}
                  className="sv-input"
                  value={problemDesc}
                  onChange={(e) => setProblemDesc(e.target.value)}
                  placeholder="Cth: Aircond bilik utama kurang sejuk atau ada bunyi bocor."
                />
              </div>

              <div className="sv-field">
                <label>Gambar Kerosakan (Pilihan · JPG/PNG/WebP, maks 5 MB)</label>
                <label className="sv-upload-drop">
                  <Upload size={18} style={{ color: "var(--sv-primary)" }} aria-hidden="true" />
                  <span>{uploadingPhoto ? "Sedang memuat naik…" : "Klik untuk muat naik gambar kerosakan"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    disabled={uploadingPhoto}
                    style={{ display: "none" }}
                  />
                </label>
                {damagePhotos.length > 0 ? (
                  <div className="sv-photo-thumbs" style={{ marginTop: 8 }}>
                    {damagePhotos.map((u, idx) => (
                      <img key={`${u}-${idx}`} src={u} alt={`Gambar kerosakan ${idx + 1}`} />
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="sv-summary-box">
                <div className="sv-summary-row">
                  <span>
                    {selectedPkg?.name}{" "}
                    {estimate.is_inspection_fee ? "(Yuran Pemeriksaan)" : `× ${unitCount} unit`}
                  </span>
                  <span>{formatSenToMyr(estimate.subtotal_sen)}</span>
                </div>
                {estimate.travel_fee_sen > 0 ? (
                  <div className="sv-summary-row">
                    <span>Caj Perjalanan</span>
                    <span>{formatSenToMyr(estimate.travel_fee_sen)}</span>
                  </div>
                ) : null}
                <div className="sv-summary-row sv-summary-total">
                  <span>Anggaran Jumlah</span>
                  <span>{formatSenToMyr(estimate.estimated_total_sen)}</span>
                </div>
                <div style={{ fontSize: 11.5, color: "var(--sv-muted)", display: "flex", gap: 6, alignItems: "center" }}>
                  <ShieldCheck size={14} style={{ color: "var(--sv-primary)", flexShrink: 0 }} />
                  <span>
                    {selectedPkg?.confirmation_mode === "auto_confirm"
                      ? "Mod Automatik: Slot terus dikunci selepas dihantar."
                      : "Mod Semakan Pemilik: Kami sahkan masa & sebut harga dahulu."}
                    {" · "}
                    {selectedPkg?.payment_mode === "fpx_prepay"
                      ? "Bayar Online (FPX)"
                      : "Bayar di Lokasi (Tunai / QR)"}
                  </span>
                </div>
              </div>

              <button type="submit" className="sv-btn sv-btn-primary" disabled={submitting}>
                {submitting ? "Sedang menghantar…" : "Hantar Tempahan Servis →"}
              </button>
            </form>
          )}
        </div>
      </dialog>

      {/* Modal 3: Job Tracking & Quote Approval */}
      <dialog ref={trackDlgRef} className="sv-dialog" {...({ closedby: "any" } as object)}>
        <div className="sv-dlg-head">
          <h3>Status &amp; Tracking Kerja</h3>
          <button type="button" className="sv-dlg-close" aria-label="Tutup" onClick={() => trackDlgRef.current?.close()}>
            <X size={16} />
          </button>
        </div>

        <div className="sv-dlg-body">
          {activeTracking ? (
            <>
              <div className="sv-track-hero">
                <div className="sv-track-hero-top">
                  <span className="sv-track-ref">{activeTracking.booking_number}</span>
                  <span
                    className={`sv-status-chip${
                      activeTracking.status === "completed" || activeTracking.status === "confirmed"
                        ? " ok"
                        : activeTracking.status.includes("progress") || activeTracking.status === "technician_en_route"
                          ? " info"
                          : ""
                    }`}
                  >
                    {activeTracking.status_label}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 13, opacity: 0.92 }}>
                  {activeTracking.service_name} · {activeTracking.preferred_date} ·{" "}
                  {activeTracking.slot_label || "Fleksibel"}
                </p>
                <p style={{ margin: 0, fontSize: 12, opacity: 0.85 }}>
                  Lokasi: {activeTracking.masked_address}
                  {activeTracking.assigned_technician ? ` · ${activeTracking.assigned_technician}` : ""}
                </p>
              </div>

              {activeTracking.quote ? (
                <div className={`sv-quote-box${activeTracking.quote.status === "approved" ? " approved" : ""}`}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ fontSize: 13.5 }}>Sebut Harga Pembaikan</strong>
                    <span className={`sv-status-chip${activeTracking.quote.status === "approved" ? " ok" : ""}`}>
                      {activeTracking.quote.status === "approved"
                        ? "Diluluskan"
                        : activeTracking.quote.status === "rejected"
                          ? "Perlu Semakan"
                          : "Menunggu Kelulusan"}
                    </span>
                  </div>
                  <div style={{ display: "grid", gap: 5 }}>
                    {activeTracking.quote.items.map((it) => (
                      <div key={it.id} className="sv-quote-item">
                        <span>
                          {it.label} × {it.qty}
                        </span>
                        <strong>{formatSenToMyr(it.line_total_sen)}</strong>
                      </div>
                    ))}
                    <div className="sv-summary-row sv-summary-total">
                      <span>Jumlah Keseluruhan</span>
                      <span>{formatSenToMyr(activeTracking.quote.total_sen)}</span>
                    </div>
                  </div>
                  {activeTracking.quote.owner_note ? (
                    <p style={{ margin: 0, fontSize: 12, color: "var(--sv-muted)" }}>
                      Catatan: {activeTracking.quote.owner_note}
                    </p>
                  ) : null}
                  {activeTracking.quote.status === "pending" ? (
                    <div className="sv-quote-actions">
                      <button
                        type="button"
                        className="sv-btn sv-btn-outline sv-btn-sm"
                        disabled={quoteBusy}
                        onClick={() => handleQuoteDecision("reject")}
                      >
                        Minta Semakan
                      </button>
                      <button
                        type="button"
                        className="sv-btn sv-btn-primary sv-btn-sm"
                        disabled={quoteBusy}
                        onClick={() => handleQuoteDecision("approve")}
                      >
                        <CheckCircle2 size={14} />
                        Luluskan Sebut Harga
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div>
                <strong style={{ fontSize: 13, display: "block", marginBottom: 10 }}>
                  Sejarah Kemaskini Status
                </strong>
                <div className="sv-timeline">
                  {activeTracking.status_logs.map((log) => (
                    <div key={log.id} className="sv-tl-item">
                      <span className="sv-tl-dot" aria-hidden="true" />
                      <strong>{log.to_status_label}</strong>
                      {log.public_note ? <small>{log.public_note}</small> : null}
                      {log.created_at ? (
                        <small style={{ opacity: 0.7 }}>
                          {new Date(log.created_at).toLocaleString("ms-MY", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                          {log.actor_name ? ` · ${log.actor_name}` : ""}
                        </small>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>

              <a href={waDirectUrl} target="_blank" rel="noreferrer" className="sv-btn sv-btn-primary">
                <MessageCircle size={16} />
                Hubungi Pasukan via WhatsApp
              </a>
            </>
          ) : null}
        </div>
      </dialog>
    </div>
  );
}
