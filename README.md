# FlowState

**A privacy-first personal expense ledger that lives entirely on your machine.**

Personal finance tools force a bad trade: bank apps miscategorize half of what they see, and every polished budgeting app demands bank credentials through a third-party aggregator before it does anything useful. FlowState takes the opposite approach: no accounts, no cloud, no bank linking. Every transaction, every balance, every chart is computed and stored locally. Your financial data never leaves your computer.

## Features

- **Three focused views** — a Dashboard for the current month at a glance, an Analytics tab for month-by-month deep dives, and a Ledger for managing every transaction.
- **Automatic category net spending** — log a repayment (a friend paying you back, a refund, a reimbursement) as income under the same category, and it offsets that category's spending automatically. Repayments reduce your "Money Out" instead of inflating your "Money In", so your savings rate stays mathematically honest. No manual "reimbursed" checkboxes.
- **Month-over-month pace tracking** — an interactive day-of-month slider compares spending through day *N* of this month against the same window last month, revealing true spending pace instead of raw totals.
- **Wants vs. needs breakdown** — see what share of each month went to essentials versus discretionary spending.
- **Top merchants & forecasting** — your most frequent spending destinations, plus a projected month-end total based on your current pace.
- **Balance reconciliation** — enter what your accounts actually hold right now, and FlowState back-calculates starting balances so the ledger lines up with reality.
- **CSV import & export** — your data is portable. Export the full ledger any time; import it back or bring data in from elsewhere.
- **Custom categories** — create your own categories with a color and icon picker.
- **Dark & light themes** — a glassmorphism UI with ambient animated backdrops, and every chart hand-rolled in SVG. No chart library.

## Screenshots

<!-- Dashboard: KPI cards, cash flow chart, month-over-month pace slider -->
<!-- Analytics: category breakdown, wants vs. needs, top merchants -->
<!-- Ledger: transaction list with search and filters -->

*Screenshots coming soon.*

## Tech stack

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite 8](https://vite.dev/) for dev server and builds
- [lucide-react](https://lucide.dev/) for icons
- Vanilla CSS design system — no UI framework, no chart library, no backend services

## Getting started

Requires [Node.js](https://nodejs.org/) 20 or later.

```bash
git clone https://github.com/<your-username>/flowstate.git
cd flowstate
npm install
npm run dev
```

The app runs at `http://localhost:5173`. On first launch it seeds a fictional demo ledger so you can explore the interface — clear it from the Ledger tab's settings menu when you're ready to track your own spending.

Other scripts:

```bash
npm run build     # type-check + production build
npm run lint      # oxlint
npm run preview   # preview the production build
```

## How your data is stored

FlowState has no backend. When you run the dev server (`npm run dev`), a small Vite middleware persists your ledger to a local `data/db.json` file (gitignored) and mirrors it to your browser's localStorage. The file is the source of truth on load, which means your data survives browser resets and can be backed up by copying one JSON file.

In a static production build the file middleware isn't present, so the app runs on localStorage alone — fully functional, but scoped to one browser. For day-to-day personal use, the dev server is the intended way to run it.

The demo data that ships with the app is entirely fictional.

## Roadmap

- **Local AI financial coach** — an on-device advisor powered by [LM Studio](https://lmstudio.ai/) and a local Gemma model. It will read your monthly summary — category nets, pace, top merchants — and suggest concrete ways to redirect spending, including cheaper alternatives to where your money actually goes. Spending coaching only, never investment advice, and because the model runs locally, your financial data still never leaves your machine.
- **Bank statement ingestion** — bootstrap the ledger by dropping in PDF or CSV bank statements, parsed by a local vision model. No bank linking, ever.
- **Budgets per category** — set monthly targets with progress bars in the Analytics view.
- **Custom category icons** — expand the icon picker beyond the current presets.
- **Polish** — dynamic month names in the coach copy, full `savings`-type round-trip through CSV import.
