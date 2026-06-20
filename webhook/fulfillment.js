import { createHmac } from "node:crypto";
import fulfillmentCatalog from "./fulfillment-catalog.json" with { type: "json" };

const catalogBySku = fulfillmentCatalog.bySku || {};
const automaticSupplierPaymentModes = new Set([
  "cjwallet",
  "invoiceterms",
  "platformautopay",
  "prepaidbalance",
  "suppliercredit",
]);

function present(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function normalizeProvider(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");
}

function isCjProvider(value) {
  const provider = normalizeProvider(value);
  return provider === "cj" || provider === "cjdropshipping";
}

function configuredProvider(config) {
  return normalizeProvider(config.provider || config.mode || "webhook");
}

function cleanObject(value) {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null),
  );
}

function getFulfillmentConfig(env = process.env) {
  return {
    provider: env.FULFILLMENT_PROVIDER || env.FULFILLMENT_MODE || "webhook",
    mode: env.FULFILLMENT_MODE || "webhook",
    webhookUrl: env.FULFILLMENT_WEBHOOK_URL || "",
    apiKey: env.FULFILLMENT_API_KEY || "",
    signingSecret: env.FULFILLMENT_SIGNING_SECRET || "",
    cj: {
      baseUrl: env.CJ_API_BASE_URL || "https://developers.cjdropshipping.com/api2.0/v1",
      accessToken: env.CJ_ACCESS_TOKEN || "",
      platformToken: env.CJ_PLATFORM_TOKEN || "",
      logisticName: env.CJ_LOGISTIC_NAME || "PostNL",
      fromCountryCode: env.CJ_FROM_COUNTRY_CODE || "CN",
      platform: env.CJ_PLATFORM || "Api",
      payType: env.CJ_PAY_TYPE || "2",
      orderFlow: Number(env.CJ_ORDER_FLOW || 1),
    },
  };
}

export function supplierMappingIsReady(catalogItem) {
  return supplierProductMappingIsReady(catalogItem) && supplierPaymentIsReady(catalogItem);
}

function supplierProductMappingIsReady(catalogItem) {
  const supplier = catalogItem?.supplier || {};
  return (
    catalogItem?.fulfillmentEnabled === true &&
    catalogItem?.stockStatus === "in_stock" &&
    present(supplier.provider) &&
    (present(supplier.variantId) || present(supplier.sku))
  );
}

export function supplierPaymentIsReady(catalogItem) {
  const supplier = catalogItem?.supplier || {};
  return automaticSupplierPaymentModes.has(normalizeProvider(supplier.paymentMode));
}

export function skuCanShip(sku, catalog = catalogBySku) {
  return supplierMappingIsReady(catalog?.[sku]);
}

function missingShippingFields(order) {
  const address = order.shippingAddress || {};
  const missing = [];

  if (!present(order.customerName)) missing.push("customerName");
  if (!present(order.customerEmail)) missing.push("customerEmail");
  if (!present(address.line1)) missing.push("shippingAddress.line1");
  if (!present(address.city)) missing.push("shippingAddress.city");
  if (!present(address.country)) missing.push("shippingAddress.country");

  return missing;
}

function countryName(countryCode) {
  const names = {
    AU: "Australia",
    CA: "Canada",
    DE: "Germany",
    DK: "Denmark",
    FR: "France",
    GB: "United Kingdom",
    IE: "Ireland",
    NL: "Netherlands",
    NO: "Norway",
    SE: "Sweden",
    US: "United States",
  };

  return names[countryCode] || countryCode;
}

