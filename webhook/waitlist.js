import { createHash } from "node:crypto";

const allowedModels = {
  "roborock-qrevo": "Roborock Qrevo series",
  "roborock-s8": "Roborock S8 Max Ultra",
  "roborock-saros": "Roborock Saros / QV35",
  "dreame-l10s": "Dreame L10s / L20 Ultra",
  "dreame-x40": "Dreame L40 / X40 Ultra",
  "eufy-x10": "Eufy X10 Pro Omni",
};

const allowedProducts = new Set([
  "Annual maintenance kit",
  "12-pack dock dust bags",
  "Filter and brush refresh",
]);

const allowedUrgency = new Set(["ready-now", "within-month", "researching"]);

function cleanText(value, maxLength = 160) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function cleanEmail(value) {
  return cleanText(value, 254).toLowerCase();
}

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function deterministicWaitlistId(email, modelKey, productName) {
  const hash = createHash("sha256").update(`${email}|${modelKey}|${productName}`).digest("hex");
  return `wl_${hash.slice(0, 24)}`;
}

export function validateWaitlistRequest(body = {}, context = {}) {
  const errors = [];
  const honeypot = cleanText(body.website || body.company || "", 120);

  if (honeypot) {
    return { ok: false, bot: true, errors: ["Spam submission ignored."] };
  }

  const customerEmail = cleanEmail(body.customerEmail);
  const modelKey = cleanText(body.modelKey, 60);
  const productName = cleanText(body.productName, 80);
  const sku = cleanText(body.sku, 80);
  const country = cleanText(body.country, 80);
  const rawUrgency = cleanText(body.urgency, 40);
  const urgency = allowedUrgency.has(rawUrgency) ? rawUrgency : "researching";

  if (!validEmail(customerEmail)) {
    errors.push("A valid customerEmail is required.");
  }

  if (!allowedModels[modelKey]) {
    errors.push("A supported modelKey is required.");
  }

  if (!allowedProducts.has(productName)) {
    errors.push("A supported productName is required.");
  }

  if (errors.length) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    request: {
      waitlistId: deterministicWaitlistId(customerEmail, modelKey, productName),
      customerEmail,
      modelKey,
      modelLabel: allowedModels[modelKey],
      productName,
      sku,
      country,
      urgency,
      source: cleanText(body.source || "dockcycle-storefront", 80),
      pageUrl: cleanText(body.pageUrl, 300),
      referrer: cleanText(body.referrer || context.referrer, 300),
      userAgent: cleanText(context.userAgent, 300),
      sourceIp: cleanText(context.sourceIp, 80),
    },
  };
}

export function buildWaitlistRecord(request, receivedAt) {
  return {
    ...request,
    status: "new_interest",
    receivedAt,
    sourceType: "prelaunch-demand",
    noPaymentCollected: true,
  };
}
