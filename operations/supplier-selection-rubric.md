# DockCycle Supplier Selection Rubric

Updated: 2026-06-16 21:57 CEST

Use this to score Alibaba replies before any DockCycle SKU is made buyable.

## Hard Pass / Fail Gates

A supplier cannot be approved for automatic fulfillment unless all required gates pass:

| Gate | Required Evidence | Pass / Fail |
| --- | --- | --- |
| Exact model fit | Supplier confirms exact compatible models and sends installed photos or sample order proof. | Required |
| Store SKU mapping | Supplier gives product ID, variant ID, supplier SKU, or stable order option for each DockCycle SKU. | Required |
| Single-order fulfillment | Supplier confirms single-customer orders to US/EU with tracking, or gives a low startup stock/3PL plan. | Required for on-demand |
| Blind / neutral packaging | Supplier confirms no Alibaba invoice, no supplier price sheet, no supplier marketing card, no manufacturer logos, and neutral or DockCycle packing slip where possible. | Required |
| Order method | Supplier confirms API, CSV, email template, CJdropshipping sourcing, webhook, or another repeatable order format. | Required |
| Returns / defects | Supplier confirms what happens for wrong-fit, damaged, missing, or defective orders. | Required |
| Shipping data | Supplier gives unit weight, package dimensions, shipping method, delivery estimate, and tracking format. | Required |

If any required gate fails, keep the SKU sold out and Stripe Payment Link inactive.

## Scorecard

Score each supplier out of 100 after the hard gates are checked:

| Category | Weight | Scoring Notes |
| --- | ---: | --- |
| Dropship / low-startup feasibility | 25 | 25 = single-order blind dropship accepted; 15 = low startup stock possible; 0 = high MOQ only. |
| Exact fit evidence | 20 | 20 = installed photos plus sample path; 10 = text confirmation only; 0 = vague model list. |
| Packaging control | 15 | 15 = neutral/no insert/no logo confirmed; 8 = neutral package but label limitations; 0 = Alibaba/supplier invoice unavoidable. |
| SKU / variant clarity | 10 | 10 = stable supplier SKU/variant IDs per DockCycle SKU; 5 = human-readable option only; 0 = unclear variants. |
| Shipping / tracking | 10 | 10 = tracked US/EU route with price and estimate; 5 = tracking yes but unclear cost; 0 = no reliable tracking. |
| Price / margin | 10 | 10 = target margin after shipping/refunds; 5 = workable but tight; 0 = individual orders too expensive. |
| Automation path | 5 | 5 = API/webhook/CJ; 3 = structured CSV/email; 0 = manual Alibaba orders only. |
| Response quality / speed | 5 | 5 = clear and fast answer; 3 = partial answer; 0 = avoids key questions. |

## Decision Labels

| Label | Rule |
| --- | --- |
| `approve_for_sample` | Score >= 75 and no hard fail. Order samples before enabling storefront checkout. |
| `needs_clarification` | Potentially good, but one or more required answers are missing. Send targeted follow-up. |
| `bulk_only` | Good supplier or price, but no single-order dropship and no low startup stock plan. Use later for 3PL/import. |
| `reject_on_demand` | Fails blind packaging, exact fit, tracking, or supplier/account reliability. Do not use for live paid orders. |

## Launch Rule

Only update `webhook/fulfillment-catalog.json` after:

1. Sample order or installed photos prove exact fit.
2. Supplier SKU / variant mapping is recorded in `operations/sku-map.csv`.
3. Packaging/no-insert/no-logo terms are confirmed.
4. Fulfillment order format is repeatable.
5. Return/replacement terms are recorded.

Then run:

```bash
node operations/sync-fulfillment-availability.mjs
node operations/sync-public-payment-links.mjs
node operations/sync-stripe-payment-link-availability.mjs --apply
node operations/verify-storefront.mjs
npm --prefix webhook test
firebase deploy --only hosting:dockcycle
```
