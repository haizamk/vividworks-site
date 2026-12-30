import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import {
  Check,
  Copy,
  MessageCircle,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Star,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import {
  buildWhatsAppProductInquiryUrl,
  calculateCartTotals,
  calculateDiscountPercent,
  filterAndSortProducts,
  resolveUnitPriceSen,
} from "../../../shared/kedaiModenCart.mjs";
import { formatMyrFromSen } from "../../lib/commerceApi.ts";
import { laravelIdentityApiBase } from "../../lib/identityApi.ts";
import {
  DEMO_COUPONS,
  DEMO_SAMPLE_ORDER,
  type StorefrontCategory,
  type StorefrontOrder,
  type StorefrontProduct,
  type StorefrontStoreConfig,
} from "./demoStoreData.ts";
import "./kedai-moden.css";

type CartItem = {
  key: string;
  product_id: string;
  name: string;
  variant_label: string | null;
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

const ORDER_STEPS = [
  "Menunggu Bayaran",
  "Dibayar",
  "Diproses",
  "Dihantar",
  "Selesai",
] as const;

const ORDER_STATUS_STEP_INDEX: Record<StorefrontOrder["status"], number> = {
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

export function KedaiModenStorefront({
  mode,
  slug,
  store,
  categories,
  products,
  showPreviewBanner = false,
}: Props) {
  const storageKey = `km_cart_${mode}_${slug}`;
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [sortBy, setSortBy] = useState("featured");

  // Screen 02: Product detail state
  const [activeProduct, setActiveProduct] = useState<StorefrontProduct | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<string | null>(null);
  const [detailQty, setDetailQty] = useState(1);

  // Screen 03: Cart + Coupon
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount_sen: number } | null>(null);
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Screen 04: Checkout
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [shippingMethod, setShippingMethod] = useState<"west_my" | "east_my" | "cod" | "pickup">("west_my");
  const [shippingAddress, setShippingAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"toyyibpay" | "billplz" | "whatsapp">(
    store.online_payment_enabled && store.payment_provider ? store.payment_provider : "whatsapp",
  );
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // Screen 05: Order Status & Lookup
  const [lookupNo, setLookupNo] = useState(mode === "demo" ? "GS-DEMO01" : "");
  const [lookupPhone, setLookupPhone] = useState(mode === "demo" ? "0123456789" : "");
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [activeOrder, setActiveOrder] = useState<StorefrontOrder | null>(null);
  const [activeOrderWaUrl, setActiveOrderWaUrl] = useState<string | null>(null);
  const [canRetryPayment, setCanRetryPayment] = useState(false);

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const productDialogRef = useRef<HTMLDialogElement>(null);
  const cartDialogRef = useRef<HTMLDialogElement>(null);
  const checkoutDialogRef = useRef<HTMLDialogElement>(null);
  const orderDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const cleanups = [
      attachClosedByFallback(productDialogRef.current),
      attachClosedByFallback(cartDialogRef.current),
      attachClosedByFallback(checkoutDialogRef.current),
      attachClosedByFallback(orderDialogRef.current),
    ];
    return () => cleanups.forEach((fn) => fn());
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart, storageKey]);

  // Auto-load order status if redirected back from FPX (?order=<trackingToken>)
  useEffect(() => {
    if (mode !== "live") return;
    const token = new URLSearchParams(window.location.search).get("order");
    if (!token) return;
    const base = laravelIdentityApiBase();
    fetch(`${base}/api/public/stores/${encodeURIComponent(slug)}/orders/${encodeURIComponent(token)}`, {
      headers: { Accept: "application/json" },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { order?: StorefrontOrder; can_retry_payment?: boolean } | null) => {
        if (j?.order) {
          setActiveOrder(j.order);
          setCanRetryPayment(Boolean(j.can_retry_payment));
          orderDialogRef.current?.showModal();
        }
      })
      .catch(() => {});
  }, [mode, slug]);

  function showToast(msg: string) {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2400);
  }

  const filteredProducts = useMemo(
    () =>
      filterAndSortProducts(products, {
        query: searchQuery,
        categorySlug,
        featuredOnly,
        sort: sortBy,
      }) as StorefrontProduct[],
    [products, searchQuery, categorySlug, featuredOnly, sortBy],
  );

  const totals = useMemo(
    () =>
      calculateCartTotals({
        items: cart,
        shippingMethod,
        shippingConfig: store.shipping,
        couponDiscountSen: appliedCoupon?.discount_sen ?? 0,
      }),
    [cart, shippingMethod, store.shipping, appliedCoupon],
  );

  const brandStyle = useMemo(
    () => ({ "--km-primary": store.primary_color || "#0F6B54" }) as CSSProperties,
    [store.primary_color],
  );

  const waSupportUrl = useMemo(() => {
    if (!store.whatsapp_order_enabled || !store.whatsapp_number) return null;
    const digits = store.whatsapp_number.replace(/\D+/g, "");
    if (!digits) return null;
    return `https://wa.me/${digits}?text=${encodeURIComponent(`Hai ${store.store_name}, saya ingin bertanya mengenai produk di kedai anda.`)}`;
  }, [store.whatsapp_order_enabled, store.whatsapp_number, store.store_name]);

  function openProductDetail(product: StorefrontProduct) {
    setActiveProduct(product);
    const firstVariant =
      Array.isArray(product.variants) && product.variants.length > 0 && product.variants[0]
        ? product.variants[0].label
        : null;
    setSelectedVariant(firstVariant);
    setDetailQty(1);
    productDialogRef.current?.showModal();
  }

  function addItemToCart(product: StorefrontProduct, variantLabel: string | null, qty: number) {
    const outOfStock = product.track_stock && (product.stock_qty == null || product.stock_qty <= 0);
    if (outOfStock) return;
    const unitPrice = resolveUnitPriceSen(product, variantLabel);
    const key = `${product.id}::${variantLabel ?? ""}`;
    const maxStock = product.track_stock ? Math.max(0, product.stock_qty ?? 0) : 999;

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
          product_id: product.id,
          name: product.name,
          variant_label: variantLabel,
          unit_price_sen: unitPrice,
          quantity: Math.min(maxStock, qty),
          image_url: product.image_url,
          max_stock: maxStock,
        },
      ];
    });
    showToast(`Ditambah ke troli: ${product.name}`);
  }

  function updateCartQty(idx: number, delta: number) {
    setCart((prev) => {
      const next = [...prev];
      const item = next[idx];
      if (!item) return prev;
      const newQty = item.quantity + delta;
      if (newQty <= 0) {
        next.splice(idx, 1);
      } else {
        next[idx] = { ...item, quantity: Math.min(item.max_stock || 999, newQty) };
      }
      return next;
    });
  }

  async function handleApplyCoupon() {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setAppliedCoupon(null);
      setCouponFeedback(null);
      return;
    }

    if (mode === "demo") {
      const def = DEMO_COUPONS[code];
      if (!def) {
        setAppliedCoupon(null);
        setCouponFeedback({ ok: false, msg: "Kod kupon tidak dijumpai. Cuba JIMAT5 atau RAYA10." });
        return;
      }
      if (totals.subtotalSen < def.minSen) {
        setAppliedCoupon(null);
        setCouponFeedback({
          ok: false,
          msg: `Belian minimum ${formatMyrFromSen(def.minSen)} diperlukan untuk ${code}.`,
        });
        return;
      }
      const disc =
        def.type === "percent"
          ? Math.round((totals.subtotalSen * def.value) / 100)
          : def.value;
      setAppliedCoupon({ code, discount_sen: Math.min(totals.subtotalSen, disc) });
      setCouponFeedback({ ok: true, msg: `Kupon sah! Diskaun ${formatMyrFromSen(disc)} digunakan.` });
      return;
    }

    try {
      const base = laravelIdentityApiBase();
      const res = await fetch(`${base}/api/public/stores/${encodeURIComponent(slug)}/coupons/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ code, subtotal_sen: totals.subtotalSen }),
      });
      const json = (await res.json()) as { valid?: boolean; code?: string; discount_sen?: number; message?: string };
      if (!res.ok || !json.valid || !json.code) {
        setAppliedCoupon(null);
        setCouponFeedback({ ok: false, msg: json.message || "Kod kupon tidak sah." });
        return;
      }
      const disc = json.discount_sen ?? 0;
      setAppliedCoupon({ code: json.code, discount_sen: disc });
      setCouponFeedback({ ok: true, msg: `Kupon sah! Diskaun ${formatMyrFromSen(disc)} digunakan.` });
    } catch {
      setCouponFeedback({ ok: false, msg: "Gagal menyemak kupon. Sila cuba semula." });
    }
  }

  async function handleCheckoutSubmit(e: FormEvent) {
    e.preventDefault();
    setCheckoutError(null);
    setSubmittingOrder(true);

    try {
      if (mode === "demo") {
        const orderNo = `GS-DEMO${Math.floor(10 + Math.random() * 89)}`;
        const isOnline = paymentMethod !== "whatsapp";
        const demoOrder: StorefrontOrder = {
          order_number: orderNo,
          tracking_token: `demo-${Date.now()}`,
          status: isOnline ? "pending_payment" : "processing",
          payment_method: paymentMethod,
          payment_status: isOnline ? "unpaid" : "unpaid",
          shipping_method: shippingMethod,
          shipping_courier: null,
          shipping_tracking_number: null,
          customer_name: buyerName.trim(),
          coupon_code: appliedCoupon?.code ?? null,
          subtotal_sen: totals.subtotalSen,
          discount_sen: totals.discountSen,
          shipping_sen: totals.shippingSen,
          total_sen: totals.totalSen,
          created_at: new Date().toISOString(),
          items: cart.map((it) => ({
            product_name: it.name,
            variant_label: it.variant_label,
            quantity: it.quantity,
            unit_price_sen: it.unit_price_sen,
            line_total_sen: it.unit_price_sen * it.quantity,
            image_url: it.image_url,
          })),
        };
        const waDigits = (store.whatsapp_number || "").replace(/\D+/g, "");
        const summaryLines = [
          `Pesanan Baharu #${orderNo} — ${store.store_name}`,
          `Nama: ${buyerName.trim()}`,
          `Telefon: ${buyerPhone.trim()}`,
          ...cart.map((it) => `- ${it.name}${it.variant_label ? ` (${it.variant_label})` : ""} × ${it.quantity} = ${formatMyrFromSen(it.unit_price_sen * it.quantity)}`),
          `Jumlah Besar: ${formatMyrFromSen(totals.totalSen)}`,
        ].join("\n");
        const waUrl = !isOnline && waDigits ? `https://wa.me/${waDigits}?text=${encodeURIComponent(summaryLines)}` : null;

        setCart([]);
        setAppliedCoupon(null);
        setCouponInput("");
        setCouponFeedback(null);
        checkoutDialogRef.current?.close();
        setActiveOrder(demoOrder);
        setActiveOrderWaUrl(waUrl);
        setCanRetryPayment(isOnline);
        orderDialogRef.current?.showModal();
        return;
      }

      const base = laravelIdentityApiBase();
      const res = await fetch(`${base}/api/public/stores/${encodeURIComponent(slug)}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          items: cart.map((it) => ({
            product_id: it.product_id,
            quantity: it.quantity,
            variant_label: it.variant_label,
          })),
          customer_name: buyerName.trim(),
          customer_phone: buyerPhone.trim(),
          customer_email: buyerEmail.trim() || null,
          shipping_method: shippingMethod,
          shipping_address: shippingMethod === "pickup" ? null : shippingAddress.trim(),
          payment_method: paymentMethod,
          coupon_code: appliedCoupon?.code ?? null,
        }),
      });
      const json = (await res.json()) as {
        order?: StorefrontOrder;
        whatsapp_url?: string | null;
        payment_url?: string | null;
        message?: string;
      };
      if (!res.ok || !json.order) {
        throw new Error(json.message || "Gagal menghantar pesanan. Sila semak maklumat anda.");
      }

      setCart([]);
      setAppliedCoupon(null);
      setCouponInput("");
      setCouponFeedback(null);
      checkoutDialogRef.current?.close();

      if (json.payment_url) {
        window.location.href = json.payment_url;
        return;
      }
      setActiveOrder(json.order);
      setActiveOrderWaUrl(json.whatsapp_url ?? null);
      setCanRetryPayment(Boolean(store.online_payment_enabled && store.payment_provider));
      orderDialogRef.current?.showModal();
    } catch (caught) {
      setCheckoutError(caught instanceof Error ? caught.message : "Ralat tidak dijangka berlaku.");
    } finally {
      setSubmittingOrder(false);
    }
  }

  async function handleLookupSubmit(e: FormEvent) {
    e.preventDefault();
    setLookupError(null);
    const no = lookupNo.trim().toUpperCase();
    const ph = lookupPhone.trim();

    if (mode === "demo") {
      if (no === "GS-DEMO01") {
        setActiveOrder(DEMO_SAMPLE_ORDER);
        setActiveOrderWaUrl(null);
        setCanRetryPayment(false);
        return;
      }
      setLookupError("Pesanan tidak dijumpai dalam mod demo. Cuba nombor GS-DEMO01.");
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
        order?: StorefrontOrder;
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
      showToast("Simulasi bayaran FPX berjaya!");
      return;
    }
    try {
      const base = laravelIdentityApiBase();
      const res = await fetch(
        `${base}/api/public/stores/${encodeURIComponent(slug)}/orders/${encodeURIComponent(activeOrder.tracking_token)}/retry-payment`,
        { method: "POST", headers: { Accept: "application/json" } },
      );
      const json = (await res.json()) as { payment_url?: string };
      if (json.payment_url) {
        window.location.href = json.payment_url;
      }
    } catch {
      showToast("Gagal memulakan pembayaran semula.");
    }
  }

  const activeDetailPrice = activeProduct
    ? resolveUnitPriceSen(activeProduct, selectedVariant)
    : 0;
  const activeDetailOut = activeProduct
    ? activeProduct.track_stock && (activeProduct.stock_qty == null || activeProduct.stock_qty <= 0)
    : false;
  const activeDetailMax = activeProduct
    ? activeProduct.track_stock
      ? Math.max(0, activeProduct.stock_qty ?? 0)
      : 99
    : 99;

  return (
    <div className="km-root" style={brandStyle}>
      {showPreviewBanner ? (
        <div className="km-preview-bar">
          <div className="km-preview-bar-inner">
            <span className="km-preview-chip">
              <ShoppingBag size={12} aria-hidden="true" />
              Pratonton Template #1: Kedai Moden (Kedai Runcit) · Pelan Pro Semi-Custom
            </span>
            <div className="km-preview-links">
              <span style={{ opacity: 0.85 }}>
                Kupon demo: <strong>JIMAT5</strong> · Semak Pesanan: <strong>GS-DEMO01</strong>
              </span>
              <a href="/pricing">Lihat Pelan Pro →</a>
            </div>
          </div>
        </div>
      ) : null}

      {/* SCREEN 01: HEADER */}
      <header className="km-header">
        <div className="km-container km-header-row">
          <button
            type="button"
            className="km-brand"
            onClick={() => {
              setCategorySlug("");
              setFeaturedOnly(false);
              setSearchQuery("");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <span className="km-brand-mark" aria-hidden="true">
              {store.store_logo_url ? (
                <img src={store.store_logo_url} alt={store.store_name} />
              ) : (
                (store.store_name || "K").slice(0, 1).toUpperCase()
              )}
            </span>
            <span className="km-brand-name">{store.store_name}</span>
          </button>

          <div className="km-search">
            <Search size={16} className="km-search-icon" aria-hidden="true" />
            <input
              type="search"
              className="km-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari produk…"
              aria-label="Cari produk"
            />
          </div>

          <div className="km-header-actions">
            <button
              type="button"
              className="km-btn-ghost"
              onClick={() => {
                setActiveOrder(null);
                setLookupError(null);
                orderDialogRef.current?.showModal();
              }}
            >
              <Package size={15} aria-hidden="true" />
              <span className="km-lbl">Semak Pesanan</span>
            </button>
            <button
              type="button"
              className="km-cart-btn"
              onClick={() => cartDialogRef.current?.showModal()}
              aria-label={`Buka troli (${totals.itemCount} item)`}
            >
              <ShoppingCart size={18} aria-hidden="true" />
              {totals.itemCount > 0 ? (
                <span className="km-badge-count">{totals.itemCount}</span>
              ) : null}
            </button>
          </div>
        </div>

        <div className="km-search-mobile">
          <div style={{ position: "relative" }}>
            <Search size={16} className="km-search-icon" aria-hidden="true" />
            <input
              type="search"
              className="km-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari produk…"
              aria-label="Cari produk"
            />
          </div>
        </div>

        <nav className="km-subnav" aria-label="Menu kedai">
          <div className="km-container km-subnav-row">
            <a href="#km-top" className="km-subnav-link">Utama</a>
            <a
              href="#km-katalog"
              className="km-subnav-link"
              onClick={() => {
                setCategorySlug("");
                setFeaturedOnly(false);
              }}
            >
              Semua Produk
            </a>
            <a
              href="#km-katalog"
              className="km-subnav-link"
              onClick={() => {
                setCategorySlug("");
                setFeaturedOnly(true);
              }}
            >
              Produk Pilihan
            </a>
            <button
              type="button"
              className="km-subnav-link"
              onClick={() => {
                setActiveOrder(null);
                setLookupError(null);
                orderDialogRef.current?.showModal();
              }}
            >
              Semak Pesanan
            </button>
            <a href="#km-footer" className="km-subnav-link">Hubungi Kami</a>
          </div>
        </nav>
      </header>

      <main className="km-container" id="km-top">
        {/* HERO SECTION */}
        <section className="km-hero">
          <div className="km-hero-copy">
            <h1>{store.hero_title || "Barangan Runcit Segar, Terus ke Dapur Anda"}</h1>
            <p>{store.hero_subtitle || "Keperluan dapur dan barangan harian berkualiti untuk seisi keluarga."}</p>
            <div>
              <a href="#km-katalog" className="km-btn-primary">
                Lihat Produk →
              </a>
            </div>
          </div>
          <div className="km-hero-media">
            {store.hero_image_url ? (
              <img src={store.hero_image_url} alt={store.hero_title || store.store_name} />
            ) : (
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  display: "grid",
                  placeItems: "center",
                  color: "var(--km-primary)",
                  fontWeight: 700,
                }}
              >
                {store.store_name}
              </div>
            )}
          </div>
        </section>

        {/* TRUST INFO BAR */}
        <section className="km-trust" aria-label="Kelebihan kedai">
          <div className="km-trust-item">
            <Truck size={18} className="km-trust-ico" aria-hidden="true" />
            <span>Penghantaran Seluruh Malaysia</span>
          </div>
          <div className="km-trust-item">
            <ShieldCheck size={18} className="km-trust-ico" aria-hidden="true" />
            <span>Bayaran FPX Selamat</span>
          </div>
          <div className="km-trust-item">
            <MessageCircle size={18} className="km-trust-ico" aria-hidden="true" />
            <span>Sokongan WhatsApp</span>
          </div>
        </section>

        {/* CATEGORY PILLS & SORT */}
        <section id="km-katalog">
          <div className="km-controls">
            <div className="km-pills" role="tablist" aria-label="Kategori produk">
              <button
                type="button"
                role="tab"
                aria-selected={!categorySlug && !featuredOnly}
                className={`km-pill${!categorySlug && !featuredOnly ? " active" : ""}`}
                onClick={() => {
                  setCategorySlug("");
                  setFeaturedOnly(false);
                }}
              >
                Semua
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={featuredOnly}
                className={`km-pill${featuredOnly ? " active" : ""}`}
                onClick={() => {
                  setCategorySlug("");
                  setFeaturedOnly(true);
                }}
              >
                <Star size={13} aria-hidden="true" />
                Produk Pilihan
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={categorySlug === cat.slug && !featuredOnly}
                  className={`km-pill${categorySlug === cat.slug && !featuredOnly ? " active" : ""}`}
                  onClick={() => {
                    setCategorySlug(cat.slug);
                    setFeaturedOnly(false);
                  }}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="km-sort">
              <label htmlFor="km-sort-select">Susun:</label>
              <select
                id="km-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="featured">Pilihan</option>
                <option value="newest">Terkini</option>
                <option value="price_asc">Harga Rendah ke Tinggi</option>
                <option value="price_desc">Harga Tinggi ke Rendah</option>
              </select>
            </div>
          </div>

          {/* PRODUCT GRID: 4 desktop / 3 tablet / 2 mobile */}
          {filteredProducts.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "48px 16px",
                color: "var(--km-text-secondary)",
              }}
            >
              Tiada produk sepadan ditemui.
            </div>
          ) : (
            <div className="km-grid">
              {filteredProducts.map((p) => {
                const disc = calculateDiscountPercent(p.price_sen, p.compare_at_price_sen);
                const out = p.track_stock && (p.stock_qty == null || p.stock_qty <= 0);
                return (
                  <article key={p.id} className="km-card">
                    <button
                      type="button"
                      className="km-card-media"
                      onClick={() => openProductDetail(p)}
                      aria-label={`Lihat ${p.name}`}
                    >
                      {p.image_url ? (
                        <img src={p.image_url} alt={p.name} loading="lazy" />
                      ) : (
                        <div
                          style={{
                            width: "100%",
                            height: "100%",
                            display: "grid",
                            placeItems: "center",
                            color: "var(--km-muted)",
                            fontSize: 12,
                          }}
                        >
                          Tiada Gambar
                        </div>
                      )}
                      {disc > 0 ? <span className="km-disc-badge">-{disc}%</span> : null}
                      {out ? <span className="km-stock-badge">Habis Stok</span> : null}
                    </button>

                    <div className="km-card-body">
                      <button
                        type="button"
                        className="km-card-title"
                        onClick={() => openProductDetail(p)}
                      >
                        {p.name}
                      </button>

                      <div className="km-card-foot">
                        <div className="km-price-wrap">
                          {disc > 0 && p.compare_at_price_sen ? (
                            <span className="km-price-old">
                              {formatMyrFromSen(p.compare_at_price_sen)}
                            </span>
                          ) : null}
                          <span className={`km-price-now${disc > 0 ? " promo" : ""}`}>
                            {formatMyrFromSen(p.price_sen)}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="km-add-btn"
                          disabled={out}
                          onClick={() => {
                            if (Array.isArray(p.variants) && p.variants.length > 0) {
                              openProductDetail(p);
                            } else {
                              addItemToCart(p, null, 1);
                            }
                          }}
                        >
                          {out ? "Habis Stok" : "+ Troli"}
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

      {/* FOOTER */}
      <footer className="km-footer" id="km-footer">
        <div className="km-container km-footer-grid">
          <div>
            <h3>{store.store_name}</h3>
            <p>{store.hero_subtitle || "Keperluan dapur dan barangan harian berkualiti untuk seisi keluarga."}</p>
          </div>
          <div>
            <h3>Waktu Operasi</h3>
            <p>{store.operating_hours || "Isnin – Sabtu, 9.00 pagi – 6.00 petang"}</p>
          </div>
          <div>
            <h3>Bantuan &amp; Sokongan</h3>
            {waSupportUrl ? (
              <a href={waSupportUrl} target="_blank" rel="noreferrer" className="km-wa-pill">
                <MessageCircle size={14} aria-hidden="true" />
                WhatsApp Bantuan
              </a>
            ) : (
              <p>Hubungi kami melalui pesanan anda.</p>
            )}
          </div>
          <div>
            <h3>Pautan Pantas</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <button
                type="button"
                onClick={() => {
                  setActiveOrder(null);
                  setLookupError(null);
                  orderDialogRef.current?.showModal();
                }}
              >
                Semak Pesanan
              </button>
              <a href="#km-katalog">Semua Produk</a>
              <p style={{ fontSize: 11, marginTop: 6 }}>
                Polisi penghantaran dan pemulangan tertakluk kepada terma kedai.
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* MOBILE STICKY BOTTOM CART */}
      {totals.itemCount > 0 ? (
        <button
          type="button"
          className="km-sticky-cart"
          onClick={() => cartDialogRef.current?.showModal()}
        >
          <span>
            {totals.itemCount} item · {formatMyrFromSen(totals.subtotalSen)}
          </span>
          <span>Lihat Troli →</span>
        </button>
      ) : null}

      {/* SCREEN 02: PRODUCT DETAIL DIALOG */}
      <dialog
        ref={productDialogRef}
        className="km-dialog km-dialog-product"
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby="km-pd-heading"
      >
        <div className="km-dlg-head">
          <strong style={{ fontSize: 14 }}>Butiran Produk</strong>
          <button
            type="button"
            className="km-dlg-close"
            onClick={() => productDialogRef.current?.close()}
            aria-label="Tutup"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        {activeProduct ? (
          <div
            className="km-dlg-body"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: 20,
            }}
          >
            <div
              style={{
                aspectRatio: "1 / 1",
                borderRadius: 14,
                overflow: "hidden",
                background: "var(--km-surface)",
              }}
            >
              {activeProduct.image_url ? (
                <img
                  src={activeProduct.image_url}
                  alt={activeProduct.name}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : null}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <h1 id="km-pd-heading" style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>
                {activeProduct.name}
              </h1>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                <span className="km-price-now" style={{ fontSize: 24 }}>
                  {formatMyrFromSen(activeDetailPrice)}
                </span>
                {activeProduct.compare_at_price_sen &&
                activeProduct.compare_at_price_sen > activeDetailPrice ? (
                  <span className="km-price-old" style={{ fontSize: 14 }}>
                    {formatMyrFromSen(activeProduct.compare_at_price_sen)}
                  </span>
                ) : null}
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: 12,
                  fontWeight: 700,
                  color: activeDetailOut ? "var(--km-danger)" : "var(--km-success)",
                }}
              >
                {activeDetailOut
                  ? "Habis Stok"
                  : activeProduct.track_stock
                    ? `Stok tersedia: ${activeDetailMax}`
                    : "Stok tersedia"}
              </p>

              {Array.isArray(activeProduct.variants) && activeProduct.variants.length > 0 ? (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700 }}>Pilih Varian:</div>
                  <div className="km-var-pills">
                    {activeProduct.variants.map((v) => (
                      <button
                        key={v.label}
                        type="button"
                        className={`km-var-pill${selectedVariant === v.label ? " active" : ""}`}
                        onClick={() => setSelectedVariant(v.label)}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Kuantiti</div>
                <div className="km-qty">
                  <button
                    type="button"
                    onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                    aria-label="Kurangkan kuantiti"
                  >
                    −
                  </button>
                  <span>{detailQty}</span>
                  <button
                    type="button"
                    onClick={() => setDetailQty((q) => Math.min(activeDetailMax, q + 1))}
                    aria-label="Tambah kuantiti"
                  >
                    +
                  </button>
                </div>
              </div>

              {activeProduct.description ? (
                <p
                  style={{
                    margin: 0,
                    fontSize: 13,
                    lineHeight: 1.6,
                    color: "var(--km-text-secondary)",
                  }}
                >
                  {activeProduct.description}
                </p>
              ) : null}

              <button
                type="button"
                className="km-btn-primary"
                disabled={activeDetailOut}
                onClick={() => {
                  addItemToCart(activeProduct, selectedVariant, detailQty);
                  productDialogRef.current?.close();
                }}
              >
                {activeDetailOut
                  ? "Habis Stok"
                  : `Tambah ke Troli — ${formatMyrFromSen(activeDetailPrice * detailQty)}`}
              </button>

              {(() => {
                const url = buildWhatsAppProductInquiryUrl(
                  store.whatsapp_number,
                  store.store_name,
                  activeProduct.name,
                  selectedVariant,
                );
                return url ? (
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="km-btn-ghost"
                    style={{ textDecoration: "none" }}
                  >
                    <MessageCircle size={15} aria-hidden="true" />
                    Tanya di WhatsApp
                  </a>
                ) : null;
              })()}
            </div>
          </div>
        ) : null}
      </dialog>

      {/* SCREEN 03: CART DRAWER */}
      <dialog
        ref={cartDialogRef}
        className="km-dialog km-dialog-drawer"
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby="km-cart-heading"
      >
        <div className="km-dlg-head">
          <h2 id="km-cart-heading" style={{ fontSize: 17, fontWeight: 800, margin: 0 }}>
            Troli Anda
          </h2>
          <button
            type="button"
            className="km-dlg-close"
            onClick={() => cartDialogRef.current?.close()}
            aria-label="Tutup troli"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="km-dlg-body" style={{ flex: 1, overflow: "auto" }}>
          {cart.length === 0 ? (
            <div style={{ textAlign: "center", padding: "48px 16px" }}>
              <ShoppingCart
                size={36}
                style={{ color: "var(--km-muted)", marginBottom: 10 }}
                aria-hidden="true"
              />
              <p style={{ fontWeight: 700, fontSize: 16, margin: "0 0 6px" }}>
                Troli Anda Kosong
              </p>
              <p style={{ fontSize: 13, color: "var(--km-text-secondary)", margin: "0 0 16px" }}>
                Pilih produk kegemaran anda untuk mula membeli.
              </p>
              <a
                href="#km-katalog"
                className="km-btn-primary"
                onClick={() => cartDialogRef.current?.close()}
              >
                Lihat Produk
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
                    border: "1px solid var(--km-border)",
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
                      background: "var(--km-surface)",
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
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{it.name}</div>
                    {it.variant_label ? (
                      <div style={{ fontSize: 11, color: "var(--km-text-secondary)" }}>
                        Varian: {it.variant_label}
                      </div>
                    ) : null}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginTop: 8,
                      }}
                    >
                      <div className="km-qty" style={{ height: 28 }}>
                        <button type="button" onClick={() => updateCartQty(idx, -1)}>
                          −
                        </button>
                        <span>{it.quantity}</span>
                        <button type="button" onClick={() => updateCartQty(idx, 1)}>
                          +
                        </button>
                      </div>
                      <strong style={{ fontSize: 13, color: "var(--km-primary)" }}>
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
                      color: "var(--km-muted)",
                      cursor: "pointer",
                      alignSelf: "flex-start",
                    }}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              ))}

              <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Kod kupon (cth. JIMAT5)"
                  className="km-input"
                  style={{ textTransform: "uppercase", height: 40 }}
                />
                <button
                  type="button"
                  className="km-btn-primary"
                  style={{ height: 40, padding: "0 18px", fontSize: 13 }}
                  onClick={() => void handleApplyCoupon()}
                >
                  Guna
                </button>
              </div>
              {couponFeedback ? (
                <div className={`km-alert ${couponFeedback.ok ? "ok" : "err"}`} style={{ margin: 0 }}>
                  {couponFeedback.msg}
                </div>
              ) : null}

              <div className="km-summary-box">
                <div className="km-row">
                  <span>Subtotal</span>
                  <span>{formatMyrFromSen(totals.subtotalSen)}</span>
                </div>
                {totals.discountSen > 0 && appliedCoupon ? (
                  <div className="km-row" style={{ color: "var(--km-success)" }}>
                    <span>Diskaun Kupon ({appliedCoupon.code})</span>
                    <span>−{formatMyrFromSen(totals.discountSen)}</span>
                  </div>
                ) : null}
                <div className="km-row total">
                  <span>Jumlah Besar</span>
                  <span>{formatMyrFromSen(Math.max(0, totals.subtotalSen - totals.discountSen))}</span>
                </div>
              </div>

              <button
                type="button"
                className="km-btn-primary"
                style={{ width: "100%", height: 46 }}
                onClick={() => {
                  cartDialogRef.current?.close();
                  setCheckoutError(null);
                  checkoutDialogRef.current?.showModal();
                }}
              >
                Teruskan ke Pembayaran →
              </button>
            </div>
          )}
        </div>
      </dialog>

      {/* SCREEN 04: GUEST CHECKOUT */}
      <dialog
        ref={checkoutDialogRef}
        className="km-dialog km-dialog-checkout"
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby="km-co-heading"
      >
        <div className="km-dlg-head">
          <h2 id="km-co-heading" style={{ fontSize: 17, fontWeight: 800, margin: 0 }}>
            Pembayaran (Tanpa Daftar Akaun)
          </h2>
          <button
            type="button"
            className="km-dlg-close"
            onClick={() => checkoutDialogRef.current?.close()}
            aria-label="Tutup pembayaran"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="km-dlg-body">
          {checkoutError ? <div className="km-alert err">{checkoutError}</div> : null}
          <form onSubmit={(e) => void handleCheckoutSubmit(e)} className="km-checkout-grid">
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 800, margin: "0 0 10px" }}>
                1. Maklumat Pembeli
              </h3>
              <div className="km-field">
                <label htmlFor="km-buyer-name">Nama penuh *</label>
                <input
                  id="km-buyer-name"
                  className="km-input"
                  required
                  autoComplete="name"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div className="km-field">
                  <label htmlFor="km-buyer-phone">No. WhatsApp *</label>
                  <input
                    id="km-buyer-phone"
                    type="tel"
                    className="km-input"
                    required
                    autoComplete="tel"
                    placeholder="+60123456789"
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                  />
                </div>
                <div className="km-field">
                  <label htmlFor="km-buyer-email">E-mel (pilihan)</label>
                  <input
                    id="km-buyer-email"
                    type="email"
                    className="km-input"
                    autoComplete="email"
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                  />
                </div>
              </div>

              <h3 style={{ fontSize: 15, fontWeight: 800, margin: "14px 0 10px" }}>
                2. Pilihan Penghantaran
              </h3>
              <label className={`km-radio-card${shippingMethod === "west_my" ? " selected" : ""}`}>
                <input
                  type="radio"
                  name="km_sm"
                  checked={shippingMethod === "west_my"}
                  onChange={() => setShippingMethod("west_my")}
                />
                <div style={{ flex: 1 }}>
                  <strong>Pos Semenanjung</strong>
                </div>
                <span>
                  {totals.freeQualified ? "Percuma" : formatMyrFromSen(store.shipping.west_my_sen)}
                </span>
              </label>

              <label className={`km-radio-card${shippingMethod === "east_my" ? " selected" : ""}`}>
                <input
                  type="radio"
                  name="km_sm"
                  checked={shippingMethod === "east_my"}
                  onChange={() => setShippingMethod("east_my")}
                />
                <div style={{ flex: 1 }}>
                  <strong>Pos Sabah / Sarawak</strong>
                </div>
                <span>
                  {totals.freeQualified ? "Percuma" : formatMyrFromSen(store.shipping.east_my_sen)}
                </span>
              </label>

              {store.shipping.cod_enabled ? (
                <label className={`km-radio-card${shippingMethod === "cod" ? " selected" : ""}`}>
                  <input
                    type="radio"
                    name="km_sm"
                    checked={shippingMethod === "cod"}
                    onChange={() => setShippingMethod("cod")}
                  />
                  <div style={{ flex: 1 }}>
                    <strong>COD (Bayar semasa terima)</strong>
                  </div>
                  <span>
                    {store.shipping.cod_fee_sen > 0
                      ? formatMyrFromSen(store.shipping.cod_fee_sen)
                      : "Percuma"}
                  </span>
                </label>
              ) : null}

              {store.shipping.pickup_enabled ? (
                <label className={`km-radio-card${shippingMethod === "pickup" ? " selected" : ""}`}>
                  <input
                    type="radio"
                    name="km_sm"
                    checked={shippingMethod === "pickup"}
                    onChange={() => setShippingMethod("pickup")}
                  />
                  <div style={{ flex: 1 }}>
                    <strong>Ambil Sendiri (di kedai)</strong>
                  </div>
                  <span>Percuma</span>
                </label>
              ) : null}

              {shippingMethod === "pickup" ? (
                <div className="km-alert ok">
                  <strong>Lokasi Pengambilan:</strong>{" "}
                  {store.shipping.pickup_address || "Akan dikongsi melalui WhatsApp selepas pengesahan."}
                </div>
              ) : (
                <div className="km-field">
                  <label htmlFor="km-shipping-address">Alamat Penghantaran *</label>
                  <textarea
                    id="km-shipping-address"
                    className="km-textarea"
                    rows={3}
                    required
                    autoComplete="street-address"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                  />
                </div>
              )}

              {store.shipping.free_shipping_min_sen ? (
                <div className={`km-alert ${totals.freeQualified ? "ok" : "warn"}`}>
                  {totals.freeQualified
                    ? "Tahniah! Anda layak menerima penghantaran percuma."
                    : `Penghantaran percuma untuk pembelian ${formatMyrFromSen(store.shipping.free_shipping_min_sen)} dan ke atas.`}
                </div>
              ) : null}

              <h3 style={{ fontSize: 15, fontWeight: 800, margin: "14px 0 10px" }}>
                3. Kaedah Pembayaran
              </h3>
              {store.online_payment_enabled && store.payment_provider ? (
                <label
                  className={`km-radio-card${paymentMethod === store.payment_provider ? " selected" : ""}`}
                >
                  <input
                    type="radio"
                    name="km_pm"
                    checked={paymentMethod === store.payment_provider}
                    onChange={() => setPaymentMethod(store.payment_provider!)}
                  />
                  <div>
                    <strong>Bayar Online (FPX / Kad)</strong>
                    <div style={{ fontSize: 12, color: "var(--km-text-secondary)" }}>
                      Perbankan internet selamat melalui{" "}
                      {store.payment_provider === "billplz" ? "Billplz" : "ToyyibPay"}.
                    </div>
                  </div>
                </label>
              ) : null}

              {store.whatsapp_order_enabled ? (
                <label className={`km-radio-card${paymentMethod === "whatsapp" ? " selected" : ""}`}>
                  <input
                    type="radio"
                    name="km_pm"
                    checked={paymentMethod === "whatsapp"}
                    onChange={() => setPaymentMethod("whatsapp")}
                  />
                  <div>
                    <strong>Tempah via WhatsApp</strong>
                    <div style={{ fontSize: 12, color: "var(--km-text-secondary)" }}>
                      Hantar ringkasan pesanan anda melalui WhatsApp untuk pengesahan.
                    </div>
                  </div>
                </label>
              ) : null}
            </div>

            <div className="km-summary-box" style={{ alignSelf: "start" }}>
              <h3 style={{ fontSize: 15, fontWeight: 800, margin: "0 0 10px" }}>
                Ringkasan Pesanan
              </h3>
              {cart.map((it) => (
                <div key={it.key} className="km-row">
                  <span>
                    {it.name} × {it.quantity}
                  </span>
                  <strong>{formatMyrFromSen(it.unit_price_sen * it.quantity)}</strong>
                </div>
              ))}
              <hr
                style={{
                  border: 0,
                  borderTop: "1px solid var(--km-border)",
                  margin: "10px 0",
                }}
              />
              <div className="km-row">
                <span>Subtotal</span>
                <span>{formatMyrFromSen(totals.subtotalSen)}</span>
              </div>
              {totals.discountSen > 0 && appliedCoupon ? (
                <div className="km-row" style={{ color: "var(--km-success)" }}>
                  <span>Diskaun ({appliedCoupon.code})</span>
                  <span>−{formatMyrFromSen(totals.discountSen)}</span>
                </div>
              ) : null}
              <div className="km-row">
                <span>Kos Penghantaran</span>
                <span>{totals.shippingSen === 0 ? "Percuma" : formatMyrFromSen(totals.shippingSen)}</span>
              </div>
              <div className="km-row total">
                <span>Jumlah Besar</span>
                <span>{formatMyrFromSen(totals.totalSen)}</span>
              </div>
              <button
                type="submit"
                className="km-btn-primary"
                style={{ width: "100%", height: 46, marginTop: 10 }}
                disabled={submittingOrder || cart.length === 0}
              >
                {submittingOrder ? "Memproses…" : "Buat Pesanan Sekarang →"}
              </button>
            </div>
          </form>
        </div>
      </dialog>

      {/* SCREEN 05: ORDER STATUS / RECEIPT & SEMAK PESANAN */}
      <dialog
        ref={orderDialogRef}
        className="km-dialog km-dialog-generic"
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby="km-order-heading"
      >
        <div className="km-dlg-head">
          <h2 id="km-order-heading" style={{ fontSize: 17, fontWeight: 800, margin: 0 }}>
            {activeOrder ? `Status Pesanan · ${activeOrder.order_number}` : "Semak Pesanan"}
          </h2>
          <button
            type="button"
            className="km-dlg-close"
            onClick={() => orderDialogRef.current?.close()}
            aria-label="Tutup"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="km-dlg-body">
          {!activeOrder ? (
            <form onSubmit={(e) => void handleLookupSubmit(e)}>
              {lookupError ? <div className="km-alert err">{lookupError}</div> : null}
              <p style={{ fontSize: 13, color: "var(--km-text-secondary)", marginTop: 0 }}>
                Semak status pesanan anda menggunakan nombor pesanan dan nombor WhatsApp tanpa perlu log masuk.
              </p>
              <div className="km-field">
                <label htmlFor="km-lk-order-no">Nombor Pesanan</label>
                <input
                  id="km-lk-order-no"
                  className="km-input"
                  required
                  value={lookupNo}
                  onChange={(e) => setLookupNo(e.target.value)}
                  placeholder="cth. GS-DEMO01"
                />
              </div>
              <div className="km-field">
                <label htmlFor="km-lk-phone">Nombor WhatsApp</label>
                <input
                  id="km-lk-phone"
                  type="tel"
                  className="km-input"
                  required
                  value={lookupPhone}
                  onChange={(e) => setLookupPhone(e.target.value)}
                  placeholder="+60123456789"
                />
              </div>
              <button type="submit" className="km-btn-primary" style={{ width: "100%" }}>
                Semak Status Pesanan
              </button>
            </form>
          ) : (
            <div>
              {activeOrder.payment_status !== "paid" ? (
                <div className="km-alert warn">
                  <strong>Pembayaran belum berjaya atau belum disahkan.</strong>
                  {canRetryPayment ? (
                    <div style={{ marginTop: 8 }}>
                      <button
                        type="button"
                        className="km-btn-primary"
                        style={{ height: 36, fontSize: 12 }}
                        onClick={() => void handleRetryPayment()}
                      >
                        Cuba Bayar Semula (FPX)
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="km-alert ok">
                  <strong>Bayaran Berjaya!</strong> Pesanan anda telah disahkan.
                </div>
              )}

              <div className="km-steps">
                {ORDER_STEPS.map((label, idx) => {
                  const curr = ORDER_STATUS_STEP_INDEX[activeOrder.status] ?? 0;
                  const done = idx < curr;
                  const isCurr = idx === curr;
                  return (
                    <div
                      key={label}
                      className={`km-step${done ? " done" : isCurr ? " curr" : ""}`}
                    >
                      <div className="km-step-dot">
                        {done ? <Check size={12} aria-hidden="true" /> : idx + 1}
                      </div>
                      {label}
                    </div>
                  );
                })}
              </div>

              {activeOrder.shipping_tracking_number ? (
                <div className="km-summary-box" style={{ marginBottom: 12 }}>
                  <div className="km-row">
                    <span>Kurier</span>
                    <strong>{activeOrder.shipping_courier || "-"}</strong>
                  </div>
                  <div className="km-row">
                    <span>Nombor Tracking</span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <strong style={{ fontFamily: "monospace" }}>
                        {activeOrder.shipping_tracking_number}
                      </strong>
                      <button
                        type="button"
                        className="km-btn-ghost"
                        style={{ height: 26, padding: "0 8px", fontSize: 11 }}
                        onClick={() => {
                          void navigator.clipboard?.writeText(activeOrder.shipping_tracking_number || "");
                          showToast("Nombor tracking disalin.");
                        }}
                      >
                        <Copy size={12} aria-hidden="true" />
                        Salin
                      </button>
                    </span>
                  </div>
                </div>
              ) : null}

              <div className="km-summary-box">
                {activeOrder.items.map((it, i) => (
                  <div key={`${it.product_name}-${i}`} className="km-row">
                    <span>
                      {it.product_name}
                      {it.variant_label ? ` (${it.variant_label})` : ""} × {it.quantity}
                    </span>
                    <strong>{formatMyrFromSen(it.line_total_sen)}</strong>
                  </div>
                ))}
                <div className="km-row total">
                  <span>Jumlah</span>
                  <span>{formatMyrFromSen(activeOrder.total_sen)}</span>
                </div>
              </div>

              {activeOrderWaUrl ? (
                <a
                  href={activeOrderWaUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="km-btn-primary"
                  style={{ width: "100%", marginTop: 12 }}
                >
                  <MessageCircle size={15} aria-hidden="true" />
                  Hantar Pesanan ke WhatsApp →
                </a>
              ) : null}
            </div>
          )}
        </div>
      </dialog>

      {toastMsg ? (
        <div className="km-toast" role="status" aria-live="polite">
          {toastMsg}
        </div>
      ) : null}
    </div>
  );
}
