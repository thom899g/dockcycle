import { randomUUID } from "node:crypto";

function present(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function normalize(value) {
  return typeof value === "string" ? value.trim() : "";
}

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function validateWithdrawalRequest(body) {
  const errors = [];
  const request = {
    withdrawalId: body.withdrawalId || `wd_${randomUUID()}`,
    customerName: normalize(body.customerName),
    customerEmail: normalize(body.customerEmail).toLowerCase(),
    orderReference: normalize(body.orderReference),
    productDetails: normalize(body.productDetails),
    reason: normalize(body.reason),
    acknowledged: body.acknowledged === true,
    source: "dockcycle-web",
  };

  if (!present(request.customerName)) errors.push("customerName is required.");
  if (!validEmail(request.customerEmail)) errors.push("A valid customerEmail is required.");
  if (!present(request.orderReference)) errors.push("orderReference is required.");
  if (!present(request.productDetails)) errors.push("productDetails is required.");
  if (!request.acknowledged) errors.push("The withdrawal must be confirmed.");

  return {
    ok: errors.length === 0,
    errors,
    request,
  };
}

export function buildWithdrawalConfirmation(request, receivedAt) {
  return {
    withdrawalId: request.withdrawalId,
    customerName: request.customerName,
    customerEmail: request.customerEmail,
    orderReference: request.orderReference,
    productDetails: request.productDetails,
    reason: request.reason || null,
    receivedAt,
    message:
      "DockCycle has received your withdrawal request. We will review the order and reply with return instructions or next steps.",
  };
}

export async function sendWithdrawalConfirmation(confirmation, env = process.env, fetchImpl = fetch) {
  const webhookUrl = env.WITHDRAWAL_CONFIRMATION_WEBHOOK_URL || "";
  const webhookSecret = env.WITHDRAWAL_CONFIRMATION_WEBHOOK_SECRET || "";

  if (!webhookUrl) {
    return {
      configured: false,
      sent: false,
      reason: "WITHDRAWAL_CONFIRMATION_WEBHOOK_URL is not configured.",
    };
  }

  const headers = {
    "Content-Type": "application/json",
    "User-Agent": "DockCycle-Withdrawal/1.0",
    "X-DockCycle-Withdrawal-Id": confirmation.withdrawalId,
  };

  if (webhookSecret) {
    headers.Authorization = `Bearer ${webhookSecret}`;
  }

  const response = await fetchImpl(webhookUrl, {
    method: "POST",
    headers,
    body: JSON.stringify(confirmation),
  });
  const responseText = await response.text();

  return {
    configured: true,
    sent: response.ok,
    status: response.status,
    response: responseText,
    reason: response.ok
      ? "Confirmation webhook accepted the withdrawal confirmation."
      : `Confirmation webhook returned HTTP ${response.status}.`,
  };
}
