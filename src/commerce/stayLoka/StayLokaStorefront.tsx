import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import {
  BedDouble,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Home,
  Info,
  Lock,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  Users,
  Utensils,
  Wifi,
  Wind,
  X,
} from "lucide-react";
import {
  buildStayLokaWhatsAppConfirmationMessage,
  buildStayLokaWhatsAppUrl,
  calculateStayQuote,
  formatIsoDateParts,
  formatMalayDateShort,
  formatMalayDateWithDay,
  getDayOfWeekIso,
  getDaysInMonthIso,
  hasUnavailableOverlap,
  todayIsoInMalaysia,
} from "../../../shared/stayLokaBooking.mjs";
import { formatMyrFromSen } from "../../lib/commerceApi.ts";
import { laravelIdentityApiBase } from "../../lib/identityApi.ts";
import {
  DEMO_STAYLOKA_SAMPLE_BOOKING,
  type StayLokaBookingRecord,
  type StayLokaPropertyConfig,
  type StayLokaUnitItem,
} from "./demoStayLokaData.ts";
import "./stayloka.css";

type Props = {
  mode: "demo" | "live";
  slug: string;
  property: StayLokaPropertyConfig;
  units: StayLokaUnitItem[];
  showPreviewBanner?: boolean;
};

const MONTH_NAMES = [
  "Januari", "Februari", "Mac", "April", "Mei", "Jun",
  "Julai", "Ogos", "September", "Oktober", "November", "Disember",
] as const;

const DOW_LABELS = ["Aha", "Isn", "Sel", "Rab", "Kha", "Jum", "Sab"] as const;

function attachClosedByFallback(dialog: HTMLDialogElement | null) {
  if (!dialog || "closedBy" in HTMLDialogElement.prototype) return () => {};
  let pressedOutside = false;
  const isOutside = (e: PointerEvent) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  const onDown = (e: PointerEvent) => { pressedOutside = isOutside(e); };
  const onUp = (e: PointerEvent) => { if (pressedOutside && isOutside(e)) dialog.close(); };
  dialog.addEventListener("pointerdown", onDown);
  dialog.addEventListener("pointerup", onUp);
  return () => {
    dialog.removeEventListener("pointerdown", onDown);
    dialog.removeEventListener("pointerup", onUp);
  };
}

