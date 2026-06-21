# DockCycle Cursor automation prompts

Prompts for **Cursor Automations** on `thom899g/dockcycle` (branch `main`).

## Setup

1. Connect GitHub repo `thom899g/dockcycle` in Cursor Settings → Integrations.
2. Enable Cloud compute for unattended cron runs.
3. Create one automation per file below; paste the prompt body and set the cron schedule.

## Daily schedule (local server time)

| File | Cron | Job |
|------|------|-----|
| 01-technical-seo-audit.md | `0 6 * * *` | Meta, canonical, robots audit |
| 02-sitemap-crawl-health.md | `30 6 * * *` | sitemap.xml + robots.txt |
| 03-structured-data-validation.md | `0 7 * * *` | JSON-LD validation |
| 04-geo-facts-sync.md | `30 7 * * *` | llms.txt + GEO fact blocks |
| 05-internal-linking-pass.md | `0 8 * * *` | Cross-link model/guide pages |
| 06-keyword-gap-scan.md | `30 8 * * *` | keyword-map.csv vs live copy |
| 07-prelaunch-copy-guard.md | `0 9 * * *` | No OEM / buy-now violations |
| 08-model-page-rotation.md | `30 9 * * *` | Rotate model page FAQs |
| 09-guide-faq-enrichment.md | `0 10 * * *` | Rotate guide FAQs |
| 10-og-social-meta.md | `30 10 * * *` | Open Graph + Twitter cards |
| 11-seo-roadmap-progress.md | `0 11 * * *` | Next page roadmap |
| 12-social-seo-content-draft.md | `0 14 * * *` | Social draft from calendar |

## Every run must log

Append to `operations/AUTOMATION_RUN_LOG.md` and summarize in `operations/seo-geo-some-plan.md` under **Daily Audit Log**.

**Prelaunch rules:** sold-out only, `OutOfStock` schema, compatibility-first wording, no official/OEM claims.
