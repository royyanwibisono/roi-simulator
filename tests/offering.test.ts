import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDefaultOffer,
  migrateLegacyCosts,
  migrateLegacyQuantities,
  migrateLegacyToho,
  normalizeOffer
} from '../src/utils/offering.ts';
import { calcCosts, calcROI, calcTOHO, counts, offeredCounts, optionSnapshot } from '../src/utils/calculations.ts';
import { BENEFIT_DEFS, COST_LINES, COVERAGE_DEF } from '../src/utils/constants.ts';
import type { AppState } from '../src/types/index.ts';

function makeState(overrides: Partial<AppState> = {}): AppState {
  const costs: Record<string, number | string | boolean> = {
    businessModel: 'hybrid',
    damagedVehicle: 0,
    damagedHeavy: 0,
    damagedPerson: 0,
    replacedVehicle: 0,
    replacedHeavy: 0,
    replacedPerson: 0,
    blindspotVehicle: 0,
    blindspotHeavy: 0
  };
  COST_LINES.forEach((line) => {
    costs[line.id] = line.def;
    costs['en_' + line.id] = true;
  });
  const discovery = {
    companyName: 'Test',
    industry: 'Mining',
    location: 'Site',
    vehicles: 30,
    heavyEquipment: 20,
    personnel: 10
  } as AppState['discovery'];

  return {
    meta: { created: '2026-01-01T00:00:00.000Z', mode: 'learning' },
    discovery,
    offer: buildDefaultOffer(),
    classifications: {},
    challenges: [],
    assessment: {},
    costs: costs as unknown as AppState['costs'],
    roi: {} as AppState['roi'],
    toho: {} as AppState['toho'],
    sens: {},
    solution: { selectedOption: 'C' },
    narr: { client: {}, investor: {} },
    presOpts: { hideInternal: true },
    stateIsSample: false,
    ...overrides
  };
}

test('default offer follows Discovery for all three products', () => {
  const c = offeredCounts(makeState());
  assert.deepEqual({ vehicle: c.vehicle, heavy: c.heavy, person: c.person }, { vehicle: 30, heavy: 20, person: 10 });
  assert.equal(c.unit, 50);
});

test('person-only offer excludes fleet cost lines and quantities', () => {
  const state = makeState({
    offer: {
      heavy: { enabled: false, qty: null },
      vehicle: { enabled: false, qty: null },
      person: { enabled: true, qty: 25 }
    }
  });
  const c = offeredCounts(state);
  assert.equal(c.vehicle, 0);
  assert.equal(c.heavy, 0);
  assert.equal(c.unit, 0);
  assert.equal(c.person, 25);

  const cost = calcCosts(state);
  const trackerVeh = cost.lines.find((l) => l.id === 'trackerVeh');
  const subPerson = cost.lines.find((l) => l.id === 'subPerson');
  assert.equal(trackerVeh?.enabled, false);
  assert.equal(trackerVeh?.total, 0);
  assert.equal(subPerson?.qty, 25);
  assert.ok((subPerson?.total ?? 0) > 0);
  assert.equal(cost.lines.filter((l) => l.scope === 'vehicle').every((l) => l.total === 0), true);
});

test('cross-sell vehicle quantity overrides Discovery independently', () => {
  const state = makeState({
    discovery: { ...makeState().discovery, vehicles: 0, personnel: 0 },
    offer: {
      heavy: { enabled: false, qty: null },
      vehicle: { enabled: true, qty: 10 },
      person: { enabled: false, qty: null }
    }
  });
  const c = offeredCounts(state);
  assert.equal(c.vehicle, 10);
  assert.equal(c.unit, 10);

  const snapC = optionSnapshot(state, 'C');
  const trackerVeh = COST_LINES.find((l) => l.id === 'trackerVeh');
  const installFullVeh = COST_LINES.find((l) => l.id === 'installFullVeh');
  const sparePart = COST_LINES.find((l) => l.id === 'sparePart');
  assert.ok(trackerVeh && installFullVeh && sparePart);
  const zeroState = makeState({
    ...state,
    offer: {
      heavy: { enabled: false, qty: null },
      vehicle: { enabled: true, qty: 0 },
      person: { enabled: false, qty: null }
    }
  });
  const delta = snapC.oneTime - optionSnapshot(zeroState, 'C').oneTime;
  assert.equal(delta, 10 * (trackerVeh.def + installFullVeh.def + sparePart.def));
});

