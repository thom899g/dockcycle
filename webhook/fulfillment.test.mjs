import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCjOrderPayload,
  buildFulfillmentPayload,
  processFulfillmentOrder,
  skuCanShip,
  supplierPaymentIsReady,
} from "./fulfillment.js";

const paidOrder = {
  stripeEventId: "evt_test",
  livemode: true,
  checkoutSessionId: "cs_test_123",
  paymentIntentId: "pi_test_123",
  paymentStatus: "paid",
  amountTotal: 3299,
  currency: "usd",
  paymentLinkId: "plink_test",
  sku: "DC-RR-QREVO-ANNUAL",
  productName: "Annual maintenance kit",
  modelKey: "roborock-qrevo",
  modelLabel: "Roborock Qrevo series",
  customerName: "Test Customer",
  customerEmail: "customer@example.com",
  customerPhone: "+4512345678",
  shippingAddress: {
    line1: "Test Street 1",
    city: "Copenhagen",
    postal_code: "1000",
    country: "DK",
  },
};

const mappedCatalog = {
  "DC-RR-QREVO-ANNUAL": {
    storeSku: "DC-RR-QREVO-ANNUAL",
    productName: "Annual maintenance kit",
    modelKey: "roborock-qrevo",
    modelLabel: "Roborock Qrevo series",
    quantity: 1,
    kitContents: ["dock dust bags"],
    fulfillmentEnabled: true,
    stockStatus: "in_stock",
    supplier: {
      provider: "test-provider",
      productId: "supplier-product",
      variantId: "supplier-variant",
      sku: "supplier-sku",
      shipFrom: "China warehouse",
      shipMethod: "tracked economy",
      paymentMode: "prepaid_balance",
    },
  },
};

test("builds a supplier payload with the selected DockCycle SKU", () => {
  const payload = buildFulfillmentPayload(paidOrder, mappedCatalog["DC-RR-QREVO-ANNUAL"]);

  assert.equal(payload.orderId, "cs_test_123");
  assert.equal(payload.items[0].storeSku, "DC-RR-QREVO-ANNUAL");
  assert.equal(payload.items[0].supplier.variantId, "supplier-variant");
  assert.equal(payload.shippingAddress.country, "DK");
});

test("blocks unpaid checkout sessions", async () => {
  const result = await processFulfillmentOrder(
    { ...paidOrder, paymentStatus: "unpaid" },
    { catalogBySku: mappedCatalog },
  );

  assert.equal(result.status, "payment_not_paid");
});

test("blocks orders without supplier mapping", async () => {
  const result = await processFulfillmentOrder(paidOrder, {
    catalogBySku: {
      "DC-RR-QREVO-ANNUAL": {
        ...mappedCatalog["DC-RR-QREVO-ANNUAL"],
        fulfillmentEnabled: false,
      },
    },
  });

  assert.equal(result.status, "blocked_supplier_mapping");
});

test("blocks enabled SKUs that are still missing supplier variant data", async () => {
  const result = await processFulfillmentOrder(paidOrder, {
    catalogBySku: {
      "DC-RR-QREVO-ANNUAL": {
        ...mappedCatalog["DC-RR-QREVO-ANNUAL"],
        supplier: {
          provider: "test-provider",
          productId: "supplier-product",
          variantId: "",
          sku: "",
        },
      },
    },
  });

  assert.equal(result.status, "blocked_supplier_mapping");
});

test("blocks mapped SKUs that are not explicitly in stock", async () => {
  const result = await processFulfillmentOrder(paidOrder, {
    catalogBySku: {
      "DC-RR-QREVO-ANNUAL": {
        ...mappedCatalog["DC-RR-QREVO-ANNUAL"],
        stockStatus: "out_of_stock",
      },
    },
  });

  assert.equal(result.status, "blocked_supplier_mapping");
});

