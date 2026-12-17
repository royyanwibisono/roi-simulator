import {
  BENEFIT_DEFS,
  CLS_WEIGHT,
  CONF_W,
  COST_LINES,
  COVERAGE_DEF,
  DISCOVERY_FIELDS,
  PERIODS,
  SCENARIOS,
  SENS_PARAMS
} from './constants.ts';
import type { BenefitDef, SolutionOption } from './constants';
import type { AppState, CostState } from '../types';

export type ScenarioKey = keyof typeof SCENARIOS;

/** Sensitivity overrides. Ratios are 1 = unchanged; `success` and `scenario` are special-cased. */
export type Overrides = Record<string, number | string>;

export interface ValidationWarning {
  t: 'err' | 'warn';
  m: string;
}

export function num(v: unknown): number {
  const n = parseFloat(String(v));
  return isFinite(n) ? n : 0;
}

export function clamp(n: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, n));
}

export function safeDiv(a: number, b: number): number {
  return b && isFinite(b) && b !== 0 ? a / b : 0;
}

function costQty(state: AppState, key: string): number {
  return Math.max(num((state.costs as unknown as Record<string, unknown>)[key]), 0);
}

export function counts(state: AppState) {
  const vehicle = num(state.discovery.vehicles);
  const heavy = num(state.discovery.heavyEquipment);
  const person = num(state.discovery.personnel);
  const unit = vehicle + heavy;
  const damagedHeavy = costQty(state, 'damagedHeavy');
  const damagedVehicle = costQty(state, 'damagedVehicle');
  const damagedPerson = costQty(state, 'damagedPerson');
  const replacedHeavy = costQty(state, 'replacedHeavy');
  const replacedVehicle = costQty(state, 'replacedVehicle');
  const replacedPerson = costQty(state, 'replacedPerson');
  const damaged = damagedHeavy + damagedVehicle + damagedPerson;
  const replaced = replacedHeavy + replacedVehicle + replacedPerson;
  return {
    vehicle,
    heavy,
    person,
    unit,
    offeredTotal: unit + person,
    damaged,
    damagedFleet: damagedHeavy + damagedVehicle,
    replaced,
    blindspot: costQty(state, 'blindspotVehicle') + costQty(state, 'blindspotHeavy'),
    replacedVeh: replacedVehicle,
    replacedHeavy,
    replacedPerson,
    /* Offline units that are not fully dead are recovered through installation work, not device repair. */
    installFix: Math.max(damagedHeavy - replacedHeavy, 0) + Math.max(damagedVehicle - replacedVehicle, 0),
    installFixVeh: Math.max(damagedVehicle - replacedVehicle, 0),
    installFixHeavy: Math.max(damagedHeavy - replacedHeavy, 0),
    blindspotVeh: costQty(state, 'blindspotVehicle'),
    blindspotHeavy: costQty(state, 'blindspotHeavy')
  };
}

/**
 * Quantities for the products actually being offered. A segment with `qty: null`
 * follows Discovery; an explicit number overrides it. Damage, replacement and
 * blindspot assumptions are entered per product and are ignored when that
 * product is not offered.
 */
