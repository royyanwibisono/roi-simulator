# TOHO GPS Simulator — Project Assessment

Date: 2026-12-16
Scope: existing application review, documentation refinement, Dark Mode implementation, and
supporting theme tests. This is an incremental improvement pass, not a rebuild.

## 1. Executive summary

The TOHO GPS Business Solution & ROI Simulator is a working client-side React/TypeScript
application that supports TOHO GPS's 11-step consultation flow: discovery, technical
assessment, solution mapping, costing, client ROI, TOHO unit economics, sensitivity,
recommendation, learning, and presentation. Calculations are deterministic and separated
from UI state; scenario persistence, JSON/CSV export-import, validation warnings, Learning /
Presentation Mode, and print layout are all implemented.

This pass:

- Refined `README.md` against the current source (removed the deleted prototype reference,
  documented the real architecture, rules, and commands).
- Implemented complete Light / Dark / System theming with persisted preference, no scenario
  mutation, pre-paint theme application, theme-aware Chart.js defaults and palettes, and a
  print-safe Light fallback.
- Added unit tests for the pure theme preference helpers.

The most important engineering gaps are the absence of tests for the calculation engine,
loose `any` typing and untyped index signatures around imports/state patching, and the size
of the Presentation module. The most important sales/domain gap is that the cost model
assumes replacement-only for failed units, while the client narrative explicitly follows a
solution-based approach (preserve healthy infrastructure, assess repair vs replacement).

## 2. Project understanding

- **State**: single `AppState` in `src/store/useStore.ts` (Zustand `persist`, localStorage
  key `toho-gps-simulator`, version 2). `ensureState` fills gaps, migrates legacy
  `repairedUnits`, repairs benefit/coverage structures, and restores cost-line defaults.
  `currentModule` is excluded from persistence.
- **Engines** (`src/utils/calculations.ts`): `calcCosts`, `calcROI`, `calcTOHO`,
  `calcSensitivity`, `calcRecommendation`, `calcSolutionScores`, `calcConfidence`,
  `validateAll`, `recalcAll`. Sensitivity passes ratio overrides; `success` and `scenario`
  are special-cased.
- **Domain data** (`src/utils/constants.ts`): discovery fields, challenges, problems, cost
  lines with A/B/C profiles, solution definitions, benefit definitions, coverage matrix,
  TOHO fields, sensitivity parameters and cases, learning topics, glossary.
- **UI**: `src/App.tsx` routes 11 modules, owns Ctrl+S/O/P shortcuts, and applies the
  resolved theme to the document. `Layout` renders sidebar, topbar, sample/presentation
  banners and content. Shared UI primitives live in `src/components/ui/`.
- **Presentation Mode**: hides learning panels, masks internal TOHO figures via
  `maskInternal`, and hides the glossary quick view; narrative templates compose client and
  investor decks from module data.
- **Export/import**: JSON export includes a calculated summary plus full state; import is
  validated (app marker, required sections, version, file age) and normalised through
  `ensureState`; Discovery CSV export is available.

## 3. Software engineering assessment

Legend: priority C = Critical, H = High, M = Medium, L = Low.

### 3.1 Calculation engine has no automated tests
- **File**: `src/utils/calculations.ts`
- **Existing behaviour**: cost, ROI, TOHO, sensitivity, recommendation, and validation logic
  is pure and central to every financial figure shown to a client.
- **Weakness**: no tests cover formulas, edge cases (zero fleet, zero TCO, negative ROI,
  option coverage, sensitivity overrides) or regression after refactors.
- **Recommendation**: add unit tests for each engine with a small blank/sample state
  fixture, covering at least one happy path and one boundary per engine.
- **Expected impact**: protects calculation correctness and makes future rule changes safe.
- **Priority**: C.

### 3.2 `any` and untyped dynamic access in import and state patching
- **Files**: `src/utils/exportImport.ts` (`validateImport(data: any)`),
  `src/store/useStore.ts` (`patch` cast, `buildBlankDiscovery` via `as unknown as`),
  `src/types/index.ts` (`CostState` string index signature).
- **Existing behaviour**: imports are runtime-validated for a few required keys; dynamic
  field keys are cast through `unknown`.
- **Weakness**: malformed nested values can pass type checks and surface as unexpected
  types or `NaN` later; `any` hides contract changes.
- **Recommendation**: type the import payload as `unknown`, narrow structurally, validate
  nested section shapes (benefits, coverage, cost flags), and replace `any` with typed
  guards.
