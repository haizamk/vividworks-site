import assert from "node:assert/strict";
import test from "node:test";
import { generateSuggestedSlug, validateSlug } from "../src/lib/slugHelper.ts";

test("generateSuggestedSlug produces clean alphanumeric slugs", () => {
  assert.equal(generateSuggestedSlug("Klinik Mesra Damai"), "klinik-mesra-damai");
  assert.equal(generateSuggestedSlug("Restoran Selera Warisan & Katering"), "restoran-selera-warisan-katering");
  assert.equal(generateSuggestedSlug("Bengkel Kereta Maju (2026)"), "bengkel-kereta-maju-2026");
  assert.equal(generateSuggestedSlug("   Klinik Dr. Azman & Rakan-rakan   "), "klinik-dr-azman-rakan-rakan");
});

test("validateSlug enforces length, character set and reserved subdomains", () => {
  assert.equal(validateSlug("kedai-kopi").valid, true);
  assert.equal(validateSlug("ab").valid, false); // < 3
  assert.equal(validateSlug("app").valid, false); // reserved
  assert.equal(validateSlug("api").valid, false); // reserved
  assert.equal(validateSlug("-bad-slug").valid, false);
  assert.equal(validateSlug("bad_slug").valid, false); // underscore not allowed in DNS hostname
});