test('damage and replacement quantities are entered per product, not spread proportionally', () => {
  const base = makeState();
  const state = makeState({
    costs: {
      ...base.costs,
      damagedVehicle: 4,
      damagedHeavy: 2,
      damagedPerson: 1,
      replacedVehicle: 3,
      replacedHeavy: 1,
      replacedPerson: 1,
      blindspotVehicle: 2,
      blindspotHeavy: 1
    }
  });
  const c = offeredCounts(state);
  assert.equal(c.damaged, 7);
  assert.equal(c.replaced, 5);
  assert.equal(c.replacedVeh, 3);
  assert.equal(c.replacedHeavy, 1);
  assert.equal(c.replacedPerson, 1);
  assert.equal(c.installFixVeh, 1);
  assert.equal(c.installFixHeavy, 1);
  assert.equal(c.blindspotVeh, 2);
  assert.equal(c.blindspotHeavy, 1);

  // Fleet damage rate/shock uses fleet units only; personnel wearable damage is separate.
  const discovered = counts(state);
  assert.equal(discovered.damaged, 7);
  assert.equal(discovered.damagedFleet, 6);
});

test('disabled product quantities are excluded from offered counts', () => {
  const base = makeState();
  const state = makeState({
    costs: {
      ...base.costs,
      damagedVehicle: 4,
      damagedHeavy: 2,
      damagedPerson: 3,
      replacedVehicle: 3,
      replacedHeavy: 1,
      replacedPerson: 2,
      blindspotVehicle: 2,
      blindspotHeavy: 1
    },
    offer: {
      heavy: { enabled: false, qty: null },
      vehicle: { enabled: false, qty: null },
      person: { enabled: true, qty: 25 }
    }
  });
  const c = offeredCounts(state);
  assert.equal(c.damaged, 3);
  assert.equal(c.replaced, 2);
  assert.equal(c.replacedPerson, 2);
  assert.equal(c.replacedVeh, 0);
  assert.equal(c.replacedHeavy, 0);
  assert.equal(c.blindspotVeh, 0);
  assert.equal(c.blindspotHeavy, 0);
  // Person lines do not use the fleet installation-fix quantity.
  assert.equal(c.installFix, 0);
});

test('legacy cost keys migrate onto per-segment lines', () => {
  const raw: Record<string, unknown> = {
    subVehicle: 120000,
    en_subVehicle: true,
    maintenance: 50000,
    en_maintenance: false
  };
  migrateLegacyCosts(raw);
  assert.equal(raw.subHeavy, 120000);
  assert.equal(raw.subVeh, 120000);
  assert.equal(raw.en_subHeavy, true);
  assert.equal(raw.maintenanceHeavy, 50000);
  assert.equal(raw.maintenanceVeh, 50000);
  assert.equal(raw.en_maintenanceHeavy, false);
});

test('maintenance quantity follows hardware units purchased, not total offered assets', () => {
  const base = makeState({
    offer: {
      heavy: { enabled: true, qty: null },
      vehicle: { enabled: true, qty: 10 },
      person: { enabled: false, qty: null }
    },
    costs: { ...makeState().costs, replacedVehicle: 3 }
  });
  // Option A/B style: replacement hardware active, full deployment inactive.
  const replacementState = makeState({
    ...base,
    costs: { ...base.costs, en_trackerVeh: false, en_trackerRepVeh: true }
  });
  const repCounts = offeredCounts(replacementState);
  assert.equal(repCounts.vehicle, 10);
  assert.equal(repCounts.purchasedVeh, 3);
  const repCosts = calcCosts(replacementState);
  assert.equal(repCosts.lines.find((l) => l.id === 'maintenanceVeh')?.qty, 3);
  assert.equal(repCosts.lines.find((l) => l.id === 'subVeh')?.qty, 3);
  assert.equal(repCosts.lines.find((l) => l.id === 'dataCommVeh')?.qty, 3);

  // Option C style: full deployment hardware active.
  const fullState = makeState({
    ...base,
    costs: { ...base.costs, en_trackerVeh: true, en_trackerRepVeh: false }
  });
  const fullCounts = offeredCounts(fullState);
  assert.equal(fullCounts.purchasedVeh, 10);
  const fullCosts = calcCosts(fullState);
  assert.equal(fullCosts.lines.find((l) => l.id === 'maintenanceVeh')?.qty, 10);
  assert.equal(fullCosts.lines.find((l) => l.id === 'subVeh')?.qty, 10);
  assert.equal(fullCosts.lines.find((l) => l.id === 'dataCommVeh')?.qty, 10);
});

