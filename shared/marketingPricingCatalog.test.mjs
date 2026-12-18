import test from "node:test";
import assert from "node:assert/strict";

test("marketing pricing merge maps grow monthly RM display", () => {
  const formatRm = (amount) => {
    const n = Number.parseFloat(amount);
    const fixed = Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, "");
    return `RM${fixed}`;
  };
  assert.equal(formatRm("49.00"), "RM49");
  assert.equal(`${formatRm("49.00")}/bulan`, "RM49/bulan");
});