# FlowState

**A personal expense ledger that lives entirely on your machine — no accounts, no cloud, no bank linking.**

Most budgeting tools force a bad trade: hand your bank credentials to a third-party aggregator, or settle for a bank app that miscategorizes half of what it sees. FlowState refuses the trade. Every transaction, every balance, every chart is computed and stored locally. Financial data never leaves the computer it runs on — and never will.

## Why it's different

**The math is honest.** Log a repayment — a friend paying you back, a refund, a reimbursement — as income under the same category, and FlowState automatically nets it against that category's spending. Repayments reduce "Money Out" instead of inflating "Money In," so the savings rate is real, not flattered. No manual "reimbursed" checkboxes, no double counting.

**Pace beats totals.** Knowing October cost $2,400 is trivia. Knowing today's spending is 8% ahead of where last month stood *on the same day* is actionable. FlowState's day-normalized pace comparison answers the question that actually matters — "am I running hot this month?" — with a draggable day-by-day slider to prove it.

**Density is respect.** The ledger reads like a well-set bank statement: date-grouped rows, aligned tabular figures, a dozen-plus entries per screen. The dashboard opens with the number that matters most — total position — and flows through vitals, cash flow, and category breakdown as one composed page, not a wall of widget boxes.

## Features

- **Dashboard** — total position hero with checking/savings split, month vitals (money in, money out, savings rate, net), six-month cash-flow chart, category donut with net-of-repayment breakdown, and a built-in coach line that reads the month's pace
- **Analytics** — month-by-month deep dives: daily average, wants-vs-needs split, top merchants, month-end forecast, and per-category drill-downs with full transaction detail
- **Ledger** — search, category and flow-type filters, sorting, and one-click transaction inspection across the entire history
- **Pace tracking** — day-normalized month-over-month comparison with an interactive 1–31 day slider
- **Balance reconciliation** — enter what the accounts actually hold and FlowState back-calculates starting balances so the ledger matches reality
- **CSV import & export** — the data is portable, both directions, including savings transactions
- **Custom categories** — color and icon picker, with automatic repayment netting on every category
- **Two considered themes** — Porcelain (warm-white, cobalt accent) and Arctic (cool near-black), one keystroke apart, set in Manrope with tabular numerals throughout

## Tech

React 19 · TypeScript · Vite 8 · lucide-react · hand-rolled SVG charts · vanilla CSS design tokens

No UI framework, no chart library, no backend service. The entire app is a single-page React application with a design system defined in one CSS file.

## Getting started

Requires [Node.js](https://nodejs.org/) 20+.

```bash
git clone <repo-url>
cd flowstate
npm install
npm run dev
```

Open `http://localhost:5173`. First launch seeds a fictional demo ledger to explore; clear it from the Ledger tab's settings menu to start tracking for real.

```bash
npm run build     # type-check + production build
npm run lint      # oxlint
npm run preview   # preview the production build
```

## How data is stored

There is no server. In dev mode, a small Vite middleware persists the ledger to a local `data/db.json` file (gitignored) and mirrors it to localStorage — data survives browser resets and backs up by copying one JSON file. A static production build runs on localStorage alone: fully functional, scoped to one browser. For day-to-day personal use, the dev server is the intended runtime.

The demo seed data is entirely fictional.

## Roadmap

- **Local AI financial coach** — an on-device advisor powered by [LM Studio](https://lmstudio.ai/) and a local Gemma model, reading the monthly summary and suggesting concrete spending alternatives. Coaching only, never investment advice — and because the model runs locally, financial data still never leaves the machine.
- **Bank statement ingestion** — bootstrap the ledger from PDF/CSV statements parsed by a local vision model. No bank linking, ever.
- **Per-category budgets** — monthly targets with progress tracking in Analytics.
- **Custom category icons** — expand the picker beyond the current presets.
