import { writeFileSync } from "node:fs";
import stripePaymentLinks from "./stripe-payment-links.json" with { type: "json" };
import fulfillmentCatalog from "../webhook/fulfillment-catalog.json" with { type: "json" };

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

function supplierMappingIsReady(catalogItem) {
  const supplier = catalogItem?.supplier || {};
  return (
    catalogItem?.fulfillmentEnabled === true &&
    catalogItem?.stockStatus === "in_stock" &&
    present(supplier.provider) &&
    (present(supplier.variantId) || present(supplier.sku)) &&
    automaticSupplierPaymentModes.has(normalize(supplier.paymentMode))
  );
}

let totalLinks = 0;
let publicCheckoutUrls = 0;

const links = Object.fromEntries(
  Object.entries(stripePaymentLinks.links || {}).map(([productName, modelLinks]) => [
    productName,
    Object.fromEntries(
      Object.entries(modelLinks || {}).map(([modelKey, link]) => {
        totalLinks += 1;

        const output = {
          sku: link.sku,
          productId: link.productId,
          priceId: link.priceId,
          paymentLinkId: link.paymentLinkId,
          label: link.label,
          amount: link.amount,
          currency: link.currency,
        };

        if (supplierMappingIsReady(catalog[link.sku])) {
          output.url = link.url;
          publicCheckoutUrls += 1;
        }

        return [modelKey, output];
      }),
    ),
  ]),
);

const output = {
  mode: stripePaymentLinks.mode,
  currency: stripePaymentLinks.currency,
  source: {
    links: "operations/stripe-payment-links.json",
    availability: "webhook/fulfillment-catalog.json",
  },
  updatedAt: fulfillmentCatalog.updatedAt || stripePaymentLinks.createdAt,
  links,
};

writeFileSync(
  new URL("../payment-links.js", import.meta.url),
  `window.DockCyclePaymentLinks = ${JSON.stringify(output, null, 2)};\n`,
);

console.log(
  `Synced payment-links.js: ${publicCheckoutUrls}/${totalLinks} checkout URLs are public.`,
);
