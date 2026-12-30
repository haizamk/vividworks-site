/**
 * Pure shared F&B cart, variant/cooking-note formatting, 3-mode pricing,
 * menu filtering/sorting, and WhatsApp order message helpers for
 * GOSME Suite — F&B Template #1: Sajian Moden v1.0.
 */

export const MAX_VARIANT_LABEL_LENGTH = 120;

export function formatDishVariantAndNote(variantLabel, cookingNote) {
  const variant = String(variantLabel || "").trim();
  const note = String(cookingNote || "").trim().replace(/\s+/g, " ");
  let combined = variant;
  if (note) {
    combined = variant ? `${variant} · Nota: ${note}` : `Nota: ${note}`;
  }
  if (!combined) return null;
  if (combined.length > MAX_VARIANT_LABEL_LENGTH) {
    return `${combined.slice(0, MAX_VARIANT_LABEL_LENGTH - 1)}…`;
  }
  return combined;
}

export function mapFoodOrderModeToShippingMethod(orderMode) {
  if (orderMode === "runner") return "west_my";
  return "pickup";
}

export function getFoodOrderModeLabel(orderMode) {
  if (orderMode === "runner") return "Hantar ke Alamat (Runner)";
  if (orderMode === "dine_in") return "Makan di Kedai (Dine-In)";
  return "Ambil Sendiri / Bungkus (Takeaway)";
}

export function calculateFoodDiscountPercent(priceSen, compareAtSen) {
  const price = Number(priceSen) || 0;
  const compare = Number(compareAtSen) || 0;
  if (compare <= 0 || compare <= price) return 0;
  return Math.round(((compare - price) / compare) * 100);
}

export function resolveDishUnitPriceSen(dish, variantLabel) {
  if (variantLabel && Array.isArray(dish?.variants)) {
    const match = dish.variants.find((v) => v && v.label === variantLabel);
    if (match && match.price_sen != null && Number.isFinite(Number(match.price_sen))) {
      return Math.max(0, Math.round(Number(match.price_sen)));
    }
  }
  return Math.max(0, Math.round(Number(dish?.price_sen) || 0));
}

export function calculateFoodOrderTotals({
  items,
  orderMode = "takeaway",
  runnerFeeSen = 500,
  freeRunnerMinSen = null,
  couponDiscountSen = 0,
}) {
  const safeItems = Array.isArray(items) ? items : [];
  const itemCount = safeItems.reduce(
    (sum, item) => sum + Math.max(0, Math.floor(Number(item?.quantity) || 0)),
    0,
  );
  const subtotalSen = safeItems.reduce((sum, item) => {
    const qty = Math.max(0, Math.floor(Number(item?.quantity) || 0));
    const unit = Math.max(0, Math.round(Number(item?.unit_price_sen) || 0));
    return sum + qty * unit;
  }, 0);
  const discountSen = Math.min(subtotalSen, Math.max(0, Math.round(Number(couponDiscountSen) || 0)));

  const freeThreshold =
    freeRunnerMinSen != null && Number(freeRunnerMinSen) > 0
      ? Math.round(Number(freeRunnerMinSen))
      : null;
  const freeRunnerQualified = freeThreshold !== null && subtotalSen >= freeThreshold;

  let deliverySen = 0;
  if (orderMode === "runner" && !freeRunnerQualified) {
    deliverySen = Math.max(0, Math.round(Number(runnerFeeSen) || 0));
  }

  const totalSen = Math.max(0, subtotalSen - discountSen + deliverySen);

  return {
    itemCount,
    subtotalSen,
    discountSen,
    deliverySen,
    totalSen,
    freeRunnerQualified,
  };
}

export function filterAndSortMenu(
  dishes,
  { query = "", categorySlug = "", popularOnly = false, sort = "popular" } = {},
) {
  const safeDishes = Array.isArray(dishes) ? dishes : [];
  const needle = String(query || "").trim().toLowerCase();

  let list = safeDishes.filter((d) => {
    if (popularOnly && !d?.is_featured) return false;
    if (categorySlug && d?.category?.slug !== categorySlug) return false;
    if (needle) {
      const hay = `${d?.name || ""} ${d?.description || ""} ${d?.category?.name || ""}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  if (sort === "price_asc") {
    list = [...list].sort((a, b) => (Number(a.price_sen) || 0) - (Number(b.price_sen) || 0));
  } else if (sort === "price_desc") {
    list = [...list].sort((a, b) => (Number(b.price_sen) || 0) - (Number(a.price_sen) || 0));
  } else {
    list = [...list].sort((a, b) => Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured)));
  }

  return list;
}

function fmtRm(sen) {
  return `RM${((Number(sen) || 0) / 100).toFixed(2)}`;
}

export function buildFoodWhatsAppOrderUrl({
  whatsappNumber,
  storeName,
  orderNumber,
  customerName,
  orderMode = "takeaway",
  tableNumber = "",
  address = "",
  items = [],
  subtotalSen = 0,
  discountSen = 0,
  deliverySen = 0,
  totalSen = 0,
}) {
  const digits = String(whatsappNumber || "").replace(/\D+/g, "");
  if (!digits) return null;

  const lines = [
    `Pesanan Baharu #${orderNumber || "-"} — ${storeName || "Restoran"}`,
    `Nama: ${customerName || "-"}`,
    `Cara Pesanan: ${getFoodOrderModeLabel(orderMode)}`,
  ];
  if (orderMode === "dine_in" && String(tableNumber || "").trim()) {
    lines.push(`No. Meja: ${String(tableNumber).trim()}`);
  }
  if (orderMode === "runner" && String(address || "").trim()) {
    lines.push(`Alamat Hantar: ${String(address).trim()}`);
  }
  lines.push("");
  lines.push("Senarai Menu:");
  for (const item of items) {
    const meta = formatDishVariantAndNote(item?.variant_label, item?.cooking_note);
    lines.push(
      `- ${item?.product_name || item?.name || "Menu"}${meta ? ` (${meta})` : ""} × ${item?.quantity || 1} = ${fmtRm((item?.unit_price_sen || 0) * (item?.quantity || 1))}`,
    );
  }
  lines.push("");
  lines.push(`Subtotal: ${fmtRm(subtotalSen)}`);
  if (discountSen > 0) lines.push(`Diskaun Kupon: -${fmtRm(discountSen)}`);
  if (deliverySen > 0) lines.push(`Caj Runner: ${fmtRm(deliverySen)}`);
  lines.push(`Jumlah Besar: ${fmtRm(totalSen)}`);

  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function buildFoodWhatsAppInquiryUrl(whatsappNumber, storeName, dishName, variantLabel) {
  const digits = String(whatsappNumber || "").replace(/\D+/g, "");
  if (!digits) return null;
  const suffix = variantLabel ? ` (${variantLabel})` : "";
  const msg = `Hai ${storeName || "Restoran"}, saya ingin bertanya mengenai menu ${dishName || ""}${suffix}.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}
