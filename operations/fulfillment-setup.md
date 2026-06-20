# DockCycle Fulfillment Setup

DockCycle currently uses Stripe Payment Links for checkout and a Cloud Run webhook for paid-order handling. Stripe collects payment and shipping details; Stripe does not ship products. Shipping starts only after the Cloud Run webhook submits a paid order to a supplier, 3PL, dropshipping platform, or automation webhook.

## Current fulfillment flow

```txt
Stripe checkout.session.completed
-> https://dockcycle-prooflayered.web.app/api/stripe/webhook
-> dockcycle-webhook Cloud Run service
-> payment-link-map.json resolves the paid product to one DockCycle SKU
-> fulfillment-catalog.json checks whether that SKU is safe to auto-ship
-> CJdropshipping or supplier webhook receives the order, or the order is blocked for mapping/review
```

Firestore collections:

- `dockcycle_orders` stores the complete paid checkout session and fulfillment result.
- `dockcycle_fulfillment_queue` stores the fulfillment payload and status for each order.

## The rule that prevents wrong products shipping

Every customer-facing product variant must map to exactly one supplier variant before automatic shipment is enabled.

Customer selection:

`Product = Annual maintenance kit`

`Variant = Roborock Qrevo series`

Fulfillment mapping:

`DC-RR-QREVO-ANNUAL -> supplier provider -> supplier product ID -> supplier variant ID -> supplier SKU -> supplier payment mode`

If a SKU is missing supplier mapping, `fulfillmentEnabled` is false, `stockStatus` is not `in_stock`, or supplier `paymentMode` is not configured, the webhook stores the order with a blocked fulfillment status and does not ship it.

The storefront has the same safety rule in `fulfillment-availability.js`. When a SKU is not confirmed, it is shown as sold out and the customer cannot open Stripe checkout from the website.

The webhook also fails closed on provider mismatch. If Cloud Run is configured for CJ fulfillment but the paid SKU is mapped to a non-CJ supplier provider, the order is stored with `blocked_provider_mismatch` and no supplier request is sent.

## Files to update after supplier selection

1. `operations/sku-map.csv`
   - Working spreadsheet for all 18 live SKUs.
   - Fill `supplier_product_id`, `supplier_variant_id`, and `supplier_sku`.

2. `operations/supplier-candidates.csv`
   - Researched supplier and automation leads.
   - Start with rank 1-4 for Roborock Qrevo/Saros, then validate Dreame and Eufy.

3. `webhook/fulfillment-catalog.json`
   - Runtime guardrail used by Cloud Run.
   - Copy the confirmed supplier mapping into the matching SKU.
   - Set `paymentMode` only after the supplier payment path is real, such as CJ wallet, prepaid balance, platform auto-pay, agreed invoice terms, or supplier credit.
   - Set `fulfillmentEnabled` to `true` and `stockStatus` to `in_stock` only after a sample order confirms exact fit and the supplier can ship single customer orders.

4. `fulfillment-availability.js`
   - Public storefront availability generated from `webhook/fulfillment-catalog.json`.
   - Run `node operations/sync-fulfillment-availability.mjs` after changing the catalog.
   - Unconfirmed or out-of-stock SKUs stay `available: false` so the website shows sold out.

5. `payment-links.js`
   - Public Stripe checkout map generated from `operations/stripe-payment-links.json`.
   - Run `node operations/sync-public-payment-links.mjs` after changing the catalog.
   - Sold-out or unverified SKUs keep their Payment Link IDs for lookup, but no public checkout URL is exposed.

6. Stripe Payment Link active state
   - Run `node operations/sync-stripe-payment-link-availability.mjs --apply` after changing the catalog.
   - The script sets a Payment Link active only when the matching SKU is payable and shippable by the webhook.
   - Stripe documents that setting `active=false` makes the Payment Link URL show a deactivated page instead of checkout: https://docs.stripe.com/api/payment-link/update

7. Cloud Run environment/secrets
   - Add the supplier or automation endpoint.