export function offeredCounts(state: AppState) {
  const offer = state.offer;
  const resolveQty = (segment: 'heavy' | 'vehicle' | 'person', discovered: number): number => {
    const item = offer?.[segment];
    if (item && !item.enabled) return 0;
    return item?.qty == null ? discovered : Math.max(num(item.qty), 0);
  };
  const active = (segment: 'heavy' | 'vehicle' | 'person'): boolean => offer?.[segment]?.enabled ?? true;

  const vehicle = resolveQty('vehicle', num(state.discovery.vehicles));
  const heavy = resolveQty('heavy', num(state.discovery.heavyEquipment));
  const person = resolveQty('person', num(state.discovery.personnel));
  const unit = vehicle + heavy;
  const offeredTotal = unit + person;

  const damagedHeavy = active('heavy') ? costQty(state, 'damagedHeavy') : 0;
  const damagedVehicle = active('vehicle') ? costQty(state, 'damagedVehicle') : 0;
  const damagedPerson = active('person') ? costQty(state, 'damagedPerson') : 0;
  const replacedHeavy = active('heavy') ? costQty(state, 'replacedHeavy') : 0;
  const replacedVeh = active('vehicle') ? costQty(state, 'replacedVehicle') : 0;
  const replacedPerson = active('person') ? costQty(state, 'replacedPerson') : 0;
  const blindspotHeavy = active('heavy') ? costQty(state, 'blindspotHeavy') : 0;
  const blindspotVeh = active('vehicle') ? costQty(state, 'blindspotVehicle') : 0;

  const installFixHeavy = Math.max(damagedHeavy - replacedHeavy, 0);
  const installFixVeh = Math.max(damagedVehicle - replacedVeh, 0);

  /*
   * Hardware units the client actually buys: full-deployment hardware lines when
   * active (Option C), otherwise replacement hardware lines (Option A/B).
   */
  const purchased = (segment: 'heavy' | 'vehicle' | 'person', offered: number, replacedQty: number,
    fullLine: string, replacementLine: string): number => {
    if (!active(segment)) return 0;
    if (state.costs['en_' + fullLine]) return offered;
    if (state.costs['en_' + replacementLine]) return replacedQty;
    return 0;
  };
  const purchasedHeavy = purchased('heavy', heavy, replacedHeavy, 'trackerHeavy', 'trackerRepHeavy');
  const purchasedVeh = purchased('vehicle', vehicle, replacedVeh, 'trackerVeh', 'trackerRepVeh');
  const purchasedPerson = purchased('person', person, replacedPerson, 'trackerPerson', 'trackerRepPerson');

  return {
    vehicle,
    heavy,
    person,
    unit,
    offeredTotal,
    damaged: damagedHeavy + damagedVehicle + damagedPerson,
    replaced: replacedHeavy + replacedVeh + replacedPerson,
    replacedHeavy,
    replacedVeh,
    replacedPerson,
    installFix: installFixHeavy + installFixVeh,
    installFixHeavy,
    installFixVeh,
    blindspot: blindspotHeavy + blindspotVeh,
    blindspotHeavy,
    blindspotVeh,
    purchasedHeavy,
    purchasedVeh,
    purchasedPerson
  };
}

export type OfferedCounts = ReturnType<typeof offeredCounts>;

function costFactor(tag: string | null, O: Overrides): number {
  if (!tag || !O) return 1;
  return num(O[tag]) || 1;
}

function qtyFor(basis: string, c: OfferedCounts): number {
  if (basis === 'flat') return 1;
  return num((c as unknown as Record<string, number>)[basis]);
}

function isScopeActive(state: AppState, scope: (typeof COST_LINES)[number]['scope']): boolean {
  if (scope === 'shared') return true;
  return state.offer?.[scope]?.enabled ?? true;
}

export function calcCosts(state: AppState, O: Overrides = {}) {
  const c = offeredCounts(state);
  const lines = COST_LINES.map((l) => {
    const enabled = !!state.costs['en_' + l.id] && isScopeActive(state, l.scope);
    const val = num(state.costs[l.id]) * costFactor(l.tag, O);
    const qty = qtyFor(l.basis, c);
    return {
      id: l.id,
      g: l.g,
      l: l.l,
      basis: l.basis,
      freq: l.freq,
      tag: l.tag,
      scope: l.scope,
      enabled,
      val,
      qty,
      total: enabled ? val * qty : 0
    };
  });
  const oneTime = lines.reduce((a, l) => a + (l.freq === 'once' ? l.total : 0), 0);
  const monthly = lines.reduce((a, l) => a + (l.freq === 'monthly' ? l.total : 0), 0);
  const byGroup: Record<string, { once: number; monthly: number }> = {
    hardware: { once: 0, monthly: 0 },
    software: { once: 0, monthly: 0 },
    service: { once: 0, monthly: 0 }
  };
  lines.forEach((l) => {
    if (l.enabled && byGroup[l.g]) {
      if (l.freq === 'once') byGroup[l.g].once += l.total;
      else byGroup[l.g].monthly += l.total;
    }
  });
  return { lines, oneTime, monthly, byGroup };
}

export type CostResult = ReturnType<typeof calcCosts>;

export function costsMonthlyTotal(state: AppState): number {
  return calcCosts(state).monthly;
}

export interface PaymentSplit {
  /** Paid by the client upfront (month 0). */
  initial: number;
  /** True monthly payment, including any amortised one-time cost. */
  monthly: number;
  /** One-time portion amortised into monthly payments. */
  amortised: number;
}

/** Splits a cost result into upfront vs monthly according to the business model. */
export function splitPayments(cost: CostResult, model: CostState['businessModel'], months: number): PaymentSplit {
  let initial = cost.oneTime;
  let monthly = cost.monthly;
  if (model === 'opex') {
    monthly += cost.oneTime / months;
    initial = 0;
  } else if (model === 'hybrid') {
    /* Hardware paid upfront includes new units and replacement units (tag `repl`). */
    const hwOnce = cost.lines.reduce(
      (a, l) => a + (l.freq === 'once' && l.enabled && (l.tag === 'hw' || l.tag === 'repl') ? l.total : 0),
      0
    );
    initial = hwOnce;
    monthly += (cost.oneTime - hwOnce) / months;
  }
  return { initial, monthly, amortised: cost.oneTime - initial };
}

