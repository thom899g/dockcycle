# Supplier Outreach Status

Updated: 2026-06-18 11:51 CEST

## Current Sending State

Alibaba is not currently writable from the Codex browser or the current buyer account. The latest signed-in attempt opened the Behonda product page successfully, but `Send inquiry` redirected to an `Account restricted` page. Alibaba then stated that the account is permanently restricted and cannot chat with suppliers or place new orders. New sent messages cannot be verified from this Alibaba account.

Do not mark a supplier as contacted unless one of these is visible:

- inquiry success page
- sent chat bubble
- Message Center thread with the sent text

The direct copy-paste messages for the highest-priority suppliers are now in `operations/alibaba-copy-paste-send-pack.md`.
That send pack now contains 49 ready messages: 10 first-priority/follow-up messages, 6 extra unique inspection leads, 9 additional supplier-specific retry/backup messages, 6 Batch 4 Roborock/Dreame inspection messages, 8 Batch 5 Dreame/Eufy/Dreame-X40 backup messages, and 10 Batch 6 Roborock/Dreame expansion messages.

`operations/alibaba-send-console.html` is a generated local send console with the same 49 messages sorted by priority, supplier links, copy buttons, and proof checkboxes. It does not send automatically; it is for fast manual/assisted sending after Alibaba access is restored.

## Counts

Outreach log:

- Sent: 6
- Follow-ups sent: 2
- Prepared but not verified sent: 6
- CAPTCHA/login/account blocked: 2
- Response received but supplier account blocked: 1

Research queue:

- Supplier candidates: 97
- Alibaba outreach queue rows: 73
- Web-search discovery rows needing inspection: 63
- Reply intake rows: 1 starter row in `operations/supplier-reply-intake.csv`

Validation at 2026-06-16 23:50 CEST:

- `operations/supplier-candidates.csv`: 97 rows, malformed 0, duplicate URLs 0
- `operations/alibaba-outreach-queue.csv`: 73 rows, malformed 0, duplicate URLs 0
- `operations/alibaba-search-discovery.csv`: 63 rows, malformed 0, duplicate URLs 0
- `operations/supplier-shortlist.csv`: 21 rows, malformed 0
- `operations/supplier-reply-intake.csv`: 1 row, malformed 0
- `operations/alibaba-copy-paste-send-pack.md`: 49 sections, 49 messages
- `operations/alibaba-send-console.html`: 49 supplier cards, 49 copy buttons

## Best Suppliers To Contact Next

1. Shenzhen Behonda Technology Co. Limited
   - Roborock Saros/Qrevo MOQ-2 kit.
   - Best Roborock on-demand-style lead.
   - Latest 2026-06-18 attempt: product page loaded, but `Send inquiry` redirected to permanent account restriction. Contact from a writable Alibaba account or another verified supplier contact path.

2. Nanjing Yiertai Technology Co. Ltd.
   - Dreame L20/X20/L10s/Xiaomi X10 dust bags.
   - Strong bag-only lead because MOQ starts at 5.

3. Suzhou Wenxinda Trading Co. Ltd.
   - Dreame L10s dust bags.
   - Strong low-MOQ/sample/shipping signal.

4. Tongxiang Refine Filter Co. Ltd.
   - Roborock and Dreame bag factory.
   - Best candidate for one supplier covering multiple BAG12 SKUs.

5. Shenzhen Wangxinhong Electronic Technology Co. Ltd.
   - Dreame/Xiaomi 10-pack bags.
   - Ask if it can become DockCycle BAG12.

6. Dongguan Huixinda Technology Co. Ltd.
   - Dreame X40/L40/MOVA and Eufy X10 backup.
   - Useful if one supplier can cover multiple families.

7. Inspect/send if non-duplicate: Dreame L20/X20 2-piece kit lead.
   - `https://www.alibaba.com/product-detail/Accessories-Kit-for-Xiaomi-Dreame-L20_1601280017719.html`

8. Inspect/send if non-duplicate: Dreame X30/X40/X50/L40/MOVA bag-only overlap lead.
   - `https://www.alibaba.com/product-detail/Dust-Filter-Bag-Replacement-Fit-For_1600965620972.html`