test('ROI excludes fleet benefits when only the personnel product is offered', () => {
  const benefits = Object.fromEntries(
    BENEFIT_DEFS.map((def) => [
      def.id,
      {
        en: true,
        monetize: !!def.nonFin,
        conf: def.conf,
        source: def.source,
        f: Object.fromEntries(def.fields.map((field) => [field.k, field.d]))
      }
    ])
  );
  const roi = {
    period: 12,
    scenario: 'realistic' as const,
    discountRate: 12,
    rampUp: false,
    b: benefits,
    coverage: JSON.parse(JSON.stringify(COVERAGE_DEF)) as Record<string, number[]>
  };
  const personOnly = makeState({
    roi,
    offer: {
      heavy: { enabled: false, qty: null },
      vehicle: { enabled: false, qty: null },
      person: { enabled: true, qty: null }
    }
  });
  const personResult = calcROI(personOnly);
  const fuel = personResult.ben.find((row) => row.id === 'fuel');
  const supervision = personResult.ben.find((row) => row.id === 'supervision');
  assert.equal(fuel?.eligible, false);
  assert.equal(fuel?.monthly, 0);
  assert.equal(supervision?.eligible, true);
  assert.ok((supervision?.monthly ?? 0) > 0);
  const personSop = personResult.ben.find((row) => row.id === 'personSop');
  assert.equal(personSop?.eligible, true);
  assert.ok((personSop?.monthly ?? 0) > 0);

  const allProducts = calcROI(makeState({ roi }));
  assert.equal(allProducts.ben.find((row) => row.id === 'fuel')?.eligible, true);
  assert.ok((allProducts.ben.find((row) => row.id === 'fuel')?.monthly ?? 0) > 0);
});

test('hybrid initial investment includes replacement hardware, not only full-deployment hardware', () => {
  const base = makeState();
  const roi = {
    period: 12,
    scenario: 'realistic' as const,
    discountRate: 12,
    rampUp: false,
    b: {},
    coverage: JSON.parse(JSON.stringify(COVERAGE_DEF)) as Record<string, number[]>
  };
  const state = makeState({
    roi,
    costs: {
      ...base.costs,
      businessModel: 'hybrid',
      replacedVehicle: 5,
      replacedHeavy: 3
    }
  });
  // Option B profile: replacement lines enabled, full-deployment lines disabled.
  const withProfile = makeState({
    ...state,
    costs: {
      ...state.costs,
      en_trackerVeh: false,
      en_trackerHeavy: false,
      en_trackerRepVeh: true,
      en_trackerRepHeavy: true,
      en_trackerRepPerson: false,
      en_trackerPerson: false,
      en_installFullVeh: false,
      en_installFullHeavy: false,
      en_sensorCost: false,
      en_commModuleVeh: false,
      en_commModuleHeavy: false,
      en_installFixVeh: false,
      en_installFixHeavy: false,
      en_installReplaceVeh: false,
      en_installReplaceHeavy: false
    }
  });
  const result = calcROI(withProfile);
  const trackerRepVeh = COST_LINES.find((l) => l.id === 'trackerRepVeh');
  const trackerRepHeavy = COST_LINES.find((l) => l.id === 'trackerRepHeavy');
  assert.ok(trackerRepVeh && trackerRepHeavy);
  assert.equal(result.initial, 5 * trackerRepVeh.def + 3 * trackerRepHeavy.def);
});

