import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { AppState, AssessmentItem, CostState, OfferItem, OfferState, ROIBenefit, SensitivityState, TOHOState } from '../types';
import type { ProductSegment } from '../utils/constants';
import {
  BENEFIT_DEFS,
  COST_LINES,
  COVERAGE_DEF,
  DISCOVERY_FIELDS,
  PROBLEMS,
  SENS_PARAMS,
  TOHO_FIELDS
} from '../utils/constants';
import { num } from '../utils/calculations';
import {
  buildDefaultOffer,
  migrateLegacyCosts,
  migrateLegacyQuantities,
  migrateLegacyToho,
  normalizeOffer
} from '../utils/offering';
import type { LegacyQuantityWeights } from '../utils/offering';

/** Dynamic form-state update: the key is a field id resolved at runtime. */
function patch<T extends object>(target: T, key: string, value: unknown): T {
  return { ...target, [key]: value } as T;
}

function buildBlankDiscovery(): AppState['discovery'] {
  const discovery = {} as Record<string, unknown>;
  DISCOVERY_FIELDS.forEach((sec) =>
    sec.fields.forEach((f) => {
      if (f.t === 'num') discovery[f.k] = 0;
      else discovery[f.k] = f.t === 'select' ? f.opts?.[0] ?? '' : '';
    })
  );
  return discovery as unknown as AppState['discovery'];
}

function buildBlankAssessment(): Record<string, AssessmentItem> {
  const assessment: Record<string, AssessmentItem> = {};
  PROBLEMS.forEach((p) => {
    assessment[p.id] = { applies: false, status: 'not', prio: p.prio };
  });
  return assessment;
}

function buildBlankCosts(): CostState {
  const costs: CostState = {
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
    costs['en_' + line.id] = !!line.prof.B?.[0];
  });
  return costs;
}

function buildBlankROI(): AppState['roi'] {
  const benefits: Record<string, ROIBenefit> = {};
  BENEFIT_DEFS.forEach((def) => {
    const f: Record<string, number | string> = {};
    def.fields.forEach((field) => {
      f[field.k] = field.d;
    });
    benefits[def.id] = { en: true, monetize: false, conf: def.conf, source: def.source, f };
  });
  return {
    period: 12,
    scenario: 'realistic',
    discountRate: 12,
    rampUp: true,
    b: benefits,
    coverage: JSON.parse(JSON.stringify(COVERAGE_DEF)) as Record<string, number[]>
  };
}

function buildBlankTOHO(): TOHOState {
  const toho = {} as Record<string, number>;
  TOHO_FIELDS.forEach((sec) => sec.fields.forEach((f) => (toho[f.k] = f.d)));
  return toho as unknown as TOHOState;
}

function buildBlankSens(): SensitivityState {
  const sens: SensitivityState = {};
  SENS_PARAMS.forEach((p) => (sens[p.id] = p.d));
  return sens;
}

const initialState: AppState = {
  meta: { created: new Date().toISOString(), mode: 'learning' },
  discovery: buildBlankDiscovery(),
  offer: buildDefaultOffer(),
  classifications: {},
  challenges: [],
  assessment: buildBlankAssessment(),
  costs: buildBlankCosts(),
  roi: buildBlankROI(),
  toho: buildBlankTOHO(),
  sens: buildBlankSens(),
  solution: { selectedOption: null },
  narr: { client: {}, investor: {} },
  presOpts: { hideInternal: true },
  stateIsSample: false
};

/**
 * Demo scenario: 50 units (30 vehicles + 20 heavy equipment), 30 personnel.
 * Every figure is a Simulation Assumption that the user can edit.
 */
