import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

const store = new Map();
const sessionStore = new Map();
const makeMockStorage = (map) => ({
  get length() {
    return map.size;
  },
  key: (i) => Array.from(map.keys())[i] ?? null,
  getItem: (k) => map.get(k) ?? null,
  setItem: (k, v) => map.set(k, v),
  removeItem: (k) => map.delete(k),
});
globalThis.window = {
  localStorage: makeMockStorage(store),
  sessionStorage: makeMockStorage(sessionStore),
  location: { hostname: "app.gosme.my" },
};

const {
  MAX_GENERATION_DESCRIPTION_CHARS,
  WIZARD_BUSINESS_CATEGORIES,
  WIZARD_STEPS,
  buildGenerationDescription,
  buildGenerationDescriptionFull,
  buildWizardAiImageSpecs,
  clearWizardDraft,
  createDefaultWizardDraft,
  findTemplateForCategory,
  mapPlanCodeToPackage,
  readWizardDraft,
  recommendTemplatesForActivity,
  resolveSelectableTemplateId,
  validateWhatsappPhone,
  writeWizardDraft,
} = await import("../src/lib/wizardDraft.ts");
const { templates } = await import("../src/data/templates.ts");

describe("wizardDraft foundation", () => {
  beforeEach(() => {
    store.clear();
    sessionStore.clear();
  });

  it("defines the official 5-step flow", () => {
    assert.equal(WIZARD_STEPS.length, 5);
    assert.deepEqual(
      WIZARD_STEPS.map((s) => s.shortLabel),
      [
        "Aktiviti Perniagaan",
        "Maklumat Perniagaan",
        "Hubungan & WhatsApp",
        "Reka Bentuk Website",
        "Semakan & Jana",
      ],
    );
  });

  it("persists and clears localStorage draft cleanly", () => {
    const draft = createDefaultWizardDraft("food-restaurant");
    draft.businessName = "Kafe Kopi Kita";
    draft.slug = "kafe-kopi-kita";
    draft.step = 2;
    writeWizardDraft(draft);

    const loaded = readWizardDraft();
    assert.ok(loaded);
    assert.equal(loaded.businessName, "Kafe Kopi Kita");
    assert.equal(loaded.slug, "kafe-kopi-kita");
    assert.equal(loaded.step, 2);

    clearWizardDraft();
    assert.equal(readWizardDraft(), null);
  });

  it("maps plan codes accurately", () => {
    assert.equal(mapPlanCodeToPackage("starter"), "free");
    assert.equal(mapPlanCodeToPackage("free"), "free");
    assert.equal(mapPlanCodeToPackage("grow"), "grow");
    assert.equal(mapPlanCodeToPackage("pro"), "pro");
  });

  it("builds bounded AI generation description within 4000 chars", () => {
    const draft = createDefaultWizardDraft("food-restaurant");
    draft.businessCategory = "Makanan & Minuman";
    const description = buildGenerationDescription(draft, "Food & Restaurant", "Makanan & F&B");
    assert.ok(description.length > 50);
    assert.ok(description.length <= 4000);
    assert.ok(description.includes("dapur-warisan-selera.gosme.my"));
  });

  it("includes all 13 official activity categories including Website Peribadi and Lain-lain with template mapping", () => {
    assert.equal(WIZARD_BUSINESS_CATEGORIES.length, 13);
    const personal = WIZARD_BUSINESS_CATEGORIES.find((c) => c.id === "website-peribadi");
    assert.ok(personal);
    assert.equal(personal.name, "Website Peribadi");
    const other = WIZARD_BUSINESS_CATEGORIES.find((c) => c.name === "Lain-lain");
    assert.ok(other);
    assert.equal(other.isOther, true);
    assert.equal(findTemplateForCategory("Makanan & Minuman"), "sajian-signature");
    assert.equal(findTemplateForCategory("Kedai & Runcit"), "retail-avenue");
    assert.equal(findTemplateForCategory("Fesyen & Kecantikan"), "maison-elegance");
    assert.equal(findTemplateForCategory("Servis Profesional"), "prestige-advisory");
    assert.equal(findTemplateForCategory("Kesihatan & Kesejahteraan"), "vitalcare");
    assert.equal(findTemplateForCategory("Website Peribadi"), "professional-resume");
    assert.equal(findTemplateForCategory("Lain-lain"), "nova-business");
  });

  it("handles Stage B cutover safely via resolveSelectableTemplateId without empty Wizard", () => {
    const stageBActive = [
      { id: "sajian-signature" },
      { id: "retail-avenue" },
      { id: "maison-elegance" },
      { id: "prestige-advisory" },
    ];
    const map = {
      "food-restaurant": "sajian-signature",
      "modern-commerce": "retail-avenue",
      "premium-luxury": "maison-elegance",
      "guaman-akaun": "prestige-advisory",
    };
    assert.equal(resolveSelectableTemplateId("food-restaurant", stageBActive, map), "sajian-signature");
    assert.equal(resolveSelectableTemplateId("modern-commerce", stageBActive, map), "retail-avenue");
    assert.equal(resolveSelectableTemplateId("unknown-old-id", stageBActive, map), "sajian-signature");
  });

  it("validates WhatsApp phone numbers accurately", () => {
    assert.equal(validateWhatsappPhone("+60 12-345 6789").valid, true);
    assert.equal(validateWhatsappPhone("0123456789").valid, true);
    assert.equal(validateWhatsappPhone("").valid, false);
    assert.equal(validateWhatsappPhone("12345").valid, false);
    assert.equal(validateWhatsappPhone("abc-def").valid, false);
  });

  it("dynamically recommends exactly 5 official templates per business activity and auto-ranks newly added templates", () => {
    const foodTop5 = recommendTemplatesForActivity("Makanan & Minuman", "", templates, 5);
    assert.equal(foodTop5.length, 5);
    assert.equal(foodTop5[0].id, "sajian-signature");

    const constructionTop5 = recommendTemplatesForActivity("Rumah & Pembinaan", "pembinaan", templates, 5);
    assert.equal(constructionTop5.length, 5);
    assert.equal(constructionTop5[0].id, "archiform");

    const extendedCatalogue = [
      ...templates,
      {
        id: "pembinaan-kontraktor-pro",
        name: "Pembinaan & Kontraktor",
        category: "Pembinaan",
        businessCategorySlug: "home_services",
        description: "Templat khas untuk kontraktor pembinaan dan renovasi.",
      },
    ];
    const autoUpdatedTop5 = recommendTemplatesForActivity("Rumah & Pembinaan", "pembinaan", extendedCatalogue, 5);
    assert.equal(autoUpdatedTop5.length, 5);
    assert.ok(autoUpdatedTop5.some((t) => t.id === "pembinaan-kontraktor-pro"));
  });

  it("builds full untruncated generation context and flags payloads exceeding 4000 chars", () => {
    const draft = createDefaultWizardDraft("food-restaurant");
    draft.businessCategory = "Makanan & Minuman";
    draft.businessName = "Dapur Warisan Selera";
    draft.slug = "dapur-warisan-selera";
    draft.tagline = "Masakan tradisi Melayu asli sejak 2012";
    draft.location = "Bandar Baru Bangi, Selangor";
    draft.servicesSummary = "Menyediakan sajian tradisi Melayu warisan asli.";
    const full = buildGenerationDescriptionFull(draft, "Food & Restaurant", "Makanan & F&B");
    assert.ok(full.includes("Masakan tradisi Melayu asli sejak 2012"));
    assert.ok(full.includes("Food & Restaurant"));
    assert.ok(full.includes("Bandar Baru Bangi, Selangor"));
    assert.ok(full.includes("dapur-warisan-selera.gosme.my"));
    assert.ok(full.length <= MAX_GENERATION_DESCRIPTION_CHARS);

    const oversized = createDefaultWizardDraft("food-restaurant");
    oversized.businessCategory = "Makanan & Minuman";
    oversized.servicesSummary = "A".repeat(3800);
    oversized.tagline = "B".repeat(500);
    const oversizedFull = buildGenerationDescriptionFull(oversized, "Food & Restaurant", "Makanan & F&B");
    assert.ok(oversizedFull.length > MAX_GENERATION_DESCRIPTION_CHARS);
  });

  it("isolates wizard draft by ownerEmail and clears draft belonging to another account", () => {
    store.set(
      "vividworks.auth.session",
      JSON.stringify({ token: "t1", email: "user1@example.com", emailVerified: true }),
    );
    const draft = createDefaultWizardDraft("food-restaurant");
    draft.businessName = "Kedai User 1";
    draft.slug = "kedai-user-1";
    writeWizardDraft(draft);

    const loadedSameUser = readWizardDraft();
    assert.equal(loadedSameUser?.ownerEmail, "user1@example.com");
    assert.equal(loadedSameUser?.businessName, "Kedai User 1");

    // Simulate another account session with stale draft still present in localStorage
    store.set(
      "vividworks.auth.session",
      JSON.stringify({ token: "t2", email: "user2@example.com", emailVerified: true }),
    );
    assert.equal(readWizardDraft(), null);
    assert.equal(store.has("vividworks.wizard.draft.v1"), false);
  });

  it("builds bounded English AI image specs grounded in business draft", () => {
    const draft = createDefaultWizardDraft("food-restaurant");
    draft.businessName = "Kopi Warisan";
    draft.businessCategory = "Makanan & Minuman";
    draft.location = "Kajang, Selangor";
    draft.products = [
      { id: "p1", name: "Kopi Ais", description: "Kopi kampung kaw" },
      { id: "p2", name: "Roti Bakar", description: "Kaya mentega" },
    ];

    assert.deepEqual(buildWizardAiImageSpecs(draft, 0), []);
    const specs = buildWizardAiImageSpecs(draft, 4);
    assert.equal(specs.length, 4);
    assert.equal(specs[0].assetId, "wizard-hero");
    assert.equal(specs[0].aspectRatio, "16:9");
    assert.equal(specs[1].assetId, "wizard-about");
    assert.equal(specs[2].assetId, "wizard-item-1");
    assert.equal(specs[2].aspectRatio, "1:1");
    assert.ok(specs[2].promptEn.includes("Kopi Ais"));
    assert.ok(specs.every((s) => s.promptEn.includes("no watermark")));
    assert.equal(buildWizardAiImageSpecs(draft, 99).length, 6);
  });
});
