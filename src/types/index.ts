import type { AssessmentStatus, Confidence, Priority, ProductSegment, SolutionOption } from '../utils/constants';

export interface OfferItem {
  enabled: boolean;
  /** `null` follows the Discovery quantity; a number is a manual offered quantity. */
  qty: number | null;
}

export type OfferState = Record<ProductSegment, OfferItem>;

export interface DiscoveryState {
  companyName: string;
  industry: string;
  location: string;
  vehicles: number;
  heavyEquipment: number;
  personnel: number;
  scale: string;
  businessModel: string;
  gpsBrand: string;
  platform: string;
  installedDevices: number;
  hwCondition: string;
  connCondition: string;
  maintContract: string;
  subCost: number;
  maintCost: number;
  techSupportExisting: string;
  platformAble: string;
  notes: string;
}

export interface AssessmentItem {
  applies: boolean;
  status: AssessmentStatus;
  prio: Priority;
}

/**
 * Editable cost assumptions. Besides the explicit fields this holds one entry
 * per COST_LINES id (price) and one `en_<id>` entry (enabled flag).
 */
export interface CostState {
  businessModel: 'capex' | 'opex' | 'hybrid';
  /* Damage / replacement / blindspot assumptions per product segment. */
  damagedVehicle: number;
  damagedHeavy: number;
  damagedPerson: number;
  replacedVehicle: number;
  replacedHeavy: number;
  replacedPerson: number;
  blindspotVehicle: number;
  blindspotHeavy: number;
  [key: string]: number | string | boolean;
}

export interface ROIBenefit {
  en: boolean;
  monetize: boolean;
  conf: Confidence;
  source: string;
  f: Record<string, number | string>;
}

export interface ROIState {
  period: number;
  scenario: 'conservative' | 'realistic' | 'optimistic';
  discountRate: number;
  rampUp: boolean;
  b: Record<string, ROIBenefit>;
  coverage: Record<string, number[]>;
}

export interface TOHOState {
  customers: number;
  /* Product mix per customer (per GPS type). */
  vehiclePerCustomer: number;
  heavyPerCustomer: number;
  personsPerCustomer: number;
  newMixIntegration: number;
  hwPriceVeh: number;
  hwPriceHeavy: number;
  hwPricePerson: number;
  hwCostVeh: number;
  hwCostHeavy: number;
  hwCostPerson: number;
  installRevVeh: number;
  installRevHeavy: number;
  installRevPerson: number;
  subVeh: number;
  subHeavy: number;
  subPerson: number;
  maintVeh: number;
  maintHeavy: number;
  maintPerson: number;
  spareRev: number;
  repairRev: number;
  supportRev: number;
  customRev: number;
  serverCost: number;
  connCostVeh: number;
  connCostHeavy: number;
  connCostPerson: number;
  supportCost: number;
  opex: number;
  salesMkt: number;
  employees: number;
  growth: number;
  churn: number;
  investmentReq: number;
}

export interface SensitivityState {
  [key: string]: number;
}

export interface AppState {
  meta: {
    created: string;
    mode: 'learning' | 'presentation';
  };
  discovery: DiscoveryState;
  offer: OfferState;
  classifications: Record<string, string>;
  challenges: string[];
  assessment: Record<string, AssessmentItem>;
  costs: CostState;
  roi: ROIState;
  toho: TOHOState;
  sens: SensitivityState;
  solution: {
    selectedOption: SolutionOption | null;
  };
  narr: {
    client: Record<string, string>;
    investor: Record<string, string>;
  };
  presOpts: {
    hideInternal: boolean;
  };
  stateIsSample: boolean;
}