function buildSampleState(): AppState {
  const base = structuredClone(initialState);

  Object.assign(base.discovery, {
    companyName: 'PT Contoh Mining Nusantara (Skenario Demo)',
    industry: 'Mining',
    location: 'Kalimantan Timur',
    vehicles: 30,
    heavyEquipment: 20,
    personnel: 30,
    scale: 'Large (31–100 unit)',
    businessModel: 'Mining Contractor',
    gpsBrand: 'Vendor Lama – Model X100 (5 tahun)',
    platform: 'Platform monitoring vendor eksisting',
    installedDevices: 48,
    hwCondition: 'partial – sebagian bermasalah',
    connCondition: 'partial – ada area terbatas',
    maintContract: 'Expired',
    subCost: 3750000,
    maintCost: 1500000,
    techSupportExisting: 'Vendor OEM',
    platformAble: 'Sebagian – beberapa fitur kurang',
    notes:
      'Hasil diskusi awal: 12–15 unit sering offline (diyakini sebagian besar karena kelistrikan & antena). Area pit utara sering tanpa sinyal sehingga ritase tidak lengkap. Management ingin monitoring alat berat & personel lebih terintegrasi. Tidak ada spare part di site; MTTR 1–2 minggu. Semua informasi ini masih perlu diverifikasi melalui technical assessment.'
  });

  base.classifications = {
    companyName: 'client',
    industry: 'client',
    location: 'client',
    vehicles: 'verified',
    heavyEquipment: 'verified',
    personnel: 'verified',
    installedDevices: 'verified',
    hwCondition: 'unverified',
    connCondition: 'unverified',
    subCost: 'verified',
    maintCost: 'unverified',
    gpsBrand: 'client',
    platform: 'client',
    maintContract: 'client',
    platformAble: 'unverified',
    notes: 'client'
  };

  base.challenges = [
    'frequentFailure',
    'gpsDelay',
    'blindspot',
    'missingHistory',
    'poorVisibility',
    'idleTime',
    'downtime',
    'manualReport',
    'personnelMon'
  ];

  const assessed: Array<[string, boolean, AssessmentItem['status'], AssessmentItem['prio']]> = [
    ['trackerFailure', true, 'investigating', 'high'],
    ['powerSupply', true, 'verified', 'medium'],
    ['antennaFailure', true, 'investigating', 'medium'],
    ['commModuleFailure', false, 'not', 'medium'],
    ['wiringDamage', true, 'verified', 'medium'],
    ['componentAvailability', true, 'verified', 'medium'],
    ['sparePartReq', true, 'verified', 'medium'],
    ['unstableCellular', true, 'not', 'medium'],
    ['blindspot', true, 'verified', 'high'],
    ['txDelay', true, 'investigating', 'medium'],
    ['dataLoss', false, 'not', 'high'],
    ['offlineSync', true, 'investigating', 'high'],
    ['inaccurateGPS', false, 'not', 'high'],
    ['incompleteHistory', true, 'verified', 'medium'],
    ['incorrectGeofence', false, 'not', 'medium'],
    ['tripValidation', true, 'investigating', 'high'],
    ['lackReports', true, 'verified', 'medium'],
    ['integrationProblems', false, 'not', 'low'],
    ['excessiveIdle', true, 'not', 'high'],
    ['heDowntime', true, 'not', 'high'],
    ['fuelInefficiency', true, 'not', 'high'],
    ['manualSupervision', true, 'not', 'medium'],
    ['poorUtilization', true, 'not', 'medium'],
    ['personnelVisibility', true, 'not', 'medium']
  ];
  assessed.forEach(([id, applies, status, prio]) => {
    base.assessment[id] = { applies, status, prio };
  });

  /* Policy: failed units are replaced, never repaired. Of 15 offline units,
     8 are dead/EOL (replacement) and 7 are electrical/antenna issues (installation fix). */
  /* 15 offline units across 30 vehicles + 20 heavy equipment; 8 dead/EOL units replaced,
     7 electrical/antenna issues fixed through installation work; 6 units in blindspot. */
  base.costs.damagedVehicle = 9;
  base.costs.damagedHeavy = 6;
  base.costs.replacedVehicle = 5;
  base.costs.replacedHeavy = 3;
  base.costs.blindspotVehicle = 4;
  base.costs.blindspotHeavy = 2;
  base.solution.selectedOption = 'B';

  /* Adopt option B's cost profile, exactly as the user would by selecting it. */
  COST_LINES.forEach((line) => {
    const prof = line.prof.B;
    base.costs['en_' + line.id] = !!prof?.[0];
    if (prof && prof.length > 1) base.costs[line.id] = num(prof[1]);
  });

  base.stateIsSample = true;
  return base;
}

