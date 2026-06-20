# Alibaba Recovery Playbook

Updated: 2026-06-18 11:51 CEST

## Current Situation

The current Alibaba buyer account cannot be used for DockCycle supplier outreach. On 2026-06-18, the Behonda Roborock Saros/Qrevo MOQ-2 product page loaded normally, but `Send inquiry` redirected to Alibaba's account restriction page. The restriction page says the account is permanently restricted and cannot chat with suppliers or place new orders.

No new Alibaba supplier messages should be counted as sent unless there is visible proof:

- inquiry success page
- sent chat bubble
- Message Center thread with the sent text
- direct supplier email/contact-form sent confirmation

## Do Not Do Yet

- Do not mark any SKU as available.
- Do not expose Stripe checkout URLs on the storefront.
- Do not activate Stripe Payment Links.
- Do not promise on-demand shipping.
- Do not map a customer-facing SKU to a supplier listing without exact supplier SKU/variant IDs and fit confirmation.

## Fastest Recovery Paths

1. Use an Alibaba buyer account that Alibaba allows to chat, send inquiries, and place orders.
   - Complete business profile details before sending many inquiries.
   - Send the first five messages manually and slowly from `operations/alibaba-send-console.html`.
   - Capture proof for each sent message.

2. Find direct supplier contact paths outside Alibaba.
   - Search the exact supplier company names from `operations/supplier-shortlist.csv`.
   - Prefer official company websites, verified email addresses, WhatsApp/WeChat/Skype from supplier pages, or trade-show/company directories.
   - Use the same messages from `operations/alibaba-copy-paste-send-pack.md`.

3. Use a dropshipping/sourcing platform request.
   - Submit the top supplier/product URLs to CJdropshipping or another sourcing agent.
   - Ask the platform to confirm exact model fit, supplier variant IDs, blind packaging, no supplier insert, tracking return, and paid-order API/webhook support.

4. Start with samples or a tiny buffer if single-order dropshipping fails.
   - Keep the website sold out.
   - Order samples for the highest-confidence model family.
   - If fit is confirmed but single-order dropshipping is not available, consider a small local/3PL buffer only after landed cost and return cost are known.

## First Supplier Messages To Send

Use `operations/alibaba-next-send-pack.md` for priority order. The first six are:

1. Shenzhen Behonda Technology Co. Limited - Roborock Saros/Qrevo MOQ-2 kit.
2. Nanjing Yiertai Technology Co. Ltd. - Dreame L10s/L20 bag-only lead.
3. Suzhou Wenxinda Trading Co. Ltd. - Dreame L10s bag-only lead.
4. Tongxiang Refine Filter Co. Ltd. - combined Roborock/Dreame bag factory lead.
5. Shenzhen Wangxinhong Electronic Technology Co. Ltd. - Dreame/Xiaomi 10-pack bag lead.
6. Dongguan Huixinda Technology Co. Ltd. - Dreame X40/L40/MOVA and Eufy X10 backup.

## Activation Gates For One SKU

Before any DockCycle SKU becomes buyable, the supplier must confirm:

- exact compatible robot and dock model list
- supplier SKU/product/variant ID for the exact physical item
- installed photos or sample fit proof
- no manufacturer logos on product or packaging
- blind or neutral packaging
- no Alibaba invoice, price sheet, supplier marketing card, or supplier-branded insert in the customer package
- single-order shipping to target markets with tracking, or a real small-buffer/3PL plan
- order method: API, webhook, CJ, CSV, email template, or manual test process
- return/replacement process for wrong fit, damaged goods, and customer refusal
- landed unit cost including shipping and likely return/replacement cost

Only after these gates pass should `webhook/fulfillment-catalog.json`, `fulfillment-availability.js`, `payment-links.js`, and Stripe Payment Link active state be changed.
