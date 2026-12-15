# TOHO GPS — Business Solution & ROI Simulator

A consultant's console for building a fleet-monitoring business case in front of a client.
It walks the 11-step consultation flow used by TOHO GPS — discovery, technical assessment,
solution mapping, costing, client ROI, TOHO unit economics, sensitivity, recommendation and
presentation — and keeps every assumption editable and traceable.

Everything is a simulation. All figures are labelled as data (Verified Fact, Client Statement,
Unverified Information, Simulation Assumption) so a proposal never presents a guess as a fact.

`docs/z.ai.roi.html` is the approved single-file prototype. It is treated as the specification
for the domain data in `src/utils/constants.ts`.

## Stack

React 19 · TypeScript · Vite · Zustand (persisted to `localStorage`) · Chart.js · Tailwind CSS.

## Commands

```bash
npm install
npm run dev      # dev server on http://localhost:5173
npm run build    # tsc -b && vite build
npm run preview  # serve the production build
npm run lint     # oxlint
```

## Layout

```
src/
  components/layout/    app shell: sidebar rail, topbar, banners
  components/modules/   one component per module (dashboard … presentation)
  components/ui/        Card, KPI, Button, Input, Select, Chip, Icon, LearnPanel
  store/useStore.ts     app state, sample scenario, persistence, migration
  types/                state shape
  utils/constants.ts    domain data + reference copy (generated from the prototype)
  utils/calculations.ts cost, ROI, TOHO, sensitivity and recommendation engines
  utils/formatters.ts   rupiah / percent / number formatting (id-ID)
  utils/exportImport.ts JSON + CSV export, validated import
  utils/charts.ts       Chart.js registration and shared axis/legend options
```

## Domain rules worth knowing

- **Client ROI ≠ TOHO profit ≠ investor return.** The three are computed separately and the
  TOHO module is internal-only; Presentation Mode masks procurement cost, CAC and LTV.
- **Failed units are replaced, never repaired.** The cost model only offers new-unit
  replacement plus electrical/antenna installation work.
- **Benefit coverage per option.** Options A and B cannot realise 100% of the theoretical
  benefit; the coverage matrix in the ROI module scales each benefit category.
- **Sensitivity positions are percentages.** 100 = base case; the engine converts them to
  ratios before feeding the cost/ROI model.
- **Data integrity matters.** The dashboard surfaces validation findings before any number
  reaches a client document.

## Keyboard shortcuts

`Ctrl+S` export scenario · `Ctrl+O` import scenario · `Ctrl+P` print current module.