test("blocks mapped SKUs without a supplier payment arrangement", async () => {
  const result = await processFulfillmentOrder(paidOrder, {
    catalogBySku: {
      "DC-RR-QREVO-ANNUAL": {
        ...mappedCatalog["DC-RR-QREVO-ANNUAL"],
        supplier: {
          ...mappedCatalog["DC-RR-QREVO-ANNUAL"].supplier,
          paymentMode: "",
        },
      },
    },
  });

  assert.equal(result.status, "blocked_supplier_payment");
  assert.equal(
    supplierPaymentIsReady(mappedCatalog["DC-RR-QREVO-ANNUAL"]),
    true,
  );
});

test("routes paid orders with incomplete shipping data to manual review", async () => {
  const result = await processFulfillmentOrder(
    {
      ...paidOrder,
      shippingAddress: {
        line1: "Test Street 1",
        country: "DK",
      },
    },
    { catalogBySku: mappedCatalog },
  );

  assert.equal(result.status, "manual_review");
  assert.match(result.reason, /shippingAddress\.city/);
});

test("only treats fully mapped enabled SKUs as shippable", () => {
  assert.equal(skuCanShip("DC-RR-QREVO-ANNUAL", mappedCatalog), true);
  assert.equal(
    skuCanShip("DC-RR-QREVO-ANNUAL", {
      "DC-RR-QREVO-ANNUAL": {
        ...mappedCatalog["DC-RR-QREVO-ANNUAL"],
        fulfillmentEnabled: false,
      },
    }),
    false,
  );
  assert.equal(skuCanShip("DC-RR-QREVO-ANNUAL", {}), false);
});

test("does not submit CJ orders without a configured access token", async () => {
  const result = await processFulfillmentOrder(paidOrder, {
    catalogBySku: {
      "DC-RR-QREVO-ANNUAL": {
        ...mappedCatalog["DC-RR-QREVO-ANNUAL"],
        supplier: {
          provider: "cj",
          productId: "cj-product",
          variantId: "cj-variant",
          sku: "cj-sku",
          shipMethod: "PostNL",
          paymentMode: "cj_wallet",
        },
      },
    },
    config: {
      provider: "cj",
      mode: "webhook",
      cj: {
        baseUrl: "https://developers.cjdropshipping.com/api2.0/v1",
        accessToken: "",
        platformToken: "",
        logisticName: "PostNL",
        fromCountryCode: "CN",
        platform: "Api",
        payType: "2",
        orderFlow: 1,
      },
    },
  });

  assert.equal(result.status, "blocked_fulfillment_endpoint");
  assert.match(result.reason, /CJ_ACCESS_TOKEN/);
});

test("blocks CJ submission when the SKU is mapped to a non-CJ supplier", async () => {
  const result = await processFulfillmentOrder(paidOrder, {
    catalogBySku: mappedCatalog,
    config: {
      provider: "cj",
      mode: "webhook",
      cj: {
        baseUrl: "https://developers.cjdropshipping.com/api2.0/v1",
        accessToken: "cj-token",
        platformToken: "",
        logisticName: "PostNL",
        fromCountryCode: "CN",
        platform: "Api",
        payType: "2",
        orderFlow: 1,
      },
    },
    fetchImpl: async () => {
      throw new Error("CJ should not be called for a non-CJ supplier.");
    },
  });

  assert.equal(result.status, "blocked_provider_mismatch");
});

test("submits mapped paid orders to the fulfillment webhook", async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return {
      ok: true,
      status: 202,
      text: async () => JSON.stringify({ supplierOrderId: "supplier-order-1" }),
    };
  };

  const result = await processFulfillmentOrder(paidOrder, {
    catalogBySku: mappedCatalog,
    config: {
      mode: "webhook",
      webhookUrl: "https://supplier.example/orders",
      apiKey: "test-key",
      signingSecret: "test-signing-secret",
    },
    fetchImpl,
  });

  assert.equal(result.status, "submitted_to_fulfillment");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://supplier.example/orders");
  assert.equal(calls[0].options.headers.Authorization, "Bearer test-key");
  assert.match(calls[0].options.headers["X-DockCycle-Signature"], /^t=\d+,v1=/);
});

