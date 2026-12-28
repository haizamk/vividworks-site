import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  Check,
  Clock,
  CloudUpload,
  Image as ImageIcon,
  Layers,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Sparkles,
  Store,
  Trash2,
  X,
} from "lucide-react";
import { fetchAiRoutingQuota, type AiRoutingQuotaResponse } from "../../lib/aiRoutingApi.ts";
import { cx } from "../../lib/cx.ts";
import {
  buildWizardAiImageSpecs,
  findCategoryByName,
  validateWhatsappPhone,
  type WizardDraftState,
  type WizardProductItem,
} from "../../lib/wizardDraft.ts";
import { validateWizardImageFile } from "../../lib/wizardMediaStore.ts";
import { WizardCard, WizardField } from "./WizardFormControls.tsx";

const MAX_PRODUCTS = 10;

function SectionSideHeader({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-2.5 md:pr-2">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#E8F5EF] text-[#0B7A5C]">
        {icon}
      </span>
      <div>
        <h2 className="text-sm font-bold text-[#18181B]">{title}</h2>
        <p className="mt-0.5 text-xs leading-relaxed text-[#52525B]">{description}</p>
      </div>
    </div>
  );
}

export function StepContactAndContent({
  draft,
  fallbackImage,
  logoPreviewUrl,
  productImageUrls,
  onUpdateDraft,
  onUploadLogo,
  onRemoveLogo,
  onUploadProductImage,
  onRemoveProductImage,
}: {
  draft: WizardDraftState;
  fallbackImage: string;
  logoPreviewUrl: string | null;
  productImageUrls: Record<string, string>;
  onUpdateDraft: (patch: Partial<WizardDraftState>) => void;
  onUploadLogo: (file: File) => Promise<void>;
  onRemoveLogo: () => Promise<void>;
  onUploadProductImage: (productId: string, file: File) => Promise<void>;
  onRemoveProductImage: (productId: string) => Promise<void>;
}) {
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const editProductFileRef = useRef<HTMLInputElement | null>(null);
  const newProductFileRef = useRef<HTMLInputElement | null>(null);

  const [logoError, setLogoError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editImageError, setEditImageError] = useState<string | null>(null);

  const [addingProduct, setAddingProduct] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newFile, setNewFile] = useState<File | null>(null);
  const [newFilePreview, setNewFilePreview] = useState<string | null>(null);
  const [newProductError, setNewProductError] = useState<string | null>(null);
  const [aiQuota, setAiQuota] = useState<AiRoutingQuotaResponse | null>(null);
  const [aiQuotaLoading, setAiQuotaLoading] = useState(false);

  useEffect(() => {
    if (draft.mediaMode !== "ai_generate") return;
    let active = true;
    setAiQuotaLoading(true);
    fetchAiRoutingQuota()
      .then((res) => {
        if (!active) return;
        setAiQuota(res);
        const ledger = res.ledgers.find(
          (l) => l.bucket === "image_cycle" || l.bucket === "image_lifetime",
        );
        const remaining = ledger ? ledger.remaining : res.plan.image_quota_limit;
        const maxAllowed = Math.min(6, Math.max(0, remaining));
        if (maxAllowed > 0 && draft.aiImageCount > maxAllowed) {
          onUpdateDraft({ aiImageCount: maxAllowed });
        }
      })
      .catch(() => {
        if (!active) return;
        setAiQuota(null);
      })
      .finally(() => {
        if (active) setAiQuotaLoading(false);
      });
    return () => {
      active = false;
    };
  }, [draft.mediaMode]); // eslint-disable-line react-hooks/exhaustive-deps

  const imageLedger = aiQuota?.ledgers.find(
    (l) => l.bucket === "image_cycle" || l.bucket === "image_lifetime",
  );
  const imageLimit = aiQuota ? aiQuota.plan.image_quota_limit : 6;
  const imageRemaining = aiQuota
    ? imageLedger
      ? imageLedger.remaining
      : imageLimit
    : 6;
  const maxAiSelectable = Math.min(6, Math.max(0, imageRemaining));
  const selectedAiCount =
    maxAiSelectable === 0
      ? 0
      : Math.min(maxAiSelectable, Math.max(1, draft.aiImageCount || 2));
  const plannedAiSlots = buildWizardAiImageSpecs(draft, selectedAiCount);

  const selectedCategoryObj = findCategoryByName(draft.businessCategory);
  const displayBusinessName =
    selectedCategoryObj?.sampleTitle ?? (draft.businessName.trim() || "Dapur Warisan Selera");

  const whatsappValidation = draft.whatsappOrderEnabled
    ? validateWhatsappPhone(draft.whatsappPhone)
    : { valid: true };

  async function handleLogoFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const check = validateWizardImageFile(file);
    if (!check.valid) {
      setLogoError(check.error ?? "Fail logo tidak sah.");
      return;
    }
    setLogoError(null);
    await onUploadLogo(file);
  }

  function startEditProduct(item: WizardProductItem) {
    setAddingProduct(false);
    setEditingId(item.id);
    setEditName(item.name);
    setEditDesc(item.description);
    setEditImageError(null);
  }

  function saveEditProduct(id: string) {
    const trimmedName = editName.trim();
    if (!trimmedName) return;
    const nextProducts = draft.products.map((p) =>
      p.id === id ? { ...p, name: trimmedName, description: editDesc.trim() } : p,
    );
    onUpdateDraft({ products: nextProducts });
    setEditingId(null);
    setEditName("");
    setEditDesc("");
    setEditImageError(null);
  }

  async function handleEditProductImage(productId: string, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const check = validateWizardImageFile(file);
    if (!check.valid) {
      setEditImageError(check.error ?? "Fail gambar tidak sah.");
      return;
    }
    setEditImageError(null);
    await onUploadProductImage(productId, file);
  }

  async function deleteProduct(id: string) {
    await onRemoveProductImage(id);
    const nextProducts = draft.products.filter((p) => p.id !== id);
    onUpdateDraft({ products: nextProducts });
    if (editingId === id) {
      setEditingId(null);
    }
  }

  function handleNewProductFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const check = validateWizardImageFile(file);
    if (!check.valid) {
      setNewProductError(check.error ?? "Fail gambar tidak sah.");
      return;
    }
    setNewProductError(null);
    setNewFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setNewFilePreview(typeof reader.result === "string" ? reader.result : null);
    };
    reader.readAsDataURL(file);
  }

  async function commitAddProduct() {
    if (draft.products.length >= MAX_PRODUCTS) return;
    const trimmedName = newName.trim();
    if (!trimmedName) {
      setNewProductError("Sila masukkan nama produk atau perkhidmatan.");
      return;
    }
    const id = `prod-${Date.now()}`;
    const nextItem: WizardProductItem = {
      id,
      name: trimmedName,
      description: newDesc.trim(),
    };
    onUpdateDraft({ products: [...draft.products, nextItem] });
    if (newFile) {
      await onUploadProductImage(id, newFile);
    }
    setAddingProduct(false);
    setNewName("");
    setNewDesc("");
    setNewFile(null);
    setNewFilePreview(null);
    setNewProductError(null);
  }

  function cancelAddProduct() {
    setAddingProduct(false);
    setNewName("");
    setNewDesc("");
    setNewFile(null);
    setNewFilePreview(null);
    setNewProductError(null);
  }

  return (
    <div className="space-y-4">
      {/* Top Hero Header matching mockup */}
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
        <img
          src="/wizard/contact-hero.svg"
          alt="Ilustrasi hubungan dan WhatsApp"
          className="h-24 w-32 shrink-0 object-contain sm:h-28 sm:w-40"
        />
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-[#18181B] sm:text-[1.85rem]">
            Hubungan, WhatsApp &amp; Kandungan Website
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[#52525B]">
            Tetapkan cara pelanggan menghubungi kamu dan kandungan yang ingin dipaparkan.
          </p>
        </div>
      </div>

      {/* 1. Maklumat Hubungan */}
      <WizardCard className="p-4 sm:p-5">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[11.5rem_minmax(0,1fr)]">
          <SectionSideHeader
            icon={<Phone size={15} aria-hidden="true" />}
            title="Maklumat Hubungan"
            description="Maklumat asas untuk pelanggan menghubungi perniagaan kamu."
          />
          <div className="grid min-w-0 gap-3 sm:grid-cols-3">
            <WizardField id="wizard-office-phone" label="Nombor Telefon">
              <div className="relative">
                <Phone
                  size={14}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#71717A]"
                  aria-hidden="true"
                />
                <input
                  id="wizard-office-phone"
                  type="text"
                  value={draft.officePhone}
                  onChange={(e) => onUpdateDraft({ officePhone: e.target.value })}
                  placeholder="+60 12-345 6789"
                  className="w-full rounded-xl border border-[#DDD9D0] bg-white py-2 pr-3 pl-8 text-xs text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#0B7A5C] focus:ring-2 focus:ring-[#0B7A5C]/15 focus:outline-none"
                />
              </div>
            </WizardField>

            <WizardField id="wizard-contact-email" label="Alamat E-mel">
              <div className="relative">
                <Mail
                  size={14}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#71717A]"
                  aria-hidden="true"
                />
                <input
                  id="wizard-contact-email"
                  type="email"
                  value={draft.contactEmail}
                  onChange={(e) => onUpdateDraft({ contactEmail: e.target.value })}
                  placeholder="nama@perniagaan.com"
                  className="w-full rounded-xl border border-[#DDD9D0] bg-white py-2 pr-3 pl-8 text-xs text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#0B7A5C] focus:ring-2 focus:ring-[#0B7A5C]/15 focus:outline-none"
                />
              </div>
            </WizardField>

            <WizardField id="wizard-operating-hours" label="Waktu Operasi">
              <div className="relative">
                <Clock
                  size={14}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#71717A]"
                  aria-hidden="true"
                />
                <input
                  id="wizard-operating-hours"
                  type="text"
                  value={draft.operatingHours}
                  onChange={(e) => onUpdateDraft({ operatingHours: e.target.value })}
                  placeholder="Isnin – Sabtu, 9.00 pagi – 6.00 petang"
                  className="w-full rounded-xl border border-[#DDD9D0] bg-white py-2 pr-3 pl-8 text-xs text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#0B7A5C] focus:ring-2 focus:ring-[#0B7A5C]/15 focus:outline-none"
                />
              </div>
            </WizardField>
          </div>
        </div>
      </WizardCard>

      {/* 2. Logo Perniagaan */}
      <WizardCard className="p-4 sm:p-5">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[11.5rem_minmax(0,1fr)]">
          <SectionSideHeader
            icon={<ImageIcon size={15} aria-hidden="true" />}
            title="Logo Perniagaan"
            description="Muat naik logo untuk dipaparkan di website kamu."
          />
          <div className="min-w-0 space-y-3">
            {/* Checkbox 1: Show Logo */}
            <label className="flex cursor-pointer items-start gap-2.5">
              <input
                id="wizard-show-logo"
                type="checkbox"
                checked={draft.showLogo}
                onChange={(e) => {
                  const checked = e.target.checked;
                  onUpdateDraft({
                    showLogo: checked,
                    noLogo: checked ? false : draft.noLogo,
                  });
                }}
                className="mt-0.5 size-4 rounded border-[#DDD9D0] accent-[#0B7A5C]"
              />
              <div>
                <span className="block text-sm font-semibold text-[#18181B]">
                  Saya mahu memaparkan logo perniagaan di website
                </span>
                <span className="block text-xs text-[#71717A]">
                  Jika tidak ditandakan, nama perniagaan akan digunakan sebagai identiti website.
                </span>
              </div>
            </label>

            {/* Conditional Upload & Preview Box when showLogo is checked */}
            {draft.showLogo ? (
              <div className="space-y-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoFileChange}
                  className="sr-only"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#C7C2B8] bg-[#FAF9F6] px-4 py-4 text-center transition hover:border-[#0B7A5C] hover:bg-[#EDF7F2]/50"
                  >
                    <CloudUpload size={22} className="text-[#0B7A5C]" aria-hidden="true" />
                    <span className="mt-1.5 text-xs font-bold text-[#18181B]">
                      {logoPreviewUrl ? "Ganti logo" : "Muat naik logo"}
                    </span>
                    <span className="mt-0.5 text-[11px] text-[#71717A]">
                      PNG, JPG atau WEBP • Maksimum 5 MB
                    </span>
                  </button>

                  <div className="relative flex flex-col items-center justify-center rounded-xl border border-[#DDD9D0] bg-[#FAF9F6] px-4 py-3 text-center">
                    {logoPreviewUrl ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void onRemoveLogo()}
                          aria-label="Buang logo"
                          className="absolute top-2 right-2 grid size-7 cursor-pointer place-items-center rounded-lg border border-[#DDD9D0] bg-white text-[#71717A] transition hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                        <img
                          src={logoPreviewUrl}
                          alt="Pratonton logo perniagaan"
                          className="max-h-12 max-w-[140px] object-contain"
                        />
                        <span className="mt-1.5 truncate text-xs font-bold text-[#18181B]">
                          {draft.logoFileName ?? displayBusinessName}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="grid size-10 place-items-center rounded-xl bg-[#E8F5EF] text-[#0B7A5C]">
                          <Store size={20} aria-hidden="true" />
                        </span>
                        <span className="mt-1.5 text-xs font-bold text-[#18181B]">
                          {displayBusinessName}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                {logoError ? (
                  <p role="alert" className="text-xs font-semibold text-red-600">
                    {logoError}
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* Checkbox 2: No Logo */}
            <label className="flex cursor-pointer items-center gap-2.5 pt-0.5">
              <input
                id="wizard-no-logo"
                type="checkbox"
                checked={draft.noLogo}
                onChange={(e) => {
                  const checked = e.target.checked;
                  onUpdateDraft({
                    noLogo: checked,
                    showLogo: checked ? false : draft.showLogo,
                  });
                }}
                className="size-4 rounded border-[#DDD9D0] accent-[#0B7A5C]"
              />
              <span className="text-xs font-medium text-[#52525B]">
                Saya tidak mempunyai logo — gunakan nama perniagaan sahaja
              </span>
            </label>
          </div>
        </div>
      </WizardCard>

      {/* 3. WhatsApp & Tindakan Pelanggan */}
      <WizardCard className="p-4 sm:p-5">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[11.5rem_minmax(0,1fr)]">
          <SectionSideHeader
            icon={<MessageCircle size={15} aria-hidden="true" />}
            title="WhatsApp & Tindakan Pelanggan"
            description="Sediakan nombor WhatsApp dan teks butang untuk pelanggan."
          />
          <div className="min-w-0 space-y-3">
            {/* Toggle Switch */}
            <div className="flex items-center gap-2.5">
              <button
                id="wizard-wa-toggle"
                type="button"
                role="switch"
                aria-checked={draft.whatsappOrderEnabled}
                onClick={() =>
                  onUpdateDraft({ whatsappOrderEnabled: !draft.whatsappOrderEnabled })
                }
                className={cx(
                  "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B7A5C]",
                  draft.whatsappOrderEnabled ? "bg-[#0B7A5C]" : "bg-[#D4D0C7]",
                )}
              >
                <span
                  className={cx(
                    "inline-block size-4 rounded-full bg-white shadow-xs transition-transform",
                    draft.whatsappOrderEnabled ? "translate-x-4.5" : "translate-x-0.5",
                  )}
                />
              </button>
              <label
                htmlFor="wizard-wa-toggle"
                className="cursor-pointer text-sm font-semibold text-[#18181B]"
              >
                Aktifkan WhatsApp di website
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <WizardField
                id="wizard-whatsapp"
                label="Nombor WhatsApp"
                required={draft.whatsappOrderEnabled}
              >
                <div className="relative">
                  <MessageCircle
                    size={14}
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#0B7A5C]"
                    aria-hidden="true"
                  />
                  <input
                    id="wizard-whatsapp"
                    type="text"
                    disabled={!draft.whatsappOrderEnabled}
                    value={draft.whatsappPhone}
                    onChange={(e) => onUpdateDraft({ whatsappPhone: e.target.value })}
                    placeholder="+60 12-345 6789"
                    className={cx(
                      "w-full rounded-xl border bg-white py-2 pr-3 pl-8 text-xs text-[#18181B] placeholder:text-[#A1A1AA] focus:outline-none",
                      !draft.whatsappOrderEnabled
                        ? "cursor-not-allowed border-[#E5E3DC] bg-[#FAF9F6] text-[#A1A1AA]"
                        : whatsappValidation.valid
                          ? "border-[#DDD9D0] focus:border-[#0B7A5C] focus:ring-2 focus:ring-[#0B7A5C]/15"
                          : "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200",
                    )}
                  />
                </div>
              </WizardField>

              <WizardField
                id="wizard-cta"
                label="Teks Butang WhatsApp"
                required={draft.whatsappOrderEnabled}
              >
                <input
                  id="wizard-cta"
                  type="text"
                  disabled={!draft.whatsappOrderEnabled}
                  value={draft.ctaButtonText}
                  onChange={(e) => onUpdateDraft({ ctaButtonText: e.target.value })}
                  placeholder="Tempah via WhatsApp"
                  className={cx(
                    "w-full rounded-xl border bg-white px-3 py-2 text-xs text-[#18181B] placeholder:text-[#A1A1AA] focus:outline-none",
                    !draft.whatsappOrderEnabled
                      ? "cursor-not-allowed border-[#E5E3DC] bg-[#FAF9F6] text-[#A1A1AA]"
                      : "border-[#DDD9D0] focus:border-[#0B7A5C] focus:ring-2 focus:ring-[#0B7A5C]/15",
                  )}
                />
              </WizardField>

              <div className="space-y-1">
                <span className="block text-[11px] font-medium text-[#71717A]">
                  Pratonton Butang
                </span>
                <div
                  className={cx(
                    "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-xs transition",
                    draft.whatsappOrderEnabled
                      ? "bg-[#0B7A5C]"
                      : "bg-[#A1A1AA] opacity-60",
                  )}
                >
                  <MessageCircle size={13} aria-hidden="true" />
                  <span className="whitespace-nowrap">
                    {draft.ctaButtonText.trim() || "Tempah via WhatsApp"}
                  </span>
                </div>
              </div>
            </div>

            {draft.whatsappOrderEnabled && !whatsappValidation.valid ? (
              <p role="alert" className="text-xs font-semibold text-red-600">
                {whatsappValidation.error}
              </p>
            ) : null}
          </div>
        </div>
      </WizardCard>

      {/* 4. Produk & Perkhidmatan */}
      <WizardCard className="p-4 sm:p-5">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[11.5rem_minmax(0,1fr)]">
          <SectionSideHeader
            icon={<Layers size={15} aria-hidden="true" />}
            title="Produk & Perkhidmatan"
            description="Senaraikan produk atau perkhidmatan utama (hingga 10 item)."
          />
          <div className="min-w-0 space-y-2.5">
            {draft.products.map((item) => {
              const isEditing = editingId === item.id;
              const thumbSrc = productImageUrls[item.id] ?? fallbackImage;

              if (isEditing) {
                return (
                  <div
                    key={item.id}
                    className="space-y-2.5 rounded-xl border border-[#0B7A5C] bg-[#EDF7F2]/50 p-3"
                  >
                    <input
                      ref={editProductFileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => void handleEditProductImage(item.id, e)}
                      className="sr-only"
                    />
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        aria-label="Nama produk"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Nama produk / perkhidmatan"
                        className="rounded-lg border border-[#DDD9D0] bg-white px-3 py-1.5 text-xs font-semibold text-[#18181B] focus:border-[#0B7A5C] focus:outline-none"
                      />
                      <input
                        type="text"
                        aria-label="Penerangan ringkas produk"
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        placeholder="Penerangan ringkas"
                        className="rounded-lg border border-[#DDD9D0] bg-white px-3 py-1.5 text-xs text-[#18181B] focus:border-[#0B7A5C] focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => editProductFileRef.current?.click()}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DDD9D0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#18181B] hover:bg-[#FAF9F6]"
                        >
                          <CloudUpload size={12} aria-hidden="true" />
                          {productImageUrls[item.id] ? "Ganti gambar" : "Muat naik gambar"}
                        </button>
                        {productImageUrls[item.id] ? (
                          <button
                            type="button"
                            onClick={() => void onRemoveProductImage(item.id)}
                            className="cursor-pointer text-[11px] font-semibold text-red-600 hover:underline"
                          >
                            Buang gambar
                          </button>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => saveEditProduct(item.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#0B7A5C] px-3 py-1 text-xs font-bold text-white hover:bg-[#059669]"
                        >
                          <Check size={13} aria-hidden="true" />
                          Simpan
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#DDD9D0] bg-white px-2.5 py-1 text-xs font-semibold text-[#52525B] hover:bg-[#FAF9F6]"
                        >
                          <X size={13} aria-hidden="true" />
                          Batal
                        </button>
                      </div>
                    </div>
                    {editImageError ? (
                      <p role="alert" className="text-xs font-semibold text-red-600">
                        {editImageError}
                      </p>
                    ) : null}
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#EFECE6] bg-white px-2.5 py-2 transition hover:border-[#DDD9D0]"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <img
                      src={thumbSrc}
                      alt={item.name}
                      className="h-10 w-14 shrink-0 rounded-lg border border-[#EFECE6] object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#18181B]">{item.name}</p>
                      <p className="truncate text-[11px] text-[#71717A]">
                        {item.description || "Tiada penerangan ringkas."}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEditProduct(item)}
                      aria-label={`Edit produk ${item.name}`}
                      className="grid size-7 cursor-pointer place-items-center rounded-lg text-[#71717A] transition hover:bg-[#F5F4F0] hover:text-[#18181B]"
                    >
                      <Pencil size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteProduct(item.id)}
                      aria-label={`Padam produk ${item.name}`}
                      className="grid size-7 cursor-pointer place-items-center rounded-lg text-[#71717A] transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}

            {addingProduct ? (
              <div className="space-y-2.5 rounded-xl border border-[#0B7A5C] bg-[#EDF7F2]/50 p-3">
                <input
                  ref={newProductFileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleNewProductFile}
                  className="sr-only"
                />
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    id="wizard-new-product-name"
                    type="text"
                    value={newName}
                    autoFocus
                    onChange={(e) => {
                      setNewName(e.target.value);
                      setNewProductError(null);
                    }}
                    placeholder="Nama produk / perkhidmatan"
                    className="rounded-lg border border-[#DDD9D0] bg-white px-3 py-1.5 text-xs font-semibold text-[#18181B] focus:border-[#0B7A5C] focus:outline-none"
                  />
                  <input
                    id="wizard-new-product-desc"
                    type="text"
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Penerangan ringkas"
                    className="rounded-lg border border-[#DDD9D0] bg-white px-3 py-1.5 text-xs text-[#18181B] focus:border-[#0B7A5C] focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => newProductFileRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DDD9D0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#18181B] hover:bg-[#FAF9F6]"
                    >
                      <CloudUpload size={12} aria-hidden="true" />
                      {newFile ? "Tukar gambar" : "Muat naik gambar (pilihan)"}
                    </button>
                    {newFilePreview ? (
                      <img
                        src={newFilePreview}
                        alt="Pratonton gambar produk"
                        className="h-7 w-9 rounded border border-[#DDD9D0] object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void commitAddProduct()}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#0B7A5C] px-3 py-1 text-xs font-bold text-white hover:bg-[#059669]"
                    >
                      <Check size={13} aria-hidden="true" />
                      Tambah
                    </button>
                    <button
                      type="button"
                      onClick={cancelAddProduct}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#DDD9D0] bg-white px-2.5 py-1 text-xs font-semibold text-[#52525B] hover:bg-[#FAF9F6]"
                    >
                      <X size={13} aria-hidden="true" />
                      Batal
                    </button>
                  </div>
                </div>
                {newProductError ? (
                  <p role="alert" className="text-xs font-semibold text-red-600">
                    {newProductError}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={draft.products.length >= MAX_PRODUCTS || addingProduct}
                onClick={() => {
                  setEditingId(null);
                  setAddingProduct(true);
                }}
                className={cx(
                  "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition",
                  draft.products.length >= MAX_PRODUCTS
                    ? "cursor-not-allowed border-[#E5E3DC] bg-[#FAF9F6] text-[#A1A1AA]"
                    : "cursor-pointer border-[#0B7A5C] bg-white text-[#0B7A5C] hover:bg-[#EDF7F2]",
                )}
              >
                <Plus size={14} aria-hidden="true" />
                Tambah Produk / Perkhidmatan
              </button>
              <span className="text-xs font-medium text-[#71717A]">
                {draft.products.length >= MAX_PRODUCTS
                  ? `Had maksimum ${MAX_PRODUCTS} item dicapai`
                  : `Sehingga ${MAX_PRODUCTS} item (${draft.products.length}/${MAX_PRODUCTS})`}
              </span>
            </div>
          </div>
        </div>
      </WizardCard>

      {/* 5. Imej Website */}
      <WizardCard className="p-4 sm:p-5">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[11.5rem_minmax(0,1fr)]">
          <SectionSideHeader
            icon={<ImageIcon size={15} aria-hidden="true" />}
            title="Imej Website"
            description="Pilih sumber imej untuk website kamu."
          />
          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            {/* Pilihan A: Imej kategori */}
            <button
              type="button"
              aria-pressed={draft.mediaMode === "library"}
              onClick={() => onUpdateDraft({ mediaMode: "library" })}
              className={cx(
                "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition",
                draft.mediaMode === "library"
                  ? "border-[#0B7A5C] bg-[#EDF7F2] ring-1 ring-[#0B7A5C]"
                  : "border-[#DDD9D0] bg-white hover:border-[#0B7A5C]/50",
              )}
            >
              <span
                className={cx(
                  "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border",
                  draft.mediaMode === "library"
                    ? "border-[#0B7A5C] bg-white"
                    : "border-[#D4D0C7] bg-white",
                )}
              >
                {draft.mediaMode === "library" ? (
                  <span className="size-2 rounded-full bg-[#0B7A5C]" />
                ) : null}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <ImageIcon
                    size={15}
                    className={draft.mediaMode === "library" ? "text-[#0B7A5C]" : "text-[#52525B]"}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-bold text-[#18181B]">Imej kategori</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#52525B]">
                  Gunakan koleksi imej yang sesuai dengan aktiviti perniagaan.
                </p>
              </div>
            </button>

            {/* Pilihan B: Jana imej AI */}
            <button
              type="button"
              aria-pressed={draft.mediaMode === "ai_generate"}
              onClick={() => onUpdateDraft({ mediaMode: "ai_generate" })}
              className={cx(
                "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition",
                draft.mediaMode === "ai_generate"
                  ? "border-[#0B7A5C] bg-[#EDF7F2] ring-1 ring-[#0B7A5C]"
                  : "border-[#DDD9D0] bg-white hover:border-[#0B7A5C]/50",
              )}
            >
              <span
                className={cx(
                  "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border",
                  draft.mediaMode === "ai_generate"
                    ? "border-[#0B7A5C] bg-white"
                    : "border-[#D4D0C7] bg-white",
                )}
              >
                {draft.mediaMode === "ai_generate" ? (
                  <span className="size-2 rounded-full bg-[#0B7A5C]" />
                ) : null}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Sparkles
                    size={15}
                    className={
                      draft.mediaMode === "ai_generate" ? "text-[#0B7A5C]" : "text-[#52525B]"
                    }
                    aria-hidden="true"
                  />
                  <span className="text-xs font-bold text-[#18181B]">Jana imej AI</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#52525B]">
                  Tertakluk kepada kuota pakej.
                </p>
              </div>
            </button>
          </div>

          {draft.mediaMode === "ai_generate" ? (
            <div className="mt-3 rounded-xl border border-[#0B7A5C]/25 bg-[#F4FBF8] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#18181B]">
                  Bilangan imej AI untuk dijana sekarang
                </p>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0B7A5C] ring-1 ring-[#0B7A5C]/20">
                  {aiQuotaLoading
                    ? "Menyemak kuota…"
                    : aiQuota
                      ? `Baki kuota: ${imageRemaining} / ${imageLimit} (${aiQuota.plan.name})`
                      : "Maksimum 6 imej / janaan"}
                </span>
              </div>

              {maxAiSelectable > 0 ? (
                <>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {Array.from({ length: maxAiSelectable }, (_, idx) => idx + 1).map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={selectedAiCount === n}
                        onClick={() => onUpdateDraft({ aiImageCount: n })}
                        className={cx(
                          "cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                          selectedAiCount === n
                            ? "border-[#0B7A5C] bg-[#0B7A5C] text-white"
                            : "border-[#DDD9D0] bg-white text-[#18181B] hover:border-[#0B7A5C]/60",
                        )}
                      >
                        {n} imej
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] text-[#52525B]">
                    Slot akan dijana:{" "}
                    <span className="font-semibold text-[#18181B]">
                      {plannedAiSlots.map((s) => s.slotLabel).join(", ")}
                    </span>
                  </p>
                </>
              ) : (
                <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                  Baki kuota imej AI anda ialah 0. Pilih <strong>Imej kategori</strong> atau naik
                  taraf pelan untuk menjana imej AI tambahan.
                </p>
              )}

              <p className="mt-2 text-[11px] text-[#52525B]">
                Anda boleh menjana imej AI tambahan bila-bila masa selepas ini di menu{" "}
                <strong className="text-[#18181B]">Penjana AI</strong> selagi kuota pelan masih
                berbaki.
              </p>
            </div>
          ) : null}
        </div>
      </WizardCard>
    </div>
  );
}
