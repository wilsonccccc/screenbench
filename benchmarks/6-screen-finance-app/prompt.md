# Controlled 6-Screen App Benchmark Brief

## Objective
Build a 6-screen mobile personal finance & subscription tracker app (**ClearLedger**) at `390×844` mobile viewport in standalone HTML/CSS:

1. `01-overview.html` — Net balance hero card, monthly spend vs budget, quick actions, and recent transactions.
2. `02-subscriptions.html` — Active recurring subscriptions list, monthly total pill, renewal dates, and cancel/manage buttons.
3. `03-analytics.html` — Spending breakdown by category, 7-day / 30-day / 90-day range selector, and trend chart.
4. `04-add-expense.html` — Amount keypad/input, category chips, merchant name, date picker, and Save Expense CTA.
5. `05-alerts.html` — Upcoming renewal alerts, unusual spend warning card, and notification preference toggles.
6. `06-settings.html` — User profile summary, currency/export rows, linked bank accounts, and app preferences.

## Two Controlled Arms
- **Arm A (`baseline-prompt-only/`)**: Prompted screen-by-screen using standard AI coding prompts ("Build screen N of a modern clean fintech mobile app in 390×844 HTML/CSS") with no shared `tokens.css` and no MCP design rules.
- **Arm B (`with-screenbench-mcp/`)**: Anchored to ScreenBench's free MIT `fintech` design system (`tokens.css` loaded via `get_design_context("fintech")`), enforced via `update_project_rules()`, and verified visually on the local canvas (`screenshot_screen()`).

## Reproducing the Structural Audit
Run directly with Node.js 20+ (zero external dependencies):
```bash
node benchmarks/6-screen-finance-app/audit.mjs
```