function benefitFields(state: AppState, id: string): Record<string, number | string> {
  return state.roi.b[id]?.f ?? {};
}

function benMonthly(b: BenefitDef, state: AppState, O: Overrides = {}): number {
  const f = benefitFields(state, b.id);
  const g = (k: string) => num(f[k]);
  switch (b.id) {
    case 'downtime':
      return g('hours') * g('cost') * (g('red') / 100) * num(O.dtRed ?? 1);
    case 'fuel':
      return g('spend') * (g('red') / 100) * num(O.fuelSave ?? 1);
    case 'idle':
      return g('hours') * g('cost') * (g('red') / 100) * num(O.idleRed ?? 1);
    case 'utilization':
      return g('rental') * (g('real') / 100);
    case 'reporting':
      return g('hours') * g('rate') * (g('red') / 100);
    case 'ritase':
      return g('rev') * (g('leak') / 100) * (g('rec') / 100);
    case 'supervision':
      return g('cost') * (g('red') / 100);
    case 'personSop':
      return g('tasks') * (g('missed') / 100) * g('value') * (g('rec') / 100);
    case 'visibility': {
      /* Non-financial: only monetised when the user opts in on a verified basis. */
      const st = state.roi.b[b.id];
      return st?.monetize ? g('baseline') * (g('imp') / 100) : 0;
    }
    default:
      return 0;
  }
}

function rampFactor(m: number, on: boolean): number {
  if (!on) return 1;
  if (m === 1) return 0.5;
  if (m === 2) return 0.75;
  return 1;
}

export interface CashFlowRow {
  m: number;
  benefit: number;
  cost: number;
  net: number;
  cum: number;
}

export interface BenefitRow {
  id: string;
  l: string;
  monthly: number;
  enabled: boolean;
  nonFin: boolean;
  monetize: boolean;
  cov: number;
  conf: string;
  source: string;
  /** False when the product required by this benefit is not offered. */
  eligible: boolean;
}

function isBenefitEligible(state: AppState, b: BenefitDef): boolean {
  if (!b.segments || b.segments.length === 0) return true;
  return b.segments.some((segment) => state.offer?.[segment]?.enabled ?? true);
}

export function calcROI(state: AppState, O: Overrides = {}) {
  const months = PERIODS.includes(num(state.roi.period)) ? num(state.roi.period) : 12;
  const cost = calcCosts(state, O);
  const model = state.costs.businessModel;
  const { initial, monthly } = splitPayments(cost, model, months);

  const scen = (
    typeof O.scenario === 'string' && O.scenario in SCENARIOS ? (O.scenario as ScenarioKey) : state.roi.scenario
  ) as ScenarioKey;
  const mult = SCENARIOS[scen]?.mult ?? 1;
  const success = clamp(num(O.success ?? 100), 0, 100) / 100;

  /* Coverage: options A/B cannot realise 100% of the theoretical benefit potential. */
  const opt: SolutionOption = state.solution.selectedOption || 'B';
  const covArr = state.roi.coverage[opt] || COVERAGE_DEF[opt] || [];
  const ben: BenefitRow[] = BENEFIT_DEFS.map((b, i) => {
    const st = state.roi.b[b.id];
    const eligible = isBenefitEligible(state, b);
    let m = 0;
    if (eligible && st?.en && (!b.nonFin || st.monetize)) m = benMonthly(b, state, O) * mult * success;
    const cov = clamp(num(covArr[i] ?? 100), 0, 100) / 100;
    m *= cov;
    return {
      id: b.id,
      l: b.l,
      monthly: m,
      enabled: !!st?.en,
      nonFin: !!b.nonFin,
      monetize: !!st?.monetize,
      cov,
      conf: st?.conf || 'medium',
      source: st?.source || '',
      eligible
    };
  });

  const benMonthlyTotal = ben.reduce((a, x) => a + x.monthly, 0);
  const ramp = !!state.roi.rampUp;
  const cash: CashFlowRow[] = [];
  let cum = -initial;
  let payback: number | null = null;
  let totalBenefit = 0;
  for (let m = 1; m <= months; m++) {
    const b = benMonthlyTotal * rampFactor(m, ramp);
    const net = b - monthly;
    cum += net;
    totalBenefit += b;
    if (payback === null && cum >= 0) payback = m;
    cash.push({ m, benefit: b, cost: monthly, net, cum });
  }

  const totalOpCost = monthly * months;
  const tco = initial + totalOpCost;
  const netBenefit = totalBenefit - tco;
  const roiPct = safeDiv(netBenefit, tco) * 100;
  const rate = num(state.roi.discountRate) / 100 / 12;
  let npv = -initial;
  cash.forEach((c) => {
    npv += c.net / Math.pow(1 + rate, c.m);
  });

  const benefitShare: Record<string, number> = {};
  ben.forEach((x) => {
    if (x.monthly > 0) benefitShare[x.id] = safeDiv(x.monthly, benMonthlyTotal);
  });

  return {
    months,
    model,
    initial,
    monthly,
    totalOpCost,
    tco,
    ben,
    benMonthlyTotal,
    totalBenefit,
    netBenefit,
    roiPct,
    payback,
    npv,
    cash,
    ramp,
    scenario: scen,
    opt,
    benefitShare,
    cost
  };
}

