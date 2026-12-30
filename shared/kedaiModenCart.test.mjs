import assert from "node:assert/strict";
import test from "node:test";
import {
  buildWhatsAppProductInquiryUrl,
  calculateCartTotals,
  calculateDiscountPercent,
  filterAndSortProducts,
  resolveUnitPriceSen,
} from "./kedaiModenCart.mjs";

test("calculateDiscountPercent computes rounded discount badge", () => {
  assert.equal(calculateDiscountPercent(1890, 2390), 21);
  assert.equal(calculateDiscountPercent(3990, 4990), 20);
  assert.equal(calculateDiscountPercent(2490, null), 0);
  assert.equal(calculateDiscountPercent(2490, 2000), 0);
});

test("resolveUnitPriceSen applies variant price override when present", () => {
  const product = {
    price_sen: 1890,
    variants: [
      { label: "Asli", price_sen: null },
      { label: "Ajwa Premium", price_sen: 3290 },
    ],
  };
  assert.equal(resolveUnitPriceSen(product, "Asli"), 1890);
  assert.equal(resolveUnitPriceSen(product, "Ajwa Premium"), 3290);
  assert.equal(resolveUnitPriceSen(product, null), 1890);
});

test("calculateCartTotals handles West MY, East MY, free shipping, COD fee, and pickup", () => {
  const shippingConfig = {
    west_my_sen: 800,
    east_my_sen: 1500,
    free_shipping_min_sen: 10000,
    cod_fee_sen: 500,
  };
  const items = [
    { unit_price_sen: 1890, quantity: 1 },
    { unit_price_sen: 2490, quantity: 2 },
  ];

  const west = calculateCartTotals({ items, shippingMethod: "west_my", shippingConfig, couponDiscountSen: 500 });
  assert.equal(west.itemCount, 3);
  assert.equal(west.subtotalSen, 6870);
  assert.equal(west.discountSen, 500);
  assert.equal(west.shippingSen, 800);
  assert.equal(west.totalSen, 7170);
  assert.equal(west.freeQualified, false);

  const east = calculateCartTotals({ items, shippingMethod: "east_my", shippingConfig });
  assert.equal(east.shippingSen, 1500);

  const cod = calculateCartTotals({ items, shippingMethod: "cod", shippingConfig });
  assert.equal(cod.shippingSen, 500);

  const pickup = calculateCartTotals({ items, shippingMethod: "pickup", shippingConfig });
  assert.equal(pickup.shippingSen, 0);

  const free = calculateCartTotals({
    items: [{ unit_price_sen: 5000, quantity: 2 }],
    shippingMethod: "east_my",
    shippingConfig,
  });
  assert.equal(free.freeQualified, true);
  assert.equal(free.shippingSen, 0);
  assert.equal(free.totalSen, 10000);
});

test("filterAndSortProducts supports search, category, featured, and price sort", () => {
  const products = [
    { id: "1", name: "Kurma Premium 500g", price_sen: 1890, is_featured: true, category: { slug: "makanan", name: "Makanan" } },
    { id: "2", name: "Madu Asli 350g", price_sen: 2490, is_featured: false, category: { slug: "makanan", name: "Makanan" } },
    { id: "3", name: "Power Bank", price_sen: 5890, is_featured: false, category: { slug: "aksesori", name: "Aksesori" } },
  ];

  assert.deepEqual(
    filterAndSortProducts(products, { categorySlug: "makanan", sort: "price_desc" }).map((p) => p.id),
    ["2", "1"],
  );
  assert.deepEqual(
    filterAndSortProducts(products, { featuredOnly: true }).map((p) => p.id),
    ["1"],
  );
  assert.deepEqual(
    filterAndSortProducts(products, { query: "power" }).map((p) => p.id),
    ["3"],
  );
});

test("buildWhatsAppProductInquiryUrl builds clean encoded wa.me link", () => {
  const url = buildWhatsAppProductInquiryUrl("+60 12-345 6789", "Kedai Segar", "Kurma Premium", "Ajwa");
  assert.ok(url?.startsWith("https://wa.me/60123456789?text="));
  assert.ok(decodeURIComponent(url).includes("Kurma Premium (Ajwa)"));
  assert.equal(buildWhatsAppProductInquiryUrl("", "Kedai", "Item", null), null);
});
