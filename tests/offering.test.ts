import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDefaultOffer,
  migrateLegacyCosts,
  migrateLegacyQuantities,
  normalizeOffer
} from '../src/utils/offering.ts';
import { calcCosts, counts, offeredCounts, optionSnapshot } from '../src/utils/calculations.ts';
import { COST_LINES } from '../src/utils/constants.ts';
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
