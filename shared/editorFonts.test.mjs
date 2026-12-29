import assert from "node:assert/strict";
import test from "node:test";
import {
  buildUsedGoogleFontsUrl,
  EDITOR_FONT_OPTIONS,
  EDITOR_GOOGLE_FONTS_URL,
  normalizeFontFamilyValue,
} from "../src/lib/editorFonts.ts";

test("EDITOR_FONT_OPTIONS exposes curated Google Fonts starting with template default", () => {
  assert.ok(EDITOR_FONT_OPTIONS.length >= 14);
  assert.deepEqual(EDITOR_FONT_OPTIONS[0], { id: "", label: "Lalai Templat" });
  assert.match(EDITOR_GOOGLE_FONTS_URL, /fonts\.googleapis\.com\/css2\?/);
  assert.match(EDITOR_GOOGLE_FONTS_URL, /Plus\+Jakarta\+Sans/);
  assert.match(EDITOR_GOOGLE_FONTS_URL, /Playfair\+Display/);
  assert.match(EDITOR_GOOGLE_FONTS_URL, /display=swap/);
});

test("normalizeFontFamilyValue maps raw and computed values to curated option ids", () => {
  assert.equal(normalizeFontFamilyValue(""), "");
  assert.equal(normalizeFontFamilyValue(null), "");
  assert.equal(
    normalizeFontFamilyValue('"Playfair Display", Georgia, serif'),
    "'Playfair Display', Georgia, serif",
  );
  assert.equal(
    normalizeFontFamilyValue("Poppins, sans-serif"),
    "'Poppins', ui-sans-serif, system-ui, sans-serif",
  );
  assert.equal(
    normalizeFontFamilyValue("SFMono-Regular, Menlo, monospace"),
    "ui-monospace, SFMono-Regular, Menlo, monospace",
  );
  assert.equal(normalizeFontFamilyValue("Arial, sans-serif"), "");
});

test("buildUsedGoogleFontsUrl includes only families referenced in css or html", () => {
  assert.equal(buildUsedGoogleFontsUrl("body { font-family: Arial, sans-serif; }"), null);
  const url = buildUsedGoogleFontsUrl(
    "h1 { font-family: 'Playfair Display', Georgia, serif; }",
    '<p style="font-family: Poppins, sans-serif;">Hai</p>',
  );
  assert.ok(url);
  assert.match(url, /Playfair\+Display/);
  assert.match(url, /Poppins/);
  assert.doesNotMatch(url, /Montserrat/);
});