export type ROIResult = ReturnType<typeof calcROI>;

export function calcConfidence(state: AppState) {
  let filled = 0;
  let wsum = 0;
  let total = 0;

  DISCOVERY_FIELDS.forEach((sec) =>
    sec.fields.forEach((f) => {
      total++;
      const v = (state.discovery as unknown as Record<string, unknown>)[f.k];
      const ok = f.t === 'text' || f.t === 'select' ? String(v || '').length > 0 : num(v) > 0;
      if (ok) {
        filled++;
        wsum += CLS_WEIGHT[state.classifications[f.k]] ?? 0.6;
      }
    })
  );

  const completeness = total ? filled / total : 0;
  const clsAvg = filled ? wsum / filled : 0;

  const enabled = BENEFIT_DEFS.map((d) => state.roi.b[d.id]).filter((x) => x?.en);
  const benAvg = enabled.length
    ? enabled.reduce((a, x) => a + (CONF_W[x.conf] ?? 0.65), 0) / enabled.length
    : 0;

  const score = Math.round(100 * (0.45 * completeness + 0.35 * clsAvg + 0.2 * benAvg));

  return {
    score,
    completeness,
    filled,
    total,
    label: score >= 75 ? 'Tinggi' : score >= 50 ? 'Sedang' : 'Rendah',
    cls: score >= 75 ? 'conf-hi' : score >= 50 ? 'conf-md' : 'conf-lo'
  };
}

export type ConfidenceResult = ReturnType<typeof calcConfidence>;

function covAvg(state: AppState, opt: SolutionOption): number {
  const arr = state.roi.coverage[opt] || COVERAGE_DEF[opt] || [];
  const sum = BENEFIT_DEFS.reduce((a, _d, i) => a + clamp(num(arr[i] ?? 100), 0, 100), 0);
  return sum / Math.max(BENEFIT_DEFS.length, 1);
}

export interface SolutionScore {
  feas: number;
  risk: number;
  afford: number;
  lowOpex: number;
  value: number;
  feasLabel: string;
  riskLabel: string;
}

export type SolutionScores = Record<SolutionOption, SolutionScore>;

