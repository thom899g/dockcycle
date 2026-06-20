import { readFile } from "node:fs/promises";
import fulfillmentCatalog from "../webhook/fulfillment-catalog.json" with { type: "json" };
import paymentLinkMap from "../webhook/payment-link-map.json" with { type: "json" };

const envPath = process.env.STRIPE_ENV_PATH || "/Users/thomashansen/Desktop/prooflayered/.env";
const applyChanges = process.argv.includes("--apply");
const catalog = fulfillmentCatalog.bySku || {};
const paymentLinks = paymentLinkMap.byPaymentLinkId || {};
const automaticSupplierPaymentModes = new Set([
  "cjwallet",
  "invoiceterms",
  "platformautopay",
  "prepaidbalance",
  "suppliercredit",
]);

function parseEnv(text) {
  const env = {};
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const index = line.indexOf("=");
    const key = line.slice(0, index).trim();
    const value = line.slice(index + 1).trim().replace(/^['"]|['"]$/g, "");
    env[key] = value;
  }
  return env;
}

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

async function stripeRequest(secretKey, paymentLinkId, active) {
  const body = new URLSearchParams({ active: String(active) });
  const response = await fetch(`https://api.stripe.com/v1/payment_links/${paymentLinkId}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(
      `${paymentLinkId} failed: ${payload.error?.message || JSON.stringify(payload)}`,
    );
  }

  return payload;
}

let env = {};
try {
  env = parseEnv(await readFile(envPath, "utf8"));
} catch {
  env = {};
}

const secretKey =
  process.env.STRIPE_SECRET_KEY ||
  process.env.STRIPE_API_KEY ||
  env.STRIPE_SECRET_KEY ||
  env.STRIPE_API_KEY;

if (applyChanges && (!secretKey || !/^[sr]k_/.test(secretKey))) {
  throw new Error("STRIPE_SECRET_KEY is missing or invalid.");
}

let activeCount = 0;
let inactiveCount = 0;

for (const [paymentLinkId, link] of Object.entries(paymentLinks)) {
  const shouldBeActive = supplierMappingIsReady(catalog[link.sku]);

  if (shouldBeActive) {
    activeCount += 1;
  } else {
    inactiveCount += 1;
  }

  if (!applyChanges) {
    console.log(
      `[dry-run] ${paymentLinkId} ${link.sku} -> active=${shouldBeActive}`,
    );
    continue;
  }

  const updated = await stripeRequest(secretKey, paymentLinkId, shouldBeActive);
  console.log(`${updated.id} ${link.sku} -> active=${updated.active}`);
}

console.log(
  `${applyChanges ? "Synced" : "Dry run"} Stripe Payment Links: ${activeCount} active, ${inactiveCount} inactive.`,
);

if (!applyChanges) {
  console.log("Run with --apply to update Stripe.");
}