/** Weights used to split legacy global damaged/replaced quantities across products. */
function legacyQuantityWeights(offer: OfferState, discovery: AppState['discovery']): LegacyQuantityWeights {
  const quantity = (segment: 'vehicle' | 'heavy' | 'person', key: 'vehicles' | 'heavyEquipment' | 'personnel') =>
    offer[segment].enabled ? offer[segment].qty ?? (Number(discovery[key]) || 0) : 0;
  const weights = {
    vehicle: quantity('vehicle', 'vehicles'),
    heavy: quantity('heavy', 'heavyEquipment'),
    person: quantity('person', 'personnel')
  };
  const total = weights.vehicle + weights.heavy + weights.person;
  if (total > 0) return weights;
  return {
    vehicle: Number(discovery.vehicles) || 0,
    heavy: Number(discovery.heavyEquipment) || 0,
    person: Number(discovery.personnel) || 0
  };
}

/** Fills gaps from older persisted/imported states without dropping user edits. */
export function ensureState(input: Partial<AppState>): AppState {
  const base = initialState;
  const rawCosts = { ...(input.costs ?? {}) } as Record<string, unknown>;
  const resolvedDiscovery = { ...base.discovery, ...(input.discovery ?? {}) };
  const resolvedOffer = normalizeOffer(input.offer);

  /* Legacy: the pre-policy model repaired units instead of replacing them. */
  if (rawCosts.replacedUnits == null && rawCosts.repairedUnits != null) {
    rawCosts.replacedUnits = rawCosts.repairedUnits;
    delete rawCosts.repairedUnits;
  }
  migrateLegacyCosts(rawCosts);
  migrateLegacyQuantities(rawCosts, legacyQuantityWeights(resolvedOffer, resolvedDiscovery));
  const rawToho = { ...(input.toho ?? {}) } as Record<string, unknown>;
  migrateLegacyToho(rawToho);

  const merged: AppState = {
    ...base,
    ...input,
    meta: { ...base.meta, ...(input.meta ?? {}) },
    discovery: resolvedDiscovery,
    offer: resolvedOffer,
    classifications: { ...(input.classifications ?? {}) },
    challenges: Array.isArray(input.challenges) ? input.challenges : [],
    assessment: { ...base.assessment, ...(input.assessment ?? {}) },
    costs: { ...base.costs, ...rawCosts } as CostState,
    roi: {
      ...base.roi,
      ...(input.roi ?? {}),
      b: { ...base.roi.b, ...(input.roi?.b ?? {}) },
      coverage: { ...base.roi.coverage, ...(input.roi?.coverage ?? {}) }
    },
    toho: { ...base.toho, ...rawToho } as TOHOState,
    sens: { ...base.sens, ...(input.sens ?? {}) },
    solution: { ...base.solution, ...(input.solution ?? {}) },
    narr: {
      client: { ...(input.narr?.client ?? {}) },
      investor: { ...(input.narr?.investor ?? {}) }
    },
    presOpts: { ...base.presOpts, ...(input.presOpts ?? {}) },
    stateIsSample: !!input.stateIsSample
  };

  BENEFIT_DEFS.forEach((def) => {
    const existing = merged.roi.b[def.id];
    const benefit: ROIBenefit = existing ?? {
      en: true,
      monetize: false,
      conf: def.conf,
      source: def.source,
      f: {}
    };
    const f = { ...benefit.f };
    def.fields.forEach((field) => {
      if (f[field.k] == null) f[field.k] = field.d;
    });
    merged.roi.b[def.id] = { ...benefit, monetize: !!benefit.monetize, f };
  });

  (['A', 'B', 'C'] as const).forEach((opt) => {
    const current = merged.roi.coverage[opt];
    if (!Array.isArray(current) || current.length !== BENEFIT_DEFS.length) {
      merged.roi.coverage[opt] = COVERAGE_DEF[opt].slice();
    }
  });

  COST_LINES.forEach((line) => {
    if (merged.costs[line.id] == null) merged.costs[line.id] = line.def;
    if (merged.costs['en_' + line.id] == null) merged.costs['en_' + line.id] = !!line.prof.B?.[0];
  });

  return merged;
}