export function buildFulfillmentPayload(order, catalogItem) {
  const supplier = catalogItem?.supplier || {};
  const address = order.shippingAddress || {};

  return cleanObject({
    source: "dockcycle-stripe",
    orderId: order.checkoutSessionId,
    idempotencyKey: `dockcycle:${order.checkoutSessionId}`,
    stripe: cleanObject({
      eventId: order.stripeEventId,
      checkoutSessionId: order.checkoutSessionId,
      paymentIntentId: order.paymentIntentId,
      paymentLinkId: order.paymentLinkId,
      livemode: order.livemode,
    }),
    payment: cleanObject({
      status: order.paymentStatus,
      amountTotal: order.amountTotal,
      currency: order.currency,
    }),
    customer: cleanObject({
      name: order.customerName,
      email: order.customerEmail,
      phone: order.customerPhone,
    }),
    shippingAddress: cleanObject({
      name: order.customerName,
      line1: address.line1,
      line2: address.line2,
      city: address.city,
      state: address.state,
      postalCode: address.postal_code,
      country: address.country,
    }),
    items: [
      cleanObject({
        quantity: catalogItem?.quantity || 1,
        storeSku: order.sku,
        productName: order.productName,
        modelKey: order.modelKey,
        modelLabel: order.modelLabel,
        kitContents: catalogItem?.kitContents || [],
        supplier: cleanObject({
          provider: supplier.provider,
          productId: supplier.productId,
          variantId: supplier.variantId,
          sku: supplier.sku,
          shipFrom: supplier.shipFrom,
          shipMethod: supplier.shipMethod,
          paymentMode: supplier.paymentMode,
          paymentReference: supplier.paymentReference,
        }),
      }),
    ],
    note:
      "DockCycle compatible replacement consumables. Manufacturer names identify compatibility only.",
  });
}

function signPayload(payloadText, signingSecret, timestamp) {
  return createHmac("sha256", signingSecret)
    .update(`${timestamp}.${payloadText}`)
    .digest("hex");
}

export async function submitFulfillmentPayload(payload, config, fetchImpl = fetch) {
  const payloadText = JSON.stringify(payload);
  const headers = {
    "Content-Type": "application/json",
    "Idempotency-Key": payload.idempotencyKey,
    "User-Agent": "DockCycle-Fulfillment/1.0",
    "X-DockCycle-Order-Id": payload.orderId,
  };

  if (present(config.apiKey)) {
    headers.Authorization = `Bearer ${config.apiKey}`;
  }

  if (present(config.signingSecret)) {
    const timestamp = Math.floor(Date.now() / 1000);
    headers["X-DockCycle-Signature"] =
      `t=${timestamp},v1=${signPayload(payloadText, config.signingSecret, timestamp)}`;
  }

  const response = await fetchImpl(config.webhookUrl, {
    method: "POST",
    headers,
    body: payloadText,
  });
  const responseText = await response.text();
  let providerResponse = responseText;

  try {
    providerResponse = responseText ? JSON.parse(responseText) : null;
  } catch {
    providerResponse = responseText;
  }

  if (!response.ok) {
    return {
      status: "fulfillment_failed",
      reason: `Fulfillment provider returned HTTP ${response.status}.`,
      providerStatus: response.status,
      providerResponse,
      payload,
    };
  }

  return {
    status: "submitted_to_fulfillment",
    reason: "Fulfillment provider accepted the order.",
    providerStatus: response.status,
    providerResponse,
    payload,
  };
}

export function buildCjOrderPayload(payload, config) {
  const item = payload.items[0] || {};
  const supplier = item.supplier || {};
  const address = payload.shippingAddress || {};

  return cleanObject({
    orderNumber: payload.orderId,
    shippingZip: address.postalCode || "",
    shippingCountry: countryName(address.country),
    shippingCountryCode: address.country,
    shippingProvince: address.state || address.city,
    shippingCity: address.city,
    shippingPhone: payload.customer?.phone || "",
    shippingCustomerName: payload.customer?.name,
    shippingAddress: address.line1,
    shippingAddress2: address.line2 || "",
    email: payload.customer?.email,
    payType: config.cj.payType,
    logisticName: supplier.shipMethod || config.cj.logisticName,
    fromCountryCode: config.cj.fromCountryCode,
    platform: config.cj.platform,
    orderFlow: config.cj.orderFlow,
    remark: payload.note,
    products: [
      cleanObject({
        vid: supplier.variantId,
        sku: supplier.sku,
        quantity: item.quantity || 1,
        storeLineItemId: `${payload.orderId}:${item.storeSku}`,
      }),
    ],
  });
}