```txt
FULFILLMENT_MODE=webhook
FULFILLMENT_WEBHOOK_URL=https://supplier-or-automation-endpoint.example/orders
FULFILLMENT_API_KEY=...
FULFILLMENT_SIGNING_SECRET=...
```

`FULFILLMENT_API_KEY` and `FULFILLMENT_SIGNING_SECRET` should be stored as Cloud Run secrets, not committed to the project.

For CJdropshipping mode, use these variables instead:

```txt
FULFILLMENT_PROVIDER=cj
FULFILLMENT_MODE=webhook
CJ_ACCESS_TOKEN=...
CJ_PLATFORM_TOKEN=
CJ_LOGISTIC_NAME=PostNL
CJ_FROM_COUNTRY_CODE=CN
CJ_PAY_TYPE=2
CJ_ORDER_FLOW=1
```

The DockCycle webhook calls CJ's `shopping/order/createOrderV2` endpoint after the paid Stripe order is mapped to a CJ variant ID or CJ SKU.

## Provider choices

Use one of these paths:

- CJdropshipping: best first automation path if CJ can source/import the exact products, because the DockCycle webhook now supports direct CJ order creation.
- Supplier webhook or sourcing agent API: best if the supplier can accept JSON orders directly.
- Make/Zapier/n8n webhook: good as a fast bridge that sends the order to a supplier email, Google Sheet, Airtable, or 3PL.
- Shopify + DSers/CJ later: useful if you decide to move away from Stripe Payment Links into a full ecommerce backend.
- Local 3PL later: best once you import inventory in bulk and want faster delivery.

For the current Stripe site, the fastest safe option is either CJ variant mapping or a webhook bridge. Cloud Run sends one paid order payload, including SKU, model, shipping address, and customer contact, to CJ or the supplier/automation endpoint.

## Supplier requirements

Ask every supplier for:

- Sample photos of the bag installed in each dock.
- Exact compatible model list.
- No original manufacturer logos on product or packaging.
- Unit weight and carton dimensions.
- 12-pack and annual-kit quote at 100, 500, 1,000, and 5,000 units.
- Tracked shipping options to the United States and Europe.
- Replacement policy for wrong-fit or defective goods.
- Photos of packaging before shipment.
- Confirmation that each kit can have a barcode or SKU sticker.
- API, webhook, or email order format for automated fulfillment.
- How supplier payment works for each paid order: prepaid balance, platform wallet, auto-pay, invoice terms, or supplier credit.

## Test-order checklist

Before launch:

- Order one Qrevo annual kit to yourself.
- Order one S8 Max or Dreame kit to yourself if selling those variants.
- Check actual transit time, tracking quality, packaging, and product fit.
- Photograph the product and use your own photos on the store.
- Save supplier SKU, supplier product ID, supplier variant ID, and sample order number in `sku-map.csv`.
- Copy the confirmed mapping into `webhook/fulfillment-catalog.json`.
- Add supplier `paymentMode` only after the supplier payment arrangement is confirmed.
- Enable automatic fulfillment for only the tested SKU and set `stockStatus` to `in_stock`.
- Run `node operations/sync-fulfillment-availability.mjs` to publish the matching storefront availability.
- Run `node operations/sync-public-payment-links.mjs` to publish checkout URLs only for shippable SKUs.
- Run `node operations/sync-stripe-payment-link-availability.mjs --apply` to deactivate every Stripe link except shippable SKUs.
- Run `node operations/verify-storefront.mjs` and `npm test --prefix webhook`.
- Run one paid live test order and confirm the supplier receives exactly one order.

## Launch guardrails

- Start with one model family, ideally Roborock Qrevo.
- Hide every variant that has not passed a test order.
- Avoid official-looking packaging and manufacturer logos.
- Use compatibility wording: "compatible with" and "replacement for"; do not imply official affiliation.
- Put a model confirmation step before checkout.
- Add a wrong-fit replacement guarantee.

## Phase 2 upgrade

After validation, move from China-to-customer dropshipping to:

`Alibaba or 1688 supplier -> bulk import -> local 3PL/FBA -> automatic fulfillment`

This improves delivery speed, return handling, and perceived brand quality.