test('TOHO unit economics are computed per GPS product type', () => {
  const base = makeState();
  const toho = {
    customers: 2,
    vehiclePerCustomer: 10,
    heavyPerCustomer: 5,
    personsPerCustomer: 20,
    newMixIntegration: 0,
    hwPriceVeh: 1000,
    hwPriceHeavy: 2000,
    hwPricePerson: 500,
    hwCostVeh: 600,
    hwCostHeavy: 1200,
    hwCostPerson: 300,
    installRevVeh: 100,
    installRevHeavy: 200,
    installRevPerson: 0,
    subVeh: 50,
    subHeavy: 80,
    subPerson: 20,
    maintVeh: 10,
    maintHeavy: 10,
    maintPerson: 0,
    spareRev: 0,
    repairRev: 0,
    supportRev: 0,
    customRev: 0,
    serverCost: 0,
    connCostVeh: 5,
    connCostHeavy: 6,
    connCostPerson: 1,
    supportCost: 0,
    opex: 0,
    salesMkt: 0,
    employees: 0,
    growth: 8,
    churn: 1,
    investmentReq: 0
  };
  const result = calcTOHO(makeState({ ...base, toho: toho as AppState['toho'] }));
  const byId = Object.fromEntries(result.segments.map((seg) => [seg.id, seg]));
  assert.equal(byId.vehicle.gp, 10 * (50 + 10) - 10 * 5);
  assert.equal(byId.heavy.gp, 5 * (80 + 10) - 5 * 6);
  assert.equal(byId.person.gp, 20 * 20 - 20 * 1);
  assert.equal(
    result.revPerCust,
    10 * (50 + 10) + 5 * (80 + 10) + 20 * 20
  );
  assert.equal(result.oneTimePerCust, 10 * (1000 + 100) + 5 * (2000 + 200) + 20 * 500);
  assert.equal(result.hwCogsPerNewCust, 10 * 600 + 5 * 1200 + 20 * 300);
});

test('legacy TOHO fields migrate to per-product keys', () => {
  const raw: Record<string, unknown> = {
    fleetPerCustomer: 40,
    hwPrice: 1750000,
    hwCost: 1150000,
    installRev: 400000,
    subVehicle: 85000,
    maintRev: 45000,
    connCost: 12000
  };
  migrateLegacyToho(raw);
  assert.equal(raw.vehiclePerCustomer, 30);
  assert.equal(raw.heavyPerCustomer, 10);
  assert.equal(raw.hwPriceVeh, 1750000);
  assert.equal(raw.hwPriceHeavy, 1750000);
  assert.equal(raw.subVeh, 85000);
  assert.equal(raw.subHeavy, 85000);
  assert.equal(raw.connCostHeavy, 12000);
});

test('legacy global quantities split across product segments on migration', () => {
  const raw: Record<string, unknown> = {
    damagedUnits: 15,
    replacedUnits: 8,
    blindspotUnits: 6
  };
  migrateLegacyQuantities(raw, { vehicle: 30, heavy: 20, person: 30 });
  assert.equal(Number(raw.damagedVehicle) + Number(raw.damagedHeavy) + Number(raw.damagedPerson), 15);
  assert.equal(Number(raw.replacedVehicle) + Number(raw.replacedHeavy) + Number(raw.replacedPerson), 8);
  assert.equal(Number(raw.blindspotVehicle) + Number(raw.blindspotHeavy), 6);
});

test('legacy quantity migration keeps already-segmented values', () => {
  const raw: Record<string, unknown> = {
    damagedUnits: 15,
    replacedUnits: 8,
    damagedVehicle: 2,
    replacedVehicle: 1
  };
  migrateLegacyQuantities(raw, { vehicle: 30, heavy: 20, person: 10 });
  assert.equal(raw.damagedVehicle, 2);
  assert.equal(raw.replacedVehicle, 1);
  assert.equal(raw.damagedHeavy, undefined);
});

test('normalizeOffer fills defaults and rejects invalid quantities', () => {
  const offer = normalizeOffer({
    person: { enabled: true, qty: 12 },
    vehicle: { enabled: false, qty: null },
    heavy: { enabled: true, qty: -4 }
  });
  assert.deepEqual(offer.person, { enabled: true, qty: 12 });
  assert.deepEqual(offer.vehicle, { enabled: false, qty: null });
  assert.deepEqual(offer.heavy, { enabled: true, qty: null });
  assert.deepEqual(normalizeOffer(null), buildDefaultOffer());
});