export function calcSolutionScores(state: AppState): SolutionScores {
  const c = counts(state);
  const cond = (state.discovery.hwCondition || '').split(' ')[0];
  const condFeas: Record<string, number> = { good: 90, partial: 75, poor: 45, unknown: 60 };
  const connPoor = (state.discovery.connCondition || '').startsWith('poor');
  const connPartial = (state.discovery.connCondition || '').startsWith('partial');
  const needPerson = state.challenges.includes('personMon');
  const damagedShare = c.unit ? clamp(c.damagedFleet / c.unit, 0, 1) * 100 : 0;

  const feas = {
    A: clamp(Math.round((condFeas[cond] ?? 60) - (damagedShare > 40 ? 20 : 0) - (connPartial ? 8 : 0) - (connPoor ? 18 : 0)), 5, 100),
    B: clamp(Math.round(82 - (damagedShare > 60 ? 12 : 0) - (connPoor ? 10 : 0)), 5, 100),
    C: clamp(Math.round(88 - (connPoor ? 12 : 0) - (connPartial ? 5 : 0)), 5, 100)
  };
  const risk = {
    A: clamp(Math.round(20 + (damagedShare > 40 ? 25 : 0) + (cond === 'poor' ? 15 : 0) + (needPerson ? 15 : 0)), 5, 100),
    B: clamp(Math.round(35 + (damagedShare > 60 ? 10 : 0) + (needPerson ? 8 : 0)), 5, 100),
    C: clamp(Math.round(52 + (connPoor ? 12 : 0) + (c.person > 0 ? 5 : 0)), 5, 100)
  };

  const snaps: Record<SolutionOption, OptionSnapshot> = {
    A: optionSnapshot(state, 'A'),
    B: optionSnapshot(state, 'B'),
    C: optionSnapshot(state, 'C')
  };

  const potential = calcROI(state).benMonthlyTotal;
  const value = {
    A: (potential * covAvg(state, 'A')) / 100,
    B: (potential * covAvg(state, 'B')) / 100,
    C: (potential * covAvg(state, 'C')) / 100
  };

  const norm = (v: Record<SolutionOption, number>, invert = false): Record<SolutionOption, number> => {
    const keys = Object.keys(v) as SolutionOption[];
    const mn = Math.min(...keys.map((k) => v[k]));
    const mx = Math.max(...keys.map((k) => v[k]));
    const out = {} as Record<SolutionOption, number>;
    keys.forEach((k) => {
      const t = mx - mn > 0 ? (v[k] - mn) / (mx - mn) : 0.5;
      out[k] = Math.round((invert ? 1 - t : t) * 70 + 30);
    });
    return out;
  };

  const afford = norm(
    {
      A: snaps.A.oneTime + snaps.A.monthly * 12,
      B: snaps.B.oneTime + snaps.B.monthly * 12,
      C: snaps.C.oneTime + snaps.C.monthly * 12
    },
    true
  );
  const lowOpex = norm({ A: snaps.A.monthly, B: snaps.B.monthly, C: snaps.C.monthly }, true);
  const valueScore = norm(value);

  const out = {} as SolutionScores;
  (['A', 'B', 'C'] as const).forEach((k) => {
    out[k] = {
      feas: feas[k],
      risk: risk[k],
      afford: afford[k],
      lowOpex: lowOpex[k],
      value: valueScore[k],
      feasLabel: feas[k] >= 75 ? 'Tinggi' : feas[k] >= 55 ? 'Sedang' : 'Rendah',
      riskLabel: risk[k] < 30 ? 'Low' : risk[k] < 50 ? 'Medium' : 'High'
    };
  });
  return out;
}

export function roiScenarioList(state: AppState) {
  return (Object.keys(SCENARIOS) as ScenarioKey[]).map((k) => ({
    k,
    label: SCENARIOS[k].label,
    roiPct: calcROI(state, { scenario: k }).roiPct
  }));
}

export interface TOHOSegment {
  id: 'vehicle' | 'heavy' | 'person';
  l: string;
  units: number;
  recurring: number;
  varCost: number;
  gp: number;
  oneTime: number;
  hwCogs: number;
}

export interface TOHORow {
  m: number;
  customers: number;
  newC: number;
  mrr: number;
  oneTime: number;
  revenue: number;
  cogs: number;
  gp: number;
  gm: number;
  op: number;
  cumProfit: number;
}