test("builds a CJ order payload from the paid Stripe order", () => {
  const payload = buildFulfillmentPayload(paidOrder, {
    ...mappedCatalog["DC-RR-QREVO-ANNUAL"],
    supplier: {
      provider: "cj",
      variantId: "cj-variant",
      sku: "cj-sku",
      shipMethod: "PostNL",
    },
  });
  const cjPayload = buildCjOrderPayload(payload, {
    cj: {
      logisticName: "PostNL",
      fromCountryCode: "CN",
      platform: "Api",
      payType: "2",
      orderFlow: 1,
    },
  });

  assert.equal(cjPayload.orderNumber, "cs_test_123");
  assert.equal(cjPayload.shippingCountry, "Denmark");
  assert.equal(cjPayload.shippingCountryCode, "DK");
  assert.equal(cjPayload.products[0].vid, "cj-variant");
  assert.equal(cjPayload.products[0].sku, "cj-sku");
  assert.equal(cjPayload.products[0].quantity, 1);
});

test("submits mapped paid orders to CJ", async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ result: true, data: { orderNumber: "cj-order-1" } }),
    };
  };

  const result = await processFulfillmentOrder(paidOrder, {
    catalogBySku: {
      "DC-RR-QREVO-ANNUAL": {
        ...mappedCatalog["DC-RR-QREVO-ANNUAL"],
        supplier: {
          provider: "cj",
          productId: "cj-product",
          variantId: "cj-variant",
          sku: "cj-sku",
          shipMethod: "PostNL",
          paymentMode: "cj_wallet",
        },
      },
    },
    config: {
      provider: "cj",
      mode: "webhook",
      cj: {
        baseUrl: "https://developers.cjdropshipping.com/api2.0/v1",
        accessToken: "cj-token",
        platformToken: "",
        logisticName: "PostNL",
        fromCountryCode: "CN",
        platform: "Api",
        payType: "2",
        orderFlow: 1,
      },
    },
    fetchImpl,
  });

  assert.equal(result.status, "submitted_to_fulfillment");
  assert.equal(calls.length, 1);
  assert.equal(
    calls[0].url,
    "https://developers.cjdropshipping.com/api2.0/v1/shopping/order/createOrderV2",
  );
  assert.equal(calls[0].options.headers["CJ-Access-Token"], "cj-token");
  const sentPayload = JSON.parse(calls[0].options.body);
  assert.equal(sentPayload.products[0].vid, "cj-variant");
});

test("uses CJ when the SKU supplier provider is CJ", async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ result: true, data: { orderNumber: "cj-order-2" } }),
    };
  };

  const result = await processFulfillmentOrder(paidOrder, {
    catalogBySku: {
      "DC-RR-QREVO-ANNUAL": {
        ...mappedCatalog["DC-RR-QREVO-ANNUAL"],
        supplier: {
          provider: "CJ Dropshipping",
          productId: "cj-product",
          variantId: "cj-variant",
          sku: "cj-sku",
          shipMethod: "PostNL",
          paymentMode: "cj_wallet",
        },
      },
    },
    config: {
      provider: "webhook",
      mode: "webhook",
      webhookUrl: "https://supplier.example/orders",
      cj: {
        baseUrl: "https://developers.cjdropshipping.com/api2.0/v1",
        accessToken: "cj-token",
        platformToken: "",
        logisticName: "PostNL",
        fromCountryCode: "CN",
        platform: "Api",
        payType: "2",
        orderFlow: 1,
      },
    },
    fetchImpl,
  });

  assert.equal(result.status, "submitted_to_fulfillment");
  assert.equal(
    calls[0].url,
    "https://developers.cjdropshipping.com/api2.0/v1/shopping/order/createOrderV2",
  );
});
