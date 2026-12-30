import assert from "node:assert/strict";
import test from "node:test";
import {
  AUTOPRO_STATUSES,
  AUTOPRO_TEMPLATE_ID,
  AUTOPRO_TEMPLATE_VERSION,
  DEFAULT_AUTOPRO_WA_TEMPLATES,
  MALAYSIA_CAR_BRANDS,
  buildAutoProWhatsAppUrl,
  calculateQuotationTotal,
  formatSenToMyr,
  getAutoProProgressPercent,
  getAutoProStatusLabel,
  isQuotationExpired,
  matchesPhoneLast4,
  normalizePhoneDigits,
  normalizePlateNumber,
  renderWhatsAppTemplate,
} from "./autoProHelpers.mjs";

test("autoPro metadata, 11 workflow statuses + cancelled, and Malaysian brands", () => {
  assert.equal(AUTOPRO_TEMPLATE_ID, "autopro-garage");
  assert.equal(AUTOPRO_TEMPLATE_VERSION, "1.0");
  assert.equal(AUTOPRO_STATUSES.length, 12);
  assert.equal(getAutoProStatusLabel("ready_for_pickup"), "Kenderaan Siap Diambil");
  assert.equal(getAutoProProgressPercent("picked_up"), 100);
  assert.equal(getAutoProProgressPercent("cancelled"), 0);
  assert.ok(Array.isArray(MALAYSIA_CAR_BRANDS.Perodua));
  assert.ok(MALAYSIA_CAR_BRANDS.Honda.includes("Civic"));
});

test("plate and phone normalization plus PDPA last-4 matching", () => {
  assert.equal(normalizePlateNumber(" wxy - 1234 "), "WXY1234");
  assert.equal(normalizePhoneDigits("012-345 6789"), "60123456789");
  assert.equal(matchesPhoneLast4("+60 12-345 6789", "6789"), true);
  assert.equal(matchesPhoneLast4("0123456789", "6780"), false);
  assert.equal(matchesPhoneLast4("0123456789", "89"), false);
});

test("calculateQuotationTotal computes category breakdown accurately in integer sen", () => {
  const res = calculateQuotationTotal([
    { item_type: "inspection", qty: 1, unit_price_sen: 5000 },
    { item_type: "part", qty: 2, unit_price_sen: 14000 },
    { item_type: "labour", qty: 1, unit_price_sen: 8000 },
    { item_type: "addon", qty: 1, unit_price_sen: 2000 },
  ]);
  assert.equal(res.items_count, 4);
  assert.equal(res.total_sen, 43000);
  assert.deepEqual(res.breakdown, {
    inspection_sen: 5000,
    labour_sen: 8000,
    part_sen: 28000,
    addon_sen: 2000,
  });
  assert.equal(formatSenToMyr(res.total_sen), "RM430.00");
});

test("isQuotationExpired handles YYYY-MM-DD end-of-day in MYT", () => {
  assert.equal(isQuotationExpired("2027-01-20", new Date("2027-01-20T10:00:00+08:00")), false);
  assert.equal(isQuotationExpired("2027-01-20", new Date("2027-01-21T00:05:00+08:00")), true);
  assert.equal(isQuotationExpired(null), false);
});

test("renderWhatsAppTemplate substitutes tokens and builds wa.me URL", () => {
  const msg = renderWhatsAppTemplate(DEFAULT_AUTOPRO_WA_TEMPLATES.quote_prepared, {
    nama: "Encik Rahman",
    bengkel: "AutoPro Garage",
    plat: "WXY 1234",
    jumlah: "RM430.00",
    no_rujukan: "APG-250117-0008",
    pautan_tracking: "https://gosme.my/autopro/demo/jejak/tok123",
  });
  assert.match(msg, /Encik Rahman/);
  assert.match(msg, /WXY 1234/);
  assert.match(msg, /RM430\.00/);
  assert.match(msg, /APG-250117-0008/);
  const url = buildAutoProWhatsAppUrl("012-345 6789", msg);
  assert.ok(url?.startsWith("https://wa.me/60123456789?text="));
  assert.equal(buildAutoProWhatsAppUrl("", msg), null);
});
