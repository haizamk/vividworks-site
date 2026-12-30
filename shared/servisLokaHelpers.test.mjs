import assert from "node:assert/strict";
import test from "node:test";
import {
  SERVISLOKA_STATUSES,
  SERVISLOKA_TEMPLATE_ID,
  SERVISLOKA_TEMPLATE_VERSION,
  buildServisLokaWhatsAppMessage,
  buildServisLokaWhatsAppUrl,
  calculateQuoteTotal,
  calculateServiceEstimate,
  formatSenToMyr,
  getServisLokaStatusLabel,
  maskServiceAddress,
  normalizeWhatsAppDigits,
} from "./servisLokaHelpers.mjs";

test("servisLoka template metadata and 11 canonical statuses", () => {
  assert.equal(SERVISLOKA_TEMPLATE_ID, "servisloka-aircond");
  assert.equal(SERVISLOKA_TEMPLATE_VERSION, "1.0");
  assert.equal(SERVISLOKA_STATUSES.length, 11);
  assert.equal(getServisLokaStatusLabel("technician_en_route"), "Juruteknik Dalam Perjalanan");
  assert.equal(getServisLokaStatusLabel("awaiting_quote_approval"), "Menunggu Kelulusan Sebut Harga");
});

test("calculateServiceEstimate multiplies per-unit packages and keeps inspection flat", () => {
  const chem = calculateServiceEstimate({
    base_price_sen: 15000,
    price_type: "fixed",
    unit_count: 3,
    travel_fee_sen: 1000,
  });
  assert.equal(chem.subtotal_sen, 45000);
  assert.equal(chem.estimated_total_sen, 46000);
  assert.equal(chem.is_inspection_fee, false);

  const insp = calculateServiceEstimate({
    base_price_sen: 5000,
    price_type: "inspection",
    unit_count: 4,
    travel_fee_sen: 0,
  });
  assert.equal(insp.subtotal_sen, 5000);
  assert.equal(insp.estimated_total_sen, 5000);
  assert.equal(insp.is_inspection_fee, true);
});

test("calculateQuoteTotal handles empty and itemized quotes", () => {
  assert.deepEqual(calculateQuoteTotal([]), { items_count: 0, total_sen: 0, normalized_items: [] });
  const q = calculateQuoteTotal([
    { qty: 1, unit_price_sen: 5000 },
    { qty: 2, unit_price_sen: 12000 },
  ]);
  assert.equal(q.items_count, 2);
  assert.equal(q.total_sen, 29000);
  assert.equal(q.normalized_items[1].line_total_sen, 24000);
});

test("maskServiceAddress hides full street while preserving postcode and area", () => {
  assert.equal(
    maskServiceAddress("No. 18, Jalan Bukit 3, Taman Maju", "Kajang", "43000"),
    "No. ***, *** · 43000 Kajang",
  );
  assert.equal(maskServiceAddress("", "Bangi", "43650"), "43650 Bangi");
});

test("WhatsApp helpers normalize Malaysian numbers and build valid wa.me URL", () => {
  assert.equal(normalizeWhatsAppDigits("012-345 6789"), "60123456789");
  assert.equal(normalizeWhatsAppDigits("+60 12 345 6789"), "60123456789");
  const msg = buildServisLokaWhatsAppMessage({
    business_name: "ServisLoka Aircond",
    booking_number: "SLK-250115-0087",
    customer_name: "Aiman",
    service_name: "Chemical Wash",
    preferred_date: "2027-01-15",
    slot_label: "11:00 pagi",
    unit_count: 2,
    area: "Kajang",
    status: "confirmed",
    estimated_total_sen: 30000,
    tracking_url: "https://gosme.my/servisloka/demo/jejak/abc",
    context: "confirmed",
  });
  assert.match(msg, /SLK-250115-0087/);
  assert.match(msg, /Chemical Wash \(2 unit\)/);
  assert.match(msg, /DISAHKAN/);
  assert.equal(formatSenToMyr(30000), "RM300.00");
  const url = buildServisLokaWhatsAppUrl("012-345 6789", msg);
  assert.ok(url?.startsWith("https://wa.me/60123456789?text="));
  assert.equal(buildServisLokaWhatsAppUrl("", msg), null);
});
