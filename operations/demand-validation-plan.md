# DockCycle Demand Validation Plan

Updated: 2026-06-18 12:14 CEST

## Current Evidence

Google Search Console currently shows no useful demand signal. The 24-hour view has 0 clicks and 0 impressions, and the site is still too new to rely on organic search alone.

This is not proof that nobody wants the product. It means DockCycle has not yet produced measurable traffic or intent.

## What To Measure Before Bulk Buying

Primary signal:

- Waitlist submissions by model family.
- Waitlist submissions by product type.
- Email conversion rate from page visit to waitlist.
- Buying intent mix: `ready-now`, `within-month`, `researching`.

Secondary signal:

- Google Search Console impressions by model keyword.
- Clicks from exact model searches.
- Social comments mentioning exact models.
- Direct messages asking for fit help.
- Supplier quote quality and minimum profitable bulk size.

## Suggested Decision Gates

Use these as practical gates, not hard rules:

- 10 qualified waitlist emails for one model family: order samples if supplier economics look plausible.
- 25 qualified waitlist emails for one model family: negotiate first small bulk order or 3PL plan.
- 50+ qualified waitlist emails with several `ready-now` entries: consider activating one SKU after sample fit is verified.
- Less than 10 waitlist emails after targeted traffic: keep checkout closed and test a different model family or angle.

## Traffic Test Setup

Use UTM links for every social or ad test:

```txt
https://dockcycle.prooflayered.com/?utm_source=tiktok&utm_medium=social&utm_campaign=prelaunch_qrevo
https://dockcycle.prooflayered.com/models/roborock-qrevo.html?utm_source=reddit&utm_medium=community&utm_campaign=qrevo_fit_help
https://dockcycle.prooflayered.com/models/dreame-l10s-l20.html?utm_source=google&utm_medium=cpc&utm_campaign=dreame_l20_waitlist
```

Track:

- landing page
- selected model
- selected product
- waitlist email
- country
- urgency

## What Not To Do

- Do not buy Alibaba bulk from Search Console impressions alone.
- Do not activate Stripe Payment Links until a supplier/sample path is confirmed.
- Do not run "buy now" ads while checkout is closed.
- Do not promise delivery dates before inventory or supplier fulfillment is real.

## Best Next Tests

1. Roborock Qrevo / Saros waitlist test.
   - Strongest supplier lead exists, but Alibaba account is blocked.
   - Good model family for SEO and compatibility confusion.

2. Dreame L10s / L20 bag-only test.
   - Several low-MOQ supplier signals exist.
   - Bag-only SKU may be easiest for first bulk order.

3. Eufy X10 Pro Omni test.
   - Clear model-specific page and less SKU sprawl.
   - Use if Roborock and Dreame interest stays weak.

## Weekly Review

Every Friday, review:

- waitlist count by model
- waitlist count by product
- country mix
- urgency mix
- Search Console 7-day and 28-day impressions
- any supplier replies or direct contact progress
- whether one SKU has enough demand to justify samples