9. Inspect/send if non-duplicate: Eufy X10 10-piece accessory kit.
   - `https://www.alibaba.com/product-detail/X10-Pro-Omni-Accessories-Kit-Brush_1601296894820.html`

10. Inspect/send if non-duplicate: Roborock G20S/Saros exact-fit parts.
    - `https://www.alibaba.com/product-detail/Compatible-with-Roborock-G20S-Ultra-Saros_1601739382968.html`

11. Inspect/send if non-duplicate: Roborock Qrevo/S8 MaxV 8-pack dust bags.
    - `https://www.alibaba.com/product-detail/8-Pack-2-7l-Disposable-Replacement_1601193939079.html`

12. Inspect/send if non-duplicate: Dreame X40/L40/MOVA annual-kit backup.
    - `https://www.alibaba.com/product-detail/X40-Ultra-Accessories-Kit-for-Dreame_1601721367135.html`

13. Inspect/send if non-duplicate: Eufy X10 replacement parts kit.
    - `https://www.alibaba.com/product-detail/Replacement-Parts-For-Eufy-X10-Pro_1601195645288.html`

14. Inspect/send if non-duplicate: Roborock G20S/S8 Max/Qrevo component kit.
    - `https://germany.alibaba.com/product-detail/Replacement-Main-Brushes-Side-Brushes-Filters_1601669394117.html`

## Decision / Follow-Up System Added

- `operations/supplier-selection-rubric.md` now defines hard pass/fail gates and a 100-point scorecard.
- `operations/alibaba-follow-up-templates.md` now has targeted replies for high MOQ, unclear packaging, missing SKU IDs, quantity questions, bulk-only suppliers, API/CSV/email/CJ ordering, and sample-order acceptance.
- `operations/supplier-reply-intake.csv` is ready for incoming supplier replies.
- `operations/alibaba-copy-paste-send-pack.md` now includes Batch 2 entries for Roborock Qrevo/S8 bags, Dreame X40/L40/MOVA annual-kit backup, Eufy X10 component/kit leads, and Roborock G20S/S8/Qrevo component kit.
- `operations/alibaba-copy-paste-send-pack.md` now also includes Batch 3 entries for Longbo, Yiluo, Yiran, Mic Tech, Aegtek, Zhunju, Mingrui, Hifine, and Nanjing TC Tech.
- `operations/alibaba-copy-paste-send-pack.md` now also includes Batch 4 entries for Roborock Saros/Qrevo low-MOQ, Roborock Saros/S9/G20S/Qrevo CurvX, Roborock Qrevo/S8 bag-only alternates, Roborock Qrevo MaxV component, and Dreame L10s/L20/X40 component leads.
- `operations/alibaba-copy-paste-send-pack.md` now also includes Batch 5 entries for Dreame L20/L10s bag-only/component leads, Eufy X10 low-MOQ/spare/dustbag/accessory leads, and Dreame X40/L40/MOVA alternates.
- `operations/alibaba-copy-paste-send-pack.md` now also includes Batch 6 entries for Roborock Qrevo Curv, Saros/G30, Saros/G20S, Saros Z70, Dreame X50/L50/MOVA V50, Dreame L40S/X50/L50/Matrix, and a broad multi-family supplier lead.
- `operations/build-alibaba-send-console.mjs` builds `operations/alibaba-send-console.html` from the copy-paste send pack.

## New Leads Added This Pass

