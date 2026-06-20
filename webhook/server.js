import { createHmac, timingSafeEqual } from "node:crypto";
import http from "node:http";
import { Firestore, FieldValue } from "@google-cloud/firestore";
import { processFulfillmentOrder } from "./fulfillment.js";
import {
  buildWithdrawalConfirmation,
  sendWithdrawalConfirmation,
  validateWithdrawalRequest,
} from "./withdrawal.js";
import { buildWaitlistRecord, validateWaitlistRequest } from "./waitlist.js";
import paymentLinkMap from "./payment-link-map.json" with { type: "json" };

const port = Number(process.env.PORT || 8080);
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
const firestore = new Firestore({ projectId: process.env.GOOGLE_CLOUD_PROJECT || "prooflayered" });

function sendJson(response, status, body) {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(payload),
  });
  response.end(payload);
}

function readRawBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    request.on("data", (chunk) => chunks.push(chunk));
    request.on("error", reject);
    request.on("end", () => resolve(Buffer.concat(chunks)));
  });
}

function parseJsonBody(rawBody) {
  if (!rawBody.length) return {};
  return JSON.parse(rawBody.toString("utf8"));
}

function parseStripeSignature(header) {
  return Object.fromEntries(
    header.split(",").map((part) => {
      const [key, value] = part.split("=", 2);
      return [key, value];
    }),
  );
}

