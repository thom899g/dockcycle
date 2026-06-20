import { readFile, writeFile } from "node:fs/promises";

const envPath = "/Users/thomashansen/Desktop/prooflayered/.env";
const outputPath = new URL("./stripe-payment-links.json", import.meta.url);

const modelVariants = [
  {
    key: "roborock-qrevo",
    label: "Roborock Qrevo series",
    modelFamily:
      "Roborock Qrevo / Qrevo S / Qrevo Pro / Qrevo MaxV / Qrevo Master / Qrevo Plus / Qrevo Slim",
  },
  {
    key: "roborock-s8",
    label: "Roborock S8 Max Ultra",
    modelFamily: "Roborock S8 Max Ultra / S8 MaxV Ultra",
  },
  {
    key: "roborock-saros",
    label: "Roborock Saros / QV35",
    modelFamily: "Roborock Saros / QV35 dock family",
  },
  {
    key: "dreame-l10s",
    label: "Dreame L10s / L20 Ultra",
    modelFamily: "Dreame L10s Ultra / L20 Ultra",
  },
  {
    key: "dreame-x40",
    label: "Dreame L40 / X40 Ultra",
    modelFamily: "Dreame L40 Ultra / X40 Ultra",
  },
  {
    key: "eufy-x10",
    label: "Eufy X10 Pro Omni",
    modelFamily: "Eufy X10 Pro Omni",
  },
];

const offers = [
  {
    key: "annual-kit",
    siteProduct: "Annual maintenance kit",
    buttonProduct: "Annual maintenance kit",
    skuSuffix: "ANNUAL",
    price: 3299,
    description:
      "Compatible replacement annual kit with dust bags, HEPA-style filters, side brushes, mop pads, cleaning brush, and reorder card.",
  },
  {
    key: "bag-12",
    siteProduct: "12-pack dock dust bags",
    buttonProduct: "12-pack dock dust bags",
    skuSuffix: "BAG12",
    price: 1899,
    description: "Compatible replacement 12-pack of disposable dust bags for auto-empty docks.",
  },
  {
    key: "refresh",
    siteProduct: "Filter and brush refresh",
    buttonProduct: "Filter and brush refresh",
    skuSuffix: "REFRESH",
    price: 1699,
    description:
      "Compatible replacement filter and brush refresh set with HEPA-style filters, side brushes, and detail brush.",
  },
];

const modelSkuPrefixes = {
  "roborock-qrevo": "DC-RR-QREVO",
  "roborock-s8": "DC-RR-S8MAX",
  "roborock-saros": "DC-RR-SAROS",
  "dreame-l10s": "DC-DR-L10S",
  "dreame-x40": "DC-DR-X40",
  "eufy-x10": "DC-EU-X10",
};

const allowedCountries = ["US", "DK", "SE", "NO", "DE", "NL", "FR", "GB", "IE", "CA", "AU"];
const invoiceFooter =
  "DockCycle provides compatible replacement consumables for robot vacuum auto-empty docks. Manufacturer names are used only to identify compatibility. DockCycle is not affiliated with Roborock, Dreame, Eufy, Ecovacs, iRobot, or other manufacturers.";
const invoiceDescription =
  "Paid invoice for DockCycle compatible robot vacuum refill consumables.";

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

async function stripeRequest(secretKey, path, params) {
  const body = new URLSearchParams(params);
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(`${path} failed: ${payload.error?.message || JSON.stringify(payload)}`);
  }
  return payload;
}

function skuFor(modelKey, suffix) {
  return `${modelSkuPrefixes[modelKey]}-${suffix}`;
}

let env = {};
try {
  env = parseEnv(await readFile(envPath, "utf8"));
} catch {
  env = {};
}

const secretKey = process.env.STRIPE_SECRET_KEY || env.STRIPE_SECRET_KEY;

if (!secretKey || !/^[sr]k_/.test(secretKey)) {
  throw new Error("STRIPE_SECRET_KEY is missing or invalid.");
}

const currency = (env.STRIPE_CURRENCY || "usd").toLowerCase();
const result = {
  createdAt: new Date().toISOString(),
  mode: secretKey.includes("_live_") ? "live" : "test",
  currency,
  links: {},
};

for (const offer of offers) {
  result.links[offer.buttonProduct] = {};

  for (const model of modelVariants) {
    const sku = skuFor(model.key, offer.skuSuffix);
    const name = `DockCycle ${offer.siteProduct} - ${model.label}`;
    const product = await stripeRequest(secretKey, "products", {
      name,
      description: offer.description,
      "metadata[sku]": sku,
      "metadata[model_key]": model.key,
      "metadata[model_family]": model.modelFamily,
      "metadata[offer_key]": offer.key,
    });

    const price = await stripeRequest(secretKey, "prices", {
      product: product.id,
      unit_amount: String(offer.price),
      currency,
      "metadata[sku]": sku,
      "metadata[model_key]": model.key,
      "metadata[offer_key]": offer.key,
    });

    const params = {
      "line_items[0][price]": price.id,
      "line_items[0][quantity]": "1",
      "after_completion[type]": "hosted_confirmation",
      "phone_number_collection[enabled]": "true",
      "metadata[sku]": sku,
      "metadata[model_key]": model.key,
      "metadata[model_family]": model.modelFamily,
      "metadata[offer_key]": offer.key,
      "invoice_creation[enabled]": "true",
      "invoice_creation[invoice_data][description]": invoiceDescription,
      "invoice_creation[invoice_data][footer]": invoiceFooter,
      "invoice_creation[invoice_data][metadata][sku]": sku,
      "invoice_creation[invoice_data][metadata][model_key]": model.key,
      "invoice_creation[invoice_data][metadata][product_name]": offer.buttonProduct,
      "invoice_creation[invoice_data][custom_fields][0][name]": "DockCycle SKU",
      "invoice_creation[invoice_data][custom_fields][0][value]": sku,
      "invoice_creation[invoice_data][custom_fields][1][name]": "Model",
      "invoice_creation[invoice_data][custom_fields][1][value]": model.label,
    };

    allowedCountries.forEach((country, index) => {
      params[`shipping_address_collection[allowed_countries][${index}]`] = country;
    });

    const link = await stripeRequest(secretKey, "payment_links", params);
    result.links[offer.buttonProduct][model.key] = {
      url: link.url,
      sku,
      productId: product.id,
      priceId: price.id,
      paymentLinkId: link.id,
      label: model.label,
      amount: offer.price,
      currency,
    };

    console.log(`${sku} -> ${link.url}`);
  }
}

await writeFile(outputPath, `${JSON.stringify(result, null, 2)}\n`);
console.log(`Saved ${outputPath.pathname}`);
