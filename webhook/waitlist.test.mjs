import assert from "node:assert/strict";
import test from "node:test";
import { buildWaitlistRecord, validateWaitlistRequest } from "./waitlist.js";

const validBody = {
  customerEmail: "BUYER@example.com",
  modelKey: "roborock-saros",
  productName: "Annual maintenance kit",
  sku: "DC-RR-SAROS-ANNUAL",
  country: "United States",
  urgency: "ready-now",
  pageUrl: "https://dockcycle.prooflayered.com/",
};

test("validates and normalizes a waitlist request", () => {
  const result = validateWaitlistRequest(validBody, {
    userAgent: "node-test",
    sourceIp: "127.0.0.1",
  });

  assert.equal(result.ok, true);
  assert.match(result.request.waitlistId, /^wl_/);
  assert.equal(result.request.customerEmail, "buyer@example.com");
  assert.equal(result.request.modelLabel, "Roborock Saros / QV35");
  assert.equal(result.request.urgency, "ready-now");
  assert.equal(result.request.sourceIp, "127.0.0.1");
});

test("uses a deterministic waitlist id for duplicate email, model, and product", () => {
  const first = validateWaitlistRequest(validBody);
  const second = validateWaitlistRequest({
    ...validBody,
    customerEmail: "buyer@example.com",
  });

  assert.equal(first.request.waitlistId, second.request.waitlistId);
});

test("rejects incomplete waitlist requests", () => {
  const result = validateWaitlistRequest({
    customerEmail: "bad-email",
    modelKey: "unknown-model",
    productName: "Mystery box",
  });

  assert.equal(result.ok, false);
  assert.deepEqual(result.errors, [
    "A valid customerEmail is required.",
    "A supported modelKey is required.",
    "A supported productName is required.",
  ]);
});

test("ignores honeypot submissions", () => {
  const result = validateWaitlistRequest({
    ...validBody,
    website: "spam.example",
  });

  assert.equal(result.ok, false);
  assert.equal(result.bot, true);
});

test("builds a no-payment demand record", () => {
  const validation = validateWaitlistRequest(validBody);
  const record = buildWaitlistRecord(validation.request, "2026-06-18T10:00:00.000Z");

  assert.equal(record.status, "new_interest");
  assert.equal(record.noPaymentCollected, true);
  assert.equal(record.sourceType, "prelaunch-demand");
  assert.equal(record.receivedAt, "2026-06-18T10:00:00.000Z");
});
