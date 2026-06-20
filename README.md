# DockCycle

DockCycle is a static prelaunch ecommerce concept for model-specific robot vacuum refill consumables: auto-empty dust bags, HEPA-style filters, side brushes, mop pads, and annual maintenance kits.

## Files

- `index.html` - storefront markup
- `returns.html` - returns, replacement, and model-fit policy
- `withdrawal.html` - customer-facing digital withdrawal function
- `models/roborock-qrevo.html` - Roborock Qrevo prelaunch compatibility page
- `models/roborock-saros-qv35.html` - Roborock Saros/QV35 prelaunch compatibility page
- `models/dreame-l10s-l20.html` - Dreame L10s/L20 prelaunch compatibility page
- `models/dreame-x40-l40.html` - Dreame X40/L40 prelaunch compatibility page
- `models/eufy-x10-pro-omni.html` - Eufy X10 Pro Omni prelaunch compatibility page
- `guides/robot-vacuum-dust-bag-replacement.html` - evergreen dock dust-bag replacement guide
- `guides/how-to-identify-your-robot-vacuum-dock-bag.html` - evergreen fit identification guide
- `guides/robot-vacuum-maintenance-schedule.html` - evergreen 30/60/90 day maintenance guide
- `compare/annual-kit-vs-dust-bags.html` - annual kit versus bag-only comparison page
- `withdrawal.js` - two-step withdrawal form and confirmation download
- `styles.css` - responsive visual system
- `script.js` - model finder, refill cadence, and cart preview behavior
- `fulfillment-availability.js` - public sellable/sold-out state used by the storefront
- `payment-links.js` - public Stripe Payment Link map for live checkout
- `assets/dockcycle-kit-hero.png` - generated unbranded hero/product image
- `assets/favicon.svg` - site icon
- `robots.txt` - crawler access and sitemap pointer
- `sitemap.xml` - canonical public URLs for search engines
- `llms.txt` - AI/GEO summary for generative search systems
- `operations/stripe-payment-links.json` - generated Stripe product, price, and payment link IDs
- `operations/sku-map.csv` - product-to-supplier mapping worksheet
- `operations/supplier-candidates.csv` - researched supplier and automation leads
- `operations/seo-geo-some-plan.md` - SEO, generative engine optimization, and social media operating plan
- `operations/keyword-map.csv` - priority keyword map for future model and guide pages
- `operations/social-content-calendar.csv` - first social content calendar
- `webhook/fulfillment-catalog.json` - fulfillment guardrail catalog for every live SKU
- `webhook/fulfillment.js` - paid-order fulfillment handoff logic
- `webhook/withdrawal.js` - digital withdrawal validation and confirmation handoff
- `operations/fulfillment-live-status.md` - current live payment, sold-out, and shipping status
- `operations/alibaba-recovery-playbook.md` - current Alibaba account blocker and supplier-contact recovery plan
- `operations/demand-validation-plan.md` - waitlist, traffic, and bulk-buy decision gates

## View locally

Open `index.html` in a browser. No build step is required.

Run the storefront safety check before deploy:

```bash
node operations/sync-fulfillment-availability.mjs
node operations/sync-public-payment-links.mjs
node operations/verify-storefront.mjs
```

## Deploy

This folder deploys to the separate Firebase Hosting site `dockcycle-prooflayered` in the `prooflayered` Firebase project.

```bash
firebase deploy --only hosting:dockcycle
```

Current custom domain: `https://dockcycle.prooflayered.com`

Fallback Firebase URL: `https://dockcycle-prooflayered.web.app`

## Design notes

The site uses a clean utility ecommerce style: fast model selection, clear compatibility wording, annual kit as the main offer, and a reorder/subscription path. The visual direction was informed by adjacent robot vacuum accessory and refill kit pages, but the layout, brand, copy, and generated imagery are original to this project.

## Stripe checkout

The project has live Stripe Payment Links based on the selected model and product. Stripe collects customer email, phone number, payment, and shipping address. Stripe secret keys are not included in this project.

The storefront only enables checkout when the selected SKU is marked available in `fulfillment-availability.js`. If a SKU is not confirmed with a supplier, the product card is shown as sold out and no Stripe checkout URL is published by the frontend. Generate that public checkout map with `node operations/sync-public-payment-links.mjs` so `payment-links.js` only exposes URLs for SKUs the webhook can ship.

Stripe is configured to show DockCycle as the public customer-facing business name, use `DOCKCYCLE` as the statement descriptor, and send successful-payment customer emails. All 18 live Payment Links have post-payment invoice creation enabled with DockCycle SKU/model custom fields and a compatibility footer.

Do not drive traffic until each paid SKU has a supplier fulfillment path. To launch one SKU, update `webhook/fulfillment-catalog.json` after a successful supplier sample/test order, then run:

```bash
node operations/sync-fulfillment-availability.mjs
node operations/sync-public-payment-links.mjs
node operations/sync-stripe-payment-link-availability.mjs --apply
node operations/verify-storefront.mjs
```

`sync-stripe-payment-link-availability.mjs --apply` activates Stripe Payment Links only for SKUs that have `fulfillmentEnabled: true`, `stockStatus: "in_stock"`, a supplier product/variant/SKU mapping, and a confirmed supplier payment mode. All other Payment Links are deactivated in Stripe, so an old direct link cannot take payment for a sold-out or unverified product.

## Waitlist and demand validation

The storefront now uses a waitlist flow while all SKUs are sold out. Sold-out product buttons open a demand-capture form instead of checkout. The backend stores entries in Firestore collection `dockcycle_waitlist` and individual submission events in `dockcycle_waitlist_events`.

Waitlist endpoint:

```txt
https://dockcycle.prooflayered.com/api/waitlist
```

Use waitlist counts by model, product, country, and urgency before buying Alibaba bulk. See `operations/demand-validation-plan.md`.

## Stripe webhook

Stripe should currently send `checkout.session.completed` events to:

```txt
https://dockcycle-prooflayered.web.app/api/stripe/webhook
```

The custom-domain Stripe event destination can also be used now that `dockcycle.prooflayered.com` is live:

```txt
https://dockcycle.prooflayered.com/api/stripe/webhook
```

The webhook receiver is the separate Cloud Run service `dockcycle-webhook`. It verifies the Stripe signature and stores paid orders in Firestore collection `dockcycle_orders`.

## Returns and withdrawal

The site has a public returns page at `/returns.html` and a digital withdrawal function at `/withdrawal.html`. The withdrawal flow posts to:

```txt
https://dockcycle-prooflayered.web.app/api/withdrawal
```

The Cloud Run webhook validates the request, stores it in Firestore collection `dockcycle_withdrawals`, and can forward the confirmation to an email or automation provider. To fully automate durable-medium customer confirmations, configure:

```txt
WITHDRAWAL_CONFIRMATION_WEBHOOK_URL=https://email-or-automation-endpoint.example/withdrawal-confirmation
WITHDRAWAL_CONFIRMATION_WEBHOOK_SECRET=...
```

Until that confirmation webhook is configured, customers can submit the withdrawal form and download the on-screen confirmation, but email confirmation is not automated.

## Fulfillment

Paid orders are now routed through the fulfillment layer in `webhook/fulfillment.js`. The flow is:

```txt
Stripe payment -> Cloud Run webhook -> SKU lookup -> fulfillment catalog guardrail -> CJ/supplier webhook or blocked queue
```

The order is also written to Firestore collection `dockcycle_fulfillment_queue` with the exact fulfillment status and payload.

Automatic supplier submission only happens when all of these are true:

- the Stripe Checkout session is paid
- the Payment Link maps to a DockCycle SKU
- that SKU has a supplier product/variant/SKU in `webhook/fulfillment-catalog.json`
- `fulfillmentEnabled` is set to `true` for that SKU
- `stockStatus` is set to `in_stock` for that SKU
- supplier `paymentMode` is set to a confirmed automatic payment arrangement, such as `cj_wallet`, `prepaid_balance`, `platform_auto_pay`, `invoice_terms`, or `supplier_credit`
- the fulfillment provider matches the SKU supplier path, so a CJ integration cannot submit a non-CJ supplier SKU
- Cloud Run has either `FULFILLMENT_WEBHOOK_URL` configured, or `FULFILLMENT_PROVIDER=cj` plus `CJ_ACCESS_TOKEN`

Until a real supplier endpoint, supplier variant IDs, stock status, and supplier payment method are added, the website shows the SKU as sold out. If someone still pays through an old direct Stripe Payment Link, the webhook stores the order safely with a blocked fulfillment status instead of sending an unsafe shipment request.

Cloud Run fulfillment environment variables:

```txt
FULFILLMENT_MODE=webhook
FULFILLMENT_WEBHOOK_URL=https://supplier-or-automation-endpoint.example/orders
FULFILLMENT_API_KEY=...
FULFILLMENT_SIGNING_SECRET=...
```

CJdropshipping mode:

```txt
FULFILLMENT_PROVIDER=cj
FULFILLMENT_MODE=webhook
CJ_ACCESS_TOKEN=...
CJ_LOGISTIC_NAME=PostNL
CJ_FROM_COUNTRY_CODE=CN
CJ_PAY_TYPE=2
```

## Compatibility note

DockCycle is presented as a compatible replacement consumables brand. Manufacturer names are used only to identify fit, and the packaging imagery intentionally avoids third-party logos.