- Dreame L10s/L20 auto-seal bag: `https://www.alibaba.com/product-detail/Auto-Seal-Dust-Bag-for-Dreametech_1601272523006.html`
- Dreame L10/S10/L20 3L 10-pack bag: `https://www.alibaba.com/product-detail/L10-S10-L20-Robot-Vacuum-3L_1601199262233.html`
- Dreame L20/X20 low-MOQ annual-kit discovery: `https://www.alibaba.com/product-detail/Accessories-Kit-for-Xiaomi-Dreame-L20_1601280017719.html`
- Dreame Bot L20/X20 kit discovery: `https://www.alibaba.com/product-detail/Accessories-Fit-for-Dreame-Bot-L20_1601700388119.html`
- Eufy X10 replacement kit discovery: `https://www.alibaba.com/product-detail/Replacement-Fit-for-Eufy-X10-Pro_1601567015742.html`
- Dreame L20/X20 rubber-brush annual-kit backup: `https://www.alibaba.com/product-detail/L20-Ultra-X20-Pro-Rubber-Brush_1601045162767.html`
- Kexunzhi Roborock Saros/G20S cross-sell: `https://portuguese.alibaba.com/product-detail/For-Roborock-Saros-10r-g20s-Ultra-1601379486171.html`
- Roborock component discovery: `https://arabic.alibaba.com/product-detail/Side-Brushes-for-Roborock-Q7-M5-1601623796999.html`

## New Leads Added This Pass 2

- Roborock G20S/Saros exact-fit parts: `https://www.alibaba.com/product-detail/Compatible-with-Roborock-G20S-Ultra-Saros_1601739382968.html`
- MOVA P50/P10 compatible kit: `https://www.alibaba.com/product-detail/Compatible-for-Mova-P50-Pro-Ultra_10000038309619.html`
- Eufy X10 10-piece accessory kit: `https://www.alibaba.com/product-detail/X10-Pro-Omni-Accessories-Kit-Brush_1601296894820.html`
- MOVA P10/Dreame L40/X40 parts: `https://www.alibaba.com/product-detail/Replacement-Parts-for-MOVA-P10-Pro_1601658587120.html`
- Dreame X40/L40/MOVA P50 kit: `https://www.alibaba.com/product-detail/Roller-Side-Brush-Hepa-Filter-Mop_1601117585656.html`
- Dreame X30/X40/X50/L40/MOVA bag-only overlap: `https://www.alibaba.com/product-detail/Dust-Filter-Bag-Replacement-Fit-For_1600965620972.html`

## Search Results Reviewed / Added This Pass 3

Some of these URLs were already tracked as known supplier rows and should be merged rather than cold-contacted again after login.

- Dreame X40/L40/MOVA accessory kit: `https://www.alibaba.com/product-detail/For-Dreame-X40-Ultra-L40-Ultra_1601666113323.html`
- Eufy X10 dust-bag replacement: `https://www.alibaba.com/product-detail/Dust-Bag-Replacement-Fit-for-Eufy_1601265102018.html`
- Roborock Qrevo/S8 MaxV reusable dust bag: `https://www.alibaba.com/product-detail/Washable-and-Reusable-Non-woven-Dust_10000012063758.html`
- Roborock Qrevo Curv 2.7L bag kit: `https://www.alibaba.com/product-detail/2-7L-Dust-Bag-Compatible-with_1601806679375.html`
- Roborock Qrevo/S8 MaxV 8-pack dust bags: `https://www.alibaba.com/product-detail/8-Pack-2-7l-Disposable-Replacement_1601193939079.html`
- Dreame X40/L40/MOVA kit backup: `https://www.alibaba.com/product-detail/X40-Ultra-Accessories-Kit-for-Dreame_1601721367135.html`
- Eufy X10 HEPA/dust-bag replacement: `https://www.alibaba.com/product-detail/HEPA-Filters-Replacement-Dust-Bag-Replacement_1601456586718.html`
- Roborock Q Revo dust-bag lead: `https://www.alibaba.com/product-detail/Dust-Bags-Replacement-for-Roborock-Q_1601274445804.html`
- Eufy X10 complete maintenance set: `https://www.alibaba.com/product-detail/X10-Pro-Omni-Complete-Master-Maintenance_1601195596520.html`
- Eufy X10 replacement parts: `https://www.alibaba.com/product-detail/Replacement-Parts-For-Eufy-X10-Pro_1601195645288.html`
- Eufy X10 likely Hailiang cross-sell: `https://www.alibaba.com/product-detail/Replacement-Parts-for-Eufy-X10-Pro_1601322185949.html`
- Eufy X10 accessory kit: `https://www.alibaba.com/product-detail/Kit-Fit-for-Eufy-X10-Pro_1601212594532.html`
- Eufy X10 dust-bag/filter component: `https://arabic.alibaba.com/product-detail/Filter-Dust-Bag-Replacement-Fit-for-1601484463151.html`
- Roborock G20S/S8 Max/Qrevo component kit: `https://germany.alibaba.com/product-detail/Replacement-Main-Brushes-Side-Brushes-Filters_1601669394117.html`