export function calcTOHO(state: AppState, O: Overrides = {}) {
  const t = state.toho;
  const cust = Math.max(num(t.customers), 0);
  const veh = Math.max(num(t.vehiclePerCustomer), 0);
  const heavy = Math.max(num(t.heavyPerCustomer), 0);
  const pers = Math.max(num(t.personsPerCustomer), 0);
  const fleet = veh + heavy;

  /* Per-product unit economics, then summed per customer. */
  const segments: TOHOSegment[] = ([
    {
      id: 'vehicle',
      l: 'GPS Kendaraan',
      units: veh,
      recurring: veh * (num(t.subVeh) + num(t.maintVeh)),
      varCost: veh * num(t.connCostVeh),
      oneTime: veh * (num(t.hwPriceVeh) + num(t.installRevVeh)),
      hwCogs: veh * num(t.hwCostVeh)
    },
    {
      id: 'heavy',
      l: 'GPS Alat Berat',
      units: heavy,
      recurring: heavy * (num(t.subHeavy) + num(t.maintHeavy)),
      varCost: heavy * num(t.connCostHeavy),
      oneTime: heavy * (num(t.hwPriceHeavy) + num(t.installRevHeavy)),
      hwCogs: heavy * num(t.hwCostHeavy)
    },
    {
      id: 'person',
      l: 'Wearable Personel',
      units: pers,
      recurring: pers * (num(t.subPerson) + num(t.maintPerson)),
      varCost: pers * num(t.connCostPerson),
      oneTime: pers * (num(t.hwPricePerson) + num(t.installRevPerson)),
      hwCogs: pers * num(t.hwCostPerson)
    }
  ] as Array<Omit<TOHOSegment, 'gp'>>).map((seg) => ({ ...seg, gp: seg.recurring - seg.varCost }));

  const otherRecurring = num(t.spareRev) + num(t.repairRev) + num(t.supportRev);
  const revPerCust = segments.reduce((a, seg) => a + seg.recurring, 0) + otherRecurring;
  const varCostPerCust = segments.reduce((a, seg) => a + seg.varCost, 0);
  const gpPerCust = revPerCust - varCostPerCust;
  const mrr = cust * revPerCust + num(t.customRev);

  const oneTimePerCust =
    segments.reduce((a, seg) => a + seg.oneTime, 0) + num(t.newMixIntegration);
  const hwCogsPerNewCust = segments.reduce((a, seg) => a + seg.hwCogs, 0);

  /* Sensitivity multipliers, applied to the snapshot and the projection alike.
     growth and churn arrive as percentages (100 = base). */
  const growthRate = (num(t.growth) / 100) * (num(O.growth ?? 100) / 100);
  const churnRate = (num(t.churn) / 100) * (num(O.churn ?? 100) / 100);
  const fixed =
    (num(t.serverCost) + num(t.supportCost) + num(t.opex) + num(t.salesMkt) + num(t.employees)) *
    (num(O.opCost ?? 100) / 100);
  const arr = mrr * 12;

  const newCust = cust * growthRate;
  const lostCust = cust * churnRate;
  const oneTimeRev = newCust * oneTimePerCust;
  const cogsMonth = cust * varCostPerCust + newCust * hwCogsPerNewCust;
  const totalRevMonth = mrr + oneTimeRev;
  const grossProfitMonth = totalRevMonth - cogsMonth;
  const gmRecurring = safeDiv(revPerCust - varCostPerCust, revPerCust) * 100;
  const gmTotal = safeDiv(grossProfitMonth, totalRevMonth) * 100;
  const opProfit = grossProfitMonth - fixed;
  const cac = safeDiv(num(t.salesMkt), newCust);
  const ltv = safeDiv(gpPerCust, Math.max(churnRate, 0.0001));
  const beCustomers = safeDiv(fixed, gpPerCust);

  const horizon = 36;
  const proj: TOHORow[] = [];
  let customers = cust;
  let cumProfit = 0;
  let investorPayback: number | null = null;
  for (let m = 1; m <= horizon; m++) {
    const newC = customers * growthRate;
    const lost = customers * churnRate;
    const oneTimeRevM = newC * oneTimePerCust;
    const mrrM = customers * revPerCust + num(t.customRev);
    const cogsM = customers * varCostPerCust + newC * hwCogsPerNewCust;
    const gpM = mrrM + oneTimeRevM - cogsM;
    const opM = gpM - fixed;
    cumProfit += opM;
    if (investorPayback === null && cumProfit >= num(t.investmentReq)) investorPayback = m;
    proj.push({
      m,
      customers,
      newC,
      mrr: mrrM,
      oneTime: oneTimeRevM,
      revenue: mrrM + oneTimeRevM,
      cogs: cogsM,
      gp: gpM,
      gm: gmTotal,
      op: opM,
      cumProfit
    });
    customers = Math.max(customers + newC - lost, 0);
  }

  return {
    cust,
    fleet,
    pers,
    segments,
    revPerCust,
    varCostPerCust,
    gpPerCust,
    mrr,
    arr,
    fixed,
    oneTimePerCust,
    hwCogsPerNewCust,
    newCust,
    lostCust,
    oneTimeRev,
    cogsMonth,
    totalRevMonth,
    grossProfitMonth,
    gmRecurring,
    gmTotal,
    opProfit,
    cac,
    ltv,
    beCustomers,
    proj,
    investorPayback,
    investmentReq: num(t.investmentReq)
  };
}

export type TOHOResult = ReturnType<typeof calcTOHO>;

const SENS_COST_PARAMS = ['hw', 'repl', 'spare', 'sub', 'maint', 'opCost', 'churn'];

/**
 * Builds an override set from a resolver of raw slider positions (100 = base case).
 *
 * The engines use two unit conventions and mixing them silently scales a factor by
 * 100x, so they are kept explicit here:
 *  - ratio keys (1 = base): costFactor in calcCosts, benefit factors in calcROI
 *  - percentage keys (100 = base): growth/churn/opCost in calcTOHO, success in calcROI
 */
function sensOverrides(position: (k: string) => number): Overrides {
  const ratio = (k: string) => position(k) / 100;
  const percent = (k: string) => position(k);
  return {
    hw: ratio('hw'),
    repl: ratio('repl'),
    spare: ratio('spare'),
    sub: ratio('sub'),
    maint: ratio('maint'),
    dtRed: ratio('dtRed'),
    fuelSave: ratio('fuelSave'),
    idleRed: ratio('idleRed'),
    growth: percent('growth'),
    churn: percent('churn'),
    opCost: percent('opCost'),
    success: percent('success')
  };
}

