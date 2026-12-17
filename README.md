# TOHO GPS — Business Solution & ROI Simulator

A consultant's console for building a fleet-monitoring business case together with a client.
It walks the 11-step consultation flow used by TOHO GPS and keeps every assumption editable,
classified, and traceable from first discovery through to the client presentation.

Everything in the application is a simulation. Figures are labelled by data quality
(Verified Fact, Client Statement, Unverified Information, Simulation Assumption) and
Calculated values are always derived from editable inputs, so a proposal never presents a
guess as a fact.

## Intended users

- TOHO GPS solution consultants and sales engineers running discovery workshops.
- The internal commercial team modelling TOHO unit economics and investor return.
- Facilitators in Presentation Mode who show client or investor material without exposing
  internal margin, procurement, or CAC/LTV figures.

## Consultation workflow (11 modules)

| # | Module | What it does |
|---|--------|--------------|
| 01 | Overview Dashboard | Executive summary, data-health validation, quick navigation, fast export |
| 02 | Client Discovery | Client profile, fleet size, existing infrastructure, running costs, notes; per-field classification |
| 03 | Problem Assessment | Maps client complaints to verifiable technical problems with status and priority |
| 04 | Solution Mapping | Three solution options (A/B/C) scored on feasibility, risk, affordability, opex, value |
| 05 | Cost Estimation | Editable cost lines (hardware, software, service), unit counts, CAPEX/OPEX/Hybrid model, option comparison |
| 06 | Client ROI Simulator | Benefit categories, coverage per option, cash flow, payback, NPV, scenario comparison |
| 07 | TOHO Business Model | Internal unit economics, MRR/ARR, gross margin, break-even, investor payback (masked in Presentation Mode) |
| 08 | Sensitivity Analysis | Relative-position sliders (100 = base), preset cases, tornado ranking of ROI/MRR drivers |
| 09 | Business Recommendation | Rule-based recommendation, risk notes, implementation phases |
| 10 | Learning Center | Curriculum articles, learning lenses, glossary of financial and technical terms |
| 11 | Presentation Center | Auto-composed client and investor decks with editable narrative and print layout |

The sidebar rail numbers are the consultation order, not decoration: each step narrows the
uncertainty left by the previous one. A **Glosarium** quick view is reachable from the topbar
on every module in Learning Mode.

## Main capabilities

- **Learning / Presentation Mode** — Presentation Mode hides learning panels and internal
  notes, masks internal TOHO fields, and removes internal-only toggles.
- **Data classification** — each discovery field and ROI benefit carries a data-quality chip;
  the Dashboard surfaces validation warnings and a Data Confidence Score.
- **Product-based cost model** — the offer selects which GPS products are quoted (GPS
  Kendaraan, GPS Alat Berat, Wearable Personel). Offered quantities default from Client
  Discovery but can be edited independently (e.g. personnel-only offer, or cross-selling
  vehicles). Hardware, installation, subscription, SIM data and maintenance are priced per
  product segment; platform, assessment and support remain shared costs.
- **Cost lines** — cost lines are edited per unit or flat, grouped into hardware/software/
  service, and priced through an option profile when a solution option is selected.
- **Client ROI engine** — benefit categories with baselines/improvements, per-option coverage
  matrix, realistic/conservative/optimistic scenario multiplier, ramp-up, discounting (NPV),
  monthly cash flow, payback month, and ROI %.
- **TOHO unit economics** — modelled per GPS product type (GPS Kendaraan, GPS Alat Berat,
  Wearable Personel): units per customer, hardware price/cost, installation, subscription,
  maintenance and connectivity cost are set per product; recurring vs one-time revenue,
  variable/fixed cost, gross margin, break-even customers, projection horizon, cumulative
  operating profit and investor payback follow from the per-product mix. Legacy single-fleet
  TOHO payloads are migrated (fleet split 75/25 to vehicles/heavy).
- **Sensitivity** — slider positions are percentages relative to base (100 = base case); the
  engine converts them to ratios and also computes ±20% tornado impact per parameter.
- **Persistence** — scenario state auto-saves to `localStorage`; JSON export/import with
  validation and a preview dialog; Discovery CSV export; browser print/PDF layout.
