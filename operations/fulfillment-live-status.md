# DockCycle Fulfillment Live Status

Updated: 2026-06-18 12:14 CEST

## Current live state

- Storefront: https://dockcycle.prooflayered.com/
- Firebase Hosting site: `dockcycle-prooflayered`
- Cloud Run webhook service: `dockcycle-webhook`
- Cloud Run revision deployed: `dockcycle-webhook-00010-22p`
- Stripe Payment Links: 0 active, 18 inactive
- Live storefront checkout URLs exposed: 0
- Live storefront SKU state: 18 sold out, 0 available
- Live waitlist endpoint: `/api/waitlist`
- Fulfillment endpoint configured: no
- CJ fulfillment configured: no

## Why checkout is closed

DockCycle should not take payment for a SKU until that exact SKU can be fulfilled by a confirmed supplier, dropshipping platform, or 3PL. A product can become buyable only when all gates are true:

- `fulfillmentEnabled` is `true` in `webhook/fulfillment-catalog.json`.
- `stockStatus` is `in_stock`.
- Supplier provider is filled in.
- Supplier product, variant, or SKU mapping is filled in.
- Supplier payment mode is configured, for example `cj_wallet`, `prepaid_balance`, `platform_auto_pay`, `invoice_terms`, or `supplier_credit`.
- Supplier has confirmed exact model fit and single-order shipping or a real low-stock/3PL plan.
- Stripe Payment Link active state has been re-synced after the catalog change.

While these gates are false, product buttons should collect waitlist demand instead of starting checkout. Waitlist entries are stored in Firestore collection `dockcycle_waitlist`.

## What happens on payment

When checkout is eventually enabled, Stripe sends `checkout.session.completed` to the Cloud Run webhook. The webhook:

1. verifies the Stripe signature;
2. maps the Payment Link to one DockCycle SKU;
3. checks the fulfillment catalog;
4. blocks unpaid, unmapped, out-of-stock, or incomplete-shipping orders;
5. blocks SKUs that do not have a confirmed supplier payment arrangement;
6. submits the order only to CJ or a configured supplier/automation webhook when the SKU is safe to pay and ship;
7. stores the order and fulfillment status in Firestore.

The live webhook now also blocks a CJ-configured shipment if the paid SKU is mapped to a non-CJ supplier provider.

## Commands used to verify

```bash
npm --prefix webhook test
node operations/verify-storefront.mjs
node operations/sync-fulfillment-availability.mjs
node operations/sync-public-payment-links.mjs
node operations/sync-stripe-payment-link-availability.mjs --apply
firebase deploy --only hosting:dockcycle
gcloud run deploy dockcycle-webhook --source webhook --project prooflayered --region europe-west1
```

Final live check:

```txt
2026-06-18 live storefront check: 0 public checkout URLs, 18 sold-out SKUs, 0 available SKUs, availability updatedAt 2026-06-16T20:56:24Z.
2026-06-18 waitlist check: homepage has waitlist copy, product buttons show Join waitlist, `/api/waitlist` rejects invalid data, and honeypot submissions are ignored.
Cloud Run health: ok, fulfillment endpoint false, CJ false.
Verified Stripe Payment Links: 0 active, 18 inactive.
```

## Next activation step

After a supplier reply confirms exact fit, blind or neutral dropshipping, no supplier inserts, tracking, and stable supplier SKU/variant IDs, update:

1. `operations/sku-map.csv`
2. `webhook/fulfillment-catalog.json`
3. `fulfillment-availability.js`
4. `payment-links.js`
5. Stripe Payment Link active state

Then place a real sample/test order before sending traffic.
