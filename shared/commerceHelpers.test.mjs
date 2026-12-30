import assert from "node:assert/strict";
import test from "node:test";
import { formatMyrFromSen, parseMyrToSen } from "../src/lib/commerceApi.ts";

test("formatMyrFromSen formats integer sen cleanly into MYR", () => {
  assert.equal(formatMyrFromSen(0), "RM0.00");
  assert.equal(formatMyrFromSen(800), "RM8.00");
  assert.equal(formatMyrFromSen(4990), "RM49.90");
  assert.equal(formatMyrFromSen(123456), "RM1234.56");
  assert.equal(formatMyrFromSen(null), "RM0.00");
});

test("parseMyrToSen converts user MYR input safely to integer sen", () => {
  assert.equal(parseMyrToSen("49.90"), 4990);
  assert.equal(parseMyrToSen("RM 15.50"), 1550);
  assert.equal(parseMyrToSen("100"), 10000);
  assert.equal(parseMyrToSen(""), 0);
  assert.equal(parseMyrToSen("abc"), 0);
});
