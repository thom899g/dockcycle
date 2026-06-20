import { writeFileSync } from "node:fs";
import fulfillmentCatalog from "../webhook/fulfillment-catalog.json" with { type: "json" };

const soldOutReason = "Supplier stock and single-order shipping are being confirmed.";
const catalog = fulfillmentCatalog.bySku || {};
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

function normalize(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");
}

function supplierPaymentIsReady(catalogItem) {
  return automaticSupplierPaymentModes.has(normalize(catalogItem?.supplier?.paymentMode));
}

function supplierMappingIsReady(catalogItem) {
  const supplier = catalogItem?.supplier || {};
  return (
    catalogItem?.fulfillmentEnabled === true &&
    catalogItem?.stockStatus === "in_stock" &&
    present(supplier.provider) &&
    (present(supplier.variantId) || present(supplier.sku)) &&
    supplierPaymentIsReady(catalogItem)
  );
}

function unavailableReason(item) {
  if (item?.stockStatus === "out_of_stock") {
    return "Supplier stock is currently out.";
  }

  if (item?.fulfillmentEnabled === true && item?.stockStatus !== "in_stock") {
    return "Supplier stock must be confirmed before checkout opens.";
  }

  if (item?.fulfillmentEnabled === true && !supplierPaymentIsReady(item)) {
    return "Supplier payment method must be configured before checkout opens.";
  }

  return soldOutReason;
}

const availability = Object.fromEntries(
  Object.entries(catalog).map(([sku, item]) => {
    const available = supplierMappingIsReady(item);

    return [
      sku,
      {
        available,
        status: available ? "available" : "sold_out",
        reason: available ? "Ready for automatic fulfillment." : unavailableReason(item),
      },
    ];
  }),
);

const output = {
  updatedAt: fulfillmentCatalog.updatedAt || new Date().toISOString(),
  source: "webhook/fulfillment-catalog.json",
  defaultAvailable: false,
  soldOutMessage: soldOutReason,
  bySku: availability,
};

writeFileSync(
  new URL("../fulfillment-availability.js", import.meta.url),
  `window.DockCycleAvailability = ${JSON.stringify(output, null, 2)};\n`,
);

console.log(
  `Synced fulfillment-availability.js from ${Object.keys(availability).length} catalog SKUs.`,
);