interface StoreActions {
  currentModule: string;
  setModule: (module: string) => void;
  updateDiscovery: (field: string, value: unknown) => void;
  updateOffer: (segment: ProductSegment, patch: Partial<OfferItem>) => void;
  updateCosts: (field: string, value: unknown) => void;
  updateROI: (field: string, value: unknown) => void;
  updateTOHO: (field: string, value: unknown) => void;
  updateSens: (field: string, value: number) => void;
  updateAssessment: (id: string, patch: Partial<AssessmentItem>) => void;
  toggleChallenge: (id: string, checked: boolean) => void;
  setMode: (mode: 'learning' | 'presentation') => void;
  selectOption: (opt: 'A' | 'B' | 'C' | null) => void;
  resetAll: () => void;
  loadSample: () => void;
  setState: (s: Partial<AppState>) => void;
  setClassification: (field: string, cls: string) => void;
  updateNarrative: (tab: 'client' | 'investor', key: string, value: string) => void;
  setPresOpts: (opts: Partial<AppState['presOpts']>) => void;
  applySensCase: (values: Record<string, number>) => void;
  importJSON: (data: { state?: Partial<AppState> } | null | undefined) => boolean;
}

export const useStore = create<AppState & StoreActions>()(
  persist(
    (set, get) => ({
      ...initialState,
      currentModule: 'dashboard',

      setModule: (module) => set({ currentModule: module }),

      updateDiscovery: (field, value) =>
        set((state) => ({ discovery: patch(state.discovery, field, value) })),

      updateOffer: (segment, offerPatch) =>
        set((state) => ({
          offer: { ...state.offer, [segment]: { ...state.offer[segment], ...offerPatch } }
        })),

      updateCosts: (field, value) => set((state) => ({ costs: patch(state.costs, field, value) })),

      updateROI: (field, value) => set((state) => ({ roi: patch(state.roi, field, value) })),

      updateTOHO: (field, value) => set((state) => ({ toho: patch(state.toho, field, value) })),

      updateSens: (field, value) => set((state) => ({ sens: patch(state.sens, field, value) })),

      updateAssessment: (id, patch) =>
        set((state) => ({
          assessment: { ...state.assessment, [id]: { ...state.assessment[id], ...patch } }
        })),

      toggleChallenge: (id, checked) =>
        set((state) => ({
          challenges: checked
            ? state.challenges.includes(id)
              ? state.challenges
              : [...state.challenges, id]
            : state.challenges.filter((c) => c !== id)
        })),

      setMode: (mode) => set((state) => ({ meta: { ...state.meta, mode } })),

      selectOption: (opt) =>
        set((state) => {
          if (!opt) return { solution: { selectedOption: null } };
          const costs = { ...state.costs };
          COST_LINES.forEach((line) => {
            const prof = line.prof[opt];
            if (!prof) return;
            costs['en_' + line.id] = !!prof[0];
            if (prof.length > 1) costs[line.id] = num(prof[1]);
          });
          return { solution: { selectedOption: opt }, costs };
        }),

      setState: (s) => set(s),

      setClassification: (field, cls) =>
        set((state) => ({ classifications: { ...state.classifications, [field]: cls } })),

      updateNarrative: (tab, key, value) =>
        set((state) => ({ narr: { ...state.narr, [tab]: { ...state.narr[tab], [key]: value } } })),

      setPresOpts: (opts) => set((state) => ({ presOpts: { ...state.presOpts, ...opts } })),

      applySensCase: (values) => set((state) => ({ sens: { ...state.sens, ...values } })),

      resetAll: () => set({ ...structuredClone(initialState), currentModule: get().currentModule }),

      loadSample: () => set({ ...buildSampleState(), currentModule: get().currentModule }),

      importJSON: (data) => {
        if (!data?.state) return false;
        /* Preserve navigation so an import does not jump the user elsewhere. */
        set({ ...ensureState(data.state), stateIsSample: false, currentModule: get().currentModule });
        return true;
      }
    }),
    {
      name: 'toho-gps-simulator',
      storage: createJSONStorage(() => localStorage),
      version: 2,
      /* currentModule is deliberately not persisted: navigation should not be stale. */
      partialize: (state) => {
        const { currentModule, ...rest } = state as AppState & StoreActions;
        void currentModule;
        return rest;
      },
      /**
       * Without this, zustand discards any payload whose stored version differs and
       * logs a console error — losing a saved scenario. Shape normalisation happens
       * in ensureState (via merge), so migration only has to hand the payload over.
       */
      migrate: (persisted) => persisted as Partial<AppState>,
      merge: (persisted, current) => ({ ...current, ...ensureState((persisted ?? {}) as Partial<AppState>) })
    }
  )
);
