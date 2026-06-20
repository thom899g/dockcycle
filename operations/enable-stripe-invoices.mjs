import { readFile, writeFile } from "node:fs/promises";

const sourcePath = new URL("./stripe-payment-links.json", import.meta.url);
const auditPath = new URL("./stripe-invoice-settings-audit.json", import.meta.url);

const secretKey = process.env.STRIPE_SECRET_KEY;

if (!secretKey || !/^[sr]k_/.test(secretKey)) {
  throw new Error("Pass STRIPE_SECRET_KEY as an environment variable.");
}

async function stripeRequest(path, params) {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams(params),
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(`${path} failed: ${payload.error?.message || JSON.stringify(payload)}`);
  }
  return payload;
}

const paymentLinks = JSON.parse(await readFile(sourcePath, "utf8"));
const footer =
  "DockCycle provides compatible replacement consumables for robot vacuum auto-empty docks. Manufacturer names are used only to identify compatibility. DockCycle is not affiliated with Roborock, Dreame, Eufy, Ecovacs, iRobot, or other manufacturers.";
const description =
  "Paid invoice for DockCycle compatible robot vacuum refill consumables.";
const audit = {
  updatedAt: new Date().toISOString(),
  mode: paymentLinks.mode,
  updated: [],
};

for (const [productName, models] of Object.entries(paymentLinks.links)) {
  for (const [modelKey, item] of Object.entries(models)) {
    const updated = await stripeRequest(`payment_links/${item.paymentLinkId}`, {
      "invoice_creation[enabled]": "true",
      "invoice_creation[invoice_data][description]": description,
      "invoice_creation[invoice_data][footer]": footer,
      "invoice_creation[invoice_data][metadata][sku]": item.sku,
      "invoice_creation[invoice_data][metadata][model_key]": modelKey,
      "invoice_creation[invoice_data][metadata][product_name]": productName,
      "invoice_creation[invoice_data][custom_fields][0][name]": "DockCycle SKU",
      "invoice_creation[invoice_data][custom_fields][0][value]": item.sku,
      "invoice_creation[invoice_data][custom_fields][1][name]": "Model",
      "invoice_creation[invoice_data][custom_fields][1][value]": item.label,
    });

    audit.updated.push({
      sku: item.sku,
      paymentLinkId: item.paymentLinkId,
      invoiceCreationEnabled: updated.invoice_creation?.enabled === true,
      productName,
      modelKey,
    });
    console.log(`${item.sku}: invoice_creation=${updated.invoice_creation?.enabled}`);
  }
}

await writeFile(auditPath, `${JSON.stringify(audit, null, 2)}\n`);
console.log(`Saved ${auditPath.pathname}`);
