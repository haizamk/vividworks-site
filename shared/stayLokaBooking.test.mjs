import assert from "node:assert/strict";
import test from "node:test";
import {
  addDaysIso,
  buildStayLokaWhatsAppConfirmationMessage,
  buildStayLokaWhatsAppUrl,
  calculateStayQuote,
  enumerateStayNights,
  getDayOfWeekIso,
  hasUnavailableOverlap,
  isValidIsoDate,
} from "./stayLokaBooking.mjs";

test("validates ISO dates and adds days across month/leap boundaries", () => {
  assert.equal(isValidIsoDate("2027-01-15"), true);
  assert.equal(isValidIsoDate("2024-02-29"), true);
  assert.equal(isValidIsoDate("2025-02-29"), false);
  assert.equal(isValidIsoDate("2027-13-01"), false);
  assert.equal(addDaysIso("2027-01-31", 1), "2027-02-01");
  assert.equal(addDaysIso("2024-02-28", 1), "2024-02-29");
  assert.equal(getDayOfWeekIso("2027-01-15"), 5); // Jumaat
  assert.equal(getDayOfWeekIso("2027-01-16"), 6); // Sabtu
  assert.equal(getDayOfWeekIso("2027-01-17"), 0); // Ahad
});

test("enumerateStayNights excludes checkout date", () => {
  assert.deepEqual(enumerateStayNights("2027-01-15", "2027-01-17"), [
    "2027-01-15",
    "2027-01-16",
  ]);
  assert.deepEqual(enumerateStayNights("2027-01-17", "2027-01-17"), []);
  assert.deepEqual(enumerateStayNights("2027-01-18", "2027-01-17"), []);
});

test("calculateStayQuote matches StayLoka Master Mockup example (1 weekday + 1 weekend = RM630, 30% deposit RM189, balance RM441)", () => {
  // Using Sun(0) + Fri(5) nights to simulate 1 weekday + 1 weekend night cleanly
  const quote = calculateStayQuote({
    checkIn: "2027-01-14", // Khamis (weekday RM280)
    checkOut: "2027-01-16", // Checkout Sabtu (not charged); nights = Khamis + Jumaat
    weekdayRateSen: 28000,
    weekendRateSen: 35000,
    weekendDays: [5, 6],
    depositPercent: 30,
  });
  assert.equal(quote.nightsCount, 2);
  assert.equal(quote.weekdayNights, 1);
  assert.equal(quote.weekendNights, 1);
  assert.equal(quote.weekdaySubtotalSen, 28000);
  assert.equal(quote.weekendSubtotalSen, 35000);
  assert.equal(quote.totalSen, 63000);
  assert.equal(quote.depositSen, 18900);
  assert.equal(quote.balanceSen, 44100);
  assert.equal(quote.depositSen + quote.balanceSen, quote.totalSen);
});

test("seasonal rate overrides weekday/weekend and integer rounding preserves sum", () => {
  const quote = calculateStayQuote({
    checkIn: "2027-01-14",
    checkOut: "2027-01-17", // Thu, Fri, Sat
    weekdayRateSen: 28000,
    weekendRateSen: 35000,
    cleaningFeeSen: 5000,
    depositPercent: 33,
    seasonalRates: [
      {
        start_date: "2027-01-15",
        end_date: "2027-01-16",
        nightly_rate_sen: 45000,
        label: "Cuti Sekolah",
      },
    ],
  });
  assert.equal(quote.weekdayNights, 1);
  assert.equal(quote.seasonalNights, 2);
  assert.equal(quote.accommodationSen, 28000 + 90000);
  assert.equal(quote.totalSen, 123000);
  assert.equal(quote.depositSen + quote.balanceSen, quote.totalSen);
});

test("hasUnavailableOverlap detects blocked nights accurately", () => {
  const blocked = ["2027-01-14", "2027-01-15"];
  assert.equal(hasUnavailableOverlap("2027-01-12", "2027-01-14", blocked), false); // checkout on 14th is free!
  assert.equal(hasUnavailableOverlap("2027-01-13", "2027-01-15", blocked), true); // night 14th blocked
  assert.equal(hasUnavailableOverlap("2027-01-16", "2027-01-18", blocked), false);
});

test("builds WhatsApp confirmation message with Google Maps link", () => {
  const msg = buildStayLokaWhatsAppConfirmationMessage({
    propertyName: "StayLoka",
    unitName: "Chalet Tasik",
    bookingNumber: "STY-250117-0008",
    guestName: "Ahmad bin Rahman",
    checkIn: "2027-01-15",
    checkOut: "2027-01-17",
    nightsCount: 2,
    guestsSummary: "2 Dewasa, 2 Kanak-kanak",
    totalSen: 63000,
    depositSen: 18900,
    balanceSen: 44100,
    googleMapsUrl: "https://maps.google.com/?q=3.522,101.908",
  });
  assert.match(msg, /STY-250117-0008/);
  assert.match(msg, /Chalet Tasik/);
  assert.match(msg, /RM630\.00/);
  assert.match(msg, /RM189\.00/);
  assert.match(msg, /RM441\.00/);
  assert.match(msg, /https:\/\/maps\.google\.com\/\?q=3\.522,101\.908/);
  const url = buildStayLokaWhatsAppUrl("012-345 6789", msg);
  assert.ok(url?.startsWith("https://wa.me/60123456789?text="));
});
