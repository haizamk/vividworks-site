import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import {
  Check,
  Clock,
  Coffee,
  Flame,
  Lock,
  MessageCircle,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import {
  buildFoodWhatsAppInquiryUrl,
  buildFoodWhatsAppOrderUrl,
  calculateFoodDiscountPercent,
  calculateFoodOrderTotals,
  filterAndSortMenu,
  formatDishVariantAndNote,
  getFoodOrderModeLabel,
  mapFoodOrderModeToShippingMethod,
  resolveDishUnitPriceSen,
} from "../../../shared/sajianModenCart.mjs";
import { formatMyrFromSen } from "../../lib/commerceApi.ts";
import { laravelIdentityApiBase } from "../../lib/identityApi.ts";
import type {
  StorefrontCategory,
  StorefrontProduct,
  StorefrontStoreConfig,
} from "../kedaiModen/demoStoreData.ts";
import {
  DEMO_FOOD_COUPONS,
  DEMO_FOOD_ORDER,
  type RestaurantOrderRecord,
} from "./demoRestaurantData.ts";
import "./sajian-moden.css";

type FoodCartItem = {
  key: string;
  product_id: string;
  name: string;
  variant_label: string | null;
  cooking_note: string;
  unit_price_sen: number;
  quantity: number;
  image_url: string | null;
  max_stock: number;
};

type Props = {
  mode: "demo" | "live";
  slug: string;
  store: StorefrontStoreConfig;
  categories: StorefrontCategory[];
  products: StorefrontProduct[];
  showPreviewBanner?: boolean;
};

const KITCHEN_STEPS = [
  "Menunggu Bayaran",
  "Dibayar",
  "Sedang Disediakan",
  "Sedia Diambil / Dihantar",
  "Selesai",
] as const;

const KITCHEN_STATUS_IDX: Record<RestaurantOrderRecord["status"], number> = {
  pending_payment: 0,
  paid: 1,
  processing: 2,
  shipped: 3,
  completed: 4,
  cancelled: -1,
};

function attachClosedByFallback(dialog: HTMLDialogElement | null) {
  if (!dialog || "closedBy" in HTMLDialogElement.prototype) return () => {};
  let pressedOutside = false;
  const isOutside = (e: PointerEvent) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  const onDown = (e: PointerEvent) => {
    pressedOutside = isOutside(e);
  };
  const onUp = (e: PointerEvent) => {
    if (pressedOutside && isOutside(e)) dialog.close();
  };
  dialog.addEventListener("pointerdown", onDown);
  dialog.addEventListener("pointerup", onUp);
  return () => {
    dialog.removeEventListener("pointerdown", onDown);
    dialog.removeEventListener("pointerup", onUp);
  };
}

export function SajianModenStorefront({
  mode,
  slug,
  store,
  categories,
  products,
  showPreviewBanner = false,
}: Props) {
  const storageKey = `sm_cart_${mode}_${slug}`;
  const [cart, setCart] = useState<FoodCartItem[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? (JSON.parse(saved) as FoodCartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [popularOnly, setPopularOnly] = useState(false);
  const [sortBy, setSortBy] = useState("popular");

  // Screen 02: Product Detail
  const [activeDish, setActiveDish] = useState<StorefrontProduct | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<string | null>(null);
  const [cookingNote, setCookingNote] = useState("");
  const [detailQty, setDetailQty] = useState(1);

  // Screen 03: Cart Drawer + Coupon
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount_sen: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Screen 04: Guest Checkout (3 F&B Order Modes)
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [orderMode, setOrderMode] = useState<"takeaway" | "runner" | "dine_in">("takeaway");
  const [tableNumber, setTableNumber] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"whatsapp" | "toyyibpay" | "billplz">(
    store.whatsapp_order_enabled
      ? "whatsapp"
      : store.online_payment_enabled && store.payment_provider
        ? store.payment_provider
        : "whatsapp",
  );
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Screen 05: Order Status & Semak Pesanan
  const [lookupNo, setLookupNo] = useState(mode === "demo" ? "DS25012345" : "");
  const [lookupPhone, setLookupPhone] = useState(mode === "demo" ? "0123456789" : "");
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [activeOrder, setActiveOrder] = useState<RestaurantOrderRecord | null>(null);
  const [activeOrderWaUrl, setActiveOrderWaUrl] = useState<string | null>(null);
  const [canRetryPayment, setCanRetryPayment] = useState(false);

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const detailRef = useRef<HTMLDialogElement>(null);
  const cartRef = useRef<HTMLDialogElement>(null);
  const checkoutRef = useRef<HTMLDialogElement>(null);
  const orderRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const cleanups = [
      attachClosedByFallback(detailRef.current),
      attachClosedByFallback(cartRef.current),
      attachClosedByFallback(checkoutRef.current),
      attachClosedByFallback(orderRef.current),
    ];
    return () => cleanups.forEach((fn) => fn());
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart, storageKey]);

  // Auto-open receipt on FPX return (?order=token)
  useEffect(() => {
    if (mode !== "live") return;
    const token = new URLSearchParams(window.location.search).get("order");
    if (!token) return;
    const base = laravelIdentityApiBase();
    fetch(`${base}/api/public/stores/${encodeURIComponent(slug)}/orders/${encodeURIComponent(token)}`, {
      headers: { Accept: "application/json" },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { order?: RestaurantOrderRecord; can_retry_payment?: boolean } | null) => {
        if (j?.order) {
          setActiveOrder(j.order);
          setCanRetryPayment(Boolean(j.can_retry_payment));
          orderRef.current?.showModal();
        }
      })
      .catch(() => {});
  }, [mode, slug]);

  function showToast(msg: string) {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((curr) => (curr === msg ? null : curr)), 2400);
  }

  const filteredMenu = useMemo(
    () =>
      filterAndSortMenu(products, {
        query: searchQuery,
        categorySlug,
        popularOnly,
        sort: sortBy,
      }) as StorefrontProduct[],
    [products, searchQuery, categorySlug, popularOnly, sortBy],
  );

  const totals = useMemo(
    () =>
      calculateFoodOrderTotals({
        items: cart,
        orderMode,
        runnerFeeSen: store.shipping.west_my_sen,
        freeRunnerMinSen: store.shipping.free_shipping_min_sen,
        couponDiscountSen: appliedCoupon?.discount_sen ?? 0,
      }),
    [cart, orderMode, store.shipping.west_my_sen, store.shipping.free_shipping_min_sen, appliedCoupon],
  );

  const brandStyle = useMemo(
    () => ({ "--sm-primary": store.primary_color || "#0F6B54" }) as CSSProperties,
    [store.primary_color],
  );

  const waSupportUrl = useMemo(() => {
    const digits = (store.whatsapp_number || "").replace(/\D+/g, "");
    if (!digits) return null;
    return `https://wa.me/${digits}?text=${encodeURIComponent(`Hai ${store.store_name}, saya ingin bertanya mengenai menu dan pesanan.`)}`;
  }, [store.whatsapp_number, store.store_name]);

  function openDishDetail(dish: StorefrontProduct) {
    setActiveDish(dish);
    const firstVar =
      Array.isArray(dish.variants) && dish.variants.length > 0 && dish.variants[0]
        ? dish.variants[0].label
        : null;
    setSelectedVariant(firstVar);
    setCookingNote("");
    setDetailQty(1);
    detailRef.current?.showModal();
  }

  function addToCart(dish: StorefrontProduct, variantLabel: string | null, note: string, qty: number) {
    const out = dish.track_stock && (dish.stock_qty == null || dish.stock_qty <= 0);
    if (out) return;
    const unitPrice = resolveDishUnitPriceSen(dish, variantLabel);
    const cleanNote = note.trim();
    const key = `${dish.id}::${variantLabel ?? ""}::${cleanNote}`;
    const maxStock = dish.track_stock ? Math.max(0, dish.stock_qty ?? 0) : 99;

    setCart((prev) => {
      const idx = prev.findIndex((x) => x.key === key);
      if (idx >= 0) {
        const next = [...prev];
        const curr = next[idx]!;
        next[idx] = { ...curr, quantity: Math.min(maxStock, curr.quantity + qty) };
        return next;
      }
      return [
        ...prev,
        {
          key,
          product_id: dish.id,
          name: dish.name,
          variant_label: variantLabel,
          cooking_note: cleanNote,
          unit_price_sen: unitPrice,
          quantity: Math.min(maxStock, qty),
          image_url: dish.image_url,
          max_stock: maxStock,
        },
      ];
    });
    showToast(`Ditambah ke pesanan: ${dish.name}`);
  }

  function updateCartQty(idx: number, delta: number) {
    setCart((prev) => {
      const next = [...prev];
      const item = next[idx];
      if (!item) return prev;
      const newQty = item.quantity + delta;
      if (newQty <= 0) next.splice(idx, 1);
      else next[idx] = { ...item, quantity: Math.min(item.max_stock || 99, newQty) };
      return next;
    });
  }

  async function handleApplyCoupon() {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setAppliedCoupon(null);
      setCouponMsg(null);
      return;
    }
    if (mode === "demo") {
      const def = DEMO_FOOD_COUPONS[code];
      if (!def) {
        setAppliedCoupon(null);
        setCouponMsg({ ok: false, text: "Kod kupon tidak sah. Cuba JIMAT5 atau MAKAN10." });
        return;
      }
      if (totals.subtotalSen < def.minSen) {
        setAppliedCoupon(null);
        setCouponMsg({
          ok: false,
          text: `Belian minimum ${formatMyrFromSen(def.minSen)} untuk kupon ${code}.`,
        });
        return;
      }
      const disc =
        def.type === "percent"
          ? Math.round((totals.subtotalSen * def.value) / 100)
          : def.value;
      setAppliedCoupon({ code, discount_sen: Math.min(totals.subtotalSen, disc) });
      setCouponMsg({ ok: true, text: `Kupon ${code} digunakan (−${formatMyrFromSen(disc)}).` });
      return;
    }
    try {
      const base = laravelIdentityApiBase();
      const res = await fetch(`${base}/api/public/stores/${encodeURIComponent(slug)}/coupons/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ code, subtotal_sen: totals.subtotalSen }),
      });
      const j = (await res.json()) as { valid?: boolean; code?: string; discount_sen?: number; message?: string };
      if (!res.ok || !j.valid || !j.code) {
        setAppliedCoupon(null);
        setCouponMsg({ ok: false, text: j.message || "Kod kupon tidak sah." });
        return;
      }
      setAppliedCoupon({ code: j.code, discount_sen: j.discount_sen ?? 0 });
      setCouponMsg({ ok: true, text: `Kupon ${j.code} digunakan (−${formatMyrFromSen(j.discount_sen ?? 0)}).` });
    } catch {
      setCouponMsg({ ok: false, text: "Gagal menyemak kupon." });
    }
  }

  async function handleCheckoutSubmit(e: FormEvent) {
    e.preventDefault();
    setCheckoutError(null);
    setSubmitting(true);

    try {
      const waOrderUrl = buildFoodWhatsAppOrderUrl({
        whatsappNumber: store.whatsapp_number,
        storeName: store.store_name,
        orderNumber: "BARU",
        customerName: buyerName.trim(),
        orderMode,
        tableNumber,
        address: deliveryAddress,
        items: cart,
        subtotalSen: totals.subtotalSen,
        discountSen: totals.discountSen,
        deliverySen: totals.deliverySen,
        totalSen: totals.totalSen,
      });

      if (mode === "demo") {
        const orderNo = `DS${Math.floor(250100 + Math.random() * 8999)}`;
        const isOnline = paymentMethod !== "whatsapp";
        const demoOrd: RestaurantOrderRecord = {
          order_number: orderNo,
          tracking_token: `ds-${Date.now()}`,
          status: isOnline ? "pending_payment" : "processing",
          payment_method: paymentMethod,
          payment_status: "unpaid",
          shipping_method: mapFoodOrderModeToShippingMethod(orderMode),
          order_mode: orderMode,
          table_number: orderMode === "dine_in" ? tableNumber.trim() : null,
          shipping_courier: null,
          shipping_tracking_number: null,
          customer_name: buyerName.trim(),
          coupon_code: appliedCoupon?.code ?? null,
          subtotal_sen: totals.subtotalSen,
          discount_sen: totals.discountSen,
          shipping_sen: totals.deliverySen,
          total_sen: totals.totalSen,
          created_at: new Date().toISOString(),
          items: cart.map((it) => ({
            product_name: it.name,
            variant_label: formatDishVariantAndNote(it.variant_label, it.cooking_note),
            quantity: it.quantity,
            unit_price_sen: it.unit_price_sen,
            line_total_sen: it.unit_price_sen * it.quantity,
            image_url: it.image_url,
          })),
        };
        const finalWaUrl = !isOnline
          ? buildFoodWhatsAppOrderUrl({
              whatsappNumber: store.whatsapp_number,
              storeName: store.store_name,
              orderNumber: orderNo,
              customerName: buyerName.trim(),
              orderMode,
              tableNumber,
              address: deliveryAddress,
              items: cart,
              subtotalSen: totals.subtotalSen,
              discountSen: totals.discountSen,
              deliverySen: totals.deliverySen,
              totalSen: totals.totalSen,
            })
          : null;

        setCart([]);
        setAppliedCoupon(null);
        setCouponInput("");
        setCouponMsg(null);
        checkoutRef.current?.close();
        setActiveOrder(demoOrd);
        setActiveOrderWaUrl(finalWaUrl || waOrderUrl);
        setCanRetryPayment(isOnline);
        orderRef.current?.showModal();
        return;
      }

      const modeNote =
        orderMode === "dine_in"
          ? `[Makan di Kedai · Meja ${tableNumber.trim() || "-"}]`
          : orderMode === "runner"
            ? "[Hantar ke Alamat / Runner]"
            : "[Ambil Sendiri / Bungkus]";

      const base = laravelIdentityApiBase();
      const res = await fetch(`${base}/api/public/stores/${encodeURIComponent(slug)}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          items: cart.map((it) => ({
            product_id: it.product_id,
            quantity: it.quantity,
            variant_label: formatDishVariantAndNote(it.variant_label, it.cooking_note),
          })),
          customer_name: buyerName.trim(),
          customer_phone: buyerPhone.trim(),
          customer_email: buyerEmail.trim() || null,
          shipping_method: mapFoodOrderModeToShippingMethod(orderMode),
          shipping_address: orderMode === "runner" ? deliveryAddress.trim() : null,
          payment_method: paymentMethod,
          coupon_code: appliedCoupon?.code ?? null,
          notes: modeNote,
        }),
      });
      const json = (await res.json()) as {
        order?: RestaurantOrderRecord;
        whatsapp_url?: string | null;
        payment_url?: string | null;
        message?: string;
      };
      if (!res.ok || !json.order) {
        throw new Error(json.message || "Gagal menghantar pesanan.");
      }

      setCart([]);
      setAppliedCoupon(null);
      setCouponInput("");
      setCouponMsg(null);
      checkoutRef.current?.close();

      if (json.payment_url) {
        window.location.href = json.payment_url;
        return;
      }
      setActiveOrder({ ...json.order, order_mode: orderMode, table_number: tableNumber || null });
      setActiveOrderWaUrl(json.whatsapp_url ?? null);
      setCanRetryPayment(Boolean(store.online_payment_enabled && store.payment_provider));
      orderRef.current?.showModal();
    } catch (caught) {
      setCheckoutError(caught instanceof Error ? caught.message : "Ralat berlaku semasa menghantar pesanan.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLookupSubmit(e: FormEvent) {
    e.preventDefault();
    setLookupError(null);
    const no = lookupNo.trim().toUpperCase();
    const ph = lookupPhone.trim();

    if (mode === "demo") {
      if (no === "DS25012345" || no === "#DS25012345") {
        setActiveOrder(DEMO_FOOD_ORDER);
        setActiveOrderWaUrl(null);
        setCanRetryPayment(true);
        return;
      }
      setLookupError("Pesanan tidak dijumpai dalam mod demo. Cuba nombor DS25012345.");
      return;
    }

    try {
      const base = laravelIdentityApiBase();
      const res = await fetch(`${base}/api/public/stores/${encodeURIComponent(slug)}/orders/lookup`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ order_number: no, customer_phone: ph }),
      });
      const json = (await res.json()) as {
        order?: RestaurantOrderRecord;
        can_retry_payment?: boolean;
        message?: string;
      };
      if (!res.ok || !json.order) {
        setLookupError(json.message || "Pesanan tidak dijumpai.");
        return;
      }
      setActiveOrder(json.order);
      setActiveOrderWaUrl(null);
      setCanRetryPayment(Boolean(json.can_retry_payment));
    } catch {
      setLookupError("Gagal menghubungi pelayan.");
    }
  }

  async function handleRetryPayment() {
    if (!activeOrder) return;
    if (mode === "demo") {
      setActiveOrder({ ...activeOrder, status: "paid", payment_status: "paid" });
      setCanRetryPayment(false);
      showToast("Simulasi bayaran FPX berjaya disahkan!");
      return;
    }
    try {
      const base = laravelIdentityApiBase();
      const res = await fetch(
        `${base}/api/public/stores/${encodeURIComponent(slug)}/orders/${encodeURIComponent(activeOrder.tracking_token)}/retry-payment`,
        { method: "POST", headers: { Accept: "application/json" } },
      );
      const json = (await res.json()) as { payment_url?: string };
      if (json.payment_url) window.location.href = json.payment_url;
    } catch {
      showToast("Gagal memulakan pembayaran semula.");
    }
  }

  const activeDishPrice = activeDish ? resolveDishUnitPriceSen(activeDish, selectedVariant) : 0;
  const activeDishOut = activeDish
    ? activeDish.track_stock && (activeDish.stock_qty == null || activeDish.stock_qty <= 0)
    : false;
  const activeDishMax = activeDish
    ? activeDish.track_stock
      ? Math.max(0, activeDish.stock_qty ?? 0)
      : 99
    : 99;

  return (
    <div className="sm-root" style={brandStyle}>
      {showPreviewBanner ? (
        <div className="sm-preview-bar">
          <div className="sm-preview-bar-inner">
            <span className="sm-preview-chip">
              <Utensils size={12} aria-hidden="true" />
              Pratonton F&amp;B Template #1: Sajian Moden v1.0 · GOSME Suite
            </span>
            <div className="sm-preview-links">
              <span style={{ opacity: 0.85 }}>
                Kupon: <strong>JIMAT5</strong> · Semak Pesanan: <strong>DS25012345</strong>
              </span>
              <a href="/suite">Lihat GOSME Suite →</a>
            </div>
          </div>
        </div>
      ) : null}

      {/* SCREEN 01: DARK EMERALD STICKY HEADER */}
      <header className="sm-header">
        <div className="sm-container sm-header-top">
          <button
            type="button"
            className="sm-brand"
            onClick={() => {
              setCategorySlug("");
              setPopularOnly(false);
              setSearchQuery("");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <span className="sm-brand-mark" aria-hidden="true">
              {store.store_logo_url ? (
                <img src={store.store_logo_url} alt={store.store_name} />
              ) : (
                <Utensils size={20} />
              )}
            </span>
            <span className="sm-brand-copy">
              <span className="sm-brand-name">{store.store_name}</span>
              <span className="sm-brand-sub">Kedai Makan &amp; Restoran</span>
            </span>
          </button>

          <div className="sm-status-desktop">
            <span className="sm-open-badge">
              <span className="sm-open-dot" aria-hidden="true" />
              Buka Sekarang
            </span>
            <span className="sm-hours-text">{store.operating_hours || "9.00 pagi – 10.00 malam"}</span>
          </div>

          <div className="sm-search-desktop">
            <Search size={15} className="sm-search-ico" aria-hidden="true" />
            <input
              type="search"
              className="sm-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu..."
              aria-label="Cari menu"
            />
          </div>

          <div className="sm-header-actions">
            <button
              type="button"
              className="sm-header-track"
              onClick={() => {
                setActiveOrder(null);
                setLookupError(null);
                orderRef.current?.showModal();
              }}
            >
              <Package size={15} aria-hidden="true" />
              <span className="sm-track-lbl">Semak Pesanan</span>
            </button>
            <button
              type="button"
              className="sm-cart-btn"
              onClick={() => cartRef.current?.showModal()}
              aria-label={`Buka troli (${totals.itemCount} item)`}
            >
              <ShoppingCart size={17} aria-hidden="true" />
              {totals.itemCount > 0 ? <span className="sm-cart-badge">{totals.itemCount}</span> : null}
            </button>
          </div>
        </div>

        {/* Mobile sub-strip inside dark emerald header */}
        <div className="sm-mobile-bar">
          <div className="sm-mobile-status">
            <span className="sm-open-badge">
              <span className="sm-open-dot" aria-hidden="true" />
              Buka Sekarang
            </span>
            <span>| {store.operating_hours || "9.00 pagi – 10.00 malam"}</span>
          </div>
          <div style={{ position: "relative" }}>
            <Search size={15} className="sm-search-ico" aria-hidden="true" />
            <input
              type="search"
              className="sm-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu..."
              aria-label="Cari menu"
            />
          </div>
        </div>
      </header>

      {/* WHITE SUBNAV */}
      <nav className="sm-subnav" aria-label="Menu navigasi restoran">
        <div className="sm-container sm-subnav-row">
          <a href="#sm-top" className="sm-subnav-link active">Utama</a>
          <a
            href="#sm-menu"
            className="sm-subnav-link"
            onClick={() => {
              setCategorySlug("");
              setPopularOnly(false);
            }}
          >
            Menu
          </a>
          <a
            href="#sm-menu"
            className="sm-subnav-link"
            onClick={() => {
              setCategorySlug("");
              setPopularOnly(true);
            }}
          >
            Promo
          </a>
          <a href="#sm-footer" className="sm-subnav-link">Hubungi Kami</a>
        </div>
      </nav>

      <main className="sm-container" id="sm-top">
        {/* WARM CREAM HERO BANNER */}
        <section className="sm-hero">
          <div className="sm-hero-copy">
            <h1>{store.hero_title || "Hidangan Panas, Rasa Memang Padu"}</h1>
            <p>{store.hero_subtitle || "Masakan tempatan kegemaran, dimasak segar setiap hari."}</p>
            <div style={{ marginTop: 4 }}>
              <a href="#sm-menu" className="sm-btn-accent">
                Lihat Menu →
              </a>
            </div>
          </div>
          <div className="sm-hero-media">
            {store.hero_image_url ? (
              <img src={store.hero_image_url} alt={store.hero_title || store.store_name} />
            ) : null}
          </div>
        </section>

        {/* TRUST BAR (3 ITEMS) */}
        <section className="sm-trust" aria-label="Jaminan kedai makan">
          <div className="sm-trust-item">
            <Flame size={18} className="sm-trust-ico accent" aria-hidden="true" />
            <span>Masak Panas Setiap Pesanan</span>
          </div>
          <div className="sm-trust-item">
            <MessageCircle size={18} className="sm-trust-ico wa" aria-hidden="true" />
            <span>Order Pantas via WhatsApp</span>
          </div>
          <div className="sm-trust-item">
            <ShieldCheck size={18} className="sm-trust-ico" aria-hidden="true" />
            <span>Bayaran FPX / Tunai</span>
          </div>
        </section>

        {/* MENU SECTION */}
        <section id="sm-menu">
          <div className="sm-controls">
            <div className="sm-pills" role="tablist" aria-label="Kategori menu">
              <button
                type="button"
                role="tab"
                aria-selected={!categorySlug && !popularOnly}
                className={`sm-pill${!categorySlug && !popularOnly ? " active" : ""}`}
                onClick={() => {
                  setCategorySlug("");
                  setPopularOnly(false);
                }}
              >
                Semua
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={popularOnly}
                className={`sm-pill${popularOnly ? " active" : ""}`}
                onClick={() => {
                  setCategorySlug("");
                  setPopularOnly(true);
                }}
              >
                <Flame size={13} aria-hidden="true" />
                Menu Popular
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={categorySlug === cat.slug && !popularOnly}
                  className={`sm-pill${categorySlug === cat.slug && !popularOnly ? " active" : ""}`}
                  onClick={() => {
                    setCategorySlug(cat.slug);
                    setPopularOnly(false);
                  }}
                >
                  {cat.slug === "minuman" ? (
                    <Coffee size={13} aria-hidden="true" />
                  ) : cat.slug === "set-kombo" ? (
                    <ShoppingBag size={13} aria-hidden="true" />
                  ) : null}
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="sm-sort">
              <label htmlFor="sm-sort-select">Susun:</label>
              <select
                id="sm-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="popular">Popular</option>
                <option value="price_asc">Harga Rendah</option>
                <option value="price_desc">Harga Tinggi</option>
              </select>
            </div>
          </div>

          {filteredMenu.length === 0 ? (
            <div style={{ textAlign: "center", padding: "48px 16px", color: "var(--sm-text-secondary)" }}>
              Tiada hidangan sepadan ditemui.
            </div>
          ) : (
            <div className="sm-grid">
              {filteredMenu.map((dish, idx) => {
                const disc = calculateFoodDiscountPercent(dish.price_sen, dish.compare_at_price_sen);
                const out = dish.track_stock && (dish.stock_qty == null || dish.stock_qty <= 0);
                const showPopular = !out && disc === 0 && dish.is_featured && idx === 0;
                return (
                  <article key={dish.id} className="sm-card">
                    <button
                      type="button"
                      className={`sm-card-media${out ? " is-out" : ""}`}
                      onClick={() => openDishDetail(dish)}
                      aria-label={`Lihat ${dish.name}`}
                    >
                      {dish.image_url ? (
                        <img src={dish.image_url} alt={dish.name} />
                      ) : null}
                      {out ? (
                        <span className="sm-badge soldout">Habis Hari Ini</span>
                      ) : disc > 0 ? (
                        <span className="sm-badge promo">Jimat</span>
                      ) : showPopular ? (
                        <span className="sm-badge popular">Popular</span>
                      ) : null}
                    </button>

                    <div className="sm-card-body">
                      <button
                        type="button"
                        className="sm-card-title"
                        onClick={() => openDishDetail(dish)}
                      >
                        {dish.name}
                      </button>
                      {dish.description ? <p className="sm-card-desc">{dish.description}</p> : null}

                      <div className="sm-card-foot">
                        <div className="sm-price-wrap">
                          {disc > 0 && dish.compare_at_price_sen ? (
                            <span className="sm-price-old">
                              {formatMyrFromSen(dish.compare_at_price_sen)}
                            </span>
                          ) : null}
                          <span className="sm-price-now">{formatMyrFromSen(dish.price_sen)}</span>
                        </div>
                        <button
                          type="button"
                          className="sm-add-btn"
                          disabled={out}
                          onClick={() => {
                            if (Array.isArray(dish.variants) && dish.variants.length > 0) {
                              openDishDetail(dish);
                            } else {
                              addToCart(dish, null, "", 1);
                            }
                          }}
                        >
                          {out ? "Habis Hari Ini" : "+ Tambah"}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* DARK EMERALD FOOTER */}
      <footer className="sm-footer" id="sm-footer">
        <div className="sm-container sm-footer-grid">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="sm-brand-mark" aria-hidden="true">
              <Utensils size={19} />
            </span>
            <div>
              <strong style={{ fontSize: 16, display: "block", color: "#fff" }}>
                {store.store_name}
              </strong>
              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.8)" }}>
                Kedai Makan &amp; Restoran
              </span>
            </div>
          </div>

          <div>
            <h3>Alamat Restoran</h3>
            <p>{store.shipping.pickup_address || "Lokasi cawangan dikongsi melalui WhatsApp."}</p>
          </div>

          <div>
            <h3>Waktu Operasi</h3>
            <p>Isnin – Ahad</p>
            <p>{store.operating_hours || "9.00 pagi – 10.00 malam"}</p>
          </div>

          <div>
            <h3>Bantuan &amp; Pesanan</h3>
            {waSupportUrl ? (
              <a href={waSupportUrl} target="_blank" rel="noreferrer" className="sm-footer-wa">
                <MessageCircle size={14} aria-hidden="true" />
                WhatsApp Kami
              </a>
            ) : null}
          </div>

          <div>
            <h3>Pautan Pantas</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <button
                type="button"
                onClick={() => {
                  setActiveOrder(null);
                  setLookupError(null);
                  orderRef.current?.showModal();
                }}
              >
                Semak Pesanan
              </button>
              <a href="#sm-menu">Semua Menu</a>
            </div>
          </div>
        </div>
      </footer>

      {/* TERRACOTTA MOBILE STICKY BOTTOM BAR */}
      {totals.itemCount > 0 ? (
        <button
          type="button"
          className="sm-sticky-bar"
          onClick={() => cartRef.current?.showModal()}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <ShoppingCart size={17} aria-hidden="true" />
            {totals.itemCount} Item · {formatMyrFromSen(totals.subtotalSen)}
          </span>
          <span className="sm-sticky-bar-cta">Lihat Pesanan →</span>
        </button>
      ) : null}

      {/* SCREEN 02: PRODUCT DETAIL MODAL */}
      <dialog
        ref={detailRef}
        className="sm-dialog sm-dialog-detail"
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby="sm-pd-heading"
      >
        <div className="sm-dlg-head">
          <strong style={{ fontSize: 14 }}>Butiran Hidangan</strong>
          <button
            type="button"
            className="sm-dlg-close"
            onClick={() => detailRef.current?.close()}
            aria-label="Tutup"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        {activeDish ? (
          <div
            className="sm-dlg-body"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
              gap: 18,
            }}
          >
            <div
              style={{
                aspectRatio: "4 / 3",
                borderRadius: 12,
                overflow: "hidden",
                background: "var(--sm-cream)",
              }}
            >
              {activeDish.image_url ? (
                <img
                  src={activeDish.image_url}
                  alt={activeDish.name}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : null}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
              <h1 id="sm-pd-heading" style={{ fontSize: 21, fontWeight: 800, margin: 0 }}>
                {activeDish.name}
              </h1>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                <span className="sm-price-now" style={{ fontSize: 22 }}>
                  {formatMyrFromSen(activeDishPrice)}
                </span>
                {activeDish.compare_at_price_sen && activeDish.compare_at_price_sen > activeDishPrice ? (
                  <span className="sm-price-old" style={{ fontSize: 13 }}>
                    {formatMyrFromSen(activeDish.compare_at_price_sen)}
                  </span>
                ) : null}
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: 12,
                  fontWeight: 700,
                  color: activeDishOut ? "var(--sm-danger)" : "var(--sm-success)",
                }}
              >
                {activeDishOut ? "Habis Hari Ini" : "Tersedia untuk dipesan"}
              </p>
              {activeDish.description ? (
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: "var(--sm-text-secondary)" }}>
                  {activeDish.description}
                </p>
              ) : null}

              {Array.isArray(activeDish.variants) && activeDish.variants.length > 0 ? (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Pilih Varian:</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {activeDish.variants.map((v) => (
                      <button
                        key={v.label}
                        type="button"
                        className={`sm-var-pill${selectedVariant === v.label ? " active" : ""}`}
                        onClick={() => setSelectedVariant(v.label)}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="sm-field" style={{ marginBottom: 2 }}>
                <label htmlFor="sm-cooking-note">Nota Masakan (pilihan)</label>
                <input
                  id="sm-cooking-note"
                  className="sm-input"
                  value={cookingNote}
                  onChange={(e) => setCookingNote(e.target.value)}
                  placeholder="cth. Kurang pedas, asing kuah, tanpa sayur"
                />
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 5 }}>Kuantiti</div>
                <div className="sm-qty">
                  <button type="button" onClick={() => setDetailQty((q) => Math.max(1, q - 1))}>
                    −
                  </button>
                  <span>{detailQty}</span>
                  <button
                    type="button"
                    onClick={() => setDetailQty((q) => Math.min(activeDishMax, q + 1))}
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                type="button"
                className="sm-btn-accent"
                disabled={activeDishOut}
                onClick={() => {
                  addToCart(activeDish, selectedVariant, cookingNote, detailQty);
                  detailRef.current?.close();
                }}
              >
                {activeDishOut
                  ? "Habis Hari Ini"
                  : `Tambah ke Pesanan — ${formatMyrFromSen(activeDishPrice * detailQty)}`}
              </button>

              {(() => {
                const url = buildFoodWhatsAppInquiryUrl(
                  store.whatsapp_number,
                  store.store_name,
                  activeDish.name,
                  selectedVariant,
                );
                return url ? (
                  <a href={url} target="_blank" rel="noreferrer" className="sm-btn-outline">
                    <MessageCircle size={15} aria-hidden="true" />
                    Tanya di WhatsApp
                  </a>
                ) : null;
              })()}
            </div>
          </div>
        ) : null}
      </dialog>

      {/* SCREEN 03: CART DRAWER (420px Desktop / Full-Screen Mobile) */}
      <dialog
        ref={cartRef}
        className="sm-dialog sm-dialog-drawer"
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby="sm-cart-heading"
      >
        <div className="sm-dlg-head">
          <h2 id="sm-cart-heading" style={{ fontSize: 17, fontWeight: 800, margin: 0 }}>
            Pesanan Anda
          </h2>
          <button
            type="button"
            className="sm-dlg-close"
            onClick={() => cartRef.current?.close()}
            aria-label="Tutup pesanan"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="sm-dlg-body" style={{ flex: 1, overflow: "auto" }}>
          {cart.length === 0 ? (
            <div style={{ textAlign: "center", padding: "48px 16px" }}>
              <Utensils size={34} style={{ color: "var(--sm-muted)", marginBottom: 10 }} aria-hidden="true" />
              <p style={{ fontWeight: 800, fontSize: 16, margin: "0 0 6px" }}>Pesanan Anda Kosong</p>
              <p style={{ fontSize: 13, color: "var(--sm-text-secondary)", margin: "0 0 16px" }}>
                Pilih hidangan kegemaran anda dari menu di bawah.
              </p>
              <a
                href="#sm-menu"
                className="sm-btn-accent"
                onClick={() => cartRef.current?.close()}
              >
                Lihat Menu
              </a>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {cart.map((it, idx) => (
                <div
                  key={it.key}
                  style={{
                    display: "flex",
                    gap: 10,
                    border: "1px solid var(--sm-border)",
                    borderRadius: 10,
                    padding: 10,
                  }}
                >
                  <div
                    style={{
                      width: 60,
                      height: 60,
                      borderRadius: 8,
                      overflow: "hidden",
                      background: "var(--sm-cream)",
                      flexShrink: 0,
                    }}
                  >
                    {it.image_url ? (
                      <img
                        src={it.image_url}
                        alt={it.name}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : null}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: 13 }}>{it.name}</div>
                    {it.variant_label ? (
                      <div style={{ fontSize: 11, color: "var(--sm-text-secondary)" }}>
                        Varian: {it.variant_label}
                      </div>
                    ) : null}
                    {it.cooking_note ? (
                      <div style={{ fontSize: 11, color: "var(--sm-accent)" }}>
                        Nota: {it.cooking_note}
                      </div>
                    ) : null}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginTop: 7,
                      }}
                    >
                      <div className="sm-qty" style={{ height: 28 }}>
                        <button type="button" onClick={() => updateCartQty(idx, -1)}>
                          −
                        </button>
                        <span>{it.quantity}</span>
                        <button type="button" onClick={() => updateCartQty(idx, 1)}>
                          +
                        </button>
                      </div>
                      <strong style={{ fontSize: 13.5, color: "var(--sm-text)" }}>
                        {formatMyrFromSen(it.unit_price_sen * it.quantity)}
                      </strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCart((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label={`Padam ${it.name}`}
                    style={{
                      background: "none",
                      border: 0,
                      color: "var(--sm-muted)",
                      cursor: "pointer",
                      alignSelf: "flex-start",
                    }}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              ))}

              <div style={{ display: "flex", gap: 8 }}>
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Kod kupon (cth. JIMAT5)"
                  className="sm-input"
                  style={{ textTransform: "uppercase" }}
                />
                <button
                  type="button"
                  className="sm-btn-emerald"
                  onClick={() => void handleApplyCoupon()}
                >
                  Guna
                </button>
              </div>
              {couponMsg ? (
                <div className={`sm-alert ${couponMsg.ok ? "ok" : "err"}`} style={{ margin: 0 }}>
                  {couponMsg.text}
                </div>
              ) : null}

              <div className="sm-summary-box">
                <div className="sm-row">
                  <span>Subtotal</span>
                  <span>{formatMyrFromSen(totals.subtotalSen)}</span>
                </div>
                {totals.discountSen > 0 && appliedCoupon ? (
                  <div className="sm-row" style={{ color: "var(--sm-success)" }}>
                    <span>Diskaun Kupon ({appliedCoupon.code})</span>
                    <span>−{formatMyrFromSen(totals.discountSen)}</span>
                  </div>
                ) : null}
                <div className="sm-row total">
                  <span>Jumlah Besar</span>
                  <span>{formatMyrFromSen(Math.max(0, totals.subtotalSen - totals.discountSen))}</span>
                </div>
              </div>

              <button
                type="button"
                className="sm-btn-accent"
                style={{ width: "100%", height: 46 }}
                onClick={() => {
                  cartRef.current?.close();
                  setCheckoutError(null);
                  checkoutRef.current?.showModal();
                }}
              >
                Teruskan ke Pesanan →
              </button>
            </div>
          )}
        </div>
      </dialog>

      {/* SCREEN 04: GUEST CHECKOUT (Dark Emerald Header + 3 F&B Order Modes) */}
      <dialog
        ref={checkoutRef}
        className="sm-dialog sm-dialog-checkout"
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby="sm-co-heading"
      >
        <div className="sm-dlg-head emerald">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Utensils size={18} aria-hidden="true" />
            <h2 id="sm-co-heading" style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>
              {store.store_name} · Butiran Pesanan
            </h2>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 600, whiteSpace: "nowrap" }}>
              <Lock size={12} aria-hidden="true" />
              <span className="sm-co-secure-txt">Pembayaran Selamat</span>
            </span>
            <button
              type="button"
              className="sm-dlg-close"
              onClick={() => checkoutRef.current?.close()}
              aria-label="Tutup"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="sm-dlg-body">
          {checkoutError ? <div className="sm-alert err">{checkoutError}</div> : null}
          <form onSubmit={(e) => void handleCheckoutSubmit(e)} className="sm-checkout-grid">
            <div>
              <h3 className="sm-step-heading">
                <span className="sm-step-num">1</span>
                Maklumat Pelanggan
              </h3>
              <div className="sm-field">
                <label htmlFor="sm-name">Nama penuh *</label>
                <input
                  id="sm-name"
                  className="sm-input"
                  required
                  autoComplete="name"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="cth. Ahmad bin Rahman"
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div className="sm-field">
                  <label htmlFor="sm-phone">No. WhatsApp *</label>
                  <input
                    id="sm-phone"
                    type="tel"
                    className="sm-input"
                    required
                    autoComplete="tel"
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    placeholder="+60123456789"
                  />
                </div>
                <div className="sm-field">
                  <label htmlFor="sm-email">E-mel (pilihan)</label>
                  <input
                    id="sm-email"
                    type="email"
                    className="sm-input"
                    autoComplete="email"
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    placeholder="ahmad@email.com"
                  />
                </div>
              </div>

              <h3 className="sm-step-heading" style={{ marginTop: 14 }}>
                <span className="sm-step-num">2</span>
                Cara Pesanan
              </h3>
              <label className={`sm-radio-card${orderMode === "takeaway" ? " selected" : ""}`}>
                <input
                  type="radio"
                  name="sm_mode"
                  checked={orderMode === "takeaway"}
                  onChange={() => setOrderMode("takeaway")}
                />
                <div style={{ flex: 1 }}>
                  <strong style={{ fontSize: 13 }}>Ambil Sendiri / Bungkus</strong>
                  <div style={{ fontSize: 11.5, color: "var(--sm-text-secondary)" }}>
                    Ambil terus di kaunter restoran (anggaran siap 15–20 minit).
                  </div>
                </div>
                <strong style={{ fontSize: 12, color: "var(--sm-success)" }}>Percuma</strong>
              </label>

              <label className={`sm-radio-card${orderMode === "runner" ? " selected" : ""}`}>
                <input
                  type="radio"
                  name="sm_mode"
                  checked={orderMode === "runner"}
                  onChange={() => setOrderMode("runner")}
                />
                <div style={{ flex: 1 }}>
                  <strong style={{ fontSize: 13 }}>Hantar ke Alamat (Runner)</strong>
                  <div style={{ fontSize: 11.5, color: "var(--sm-text-secondary)" }}>
                    Hantar terus ke lokasi anda di sekitar kawasan liputan.
                  </div>
                </div>
                <strong style={{ fontSize: 12 }}>
                  {totals.freeRunnerQualified ? "Percuma" : formatMyrFromSen(store.shipping.west_my_sen)}
                </strong>
              </label>

              <label className={`sm-radio-card${orderMode === "dine_in" ? " selected" : ""}`}>
                <input
                  type="radio"
                  name="sm_mode"
                  checked={orderMode === "dine_in"}
                  onChange={() => setOrderMode("dine_in")}
                />
                <div style={{ flex: 1 }}>
                  <strong style={{ fontSize: 13 }}>Makan di Kedai (Dine-In)</strong>
                  <div style={{ fontSize: 11.5, color: "var(--sm-text-secondary)" }}>
                    Hidang terus ke meja anda di restoran.
                  </div>
                </div>
                <strong style={{ fontSize: 12, color: "var(--sm-success)" }}>Percuma</strong>
              </label>

              {orderMode === "takeaway" ? (
                <div className="sm-alert ok">
                  <strong>Lokasi Ambil:</strong>{" "}
                  {store.shipping.pickup_address || "Akan dikongsi melalui WhatsApp."}
                </div>
              ) : orderMode === "runner" ? (
                <div className="sm-field">
                  <label htmlFor="sm-address">Alamat Penghantaran *</label>
                  <textarea
                    id="sm-address"
                    className="sm-textarea"
                    rows={2}
                    required
                    autoComplete="street-address"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="No. rumah, jalan, taman / pejabat"
                  />
                </div>
              ) : (
                <div className="sm-field">
                  <label htmlFor="sm-table">No. Meja *</label>
                  <input
                    id="sm-table"
                    className="sm-input"
                    required
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    placeholder="cth. 08"
                  />
                </div>
              )}

              <h3 className="sm-step-heading" style={{ marginTop: 14 }}>
                <span className="sm-step-num">3</span>
                Kaedah Bayaran
              </h3>
              {store.whatsapp_order_enabled ? (
                <label className={`sm-radio-card${paymentMethod === "whatsapp" ? " selected" : ""}`}>
                  <input
                    type="radio"
                    name="sm_pay"
                    checked={paymentMethod === "whatsapp"}
                    onChange={() => setPaymentMethod("whatsapp")}
                  />
                  <div>
                    <strong style={{ fontSize: 13 }}>Tempah via WhatsApp (Disyorkan)</strong>
                    <div style={{ fontSize: 11.5, color: "var(--sm-text-secondary)" }}>
                      Hantar pesanan terus ke WhatsApp restoran untuk pengesahan pantas.
                    </div>
                  </div>
                </label>
              ) : null}
              {store.online_payment_enabled && store.payment_provider ? (
                <label
                  className={`sm-radio-card${paymentMethod === store.payment_provider ? " selected" : ""}`}
                >
                  <input
                    type="radio"
                    name="sm_pay"
                    checked={paymentMethod === store.payment_provider}
                    onChange={() => setPaymentMethod(store.payment_provider!)}
                  />
                  <div>
                    <strong style={{ fontSize: 13 }}>Bayar Online (FPX / Kad)</strong>
                    <div style={{ fontSize: 11.5, color: "var(--sm-text-secondary)" }}>
                      Perbankan internet selamat melalui{" "}
                      {store.payment_provider === "billplz" ? "Billplz" : "ToyyibPay"}.
                    </div>
                  </div>
                </label>
              ) : null}
            </div>

            <div className="sm-summary-box" style={{ alignSelf: "start" }}>
              <h3 style={{ fontSize: 15, fontWeight: 800, margin: "0 0 10px" }}>
                Ringkasan Pesanan
              </h3>
              {cart.map((it) => (
                <div key={it.key} className="sm-row" style={{ alignItems: "flex-start" }}>
                  <span>
                    <strong>{it.name}</strong> × {it.quantity}
                    {it.variant_label ? (
                      <span style={{ display: "block", fontSize: 11, color: "var(--sm-text-secondary)" }}>
                        {formatDishVariantAndNote(it.variant_label, it.cooking_note)}
                      </span>
                    ) : null}
                  </span>
                  <strong>{formatMyrFromSen(it.unit_price_sen * it.quantity)}</strong>
                </div>
              ))}
              <hr style={{ border: 0, borderTop: "1px solid var(--sm-border)", margin: "10px 0" }} />
              <div className="sm-row">
                <span>Subtotal</span>
                <span>{formatMyrFromSen(totals.subtotalSen)}</span>
              </div>
              {totals.discountSen > 0 && appliedCoupon ? (
                <div className="sm-row" style={{ color: "var(--sm-success)" }}>
                  <span>Diskaun Kupon ({appliedCoupon.code})</span>
                  <span>−{formatMyrFromSen(totals.discountSen)}</span>
                </div>
              ) : null}
              <div className="sm-row">
                <span>Caj Penghantaran</span>
                <span>{totals.deliverySen === 0 ? "Percuma" : formatMyrFromSen(totals.deliverySen)}</span>
              </div>
              <div className="sm-row total">
                <span>Jumlah Besar</span>
                <span>{formatMyrFromSen(totals.totalSen)}</span>
              </div>
              <button
                type="submit"
                className="sm-btn-accent"
                style={{ width: "100%", height: 46, marginTop: 10 }}
                disabled={submitting || cart.length === 0}
              >
                {submitting ? "Menghantar…" : "Hantar Pesanan Sekarang →"}
              </button>
            </div>
          </form>
        </div>
      </dialog>

      {/* SCREEN 05: ORDER STATUS, KITCHEN PROGRESS & SEMAK PESANAN */}
      <dialog
        ref={orderRef}
        className="sm-dialog sm-dialog-status"
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby="sm-ord-heading"
      >
        <div className="sm-dlg-head">
          <h2 id="sm-ord-heading" style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>
            {activeOrder ? `Status Pesanan · #${activeOrder.order_number}` : "Semak Pesanan"}
          </h2>
          <button
            type="button"
            className="sm-dlg-close"
            onClick={() => orderRef.current?.close()}
            aria-label="Tutup"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="sm-dlg-body">
          {!activeOrder ? (
            <form onSubmit={(e) => void handleLookupSubmit(e)}>
              {lookupError ? <div className="sm-alert err">{lookupError}</div> : null}
              <p style={{ fontSize: 13, color: "var(--sm-text-secondary)", marginTop: 0 }}>
                Semak status pesanan dapur anda di sini tanpa perlu log masuk.
              </p>
              <div className="sm-field">
                <label htmlFor="sm-lk-no">No. Pesanan</label>
                <input
                  id="sm-lk-no"
                  className="sm-input"
                  required
                  value={lookupNo}
                  onChange={(e) => setLookupNo(e.target.value)}
                  placeholder="Cth. DS25012345"
                />
              </div>
              <div className="sm-field">
                <label htmlFor="sm-lk-phone">No. WhatsApp</label>
                <input
                  id="sm-lk-phone"
                  type="tel"
                  className="sm-input"
                  required
                  value={lookupPhone}
                  onChange={(e) => setLookupPhone(e.target.value)}
                  placeholder="Cth. 0123456789"
                />
              </div>
              <button type="submit" className="sm-btn-emerald" style={{ width: "100%", height: 42 }}>
                <Search size={15} aria-hidden="true" />
                Semak Sekarang
              </button>
            </form>
          ) : (
            <div>
              <div className="sm-alert ok" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Check size={20} style={{ color: "var(--sm-success)", flexShrink: 0 }} aria-hidden="true" />
                <div>
                  <strong style={{ display: "block", fontSize: 14 }}>Pesanan Disahkan</strong>
                  <span style={{ fontSize: 12 }}>
                    No. Pesanan: <strong>#{activeOrder.order_number}</strong>
                  </span>
                </div>
              </div>

              <div className="sm-progress">
                {KITCHEN_STEPS.map((label, idx) => {
                  const curr = KITCHEN_STATUS_IDX[activeOrder.status] ?? 0;
                  const done = idx < curr;
                  const isCurr = idx === curr;
                  return (
                    <div
                      key={label}
                      className={`sm-pstep${done ? " done" : isCurr ? " curr" : ""}`}
                    >
                      <div className="sm-pdot">
                        {done ? <Check size={12} aria-hidden="true" /> : idx + 1}
                      </div>
                      {label}
                    </div>
                  );
                })}
              </div>

              {activeOrder.payment_status !== "paid" && canRetryPayment ? (
                <div className="sm-alert warn">
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                    <Clock size={15} aria-hidden="true" />
                    <strong>Menunggu Bayaran</strong>
                  </div>
                  <p style={{ margin: "0 0 10px", fontSize: 12.5 }}>
                    Kami masih menunggu pengesahan bayaran online anda.
                  </p>
                  <button
                    type="button"
                    className="sm-btn-accent"
                    style={{ width: "100%", height: 40, fontSize: 13 }}
                    onClick={() => void handleRetryPayment()}
                  >
                    Cuba Bayar Semula (FPX) →
                  </button>
                </div>
              ) : null}

              <div className="sm-summary-box" style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>
                  Ringkasan Pesanan
                </div>
                {activeOrder.items.map((it, i) => (
                  <div
                    key={`${it.product_name}-${i}`}
                    className="sm-row"
                    style={{ alignItems: "center", gap: 10, marginBottom: 9 }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
                      {it.image_url ? (
                        <img
                          src={it.image_url}
                          alt={it.product_name}
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 8,
                            objectFit: "cover",
                            flexShrink: 0,
                          }}
                        />
                      ) : null}
                      <span style={{ minWidth: 0 }}>
                        <strong style={{ display: "block", fontSize: 13 }}>{it.product_name}</strong>
                        {it.variant_label ? (
                          <span style={{ display: "block", fontSize: 11, color: "var(--sm-text-secondary)" }}>
                            {it.variant_label}
                          </span>
                        ) : null}
                      </span>
                    </div>
                    <strong style={{ whiteSpace: "nowrap", fontSize: 12.5 }}>
                      × {it.quantity} · {formatMyrFromSen(it.line_total_sen)}
                    </strong>
                  </div>
                ))}
                <hr style={{ border: 0, borderTop: "1px solid var(--sm-border)", margin: "8px 0" }} />
                {activeOrder.subtotal_sen > 0 ? (
                  <div className="sm-row" style={{ fontSize: 12.5 }}>
                    <span>Subtotal</span>
                    <span>{formatMyrFromSen(activeOrder.subtotal_sen)}</span>
                  </div>
                ) : null}
                {activeOrder.discount_sen > 0 ? (
                  <div className="sm-row" style={{ fontSize: 12.5, color: "var(--sm-success)" }}>
                    <span>
                      Diskaun Kupon{activeOrder.coupon_code ? ` (${activeOrder.coupon_code})` : ""}
                    </span>
                    <span>−{formatMyrFromSen(activeOrder.discount_sen)}</span>
                  </div>
                ) : null}
                <div className="sm-row total">
                  <span>Jumlah Besar</span>
                  <span>{formatMyrFromSen(activeOrder.total_sen)}</span>
                </div>
                <div className="sm-row" style={{ marginTop: 8, marginBottom: 4, fontSize: 12 }}>
                  <span>Cara Pesanan</span>
                  <strong>
                    {getFoodOrderModeLabel(
                      activeOrder.order_mode ??
                        (activeOrder.shipping_method === "west_my" ? "runner" : "takeaway"),
                    )}
                  </strong>
                </div>
                <div className="sm-row" style={{ marginBottom: 0, fontSize: 12 }}>
                  <span>Kaedah Bayaran</span>
                  <strong>
                    {activeOrder.payment_method === "whatsapp"
                      ? "WhatsApp"
                      : activeOrder.payment_method === "billplz"
                        ? "Bayar Online (FPX · Billplz)"
                        : "Bayar Online (FPX · ToyyibPay)"}
                  </strong>
                </div>
              </div>

              {activeOrderWaUrl ? (
                <a
                  href={activeOrderWaUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="sm-btn-emerald"
                  style={{ width: "100%", height: 44, marginBottom: 12 }}
                >
                  <MessageCircle size={16} aria-hidden="true" />
                  Hantar Pesanan ke WhatsApp →
                </a>
              ) : null}

              <div
                style={{
                  background: "var(--sm-primary-light)",
                  border: "1px solid color-mix(in srgb, var(--sm-primary) 24%, transparent)",
                  borderRadius: 12,
                  padding: 12,
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>
                  Semak Pesanan Lain
                </div>
                <form
                  onSubmit={(e) => void handleLookupSubmit(e)}
                  style={{ display: "grid", gap: 8 }}
                >
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <input
                      className="sm-input"
                      style={{ height: 36, fontSize: 12.5, padding: "0 10px" }}
                      required
                      value={lookupNo}
                      onChange={(e) => setLookupNo(e.target.value)}
                      placeholder="No. Pesanan"
                    />
                    <input
                      type="tel"
                      className="sm-input"
                      style={{ height: 36, fontSize: 12.5, padding: "0 10px" }}
                      required
                      value={lookupPhone}
                      onChange={(e) => setLookupPhone(e.target.value)}
                      placeholder="No. WhatsApp"
                    />
                  </div>
                  <button
                    type="submit"
                    className="sm-btn-emerald"
                    style={{ width: "100%", height: 36, fontSize: 12.5 }}
                  >
                    <Search size={14} aria-hidden="true" />
                    Semak Sekarang
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </dialog>

      {toastMsg ? (
        <div className="sm-toast" role="status" aria-live="polite">
          {toastMsg}
        </div>
      ) : null}
    </div>
  );
}
