import assert from "node:assert/strict";
import test from "node:test";
import {
  buildWithdrawalConfirmation,
  sendWithdrawalConfirmation,
  validateWithdrawalRequest,
} from "./withdrawal.js";

const validBody = {
  customerName: "Test Customer",
  customerEmail: "CUSTOMER@example.com",
  orderReference: "in_test_123",
  productDetails: "DockCycle annual kit for Roborock Qrevo",
  reason: "Changed my mind",
  acknowledged: true,
};

test("validates and normalizes a withdrawal request", () => {
  const result = validateWithdrawalRequest(validBody);

  assert.equal(result.ok, true);
  assert.match(result.request.withdrawalId, /^wd_/);
  assert.equal(result.request.customerEmail, "customer@example.com");
  assert.equal(result.request.source, "dockcycle-web");
});

test("rejects incomplete withdrawal requests", () => {
  const result = validateWithdrawalRequest({
    customerName: "",
    customerEmail: "not-an-email",
    orderReference: "",
    productDetails: "",
    acknowledged: false,
  });

  assert.equal(result.ok, false);
  assert.deepEqual(result.errors, [
    "customerName is required.",
    "A valid customerEmail is required.",
    "orderReference is required.",
    "productDetails is required.",
    "The withdrawal must be confirmed.",
  ]);
});

test("builds a customer confirmation payload", () => {
  const validation = validateWithdrawalRequest(validBody);
  const confirmation = buildWithdrawalConfirmation(
    validation.request,
    "2026-06-16T12:00:00.000Z",
  );

  assert.equal(confirmation.customerName, "Test Customer");
  assert.equal(confirmation.customerEmail, "customer@example.com");
  assert.equal(confirmation.orderReference, "in_test_123");
  assert.equal(confirmation.receivedAt, "2026-06-16T12:00:00.000Z");
  assert.match(confirmation.message, /received your withdrawal request/);
});

test("does not send a confirmation when no confirmation webhook is configured", async () => {
  const result = await sendWithdrawalConfirmation(
    { withdrawalId: "wd_test" },
    {},
    async () => {
      throw new Error("fetch should not be called");
    },
  );

  assert.equal(result.configured, false);
  assert.equal(result.sent, false);
});

test("sends a confirmation webhook when configured", async () => {
  const calls = [];
  const result = await sendWithdrawalConfirmation(
    {
      withdrawalId: "wd_test",
      customerEmail: "customer@example.com",
    },
    {
      WITHDRAWAL_CONFIRMATION_WEBHOOK_URL: "https://mail.example/withdrawal",
      WITHDRAWAL_CONFIRMATION_WEBHOOK_SECRET: "secret",
    },
    async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        status: 202,
        text: async () => "accepted",
      };
    },
  );

  assert.equal(result.configured, true);
  assert.equal(result.sent, true);
  assert.equal(calls[0].url, "https://mail.example/withdrawal");
  assert.equal(calls[0].options.headers.Authorization, "Bearer secret");
  assert.equal(calls[0].options.headers["X-DockCycle-Withdrawal-Id"], "wd_test");
});