export function StayLokaStorefront({
  mode,
  slug,
  property,
  units,
  showPreviewBanner = false,
}: Props) {
  const today = useMemo(() => todayIsoInMalaysia(), []);
  const initialYearMonth = mode === "demo" ? { year: 2027, month: 1 } : {
    year: Number(today.slice(0, 4)),
    month: Number(today.slice(5, 7)),
  };

  // Search bar state
  const [searchCheckIn, setSearchCheckIn] = useState(mode === "demo" ? "2027-01-14" : "");
  const [searchCheckOut, setSearchCheckOut] = useState(mode === "demo" ? "2027-01-16" : "");
  const [searchGuests, setSearchGuests] = useState(2);

  // Selected Unit & Calendar Modal (Screen 2 & 3)
  const [activeUnit, setActiveUnit] = useState<StayLokaUnitItem | null>(null);
  const [calYear, setCalYear] = useState(initialYearMonth.year);
  const [calMonth, setCalMonth] = useState(initialYearMonth.month);
  const [checkIn, setCheckIn] = useState(mode === "demo" ? "2027-01-14" : "");
  const [checkOut, setCheckOut] = useState(mode === "demo" ? "2027-01-16" : "");
  const [unavailableDates, setUnavailableDates] = useState<Set<string>>(new Set());
  const [activeImg, setActiveImg] = useState<string | null>(null);

  // Guest Checkout (Screen 4)
  const [guestName, setGuestName] = useState(mode === "demo" ? "Ahmad bin Rahman" : "");
  const [guestPhone, setGuestPhone] = useState(mode === "demo" ? "+60123456789" : "");
  const [guestEmail, setGuestEmail] = useState(mode === "demo" ? "ahmad@email.com" : "");
  const [adultsCount, setAdultsCount] = useState(2);
  const [childrenCount, setChildrenCount] = useState(mode === "demo" ? 2 : 0);
  const [paymentMethod, setPaymentMethod] = useState<"toyyibpay" | "billplz" | "whatsapp">(
    property.online_payment_enabled && property.payment_provider
      ? property.payment_provider
      : "whatsapp",
  );
  const [policyAccepted, setPolicyAccepted] = useState(mode === "demo");
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Confirmation & Semak Tempahan (Screen 5)
  const [activeBooking, setActiveBooking] = useState<StayLokaBookingRecord | null>(null);
  const [lookupNo, setLookupNo] = useState(mode === "demo" ? "STY-250117-0008" : "");
  const [lookupPhone, setLookupPhone] = useState(mode === "demo" ? "0123456789" : "");
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const unitDlgRef = useRef<HTMLDialogElement>(null);
  const checkoutDlgRef = useRef<HTMLDialogElement>(null);
  const confirmDlgRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const cleanups = [
      attachClosedByFallback(unitDlgRef.current),
      attachClosedByFallback(checkoutDlgRef.current),
      attachClosedByFallback(confirmDlgRef.current),
    ];
    return () => cleanups.forEach((fn) => fn());
  }, []);

  // Auto-open confirmation on FPX return (?booking=token)
  useEffect(() => {
    if (mode !== "live") return;
    const token = new URLSearchParams(window.location.search).get("booking");
    if (!token) return;
    const base = laravelIdentityApiBase();
    fetch(`${base}/api/public/stayloka/${encodeURIComponent(slug)}/bookings/${encodeURIComponent(token)}`, {
      headers: { Accept: "application/json" },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { booking?: StayLokaBookingRecord } | null) => {
        if (j?.booking) {
          setActiveBooking(j.booking);
          confirmDlgRef.current?.showModal();
        }
      })
      .catch(() => {});
  }, [mode, slug]);

  function showToast(msg: string) {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((curr) => (curr === msg ? null : curr)), 2400);
  }

  const brandStyle = useMemo(
    () => ({ "--sl-primary": property.primary_color || "#075B46" }) as CSSProperties,
    [property.primary_color],
  );

  const waSupportUrl = useMemo(
    () =>
      buildStayLokaWhatsAppUrl(
        property.whatsapp_number,
        `Hai ${property.property_name}, saya ingin bertanya mengenai ketersediaan bilik / chalet.`,
      ),
    [property.whatsapp_number, property.property_name],
  );

  const visibleUnits = useMemo(
    () => units.filter((u) => u.max_guests >= Math.max(1, searchGuests)),
    [units, searchGuests],
  );

  async function openUnit(unit: StayLokaUnitItem) {
    setActiveUnit(unit);
    setActiveImg(unit.image_url);
    setCheckoutError(null);
    if (searchCheckIn && searchCheckOut) {
      setCheckIn(searchCheckIn);
      setCheckOut(searchCheckOut);
    }
    if (mode === "demo") {
      setUnavailableDates(new Set(unit.demo_unavailable_dates ?? []));
      setCalYear(2027);
      setCalMonth(1);
    } else {
      setUnavailableDates(new Set());
      const base = laravelIdentityApiBase();
      fetch(`${base}/api/public/stayloka/${encodeURIComponent(slug)}/units/${encodeURIComponent(unit.id)}/availability`, {
        headers: { Accept: "application/json" },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((j: { unavailable_dates?: string[] } | null) => {
          if (j?.unavailable_dates) setUnavailableDates(new Set(j.unavailable_dates));
        })
        .catch(() => {});
    }
    unitDlgRef.current?.showModal();
  }

  const activeQuote = useMemo(() => {
    if (!activeUnit || !checkIn || !checkOut) return null;
    if (hasUnavailableOverlap(checkIn, checkOut, unavailableDates)) return null;
    const q = calculateStayQuote({
      checkIn,
      checkOut,
      weekdayRateSen: activeUnit.weekday_rate_sen,
      weekendRateSen: activeUnit.weekend_rate_sen,
      cleaningFeeSen: activeUnit.cleaning_fee_sen,
      weekendDays: property.weekend_days,
      seasonalRates: activeUnit.seasonal_rates,
      depositPercent: property.deposit_percent,
    });
    return q.nightsCount > 0 ? q : null;
  }, [activeUnit, checkIn, checkOut, unavailableDates, property.weekend_days, property.deposit_percent]);

  const calendarCells = useMemo(() => {
    const firstDate = formatIsoDateParts(calYear, calMonth, 1);
    const startDow = getDayOfWeekIso(firstDate); // 0=Aha..6=Sab
    const totalDays = getDaysInMonthIso(calYear, calMonth);
    const wkSet = new Set(property.weekend_days ?? [5, 6]);
    const cells: Array<{ date: string; day: number; isWeekend: boolean; booked: boolean; past: boolean } | null> = [];
    for (let i = 0; i < startDow; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) {
      const dateStr = formatIsoDateParts(calYear, calMonth, d);
      const dow = getDayOfWeekIso(dateStr);
      cells.push({
        date: dateStr,
        day: d,
        isWeekend: wkSet.has(dow),
        booked: unavailableDates.has(dateStr),
        past: mode !== "demo" && dateStr < today,
      });
    }
    return cells;
  }, [calYear, calMonth, property.weekend_days, unavailableDates, mode, today]);

  function onCalendarDayClick(dateStr: string, disabled: boolean) {
    if (disabled) return;
    if (!checkIn || (checkIn && checkOut)) {
      setCheckIn(dateStr);
      setCheckOut("");
      return;
    }
    if (dateStr <= checkIn) {
      setCheckIn(dateStr);
      setCheckOut("");
      return;
    }
    if (hasUnavailableOverlap(checkIn, dateStr, unavailableDates)) {
      showToast("Julat tarikh mengandungi tarikh yang sudah ditempah.");
      return;
    }
    setCheckOut(dateStr);
  }

  function shiftMonth(delta: number) {
    let m = calMonth + delta;
    let y = calYear;
    if (m > 12) { m = 1; y += 1; }
    if (m < 1) { m = 12; y -= 1; }
    setCalYear(y);
    setCalMonth(m);
  }

  async function handleBookingSubmit(e: FormEvent) {
    e.preventDefault();
    if (!activeUnit || !activeQuote) return;
    setCheckoutError(null);
    if (!policyAccepted) {
      setCheckoutError("Sila tandakan persetujuan polisi tempahan sebelum meneruskan.");
      return;
    }

    if (mode === "demo") {
      const demoBooking: StayLokaBookingRecord = {
        booking_number: "STY-250117-0008",
        tracking_token: "sty-demo-08",
        unit_id: activeUnit.id,
        unit_name: activeUnit.name,
        unit_image_url: activeUnit.image_url,
        guest_name: guestName.trim() || "Ahmad bin Rahman",
        adults_count: adultsCount,
        children_count: childrenCount,
        guests_count: adultsCount + childrenCount,
        check_in_date: checkIn,
        check_out_date: checkOut,
        nights_count: activeQuote.nightsCount,
        total_sen: activeQuote.totalSen,
        deposit_percent: activeQuote.depositPercent,
        deposit_sen: activeQuote.depositSen,
        balance_sen: activeQuote.balanceSen,
        status: "confirmed",
        payment_method: paymentMethod,
        payment_status: "paid",
      };
      setActiveBooking(demoBooking);
      checkoutDlgRef.current?.close();
      confirmDlgRef.current?.showModal();
      return;
    }

    setSubmitting(true);
    try {
      const base = laravelIdentityApiBase();
      const res = await fetch(`${base}/api/public/stayloka/${encodeURIComponent(slug)}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          unit_id: activeUnit.id,
          guest_name: guestName.trim(),
          guest_phone: guestPhone.trim(),
          guest_email: guestEmail.trim() || undefined,
          adults_count: adultsCount,
          children_count: childrenCount,
          check_in_date: checkIn,
          check_out_date: checkOut,
          payment_method: paymentMethod,
          policy_accepted: true,
          return_url: window.location.href.split("?")[0],
        }),
      });
      const json = (await res.json()) as {
        message?: string;
        booking?: StayLokaBookingRecord;
        payment_url?: string | null;
      };
      if (!res.ok) {
        setCheckoutError(json.message || "Gagal mencipta tempahan.");
        return;
      }
      if (json.payment_url) {
        window.location.href = json.payment_url;
        return;
      }
      if (json.booking) {
        setActiveBooking(json.booking);
        checkoutDlgRef.current?.close();
        confirmDlgRef.current?.showModal();
      }
    } catch {
      setCheckoutError("Ralat rangkaian. Sila cuba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    setLookupError(null);
    if (mode === "demo") {
      if (lookupNo.trim().toUpperCase() === "STY-250117-0008") {
        setActiveBooking(DEMO_STAYLOKA_SAMPLE_BOOKING);
        return;
      }
      setLookupError("Untuk demo, gunakan No. Tempahan STY-250117-0008.");
      return;
    }
    try {
      const base = laravelIdentityApiBase();
      const res = await fetch(`${base}/api/public/stayloka/${encodeURIComponent(slug)}/lookup`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ booking_number: lookupNo.trim(), guest_phone: lookupPhone.trim() }),
      });
      const json = (await res.json()) as { message?: string; booking?: StayLokaBookingRecord };
      if (!res.ok || !json.booking) {
        setLookupError(json.message || "Tempahan tidak ditemui.");
        return;
      }
      setActiveBooking(json.booking);
    } catch {
      setLookupError("Ralat rangkaian.");
    }
  }

  function bookingWhatsAppMapsUrl(booking: StayLokaBookingRecord): string | null {
    const unit = units.find((u) => u.id === booking.unit_id);
    const mapsUrl = unit?.google_maps_url || property.google_maps_url || null;
    const guests =
      booking.children_count > 0
        ? `${booking.adults_count} Dewasa, ${booking.children_count} Kanak-kanak`
        : `${booking.guests_count} Dewasa`;
    const msg = buildStayLokaWhatsAppConfirmationMessage({
      propertyName: property.property_name,
      unitName: booking.unit_name,
      bookingNumber: booking.booking_number,
      guestName: booking.guest_name,
      checkIn: booking.check_in_date,
      checkOut: booking.check_out_date,
      nightsCount: booking.nights_count,
      guestsSummary: guests,
      totalSen: booking.total_sen,
      depositSen: booking.deposit_sen,
      balanceSen: booking.balance_sen,
      googleMapsUrl: mapsUrl,
    });
    return buildStayLokaWhatsAppUrl(property.whatsapp_number, msg);
  }

  return (
    <div className="sl-root" style={brandStyle} id="sl-top">
      {showPreviewBanner ? (
        <div className="sl-preview-bar">
          <div className="sl-preview-bar-inner">
            <span className="sl-preview-chip">
              <Home size={13} aria-hidden="true" />
              Pratonton Template Pelancongan #1: StayLoka v1.0 · GOSME Suite
            </span>
            <div className="sl-preview-links">
              <span>Semak Tempahan: <strong>STY-250117-0008</strong></span>
              <a href="/suite">Lihat GOSME Suite →</a>
            </div>
          </div>
        </div>
      ) : null}

      {/* DARK EMERALD STICKY HEADER */}
      <header className="sl-header">
        <div className="sl-container sl-header-row">
          <button type="button" className="sl-brand" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            <span className="sl-brand-mark" aria-hidden="true">
              {property.logo_url ? <img src={property.logo_url} alt="" /> : <Home size={20} />}
            </span>
            <span>
              <span className="sl-brand-name" style={{ display: "block" }}>{property.property_name}</span>
              <span className="sl-brand-sub" style={{ display: "block" }}>Homestay &amp; Chalet</span>
            </span>
          </button>

          <nav className="sl-nav" aria-label="Menu utama">
            <a href="#sl-units">Penginapan</a>
            <a href="#sl-trust">Kemudahan</a>
            <a href="#sl-footer">Lokasi</a>
            <a href="#sl-footer">Hubungi</a>
          </nav>

          <div className="sl-header-actions">
            <span className="sl-curr-pill">BM · RM</span>
            <button
              type="button"
              className="sl-track-btn"
              onClick={() => {
                setActiveBooking(null);
                setLookupError(null);
                confirmDlgRef.current?.showModal();
              }}
            >
              <Search size={14} aria-hidden="true" />
              <span className="sl-track-lbl">Semak Tempahan</span>
            </button>
            <a href="#sl-units" className="sl-header-cta">Tempah Sekarang</a>
            {waSupportUrl ? (
              <a href={waSupportUrl} target="_blank" rel="noreferrer" className="sl-header-wa" aria-label="WhatsApp">
                <MessageCircle size={18} aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </div>
      </header>

      {/* SCREEN 1: FULL-BLEED SCENIC HERO + FLOATING SEARCH BAR */}
      <section className="sl-hero-wrap">
        <div className="sl-hero">
          {property.hero_image_url ? (
            <img src={property.hero_image_url} alt={property.property_name} className="sl-hero-img" />
          ) : null}
          <div className="sl-hero-scrim" aria-hidden="true" />
          <div className="sl-container" style={{ position: "relative", zIndex: 2 }}>
            <div className="sl-hero-inner">
              <h1>{property.hero_title}</h1>
              <p>{property.hero_subtitle}</p>
            </div>
          </div>
        </div>

        <div className="sl-container">
          <div className="sl-search-card">
            <div className="sl-search-field">
              <label htmlFor="sl-s-in">
                <CalendarDays size={13} aria-hidden="true" />
                Tarikh Check-in
              </label>
              <input
                id="sl-s-in"
                type="date"
                value={searchCheckIn}
                onChange={(e) => setSearchCheckIn(e.target.value)}
              />
            </div>
            <div className="sl-search-field">
              <label htmlFor="sl-s-out">
                <CalendarDays size={13} aria-hidden="true" />
                Tarikh Check-out
              </label>
              <input
                id="sl-s-out"
                type="date"
                value={searchCheckOut}
                onChange={(e) => setSearchCheckOut(e.target.value)}
              />
            </div>
            <div className="sl-search-field">
              <label htmlFor="sl-s-guests">
                <Users size={13} aria-hidden="true" />
                Tetamu
              </label>
              <select
                id="sl-s-guests"
                value={searchGuests}
                onChange={(e) => setSearchGuests(Number(e.target.value))}
              >
                <option value={2}>2 Dewasa</option>
                <option value={4}>4 Tetamu</option>
                <option value={6}>6 Tetamu</option>
                <option value={8}>8 Tetamu</option>
              </select>
            </div>
            <button
              type="button"
              className="sl-btn-accent"
              onClick={() => document.getElementById("sl-units")?.scrollIntoView({ behavior: "smooth" })}
            >
              <Search size={16} aria-hidden="true" />
              Cari Penginapan
            </button>
          </div>
        </div>
      </section>

      <main className="sl-container">
        {/* 4-COLUMN TRUST STRIP */}
        <section className="sl-trust" id="sl-trust" aria-label="Kelebihan penginapan">
          <div className="sl-trust-item">
            <span className="sl-trust-ico" aria-hidden="true"><BedDouble size={17} /></span>
            <span>Penginapan Selesa &amp; Bersih</span>
          </div>
          <div className="sl-trust-item">
            <span className="sl-trust-ico" aria-hidden="true"><MapPin size={17} /></span>
            <span>Lokasi Strategik Dekat Tarikan</span>
          </div>
          <div className="sl-trust-item">
            <span className="sl-trust-ico" aria-hidden="true"><Utensils size={17} /></span>
            <span>Kemudahan Lengkap</span>
          </div>
          <div className="sl-trust-item hide-sm">
            <span className="sl-trust-ico" style={{ background: "#DCFCE7", color: "#15803D" }} aria-hidden="true">
              <MessageCircle size={17} />
            </span>
            <span>Sokongan WhatsApp Pantas &amp; Mesra</span>
          </div>
        </section>

        {/* UNITS GRID (3 Col Desktop / 2 Col Mobile) */}
        <section id="sl-units">
          <div className="sl-sec-head">
            <h2>Pilihan Penginapan di {property.property_name}</h2>
            <p>Pilih homestay atau chalet yang sesuai untuk percutian anda.</p>
          </div>

          <div className="sl-grid">
            {visibleUnits.map((unit) => (
              <article key={unit.id} className="sl-card">
                <button
                  type="button"
                  className="sl-card-media"
                  onClick={() => void openUnit(unit)}
                  aria-label={`Lihat ${unit.name}`}
                >
                  {unit.image_url ? <img src={unit.image_url} alt={unit.name} /> : null}
                  <span className="sl-type-badge">{unit.unit_type}</span>
                </button>
                <div className="sl-card-body">
                  <h3 className="sl-card-title">{unit.name}</h3>
                  {unit.description ? <p className="sl-card-desc">{unit.description}</p> : null}
                  <div className="sl-meta-row">
                    <span className="sl-meta-item">
                      <BedDouble size={13} aria-hidden="true" />
                      {unit.bedrooms} Bilik Tidur
                    </span>
                    <span className="sl-meta-item">
                      <Users size={13} aria-hidden="true" />
                      Hingga {unit.max_guests} Tetamu
                    </span>
                    <span className="sl-meta-item">
                      <Wifi size={13} aria-hidden="true" />
                      Wi-Fi
                    </span>
                    <span className="sl-meta-item">
                      <Wind size={13} aria-hidden="true" />
                      Penyaman Udara
                    </span>
                  </div>
                  <div className="sl-card-foot">
                    <div>
                      <span className="sl-price-lbl">Daripada</span>
                      <span className="sl-price-now">{formatMyrFromSen(unit.weekday_rate_sen)}</span>
                      <span className="sl-price-unit">/malam</span>
                    </div>
                    <button
                      type="button"
                      className="sl-btn-primary"
                      onClick={() => void openUnit(unit)}
                    >
                      Semak Kekosongan →
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      {/* DARK EMERALD FOOTER */}
      <footer className="sl-footer" id="sl-footer">
        <div className="sl-container sl-footer-grid">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="sl-brand-mark" aria-hidden="true"><Home size={19} /></span>
            <div>
              <strong style={{ display: "block", fontSize: 16, color: "#fff" }}>{property.property_name}</strong>
              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.8)" }}>Homestay &amp; Chalet</span>
            </div>
          </div>

          <div>
            <h3>Lokasi Kami</h3>
            <p>{property.address || "Lokasi tepat dihantar melalui WhatsApp selepas tempahan disahkan."}</p>
          </div>

          <div>
            <h3>Waktu Operasi</h3>
            <p>Setiap Hari</p>
            <p>{property.operating_hours || "8.00 pagi – 10.00 malam"}</p>
          </div>

          <div>
            <h3>Hubungi Kami</h3>
            {waSupportUrl ? (
              <a href={waSupportUrl} target="_blank" rel="noreferrer" className="sl-footer-wa">
                <MessageCircle size={14} aria-hidden="true" />
                WhatsApp Sekarang
              </a>
            ) : null}
          </div>

          <div>
            <h3>Pautan Pantas</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <a href="#sl-units">Penginapan</a>
              <button
                type="button"
                onClick={() => {
                  setActiveBooking(null);
                  setLookupError(null);
                  confirmDlgRef.current?.showModal();
                }}
              >
                Semak Tempahan
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* MOBILE STICKY TERRACOTTA BAR */}
      <button
        type="button"
        className="sl-sticky-bar"
        onClick={() => {
          const first = visibleUnits[0] ?? units[0];
          if (first) void openUnit(first);
        }}
      >
        <CalendarDays size={17} aria-hidden="true" />
        Semak Kekosongan
      </button>

      {/* SCREEN 2 & 3: UNIT DETAIL + COLOR-CODED CALENDAR + LIVE PRICING */}
      <dialog
        ref={unitDlgRef}
        className="sl-dialog sl-dialog-unit"
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby="sl-u-heading"
      >
        <div className="sl-dlg-head">
          <strong style={{ fontSize: 15 }}>Pilih Tarikh Penginapan &amp; Butiran Unit</strong>
          <button type="button" className="sl-dlg-close" onClick={() => unitDlgRef.current?.close()} aria-label="Tutup">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        {activeUnit ? (
          <div className="sl-dlg-body sl-split-2">
            {/* LEFT: COLOR-CODED CALENDAR (Master Mockup Screen 2) */}
            <div>
              <div className="sl-cal-legend">
                <span className="sl-leg-item">
                  <span className="sl-leg-swatch" style={{ background: "var(--sl-weekday-bg)" }} />
                  Hari Biasa ({formatMyrFromSen(activeUnit.weekday_rate_sen)})
                </span>
                <span className="sl-leg-item">
                  <span className="sl-leg-swatch" style={{ background: "var(--sl-weekend-bg)" }} />
                  Hujung Minggu ({formatMyrFromSen(activeUnit.weekend_rate_sen)})
                </span>
                <span className="sl-leg-item">
                  <span className="sl-leg-swatch" style={{ background: "var(--sl-booked-bg)" }} />
                  Tidak Tersedia
                </span>
              </div>

              <div className="sl-cal-nav">
                <button type="button" onClick={() => shiftMonth(-1)} aria-label="Bulan sebelumnya">
                  <ChevronLeft size={16} aria-hidden="true" />
                </button>
                <strong style={{ fontSize: 15 }}>
                  {MONTH_NAMES[calMonth - 1]} {calYear}
                </strong>
                <button type="button" onClick={() => shiftMonth(1)} aria-label="Bulan seterusnya">
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>

              <div className="sl-cal-grid">
                {DOW_LABELS.map((d) => (
                  <div key={d} className="sl-cal-dow">{d}</div>
                ))}
                {calendarCells.map((cell, i) => {
                  if (!cell) return <div key={`empty-${i}`} />;
                  const isStart = cell.date === checkIn;
                  const isEnd = cell.date === checkOut;
                  const inRange = checkIn && checkOut && cell.date > checkIn && cell.date < checkOut;
                  const disabled = cell.booked || cell.past;
                  const cls = [
                    "sl-cal-day",
                    cell.booked ? "booked" : cell.past ? "past" : cell.isWeekend ? "weekend" : "weekday",
                    isStart || isEnd ? "selected" : inRange ? "in-range" : "",
                  ].join(" ");
                  return (
                    <button
                      key={cell.date}
                      type="button"
                      disabled={disabled}
                      className={cls}
                      onClick={() => onCalendarDayClick(cell.date, disabled)}
                      aria-label={cell.date}
                    >
                      {cell.day}
                    </button>
                  );
                })}
              </div>

              <div className="sl-cal-note">
                <strong>Harga automatik mengikut jenis hari:</strong>
                <div>• Hari Biasa (Ahad – Khamis): {formatMyrFromSen(activeUnit.weekday_rate_sen)} / malam</div>
                <div>• Hujung Minggu (Jumaat &amp; Sabtu): {formatMyrFromSen(activeUnit.weekend_rate_sen)} / malam</div>
              </div>
            </div>

            {/* RIGHT: UNIT DETAIL & QUOTE (Master Mockup Screen 3) */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ aspectRatio: "16 / 10", borderRadius: 12, overflow: "hidden", background: "var(--sl-cream)" }}>
                {activeImg ? <img src={activeImg} alt={activeUnit.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : null}
              </div>

              {activeUnit.gallery_urls.length > 1 ? (
                <div style={{ display: "flex", gap: 8 }}>
                  {activeUnit.gallery_urls.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setActiveImg(g)}
                      style={{
                        width: 58,
                        height: 44,
                        borderRadius: 8,
                        overflow: "hidden",
                        padding: 0,
                        border: activeImg === g ? "2px solid var(--sl-primary)" : "1px solid var(--sl-border)",
                        cursor: "pointer",
                      }}
                    >
                      <img src={g} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    </button>
                  ))}
                </div>
              ) : null}

              <div>
                <h1 id="sl-u-heading" style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>{activeUnit.name}</h1>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, fontSize: 12, color: "var(--sl-text-secondary)", marginTop: 6 }}>
                  <span className="sl-meta-item"><BedDouble size={14} aria-hidden="true" /> {activeUnit.bedrooms} Bilik Tidur</span>
                  <span className="sl-meta-item"><Users size={14} aria-hidden="true" /> Hingga {activeUnit.max_guests} Tetamu</span>
                  {activeUnit.amenities.slice(0, 3).map((a) => (
                    <span key={a} className="sl-meta-item"><ShieldCheck size={13} aria-hidden="true" /> {a}</span>
                  ))}
                </div>
              </div>

              <div className="sl-summary-box">
                <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 8 }}>Tempoh Penginapan</div>
                <div className="sl-row">
                  <span>Check-in</span>
                  <strong>{checkIn ? formatMalayDateWithDay(checkIn) : "Pilih tarikh"}</strong>
                </div>
                <div className="sl-row">
                  <span>Check-out</span>
                  <strong>{checkOut ? formatMalayDateWithDay(checkOut) : "Pilih tarikh"}</strong>
                </div>
                {activeQuote ? (
                  <>
                    <hr style={{ border: 0, borderTop: "1px solid var(--sl-border)", margin: "8px 0" }} />
                    <div style={{ fontSize: 12, color: "var(--sl-text-secondary)", marginBottom: 6 }}>
                      {activeQuote.nightsCount} malam
                    </div>
                    {activeQuote.weekdayNights > 0 ? (
                      <div className="sl-row">
                        <span>Hari Biasa ({activeQuote.weekdayNights} malam)</span>
                        <strong>{formatMyrFromSen(activeQuote.weekdaySubtotalSen)}</strong>
                      </div>
                    ) : null}
                    {activeQuote.weekendNights > 0 ? (
                      <div className="sl-row">
                        <span>Hujung Minggu ({activeQuote.weekendNights} malam)</span>
                        <strong>{formatMyrFromSen(activeQuote.weekendSubtotalSen)}</strong>
                      </div>
                    ) : null}
                    {activeQuote.seasonalNights > 0 ? (
                      <div className="sl-row">
                        <span>Harga Khas / Musim ({activeQuote.seasonalNights} malam)</span>
                        <strong>{formatMyrFromSen(activeQuote.seasonalSubtotalSen)}</strong>
                      </div>
                    ) : null}
                    {activeQuote.cleaningFeeSen > 0 ? (
                      <div className="sl-row">
                        <span>Caj Pembersihan</span>
                        <strong>{formatMyrFromSen(activeQuote.cleaningFeeSen)}</strong>
                      </div>
                    ) : null}
                    <div className="sl-row total">
                      <span>Jumlah Penginapan</span>
                      <span>{formatMyrFromSen(activeQuote.totalSen)}</span>
                    </div>
                    <div className="sl-row" style={{ fontSize: 12, color: "var(--sl-accent)", fontWeight: 700, marginBottom: 0 }}>
                      <span>Deposit ({activeQuote.depositPercent}%)</span>
                      <span>{formatMyrFromSen(activeQuote.depositSen)}</span>
                    </div>
                  </>
                ) : (
                  <p style={{ margin: "6px 0 0", fontSize: 12, color: "var(--sl-text-secondary)" }}>
                    Sila pilih tarikh check-in dan check-out pada kalendar di sebelah.
                  </p>
                )}
              </div>

              <button
                type="button"
                className="sl-btn-accent"
                style={{ width: "100%" }}
                disabled={!activeQuote}
                onClick={() => {
                  unitDlgRef.current?.close();
                  setCheckoutError(null);
                  checkoutDlgRef.current?.showModal();
                }}
              >
                Teruskan Tempahan →
              </button>
            </div>
          </div>
        ) : null}
      </dialog>

      {/* SCREEN 4: GUEST CHECKOUT */}
      <dialog
        ref={checkoutDlgRef}
        className="sl-dialog sl-dialog-checkout"
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby="sl-co-heading"
      >
        <div className="sl-dlg-head emerald">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Home size={18} aria-hidden="true" />
            <h2 id="sl-co-heading" style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>
              Checkout Tempahan · {property.property_name}
            </h2>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Lock size={13} aria-hidden="true" />
            <button type="button" className="sl-dlg-close" onClick={() => checkoutDlgRef.current?.close()} aria-label="Tutup">
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="sl-dlg-body">
          {checkoutError ? <div className="sl-alert err">{checkoutError}</div> : null}
          {activeUnit && activeQuote ? (
            <form onSubmit={(e) => void handleBookingSubmit(e)} className="sl-co-grid">
              <div>
                <h3 style={{ fontSize: 15, fontWeight: 800, margin: "0 0 10px" }}>Maklumat Pelanggan</h3>
                <div className="sl-field">
                  <label htmlFor="sl-g-name">Nama penuh *</label>
                  <input id="sl-g-name" className="sl-input" required autoComplete="name" value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="cth. Ahmad bin Rahman" />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div className="sl-field">
                    <label htmlFor="sl-g-phone">No. WhatsApp *</label>
                    <input id="sl-g-phone" type="tel" className="sl-input" required autoComplete="tel" value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} placeholder="+60123456789" />
                  </div>
                  <div className="sl-field">
                    <label htmlFor="sl-g-email">E-mel (pilihan)</label>
                    <input id="sl-g-email" type="email" className="sl-input" autoComplete="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} placeholder="ahmad@email.com" />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div className="sl-field">
                    <label htmlFor="sl-g-adults">Dewasa</label>
                    <input id="sl-g-adults" type="number" min={1} max={activeUnit.max_guests} className="sl-input" value={adultsCount} onChange={(e) => setAdultsCount(Math.max(1, Number(e.target.value)))} />
                  </div>
                  <div className="sl-field">
                    <label htmlFor="sl-g-kids">Kanak-kanak</label>
                    <input id="sl-g-kids" type="number" min={0} max={activeUnit.max_guests} className="sl-input" value={childrenCount} onChange={(e) => setChildrenCount(Math.max(0, Number(e.target.value)))} />
                  </div>
                </div>

                <h3 style={{ fontSize: 15, fontWeight: 800, margin: "12px 0 8px" }}>Kaedah Pembayaran</h3>
                {property.online_payment_enabled && property.payment_provider ? (
                  <label className={`sl-radio-card${paymentMethod === property.payment_provider ? " selected" : ""}`}>
                    <input
                      type="radio"
                      name="sl_pay"
                      checked={paymentMethod === property.payment_provider}
                      onChange={() => setPaymentMethod(property.payment_provider!)}
                    />
                    <div>
                      <strong style={{ fontSize: 13 }}>Bayar Deposit Online (FPX / Kad)</strong>
                      <div style={{ fontSize: 11.5, color: "var(--sl-text-secondary)" }}>
                        Perbankan internet selamat melalui {property.payment_provider === "billplz" ? "Billplz" : "ToyyibPay"} (0% caj GOSME).
                      </div>
                    </div>
                  </label>
                ) : null}
                {property.whatsapp_booking_enabled ? (
                  <label className={`sl-radio-card${paymentMethod === "whatsapp" ? " selected" : ""}`}>
                    <input
                      type="radio"
                      name="sl_pay"
                      checked={paymentMethod === "whatsapp"}
                      onChange={() => setPaymentMethod("whatsapp")}
                    />
                    <div>
                      <strong style={{ fontSize: 13 }}>Tempah via WhatsApp</strong>
                      <div style={{ fontSize: 11.5, color: "var(--sl-text-secondary)" }}>
                        Hantar tempahan terus ke WhatsApp pemilik untuk pengesahan lanjut.
                      </div>
                    </div>
                  </label>
                ) : null}

                <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12, marginTop: 10, color: "var(--sl-text-secondary)" }}>
                  <input type="checkbox" checked={policyAccepted} onChange={(e) => setPolicyAccepted(e.target.checked)} style={{ marginTop: 2 }} />
                  <span>
                    Saya bersetuju dengan polisi pembatalan &amp; waktu check-in ({property.check_in_time}) / check-out ({property.check_out_time}).
                    {property.cancellation_policy ? ` ${property.cancellation_policy}` : ""}
                  </span>
                </label>
              </div>

              <div className="sl-summary-box" style={{ alignSelf: "start" }}>
                <h3 style={{ fontSize: 15, fontWeight: 800, margin: "0 0 10px" }}>Ringkasan Tempahan</h3>
                <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 12 }}>
                  {activeUnit.image_url ? (
                    <img src={activeUnit.image_url} alt={activeUnit.name} style={{ width: 64, height: 48, borderRadius: 8, objectFit: "cover" }} />
                  ) : null}
                  <div>
                    <strong style={{ display: "block", fontSize: 14 }}>{activeUnit.name}</strong>
                    <span style={{ fontSize: 11.5, color: "var(--sl-text-secondary)" }}>
                      {formatMalayDateShort(checkIn)} – {formatMalayDateShort(checkOut)} ({activeQuote.nightsCount} malam)
                    </span>
                  </div>
                </div>
                <div className="sl-row">
                  <span>Tetamu</span>
                  <strong>{adultsCount} Dewasa{childrenCount > 0 ? `, ${childrenCount} Kanak-kanak` : ""}</strong>
                </div>
                <hr style={{ border: 0, borderTop: "1px solid var(--sl-border)", margin: "8px 0" }} />
                <div className="sl-row">
                  <span>Jumlah Penginapan</span>
                  <strong>{formatMyrFromSen(activeQuote.totalSen)}</strong>
                </div>
                <div className="sl-row" style={{ color: "var(--sl-accent)", fontWeight: 800 }}>
                  <span>Deposit ({activeQuote.depositPercent}%)</span>
                  <span>{formatMyrFromSen(activeQuote.depositSen)}</span>
                </div>
                <div className="sl-row">
                  <span>Baki (Semasa Check-in)</span>
                  <strong>{formatMyrFromSen(activeQuote.balanceSen)}</strong>
                </div>
                <button type="submit" className="sl-btn-accent" style={{ width: "100%", marginTop: 10 }} disabled={submitting}>
                  <Lock size={14} aria-hidden="true" />
                  {submitting ? "Memproses…" : `Bayar Deposit ${formatMyrFromSen(activeQuote.depositSen)}`}
                </button>
              </div>
            </form>
          ) : null}
        </div>
      </dialog>

      {/* SCREEN 5: PENGESAHAN TEMPAHAN + WHATSAPP GOOGLE MAPS + SEMAK TEMPAHAN */}
      <dialog
        ref={confirmDlgRef}
        className="sl-dialog sl-dialog-confirm"
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby="sl-cf-heading"
      >
        <div className="sl-dlg-head">
          <strong id="sl-cf-heading" style={{ fontSize: 16 }}>
            {activeBooking ? "Pengesahan Tempahan" : "Semak Tempahan"}
          </strong>
          <button type="button" className="sl-dlg-close" onClick={() => confirmDlgRef.current?.close()} aria-label="Tutup">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="sl-dlg-body">
          {!activeBooking ? (
            <form onSubmit={(e) => void handleLookup(e)}>
              {lookupError ? <div className="sl-alert err">{lookupError}</div> : null}
              <p style={{ marginTop: 0, fontSize: 13, color: "var(--sl-text-secondary)" }}>
                Masukkan nombor rujukan tempahan dan nombor WhatsApp anda.
              </p>
              <div className="sl-field">
                <label htmlFor="sl-l-no">No. Tempahan</label>
                <input id="sl-l-no" className="sl-input" required value={lookupNo} onChange={(e) => setLookupNo(e.target.value)} placeholder="Cth. STY-250117-0008" />
              </div>
              <div className="sl-field">
                <label htmlFor="sl-l-ph">No. WhatsApp</label>
                <input id="sl-l-ph" type="tel" className="sl-input" required value={lookupPhone} onChange={(e) => setLookupPhone(e.target.value)} placeholder="Cth. 0123456789" />
              </div>
              <button type="submit" className="sl-btn-primary" style={{ width: "100%", height: 42 }}>
                <Search size={15} aria-hidden="true" />
                Semak Sekarang
              </button>
            </form>
          ) : (
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ width: 40, height: 40, borderRadius: 999, background: "#DCFCE7", color: "#16A34A", display: "grid", placeItems: "center", flexShrink: 0 }}>
                  <Check size={22} aria-hidden="true" />
                </span>
                <div>
                  <strong style={{ display: "block", fontSize: 20 }}>Tempahan Berjaya!</strong>
                  <span style={{ fontSize: 13, color: "var(--sl-text-secondary)" }}>Tempahan anda telah direkodkan.</span>
                </div>
              </div>

              <div className="sl-ref-box">
                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--sl-text-secondary)" }}>No. Tempahan</div>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 2 }}>
                  <span className="sl-ref-code">{activeBooking.booking_number}</span>
                  <button
                    type="button"
                    aria-label="Salin nombor tempahan"
                    onClick={() => {
                      void navigator.clipboard?.writeText(activeBooking.booking_number);
                      showToast("No. tempahan disalin!");
                    }}
                    style={{ border: 0, background: "none", cursor: "pointer", color: "var(--sl-accent)" }}
                  >
                    <Copy size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="sl-summary-box" style={{ marginBottom: 14 }}>
                <div className="sl-row">
                  <span>Tarikh</span>
                  <strong>{formatMalayDateShort(activeBooking.check_in_date)} – {formatMalayDateShort(activeBooking.check_out_date)} ({activeBooking.nights_count} malam)</strong>
                </div>
                <div className="sl-row">
                  <span>Tetamu</span>
                  <strong>{activeBooking.adults_count} Dewasa{activeBooking.children_count > 0 ? `, ${activeBooking.children_count} Kanak-kanak` : ""}</strong>
                </div>
                <div className="sl-row">
                  <span>Unit</span>
                  <strong>{activeBooking.unit_name}</strong>
                </div>
                <div className="sl-row">
                  <span>Deposit ({activeBooking.deposit_percent}%)</span>
                  <strong style={{ color: "var(--sl-success)" }}>
                    {formatMyrFromSen(activeBooking.deposit_sen)} ({activeBooking.payment_status === "paid" ? "Dibayar" : "Menunggu"})
                  </strong>
                </div>
                <div className="sl-row" style={{ marginBottom: 0 }}>
                  <span>Baki (Semasa Check-in)</span>
                  <strong>{formatMyrFromSen(activeBooking.balance_sen)}</strong>
                </div>
              </div>

              {(() => {
                const mapsWa = bookingWhatsAppMapsUrl(activeBooking);
                return mapsWa ? (
                  <a href={mapsWa} target="_blank" rel="noreferrer" className="sl-btn-wa-outline" style={{ width: "100%", marginBottom: 12 }}>
                    <MessageCircle size={18} aria-hidden="true" />
                    Dapatkan Lokasi Google Maps melalui WhatsApp
                  </a>
                ) : null;
              })()}

              <div className="sl-alert info" style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 0 }}>
                <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} aria-hidden="true" />
                <span>Sila simpan nombor tempahan ini untuk rujukan dan semakan status nanti.</span>
              </div>
            </div>
          )}
        </div>
      </dialog>

      {toastMsg ? (
        <div className="sl-toast" role="status" aria-live="polite">{toastMsg}</div>
      ) : null}
    </div>
  );
}