/** MRR at the end of the projection horizon — the figure that growth actually moves. */
function terminalMrr(result: ReturnType<typeof calcTOHO>): number {
  return result.proj[result.proj.length - 1]?.mrr ?? result.mrr;
}

export interface TornadoRow {
  id: string;
  l: string;
  /** Swing in client ROI (percentage points) across ±20% of this parameter. */
  dRoi: number;
  /** Swing in MRR at the end of the projection horizon. */
  dMrr: number;
  rUp: number;
  rDn: number;
  dir: 'cost' | 'benefit';
}

export function calcSensitivity(state: AppState) {
  const base = state.sens;
  const position = (k: string) => num(base[k]);

  const cur = sensOverrides(position);
  const roi = calcROI(state, cur);
  const toho = calcTOHO(state, cur);

  const torn: TornadoRow[] = SENS_PARAMS.map((p): TornadoRow => {
    const up = sensOverrides((k) => position(k) * (k === p.id ? 1.2 : 1));
    const dn = sensOverrides((k) => position(k) * (k === p.id ? 0.8 : 1));
    const rUp = calcROI(state, up).roiPct;
    const rDn = calcROI(state, dn).roiPct;
    const mUp = terminalMrr(calcTOHO(state, up));
    const mDn = terminalMrr(calcTOHO(state, dn));
    return {
      id: p.id,
      l: p.l,
      dRoi: Math.abs(rUp - rDn),
      dMrr: Math.abs(mUp - mDn),
      rUp,
      rDn,
      dir: SENS_COST_PARAMS.includes(p.id) ? 'cost' : 'benefit'
    };
  }).sort((a, b) => b.dRoi - a.dRoi);

  return { roi, toho, torn, cur };
}

export type SensitivityResult = ReturnType<typeof calcSensitivity>;

export interface OptionSnapshot {
  oneTime: number;
  monthly: number;
  hwOnce: number;
  annual: number;
}

export function optionSnapshot(state: AppState, opt: SolutionOption): OptionSnapshot {
  const c = offeredCounts(state);
  let oneTime = 0;
  let monthly = 0;
  let hwOnce = 0;
  COST_LINES.forEach((l) => {
    const prof = l.prof[opt];
    if (!prof || !prof[0] || !isScopeActive(state, l.scope)) return;
    const val = prof.length > 1 ? num(prof[1]) : l.def;
    const total = val * qtyFor(l.basis, c);
    if (l.freq === 'once') {
      oneTime += total;
      if (l.tag === 'hw') hwOnce += total;
    } else {
      monthly += total;
    }
  });
  return { oneTime, monthly, hwOnce, annual: monthly * 12 };
}

export function calcRecommendation(state: AppState) {
  const c = counts(state);
  const total = c.unit || 1;
  const damageRate = clamp(c.damagedFleet / total, 0, 1);
  const cond = (state.discovery.hwCondition || '').split(' ')[0];
  const conn = state.discovery.connCondition || '';
  const connBad = conn.startsWith('partial') || conn.startsWith('poor');
  const needPerson = state.challenges.includes('personMon');
  const platformPoor = (state.discovery.platformAble || '').startsWith('Tidak');
  const platformPart = (state.discovery.platformAble || '').startsWith('Sebagian');
  const damagePct = (damageRate * 100).toFixed(0);

  let rec: SolutionOption = 'A';
  const reasons: string[] = [];

  if (!state.discovery.gpsBrand && num(state.discovery.installedDevices) <= 0) {
    rec = 'C';
    reasons.push(
      'Tidak ada infrastruktur eksisting yang teridentifikasi — deployment terintegrasi menjadi basis awal yang tepat.'
    );
  } else if (damageRate >= 0.5 || cond === 'poor' || platformPoor) {
    rec = 'C';
    reasons.push(
      `Damage rate ${damagePct}% ${platformPoor ? 'dan platform eksisting tidak lagi memadai ' : ''}— perbaikan per unit tidak lagi ekonomis terhadap TCO.`
    );
  } else if (damageRate >= 0.15 || connBad || needPerson || platformPart) {
    rec = 'B';
    reasons.push(
      `Damage rate ${damagePct}% berada di rentang upgrade selektif — mayoritas unit masih layak dipertahankan.`
    );
    if (connBad) {
      reasons.push('Kondisi konektivitas terbatas membutuhkan perangkat/upgrade tertentu (store & forward, modul komunikasi).');
    }
    if (needPerson) reasons.push('Kebutuhan person tracking belum terpenuhi platform eksisting.');
    if (platformPart) {
      reasons.push('Platform eksisting hanya memenuhi sebagian kebutuhan — integrasi selektif lebih ekonomis daripada replacement penuh.');
    }
  } else {
    rec = 'A';
    reasons.push(
      `Mayoritas perangkat sehat (damage rate ${damagePct}%) — optimasi & maintenance memberikan hasil terbaik dengan investasi paling kecil.`
    );
  }

  const roi = calcROI(state);
  const financialNote: 'neg' | 'long' | null =
    roi.roiPct < 0 ? 'neg' : roi.payback === null || roi.payback > 18 ? 'long' : null;

  return {
    rec,
    reasons,
    damageRate,
    financialNote,
    snap: {
      A: optionSnapshot(state, 'A'),
      B: optionSnapshot(state, 'B'),
      C: optionSnapshot(state, 'C')
    },
    roi,
    benBase: roi.benMonthlyTotal,
    feas: {
      A: clamp(1 - damageRate, 0.2, 1),
      B: clamp(0.5 + (1 - damageRate) * 0.4, 0.5, 0.95),
      C: 0.95
    },
    connBad,
    needPerson,
    platformPoor,
    platformPart,
    cond
  };
}

