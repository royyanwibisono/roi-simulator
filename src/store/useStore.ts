import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { AppState, AssessmentItem, ROIBenefit } from '../types';
import { DISCOVERY_FIELDS, PROBLEMS, COST_LINES, BENEFIT_DEFS, TOHO_FIELDS, SENS_PARAMS, COVERAGE_DEF } from '../utils/constants';

// TOHO_FIELDS not in constants yet - define locally
function buildBlankTOHO(): AppState['toho'] {
  const t: any = {};
  TOHO_FIELDS.forEach(sec => sec.fields.forEach(f => { t[f.k] = f.d; }));
  return t;
}

function buildBlankDiscovery(): AppState['discovery'] {
  const d: any = {};
  DISCOVERY_FIELDS.forEach(sec => sec.fields.forEach(f => {
    d[f.k] = f.t === 'num' ? 0 : (f.t === 'select' ? (f as any).opts[0] : '');
  }));
  return d;
}

function buildBlankAssessment(): Record<string, AssessmentItem> {
  const a: Record<string, AssessmentItem> = {};
  PROBLEMS.forEach(p => { a[p.id] = { applies: false, status: 'not', prio: p.prio }; });
  return a;
}

function buildBlankCosts(): AppState['costs'] {
  const c: any = { businessModel: 'hybrid', damagedUnits: 0, replacedUnits: 0, blindspotUnits: 0 };
  COST_LINES.forEach(line => {
    c[line.id] = line.def;
    c['en_' + line.id] = !!(line.prof.B && line.prof.B[0]);
  });
  return c;
}

function buildBlankROI(): AppState['roi'] {
  const b: Record<string, ROIBenefit> = {};
  BENEFIT_DEFS.forEach(bd => {
    const f: Record<string, number | string> = {};
    bd.fields.forEach(fl => { f[fl.k] = fl.d; });
    b[bd.id] = { en: true, monetize: false, conf: bd.conf, source: bd.source, f };
  });
  return {
    period: 12, scenario: 'realistic', discountRate: 12, rampUp: true,
    b, coverage: JSON.parse(JSON.stringify(COVERAGE_DEF))
  };
}

function buildBlankSens(): AppState['sens'] {
  const s: Record<string, number> = {};
  SENS_PARAMS.forEach(p => { s[p.id] = p.d; });
  return s;
}

const initialState: AppState = {
  meta: { created: new Date().toISOString(), mode: 'learning' },
  discovery: buildBlankDiscovery(),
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

function buildSampleState(): AppState {
  const base = JSON.parse(JSON.stringify(initialState)) as AppState;
  Object.assign(base.discovery, {
    companyName: 'PT Contoh Mining Nusantara (Skenario Demo)',
    industry: 'Mining',
    location: 'Kalimantan Timur',
    vehicles: 30, heavyEquipment: 20, personnel: 30,
    scale: 'Large (31–100 unit)', businessModel: 'Mining Contractor',
    gpsBrand: 'Vendor Lama – Model X100 (5 tahun)',
    platform: 'Platform monitoring vendor eksisting',
    installedDevices: 48,
    hwCondition: 'partial – sebagian bermasalah',
    connCondition: 'partial – ada area terbatas',
    maintContract: 'Expired',
    subCost: 3750000, maintCost: 1500000,
    techSupportExisting: 'Vendor OEM',
    platformAble: 'Sebagian – beberapa fitur kurang',
    notes: 'Hasil diskusi awal: 12–15 unit sering offline'
  });
  base.classifications = {
    companyName: 'client', industry: 'client', location: 'client',
    vehicles: 'verified', heavyEquipment: 'verified', personnel: 'verified',
    installedDevices: 'verified', hwCondition: 'unverified', connCondition: 'unverified',
    subCost: 'verified', maintCost: 'unverified'
  };
  base.challenges = ['frequentFailure', 'gpsDelay', 'blindspot', 'missingHistory', 'poorVisibility', 'idleTime', 'downtime', 'manualReport', 'personnelMon'];
  base.assessment = {
    ...base.assessment,
    trackerFailure: { applies: true, status: 'investigating', prio: 'high' },
    powerSupply: { applies: true, status: 'verified', prio: 'medium' },
    antennaFailure: { applies: true, status: 'investigating', prio: 'medium' },
    blindspot: { applies: true, status: 'verified', prio: 'high' },
    excessiveIdle: { applies: true, status: 'not', prio: 'high' },
    heDowntime: { applies: true, status: 'not', prio: 'high' },
    fuelInefficiency: { applies: true, status: 'not', prio: 'high' }
  };
  base.costs.damagedUnits = 15;
  base.costs.replacedUnits = 8;
  base.costs.blindspotUnits = 6;
  base.solution.selectedOption = 'B';
  base.stateIsSample = true;
  return base;
}

interface StoreActions {
  currentModule: string;
  setModule: (module: string) => void;
  updateDiscovery: (field: string, value: any) => void;
  updateCosts: (field: string, value: any) => void;
  updateROI: (field: string, value: any) => void;
  updateTOHO: (field: string, value: any) => void;
  updateSens: (field: string, value: any) => void;
  updateAssessment: (id: string, patch: Partial<AssessmentItem>) => void;
  setMode: (mode: 'learning' | 'presentation') => void;
  selectOption: (opt: 'A' | 'B' | 'C' | null) => void;
  resetAll: () => void;
  loadSample: () => void;
  setState: (s: Partial<AppState>) => void;
}

export const useStore = create<AppState & StoreActions>()(
  persist(
    (set, get) => ({
      ...initialState,
      currentModule: 'dashboard',

      setModule: (module) => set({ currentModule: module }),

      updateDiscovery: (field, value) => set((state) => ({
        discovery: { ...state.discovery, [field]: value }
      })),

      updateCosts: (field, value) => set((state) => ({
        costs: { ...state.costs, [field]: value }
      })),

      updateROI: (field, value) => set((state) => ({
        roi: { ...state.roi, [field]: value }
      })),

      updateTOHO: (field, value) => set((state) => ({
        toho: { ...state.toho, [field]: value }
      })),

      updateSens: (field, value) => set((state) => ({
        sens: { ...state.sens, [field]: value }
      })),

      updateAssessment: (id, patch) => set((state) => ({
        assessment: { ...state.assessment, [id]: { ...state.assessment[id], ...patch } }
      })),

      setMode: (mode) => set((state) => ({
        meta: { ...state.meta, mode }
      })),

      selectOption: (opt) => set((state) => {
        const newCosts = { ...state.costs };
        if (opt) {
          COST_LINES.forEach(l => {
            const pr = l.prof[opt];
            if (pr) {
              newCosts['en_' + l.id] = !!pr[0];
              if (pr.length > 1) newCosts[l.id] = pr[1];
            }
          });
        }
        return {
          solution: { selectedOption: opt },
          costs: newCosts
        };
      }),

      setState: (s) => set(s),

      resetAll: () => set({ ...initialState, stateIsSample: false }),

      loadSample: () => set(buildSampleState())
    }),
    {
      name: 'toho-gps-simulator',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => {
        // Exclude currentModule from persistence to avoid stale navigation
        const { currentModule, ...rest } = state as any;
        return rest;
      }
    }
  )
);