- **Expected impact**: fewer runtime surprises from imported or legacy files.
- **Priority**: M.

### 3.3 Full-state subscriptions cause broad re-renders and recalculations
- **Files**: `src/components/modules/*.tsx` (most call `const store = useStore()` and
  `useMemo(..., [store])`), `src/utils/calculations.ts` (`recalcAll`).
- **Existing behaviour**: every store change produces a new store object and recomputes
  derived results in the active module.
- **Weakness**: acceptable at current size, but it couples rendering to unrelated fields and
  some modules recompute heavier engines (ROI/TOHO/sensitivity) that do not depend on
  navigation or theme.
- **Recommendation**: select slices from the store (`useStore((s) => s.discovery)`), keep
  memo dependencies on the slices actually used, and split `recalcAll` consumers.
- **Expected impact**: snappier typing in forms and less wasted computation.
- **Priority**: M.

### 3.4 Presentation module is a large single component
- **File**: `src/components/modules/Presentation.tsx` (~29 KB).
- **Existing behaviour**: tab state, narrative editing, masking, client/investor compose
  logic, and print actions all live in one component.
- **Weakness**: hard to navigate and review; changes risk affecting both audiences.
- **Recommendation**: extract the client and investor decks, narrative editor region, and
  compose helpers into focused child components/utilities without changing behaviour.
- **Expected impact**: better maintainability and safer edits.
- **Priority**: M.

### 3.5 Internal data can be exported while Presentation Mode is active
- **Files**: `src/utils/exportImport.ts` (`exportJSON` includes full `state`, including TOHO
  fields), `src/components/modules/TOHO.tsx` (masking only in the UI).
- **Existing behaviour**: presentation masking protects on-screen display; JSON export
  always carries the complete scenario.
- **Weakness**: an internal facilitator could export a file while presenting and later
  share it without noticing internal margin/CAC data is inside.
- **Recommendation**: when Presentation Mode with `hideInternal` is active, either warn
  explicitly in the export confirmation or offer a client-safe export that strips TOHO and
  internal narrative.
- **Expected impact**: stronger protection of internal financial data.
- **Priority**: H.

### 3.6 Heading hierarchy and chart accessibility
- **Files**: `src/components/layout/Topbar.tsx` (`h1`), `src/components/ui/Card.tsx`
  (`h3` for card titles), chart cards in Dashboard/Costs/ROI/TOHO/Solutions.
- **Existing behaviour**: pages use one `h1` and `h3` card headings, skipping `h2`; charts
  are canvas-based with some adjacent tables, not all with text equivalents.
- **Weakness**: screen-reader outline skips a level; canvas charts lack descriptive
  alternatives in some cards.
- **Recommendation**: use `h2` for card titles (or a configurable heading level) and add
  concise `aria-label`/summary text beside each chart.
- **Expected impact**: better accessibility and keyboard/screen-reader navigation.
- **Priority**: L.

### 3.7 No React error boundary around modules
- **Files**: `src/App.tsx`, `src/components/modules/*`.
- **Existing behaviour**: a render error in one module unmounts the whole app.
- **Weakness**: a malformed imported scenario could blank the UI.
- **Recommendation**: wrap module content in a small error boundary offering reset/reload.
- **Expected impact**: graceful recovery and clearer failure reporting.
- **Priority**: M.

### 3.8 Print styles rely on colour-only border tweaks and fixed break rules
- **File**: `src/index.css` (`@media print`).
- **Existing behaviour**: print hides sidebar/topbar actions and learning banners, keeps
  card breaks avoidable, and now always renders with Light tokens (Dark variables are
  scoped to screen).
- **Weakness**: very tall Presentation articles can still be split awkwardly in some
  browsers; no explicit page-break control for presentation sections.
- **Recommendation**: add print page-break rules for presentation sections and verify
  against Chrome/Edge print preview.
- **Expected impact**: cleaner PDF output.
- **Priority**: L.

### 3.9 Positive findings
- Pure calculation functions with explicit override parameter are easy to test.
- Persistence migration is defensive: `migrate` hands payloads to `ensureState` rather than
  discarding older versions.
- Validation warnings surface before numbers reach client documents.
- Single design-token layer now makes future theme or palette changes a CSS variable edit.
- Theme preference is isolated from scenario data, so export/import/reset cannot lose it or
  leak it into a scenario file.