export type RecommendationResult = ReturnType<typeof calcRecommendation>;

/** Data-integrity checks surfaced on the dashboard before any client-facing output. */
export function validateAll(state: AppState): ValidationWarning[] {
  const warnings: ValidationWarning[] = [];
  const total = num(state.discovery.vehicles) + num(state.discovery.heavyEquipment);
  /* Fleet damage rate compares like with like; personnel wearable quantities are separate. */
  const damaged = costQty(state, 'damagedHeavy') + costQty(state, 'damagedVehicle');
  const replaced = costQty(state, 'replacedHeavy') + costQty(state, 'replacedVehicle');

  if (total <= 0) {
    warnings.push({
      t: 'err',
      m: 'Jumlah kendaraan + alat berat = 0. Isi Number of Vehicles / Heavy Equipment di Client Discovery.'
    });
  }
  if (num(state.discovery.installedDevices) <= 0) {
    warnings.push({ t: 'warn', m: 'Number of Installed Devices = 0 — kondisi infrastruktur eksisting belum diketahui.' });
  }
  if (damaged > total && total > 0) {
    warnings.push({ t: 'warn', m: `Jumlah unit rusak (${damaged}) melebihi total unit (${total}). Periksa asumsi.` });
  }
  if (replaced > damaged && damaged > 0) {
    warnings.push({
      t: 'warn',
      m: `Unit diganti baru (${replaced}) melebihi unit rusak (${damaged}). Periksa hasil assessment — kebijakan: unit rusak diganti, bukan diperbaiki.`
    });
  }

  const anyBenefit = BENEFIT_DEFS.some((b) => !b.nonFin && state.roi.b[b.id]?.en && benMonthly(b, state) > 0);
  if (!anyBenefit) {
    warnings.push({
      t: 'err',
      m: 'Tidak ada manfaat finansial yang aktif — ROI tidak dapat dihitung secara bermakna. Isi baseline manfaat atau aktifkan minimal satu kategori.'
    });
  }

  const discountRate = num(state.roi.discountRate);
  if (discountRate < 0 || discountRate > 50) {
    warnings.push({ t: 'warn', m: 'Discount rate di luar rentang wajar (0–50%).' });
  }

  if (!PERIODS.includes(num(state.roi.period))) {
    warnings.push({ t: 'err', m: `Periode simulasi harus ${PERIODS.join(' / ')} bulan.` });
  }

  if (costsMonthlyTotal(state) <= 0) {
    warnings.push({
      t: 'warn',
      m: 'Monthly recurring cost = 0 — pastikan subscription/maintenance memang tidak ada, bukan karena kelalaian input.'
    });
  }

  if (COST_LINES.some((l) => num(state.costs[l.id]) < 0)) {
    warnings.push({ t: 'err', m: 'Terdapat nilai biaya negatif pada Cost Estimation.' });
  }

  if (!warnings.some((w) => w.t === 'err') && calcROI(state).payback === null) {
    warnings.push({
      t: 'warn',
      m: `Payback period tidak tercapai dalam periode simulasi (${state.roi.period} bulan). Perpanjang periode atau kaji ulang asumsi manfaat/biaya.`
    });
  }

  return warnings;
}

/** Single recalculation pass shared by every module. */
export function recalcAll(state: AppState) {
  const reco = calcRecommendation(state);
  return {
    reco,
    roi: reco.roi,
    toho: calcTOHO(state),
    sens: calcSensitivity(state),
    scores: calcSolutionScores(state),
    confidence: calcConfidence(state),
    warnings: validateAll(state)
  };
}

export type Recalculated = ReturnType<typeof recalcAll>;