Unique rows added to supplier candidates / outreach queue after dedupe:

- Roborock Qrevo/S8 MaxV 8-pack dust bags: `https://www.alibaba.com/product-detail/8-Pack-2-7l-Disposable-Replacement_1601193939079.html`
- Dreame X40/L40/MOVA annual-kit backup: `https://www.alibaba.com/product-detail/X40-Ultra-Accessories-Kit-for-Dreame_1601721367135.html`
- Eufy X10 HEPA/dust-bag replacement: `https://www.alibaba.com/product-detail/HEPA-Filters-Replacement-Dust-Bag-Replacement_1601456586718.html`
- Roborock Q Revo dust-bag lead: `https://www.alibaba.com/product-detail/Dust-Bags-Replacement-for-Roborock-Q_1601274445804.html`
- Eufy X10 replacement parts kit: `https://www.alibaba.com/product-detail/Replacement-Parts-For-Eufy-X10-Pro_1601195645288.html`
- Roborock G20S/S8 Max/Qrevo component kit: `https://germany.alibaba.com/product-detail/Replacement-Main-Brushes-Side-Brushes-Filters_1601669394117.html`

## Search Results Reviewed / Added This Pass 4

One localized Roborock QV/Saros/Qrevo 12-pack dust-bag result used product ID `1601623759680`, which is already tracked under the Kexunzhi follow-up row. It was not added as a duplicate cold lead.

Unique rows added to supplier candidates / outreach queue after dedupe:

- Roborock Qrevo Curv replacement kit: `https://www.alibaba.com/product-detail/Replacement-Kit-Fit-For-roborock-Qrevo_1601351819768.html`
- Roborock Saros 10/G30 accessory kit: `https://www.alibaba.com/product-detail/Replacement-Accessories-Kit-for-Roborock-Saros_1601431765173.html`
- Roborock Qrevo Edge/Curv high-MOQ kit: `https://www.alibaba.com/product-detail/Replacement-Accessories-Kit-for-Roborock-Robot_1601685907484.html`
- Roborock Saros 10R/G20S Ultra kit: `https://www.alibaba.com/product-detail/Replacement-Accessories-Kit-for-Roborock-Saros_1601431225702.html`
- Dreame X50/L50/MOVA V50 kit: `https://www.alibaba.com/product-detail/Fit-for-Dreame-X50-Ultra-X50_1601438557759.html`
- Dreame L40S/X50/L50/Matrix 10 kit: `https://www.alibaba.com/product-detail/Main-Side-Brush-Mop-Cloth-Dust_1601665656682.html`
- Dreame X50 complete kit: `https://www.alibaba.com/product-detail/X50-Ultra-Complete-Kit-Main-Brush_10000026507745.html`
- Roborock Saros 10 19PCS maintenance set: `https://www.alibaba.com/product-detail/19PCS-Maintenance-Set-Brushes-Filters-Mops_1601433224636.html`
- Roborock Saros 10R/G20S low-MOQ kit: `https://www.alibaba.com/product-detail/Fit-for-Roborock-Saros-10R-G20S_1601394292806.html`
- Roborock Saros Z70 kit: `https://www.alibaba.com/product-detail/Fit-for-Roborock-Saros-Z70-Main_1601472420230.html`
- Dreame X50 localized alternate: `https://russian.alibaba.com/product-detail/Dreame-X50-Ultra-Replacement-Parts-Accessories-1601665707911.html`
- Broad Roborock/Dreame multi-family lead: `https://chinese.alibaba.com/product-detail/For-Roborocks-Qrevo-MaxV-S-Pro-1601821771472.html`
