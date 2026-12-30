import { useEffect, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  CreditCard,
  Download,
  Lock,
  Package,
  Plus,
  Settings2,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
  Truck,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Alert } from "../../components/ui/Alert.tsx";
import { useBackendProjectList } from "../../hooks/useBackendProjectList.ts";
import {
  createCommerceCategory,
  createCommerceCoupon,
  createCommerceProduct,
  deleteCommerceCategory,
  deleteCommerceCoupon,
  deleteCommerceProduct,
  downloadCustomersCsv,
  fetchCommerceCategories,
  fetchCommerceCoupons,
  fetchCommerceCustomers,
  fetchCommerceOrders,
  fetchCommerceProducts,
  fetchCommerceStatus,
  fetchCommerceStore,
  formatMyrFromSen,
  parseMyrToSen,
  toggleCommerceCoupon,
  updateCommerceOrder,
  updateCommerceProduct,
  updateCommerceStore,
  type CommerceCategory,
  type CommerceCoupon,
  type CommerceCustomer,
  type CommerceOrder,
  type CommerceProduct,
  type CommerceStatusResponse,
  type CommerceStore,
} from "../../lib/commerceApi.ts";
import { cx } from "../../lib/cx.ts";
import { getActiveProjectId } from "../../lib/projectSession.ts";
import { StudioShell } from "./Shell.tsx";

type TabId = "orders" | "products" | "coupons" | "customers" | "settings";

