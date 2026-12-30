export type StayRateType = "weekday" | "weekend" | "seasonal";

export interface StaySeasonalRateInput {
  start_date: string;
  end_date: string;
  nightly_rate_sen: number;
  label?: string;
}

export interface StayNightQuote {
  date: string;
  rateType: StayRateType;
  rateSen: number;
  label: string;
}

export interface StayQuoteResult {
  nightsCount: number;
  nights: StayNightQuote[];
  weekdayNights: number;
  weekdaySubtotalSen: number;
  weekendNights: number;
  weekendSubtotalSen: number;
  seasonalNights: number;
  seasonalSubtotalSen: number;
  accommodationSen: number;
  cleaningFeeSen: number;
  totalSen: number;
  depositPercent: number;
  depositSen: number;
  balanceSen: number;
}

export function isValidIsoDate(value: string): boolean;
export function parseIsoDateParts(dateStr: string): { year: number; month: number; day: number };
export function formatIsoDateParts(year: number, month: number, day: number): string;
export function addDaysIso(dateStr: string, days: number): string;
export function getDayOfWeekIso(dateStr: string): number;
export function compareIsoDates(a: string, b: string): number;
export function todayIsoInMalaysia(): string;
export function getDaysInMonthIso(year: number, month: number): number;
export function enumerateStayNights(checkIn: string, checkOut: string): string[];
export function hasUnavailableOverlap(
  checkIn: string,
  checkOut: string,
  unavailableDates: Iterable<string>,
): boolean;
export function resolveNightRate(args: {
  dateStr: string;
  weekdayRateSen: number;
  weekendRateSen: number;
  weekendDays?: number[];
  seasonalRates?: StaySeasonalRateInput[];
}): StayNightQuote;
export function calculateStayQuote(args: {
  checkIn: string;
  checkOut: string;
  weekdayRateSen: number;
  weekendRateSen: number;
  cleaningFeeSen?: number;
  weekendDays?: number[];
  seasonalRates?: StaySeasonalRateInput[];
  depositPercent?: number;
}): StayQuoteResult;
export function formatMalayDateShort(dateStr: string): string;
export function formatMalayDateWithDay(dateStr: string): string;
export function buildStayLokaWhatsAppConfirmationMessage(args: {
  propertyName?: string;
  unitName: string;
  bookingNumber: string;
  guestName: string;
  checkIn: string;
  checkOut: string;
  nightsCount: number;
  guestsSummary: string;
  totalSen: number;
  depositSen: number;
  balanceSen: number;
  googleMapsUrl?: string | null;
}): string;
export function buildStayLokaWhatsAppUrl(phone: string | null | undefined, message: string): string | null;