- **Theme** — Light, Dark, and System appearance, persisted independently of scenario data.
- **Sample scenario** — one click loads a clearly labelled demonstration scenario.

## Business rules

- **Client ROI ≠ TOHO profit ≠ investor return.** `calcROI`, `calcTOHO`, and the investor
  projections are separate engines. Presentation Mode masks procurement cost, CAC and LTV.
- **Simulation assumptions are not facts.** Sample data is flagged with a persistent banner;
  data classification weights feed the confidence score.
- **Benefit coverage per option.** Options A and B cannot realise 100 % of the theoretical
  benefit; the coverage matrix scales each benefit category before totals are computed.
- **Benefits follow offered products.** Fleet benefits (downtime, fuel, idle, utilization,
  ritase) require at least one fleet product (vehicle or heavy equipment) to be offered;
  when only Wearable Personel is offered they are marked not relevant and excluded from ROI.
  Wearable Personel has its own benefit: Personnel SOP Compliance (unrecorded
  tasks/violations leakage, e.g. 10 required trips but only 3 recorded), scoped to the
  person product so personnel-only offers can still show positive ROI. Cross-product
  benefits (reporting, supervision, asset visibility) remain available.
- **Failed units are replaced, not repaired — in the cost model.** Cost lines cover new-unit
  replacement and electrical/antenna installation work. This is a modelling assumption for
  the standardised estimate, not a statement that TOHO never repairs equipment (see
  `docs/PROJECT_ASSESSMENT.md` for the domain gap).
- **Product selection is global scope; Option A/B/C is strategy.** Offered products apply to
  all options. Quantity defaults follow Discovery (`qty: null`), an explicit quantity is a
  manual offer quantity, disabled products contribute no cost lines or quantities. Damaged,
  replacement and blindspot assumptions are entered per product, so Qty on "per unit
  diganti" / installation lines follows each product's own input; legacy global quantities
  are split across products once during migration. Maintenance, subscription and SIM data
  Qty cover hardware units actually purchased: replacement units in Option A/B,
  full-deployment units in Option C. Offered quantity drives hardware full-deployment
  pricing and other per-unit lines that are not tied to purchased hardware.
- **Sensitivity positions are percentages.** `100` is the base case; ±20 % tornado runs keep
  other parameters at their current positions.
- **Recommendations follow validated inputs.** The recommendation engine keys off damage
  rate, hardware condition, connectivity, platform capability and personnel tracking needs,
  and attaches a financial caveat when ROI is negative or payback is long.

## Architecture

- **UI**: React 19 function components, one module component per consultation step, shared
  UI primitives in `src/components/ui/`, app shell in `src/components/layout/`.
- **State**: Zustand store (`src/store/useStore.ts`) holds the single `AppState` scenario
  object and actions. Persisted with `zustand/middleware` (`persist`) under the localStorage
  key `toho-gps-simulator`; `currentModule` is intentionally not persisted. `ensureState`
  normalises older/partial payloads on rehydrate and import without dropping user edits.
- **Theme state**: a separate small Zustand store (`src/store/useTheme.ts`) persisted under
  `toho-gps-theme`. An inline script in `index.html` applies the persisted theme before first
  paint to avoid a Light flash in Dark mode.
- **Styling**: Tailwind CSS with tokenised colours. Surface, type, line and semantic colours
  resolve to CSS variables (`src/index.css`); Dark mode swaps the variables under
  `@media screen :root[data-theme='dark']`, while printing always uses the Light palette.
- **Charts**: Chart.js via `react-chartjs-2`. `src/utils/charts.ts` registers components and
  applies theme-aware defaults (ticks, grid, legend, tooltips) and per-theme palettes.
- **Domain data**: `src/utils/constants.ts` holds field definitions, cost lines, benefits,
  solutions, TOHO fields, sensitivity parameters, learning content and glossary.
- **Calculation engine**: `src/utils/calculations.ts` — pure functions over `AppState` with
  optional sensitivity overrides (`calcCosts`, `calcROI`, `calcTOHO`, `calcSensitivity`,
  `calcRecommendation`, `calcSolutionScores`, `calcConfidence`, `validateAll`, `recalcAll`).
