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
  status: 'not' | 'investigating' | 'verified' | 'resolved';
  prio: 'high' | 'medium' | 'low';
}

export interface CostState {
  businessModel: 'capex' | 'opex' | 'hybrid';
  damagedUnits: number;
  replacedUnits: number;
  blindspotUnits: number;
  [key: string]: any;
}

export interface ROIBenefit {
  en: boolean;
  monetize: boolean;
  conf: 'high' | 'medium' | 'low';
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
  fleetPerCustomer: number;
  personsPerCustomer: number;
  newMixIntegration: number;
  hwPrice: number;
  hwCost: number;
  installRev: number;
  subVehicle: number;
  subPerson: number;
  maintRev: number;
  spareRev: number;
  repairRev: number;
  supportRev: number;
  customRev: number;
  serverCost: number;
  connCost: number;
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
  classifications: Record<string, string>;
  challenges: string[];
  assessment: Record<string, AssessmentItem>;
  costs: CostState;
  roi: ROIState;
  toho: TOHOState;
  sens: SensitivityState;
  solution: {
    selectedOption: 'A' | 'B' | 'C' | null;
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