export async function submitCjOrder(payload, config, fetchImpl = fetch) {
  if (!present(config.cj.accessToken)) {
    return {
      status: "blocked_fulfillment_endpoint",
      reason: "CJ_ACCESS_TOKEN is not configured.",
      payload,
    };
  }

  const cjPayload = buildCjOrderPayload(payload, config);
  const headers = {
    "CJ-Access-Token": config.cj.accessToken,
    "Content-Type": "application/json",
    "User-Agent": "DockCycle-Fulfillment/1.0",
  };

  if (present(config.cj.platformToken)) {
    headers.platformToken = config.cj.platformToken;
  }

  const response = await fetchImpl(`${config.cj.baseUrl}/shopping/order/createOrderV2`, {
    method: "POST",
    headers,
    body: JSON.stringify(cjPayload),
  });
  const responseText = await response.text();
  let providerResponse = responseText;

  try {
    providerResponse = responseText ? JSON.parse(responseText) : null;
  } catch {
    providerResponse = responseText;
  }

  if (!response.ok || providerResponse?.result === false) {
    return {
      status: "fulfillment_failed",
      reason: response.ok
        ? `CJ returned an error: ${providerResponse?.message || "unknown error"}.`
        : `CJ returned HTTP ${response.status}.`,
      providerStatus: response.status,
      providerResponse,
      payload,
      cjPayload,
    };
  }

  return {
    status: "submitted_to_fulfillment",
    reason: "CJ accepted the paid order.",
    providerStatus: response.status,
    providerResponse,
    payload,
    cjPayload,
  };
}

export async function processFulfillmentOrder(order, options = {}) {
  const config = options.config || getFulfillmentConfig(options.env || process.env);
  const catalog = options.catalogBySku || catalogBySku;
  const catalogItem = order.sku ? catalog[order.sku] : null;
  const supplierProvider = catalogItem?.supplier?.provider;
  const payload = buildFulfillmentPayload(order, catalogItem);

  if (order.paymentStatus !== "paid") {
    return {
      status: "payment_not_paid",
      reason: "Checkout completed, but payment status is not paid yet.",
      payload,
    };
  }

  const missingFields = missingShippingFields(order);
  if (missingFields.length > 0) {
    return {
      status: "manual_review",
      reason: `Order is missing required shipping data: ${missingFields.join(", ")}.`,
      payload,
    };
  }

  if (!catalogItem) {
    return {
      status: "blocked_supplier_mapping",
      reason: `No fulfillment catalog entry exists for SKU ${order.sku || "(missing)"}.`,
      payload,
    };
  }

  if (!supplierProductMappingIsReady(catalogItem)) {
    return {
      status: "blocked_supplier_mapping",
      reason:
        "SKU is not enabled for automatic fulfillment or is missing supplier product/variant mapping.",
      payload,
    };
  }

  if (!supplierPaymentIsReady(catalogItem)) {
    return {
      status: "blocked_supplier_payment",
      reason:
        "SKU does not have a confirmed supplier payment arrangement for automatic fulfillment.",
      payload,
    };
  }

  if (config.mode === "manual") {
    return {
      status: "blocked_fulfillment_endpoint",
      reason: "No fulfillment provider endpoint is configured.",
      payload,
    };
  }

  if (isCjProvider(configuredProvider(config)) && !isCjProvider(supplierProvider)) {
    return {
      status: "blocked_provider_mismatch",
      reason:
        "Configured CJ fulfillment cannot safely submit a SKU whose supplier provider is not CJ.",
      payload,
    };
  }

  const provider = isCjProvider(supplierProvider) ? "cj" : configuredProvider(config);
  if (provider === "cj") {
    return submitCjOrder(payload, config, options.fetchImpl || fetch);
  }

  if (!present(config.webhookUrl)) {
    return {
      status: "blocked_fulfillment_endpoint",
      reason: "No fulfillment provider endpoint is configured.",
      payload,
    };
  }

  return submitFulfillmentPayload(payload, config, options.fetchImpl || fetch);
}