function verifyStripeSignature(rawBody, signatureHeader) {
  if (!webhookSecret) {
    throw new Error("Webhook secret is not configured.");
  }
  if (!signatureHeader) {
    throw new Error("Missing Stripe-Signature header.");
  }

  const parsed = parseStripeSignature(signatureHeader);
  const timestamp = parsed.t;
  const signature = parsed.v1;

  if (!timestamp || !signature) {
    throw new Error("Malformed Stripe-Signature header.");
  }

  const signedPayload = `${timestamp}.${rawBody.toString("utf8")}`;
  const expected = createHmac("sha256", webhookSecret).update(signedPayload).digest("hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  const receivedBuffer = Buffer.from(signature, "hex");

  if (
    expectedBuffer.length !== receivedBuffer.length ||
    !timingSafeEqual(expectedBuffer, receivedBuffer)
  ) {
    throw new Error("Invalid Stripe webhook signature.");
  }
}

function extractCheckoutOrder(event) {
  const session = event.data?.object || {};
  const paymentLinkId =
    typeof session.payment_link === "string"
      ? session.payment_link
      : session.payment_link?.id || null;
  const mapped = paymentLinkId
    ? paymentLinkMap.byPaymentLinkId[paymentLinkId] || null
    : null;
  const customer = session.customer_details || {};
  const shipping = session.shipping_details || {};

  return {
    stripeEventId: event.id,
    stripeEventType: event.type,
    livemode: Boolean(event.livemode),
    checkoutSessionId: session.id || null,
    paymentIntentId:
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent?.id || null,
    paymentStatus: session.payment_status || null,
    amountTotal: session.amount_total ?? null,
    currency: session.currency || null,
    paymentLinkId,
    sku: mapped?.sku || session.metadata?.sku || null,
    productName: mapped?.productName || session.metadata?.offer_key || null,
    modelKey: mapped?.modelKey || session.metadata?.model_key || null,
    modelLabel: mapped?.modelLabel || session.metadata?.model_family || null,
    customerName: customer.name || shipping.name || null,
    customerEmail: customer.email || null,
    customerPhone: customer.phone || null,
    shippingAddress: shipping.address || customer.address || null,
    rawSession: session,
  };
}

async function handleWebhook(request, response) {
  const rawBody = await readRawBody(request);
  verifyStripeSignature(rawBody, request.headers["stripe-signature"]);

  const event = parseJsonBody(rawBody);
  if (event.type !== "checkout.session.completed") {
    sendJson(response, 200, { received: true, ignored: event.type });
    return;
  }

  const order = extractCheckoutOrder(event);
  if (!order.checkoutSessionId) {
    throw new Error("Missing checkout session ID.");
  }

  const orderRef = firestore.collection("dockcycle_orders").doc(order.checkoutSessionId);
  const reservation = await firestore.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(orderRef);
    const existing = snapshot.exists ? snapshot.data() : {};

    if (existing.fulfillmentStatus === "submitted_to_fulfillment") {
      return {
        shouldProcessFulfillment: false,
        fulfillmentStatus: existing.fulfillmentStatus,
        reason: "Order has already been submitted to fulfillment.",
      };
    }

    if (existing.fulfillmentStatus === "fulfillment_processing") {
      return {
        shouldProcessFulfillment: false,
        fulfillmentStatus: existing.fulfillmentStatus,
        reason: "Order is already being processed.",
      };
    }

    transaction.set(
      orderRef,
      {
        ...order,
        receivedAt: existing.receivedAt || FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
        fulfillmentStatus: "fulfillment_processing",
      },
      { merge: true },
    );

    return { shouldProcessFulfillment: true };
  });

  if (!reservation.shouldProcessFulfillment) {
    sendJson(response, 200, {
      received: true,
      duplicate: true,
      fulfillmentStatus: reservation.fulfillmentStatus,
      reason: reservation.reason,
    });
    return;
  }

  const fulfillmentResult = await processFulfillmentOrder(order);
  const fulfillmentRecord = {
    status: fulfillmentResult.status,
    reason: fulfillmentResult.reason,
    providerStatus: fulfillmentResult.providerStatus || null,
    providerResponse: fulfillmentResult.providerResponse || null,
    payload: fulfillmentResult.payload,
    updatedAt: FieldValue.serverTimestamp(),
  };

  await orderRef.set(
    {
      fulfillmentStatus: fulfillmentResult.status,
      fulfillmentReason: fulfillmentResult.reason,
      fulfillment: fulfillmentRecord,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );

  await firestore.collection("dockcycle_fulfillment_queue").doc(order.checkoutSessionId).set(
    {
      checkoutSessionId: order.checkoutSessionId,
      stripeEventId: order.stripeEventId,
      sku: order.sku,
      productName: order.productName,
      modelLabel: order.modelLabel,
      customerEmail: order.customerEmail,
      customerName: order.customerName,
      shippingAddress: order.shippingAddress,
      fulfillment: fulfillmentRecord,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );

  console.log(
    JSON.stringify({
      message: "DockCycle order received",
      checkoutSessionId: order.checkoutSessionId,
      sku: order.sku,
      paymentLinkId: order.paymentLinkId,
      fulfillmentStatus: fulfillmentResult.status,
    }),
  );

  sendJson(response, 200, {
    received: true,
    fulfillmentStatus: fulfillmentResult.status,
    reason: fulfillmentResult.reason,
  });
}

function authorizedAdminRequest(request) {
  const token = process.env.FULFILLMENT_ADMIN_TOKEN;
  const authorization = request.headers.authorization || "";

  return Boolean(token && authorization === `Bearer ${token}`);
}

async function handleFulfillmentRetry(request, response) {
  if (!authorizedAdminRequest(request)) {
    sendJson(response, 404, { error: "Not found" });
    return;
  }

  const rawBody = await readRawBody(request);
  const body = parseJsonBody(rawBody);
  const checkoutSessionId = body.checkoutSessionId;

  if (!checkoutSessionId) {
    sendJson(response, 400, { error: "checkoutSessionId is required" });
    return;
  }

  const orderRef = firestore.collection("dockcycle_orders").doc(checkoutSessionId);
  const snapshot = await orderRef.get();
  if (!snapshot.exists) {
    sendJson(response, 404, { error: "Order not found" });
    return;
  }

  const order = snapshot.data();
  const fulfillmentResult = await processFulfillmentOrder(order);
  const fulfillmentRecord = {
    status: fulfillmentResult.status,
    reason: fulfillmentResult.reason,
    providerStatus: fulfillmentResult.providerStatus || null,
    providerResponse: fulfillmentResult.providerResponse || null,
    payload: fulfillmentResult.payload,
    updatedAt: FieldValue.serverTimestamp(),
  };

  await orderRef.set(
    {
      fulfillmentStatus: fulfillmentResult.status,
      fulfillmentReason: fulfillmentResult.reason,
      fulfillment: fulfillmentRecord,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );

  await firestore.collection("dockcycle_fulfillment_queue").doc(checkoutSessionId).set(
    {
      checkoutSessionId,
      stripeEventId: order.stripeEventId,
      sku: order.sku,
      productName: order.productName,
      modelLabel: order.modelLabel,
      customerEmail: order.customerEmail,
      customerName: order.customerName,
      shippingAddress: order.shippingAddress,
      fulfillment: fulfillmentRecord,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );

  sendJson(response, 200, {
    retried: true,
    fulfillmentStatus: fulfillmentResult.status,
    reason: fulfillmentResult.reason,
  });
}

async function handleWithdrawal(request, response) {
  const rawBody = await readRawBody(request);
  const body = parseJsonBody(rawBody);
  const validation = validateWithdrawalRequest(body);

  if (!validation.ok) {
    sendJson(response, 400, {
      accepted: false,
      errors: validation.errors,
    });
    return;
  }

  const receivedAt = new Date().toISOString();
  const confirmation = buildWithdrawalConfirmation(validation.request, receivedAt);
  const emailResult = await sendWithdrawalConfirmation(confirmation);

  await firestore.collection("dockcycle_withdrawals").doc(confirmation.withdrawalId).set(
    {
      ...confirmation,
      status: "received",
      confirmationDelivery: emailResult,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );

  sendJson(response, 200, {
    accepted: true,
    confirmation,
    confirmationDelivery: {
      configured: emailResult.configured,
      sent: emailResult.sent,
      reason: emailResult.reason,
    },
  });
}

async function handleWaitlist(request, response) {
  const rawBody = await readRawBody(request);
  const body = parseJsonBody(rawBody);
  const validation = validateWaitlistRequest(body, {
    referrer: request.headers.referer || "",
    userAgent: request.headers["user-agent"] || "",
    sourceIp:
      request.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
      request.socket.remoteAddress ||
      "",
  });

  if (validation.bot) {
    sendJson(response, 200, { accepted: true, ignored: true });
    return;
  }

  if (!validation.ok) {
    sendJson(response, 400, {
      accepted: false,
      errors: validation.errors,
    });
    return;
  }

  const receivedAt = new Date().toISOString();
  const record = buildWaitlistRecord(validation.request, receivedAt);
  const waitlistRef = firestore.collection("dockcycle_waitlist").doc(record.waitlistId);

  await firestore.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(waitlistRef);
    const existing = snapshot.exists ? snapshot.data() : {};

    transaction.set(
      waitlistRef,
      {
        ...record,
        firstSubmittedAt: existing.firstSubmittedAt || FieldValue.serverTimestamp(),
        lastSubmittedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
        submissions: FieldValue.increment(1),
      },
      { merge: true },
    );
  });

  await firestore.collection("dockcycle_waitlist_events").add({
    ...record,
    createdAt: FieldValue.serverTimestamp(),
  });

  sendJson(response, 200, {
    accepted: true,
    waitlistId: record.waitlistId,
    message: "Interest saved. No payment has been collected.",
  });
}

const server = http.createServer(async (request, response) => {
  try {
    if (request.method === "GET" && request.url === "/health") {
      sendJson(response, 200, {
        ok: true,
        service: "dockcycle-webhook",
        fulfillmentProvider:
          process.env.FULFILLMENT_PROVIDER || process.env.FULFILLMENT_MODE || "webhook",
        fulfillmentMode: process.env.FULFILLMENT_MODE || "webhook",
        fulfillmentEndpointConfigured: Boolean(process.env.FULFILLMENT_WEBHOOK_URL),
        cjConfigured: Boolean(process.env.CJ_ACCESS_TOKEN),
        withdrawalConfirmationConfigured: Boolean(
          process.env.WITHDRAWAL_CONFIRMATION_WEBHOOK_URL,
        ),
      });
      return;
    }

    if (request.method === "POST" && request.url?.startsWith("/api/withdrawal")) {
      await handleWithdrawal(request, response);
      return;
    }

    if (request.method === "POST" && request.url?.startsWith("/api/waitlist")) {
      await handleWaitlist(request, response);
      return;
    }

    if (request.method === "POST" && request.url?.startsWith("/api/fulfillment/retry")) {
      await handleFulfillmentRetry(request, response);
      return;
    }

    if (request.method !== "POST" || !request.url?.startsWith("/api/stripe/webhook")) {
      sendJson(response, 404, { error: "Not found" });
      return;
    }

    await handleWebhook(request, response);
  } catch (error) {
    console.error(error);
    sendJson(response, 400, { error: "Webhook rejected" });
  }
});

server.listen(port, () => {
  console.log(`DockCycle webhook listening on ${port}`);
});
