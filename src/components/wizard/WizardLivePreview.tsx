import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Globe,
  HelpCircle,
  Leaf,
  Mail,
  MapPin,
  MessageCircle,
  Monitor,
  Phone,
  Smartphone,
  Sparkles,
  Truck,
  UtensilsCrossed,
  Users,
} from "lucide-react";
import type { TemplateItem } from "../../data/templates.ts";
import { cx } from "../../lib/cx.ts";
import {
  WIZARD_BUTTON_SHAPES,
  WIZARD_COLOR_THEMES,
  WIZARD_FONT_STYLES,
  findCategoryByName,
  type WizardDraftState,
} from "../../lib/wizardDraft.ts";

export function WizardLivePreview({
  draft,
  template,
  logoPreviewUrl = null,
  productImageUrls = {},
  renderedHtml = null,
}: {
  draft: WizardDraftState;
  template: TemplateItem;
  logoPreviewUrl?: string | null;
  productImageUrls?: Record<string, string>;
  renderedHtml?: string | null;
}) {
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("desktop");

  const isStepTwoOrLater = draft.step >= 1;
  const isStepThreeOrLater = draft.step >= 2;
  const isStepFourOrLater = draft.step >= 3;

  const selectedCategoryObj = findCategoryByName(draft.businessCategory);
  const hasSelectedCategory = Boolean(selectedCategoryObj);
  const colorTheme = WIZARD_COLOR_THEMES.find((c) => c.id === draft.colorTheme) ?? WIZARD_COLOR_THEMES[0]!;
  const fontStyleObj = WIZARD_FONT_STYLES.find((f) => f.id === draft.fontStyle) ?? WIZARD_FONT_STYLES[0]!;
  const buttonShape = WIZARD_BUTTON_SHAPES.find((b) => b.id === draft.buttonShape) ?? WIZARD_BUTTON_SHAPES[1]!;

  const displayCategoryName =
    draft.businessCategory === "Lain-lain" && draft.customCategory.trim()
      ? draft.customCategory.trim()
      : draft.businessCategory;

  const sampleTitle = isStepTwoOrLater
    ? draft.businessName.trim() || selectedCategoryObj?.sampleTitle || "Dapur Warisan Selera"
    : selectedCategoryObj?.sampleTitle ?? (draft.businessName.trim() || "Dapur Warisan Selera");

  const sampleEyebrow = selectedCategoryObj?.sampleEyebrow ?? "RESTORAN & KATERING";
  const sampleTagline = selectedCategoryObj?.sampleTagline ?? "Laman web profesional untuk perniagaan anda.";
  const sampleCta =
    isStepThreeOrLater && draft.ctaButtonText.trim()
      ? draft.ctaButtonText.trim()
      : selectedCategoryObj?.sampleCta ?? "Tempah via WhatsApp";
  const sampleSectionTitle = selectedCategoryObj?.sampleSectionTitle ?? "Menu Pilihan Kami";
  const sampleItems = selectedCategoryObj?.sampleItems ?? ["Nasi Ayam Berempah", "Mee Goreng Mamak", "Set Nasi Lemak"];

  const activeTagline =
    isStepTwoOrLater && draft.tagline.trim() ? draft.tagline.trim() : sampleTagline;
  const activeDescription =
    isStepTwoOrLater
      ? draft.servicesSummary.trim() ||
        "Penerangan ringkas perniagaan anda akan dipaparkan di sini secara langsung."
      : null;
  const activeLocation = isStepTwoOrLater ? draft.location.trim() : "";

  const userSellingPoints = isStepTwoOrLater
    ? draft.sellingPoints.map((p) => p.trim()).filter(Boolean)
    : [];

  const featureColumns =
    userSellingPoints.length > 0
      ? userSellingPoints.slice(0, 3).map((point, index) => ({
          icon: index === 0 ? "leaf" : index === 1 ? "coins" : "truck",
          title: point,
          subtitle: null as string | null,
        }))
      : [
          { icon: "utensils", title: "Kualiti Terjamin", subtitle: "Pilihan pelanggan" },
          { icon: "leaf", title: "Dipercayai", subtitle: "Servis mesra" },
          { icon: "users", title: "Mudah Hubungi", subtitle: "Terus ke WhatsApp" },
        ];

  const extraSellingPoints = userSellingPoints.slice(3, 5);

  const showWhatsappCta = !isStepThreeOrLater || draft.whatsappOrderEnabled;
  const showUploadedLogo = Boolean(draft.showLogo && !draft.noLogo && logoPreviewUrl);

  const previewProducts = isStepThreeOrLater
    ? draft.products.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        image: productImageUrls[p.id] ?? template.image,
      }))
    : sampleItems.map((name, idx) => ({
        id: `sample-${idx}`,
        name,
        description: "",
        image: template.image,
      }));

  const showSection = (id: keyof WizardDraftState["sections"]) =>
    !isStepFourOrLater || Boolean(draft.sections[id]);

  const frameStyle = isStepFourOrLater
    ? {
        fontFamily: fontStyleObj.fontFamily,
        backgroundColor: colorTheme.bgHex,
        color: colorTheme.textHex,
      }
    : undefined;

  const isDarkPreview = isStepFourOrLater && Boolean(colorTheme.isDarkSurface);

  const previewCardBody = (
    <div className="space-y-3.5">
      {/* Header matching mockup */}
      {isStepTwoOrLater ? (
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="size-2 shrink-0 rounded-full bg-[#059669]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[#18181B]">Pratonton Website Langsung</h2>
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-[#52525B]">
              {isStepFourOrLater
                ? "Kandungan berubah mengikut pilihan reka bentuk."
                : "Kandungan berubah mengikut maklumat yang anda isi."}
            </p>
          </div>
          <div className="hidden shrink-0 items-center gap-1 sm:flex">
            <button
              type="button"
              onClick={() => setPreviewMode("desktop")}
              aria-label="Paparan desktop"
              aria-pressed={previewMode === "desktop"}
              className={cx(
                "grid size-8 cursor-pointer place-items-center rounded-lg border transition",
                previewMode === "desktop"
                  ? "border-[#0B7A5C] bg-[#ECFDF5] text-[#0B7A5C]"
                  : "border-[#DDD9D0] bg-white text-[#52525B] hover:bg-[#FAF9F6]",
              )}
            >
              <Monitor size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode("mobile")}
              aria-label="Paparan telefon"
              aria-pressed={previewMode === "mobile"}
              className={cx(
                "grid size-8 cursor-pointer place-items-center rounded-lg border transition",
                previewMode === "mobile"
                  ? "border-[#0B7A5C] bg-[#ECFDF5] text-[#0B7A5C]"
                  : "border-[#DDD9D0] bg-white text-[#52525B] hover:bg-[#FAF9F6]",
              )}
            >
              <Smartphone size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-2.5">
          <Monitor size={18} className="mt-0.5 shrink-0 text-[#0B7A5C]" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-bold text-[#18181B]">Contoh website untuk aktiviti ini</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
              {hasSelectedCategory ? (
                <>
                  Ini ialah contoh reka bentuk website untuk aktiviti{" "}
                  <strong className="font-semibold text-[#18181B]">{displayCategoryName}</strong>. Reka bentuk sebenar akan dihasilkan mengikut maklumat dan pilihan anda.
                </>
              ) : (
                "Pilih aktiviti perniagaan anda di sebelah kiri untuk melihat contoh reka bentuk website yang sepadan dengan industri anda."
              )}
            </p>
          </div>
        </div>
      )}

      {isStepTwoOrLater ? (
        <div
          data-testid="wizard-preview-subdomain-url"
          className="flex items-center gap-1.5 rounded-lg border border-[#EFECE6] bg-[#FAF9F6] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#0B7A5C]"
        >
          <Globe size={12} className="shrink-0" aria-hidden="true" />
          <span className="truncate">
            https://{draft.slug.trim() || "nama-perniagaan"}.gosme.my
          </span>
          <span
            title="Alamat ini akan aktif selepas laman diterbitkan di Editor"
            className="ml-auto shrink-0 rounded-full bg-amber-100 px-2 py-0.5 font-sans text-[10px] font-semibold text-amber-900"
          >
            Draf
          </span>
        </div>
      ) : null}

      {!hasSelectedCategory && !isStepTwoOrLater ? (
        <div className="rounded-xl border border-dashed border-[#C7C2B8] bg-[#FAF9F6] p-6 text-center">
          <Sparkles size={22} className="mx-auto text-[#0B7A5C]" aria-hidden="true" />
          <p className="mt-2 text-xs font-bold tracking-wide text-[#0B7A5C] uppercase">
            Menunggu Pilihan Aktiviti
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
            Klik mana-mana kad kategori di sebelah kiri untuk melihat pratonton contoh website yang sesuai.
          </p>
        </div>
      ) : renderedHtml ? (
        <div
          className={cx(
            "overflow-hidden rounded-xl border border-[#0B7A5C]/40 bg-white shadow-xs transition-all",
            previewMode === "mobile" ? "mx-auto max-w-[290px]" : "w-full",
          )}
        >
          <div className="flex items-center justify-between border-b border-[#EFECE6] bg-[#EDF7F2] px-3 py-1.5 text-[10px] font-bold text-[#0B7A5C]">
            <span>Hasil Render Sebenar</span>
            <span>{previewMode === "mobile" ? "Telefon" : "Desktop"}</span>
          </div>
          <iframe
            srcDoc={renderedHtml}
            title="Pratonton website sebenar selepas render"
            sandbox="allow-scripts"
            className="h-[460px] w-full border-0 bg-white"
          />
        </div>
      ) : (
        /* Website Example Frame */
        <div
          style={frameStyle}
          className={cx(
            "overflow-hidden rounded-xl border border-[#DDD9D0] shadow-xs transition-all",
            !isStepFourOrLater && "bg-white text-[#18181B]",
            isStepTwoOrLater && previewMode === "mobile" ? "mx-auto max-w-[260px]" : "w-full",
          )}
        >
          {/* Mini Website Navbar (responds to headerAlignment) */}
          <div
            className={cx(
              "flex items-center gap-2 border-b px-3",
              isDarkPreview ? "border-white/10 bg-[#0F172A] text-white" : "border-[#EFECE6] bg-white text-[#18181B]",
              draft.headerAlignment === "compact" ? "py-1.5" : "py-2",
              draft.headerAlignment === "center" ? "flex-col justify-center gap-1" : "justify-between",
            )}
          >
            <div className="flex min-w-0 items-center gap-1.5">
              {showUploadedLogo && logoPreviewUrl ? (
                <img
                  src={logoPreviewUrl}
                  alt={sampleTitle}
                  className="h-5 max-w-[56px] shrink-0 object-contain"
                />
              ) : (
                <span
                  className="grid size-5 shrink-0 place-items-center rounded-md text-[9px] font-bold text-white"
                  style={{ backgroundColor: colorTheme.hex }}
                >
                  {sampleTitle.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="truncate text-[11px] font-bold">{sampleTitle}</span>
            </div>
            <div
              className={cx(
                "flex shrink-0 items-center gap-2 text-[9px] font-medium",
                isDarkPreview ? "text-white/75" : "text-[#52525B]",
              )}
            >
              <span>Utama</span>
              {previewMode === "desktop" && draft.headerAlignment !== "compact" ? (
                <>
                  <span className="hidden sm:inline">Menu</span>
                  <span className="hidden sm:inline">Tentang Kami</span>
                </>
              ) : null}
              <span>Hubungi</span>
              {showWhatsappCta ? (
                <span
                  className="grid size-4 place-items-center rounded-full text-white"
                  style={{ backgroundColor: colorTheme.accentHex }}
                >
                  <MessageCircle size={9} aria-hidden="true" />
                </span>
              ) : null}
            </div>
          </div>

          {/* Hero Banner */}
          {showSection("hero") ? (
            <div
              className={cx(
                "relative overflow-hidden px-4 text-white",
                draft.visualStyle === "minimal" ? "py-5" : "py-4",
                draft.visualStyle === "creative"
                  ? "bg-gradient-to-br from-[#1E1915] to-[#0B7A5C]"
                  : "bg-[#1E1915]",
              )}
            >
              <img
                src={template.image}
                alt={template.alt}
                className={cx(
                  "absolute inset-0 size-full object-cover object-center",
                  draft.visualStyle === "minimal" ? "opacity-20" : "opacity-35",
                )}
              />
              {isStepThreeOrLater ? (
                <span className="relative z-10 mb-1.5 inline-flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 text-[8px] font-semibold text-white/90">
                  {template.name} · {draft.mediaMode === "ai_generate" ? "Imej AI" : "Imej Kategori"}
                </span>
              ) : null}
              <div
                className={cx(
                  "relative z-10 space-y-1.5",
                  draft.visualStyle === "minimal" ? "mx-auto max-w-[92%] text-center" : "max-w-[85%]",
                )}
              >
                <span className="block text-[9px] font-bold tracking-wider text-amber-300 uppercase">
                  {sampleEyebrow}
                </span>
                <h3 className="text-lg leading-tight font-bold text-white">{sampleTitle}</h3>
                <p className="text-[10px] leading-snug font-medium text-white/95">
                  {activeTagline}
                </p>
                {activeDescription ? (
                  <p className="line-clamp-3 text-[10px] leading-relaxed text-white/80">
                    {activeDescription}
                  </p>
                ) : null}
                {activeLocation && showSection("location") ? (
                  <p
                    className={cx(
                      "flex items-center gap-1 text-[9px] font-medium text-emerald-200",
                      draft.visualStyle === "minimal" ? "justify-center" : "",
                    )}
                  >
                    <MapPin size={10} className="shrink-0" aria-hidden="true" />
                    <span className="truncate">{activeLocation}</span>
                  </p>
                ) : null}
                {showWhatsappCta ? (
                  <div className="pt-1">
                    <span
                      className={cx(
                        "inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold text-white shadow-xs",
                        buttonShape.radiusClass,
                      )}
                      style={{ backgroundColor: colorTheme.hex }}
                    >
                      <MessageCircle size={11} aria-hidden="true" />
                      {sampleCta}
                    </span>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Tentang Kami Strip (Step 4 when toggled ON) */}
          {isStepFourOrLater && showSection("about") && activeDescription ? (
            <div
              className={cx(
                "border-b px-3 py-2.5 text-center",
                isDarkPreview ? "border-white/10 bg-[#1F2937] text-white/90" : "border-[#EFECE6] bg-white text-[#18181B]",
              )}
            >
              <p className="text-[9px] font-bold tracking-wider uppercase" style={{ color: colorTheme.accentHex }}>
                Tentang Kami
              </p>
              <p className="mt-0.5 line-clamp-2 text-[9px] leading-relaxed opacity-85">
                {activeDescription}
              </p>
            </div>
          ) : null}

          {/* 3-Column Feature / Kelebihan Strip */}
          {showSection("benefits") ? (
            <div
              className={cx(
                "border-b px-3 py-3",
                isDarkPreview ? "border-white/10 bg-[#111827] text-white" : "border-[#EFECE6] bg-[#FAF9F6] text-[#18181B]",
              )}
            >
              <div
                className={cx(
                  "grid gap-2 text-center",
                  featureColumns.length === 1
                    ? "grid-cols-1"
                    : featureColumns.length === 2
                      ? "grid-cols-2"
                      : "grid-cols-3",
                )}
              >
                {featureColumns.map((col, idx) => (
                  <div key={`${col.title}-${idx}`} className="space-y-0.5">
                    {col.icon === "leaf" ? (
                      <Leaf size={14} className="mx-auto" style={{ color: colorTheme.accentHex }} aria-hidden="true" />
                    ) : col.icon === "coins" ? (
                      <Coins size={14} className="mx-auto text-[#B45309]" aria-hidden="true" />
                    ) : col.icon === "truck" ? (
                      <Truck size={14} className="mx-auto" style={{ color: colorTheme.accentHex }} aria-hidden="true" />
                    ) : col.icon === "users" ? (
                      <Users size={14} className="mx-auto text-[#B45309]" aria-hidden="true" />
                    ) : (
                      <UtensilsCrossed size={14} className="mx-auto text-[#B45309]" aria-hidden="true" />
                    )}
                    <p className="line-clamp-2 text-[9px] leading-tight font-bold">
                      {col.title}
                    </p>
                    {col.subtitle ? (
                      <p className="text-[8px] opacity-65">{col.subtitle}</p>
                    ) : null}
                  </div>
                ))}
              </div>
              {extraSellingPoints.length > 0 ? (
                <div className="mt-2 flex flex-wrap items-center justify-center gap-1 border-t border-black/10 pt-2">
                  {extraSellingPoints.map((pt, idx) => (
                    <span
                      key={`${pt}-${idx}`}
                      className="max-w-full truncate rounded-full bg-[#E8F5EF] px-2 py-0.5 text-[8px] font-semibold text-[#0B7A5C]"
                    >
                      + {pt}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Products / Sample Items */}
          {showSection("products") ? (
            <div className={cx("px-3 py-3", isDarkPreview ? "bg-[#0F172A] text-white" : "bg-white text-[#18181B]")}>
              <div className="mb-2 flex items-center gap-2">
                <span className="h-px flex-1 bg-current opacity-15" />
                <span className="text-[10px] font-bold">{sampleSectionTitle}</span>
                <span className="h-px flex-1 bg-current opacity-15" />
              </div>
              {previewProducts.length > 0 ? (
                <div
                  className={cx(
                    "grid gap-2",
                    previewMode === "mobile" ? "grid-cols-2" : "grid-cols-3",
                  )}
                >
                  {previewProducts.map((item) => (
                    <div
                      key={item.id}
                      className={cx(
                        "overflow-hidden rounded-lg border text-center",
                        isDarkPreview ? "border-white/10 bg-[#1E293B]" : "border-[#EFECE6] bg-[#FAF9F6]",
                      )}
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="aspect-[4/3] w-full object-cover object-center"
                      />
                      <p className="truncate px-1 py-1 text-[9px] font-semibold">{item.name}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-2 text-center text-[10px] opacity-65">
                  Tiada produk atau perkhidmatan ditambah lagi.
                </p>
              )}
            </div>
          ) : null}

          {/* Galeri Strip (Step 4 when toggled ON) */}
          {isStepFourOrLater && showSection("gallery") ? (
            <div
              className={cx(
                "border-t px-3 py-2",
                isDarkPreview ? "border-white/10 bg-[#111827]" : "border-[#EFECE6] bg-[#FAF9F6]",
              )}
            >
              <p className="mb-1.5 text-[9px] font-bold">Galeri Visual</p>
              <div className="grid grid-cols-3 gap-1.5">
                {previewProducts.slice(0, 3).map((item, idx) => (
                  <img
                    key={`gal-${item.id}-${idx}`}
                    src={item.image}
                    alt={`Galeri ${item.name}`}
                    className="aspect-[16/10] w-full rounded object-cover"
                  />
                ))}
              </div>
            </div>
          ) : null}

          {/* FAQ Strip (Step 4 when toggled ON) */}
          {isStepFourOrLater && showSection("faq") ? (
            <div
              className={cx(
                "border-t px-3 py-2 text-[9px]",
                isDarkPreview ? "border-white/10 bg-[#0F172A] text-white/85" : "border-[#EFECE6] bg-white text-[#52525B]",
              )}
            >
              <p className="flex items-center gap-1 font-bold" style={{ color: colorTheme.accentHex }}>
                <HelpCircle size={10} aria-hidden="true" /> Soalan Lazim (FAQ)
              </p>
              <p className="mt-0.5 truncate opacity-80">
                Bagaimana cara membuat tempahan atau pertanyaan? Hubungi kami terus melalui WhatsApp.
              </p>
            </div>
          ) : null}

          {/* Contact Info Strip (Step 3+) */}
          {isStepThreeOrLater &&
          showSection("contact") &&
          (draft.officePhone.trim() || draft.contactEmail.trim() || draft.operatingHours.trim()) ? (
            <div
              className={cx(
                "space-y-1 border-t px-3 py-2 text-[9px]",
                isDarkPreview ? "border-white/10 bg-[#111827] text-white/80" : "border-[#EFECE6] bg-[#FAF9F6] text-[#52525B]",
              )}
            >
              {draft.officePhone.trim() ? (
                <p className="flex items-center gap-1.5 truncate">
                  <Phone size={9} className="shrink-0" style={{ color: colorTheme.accentHex }} aria-hidden="true" />
                  <span className="truncate">{draft.officePhone}</span>
                </p>
              ) : null}
              {draft.contactEmail.trim() ? (
                <p className="flex items-center gap-1.5 truncate">
                  <Mail size={9} className="shrink-0" style={{ color: colorTheme.accentHex }} aria-hidden="true" />
                  <span className="truncate">{draft.contactEmail}</span>
                </p>
              ) : null}
              {draft.operatingHours.trim() ? (
                <p className="flex items-center gap-1.5 truncate">
                  <Clock size={9} className="shrink-0" style={{ color: colorTheme.accentHex }} aria-hidden="true" />
                  <span className="truncate">{draft.operatingHours}</span>
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );

  return (
    <aside className="lg:sticky lg:top-20 lg:h-fit">
      {/* Mobile Collapsible Bar */}
      <div className="rounded-2xl border border-[#DDD9D0] bg-white p-3.5 shadow-[0_1px_3px_rgba(24,24,27,0.04)] lg:hidden">
        <button
          type="button"
          onClick={() => setMobileExpanded((prev) => !prev)}
          className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
        >
          <div className="flex items-center gap-2">
            <Monitor size={16} className="text-[#0B7A5C]" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold text-[#18181B]">
                {isStepTwoOrLater ? "Pratonton Website Langsung" : "Contoh website untuk aktiviti ini"}
              </p>
              <p className="text-[11px] text-[#0B7A5C]">
                {hasSelectedCategory ? displayCategoryName : "Pilih kategori dahulu"}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-lg border border-[#DDD9D0] bg-[#FAF9F6] px-2.5 py-1 text-xs font-semibold text-[#18181B]">
            {mobileExpanded ? (
              <>
                Tutup <ChevronUp size={14} aria-hidden="true" />
              </>
            ) : (
              <>
                Lihat <ChevronDown size={14} aria-hidden="true" />
              </>
            )}
          </span>
        </button>
        {mobileExpanded ? <div className="mt-3 border-t border-[#EFECE6] pt-3">{previewCardBody}</div> : null}
      </div>

      {/* Desktop Persistent Card */}
      <div className="hidden rounded-2xl border border-[#DDD9D0] bg-white p-4 shadow-[0_1px_3px_rgba(24,24,27,0.04)] lg:block">
        {previewCardBody}
      </div>
    </aside>
  );
}
