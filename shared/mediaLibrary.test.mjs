import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mapTemplateCategoryToMediaSlug } from "../src/lib/mediaLibrary.ts";

describe("mediaLibrary category mapping (including Servis Profesional regression fix)", () => {
  it("maps 'Servis Profesional' to 'services' instead of 'automotive'", () => {
    assert.equal(mapTemplateCategoryToMediaSlug("Servis Profesional"), "services");
    assert.equal(mapTemplateCategoryToMediaSlug("servis-profesional"), "services");
    assert.equal(mapTemplateCategoryToMediaSlug("Guaman & Perakaunan"), "services");
    assert.equal(mapTemplateCategoryToMediaSlug("Korporat"), "services");
  });

  it("maps all 12 official Business Activity categories accurately", () => {
    assert.equal(mapTemplateCategoryToMediaSlug("Makanan & Minuman"), "fnb");
    assert.equal(mapTemplateCategoryToMediaSlug("Kedai & Runcit"), "retail");
    assert.equal(mapTemplateCategoryToMediaSlug("Fesyen & Kecantikan"), "retail");
    assert.equal(mapTemplateCategoryToMediaSlug("Servis Profesional"), "services");
    assert.equal(mapTemplateCategoryToMediaSlug("Kesihatan & Kesejahteraan"), "beauty-wellness");
    assert.equal(mapTemplateCategoryToMediaSlug("Pendidikan & Latihan"), "services");
    assert.equal(mapTemplateCategoryToMediaSlug("Pelancongan & Penginapan"), "general");
    assert.equal(mapTemplateCategoryToMediaSlug("Rumah & Pembinaan"), "automotive");
    assert.equal(mapTemplateCategoryToMediaSlug("Automotif"), "automotive");
    assert.equal(mapTemplateCategoryToMediaSlug("Kreatif & Digital"), "photography");
    assert.equal(mapTemplateCategoryToMediaSlug("Pertanian & Makanan Segar"), "fnb");
    assert.equal(mapTemplateCategoryToMediaSlug("Lain-lain"), "general");
  });
});