- **Export/import**: `src/utils/exportImport.ts` — JSON export with summary, validated import,
  Discovery CSV export.

### Technology stack

React 19 · TypeScript · Vite · Zustand · Chart.js · Tailwind CSS · oxlint · Node test runner
(theme logic tests).

### Project structure

```
src/
  components/layout/    app shell: sidebar rail, topbar, banners, navigation
  components/modules/   one component per consultation module
  components/ui/        Card, KPI, Button, Input, Select, Chip, Icon, LearnPanel,
                        GlossaryQuickView, ThemeToggle, OfferedProducts
  store/useStore.ts     scenario state, sample scenario, persistence, migration
  store/useTheme.ts     theme preference store, resolution hook, document theming
  types/                AppState and entity shapes
  utils/constants.ts    domain data + reference copy
  utils/calculations.ts cost, ROI, TOHO, sensitivity, recommendation, validation engines
  utils/theme.ts        pure theme preference helpers
  utils/offering.ts     offered-product defaults, normalisation, legacy cost-line migration
  utils/charts.ts       Chart.js registration, theme palettes and shared axis options
  utils/formatters.ts   rupiah / percent / number formatting (id-ID)
  utils/exportImport.ts JSON + CSV export, validated import
tests/
  theme.test.ts         theme resolution and stored-preference parsing tests
  offering.test.ts      offered quantities, per-segment cost calculation, migration tests
docs/
  PROJECT_ASSESSMENT.md engineering, sales and domain review + improvement roadmap
```

`src/App.tsx` owns module routing, global shortcuts, and document theme application.
`src/components/layout/Layout.tsx` renders the sidebar, topbar, mode banners and page content.

## State management and persistence

- Scenario state lives in one persisted object (`toho-gps-simulator`). Zustand's `merge`
  runs every persisted payload through `ensureState`, which fills missing fields from the
  blank scenario, maps legacy `repairedUnits` to `replacedUnits`, fills the `offer` state
  for older scenarios (all products enabled, quantities following Discovery), migrates
  legacy combined cost-line keys (`subVehicle`, `maintenance`, `installFull`, etc.) onto
  their per-segment lines, repairs benefit and coverage structures, and restores missing
  cost-line defaults.
- Changing themes never mutates scenario state, and resetting/loading a scenario never
  changes the theme preference.
- JSON import validates the app marker, required state sections, version and file age, then
  applies the same `ensureState` normalisation.

## Calculation engine

All calculations are deterministic functions in `src/utils/calculations.ts`:

1. `calcCosts` prices enabled cost lines by quantity basis and optional sensitivity tags,
   returning one-time, monthly, and per-group totals.
2. `calcROI` applies the business model (CAPEX/OPEX/Hybrid) to derive initial investment,
   monthly cost and TCO, scales benefits by scenario multiplier, success factor and option
   coverage, then builds monthly cash flow with ramp-up, payback, NPV and ROI %.
3. `calcTOHO` models revenue mix, variable/fixed costs, MRR/ARR, gross margin, break-even
   customers, projection horizons, and investor payback.
4. `calcSensitivity` converts slider positions to overrides and computes ROI/MRR tornado
   deltas.
5. `calcRecommendation`, `calcSolutionScores`, `calcConfidence` and `validateAll` feed the
   Solution Mapping, Dashboard and Recommendation modules.

## Development

Requirements: Node.js 22+ and npm (`npm test` uses Node's built-in TypeScript type
stripping).

```bash
npm install
npm run dev      # Vite dev server on http://localhost:5173
npm run lint     # oxlint
npm test         # theme + offering tests via Node test runner
npm run build    # tsc -b && vite build  → dist/
npm run preview  # serve the production build
```

### Build and deployment

`npm run build` type-checks with TypeScript and outputs a static bundle in `dist/`.
Deploy `dist/` to any static host; the app has no backend and all data stays in the
browser's localStorage. Because the build is a single-page app with client-side module
navigation, no server rewrite rules are required beyond serving `index.html`.

## Keyboard shortcuts

`Ctrl+S` export scenario · `Ctrl+O` import scenario · `Ctrl+P` print current module.
