import assert from "node:assert/strict";
import test from "node:test";
import {
  buildFoodWhatsAppOrderUrl,
  calculateFoodDiscountPercent,
  calculateFoodOrderTotals,
  filterAndSortMenu,
  formatDishVariantAndNote,
  mapFoodOrderModeToShippingMethod,
  resolveDishUnitPriceSen,
} from "./sajianModenCart.mjs";

test("formatDishVariantAndNote combines variant and cooking note within 120 chars", () => {
  assert.equal(formatDishVariantAndNote("Biasa", "Kurang pedas"), "Biasa · Nota: Kurang pedas");
  assert.equal(formatDishVariantAndNote("", "Asing kuah"), "Nota: Asing kuah");
  assert.equal(formatDishVariantAndNote("Besar", ""), "Besar");
  assert.equal(formatDishVariantAndNote("", ""), null);
  const longNote = "x".repeat(150);
  const truncated = formatDishVariantAndNote("Biasa", longNote);
  assert.ok(truncated && truncated.length <= 120);
});

test("mapFoodOrderModeToShippingMethod maps F&B modes cleanly to existing backend", () => {
  assert.equal(mapFoodOrderModeToShippingMethod("takeaway"), "pickup");
  assert.equal(mapFoodOrderModeToShippingMethod("dine_in"), "pickup");
  assert.equal(mapFoodOrderModeToShippingMethod("runner"), "west_my");
});

test("calculateFoodOrderTotals handles takeaway, runner fee, free threshold, dine-in, and coupon", () => {
  const items = [
    { unit_price_sen: 1290, quantity: 1 },
    { unit_price_sen: 350, quantity: 2 },
  ];

  const takeaway = calculateFoodOrderTotals({
    items,
    orderMode: "takeaway",
    runnerFeeSen: 500,
    freeRunnerMinSen: 4000,
    couponDiscountSen: 500,
  });
  assert.equal(takeaway.itemCount, 3);
  assert.equal(takeaway.subtotalSen, 1990);
  assert.equal(takeaway.discountSen, 500);
  assert.equal(takeaway.deliverySen, 0);
  assert.equal(takeaway.totalSen, 1490);

  const runner = calculateFoodOrderTotals({
    items,
    orderMode: "runner",
    runnerFeeSen: 500,
    freeRunnerMinSen: 4000,
    couponDiscountSen: 500,
  });
  assert.equal(runner.deliverySen, 500);
  assert.equal(runner.totalSen, 1990);

  const freeRunner = calculateFoodOrderTotals({
    items: [{ unit_price_sen: 4990, quantity: 1 }],
    orderMode: "runner",
    runnerFeeSen: 500,
    freeRunnerMinSen: 4000,
  });
  assert.equal(freeRunner.freeRunnerQualified, true);
  assert.equal(freeRunner.deliverySen, 0);

  const dineIn = calculateFoodOrderTotals({
    items,
    orderMode: "dine_in",
    runnerFeeSen: 500,
  });
  assert.equal(dineIn.deliverySen, 0);
});

test("resolveDishUnitPriceSen and calculateFoodDiscountPercent compute accurate MYR sen", () => {
  const dish = {
    price_sen: 1290,
    variants: [
      { label: "Biasa", price_sen: 1290 },
      { label: "Tambah Ayam", price_sen: 1890 },
    ],
  };
  assert.equal(resolveDishUnitPriceSen(dish, "Biasa"), 1290);
  assert.equal(resolveDishUnitPriceSen(dish, "Tambah Ayam"), 1890);
  assert.equal(calculateFoodDiscountPercent(4990, 5990), 17);
});

test("filterAndSortMenu supports category, popular, search, and price sort", () => {
  const menu = [
    { id: "1", name: "Nasi Lemak Ayam", price_sen: 1290, is_featured: true, category: { slug: "nasi-lauk", name: "Nasi & Lauk" } },
    { id: "2", name: "Teh Tarik", price_sen: 350, is_featured: false, category: { slug: "minuman", name: "Minuman" } },
    { id: "3", name: "Set Kombo Keluarga", price_sen: 4990, is_featured: true, category: { slug: "set-kombo", name: "Set Kombo" } },
  ];
  assert.deepEqual(filterAndSortMenu(menu, { sort: "price_asc" }).map((d) => d.id), ["2", "1", "3"]);
  assert.deepEqual(filterAndSortMenu(menu, { popularOnly: true }).map((d) => d.id), ["1", "3"]);
  assert.deepEqual(filterAndSortMenu(menu, { query: "teh" }).map((d) => d.id), ["2"]);
});

test("buildFoodWhatsAppOrderUrl encodes F&B order mode, table number, cooking note, and totals", () => {
  const url = buildFoodWhatsAppOrderUrl({
    whatsappNumber: "+60 12-345 6789",
    storeName: "Dapur Sajian",
    orderNumber: "DS25012345",
    customerName: "Ahmad bin Rahman",
    orderMode: "dine_in",
    tableNumber: "08",
    items: [{ name: "Nasi Lemak Ayam Berempah", variant_label: "Biasa", cooking_note: "Kurang pedas", quantity: 1, unit_price_sen: 1290 }],
    subtotalSen: 1290,
    discountSen: 0,
    deliverySen: 0,
    totalSen: 1290,
  });
  assert.ok(url?.startsWith("https://wa.me/60123456789?text="));
  const decoded = decodeURIComponent(url);
  assert.ok(decoded.includes("No. Meja: 08"));
  assert.ok(decoded.includes("Nota: Kurang pedas"));
  assert.ok(decoded.includes("RM12.90"));
});
