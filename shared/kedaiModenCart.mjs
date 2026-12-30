/**
 * Pure shared cart, pricing, discount, filter & WhatsApp helpers
 * for GOSME Pro Semi-Custom Template #1: Kedai Moden v1.0.
 */

export function calculateDiscountPercent(priceSen, compareAtSen) {
  const price = Number(priceSen) || 0;
  const compare = Number(compareAtSen) || 0;
  if (compare <= 0 || compare <= price) return 0;
  return Math.round(((compare - price) / compare) * 100);
}

export function resolveUnitPriceSen(product, variantLabel) {
  if (variantLabel && Array.isArray(product?.variants)) {
    const match = product.variants.find((v) => v && v.label === variantLabel);
    if (match && match.price_sen != null && Number.isFinite(Number(match.price_sen))) {
      return Math.max(0, Math.round(Number(match.price_sen)));
    }
  }
  return Math.max(0, Math.round(Number(product?.price_sen) || 0));
}

export function calculateShippingFeeSen({ subtotalSen, shippingMethod, shippingConfig }) {
  const subtotal = Math.max(0, Math.round(Number(subtotalSen) || 0));
  const cfg = shippingConfig || {};
  const freeMin =
    cfg.free_shipping_min_sen != null && Number(cfg.free_shipping_min_sen) > 0
      ? Math.round(Number(cfg.free_shipping_min_sen))
      : null;
  const freeQualified = freeMin !== null && subtotal >= freeMin;

  if (shippingMethod === "pickup") {
    return { shippingSen: 0, freeQualified };
  }
  if (shippingMethod === "cod") {
    return {
      shippingSen: Math.max(0, Math.round(Number(cfg.cod_fee_sen) || 0)),
      freeQualified,
    };
  }
  if (freeQualified) {
    return { shippingSen: 0, freeQualified: true };
  }
  if (shippingMethod === "east_my") {
    return {
      shippingSen: Math.max(0, Math.round(Number(cfg.east_my_sen ?? 1500))),
      freeQualified: false,
    };
  }
  return {
    shippingSen: Math.max(0, Math.round(Number(cfg.west_my_sen ?? 800))),
    freeQualified: false,
  };
}

export function calculateCartTotals({
  items,
  shippingMethod = "west_my",
  shippingConfig = {},
  couponDiscountSen = 0,
}) {
  const safeItems = Array.isArray(items) ? items : [];
  const subtotalSen = safeItems.reduce((sum, item) => {
    const qty = Math.max(0, Math.floor(Number(item?.quantity) || 0));
    const unit = Math.max(0, Math.round(Number(item?.unit_price_sen) || 0));
    return sum + qty * unit;
  }, 0);
  const itemCount = safeItems.reduce((sum, item) => sum + Math.max(0, Math.floor(Number(item?.quantity) || 0)), 0);
  const discountSen = Math.min(subtotalSen, Math.max(0, Math.round(Number(couponDiscountSen) || 0)));
  const { shippingSen, freeQualified } = calculateShippingFeeSen({
    subtotalSen,
    shippingMethod,
    shippingConfig,
  });
  const totalSen = Math.max(0, subtotalSen - discountSen + shippingSen);

  return {
    itemCount,
    subtotalSen,
    discountSen,
    shippingSen,
    totalSen,
    freeQualified,
  };
}

export function filterAndSortProducts(
  products,
  { query = "", categorySlug = "", featuredOnly = false, sort = "featured" } = {},
) {
  const safeProducts = Array.isArray(products) ? products : [];
  const needle = String(query || "").trim().toLowerCase();

  let filtered = safeProducts.filter((p) => {
    if (featuredOnly && !p?.is_featured) return false;
    if (categorySlug && p?.category?.slug !== categorySlug) return false;
    if (needle) {
      const hay = `${p?.name || ""} ${p?.description || ""} ${p?.category?.name || ""}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  if (sort === "price_asc") {
    filtered = [...filtered].sort((a, b) => (Number(a.price_sen) || 0) - (Number(b.price_sen) || 0));
  } else if (sort === "price_desc") {
    filtered = [...filtered].sort((a, b) => (Number(b.price_sen) || 0) - (Number(a.price_sen) || 0));
  } else if (sort === "newest") {
    filtered = [...filtered].reverse();
  } else {
    filtered = [...filtered].sort((a, b) => Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured)));
  }

  return filtered;
}

export function buildWhatsAppProductInquiryUrl(whatsappNumber, storeName, productName, variantLabel) {
  const digits = String(whatsappNumber || "").replace(/\D+/g, "");
  if (!digits) return null;
  const suffix = variantLabel ? ` (${variantLabel})` : "";
  const msg = `Hai ${storeName || "Kedai"}, saya berminat dengan produk ${productName || ""}${suffix}.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}
