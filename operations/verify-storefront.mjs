import { readFileSync } from "node:fs";
import vm from "node:vm";
import fulfillmentCatalog from "../webhook/fulfillment-catalog.json" with { type: "json" };

const context = { window: {} };
vm.createContext(context);

for (const file of ["../payment-links.js", "../fulfillment-availability.js"]) {
  vm.runInContext(readFileSync(new URL(file, import.meta.url), "utf8"), context, {
    filename: file,
  });
}

const links = context.window.DockCyclePaymentLinks?.links || {};
const availability = context.window.DockCycleAvailability?.bySku || {};
const catalog = fulfillmentCatalog.bySku || {};
const failures = [];
const seenSkus = new Set();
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

for (const [productName, modelLinks] of Object.entries(links)) {
  for (const [modelKey, link] of Object.entries(modelLinks)) {
    if (!link?.sku) {
      failures.push(`${productName}/${modelKey} has no SKU.`);
      continue;
    }

    seenSkus.add(link.sku);

    if (!catalog[link.sku]) {
      failures.push(`${link.sku} is in payment-links.js but missing from fulfillment catalog.`);
    }

    if (!availability[link.sku]) {
      failures.push(`${link.sku} is in payment-links.js but missing from fulfillment availability.`);
      continue;
    }

    const storefrontAvailable = availability[link.sku].available === true;
    const backendCanShip = supplierMappingIsReady(catalog[link.sku]);

    if (storefrontAvailable !== backendCanShip) {
      failures.push(
        `${link.sku} storefront availability does not match fulfillment catalog readiness.`,
      );
    }

    if (storefrontAvailable && !link.url) {
      failures.push(`${link.sku} is marked available but has no frontend checkout URL.`);
    }

    if (!storefrontAvailable && link.url) {
      failures.push(`${link.sku} is sold out but still exposes a frontend checkout URL.`);
    }

    if (storefrontAvailable && !backendCanShip) {
      failures.push(`${link.sku} is buyable on the storefront but not shippable by the webhook.`);
    }
  }
}

for (const sku of Object.keys(catalog)) {
  if (!availability[sku]) {
    failures.push(`${sku} exists in fulfillment catalog but is missing from storefront availability.`);
  }
}

for (const sku of Object.keys(availability)) {
  if (!catalog[sku]) {
    failures.push(`${sku} exists in storefront availability but is missing from fulfillment catalog.`);
  }
}

if (failures.length > 0) {
  console.error("Storefront verification failed:");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exitCode = 1;
} else {
  console.log(
    `Storefront verification passed: ${seenSkus.size} payment SKUs are not marked buyable unless the backend can ship them.`,
  );
}