const ORDER_STATUS_LABEL: Record<CommerceOrder["status"], string> = {
  pending_payment: "Menunggu Bayaran",
  paid: "Dibayar",
  processing: "Diproses",
  shipped: "Dihantar",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export function CommercePage() {
  const { state: projectsState } = useBackendProjectList();
  const projects = projectsState.kind === "ready" ? projectsState.result.data : [];
  const [selectedProjectId, setSelectedProjectId] = useState<string>(() => getActiveProjectId() ?? "");

  const [status, setStatus] = useState<CommerceStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>("orders");

  const [store, setStore] = useState<CommerceStore | null>(null);
  const [categories, setCategories] = useState<CommerceCategory[]>([]);
  const [products, setProducts] = useState<CommerceProduct[]>([]);
  const [coupons, setCoupons] = useState<CommerceCoupon[]>([]);
  const [orders, setOrders] = useState<CommerceOrder[]>([]);
  const [customers, setCustomers] = useState<CommerceCustomer[]>([]);

  // Form states
  const [newCategoryName, setNewCategoryName] = useState("");
  const [productName, setProductName] = useState("");
  const [productPrice, setProductPrice] = useState("");
  const [productComparePrice, setProductComparePrice] = useState("");
  const [productCategoryId, setProductCategoryId] = useState("");
  const [productImageUrl, setProductImageUrl] = useState("");
  const [productSku, setProductSku] = useState("");
  const [productDesc, setProductDesc] = useState("");
  const [productTrackStock, setProductTrackStock] = useState(false);
  const [productStockQty, setProductStockQty] = useState("10");

  const [couponCode, setCouponCode] = useState("");
  const [couponType, setCouponType] = useState<"percent" | "fixed_sen">("percent");
  const [couponValue, setCouponValue] = useState("10");
  const [couponMinRm, setCouponMinRm] = useState("0");

  const [storeForm, setStoreForm] = useState({
    store_name: "",
    whatsapp_number: "",
    whatsapp_order_enabled: true,
    online_payment_enabled: false,
    payment_provider: "toyyibpay" as "toyyibpay" | "billplz",
    payment_sandbox: true,
    user_secret_key: "",
    category_code: "",
    api_key: "",
    collection_id: "",
    x_signature_key: "",
    shipping_west_rm: "8.00",
    shipping_east_rm: "15.00",
    free_shipping_min_rm: "",
    cod_enabled: false,
    pickup_enabled: true,
    pickup_address: "",
    meta_pixel_id: "",
    tiktok_pixel_id: "",
    ga4_measurement_id: "",
  });

  useEffect(() => {
    if (!selectedProjectId && projects.length > 0 && projects[0]) {
      setSelectedProjectId(projects[0].project_id);
    }
  }, [projects, selectedProjectId]);

  async function loadAll(projectId: string) {
    setLoading(true);
    setError(null);
    try {
      const st = await fetchCommerceStatus(projectId || null);
      setStatus(st);
      if (!st.allowed || !projectId) return;

      const [storeRes, catRes, prodRes, coupRes, ordRes, custRes] = await Promise.all([
        fetchCommerceStore(projectId),
        fetchCommerceCategories(projectId),
        fetchCommerceProducts(projectId),
        fetchCommerceCoupons(projectId),
        fetchCommerceOrders(projectId),
        fetchCommerceCustomers(projectId),
      ]);
      setStore(storeRes);
      setCategories(catRes.data);
      setProducts(prodRes.data);
      setCoupons(coupRes.data);
      setOrders(ordRes.data);
      setCustomers(custRes.data);
      setStoreForm({
        store_name: storeRes.store_name,
        whatsapp_number: storeRes.whatsapp_number ?? "",
        whatsapp_order_enabled: storeRes.whatsapp_order_enabled,
        online_payment_enabled: storeRes.online_payment_enabled,
        payment_provider: storeRes.payment_provider ?? "toyyibpay",
        payment_sandbox: storeRes.payment_sandbox,
        user_secret_key: "",
        category_code: "",
        api_key: "",
        collection_id: "",
        x_signature_key: "",
        shipping_west_rm: (storeRes.shipping_west_my_sen / 100).toFixed(2),
        shipping_east_rm: (storeRes.shipping_east_my_sen / 100).toFixed(2),
        free_shipping_min_rm:
          storeRes.free_shipping_min_sen != null
            ? (storeRes.free_shipping_min_sen / 100).toFixed(2)
            : "",
        cod_enabled: storeRes.cod_enabled,
        pickup_enabled: storeRes.pickup_enabled,
        pickup_address: storeRes.pickup_address ?? "",
        meta_pixel_id: storeRes.meta_pixel_id ?? "",
        tiktok_pixel_id: storeRes.tiktok_pixel_id ?? "",
        ga4_measurement_id: storeRes.ga4_measurement_id ?? "",
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuatkan modul kedai.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll(selectedProjectId);
  }, [selectedProjectId]);

  async function handleAddCategory(e: FormEvent) {
    e.preventDefault();
    if (!newCategoryName.trim() || !selectedProjectId) return;
    try {
      await createCommerceCategory(selectedProjectId, newCategoryName.trim());
      setNewCategoryName("");
      setNotice("Kategori berjaya ditambah.");
      await loadAll(selectedProjectId);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menambah kategori.");
    }
  }

  async function handleAddProduct(e: FormEvent) {
    e.preventDefault();
    if (!productName.trim() || !selectedProjectId) return;
    try {
      await createCommerceProduct(selectedProjectId, {
        name: productName.trim(),
        price_sen: parseMyrToSen(productPrice),
        compare_at_price_sen: productComparePrice.trim() ? parseMyrToSen(productComparePrice) : null,
        category_id: productCategoryId || null,
        image_url: productImageUrl.trim() || null,
        sku: productSku.trim() || null,
        description: productDesc.trim() || null,
        track_stock: productTrackStock,
        stock_qty: productTrackStock ? Math.max(0, Number(productStockQty) || 0) : null,
      });
      setProductName("");
      setProductPrice("");
      setProductComparePrice("");
      setProductSku("");
      setProductDesc("");
      setProductImageUrl("");
      setNotice("Produk berjaya ditambah ke katalog.");
      await loadAll(selectedProjectId);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menambah produk.");
    }
  }

  async function handleAddCoupon(e: FormEvent) {
    e.preventDefault();
    if (!couponCode.trim() || !selectedProjectId) return;
    try {
      await createCommerceCoupon(selectedProjectId, {
        code: couponCode.trim().toUpperCase(),
        discount_type: couponType,
        discount_value:
          couponType === "percent" ? Math.max(1, Number(couponValue) || 1) : parseMyrToSen(couponValue),
        min_order_sen: parseMyrToSen(couponMinRm),
      });
      setCouponCode("");
      setNotice("Kupon berjaya dicipta.");
      await loadAll(selectedProjectId);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal mencipta kupon.");
    }
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    if (!selectedProjectId) return;
    try {
      const credentials: Record<string, string> = {};
      if (storeForm.user_secret_key.trim()) credentials.user_secret_key = storeForm.user_secret_key.trim();
      if (storeForm.category_code.trim()) credentials.category_code = storeForm.category_code.trim();
      if (storeForm.api_key.trim()) credentials.api_key = storeForm.api_key.trim();
      if (storeForm.collection_id.trim()) credentials.collection_id = storeForm.collection_id.trim();
      if (storeForm.x_signature_key.trim()) credentials.x_signature_key = storeForm.x_signature_key.trim();

      await updateCommerceStore(selectedProjectId, {
        store_name: storeForm.store_name.trim(),
        whatsapp_number: storeForm.whatsapp_number.trim() || null,
        whatsapp_order_enabled: storeForm.whatsapp_order_enabled,
        online_payment_enabled: storeForm.online_payment_enabled,
        payment_provider: storeForm.payment_provider,
        payment_sandbox: storeForm.payment_sandbox,
        ...(Object.keys(credentials).length > 0 ? { payment_credentials: credentials } : {}),
        shipping_west_my_sen: parseMyrToSen(storeForm.shipping_west_rm),
        shipping_east_my_sen: parseMyrToSen(storeForm.shipping_east_rm),
        free_shipping_min_sen: storeForm.free_shipping_min_rm.trim()
          ? parseMyrToSen(storeForm.free_shipping_min_rm)
          : null,
        cod_enabled: storeForm.cod_enabled,
        pickup_enabled: storeForm.pickup_enabled,
        pickup_address: storeForm.pickup_address.trim() || null,
        meta_pixel_id: storeForm.meta_pixel_id.trim() || null,
        tiktok_pixel_id: storeForm.tiktok_pixel_id.trim() || null,
        ga4_measurement_id: storeForm.ga4_measurement_id.trim() || null,
      });
      setNotice("Tetapan kedai berjaya disimpan.");
      await loadAll(selectedProjectId);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menyimpan tetapan kedai.");
    }
  }

  return (
    <StudioShell title="Modul Perniagaan (Pro)">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-[#52525B]">
              Pilih modul perniagaan Pelan Pro anda. E-Commerce kini aktif — modul tambahan lain akan ditambah secara berperingkat.
            </p>
          </div>
          {projects.length > 0 && status?.allowed ? (
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              aria-label="Pilih projek kedai"
              className="h-10 rounded-xl border border-[#E5E3DC] bg-white px-3 text-sm font-medium text-[#111827]"
            >
              {projects.map((p) => (
                <option key={p.project_id} value={p.project_id}>
                  {p.display_name}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        {/* Modular Pro Business Modules Selector Strip */}
        <section aria-label="Pilihan Modul Perniagaan Pro" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(
            status?.modules && status.modules.length > 0
              ? status.modules
              : [
                  {
                    key: "ecommerce",
                    name: "E-Commerce & Kedai Online",
                    summary: "Katalog, troli, FPX (ToyyibPay/Billplz) & WhatsApp, shipping, kupon & CRM.",
                    status: "active" as const,
                  },
                  {
                    key: "booking",
                    name: "Tempahan & Janji Temu",
                    summary: "Kalendar slot masa untuk klinik, salon, bengkel & servis.",
                    status: "coming_soon" as const,
                  },
                  {
                    key: "digital_lms",
                    name: "Produk Digital & Akademi",
                    summary: "E-book, tiket webinar & kelas online dengan akses automatik.",
                    status: "coming_soon" as const,
                  },
                  {
                    key: "custom_ops",
                    name: "Modul Tambahan Lain",
                    summary: "Pilihan modul perniagaan baharu yang akan ditentukan kemudian.",
                    status: "planned" as const,
                  },
                ]
          ).map((mod) => {
            const isActive = mod.status === "active";
            const badgeText =
              mod.status === "active"
                ? "Aktif"
                : mod.status === "coming_soon"
                  ? "Akan Datang"
                  : "Akan Ditentukan";
            return (
              <div
                key={mod.key}
                className={cx(
                  "rounded-2xl border p-4 transition-colors",
                  isActive
                    ? "border-[#0F6B54] bg-[#EDF7F2]/60 shadow-xs"
                    : "border-[#E5E3DC] bg-white/80 opacity-85",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-bold text-[#111827]">{mod.name}</p>
                  <span
                    className={cx(
                      "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      isActive
                        ? "bg-[#0F6B54] text-white"
                        : "bg-[#F3F4F2] text-[#6B7280]",
                    )}
                  >
                    {badgeText}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-4 text-[#52525B]">{mod.summary}</p>
              </div>
            );
          })}
        </section>

        {error ? <Alert tone="danger">{error}</Alert> : null}
        {notice ? <Alert tone="success">{notice}</Alert> : null}

        {loading ? (
          <div className="rounded-2xl border border-[#E5E3DC] bg-white p-8 text-sm text-[#52525B]">
            Memuatkan Modul Perniagaan GOSME…
          </div>
        ) : !status?.allowed ? (
          /* Clean Pro-only upgrade showcase for Starter & Grow users */
          <section className="overflow-hidden rounded-3xl border border-[#0F6B54]/20 bg-white shadow-sm">
            <div className="bg-gradient-to-br from-[#051303] via-[#0B2E23] to-[#0F6B54] p-6 text-white sm:p-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                <Lock size={12} aria-hidden="true" />
                Eksklusif Pelan Pro &amp; Elite
              </span>
              <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                Modul Perniagaan GOSME (Fasa 1)
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-emerald-50/90">
                Pelan <strong>Starter</strong> dan <strong>Grow</strong> kekal sebagai pelan laman web asas.
                Naik taraf ke <strong>Pelan Pro</strong> untuk mengaktifkan sistem jualan &amp; operasi perniagaan lengkap terus di dalam laman web anda — dengan <strong>0% caj transaksi daripada GOSME</strong>.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  to="/studio/langganan"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[#051303] transition hover:bg-emerald-50"
                >
                  Lihat Pelan Pro
                </Link>
              </div>
            </div>
            <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3 sm:p-8">
              {[
                { icon: Package, title: "Katalog Produk & Varian", desc: "Sehingga 300 produk, kategori, harga promo, SKU & kawalan stok automatik." },
                { icon: CreditCard, title: "Pembayaran FPX + WhatsApp", desc: "Integrasi ToyyibPay & Billplz guna akaun merchant sendiri + Guest Checkout pantas." },
                { icon: Truck, title: "Penghantaran Malaysia", desc: "Zon Semenanjung, Sabah/Sarawak, Free Shipping, COD, Self-Pickup & nombor tracking." },
                { icon: ShoppingBag, title: "Pengurusan Pesanan & Resit", desc: "Aliran status pesanan, halaman Track Order & sokongan Cuba Bayar Semula (FPX)." },
                { icon: Tag, title: "Kupon & Diskaun", desc: "Cipta kod promo % atau RM dengan belian minimum, had guna & tarikh luput." },
                { icon: Users, title: "CRM Pelanggan & Pixel", desc: "Auto-rekod setiap pembeli, eksport CSV, serta Meta Pixel, TikTok Pixel & GA4." },
              ].map((feat) => (
                <div key={feat.title} className="rounded-2xl border border-[#E5E3DC] bg-[#F9F9F8] p-4">
                  <feat.icon size={18} className="text-[#0F6B54]" aria-hidden="true" />
                  <h3 className="mt-2.5 text-sm font-bold text-[#111827]">{feat.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-[#52525B]">{feat.desc}</p>
                </div>
              ))}
            </div>
          </section>
        ) : (
          /* Full Pro/Elite Merchant Commerce Console */
          <div className="space-y-6">
            {store ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-[#E5E3DC] bg-white p-4">
                  <p className="text-xs text-[#6B7280]">Jualan Dibayar</p>
                  <p className="mt-1 text-2xl font-bold text-[#0F6B54]">{formatMyrFromSen(store.stats.paid_revenue_sen)}</p>
                </div>
                <div className="rounded-2xl border border-[#E5E3DC] bg-white p-4">
                  <p className="text-xs text-[#6B7280]">Jumlah Pesanan</p>
                  <p className="mt-1 text-2xl font-bold text-[#111827]">{store.stats.orders_count}</p>
                </div>
                <div className="rounded-2xl border border-[#E5E3DC] bg-white p-4">
                  <p className="text-xs text-[#6B7280]">Produk Aktif</p>
                  <p className="mt-1 text-2xl font-bold text-[#111827]">
                    {store.stats.products_count} <span className="text-xs font-normal text-[#6B7280]">/ {status.max_products}</span>
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E5E3DC] bg-white p-4">
                  <p className="text-xs text-[#6B7280]">Pelanggan CRM</p>
                  <p className="mt-1 text-2xl font-bold text-[#111827]">{store.stats.customers_count}</p>
                </div>
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2 border-b border-[#E5E3DC] pb-3">
              {(
                [
                  ["orders", ShoppingBag, "Pesanan"],
                  ["products", Package, "Katalog Produk"],
                  ["coupons", Tag, "Kupon"],
                  ["customers", Users, "Pelanggan (CRM)"],
                  ["settings", Settings2, "Tetapan Kedai"],
                ] as const
              ).map(([id, Icon, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setTab(id);
                    setNotice(null);
                  }}
                  className={cx(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors",
                    tab === id
                      ? "bg-[#0F6B54] text-white"
                      : "border border-[#E5E3DC] bg-white text-[#374151] hover:border-[#0F6B54]",
                  )}
                >
                  <Icon size={14} aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>

            {tab === "orders" ? (
              <div className="space-y-3">
                {orders.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#D4D4CE] bg-white p-8 text-center text-sm text-[#6B7280]">
                    <Store size={28} className="mx-auto text-[#0F6B54]" aria-hidden="true" />
                    <p className="mt-2 font-medium text-[#111827]">Belum ada pesanan lagi</p>
                    <p className="mt-1 text-xs">Pesanan daripada laman web anda akan dipaparkan di sini secara automatik.</p>
                  </div>
                ) : (
                  orders.map((order) => (
                    <div key={order.id} className="rounded-2xl border border-[#E5E3DC] bg-white p-4 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-sm font-bold text-[#111827]">{order.order_number}</p>
                          <p className="text-xs text-[#52525B]">
                            {order.customer_name} · {order.customer_phone}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-[#0F6B54]">{formatMyrFromSen(order.total_sen)}</p>
                          <p className="text-[11px] text-[#6B7280]">
                            {order.payment_method.toUpperCase()} · {order.payment_status === "paid" ? "Dibayar" : "Belum Bayar"}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 border-t border-[#F0EFEA] pt-3">
                        <select
                          value={order.status}
                          onChange={async (e) => {
                            await updateCommerceOrder(selectedProjectId, order.id, { status: e.target.value });
                            await loadAll(selectedProjectId);
                          }}
                          className="h-9 rounded-lg border border-[#E5E3DC] px-2.5 text-xs font-medium"
                        >
                          {Object.entries(ORDER_STATUS_LABEL).map(([val, lbl]) => (
                            <option key={val} value={val}>{lbl}</option>
                          ))}
                        </select>
                        <input
                          type="text"
                          defaultValue={order.shipping_courier ?? ""}
                          placeholder="Kurier (cth. J&T)"
                          onBlur={async (e) => {
                            if (e.target.value !== (order.shipping_courier ?? "")) {
                              await updateCommerceOrder(selectedProjectId, order.id, { shipping_courier: e.target.value || null });
                            }
                          }}
                          className="h-9 rounded-lg border border-[#E5E3DC] px-2.5 text-xs"
                        />
                        <input
                          type="text"
                          defaultValue={order.shipping_tracking_number ?? ""}
                          placeholder="No. Tracking"
                          onBlur={async (e) => {
                            if (e.target.value !== (order.shipping_tracking_number ?? "")) {
                              await updateCommerceOrder(selectedProjectId, order.id, { shipping_tracking_number: e.target.value || null });
                            }
                          }}
                          className="h-9 rounded-lg border border-[#E5E3DC] px-2.5 text-xs font-mono"
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : null}

            {tab === "products" ? (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-5">
                  <form onSubmit={(e) => void handleAddCategory(e)} className="rounded-2xl border border-[#E5E3DC] bg-white p-4 space-y-3">
                    <h3 className="text-sm font-bold text-[#111827]">Kategori Produk</h3>
                    <div className="flex gap-2">
                      <input
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder="cth. Makanan, Pakaian"
                        className="h-9 flex-1 rounded-lg border border-[#E5E3DC] px-3 text-xs"
                      />
                      <button type="submit" className="h-9 cursor-pointer rounded-lg bg-[#051303] px-3 text-xs font-semibold text-white">
                        Tambah
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {categories.map((cat) => (
                        <span key={cat.id} className="inline-flex items-center gap-1 rounded-full bg-[#F3F4F2] px-2.5 py-1 text-xs">
                          {cat.name}
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteCommerceCategory(selectedProjectId, cat.id);
                              await loadAll(selectedProjectId);
                            }}
                            aria-label={`Padam ${cat.name}`}
                            className="cursor-pointer text-[#71717A] hover:text-red-600"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </form>

                  <form onSubmit={(e) => void handleAddProduct(e)} className="rounded-2xl border border-[#E5E3DC] bg-white p-4 space-y-3">
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#111827]">
                      <Plus size={15} className="text-[#0F6B54]" aria-hidden="true" />
                      Tambah Produk Baharu
                    </h3>
                    <input required value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="Nama produk" className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs" />
                    <div className="grid grid-cols-2 gap-2">
                      <input required value={productPrice} onChange={(e) => setProductPrice(e.target.value)} placeholder="Harga RM (cth. 39.90)" className="h-9 rounded-lg border border-[#E5E3DC] px-3 text-xs" />
                      <input value={productComparePrice} onChange={(e) => setProductComparePrice(e.target.value)} placeholder="Harga Asal RM (pilihan)" className="h-9 rounded-lg border border-[#E5E3DC] px-3 text-xs" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <select value={productCategoryId} onChange={(e) => setProductCategoryId(e.target.value)} className="h-9 rounded-lg border border-[#E5E3DC] px-2.5 text-xs">
                        <option value="">Tanpa kategori</option>
                        {categories.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                      </select>
                      <input value={productSku} onChange={(e) => setProductSku(e.target.value)} placeholder="SKU (pilihan)" className="h-9 rounded-lg border border-[#E5E3DC] px-3 text-xs" />
                    </div>
                    <input value={productImageUrl} onChange={(e) => setProductImageUrl(e.target.value)} placeholder="URL gambar produk (https://...)" className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs" />
                    <textarea rows={2} value={productDesc} onChange={(e) => setProductDesc(e.target.value)} placeholder="Penerangan ringkas produk" className="w-full rounded-lg border border-[#E5E3DC] px-3 py-2 text-xs" />
                    <label className="flex items-center gap-2 text-xs text-[#374151]">
                      <input type="checkbox" checked={productTrackStock} onChange={(e) => setProductTrackStock(e.target.checked)} className="accent-[#0F6B54]" />
                      Kawal kuantiti stok
                      {productTrackStock ? (
                        <input type="number" min={0} value={productStockQty} onChange={(e) => setProductStockQty(e.target.value)} className="ml-auto h-8 w-20 rounded-lg border border-[#E5E3DC] px-2 text-xs" />
                      ) : null}
                    </label>
                    <button type="submit" className="h-10 w-full cursor-pointer rounded-full bg-[#0F6B54] text-xs font-semibold text-white hover:bg-[#0B5643]">
                      Simpan Produk
                    </button>
                  </form>
                </div>

                <div className="space-y-3 lg:col-span-7">
                  {products.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#D4D4CE] bg-white p-8 text-center text-sm text-[#6B7280]">
                      Belum ada produk dalam katalog.
                    </div>
                  ) : (
                    products.map((p) => (
                      <div key={p.id} className="flex items-center gap-3 rounded-2xl border border-[#E5E3DC] bg-white p-3">
                        <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-[#F3F4F2]">
                          {p.image_url ? <img src={p.image_url} alt={p.name} className="size-full object-cover" /> : null}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-[#111827]">{p.name}</p>
                          <p className="text-xs font-semibold text-[#0F6B54]">
                            {formatMyrFromSen(p.price_sen)}
                            {p.compare_at_price_sen ? (
                              <span className="ml-2 text-[#9CA3AF] line-through">{formatMyrFromSen(p.compare_at_price_sen)}</span>
                            ) : null}
                          </p>
                          <p className="text-[11px] text-[#6B7280]">
                            {p.category?.name ?? "Umum"} · {p.track_stock ? `Stok: ${p.stock_qty ?? 0}` : "Stok bebas"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateCommerceProduct(selectedProjectId, p.id, { is_active: !p.is_active });
                            await loadAll(selectedProjectId);
                          }}
                          className={cx(
                            "cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold",
                            p.is_active ? "bg-emerald-100 text-emerald-800" : "bg-zinc-100 text-zinc-600",
                          )}
                        >
                          {p.is_active ? "Aktif" : "Draf"}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteCommerceProduct(selectedProjectId, p.id);
                            await loadAll(selectedProjectId);
                          }}
                          aria-label={`Padam ${p.name}`}
                          className="grid size-8 cursor-pointer place-items-center rounded-full text-[#71717A] hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : null}

            {tab === "coupons" ? (
              <div className="grid gap-6 lg:grid-cols-12">
                <form onSubmit={(e) => void handleAddCoupon(e)} className="rounded-2xl border border-[#E5E3DC] bg-white p-4 space-y-3 lg:col-span-5">
                  <h3 className="text-sm font-bold text-[#111827]">Cipta Kupon Diskaun</h3>
                  <input required value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder="Kod (cth. RAYA10)" className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs uppercase" />
                  <div className="grid grid-cols-2 gap-2">
                    <select value={couponType} onChange={(e) => setCouponType(e.target.value as "percent" | "fixed_sen")} className="h-9 rounded-lg border border-[#E5E3DC] px-2.5 text-xs">
                      <option value="percent">Peratus (%)</option>
                      <option value="fixed_sen">Tetap (RM)</option>
                    </select>
                    <input required value={couponValue} onChange={(e) => setCouponValue(e.target.value)} placeholder={couponType === "percent" ? "10" : "15.00"} className="h-9 rounded-lg border border-[#E5E3DC] px-3 text-xs" />
                  </div>
                  <input value={couponMinRm} onChange={(e) => setCouponMinRm(e.target.value)} placeholder="Belian minimum RM (cth. 50.00)" className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs" />
                  <button type="submit" className="h-10 w-full cursor-pointer rounded-full bg-[#0F6B54] text-xs font-semibold text-white">
                    Cipta Kupon
                  </button>
                </form>
                <div className="space-y-3 lg:col-span-7">
                  {coupons.map((c) => (
                    <div key={c.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5E3DC] bg-white p-4">
                      <div>
                        <p className="font-mono text-sm font-bold text-[#111827]">{c.code}</p>
                        <p className="text-xs text-[#52525B]">
                          Diskaun {c.discount_type === "percent" ? `${c.discount_value}%` : formatMyrFromSen(c.discount_value)} · Min {formatMyrFromSen(c.min_order_sen)} · Diguna: {c.used_count}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await toggleCommerceCoupon(selectedProjectId, c.id, !c.is_active);
                            await loadAll(selectedProjectId);
                          }}
                          className={cx(
                            "cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold",
                            c.is_active ? "bg-emerald-100 text-emerald-800" : "bg-zinc-100 text-zinc-600",
                          )}
                        >
                          {c.is_active ? "Aktif" : "Tutup"}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteCommerceCoupon(selectedProjectId, c.id);
                            await loadAll(selectedProjectId);
                          }}
                          className="grid size-8 cursor-pointer place-items-center rounded-full text-[#71717A] hover:text-red-600"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {tab === "customers" ? (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void downloadCustomersCsv(selectedProjectId)}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#0F6B54] bg-white px-4 text-xs font-semibold text-[#0F6B54] hover:bg-emerald-50"
                  >
                    <Download size={13} aria-hidden="true" />
                    Eksport CSV
                  </button>
                </div>
                <div className="overflow-x-auto rounded-2xl border border-[#E5E3DC] bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E5E3DC] bg-[#F9F9F8] text-[#52525B]">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Nama</th>
                        <th className="px-4 py-3 font-semibold">Telefon</th>
                        <th className="px-4 py-3 font-semibold">Kawasan</th>
                        <th className="px-4 py-3 font-semibold">Pesanan</th>
                        <th className="px-4 py-3 font-semibold">Jumlah Belanja</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0EFEA]">
                      {customers.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-6 text-center text-[#6B7280]">
                            Belum ada rekod pelanggan.
                          </td>
                        </tr>
                      ) : (
                        customers.map((c) => (
                          <tr key={c.id}>
                            <td className="px-4 py-3 font-medium text-[#111827]">{c.name}</td>
                            <td className="px-4 py-3 font-mono">{c.phone}</td>
                            <td className="px-4 py-3">{c.region === "east_my" ? "Sabah/Sarawak" : "Semenanjung"}</td>
                            <td className="px-4 py-3">{c.orders_count}</td>
                            <td className="px-4 py-3 font-semibold text-[#0F6B54]">{formatMyrFromSen(c.total_spent_sen)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            {tab === "settings" ? (
              <form onSubmit={(e) => void handleSaveSettings(e)} className="grid gap-6 rounded-2xl border border-[#E5E3DC] bg-white p-5 sm:p-6 lg:grid-cols-2">
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#111827]">Maklumat Kedai &amp; WhatsApp Order</h3>
                  <input value={storeForm.store_name} onChange={(e) => setStoreForm((s) => ({ ...s, store_name: e.target.value }))} placeholder="Nama kedai" className="h-10 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs" />
                  <input value={storeForm.whatsapp_number} onChange={(e) => setStoreForm((s) => ({ ...s, whatsapp_number: e.target.value }))} placeholder="No. WhatsApp (+60123456789)" className="h-10 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs" />
                  <label className="flex items-center gap-2 text-xs">
                    <input type="checkbox" checked={storeForm.whatsapp_order_enabled} onChange={(e) => setStoreForm((s) => ({ ...s, whatsapp_order_enabled: e.target.checked }))} className="accent-[#0F6B54]" />
                    Aktifkan Order via WhatsApp
                  </label>

                  <h3 className="pt-3 text-sm font-bold text-[#111827]">Penghantaran Malaysia (Shipping)</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] text-[#52525B]">Semenanjung (RM)</label>
                      <input value={storeForm.shipping_west_rm} onChange={(e) => setStoreForm((s) => ({ ...s, shipping_west_rm: e.target.value }))} className="mt-1 h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs" />
                    </div>
                    <div>
                      <label className="text-[11px] text-[#52525B]">Sabah / Sarawak (RM)</label>
                      <input value={storeForm.shipping_east_rm} onChange={(e) => setStoreForm((s) => ({ ...s, shipping_east_rm: e.target.value }))} className="mt-1 h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs" />
                    </div>
                  </div>
                  <input value={storeForm.free_shipping_min_rm} onChange={(e) => setStoreForm((s) => ({ ...s, free_shipping_min_rm: e.target.value }))} placeholder="Penghantaran percuma atas RM (pilihan)" className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs" />
                  <div className="flex flex-wrap gap-4 text-xs">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={storeForm.cod_enabled} onChange={(e) => setStoreForm((s) => ({ ...s, cod_enabled: e.target.checked }))} className="accent-[#0F6B54]" />
                      COD
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={storeForm.pickup_enabled} onChange={(e) => setStoreForm((s) => ({ ...s, pickup_enabled: e.target.checked }))} className="accent-[#0F6B54]" />
                      Ambil Sendiri (Self-Pickup)
                    </label>
                  </div>
                  {storeForm.pickup_enabled ? (
                    <textarea rows={2} value={storeForm.pickup_address} onChange={(e) => setStoreForm((s) => ({ ...s, pickup_address: e.target.value }))} placeholder="Alamat pengambilan sendiri" className="w-full rounded-lg border border-[#E5E3DC] px-3 py-2 text-xs" />
                  ) : null}
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#111827]">Payment Gateway (BYO Key)</h3>
                    {store?.payment_credentials_configured ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                        <CheckCircle2 size={12} aria-hidden="true" />
                        Kunci Tersimpan
                      </span>
                    ) : null}
                  </div>
                  <label className="flex items-center gap-2 text-xs">
                    <input type="checkbox" checked={storeForm.online_payment_enabled} onChange={(e) => setStoreForm((s) => ({ ...s, online_payment_enabled: e.target.checked }))} className="accent-[#0F6B54]" />
                    Aktifkan Pembayaran Online FPX / Kad
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={storeForm.payment_provider} onChange={(e) => setStoreForm((s) => ({ ...s, payment_provider: e.target.value as "toyyibpay" | "billplz" }))} className="h-9 rounded-lg border border-[#E5E3DC] px-2.5 text-xs">
                      <option value="toyyibpay">ToyyibPay</option>
                      <option value="billplz">Billplz</option>
                    </select>
                    <label className="flex items-center gap-2 rounded-lg border border-[#E5E3DC] px-3 text-xs">
                      <input type="checkbox" checked={storeForm.payment_sandbox} onChange={(e) => setStoreForm((s) => ({ ...s, payment_sandbox: e.target.checked }))} className="accent-[#0F6B54]" />
                      Mod Sandbox
                    </label>
                  </div>
                  {storeForm.payment_provider === "toyyibpay" ? (
                    <>
                      <input type="password" value={storeForm.user_secret_key} onChange={(e) => setStoreForm((s) => ({ ...s, user_secret_key: e.target.value }))} placeholder="ToyyibPay User Secret Key (biar kosong untuk kekal)" className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs" />
                      <input value={storeForm.category_code} onChange={(e) => setStoreForm((s) => ({ ...s, category_code: e.target.value }))} placeholder="ToyyibPay Category Code" className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs" />
                    </>
                  ) : (
                    <>
                      <input type="password" value={storeForm.api_key} onChange={(e) => setStoreForm((s) => ({ ...s, api_key: e.target.value }))} placeholder="Billplz API Secret Key (biar kosong untuk kekal)" className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs" />
                      <input value={storeForm.collection_id} onChange={(e) => setStoreForm((s) => ({ ...s, collection_id: e.target.value }))} placeholder="Billplz Collection ID" className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs" />
                      <input type="password" value={storeForm.x_signature_key} onChange={(e) => setStoreForm((s) => ({ ...s, x_signature_key: e.target.value }))} placeholder="Billplz X-Signature Key" className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs" />
                    </>
                  )}

                  <h3 className="pt-3 text-sm font-bold text-[#111827]">Tracking Pixel &amp; Analitik</h3>
                  <input value={storeForm.meta_pixel_id} onChange={(e) => setStoreForm((s) => ({ ...s, meta_pixel_id: e.target.value }))} placeholder="Meta Pixel ID (FB/IG)" className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs" />
                  <input value={storeForm.tiktok_pixel_id} onChange={(e) => setStoreForm((s) => ({ ...s, tiktok_pixel_id: e.target.value }))} placeholder="TikTok Pixel ID" className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs" />
                  <input value={storeForm.ga4_measurement_id} onChange={(e) => setStoreForm((s) => ({ ...s, ga4_measurement_id: e.target.value }))} placeholder="GA4 Measurement ID (G-...)" className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs" />

                  <button type="submit" className="mt-2 h-10 w-full cursor-pointer rounded-full bg-[#0F6B54] text-xs font-semibold text-white hover:bg-[#0B5643]">
                    Simpan Tetapan Kedai
                  </button>
                </div>
              </form>
            ) : null}
          </div>
        )}
      </div>
    </StudioShell>
  );
}