## 4. Sales team & business perspective

### 4.1 What exists and works
- **Discovery**: captures existing GPS brand/platform, installed units, hardware and
  connectivity condition, maintenance contract, current subscription/maintenance cost,
  technology support and free-text notes. Challenges checkbox list feeds recommendation
  logic.
- **Assessment**: converts complaints into verifiable technical problems across hardware,
  connectivity, software/data, and operational categories, with status and priority.
- **Solution mapping**: evaluates Option A (optimise/maintain), B (selective upgrade), C
  (integrated deployment) on feasibility, risk, affordability, low opex, and value, with
  transparent score rationale.
- **Financial transparency**: editable cost lines, business-model switch (CAPEX/OPEX/Hybrid),
  per-option coverage of benefits, scenarios, payback/NPV, and clear separation of client
  ROI from TOHO economics.
- **Enablement**: learning panels per module, learning lenses, glossary quick view,
  auto-composed client and investor presentation narratives with internal-data masking.

### 4.2 Inferred needs and opportunities
- **Preserve vs replace story from the numbers**: the presentation narrative says the team
  does not recommend replacing infrastructure while it is technically and economically
  viable, yet the cost model has no repair/reconfiguration line to quantify that option.
  Sales can argue the principle but cannot show a repair-based cost comparison.
- **Current-state cost comparison**: discovery captures current monthly subscription and
  maintenance cost, but presentation compares TCO mainly against benefits rather than a
  side-by-side current-vs-proposed running cost table.
- **Objection handling**: learning content covers common mistakes, but there is no
  searchable FAQ/objection library linked to the recommendation caveats.
- **Discovery completeness**: the topbar shows completeness and confidence, but there is
  no explicit checklist of what still blocks a credible proposal (validation warns on some
  fields only).

### 4.3 Proposed improvements (not implemented in this pass)
- Add optional repair/reconfiguration cost lines to the cost catalog so Option A can
  reflect repair where appropriate, keeping existing formulas unchanged until then.
- Add a "current cost vs proposed TCO" comparison card in the Presentation and Recommendation
  modules using existing discovery cost inputs.
- Add a data-readiness checklist linking validation warnings to the discovery fields.
- Add client-safe export/summary as described in 3.5.

## 5. Domain consistency findings

Preserved correctly:
- Client ROI, TOHO profit, and investor return are computed by separate functions and
  displayed in separate modules; Presentation Mode masks internal TOHO fields.
- Simulation assumptions are labelled; sample scenario carries a persistent banner and
  `stateIsSample` flag; classification chips and confidence weighting distinguish verified
  facts from assumptions.
- Benefit coverage per option scales benefit categories before totals; options A/B cannot
  reach full theoretical benefit.
- Sensitivity positions are percentages (100 = base); the engine converts to ratios and
  special-cases `success` and `scenario`.
- Recommendations are derived from validated inputs (damage rate, hardware condition,
  connectivity, platform capability, personnel tracking need) and attach a financial caveat
  when ROI is negative or payback exceeds 18 months.

Documented inconsistency (not changed):
- **Replacement-only cost model vs broader solution approach.** `counts()` splits damaged
  units into replacement units and "install fixes" (offline units recovered through
  installation work), and cost lines cover new-unit replacement plus electrical/antenna
  installation. There is no repair cost line. The presentation narrative states the team
  recommends preserving healthy infrastructure and handles failed units via replacement
  while fixing installation/power issues. This is a modelling scope limitation, not evidence
  that TOHO refuses repair; it should be resolved by extending the cost catalog, not by
  silently changing formulas.

## 6. Identified gaps

1. No automated tests for financial engines.
2. Import validation is shallow and typed with `any`.
3. Full-store subscriptions drive broad re-renders/recalculations.
4. Presentation module maintainability.
5. Export of internal data while presenting.
6. Accessibility heading hierarchy and chart alternatives.
7. No error boundary for malformed imported data.
8. No repair/reconfiguration cost line or current-cost comparison view.

## 7. Prioritised improvement roadmap

