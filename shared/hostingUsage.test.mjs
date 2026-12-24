import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  GB,
  MB,
  computeUsageMetrics,
  formatBytes,
  resolvePlanQuota,
} from "../src/lib/hostingUsageApi.ts";

describe("hostingUsageApi helpers", () => {
  it("formats MB and GB values cleanly for customers", () => {
    assert.equal(formatBytes(0), "0 MB");
    assert.equal(formatBytes(245 * MB), "245 MB");
    assert.equal(formatBytes(500 * MB), "500 MB");
    assert.equal(formatBytes(2.1 * GB), "2.1 GB");
    assert.equal(formatBytes(5 * GB), "5 GB");
    assert.equal(formatBytes(50 * GB), "50 GB");
  });

  it("resolves approved plan quota references", () => {
    const starter = resolvePlanQuota("starter");
    assert.equal(starter.diskLabel, "500 MB");
    assert.equal(starter.bandwidthLabel, "5 GB");
    assert.equal(resolvePlanQuota("free").planCode, "starter");

    const grow = resolvePlanQuota("grow");
    assert.equal(grow.diskLabel, "2 GB");
    assert.equal(grow.bandwidthLabel, "50 GB");

    const pro = resolvePlanQuota("pro");
    assert.equal(pro.diskLabel, "10 GB");
    assert.equal(pro.bandwidthLabel, "200 GB");

    const elite = resolvePlanQuota("elite");
    assert.equal(elite.custom, true);
    assert.equal(elite.diskQuotaBytes, null);
    assert.equal(elite.bandwidthQuotaBytes, null);
  });

  it("computes usage percentage, remaining bytes, and policy thresholds accurately", () => {
    const low = computeUsageMetrics(245 * MB, 500 * MB);
    assert.equal(low.percent, 49);
    assert.equal(low.remainingBytes, 255 * MB);
    assert.equal(low.level, "normal");

    const high = computeUsageMetrics(400 * MB, 500 * MB);
    assert.equal(high.percent, 80);
    assert.equal(high.level, "high");

    const warning = computeUsageMetrics(450 * MB, 500 * MB);
    assert.equal(warning.percent, 90);
    assert.equal(warning.level, "warning");

    const limit = computeUsageMetrics(500 * MB, 500 * MB);
    assert.equal(limit.percent, 100);
    assert.equal(limit.remainingBytes, 0);
    assert.equal(limit.level, "limit");

    const over = computeUsageMetrics(600 * MB, 500 * MB);
    assert.equal(over.percent, 120);
    assert.equal(over.barPercent, 100);
    assert.equal(over.remainingBytes, 0);
    assert.equal(over.level, "limit");

    const custom = computeUsageMetrics(1 * GB, null);
    assert.equal(custom.remainingBytes, null);
    assert.equal(custom.level, "normal");
  });
});
