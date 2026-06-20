# Alibaba Access Status

Updated: 2026-06-18 11:51 CEST

## Current Verified Blocker

Alibaba is currently blocking supplier outreach because the buyer account is permanently restricted for messaging and new orders.

- Product pages can still render normally in some cases, including the Behonda Roborock Saros/Qrevo MOQ-2 listing.
- When `Send inquiry` is opened, Alibaba redirects to `Account restricted`.
- The latest browser state says: `We have permanently restricted your account due to security concerns. As a result, you won't be able to restore your account, chat with suppliers, or place new orders, but you can still manage existing orders.`
- The URL is `https://login.alibaba.com/ac/disable_account_appeal.htm?from=message&appeal_type=account_deactived`.
- New supplier messages cannot be sent or verified from this Alibaba buyer account.

## What Codex Can Still Do While Blocked

- Research more Alibaba leads via web search.
- Add leads to `alibaba-search-discovery.csv`.
- Prepare supplier-specific drafts.
- Rank suppliers by likely on-demand fit.
- Update response/shortlist matrices.
- Find non-Alibaba contact paths for the same supplier names where available.
- Keep the storefront in `sold out` mode until verified supplier fulfillment exists.

## What Counts As Unblocked

Proceed with sending only when at least one of these is true:

- Product page opens normally and `Send inquiry` produces a visible form.
- `Chat now` opens a writable chat input.
- Message Center opens the inbox without login/verification redirect.
- The account restriction page no longer appears after opening product pages or Message Center.
- A sent message appears as a chat bubble, success page, or Message Center thread.
- The user provides a legitimate Alibaba buyer account that Alibaba permits to chat, send inquiries, and place orders.

## Immediate Action After Verification

1. Send Behonda Roborock Saros/Qrevo MOQ-2 inquiry.
2. Send Nanjing Yiertai Dreame L10s/L20 bag-only inquiry.
3. Send Suzhou Wenxinda Dreame L10s bag-only inquiry.
4. Send Tongxiang combined Roborock/Dreame bag-factory inquiry.
5. Send Wangxinhong Dreame/Xiaomi 10-pack bag inquiry.
6. Inspect and de-duplicate the new search-discovery links.

## Latest Access Check

2026-06-16 21:33 CEST: Codex opened `https://message.alibaba.com/message/messenger.htm` in a fresh browser tab. Alibaba redirected to:

`https://login.alibaba.com/newlogin/icbuLogin.htm?origin=message.alibaba.com&flag=1&return_url=https%3A%2F%2Fmessage.alibaba.com%2Fmessage%2Fmessenger.htm`

Visible page text included `Use your last sign-in method` and Google/Facebook/LinkedIn/email sign-in options. No writable Message Center or chat input was available, so no new supplier messages were sent in this check.

2026-06-16 21:39 CEST: Codex checked Message Center again. Alibaba still redirected to the same login URL and showed `Use your last sign-in method`. No CAPTCHA was visible in this check, but the account was not signed in and no writable chat/inbox was available.

2026-06-16 21:45 CEST: Codex checked Message Center again. Alibaba still redirected to login with `Use your last sign-in method`; no writable chat/inbox was available. Codex created `operations/alibaba-copy-paste-send-pack.md` so the next authenticated session can send the highest-priority messages quickly.

2026-06-16 21:57 CEST: Codex checked the in-app browser again. The selected Alibaba tab was still:

`https://login.alibaba.com/newlogin/icbuLogin.htm?origin=message.alibaba.com&flag=1&return_url=https%3A%2F%2Fmessage.alibaba.com%2Fmessage%2Fmessenger.htm`

The only Alibaba tab open was this login page, so no new supplier messages could be verified as sent. Codex made the login tab visible for the user and continued with lead expansion, reply intake, and follow-up templates.

2026-06-16 22:11 CEST: Codex checked the in-app browser again. The selected tab and only Alibaba tab were still the Alibaba login URL above. No writable Message Center, inquiry form, or chat input was available. Codex kept the login tab visible and expanded `operations/alibaba-copy-paste-send-pack.md` from 10 to 16 send-ready supplier messages.

2026-06-16 22:29 CEST: Codex checked the in-app browser again without reloading the page. The selected tab and only Alibaba tab were still the Alibaba login URL above. No writable Message Center, inquiry form, or chat input was available, so no new supplier messages were verified as sent. Codex expanded `operations/alibaba-copy-paste-send-pack.md` to 25 supplier-specific messages and generated `operations/alibaba-send-console.html` for faster manual copy/open/proof tracking after login.

2026-06-16 22:36 CEST: Codex checked the in-app browser again without reloading the page. The selected tab and only Alibaba tab were still the Alibaba login URL above. No writable Message Center, inquiry form, or chat input was available, so no new supplier messages were verified as sent. Codex expanded the send pack and generated send console to 31 supplier-specific messages while keeping the login tab untouched.

2026-06-16 22:56 CEST: No additional Alibaba send was attempted during the fulfillment/payment deployment pass. Codex expanded and validated the offline send pack and generated send console to 39 supplier-specific messages, but no new supplier messages were verified as sent.

2026-06-16 23:42 CEST: Codex opened the first high-priority Behonda listing while the user was signed in. The page initially showed product details and contact controls, then Alibaba redirected to `Account restricted` with the message `Your account is restricted because we have detected unusual activity`. No supplier message was sent. User-side Alibaba appeal/verification is now required before any further Alibaba outreach can be sent.

2026-06-16 23:50 CEST: While Alibaba remained restricted, Codex continued offline supplier preparation. Added 12 non-duplicate supplier/product leads, expanded `operations/alibaba-copy-paste-send-pack.md` to 49 send-ready messages, rebuilt `operations/alibaba-send-console.html` with 49 supplier cards and 49 copy buttons, and validated CSV row counts with malformed rows 0 and duplicate URLs 0. No new supplier messages were sent.

2026-06-18 11:51 CEST: Codex opened the high-priority Behonda listing `https://www.alibaba.com/product-detail/Fit-for-Roborock-Saros-10R-Qrevo_1601707578016.html`. The product page loaded normally and showed `Send inquiry`, `Chat now`, MOQ `2 sets`, supplier `Shenzhen Behonda Technology Co.,limited`, store rating `4.9/5`, response time `<=5h`, and compatible model `Saros 10R / Qrevo Curv 2 Pro / G20s Ultra`. After clicking `Send inquiry`, Alibaba redirected to the account restriction page. Clicking `Continue` showed that the account is permanently restricted and cannot chat with suppliers or place new orders. No supplier message was sent.
