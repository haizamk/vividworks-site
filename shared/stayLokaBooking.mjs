/**
 * GOSME Suite — StayLoka v1.0 shared timezone-safe booking & pricing engine.
 *
 * All calendar dates are ISO plain strings ("YYYY-MM-DD") interpreted without
 * local-timezone drift (uses Temporal.PlainDate when natively available, with
 * exact Gregorian UTC integer fallback).
 */

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function getTemporalPlainDate() {
  return typeof globalThis !== "undefined" &&
    globalThis.Temporal &&
    globalThis.Temporal.PlainDate
    ? globalThis.Temporal.PlainDate
    : null;
}

export function isValidIsoDate(value) {
  if (typeof value !== "string") return false;
  const match = ISO_DATE_RE.exec(value.trim());
  if (!match) return false;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const PlainDate = getTemporalPlainDate();
  if (PlainDate) {
    try {
      PlainDate.from({ year: y, month: m, day: d, calendar: "iso8601" }, { overflow: "reject" });
      return true;
    } catch {
      return false;
    }
  }
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function parseIsoDateParts(dateStr) {
  const clean = String(dateStr || "").trim();
  if (!isValidIsoDate(clean)) {
    throw new RangeError(`Tarikh tidak sah: ${dateStr}`);
  }
  const [y, m, d] = clean.split("-").map(Number);
  return { year: y, month: m, day: d };
}

export function formatIsoDateParts(year, month, day) {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function addDaysIso(dateStr, days) {
  const { year, month, day } = parseIsoDateParts(dateStr);
  const delta = Math.trunc(Number(days) || 0);
  const PlainDate = getTemporalPlainDate();
  if (PlainDate) {
    return PlainDate.from({ year, month, day, calendar: "iso8601" }).add({ days: delta }).toString();
  }
  const dt = new Date(Date.UTC(year, month - 1, day + delta));
  return formatIsoDateParts(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

/**
 * Returns day-of-week matching JS/PHP convention: 0 = Sunday (Ahad) .. 6 = Saturday (Sabtu).
 * Malaysian default weekend nights are [5, 6] (Jumaat & Sabtu).
 */
export function getDayOfWeekIso(dateStr) {
  const { year, month, day } = parseIsoDateParts(dateStr);
  const PlainDate = getTemporalPlainDate();
  if (PlainDate) {
    const iso = PlainDate.from({ year, month, day, calendar: "iso8601" }).dayOfWeek; // 1=Mon..7=Sun
    return iso === 7 ? 0 : iso;
  }
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function compareIsoDates(a, b) {
  parseIsoDateParts(a);
  parseIsoDateParts(b);
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function todayIsoInMalaysia() {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kuala_Lumpur",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const map = {};
    for (const p of parts) {
      if (p.type !== "literal") map[p.type] = p.value;
    }
    return `${map.year}-${map.month}-${map.day}`;
  } catch {
    const now = new Date();
    const myt = new Date(now.getTime() + 8 * 3600 * 1000);
    return formatIsoDateParts(myt.getUTCFullYear(), myt.getUTCMonth() + 1, myt.getUTCDate());
  }
}

export function getDaysInMonthIso(year, month) {
  const nextMonth = month === 12 ? { y: year + 1, m: 1 } : { y: year, m: month + 1 };
  const lastDay = addDaysIso(formatIsoDateParts(nextMonth.y, nextMonth.m, 1), -1);
  return parseIsoDateParts(lastDay).day;
}

/**
 * Enumerates every billable night in [checkIn, checkOut).
 * Check-out date itself is never charged as a night.
 */
export function enumerateStayNights(checkIn, checkOut) {
  if (!isValidIsoDate(checkIn) || !isValidIsoDate(checkOut)) return [];
  if (compareIsoDates(checkIn, checkOut) >= 0) return [];
  const nights = [];
  let cursor = checkIn;
  let guard = 0;
  while (compareIsoDates(cursor, checkOut) < 0) {
    nights.push(cursor);
    cursor = addDaysIso(cursor, 1);
    if (++guard > 366) break;
  }
  return nights;
}

export function hasUnavailableOverlap(checkIn, checkOut, unavailableDates) {
  const blocked =
    unavailableDates instanceof Set
      ? unavailableDates
      : new Set(Array.isArray(unavailableDates) ? unavailableDates : []);
  const nights = enumerateStayNights(checkIn, checkOut);
  return nights.some((date) => blocked.has(date));
}

export function resolveNightRate({
  dateStr,
  weekdayRateSen,
  weekendRateSen,
  weekendDays = [5, 6],
  seasonalRates = [],
}) {
  const safeWeekday = Math.max(0, Math.round(Number(weekdayRateSen) || 0));
  const safeWeekend = Math.max(0, Math.round(Number(weekendRateSen) || safeWeekday));

  for (const sr of Array.isArray(seasonalRates) ? seasonalRates : []) {
    if (!sr || !isValidIsoDate(sr.start_date) || !isValidIsoDate(sr.end_date)) continue;
    if (dateStr >= sr.start_date && dateStr <= sr.end_date) {
      return {
        date: dateStr,
        rateType: "seasonal",
        rateSen: Math.max(0, Math.round(Number(sr.nightly_rate_sen) || safeWeekday)),
        label: String(sr.label || "Harga Khas / Musim"),
      };
    }
  }

  const dow = getDayOfWeekIso(dateStr);
  const wkSet = new Set((Array.isArray(weekendDays) ? weekendDays : [5, 6]).map(Number));
  if (wkSet.has(dow)) {
    return {
      date: dateStr,
      rateType: "weekend",
      rateSen: safeWeekend,
      label: "Hujung Minggu",
    };
  }

  return {
    date: dateStr,
    rateType: "weekday",
    rateSen: safeWeekday,
    label: "Hari Biasa",
  };
}

export function calculateStayQuote({
  checkIn,
  checkOut,
  weekdayRateSen,
  weekendRateSen,
  cleaningFeeSen = 0,
  weekendDays = [5, 6],
  seasonalRates = [],
  depositPercent = 30,
}) {
  const dates = enumerateStayNights(checkIn, checkOut);
  const safeClean = Math.max(0, Math.round(Number(cleaningFeeSen) || 0));
  const safePct = Math.min(100, Math.max(0, Math.round(Number(depositPercent) || 0)));

  const nights = [];
  let weekdayNights = 0;
  let weekdaySubtotalSen = 0;
  let weekendNights = 0;
  let weekendSubtotalSen = 0;
  let seasonalNights = 0;
  let seasonalSubtotalSen = 0;

  for (const dateStr of dates) {
    const entry = resolveNightRate({
      dateStr,
      weekdayRateSen,
      weekendRateSen,
      weekendDays,
      seasonalRates,
    });
    nights.push(entry);
    if (entry.rateType === "seasonal") {
      seasonalNights += 1;
      seasonalSubtotalSen += entry.rateSen;
    } else if (entry.rateType === "weekend") {
      weekendNights += 1;
      weekendSubtotalSen += entry.rateSen;
    } else {
      weekdayNights += 1;
      weekdaySubtotalSen += entry.rateSen;
    }
  }

  const accommodationSen = weekdaySubtotalSen + weekendSubtotalSen + seasonalSubtotalSen;
  const totalSen = accommodationSen + safeClean;
  const depositSen = dates.length > 0 ? Math.round(totalSen * (safePct / 100)) : 0;
  const balanceSen = totalSen - depositSen;

  return {
    nightsCount: dates.length,
    nights,
    weekdayNights,
    weekdaySubtotalSen,
    weekendNights,
    weekendSubtotalSen,
    seasonalNights,
    seasonalSubtotalSen,
    accommodationSen,
    cleaningFeeSen: safeClean,
    totalSen,
    depositPercent: safePct,
    depositSen,
    balanceSen,
  };
}

export function formatMalayDateShort(dateStr) {
  if (!isValidIsoDate(dateStr)) return String(dateStr || "");
  const months = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
  const { year, month, day } = parseIsoDateParts(dateStr);
  return `${day} ${months[month - 1]} ${year}`;
}

export function formatMalayDateWithDay(dateStr) {
  if (!isValidIsoDate(dateStr)) return String(dateStr || "");
  const days = ["Aha", "Isn", "Sel", "Rab", "Kha", "Jum", "Sab"];
  const dow = getDayOfWeekIso(dateStr);
  return `${days[dow]}, ${formatMalayDateShort(dateStr)}`;
}

function fmtRm(sen) {
  const safe = Math.max(0, Math.round(Number(sen) || 0));
  return `RM${(safe / 100).toFixed(2)}`;
}

export function buildStayLokaWhatsAppConfirmationMessage({
  propertyName,
  unitName,
  bookingNumber,
  guestName,
  checkIn,
  checkOut,
  nightsCount,
  guestsSummary,
  totalSen,
  depositSen,
  balanceSen,
  googleMapsUrl,
}) {
  const lines = [
    `*Pengesahan Tempahan ${propertyName || "StayLoka"}*`,
    `No. Rujukan: *${bookingNumber}*`,
    `Nama Tetamu: ${guestName}`,
    `Unit: ${unitName}`,
    `Check-in: ${formatMalayDateWithDay(checkIn)}`,
    `Check-out: ${formatMalayDateWithDay(checkOut)}`,
    `Tempoh: ${nightsCount} malam`,
    `Tetamu: ${guestsSummary}`,
    `Jumlah Keseluruhan: ${fmtRm(totalSen)}`,
    `Deposit Dibayar: ${fmtRm(depositSen)}`,
  ];
  if (Number(balanceSen) > 0) {
    lines.push(`Baki (Semasa Check-in): ${fmtRm(balanceSen)}`);
  }
  if (googleMapsUrl && String(googleMapsUrl).trim() !== "") {
    lines.push("", `Lokasi Google Maps:`, String(googleMapsUrl).trim());
  }
  lines.push("", "Terima kasih kerana menempah bersama kami!");
  return lines.join("\n");
}

export function buildStayLokaWhatsAppUrl(phone, message) {
  const digits = String(phone || "").replace(/\D+/g, "");
  if (!digits) return null;
  const intl = digits.startsWith("0") ? `6${digits}` : digits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(String(message || ""))}`;
}
