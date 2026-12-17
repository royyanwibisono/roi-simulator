import { PRODUCT_SEGMENTS } from './constants.ts';
import type { ProductSegment } from './constants.ts';
import type { OfferItem, OfferState } from '../types/index.ts';

/** All three products are offered by default; quantities follow Discovery. */
export function buildDefaultOffer(): OfferState {
  return {
    heavy: { enabled: true, qty: null },
    vehicle: { enabled: true, qty: null },
    person: { enabled: true, qty: null }
  };
}

export function isProductSegment(value: unknown): value is ProductSegment {
  return PRODUCT_SEGMENTS.some((seg) => seg.id === value);
}

/** Fills gaps from persisted/imported offer state without discarding valid choices. */
export function normalizeOffer(input: unknown): OfferState {
  const offer = buildDefaultOffer();
  if (typeof input !== 'object' || input === null) return offer;
  (Object.keys(offer) as ProductSegment[]).forEach((segment) => {
    const item = (input as Record<string, Partial<OfferItem> | undefined>)[segment];
    if (!item || typeof item !== 'object') return;
    offer[segment] = {
      enabled: item.enabled !== false,
      qty: typeof item.qty === 'number' && Number.isFinite(item.qty) && item.qty >= 0 ? item.qty : null
    };
  });
  return offer;
}

/**
 * Legacy TOHO model held one fleet size and one set of per-unit prices. Copy
 * them onto the per-product keys (vehicles/heavy split 75/25, person defaults
 * come from TOHO_FIELDS). Mutates the raw TOHO record in place.
 */
export function migrateLegacyToho(raw: Record<string, unknown>): void {
  const copyTo = (legacyKey: string, newKeys: string[]) => {
    if (raw[legacyKey] == null) return;
    newKeys.forEach((key) => {
      if (raw[key] == null) raw[key] = raw[legacyKey];
    });
  };

  if (raw.vehiclePerCustomer == null && raw.heavyPerCustomer == null && raw.fleetPerCustomer != null) {
    const fleet = Math.max(Number(raw.fleetPerCustomer) || 0, 0);
    const vehicles = Math.round(fleet * 0.75);
    raw.vehiclePerCustomer = vehicles;
    raw.heavyPerCustomer = Math.max(fleet - vehicles, 0);
  }

  copyTo('hwPrice', ['hwPriceVeh', 'hwPriceHeavy']);
  copyTo('hwCost', ['hwCostVeh', 'hwCostHeavy']);
  copyTo('installRev', ['installRevVeh', 'installRevHeavy']);
  copyTo('subVehicle', ['subVeh', 'subHeavy']);
  copyTo('maintRev', ['maintVeh', 'maintHeavy']);
  copyTo('connCost', ['connCostVeh', 'connCostHeavy']);
}

/** Legacy pre-segmentation cost keys → the split lines that replaced them. */
export const LEGACY_COST_KEY_MAP: Record<string, string[]> = {
  installReplace: ['installReplaceHeavy', 'installReplaceVeh'],
  installFull: ['installFullHeavy', 'installFullVeh'],
  installFix: ['installFixHeavy', 'installFixVeh'],
  commModule: ['commModuleHeavy', 'commModuleVeh'],
  subVehicle: ['subHeavy', 'subVeh'],
  dataComm: ['dataCommHeavy', 'dataCommVeh'],
  maintenance: ['maintenanceHeavy', 'maintenanceVeh']
};

/**
 * Copies legacy cost prices/flags onto their per-segment successors when the
 * new keys are absent. Mutates the raw cost record in place.
 */
export interface LegacyQuantityWeights {
  vehicle: number;
  heavy: number;
  person: number;
}

function splitQuantity(total: number, weights: LegacyQuantityWeights): [number, number, number] {
  const sum = weights.vehicle + weights.heavy + weights.person;
  if (sum <= 0 || total <= 0) return [0, 0, 0];
  const vehicle = Math.round((total * weights.vehicle) / sum);
  const heavy = Math.round((total * weights.heavy) / sum);
  const person = Math.max(total - vehicle - heavy, 0);
  return [vehicle, heavy, person];
}

/**
 * Pre-segmentation states held one global damaged/replaced/blindspot quantity.
 * Split them once across the segments (weighted by offered/discovered quantities)
 * so totals stay intact after migration. Mutates the raw cost record in place.
 */
export function migrateLegacyQuantities(
  rawCosts: Record<string, unknown>,
  weights: LegacyQuantityWeights
): void {
  const migrateTriplet = (legacyKey: string, field: 'damaged' | 'replaced') => {
    if (rawCosts[legacyKey] == null) return;
    const newKeys = [`${field}Vehicle`, `${field}Heavy`, `${field}Person`];
    if (newKeys.some((key) => rawCosts[key] != null)) return;
    const [vehicle, heavy, person] = splitQuantity(Number(rawCosts[legacyKey]) || 0, weights);
    rawCosts[newKeys[0]] = vehicle;
    rawCosts[newKeys[1]] = heavy;
    rawCosts[newKeys[2]] = person;
  };

  migrateTriplet('damagedUnits', 'damaged');
  migrateTriplet('replacedUnits', 'replaced');

  if (rawCosts.blindspotUnits != null && rawCosts.blindspotVehicle == null && rawCosts.blindspotHeavy == null) {
    const total = Math.max(Number(rawCosts.blindspotUnits) || 0, 0);
    const fleetWeight = weights.vehicle + weights.heavy;
    const vehicle = fleetWeight > 0 ? Math.round((total * weights.vehicle) / fleetWeight) : 0;
    rawCosts.blindspotVehicle = vehicle;
    rawCosts.blindspotHeavy = Math.max(total - vehicle, 0);
  }
}

export function migrateLegacyCosts(rawCosts: Record<string, unknown>): void {
  Object.entries(LEGACY_COST_KEY_MAP).forEach(([legacyKey, newKeys]) => {
    if (rawCosts[legacyKey] == null) return;
    newKeys.forEach((newKey) => {
      if (rawCosts[newKey] == null) rawCosts[newKey] = rawCosts[legacyKey];
      if (rawCosts['en_' + newKey] == null && rawCosts['en_' + legacyKey] != null) {
        rawCosts['en_' + newKey] = rawCosts['en_' + legacyKey];
      }
    });
  });
}