| Priority | Problem | Evidence | Proposed solution | Business impact | Technical impact | Complexity |
|---|---|---|---|---|---|---|
| Critical | Financial engines untested | `src/utils/calculations.ts`, `tests/` | Unit tests for cost/ROI/TOHO/sensitivity/recommendation with blank + sample fixtures | Protects every client-facing figure | Safer refactors; regression detection | Low |
| High | Internal data exported in Presentation Mode | `src/utils/exportImport.ts`, `TOHO.tsx` | Warning or client-safe export stripping TOHO/internal narrative | Prevents accidental leakage of internal margin/CAC | Export option flag; state filtering | Medium |
| High | Import validation shallow / `any` | `exportImport.ts`, `useStore.ts`, `types/index.ts` | Structural validation of nested sections; remove `any` | Fewer corrupted scenarios | Tighter types and guards | Medium |
| High | Domain gap: repair vs replacement in cost model | `calculations.ts` `counts`, `constants.ts` `COST_LINES`, Presentation copy | Add optional repair/reconfiguration cost lines and scenario mapping (formula changes require sign-off) | Enables honest repair-vs-replace comparison | Extends cost catalog and option profiles | High |
| Medium | Broad store subscriptions | module components, `recalcAll` | Select store slices; narrow memo deps | Snappier forms and navigation | Reduced re-renders/recalculation | Medium |
| Medium | Presentation module size | `Presentation.tsx` | Extract client/investor decks and narrative editor | Faster, safer presentation changes | Better separation of concerns | Medium |
| Medium | No error boundary | `App.tsx` | Module-level error boundary with recover action | App survives bad imports | Small UI wrapper | Low |
| Medium | Current-cost vs proposed TCO comparison | Discovery cost fields, ROI/Presentation | Comparison card using existing inputs | Clearer commercial story | Presentation-only derivation | Low |
| Low | Heading hierarchy / chart alternatives | `Card.tsx`, chart cards | Card heading level prop; chart summary labels | Better accessibility | Minor component changes | Low |
| Low | Print page breaks for presentation | `index.css` | Page-break rules per section | Cleaner exported PDFs | CSS only | Low |

## 8. Dark Mode implementation summary

- **Preference**: `light | dark | system` stored in a dedicated Zustand store
  (`src/store/useTheme.ts`) under `toho-gps-theme`, separate from scenario state.
- **Resolution**: `resolveTheme` follows OS preference only in `system` mode; a
  `matchMedia('(prefers-color-scheme: dark)')` listener updates live when the OS changes.
- **Document application**: `useThemeDocument` sets `data-theme` on `<html>` and updates the
  `theme-color` meta tag. An inline script in `index.html` applies the stored theme before
  first paint to prevent a Light flash.
- **UI**: three-button accessible selector in the topbar (`ThemeToggle`, `aria-pressed`,
  labels Terang / Gelap / Sistem).
- **Styling strategy**: Tailwind semantic colours (`paper`, `surface`, `heading`, `line`,
  `ink`, `blue`, `gold`, `pos`, `neg`, `warn`, `royal`, `surf`) resolve to CSS variable RGB
  channels in `src/index.css`. Dark mode overrides those variables under
  `@media screen :root[data-theme='dark']`; the navy control-room chrome stays constant.
  Chips, banners, learning panels and warning lists use theme variables for their
  text/border colours.
- **Charts**: `applyChartTheme` sets Chart.js defaults for tick/legend colour, grid lines,
  and tooltip colours; `chartPalette` supplies per-theme dataset colours used by Dashboard,
  Costs, ROI, TOHO, and Solution Mapping. Chart modules subscribe to the resolved theme, so
  charts re-render and re-theme on change.
- **Print**: Dark variables are scoped to screen media, so printed pages and PDFs always use
  the Light palette.
- **Data safety**: theme state is stored separately; toggling themes does not alter
  `toho-gps-simulator` scenario data (verified in browser).

## 9. Verification

- `npm run lint` — passes.
- `npm run build` — passes (`tsc -b && vite build`).
- `npm test` — 4 theme tests pass (resolution, persisted envelope parsing, corrupt storage
  fallback, preference guard).
- Browser verification in production preview: Dark/Light/System switching, persistence across
  reload, live System response to OS colour-scheme emulation, theme variables applied to
  body/cards/topbar/chips/tables, chart canvases re-rendered with dark-theme text and
  palette colours, no white surface leakage across all 11 modules, scenario localStorage
  unchanged after theme switching.

## 10. Remaining issues

- Calculation engines still have no automated tests (highest-priority follow-up).
- Existing limitation: the printed presentation pagination should be checked in Chrome/Edge
  print preview before external delivery.
- The repair/reconfiguration cost-model gap is documented but intentionally not changed in
  this pass because it touches financial assumptions.
