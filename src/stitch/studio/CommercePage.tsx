import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import {
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  Globe,
  ImagePlus,
  Lock,
  Package,
  Palette,
  Plus,
  Settings2,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  Trash2,
  Truck,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Alert } from "../../components/ui/Alert.tsx";
import { useBackendProjectList } from "../../hooks/useBackendProjectList.ts";
import { fetchAiRoutingQuota, type AiRoutingQuotaResponse } from "../../lib/aiRoutingApi.ts";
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
  publishCommerceStore,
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
import { uploadCustomerMedia } from "../../lib/customerMediaApi.ts";
import { cx } from "../../lib/cx.ts";
import { getActiveProjectId } from "../../lib/projectSession.ts";
import { StudioShell } from "./Shell.tsx";
import { SuiteAiImageButton, computeAiImageQuotaStats } from "./SuiteAiImageModal.tsx";
import { SuiteSlotQuotaBar } from "./SuiteSlotQuotaBar.tsx";

type TabId = "orders" | "products" | "coupons" | "customers" | "settings";

const ORDER_STATUS_LABEL: Record<CommerceOrder["status"], string> = {
  pending_payment: "Menunggu Bayaran",
  paid: "Dibayar",
  processing: "Diproses",
  shipped: "Dihantar",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

const BRAND_SWATCHES = [
  { color: "#0F6B54", label: "Hijau Moden" },
  { color: "#1D4ED8", label: "Biru Korporat" },
  { color: "#B91C1C", label: "Merah F&B" },
  { color: "#7C2D12", label: "Coklat Kafe" },
  { color: "#111827", label: "Hitam Elegan" },
] as const;

type VariantDraft = { label: string; price_rm: string };

export function CommercePage() {
  const { state: projectsState } = useBackendProjectList();
  const projects = projectsState.kind === "ready" ? projectsState.result.data : [];
  const [selectedProjectId, setSelectedProjectId] = useState<string>(() => getActiveProjectId() ?? "");

  const [status, setStatus] = useState<CommerceStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>("settings");

  const [store, setStore] = useState<CommerceStore | null>(null);
  const [categories, setCategories] = useState<CommerceCategory[]>([]);
  const [products, setProducts] = useState<CommerceProduct[]>([]);
  const [coupons, setCoupons] = useState<CommerceCoupon[]>([]);
  const [orders, setOrders] = useState<CommerceOrder[]>([]);
  const [customers, setCustomers] = useState<CommerceCustomer[]>([]);

  // Publish state
  const [selectedTemplate, setSelectedTemplate] = useState<"kedai-moden" | "sajian-moden">("kedai-moden");
  const [publishSlug, setPublishSlug] = useState("");
  const [showPublishSlugPrompt, setShowPublishSlugPrompt] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [uploadingField, setUploadingField] = useState<"logo" | "hero" | "product" | null>(null);
  const [aiQuota, setAiQuota] = useState<AiRoutingQuotaResponse | null>(null);
  const [slotRefreshKey, setSlotRefreshKey] = useState(0);

  async function refreshAiQuota() {
    try {
      const q = await fetchAiRoutingQuota();
      setAiQuota(q);
    } catch {
      /* ignore optional quota load failure */
    }
  }

  useEffect(() => {
    void refreshAiQuota();
  }, []);

  const aiImageStats = computeAiImageQuotaStats(aiQuota);

  // Category & Product form states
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
  const [productIsFeatured, setProductIsFeatured] = useState(false);
  const [productVariants, setProductVariants] = useState<VariantDraft[]>([]);

  const [couponCode, setCouponCode] = useState("");
  const [couponType, setCouponType] = useState<"percent" | "fixed_sen">("percent");
  const [couponValue, setCouponValue] = useState("10");
  const [couponMinRm, setCouponMinRm] = useState("0");

  const [storeForm, setStoreForm] = useState({
    store_name: "",
    store_logo_url: "",
    primary_color: "#0F6B54",
    hero_title: "Barangan Runcit Segar, Terus ke Dapur Anda",
    hero_subtitle: "Keperluan dapur dan barangan harian berkualiti untuk seisi keluarga.",
    hero_image_url: "",
    operating_hours: "Isnin – Sabtu, 9.00 pagi – 6.00 petang",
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
    cod_fee_rm: "0.00",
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
      setPublishSlug(storeRes.publication?.slug ?? "");
      setStoreForm({
        store_name: storeRes.store_name,
        store_logo_url: storeRes.store_logo_url ?? "",
        primary_color: storeRes.primary_color || "#0F6B54",
        hero_title: storeRes.hero_title ?? "Barangan Runcit Segar, Terus ke Dapur Anda",
        hero_subtitle:
          storeRes.hero_subtitle ?? "Keperluan dapur dan barangan harian berkualiti untuk seisi keluarga.",
        hero_image_url: storeRes.hero_image_url ?? "",
        operating_hours: storeRes.operating_hours ?? "Isnin – Sabtu, 9.00 pagi – 6.00 petang",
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
        cod_fee_rm: ((storeRes.cod_fee_sen ?? 0) / 100).toFixed(2),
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

  async function handleImageUpload(
    e: ChangeEvent<HTMLInputElement>,
    target: "logo" | "hero" | "product",
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !selectedProjectId) return;
    setUploadingField(target);
    setError(null);
    try {
      const uploaded = await uploadCustomerMedia(file, selectedProjectId, `${target}-${storeForm.store_name}`);
      if (target === "logo") {
        setStoreForm((s) => ({ ...s, store_logo_url: uploaded.public_url }));
        setNotice("Logo kedai berjaya dimuat naik ke R2. Klik 'Simpan Tetapan Kedai' untuk simpan.");
      } else if (target === "hero") {
        setStoreForm((s) => ({ ...s, hero_image_url: uploaded.public_url }));
        setNotice("Gambar hero berjaya dimuat naik ke R2. Klik 'Simpan Tetapan Kedai' untuk simpan.");
      } else {
        setProductImageUrl(uploaded.public_url);
        setNotice("Gambar produk berjaya dimuat naik ke R2.");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat naik gambar.");
    } finally {
      setUploadingField(null);
    }
  }

  async function handlePublishStore() {
    if (!selectedProjectId) return;
    const targetSlug = (publishSlug || store?.publication?.slug || "").trim();
    if (!targetSlug) {
      setShowPublishSlugPrompt(true);
      return;
    }
    setPublishing(true);
    setError(null);
    try {
      const res = await publishCommerceStore(selectedProjectId, targetSlug, selectedTemplate);
      setShowPublishSlugPrompt(false);
      setPublishSlug(res.slug);
      setNotice(
        `Template ${selectedTemplate === "sajian-moden" ? "Sajian Moden v1.0" : "Kedai Moden v1.0"} berjaya diterbitkan ke ${res.site_url}`,
      );
      setSlotRefreshKey((k) => k + 1);
      await loadAll(selectedProjectId);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menerbitkan kedai.");
    } finally {
      setPublishing(false);
    }
  }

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
      const cleanedVariants = productVariants
        .map((v) => ({
          label: v.label.trim(),
          price_sen: v.price_rm.trim() ? parseMyrToSen(v.price_rm) : null,
        }))
        .filter((v) => v.label !== "");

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
        is_featured: productIsFeatured,
        variants: cleanedVariants.length > 0 ? cleanedVariants : null,
      });
      setProductName("");
      setProductPrice("");
      setProductComparePrice("");
      setProductSku("");
      setProductDesc("");
      setProductImageUrl("");
      setProductIsFeatured(false);
      setProductVariants([]);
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
        store_logo_url: storeForm.store_logo_url.trim() || null,
        primary_color: storeForm.primary_color,
        hero_title: storeForm.hero_title.trim() || null,
        hero_subtitle: storeForm.hero_subtitle.trim() || null,
        hero_image_url: storeForm.hero_image_url.trim() || null,
        operating_hours: storeForm.operating_hours.trim() || null,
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
        cod_fee_sen: parseMyrToSen(storeForm.cod_fee_rm),
        pickup_enabled: storeForm.pickup_enabled,
        pickup_address: storeForm.pickup_address.trim() || null,
        meta_pixel_id: storeForm.meta_pixel_id.trim() || null,
        tiktok_pixel_id: storeForm.tiktok_pixel_id.trim() || null,
        ga4_measurement_id: storeForm.ga4_measurement_id.trim() || null,
      });
      setNotice("Tetapan jenama & kedai berjaya disimpan. Klik 'Terbitkan Kedai' untuk kemas kini subdomain live.");
      await loadAll(selectedProjectId);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menyimpan tetapan kedai.");
    }
  }

  return (
    <StudioShell title="GOSME Suite">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-[#52525B]">
              <strong>GOSME Suite</strong> menggunakan konsep <strong>Semi-Custom</strong> — susun atur template ditetapkan kemas supaya sentiasa responsif &amp; pantas; anda hanya perlu kemas kini jenama, gambar hero, produk dan tetapan teknikal.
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
                    summary: "Template #1: Kedai Moden v1.0 — katalog, troli, FPX & WhatsApp, shipping & CRM.",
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
                      isActive ? "bg-[#0F6B54] text-white" : "bg-[#F3F4F2] text-[#6B7280]",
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
                Eksklusif GOSME Suite
              </span>
              <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                Template E-Commerce #1: Kedai Moden v1.0
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-emerald-50/90">
                Pelan <strong>Starter</strong> dan <strong>Grow</strong> kekal sebagai pelan laman web asas.
                Naik taraf ke <strong>GOSME Suite</strong> untuk mengaktifkan sistem jualan semi-custom dengan susun atur profesional tetap — anda hanya ubah jenama, gambar hero, produk &amp; tetapan teknikal. <strong>0% caj transaksi daripada GOSME.</strong>
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  to="/studio/langganan"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[#051303] transition hover:bg-emerald-50"
                >
                  Naik Taraf ke GOSME Suite
                </Link>
                <a
                  href="/kedai-demo"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-white/40 bg-white/10 px-6 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  <ExternalLink size={15} aria-hidden="true" />
                  Lihat Demo Kedai Moden →
                </a>
              </div>
            </div>
            <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3 sm:p-8">
              {[
                { icon: Palette, title: "Semi-Custom (Susun Atur Tetap)", desc: "Pilih template, tukar warna jenama, logo, gambar hero & waktu operasi tanpa merosakkan reka bentuk." },
                { icon: Package, title: "Katalog Produk & Varian", desc: "Sehingga 300 produk, kategori, harga promo, varian, SKU & kawalan stok automatik." },
                { icon: CreditCard, title: "Pembayaran FPX + WhatsApp", desc: "Integrasi ToyyibPay & Billplz guna akaun merchant sendiri + Guest Checkout pantas." },
                { icon: Truck, title: "Penghantaran Malaysia", desc: "Zon Semenanjung, Sabah/Sarawak, Free Shipping, COD, Self-Pickup & nombor tracking." },
                { icon: ShoppingBag, title: "Semak Pesanan & Resit", desc: "Progres 5 langkah, salin nombor tracking & sokongan Cuba Bayar Semula (FPX)." },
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
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-full border border-[#E5E3DC] bg-white p-1">
                <span className="rounded-full bg-[#0F6B54] px-4 py-1.5 text-xs font-bold text-white">
                  E-Commerce &amp; F&amp;B
                </span>
                <Link
                  to="/studio/stayloka"
                  className="rounded-full px-4 py-1.5 text-xs font-semibold text-[#52525B] hover:text-[#075B46]"
                >
                  StayLoka v1.0 (Homestay &amp; Chalet)
                </Link>
                <Link
                  to="/studio/servisloka"
                  className="rounded-full px-4 py-1.5 text-xs font-semibold text-[#52525B] hover:text-[#0E746D]"
                >
                  ServisLoka v1.0 (Aircond)
                </Link>
                <Link
                  to="/studio/autopro"
                  className="rounded-full px-4 py-1.5 text-xs font-semibold text-[#52525B] hover:text-[#F06418]"
                >
                  AutoPro Garage v1.0
                </Link>
              </div>
            </div>
            {/* Semi-Custom Template Status & 1-Click Publish Bar */}
            <SuiteSlotQuotaBar
              refreshKey={slotRefreshKey}
              onSlotReleased={() => {
                if (selectedProjectId) void loadAll(selectedProjectId);
              }}
            />
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#0F6B54]/30 bg-white p-4 shadow-xs">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F3EF] px-2.5 py-0.5 text-[11px] font-bold text-[#0F6B54]">
                    <Store size={12} aria-hidden="true" />
                    Template Aktif: #1 Kedai Moden v1.0
                  </span>
                  <span className="rounded-full bg-[#F3F4F2] px-2.5 py-0.5 text-[11px] font-medium text-[#52525B]">
                    Semi-Custom · Susun Atur Tetap
                  </span>
                  {aiImageStats ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#D4ECDF] bg-[#EDF7F2] px-2.5 py-0.5 text-[11px] font-bold text-[#0F6B54]">
                      <Sparkles size={11} aria-hidden="true" />
                      Imej AI: {aiImageStats.remaining}/{aiImageStats.limit} {aiImageStats.isMonthly ? "bln ini" : "baki"}
                    </span>
                  ) : null}
                </div>
                {store?.publication ? (
                  <p className="text-xs text-[#52525B]">
                    Subdomain live:{" "}
                    <a
                      href={store.publication.site_url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-[#0F6B54] underline"
                    >
                      {store.publication.site_url}
                    </a>
                  </p>
                ) : (
                  <p className="text-xs text-[#6B7280]">
                    Belum diterbitkan ke subdomain lagi. Lengkapkan tetapan dan klik Terbitkan Kedai.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedTemplate}
                  onChange={(e) => setSelectedTemplate(e.target.value as "kedai-moden" | "sajian-moden")}
                  aria-label="Pilih template GOSME Suite"
                  className="h-9 rounded-full border border-[#0F6B54]/40 bg-[#F4FBF8] px-3 text-xs font-semibold text-[#0F6B54]"
                >
                  <option value="kedai-moden">#1 Kedai Moden v1.0 (Runcit)</option>
                  <option value="sajian-moden">F&amp;B #1 Sajian Moden v1.0 (Restoran)</option>
                </select>
                <a
                  href={selectedTemplate === "sajian-moden" ? "/sajian-demo" : "/kedai-demo"}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E3DC] bg-white px-4 text-xs font-semibold text-[#111827] hover:border-[#0F6B54]"
                >
                  <ExternalLink size={13} aria-hidden="true" />
                  Lihat Demo
                </a>
                {store?.publication ? (
                  <a
                    href={`/kedai/${store.publication.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#0F6B54] bg-white px-4 text-xs font-semibold text-[#0F6B54] hover:bg-[#E8F3EF]"
                  >
                    Pratonton Live
                  </a>
                ) : null}
                <button
                  type="button"
                  disabled={publishing}
                  onClick={() => void handlePublishStore()}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0F6B54] px-4 text-xs font-semibold text-white hover:bg-[#095640] disabled:opacity-60"
                >
                  <Globe size={13} aria-hidden="true" />
                  {publishing ? "Menerbitkan…" : "Terbitkan Kedai ke Subdomain"}
                </button>
              </div>
            </section>

            {showPublishSlugPrompt ? (
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#0F6B54]/30 bg-[#E8F3EF]/60 p-4">
                <span className="text-xs font-semibold text-[#111827]">
                  Masukkan subdomain kedai anda:
                </span>
                <div className="flex items-center overflow-hidden rounded-lg border border-[#D4D4CE] bg-white">
                  <input
                    value={publishSlug}
                    onChange={(e) => setPublishSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                    placeholder="cth. kedaisegar"
                    className="h-9 px-3 text-xs font-medium outline-none"
                  />
                  <span className="bg-[#F3F4F2] px-2.5 py-2 text-xs text-[#6B7280]">.gosme.my</span>
                </div>
                <button
                  type="button"
                  disabled={publishing || !publishSlug.trim()}
                  onClick={() => void handlePublishStore()}
                  className="h-9 cursor-pointer rounded-full bg-[#0F6B54] px-4 text-xs font-semibold text-white disabled:opacity-50"
                >
                  Terbitkan Sekarang
                </button>
              </div>
            ) : null}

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
                    {store.stats.products_count}{" "}
                    <span className="text-xs font-normal text-[#6B7280]">/ {status.max_products}</span>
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
                  ["settings", Settings2, "Jenama & Tetapan"],
                  ["products", Package, "Katalog Produk"],
                  ["orders", ShoppingBag, "Pesanan"],
                  ["coupons", Tag, "Kupon"],
                  ["customers", Users, "Pelanggan (CRM)"],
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
                            {order.payment_method.toUpperCase()} ·{" "}
                            {order.payment_status === "paid" ? "Dibayar" : "Belum Bayar"}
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
                            <option key={val} value={val}>
                              {lbl}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          defaultValue={order.shipping_courier ?? ""}
                          placeholder="Kurier (cth. J&T)"
                          onBlur={async (e) => {
                            if (e.target.value !== (order.shipping_courier ?? "")) {
                              await updateCommerceOrder(selectedProjectId, order.id, {
                                shipping_courier: e.target.value || null,
                              });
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
                              await updateCommerceOrder(selectedProjectId, order.id, {
                                shipping_tracking_number: e.target.value || null,
                              });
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
                  <form
                    onSubmit={(e) => void handleAddCategory(e)}
                    className="rounded-2xl border border-[#E5E3DC] bg-white p-4 space-y-3"
                  >
                    <h3 className="text-sm font-bold text-[#111827]">Kategori Produk</h3>
                    <div className="flex gap-2">
                      <input
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder="cth. Barangan Dapur, Hasil Segar, Minuman"
                        className="h-9 flex-1 rounded-lg border border-[#E5E3DC] px-3 text-xs"
                      />
                      <button
                        type="submit"
                        className="h-9 cursor-pointer rounded-lg bg-[#051303] px-3 text-xs font-semibold text-white"
                      >
                        Tambah
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {categories.map((cat) => (
                        <span
                          key={cat.id}
                          className="inline-flex items-center gap-1 rounded-full bg-[#F3F4F2] px-2.5 py-1 text-xs"
                        >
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

                  <form
                    onSubmit={(e) => void handleAddProduct(e)}
                    className="rounded-2xl border border-[#E5E3DC] bg-white p-4 space-y-3"
                  >
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#111827]">
                      <Plus size={15} className="text-[#0F6B54]" aria-hidden="true" />
                      Tambah Produk Baharu
                    </h3>
                    <input
                      required
                      value={productName}
                      onChange={(e) => setProductName(e.target.value)}
                      placeholder="Nama produk"
                      className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        value={productPrice}
                        onChange={(e) => setProductPrice(e.target.value)}
                        placeholder="Harga RM (cth. 39.90)"
                        className="h-9 rounded-lg border border-[#E5E3DC] px-3 text-xs"
                      />
                      <input
                        value={productComparePrice}
                        onChange={(e) => setProductComparePrice(e.target.value)}
                        placeholder="Harga Asal RM (pilihan)"
                        className="h-9 rounded-lg border border-[#E5E3DC] px-3 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={productCategoryId}
                        onChange={(e) => setProductCategoryId(e.target.value)}
                        className="h-9 rounded-lg border border-[#E5E3DC] px-2.5 text-xs"
                      >
                        <option value="">Tanpa kategori</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                      <input
                        value={productSku}
                        onChange={(e) => setProductSku(e.target.value)}
                        placeholder="SKU (pilihan)"
                        className="h-9 rounded-lg border border-[#E5E3DC] px-3 text-xs"
                      />
                    </div>

                    {/* R2 Product Image Upload + AI Generator */}
                    <div className="space-y-2 rounded-xl border border-[#E5E3DC] bg-[#F9F9F8] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#374151]">Gambar Produk</span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <SuiteAiImageButton
                            slot="product"
                            projectId={selectedProjectId}
                            defaultSubject={
                              [productName.trim(), productDesc.trim()].filter(Boolean).join(" — ") ||
                              `${storeForm.store_name || "Kedai Malaysia"} product photo`
                            }
                            brandColor={storeForm.primary_color}
                            quota={aiQuota}
                            onQuotaRefresh={refreshAiQuota}
                            onSelectImage={(url) => {
                              setProductImageUrl(url);
                              setNotice("Gambar produk AI berjaya dipasang.");
                            }}
                          />
                          <label className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-[#0F6B54] bg-white px-2.5 text-[11px] font-semibold text-[#0F6B54] hover:bg-[#E8F3EF]">
                            <ImagePlus size={12} aria-hidden="true" />
                            {uploadingField === "product" ? "Memuat naik…" : "Muat Naik (R2)"}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="hidden"
                              onChange={(e) => void handleImageUpload(e, "product")}
                            />
                          </label>
                        </div>
                      </div>
                      <input
                        value={productImageUrl}
                        onChange={(e) => setProductImageUrl(e.target.value)}
                        placeholder="atau tampal URL gambar (https://...)"
                        className="h-8 w-full rounded-lg border border-[#E5E3DC] bg-white px-2.5 text-xs"
                      />
                      {productImageUrl ? (
                        <img
                          src={productImageUrl}
                          alt="Pratonton produk"
                          className="h-24 w-32 rounded-lg border border-[#E5E3DC] object-cover"
                        />
                      ) : null}
                    </div>

                    <textarea
                      rows={2}
                      value={productDesc}
                      onChange={(e) => setProductDesc(e.target.value)}
                      placeholder="Penerangan ringkas produk"
                      className="w-full rounded-lg border border-[#E5E3DC] px-3 py-2 text-xs"
                    />

                    {/* Product Variants */}
                    <div className="space-y-2 rounded-xl border border-[#E5E3DC] bg-[#F9F9F8] p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#374151]">
                          Varian Produk (pilihan)
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setProductVariants((prev) => [...prev, { label: "", price_rm: "" }])
                          }
                          className="cursor-pointer text-[11px] font-semibold text-[#0F6B54]"
                        >
                          + Tambah Varian
                        </button>
                      </div>
                      {productVariants.map((v, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            value={v.label}
                            onChange={(e) =>
                              setProductVariants((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, label: e.target.value } : it)),
                              )
                            }
                            placeholder="cth. Asli / Saiz M"
                            className="h-8 flex-1 rounded-lg border border-[#E5E3DC] bg-white px-2 text-xs"
                          />
                          <input
                            value={v.price_rm}
                            onChange={(e) =>
                              setProductVariants((prev) =>
                                prev.map((it, i) =>
                                  i === idx ? { ...it, price_rm: e.target.value } : it,
                                ),
                              )
                            }
                            placeholder="RM (pilihan)"
                            className="h-8 w-24 rounded-lg border border-[#E5E3DC] bg-white px-2 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setProductVariants((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="cursor-pointer text-sm text-[#71717A] hover:text-red-600"
                            aria-label="Buang varian"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#374151]">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={productTrackStock}
                          onChange={(e) => setProductTrackStock(e.target.checked)}
                          className="accent-[#0F6B54]"
                        />
                        Kawal stok
                        {productTrackStock ? (
                          <input
                            type="number"
                            min={0}
                            value={productStockQty}
                            onChange={(e) => setProductStockQty(e.target.value)}
                            className="h-8 w-16 rounded-lg border border-[#E5E3DC] px-2 text-xs"
                          />
                        ) : null}
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={productIsFeatured}
                          onChange={(e) => setProductIsFeatured(e.target.checked)}
                          className="accent-[#0F6B54]"
                        />
                        Produk Pilihan
                      </label>
                    </div>
                    <button
                      type="submit"
                      className="h-10 w-full cursor-pointer rounded-full bg-[#0F6B54] text-xs font-semibold text-white hover:bg-[#0B5643]"
                    >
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
                      <div
                        key={p.id}
                        className="flex items-center gap-3 rounded-2xl border border-[#E5E3DC] bg-white p-3"
                      >
                        <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-[#F3F4F2]">
                          {p.image_url ? (
                            <img src={p.image_url} alt={p.name} className="size-full object-cover" />
                          ) : null}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-[#111827]">{p.name}</p>
                          <p className="text-xs font-semibold text-[#0F6B54]">
                            {formatMyrFromSen(p.price_sen)}
                            {p.compare_at_price_sen ? (
                              <span className="ml-2 text-[#9CA3AF] line-through">
                                {formatMyrFromSen(p.compare_at_price_sen)}
                              </span>
                            ) : null}
                          </p>
                          <p className="text-[11px] text-[#6B7280]">
                            {p.category?.name ?? "Umum"} ·{" "}
                            {p.track_stock ? `Stok: ${p.stock_qty ?? 0}` : "Stok bebas"}
                            {Array.isArray(p.variants) && p.variants.length > 0
                              ? ` · ${p.variants.length} varian`
                              : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateCommerceProduct(selectedProjectId, p.id, {
                              is_active: !p.is_active,
                            });
                            await loadAll(selectedProjectId);
                          }}
                          className={cx(
                            "cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold",
                            p.is_active
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-zinc-100 text-zinc-600",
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
                <form
                  onSubmit={(e) => void handleAddCoupon(e)}
                  className="rounded-2xl border border-[#E5E3DC] bg-white p-4 space-y-3 lg:col-span-5"
                >
                  <h3 className="text-sm font-bold text-[#111827]">Cipta Kupon Diskaun</h3>
                  <input
                    required
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Kod (cth. RAYA10)"
                    className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs uppercase"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={couponType}
                      onChange={(e) => setCouponType(e.target.value as "percent" | "fixed_sen")}
                      className="h-9 rounded-lg border border-[#E5E3DC] px-2.5 text-xs"
                    >
                      <option value="percent">Peratus (%)</option>
                      <option value="fixed_sen">Tetap (RM)</option>
                    </select>
                    <input
                      required
                      value={couponValue}
                      onChange={(e) => setCouponValue(e.target.value)}
                      placeholder={couponType === "percent" ? "10" : "15.00"}
                      className="h-9 rounded-lg border border-[#E5E3DC] px-3 text-xs"
                    />
                  </div>
                  <input
                    value={couponMinRm}
                    onChange={(e) => setCouponMinRm(e.target.value)}
                    placeholder="Belian minimum RM (cth. 50.00)"
                    className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs"
                  />
                  <button
                    type="submit"
                    className="h-10 w-full cursor-pointer rounded-full bg-[#0F6B54] text-xs font-semibold text-white"
                  >
                    Cipta Kupon
                  </button>
                </form>
                <div className="space-y-3 lg:col-span-7">
                  {coupons.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5E3DC] bg-white p-4"
                    >
                      <div>
                        <p className="font-mono text-sm font-bold text-[#111827]">{c.code}</p>
                        <p className="text-xs text-[#52525B]">
                          Diskaun{" "}
                          {c.discount_type === "percent"
                            ? `${c.discount_value}%`
                            : formatMyrFromSen(c.discount_value)}{" "}
                          · Min {formatMyrFromSen(c.min_order_sen)} · Diguna: {c.used_count}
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
                            c.is_active
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-zinc-100 text-zinc-600",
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
                            <td className="px-4 py-3">
                              {c.region === "east_my" ? "Sabah/Sarawak" : "Semenanjung"}
                            </td>
                            <td className="px-4 py-3">{c.orders_count}</td>
                            <td className="px-4 py-3 font-semibold text-[#0F6B54]">
                              {formatMyrFromSen(c.total_spent_sen)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            {tab === "settings" ? (
              <form
                onSubmit={(e) => void handleSaveSettings(e)}
                className="grid gap-6 rounded-2xl border border-[#E5E3DC] bg-white p-5 sm:p-6 lg:grid-cols-2"
              >
                {/* LEFT COLUMN: Semi-Custom Branding, Hero & Shipping */}
                <div className="space-y-4">
                  <div className="space-y-3 rounded-2xl border border-[#0F6B54]/20 bg-[#F9FBF9] p-4">
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#111827]">
                      <Palette size={15} className="text-[#0F6B54]" aria-hidden="true" />
                      Penyesuaian Jenama &amp; Hero (Semi-Custom)
                    </h3>
                    <div>
                      <label className="text-[11px] font-medium text-[#52525B]">Nama Kedai</label>
                      <input
                        value={storeForm.store_name}
                        onChange={(e) => setStoreForm((s) => ({ ...s, store_name: e.target.value }))}
                        placeholder="cth. Kedai Runcit Segar"
                        className="mt-1 h-10 w-full rounded-lg border border-[#E5E3DC] bg-white px-3 text-xs"
                      />
                    </div>

                    {/* Store Logo Upload + AI Generator */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-[11px] font-medium text-[#52525B]">Logo Kedai</label>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <SuiteAiImageButton
                            slot="logo"
                            projectId={selectedProjectId}
                            defaultSubject={
                              storeForm.store_name.trim()
                                ? `${storeForm.store_name.trim()} — modern Malaysian retail store logo mark`
                                : "modern Malaysian online store logo mark"
                            }
                            brandColor={storeForm.primary_color}
                            quota={aiQuota}
                            onQuotaRefresh={refreshAiQuota}
                            onSelectImage={(url) => {
                              setStoreForm((s) => ({ ...s, store_logo_url: url }));
                              setNotice("Logo AI dipasang. Klik 'Simpan Tetapan Kedai' untuk menyimpan.");
                            }}
                          />
                          <label className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-[#0F6B54] bg-white px-2.5 text-[11px] font-semibold text-[#0F6B54]">
                            <ImagePlus size={12} aria-hidden="true" />
                            {uploadingField === "logo" ? "Memuat naik…" : "Muat Naik Logo (R2)"}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="hidden"
                              onChange={(e) => void handleImageUpload(e, "logo")}
                            />
                          </label>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {storeForm.store_logo_url ? (
                          <img
                            src={storeForm.store_logo_url}
                            alt="Logo kedai"
                            className="size-10 shrink-0 rounded-lg border border-[#E5E3DC] object-cover"
                          />
                        ) : null}
                        <input
                          value={storeForm.store_logo_url}
                          onChange={(e) =>
                            setStoreForm((s) => ({ ...s, store_logo_url: e.target.value }))
                          }
                          placeholder="URL logo kedai (pilihan)"
                          className="h-9 flex-1 rounded-lg border border-[#E5E3DC] bg-white px-3 text-xs"
                        />
                      </div>
                    </div>

                    {/* Primary Brand Color */}
                    <div className="space-y-2">
                      <label className="text-[11px] font-medium text-[#52525B]">Warna Utama Jenama</label>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="color"
                          value={storeForm.primary_color}
                          onChange={(e) =>
                            setStoreForm((s) => ({ ...s, primary_color: e.target.value.toUpperCase() }))
                          }
                          aria-label="Pilih warna utama"
                          className="h-9 w-12 cursor-pointer rounded-lg border border-[#E5E3DC] bg-white p-0.5"
                        />
                        <input
                          value={storeForm.primary_color}
                          onChange={(e) =>
                            setStoreForm((s) => ({ ...s, primary_color: e.target.value }))
                          }
                          className="h-9 w-24 rounded-lg border border-[#E5E3DC] bg-white px-2.5 font-mono text-xs uppercase"
                        />
                        <div className="flex items-center gap-1.5">
                          {BRAND_SWATCHES.map((sw) => (
                            <button
                              key={sw.color}
                              type="button"
                              title={sw.label}
                              onClick={() => setStoreForm((s) => ({ ...s, primary_color: sw.color }))}
                              className={cx(
                                "size-6 cursor-pointer rounded-full border-2",
                                storeForm.primary_color.toUpperCase() === sw.color
                                  ? "border-[#111827] scale-110"
                                  : "border-white shadow-xs",
                              )}
                              style={{ backgroundColor: sw.color }}
                              aria-label={`Guna warna ${sw.label}`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-medium text-[#52525B]">Tajuk Hero</label>
                      <input
                        value={storeForm.hero_title}
                        onChange={(e) => setStoreForm((s) => ({ ...s, hero_title: e.target.value }))}
                        placeholder="Barangan Runcit Segar, Terus ke Dapur Anda"
                        className="mt-1 h-9 w-full rounded-lg border border-[#E5E3DC] bg-white px-3 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-[#52525B]">Penerangan Pendek Hero</label>
                      <input
                        value={storeForm.hero_subtitle}
                        onChange={(e) =>
                          setStoreForm((s) => ({ ...s, hero_subtitle: e.target.value }))
                        }
                        placeholder="Keperluan dapur dan barangan harian berkualiti untuk seisi keluarga."
                        className="mt-1 h-9 w-full rounded-lg border border-[#E5E3DC] bg-white px-3 text-xs"
                      />
                    </div>

                    {/* Hero Image Upload + AI Generator */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-[11px] font-medium text-[#52525B]">Gambar Banner Hero</label>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <SuiteAiImageButton
                            slot="hero"
                            projectId={selectedProjectId}
                            defaultSubject={
                              [storeForm.store_name.trim(), storeForm.hero_title.trim(), storeForm.hero_subtitle.trim()]
                                .filter(Boolean)
                                .join(" — ") || "fresh modern Malaysian store hero banner"
                            }
                            brandColor={storeForm.primary_color}
                            quota={aiQuota}
                            onQuotaRefresh={refreshAiQuota}
                            onSelectImage={(url) => {
                              setStoreForm((s) => ({ ...s, hero_image_url: url }));
                              setNotice("Gambar hero AI dipasang. Klik 'Simpan Tetapan Kedai' untuk menyimpan.");
                            }}
                          />
                          <label className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-[#0F6B54] bg-white px-2.5 text-[11px] font-semibold text-[#0F6B54]">
                            <ImagePlus size={12} aria-hidden="true" />
                            {uploadingField === "hero" ? "Memuat naik…" : "Muat Naik Hero (R2)"}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="hidden"
                              onChange={(e) => void handleImageUpload(e, "hero")}
                            />
                          </label>
                        </div>
                      </div>
                      <input
                        value={storeForm.hero_image_url}
                        onChange={(e) =>
                          setStoreForm((s) => ({ ...s, hero_image_url: e.target.value }))
                        }
                        placeholder="URL gambar hero (https://...)"
                        className="h-9 w-full rounded-lg border border-[#E5E3DC] bg-white px-3 text-xs"
                      />
                      {storeForm.hero_image_url ? (
                        <img
                          src={storeForm.hero_image_url}
                          alt="Pratonton hero"
                          className="h-28 w-full rounded-xl border border-[#E5E3DC] object-cover"
                        />
                      ) : null}
                    </div>

                    <div>
                      <label className="text-[11px] font-medium text-[#52525B]">Waktu Operasi</label>
                      <input
                        value={storeForm.operating_hours}
                        onChange={(e) =>
                          setStoreForm((s) => ({ ...s, operating_hours: e.target.value }))
                        }
                        placeholder="Isnin – Sabtu, 9.00 pagi – 6.00 petang"
                        className="mt-1 h-9 w-full rounded-lg border border-[#E5E3DC] bg-white px-3 text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-[#111827]">Penghantaran Malaysia (Shipping)</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] text-[#52525B]">Semenanjung (RM)</label>
                        <input
                          value={storeForm.shipping_west_rm}
                          onChange={(e) =>
                            setStoreForm((s) => ({ ...s, shipping_west_rm: e.target.value }))
                          }
                          className="mt-1 h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-[#52525B]">Sabah / Sarawak (RM)</label>
                        <input
                          value={storeForm.shipping_east_rm}
                          onChange={(e) =>
                            setStoreForm((s) => ({ ...s, shipping_east_rm: e.target.value }))
                          }
                          className="mt-1 h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs"
                        />
                      </div>
                    </div>
                    <input
                      value={storeForm.free_shipping_min_rm}
                      onChange={(e) =>
                        setStoreForm((s) => ({ ...s, free_shipping_min_rm: e.target.value }))
                      }
                      placeholder="Penghantaran percuma atas RM (pilihan, cth. 100.00)"
                      className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs"
                    />
                    <div className="flex flex-wrap gap-4 text-xs">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={storeForm.cod_enabled}
                          onChange={(e) =>
                            setStoreForm((s) => ({ ...s, cod_enabled: e.target.checked }))
                          }
                          className="accent-[#0F6B54]"
                        />
                        COD (Bayar semasa terima)
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={storeForm.pickup_enabled}
                          onChange={(e) =>
                            setStoreForm((s) => ({ ...s, pickup_enabled: e.target.checked }))
                          }
                          className="accent-[#0F6B54]"
                        />
                        Ambil Sendiri (Self-Pickup)
                      </label>
                    </div>
                    {storeForm.cod_enabled ? (
                      <div>
                        <label className="text-[11px] text-[#52525B]">Caj Tambahan COD (RM)</label>
                        <input
                          value={storeForm.cod_fee_rm}
                          onChange={(e) =>
                            setStoreForm((s) => ({ ...s, cod_fee_rm: e.target.value }))
                          }
                          className="mt-1 h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs"
                        />
                      </div>
                    ) : null}
                    {storeForm.pickup_enabled ? (
                      <textarea
                        rows={2}
                        value={storeForm.pickup_address}
                        onChange={(e) =>
                          setStoreForm((s) => ({ ...s, pickup_address: e.target.value }))
                        }
                        placeholder="Alamat pengambilan sendiri di kedai"
                        className="w-full rounded-lg border border-[#E5E3DC] px-3 py-2 text-xs"
                      />
                    ) : null}
                  </div>
                </div>

                {/* RIGHT COLUMN: WhatsApp, Payment Gateway BYO, Pixels */}
                <div className="space-y-4">
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-[#111827]">WhatsApp Order &amp; Sokongan</h3>
                    <input
                      value={storeForm.whatsapp_number}
                      onChange={(e) =>
                        setStoreForm((s) => ({ ...s, whatsapp_number: e.target.value }))
                      }
                      placeholder="No. WhatsApp (+60123456789)"
                      className="h-10 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs"
                    />
                    <label className="flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={storeForm.whatsapp_order_enabled}
                        onChange={(e) =>
                          setStoreForm((s) => ({ ...s, whatsapp_order_enabled: e.target.checked }))
                        }
                        className="accent-[#0F6B54]"
                      />
                      Aktifkan Tempah via WhatsApp &amp; Sokongan WhatsApp
                    </label>
                  </div>

                  <div className="space-y-3 pt-2">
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
                      <input
                        type="checkbox"
                        checked={storeForm.online_payment_enabled}
                        onChange={(e) =>
                          setStoreForm((s) => ({ ...s, online_payment_enabled: e.target.checked }))
                        }
                        className="accent-[#0F6B54]"
                      />
                      Aktifkan Pembayaran Online FPX / Kad
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={storeForm.payment_provider}
                        onChange={(e) =>
                          setStoreForm((s) => ({
                            ...s,
                            payment_provider: e.target.value as "toyyibpay" | "billplz",
                          }))
                        }
                        className="h-9 rounded-lg border border-[#E5E3DC] px-2.5 text-xs"
                      >
                        <option value="toyyibpay">ToyyibPay</option>
                        <option value="billplz">Billplz</option>
                      </select>
                      <label className="flex items-center gap-2 rounded-lg border border-[#E5E3DC] px-3 text-xs">
                        <input
                          type="checkbox"
                          checked={storeForm.payment_sandbox}
                          onChange={(e) =>
                            setStoreForm((s) => ({ ...s, payment_sandbox: e.target.checked }))
                          }
                          className="accent-[#0F6B54]"
                        />
                        Mod Sandbox
                      </label>
                    </div>
                    {storeForm.payment_provider === "toyyibpay" ? (
                      <>
                        <input
                          type="password"
                          value={storeForm.user_secret_key}
                          onChange={(e) =>
                            setStoreForm((s) => ({ ...s, user_secret_key: e.target.value }))
                          }
                          placeholder="ToyyibPay User Secret Key (biar kosong untuk kekal)"
                          className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs"
                        />
                        <input
                          value={storeForm.category_code}
                          onChange={(e) =>
                            setStoreForm((s) => ({ ...s, category_code: e.target.value }))
                          }
                          placeholder="ToyyibPay Category Code"
                          className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs"
                        />
                      </>
                    ) : (
                      <>
                        <input
                          type="password"
                          value={storeForm.api_key}
                          onChange={(e) => setStoreForm((s) => ({ ...s, api_key: e.target.value }))}
                          placeholder="Billplz API Secret Key (biar kosong untuk kekal)"
                          className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs"
                        />
                        <input
                          value={storeForm.collection_id}
                          onChange={(e) =>
                            setStoreForm((s) => ({ ...s, collection_id: e.target.value }))
                          }
                          placeholder="Billplz Collection ID"
                          className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs"
                        />
                        <input
                          type="password"
                          value={storeForm.x_signature_key}
                          onChange={(e) =>
                            setStoreForm((s) => ({ ...s, x_signature_key: e.target.value }))
                          }
                          placeholder="Billplz X-Signature Key"
                          className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs"
                        />
                      </>
                    )}
                  </div>

                  <div className="space-y-3 pt-2">
                    <h3 className="text-sm font-bold text-[#111827]">Tracking Pixel &amp; Analitik</h3>
                    <input
                      value={storeForm.meta_pixel_id}
                      onChange={(e) =>
                        setStoreForm((s) => ({ ...s, meta_pixel_id: e.target.value }))
                      }
                      placeholder="Meta Pixel ID (FB/IG)"
                      className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs"
                    />
                    <input
                      value={storeForm.tiktok_pixel_id}
                      onChange={(e) =>
                        setStoreForm((s) => ({ ...s, tiktok_pixel_id: e.target.value }))
                      }
                      placeholder="TikTok Pixel ID"
                      className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs"
                    />
                    <input
                      value={storeForm.ga4_measurement_id}
                      onChange={(e) =>
                        setStoreForm((s) => ({ ...s, ga4_measurement_id: e.target.value }))
                      }
                      placeholder="GA4 Measurement ID (G-...)"
                      className="h-9 w-full rounded-lg border border-[#E5E3DC] px-3 text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    className="mt-2 h-11 w-full cursor-pointer rounded-full bg-[#0F6B54] text-xs font-bold text-white hover:bg-[#0B5643]"
                  >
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
