import { COST_LINES, BENEFIT_DEFS, COVERAGE_DEF, SCENARIOS, SOLUTIONS, SENS_PARAMS, PROBLEMS, CHALLENGES, DAMAGE_RATE, DISCOVERY_FIELDS, CLS_WEIGHT, CONF_W } from './constants';
import type { AppState } from '../types';

export type ScenarioKey = 'conservative' | 'realistic' | 'optimistic';

export function num(v: any): number {
  const n = parseFloat(v);
  return isFinite(n) ? n : 0;
}

export function clamp(n: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, n));
}

export function safeDiv(a: number, b: number): number {
  return (b && isFinite(b) && b !== 0) ? a / b : 0;
}

export function counts(state: AppState) {
  const vehicle = num(state.discovery.vehicles);
  const heavy = num(state.discovery.heavyEquipment);
  const person = num(state.discovery.personnel);
  const unit = vehicle + heavy;
  const rep = num(state.costs.replacedUnits);
  const repVeh = unit > 0 ? Math.round(rep * vehicle / unit) : 0;
  return {
    vehicle, heavy, person, unit,
    damaged: num(state.costs.damagedUnits),
    replaced: rep,
    blindspot: num(state.costs.blindspotUnits),
    replacedVeh: repVeh,
    replacedHeavy: Math.max(rep - repVeh, 0),
    installFix: Math.max(num(state.costs.damagedUnits) - rep, 0)
  };
}

function costFactor(tag: string | null, O: Record<string, number>): number {
  if (!tag || !O) return 1;
  return num(O[tag] || 1);
}

function qtyFor(basis: string, c: ReturnType<typeof counts>): number {
  if (basis === 'flat') return 1;
  return num((c as any)[basis] || 0);
}

export function calcCosts(state: AppState, O: Record<string, number> = {}) {
  const c = counts(state);
  const lines = COST_LINES.map(l => {
    const enabled = !!state.costs['en_' + l.id];
    const val = num(state.costs[l.id]) * costFactor(l.tag, O);
    const qty = qtyFor(l.basis, c);
    return {
      id: l.id, g: l.g, l: l.l, basis: l.basis,
      freq: l.freq, tag: l.tag, enabled, val, qty,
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
  lines.forEach(l => {
    if (l.enabled && byGroup[l.g]) {
      if (l.freq === 'once') byGroup[l.g].once += l.total;
      else byGroup[l.g].monthly += l.total;
    }
  });
  return { lines, oneTime, monthly, byGroup };
}

function benMonthly(b: typeof BENEFIT_DEFS[number], state: AppState, O: Record<string, number> = {}): number {
  const f = state.roi.b[b.id]?.f || {};
  const g = (k: string) => num(f[k]);
  let v = 0;
  switch (b.id) {
    case 'downtime': v = g('hours') * g('cost') * (g('red') / 100) * (num(O.dtRed ?? 100) / 100); break;
    case 'fuel': v = g('spend') * (g('red') / 100) * (num(O.fuelSave ?? 100) / 100); break;
    case 'idle': v = g('hours') * g('cost') * (g('red') / 100) * (num(O.idleRed ?? 100) / 100); break;
    case 'utilization': v = g('rental') * (g('real') / 100); break;
    case 'reporting': v = g('hours') * g('rate') * (g('red') / 100); break;
    case 'ritase': v = g('rev') * (g('leak') / 100) * (g('rec') / 100); break;
    case 'supervision': v = g('cost') * (g('red') / 100); break;
    case 'visibility': {
      const st = state.roi.b[b.id];
      v = (st && st.monetize) ? (g('baseline') * (g('imp') / 100)) : 0;
      break;
    }
  }
  return v;
}

function rampFactor(m: number, on: boolean): number {
  return on ? (m === 1 ? 0.5 : m === 2 ? 0.75 : 1) : 1;
}

export function calcROI(state: AppState, O: Record<string, number> = {}) {
  const months = [6, 12, 24, 36].includes(num(state.roi.period)) ? num(state.roi.period) : 12;
  const cost = calcCosts(state, O);
  const model = state.costs.businessModel;
  let initial = cost.oneTime;
  let monthly = cost.monthly;
  if (model === 'opex') { monthly += cost.oneTime / months; initial = 0; }
  else if (model === 'hybrid') {
    const hwOnce = cost.lines.reduce((a, l) => a + (l.freq === 'once' && l.enabled && l.tag === 'hw' ? l.total : 0), 0);
    initial = hwOnce;
    monthly += (cost.oneTime - hwOnce) / months;
  }
  const scen = (typeof O.scenario === 'string' && O.scenario in SCENARIOS
    ? O.scenario as ScenarioKey
    : state.roi.scenario);
  const mult = SCENARIOS[scen]?.mult ?? 1;
  const success = clamp(num(O.success ?? 100), 0, 100) / 100;
  const opt = state.solution.selectedOption || 'B';
  const covArr = state.roi.coverage[opt] || COVERAGE_DEF[opt] || [];
  const ben = BENEFIT_DEFS.map((b, i) => {
    const st = state.roi.b[b.id];
    let m = 0;
    if (st?.en && (!b.nonFin || st.monetize)) m = benMonthly(b, state, O) * mult * success;
    const cov = clamp(num(covArr[i] ?? 100), 0, 100) / 100;
    m = m * cov;
    return {
      id: b.id, l: b.l, monthly: m, enabled: !!st?.en,
      nonFin: !!b.nonFin, monetize: !!st?.monetize, cov,
      conf: st?.conf || 'medium', source: st?.source || ''
    };
  });
  const benMonthlyTotal = ben.reduce((a, x) => a + x.monthly, 0);
  const ramp = !!state.roi.rampUp;
  const cash: { m: number; benefit: number; cost: number; net: number; cum: number }[] = [];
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
  const r = num(state.roi.discountRate) / 100 / 12;
  let npv = -initial;
  cash.forEach(c => { npv += c.net / Math.pow(1 + r, c.m); });
  const benefitShare: Record<string, number> = {};
  // FIX 2: Prevent NaN if benMonthlyTotal is 0
  ben.forEach(x => { if (x.monthly > 0) benefitShare[x.id] = safeDiv(x.monthly, benMonthlyTotal); });
  return { months, model, initial, monthly, totalOpCost, tco, ben, benMonthlyTotal, totalBenefit, netBenefit, roiPct, payback, npv, cash, ramp, scenario: scen, opt, benefitShare, cost };
}

export interface TOHOResult {
  cust: number; fleet: number; pers: number;
  revPerCust: number; varCostPerCust: number; gpPerCust: number;
  mrr: number; arr: number; fixed: number;
  oneTimePerCust: number; hwCogsPerNewCust: number;
  newCust: number; lostCust: number; oneTimeRev: number;
  cogsMonth: number; totalRevMonth: number; grossProfitMonth: number;
  gmRecurring: number; gmTotal: number; opProfit: number;
  cac: number; ltv: number; beCustomers: number;
  proj: Array<{
    m: number; customers: number; newC: number;
    mrr: number; oneTime: number; revenue: number;
    cogs: number; gp: number; gm: number; op: number; cumProfit: number;
  }>;
  investorPayback: number | null;
  investmentReq: number;
  oneTimeRevMonthPerCust: number;
}

export function calcTOHO(state: AppState, O: Record<string, number> = {}): TOHOResult {
  const t = state.toho;
  const cust = Math.max(num(t.customers), 0);
  const fleet = Math.max(num(t.fleetPerCustomer), 0);
  const pers = Math.max(num(t.personsPerCustomer), 0);
  const revPerCust = fleet * (num(t.subVehicle) + num(t.maintRev)) + pers * num(t.subPerson) + num(t.spareRev) + num(t.repairRev) + num(t.supportRev);
  const varCostPerCust = fleet * num(t.connCost);
  const gpPerCust = revPerCust - varCostPerCust;
  const mrr = cust * revPerCust + num(t.customRev);
  const fixed = num(t.serverCost) + num(t.supportCost) + num(t.opex) + num(t.salesMkt) + num(t.employees);
  const arr = mrr * 12;
  const oneTimePerCust = fleet * (num(t.hwPrice) + num(t.installRev)) + num(t.newMixIntegration);
  const hwCogsPerNewCust = fleet * num(t.hwCost);
  const newCust = cust * (num(t.growth) / 100);
  const lostCust = cust * (num(t.churn) / 100); // FIX 1a: Calculate lostCust
  const oneTimeRev = newCust * oneTimePerCust;
  const cogsMonth = cust * varCostPerCust + newCust * hwCogsPerNewCust;
  const totalRevMonth = mrr + oneTimeRev;
  const grossProfitMonth = totalRevMonth - cogsMonth;
  const gmRecurring = safeDiv(revPerCust - varCostPerCust, revPerCust) * 100;
  const gmTotal = safeDiv(grossProfitMonth, totalRevMonth) * 100;
  const opProfit = grossProfitMonth - fixed;
  const cac = safeDiv(num(t.salesMkt), newCust);
  const ltv = safeDiv(gpPerCust, Math.max(num(t.churn) / 100, 0.0001));
  const beCustomers = safeDiv(fixed, gpPerCust);

  // Projection
  const horizon = 36;
  const proj: any[] = [];
  let c = cust;
  let cumProfit = 0;
  let investorPayback: number | null = null;
  for (let m = 1; m <= horizon; m++) {
    const growth = (num(t.growth) / 100) * (num(O.growth ?? 100) / 100);
    const churn = (num(t.churn) / 100) * (num(O.churn ?? 100) / 100);
    const opCostF = num(O.opCost ?? 100) / 100;
    const newC = c * growth;
    const lost = c * churn;
    const oneTimeRevM = newC * oneTimePerCust;
    const mrrM = c * revPerCust + num(t.customRev);
    const cogsM = c * varCostPerCust + newC * hwCogsPerNewCust;
    const gpM = mrrM + oneTimeRevM - cogsM;
    const fixedM = fixed * opCostF;
    const opM = gpM - fixedM;
    cumProfit += opM;
    if (investorPayback === null && cumProfit >= num(t.investmentReq)) investorPayback = m;
    proj.push({ m, customers: c, newC, mrr: mrrM, oneTime: oneTimeRevM, revenue: mrrM + oneTimeRevM, cogs: cogsM, gp: gpM, gm: gmTotal, op: opM, cumProfit });
    c = c + newC - lost;
    if (c < 0) c = 0;
  }

  // FIX 1b: Add missing properties to return object
  return {
    cust, fleet, pers, revPerCust, varCostPerCust, gpPerCust, mrr, arr, fixed,
    oneTimePerCust, hwCogsPerNewCust, newCust, lostCust, oneTimeRev, cogsMonth,
    totalRevMonth, grossProfitMonth, gmRecurring, gmTotal, opProfit, cac, ltv,
    beCustomers, proj, investorPayback, investmentReq: num(t.investmentReq),
    oneTimeRevMonthPerCust: oneTimePerCust
  };
}

export interface SensitivityResult {
  roi: ReturnType<typeof calcROI>;
  toho: TOHOResult;
  torn: Array<{
    id: string; l: string; dRoi: number; dMrr: number;
    rUp: number; rDn: number; dir: 'cost' | 'benefit';
  }>;
  cur: Record<string, number>;
}

export function calcSensitivity(state: AppState): SensitivityResult {
  const base = state.sens;
  
  // f(k) returns the percentage value directly (e.g., 100, 120, 80)
  const mkO = (f: (k: string) => number) => ({
    hw: f('hw'), repl: f('repl'), spare: f('spare'), sub: f('sub'),
    maint: f('maint'), dtRed: f('dtRed'), fuelSave: f('fuelSave'),
    idleRed: f('idleRed'), growth: f('growth'), churn: f('churn'),
    opCost: f('opCost'), success: f('success')
  });
  
  // base[k] is already 100, 120, etc. No division needed here.
  const fid = (k: string) => num(base[k]);
  const cur = mkO(fid);
  
  const roi = calcROI(state, cur);
  const toho = calcTOHO(state, cur);

  const torn = SENS_PARAMS.map(p => {
    const up = mkO((k) => num(base[k]) * (k === p.id ? 1.2 : 1));
    const dn = mkO((k) => num(base[k]) * (k === p.id ? 0.8 : 1));
    const rUp = calcROI(state, up).roiPct;
    const rDn = calcROI(state, dn).roiPct;
    const mUp = calcTOHO(state, up).mrr;
    const mDn = calcTOHO(state, dn).mrr;
    const dRoi = Math.abs(rUp - rDn);
    const dMrr = Math.abs(mUp - mDn);
    
    // FIX 1: Use 'as const' and explicit cast to satisfy TypeScript literal union type
    const costIds = ['hw', 'repl', 'spare', 'sub', 'maint', 'opCost', 'churn'] as const;
    
    return {
      id: p.id, 
      l: p.l, 
      dRoi, 
      dMrr, 
      rUp, 
      rDn,
      dir: (costIds.includes(p.id as any) ? 'cost' : 'benefit') as 'cost' | 'benefit'
    };
  }).sort((a, b) => b.dRoi - a.dRoi);

  return { roi, toho, torn, cur };
}

function optionSnapshot(state: AppState, opt: 'A' | 'B' | 'C') {
  const c = counts(state);
  let oneTime = 0, monthly = 0, hwOnce = 0;
  COST_LINES.forEach(l => {
    const pr = l.prof[opt];
    if (!pr || !pr[0]) return;
    // FIX: Wrap pr[1] in num() to guarantee it is treated as a number
    const val = pr.length > 1 ? num(pr[1]) : l.def;
    const qty = qtyFor(l.basis, c);
    const t = val * qty;
    if (l.freq === 'once') {
      oneTime += t;
      if (l.tag === 'hw') hwOnce += t;
    } else {
      monthly += t;
    }
  });
  return { oneTime, monthly, hwOnce, annual: monthly * 12 };
}

export interface RecommendationResult {
  rec: 'A' | 'B' | 'C';
  reasons: string[];
  damageRate: number;
  financialNote: 'neg' | 'long' | null;
  snap: Record<'A' | 'B' | 'C', { oneTime: number; monthly: number; hwOnce: number; annual: number }>;
  roi: ReturnType<typeof calcROI>;
  benBase: number;
  feas: Record<'A' | 'B' | 'C', number>;
  connBad: boolean;
  needPerson: boolean;
  platformPoor: boolean;
  platformPart: boolean;
  cond: string;
}

export function calcRecommendation(state: AppState): RecommendationResult {
  const c = counts(state);
  const total = c.unit || 1;
  const damageRate = clamp(c.damaged / total, 0, 1);
  const cond = (state.discovery.hwCondition || '').split(' ')[0];
  const connBad = (state.discovery.connCondition || '').startsWith('partial') ||
                  (state.discovery.connCondition || '').startsWith('poor');
  const needPerson = state.challenges.includes('personnelMon');
  const platformPoor = (state.discovery.platformAble || '').startsWith('Tidak');
  const platformPart = (state.discovery.platformAble || '').startsWith('Sebagian');

  let rec: 'A' | 'B' | 'C' = 'A';
  const reasons: string[] = [];

  if (!state.discovery.gpsBrand && num(state.discovery.installedDevices) <= 0) {
    rec = 'C';
    reasons.push('Tidak ada infrastruktur eksisting — deployment terintegrasi menjadi basis awal yang tepat.');
  } else if (damageRate >= 0.5 || cond === 'poor' || platformPoor) {
    rec = 'C';
    reasons.push(`Damage rate ${(damageRate * 100).toFixed(0)}% ${platformPoor ? 'dan platform eksisting tidak lagi memadai ' : ''}— perbaikan per unit tidak lagi ekonomis terhadap TCO.`);
  } else if (damageRate >= 0.15 || connBad || needPerson || platformPart) {
    rec = 'B';
    reasons.push(`Damage rate ${(damageRate * 100).toFixed(0)}% berada di rentang upgrade selektif.`);
    if (connBad) reasons.push('Kondisi konektivitas terbatas membutuhkan perangkat/upgrade tertentu.');
    if (needPerson) reasons.push('Kebutuhan person tracking belum terpenuhi platform eksisting.');
    if (platformPart) reasons.push('Platform eksisting hanya memenuhi sebagian kebutuhan.');
  } else {
    rec = 'A';
    reasons.push(`Mayoritas perangkat sehat (damage rate ${(damageRate * 100).toFixed(0)}%) — optimasi & maintenance memberikan hasil terbaik.`);
  }

  const roi = calcROI(state);
  // FIX 3: Strict typing for financialNote
  let financialNote: 'neg' | 'long' | null = null;
  if (roi.roiPct < 0) financialNote = 'neg';
  else if (roi.payback == null || roi.payback > 18) financialNote = 'long';

  const snap = {
    A: optionSnapshot(state, 'A'),
    B: optionSnapshot(state, 'B'),
    C: optionSnapshot(state, 'C')
  };
  const benBase = roi.benMonthlyTotal;
  const feas = {
    A: clamp(1 - damageRate, 0.2, 1),
    B: clamp(0.5 + (1 - damageRate) * 0.4, 0.5, 0.95),
    C: 0.95
  };

  return {
    rec, reasons, damageRate, financialNote, snap, roi, benBase, feas,
    connBad, needPerson, platformPoor, platformPart, cond
  };
}

export function calcSolutionScores(state: AppState) {
  const c = counts(state);
  const cond = (state.discovery.hwCondition || '').split(' ')[0];
  const condFeas = ({ good: 90, partial: 75, poor: 45, unknown: 60 } as any)[cond] || 60;
  const connPoor = (state.discovery.connCondition || '').startsWith('poor');
  const connPartial = (state.discovery.connCondition || '').startsWith('partial');
  const needPerson = state.challenges.includes('personnelMon');
  const damagedShare = c.unit ? clamp(c.damaged / c.unit, 0, 1) * 100 : 0;

  const feas = {
    A: clamp(Math.round(condFeas - (damagedShare > 40 ? 20 : 0) - (connPartial ? 8 : 0) - (connPoor ? 18 : 0)), 5, 100),
    B: clamp(Math.round(82 - (damagedShare > 60 ? 12 : 0) - (connPoor ? 10 : 0)), 5, 100),
    C: clamp(Math.round(88 - (connPoor ? 12 : 0) - (connPartial ? 5 : 0)), 5, 100)
  };
  const risk = {
    A: clamp(Math.round(20 + (damagedShare > 40 ? 25 : 0) + (cond === 'poor' ? 15 : 0) + (needPerson ? 15 : 0)), 5, 100),
    B: clamp(Math.round(35 + (damagedShare > 60 ? 10 : 0) + (needPerson ? 8 : 0)), 5, 100),
    C: clamp(Math.round(52 + (connPoor ? 12 : 0) + (c.person > 0 ? 5 : 0)), 5, 100)
  };

  const snaps = {
    A: optionSnapshot(state, 'A'),
    B: optionSnapshot(state, 'B'),
    C: optionSnapshot(state, 'C')
  };

  const covAvg = (opt: 'A' | 'B' | 'C') => {
    const arr = state.roi.coverage[opt] || COVERAGE_DEF[opt] || [];
    const s = BENEFIT_DEFS.reduce((a, _, i) => a + clamp(num(arr[i] ?? 100), 0, 100), 0);
    return s / Math.max(BENEFIT_DEFS.length, 1);
  };

  const pot = calcROI(state).benMonthlyTotal;
  const value = {
    A: pot * covAvg('A') / 100,
    B: pot * covAvg('B') / 100,
    C: pot * covAvg('C') / 100
  };

  const norm = (v: Record<string, number>, inv = false) => {
    const ks = Object.keys(v);
    const mn = Math.min(...ks.map(k => v[k]));
    const mx = Math.max(...ks.map(k => v[k]));
    const o: Record<string, number> = {};
    ks.forEach(k => {
      const t = (mx - mn) > 0 ? (v[k] - mn) / (mx - mn) : 0.5;
      o[k] = Math.round((inv ? 1 - t : t) * 70 + 30);
    });
    return o;
  };

  const afford = norm({
    A: snaps.A.oneTime + snaps.A.monthly * 12,
    B: snaps.B.oneTime + snaps.B.monthly * 12,
    C: snaps.C.oneTime + snaps.C.monthly * 12
  }, true);
  const lowOpex = norm({ A: snaps.A.monthly, B: snaps.B.monthly, C: snaps.C.monthly }, true);
  const valN = norm(value);

  const out: Record<string, any> = {};
  (['A', 'B', 'C'] as const).forEach(k => {
    out[k] = {
      feas: feas[k], risk: risk[k], afford: afford[k], lowOpex: lowOpex[k], value: valN[k],
      feasLabel: feas[k] >= 75 ? 'Tinggi' : feas[k] >= 55 ? 'Sedang' : 'Rendah',
      riskLabel: risk[k] < 30 ? 'Low' : risk[k] < 50 ? 'Medium' : 'High'
    };
  });
  return out;
}

export function calcConfidence(state: AppState) {
  let filled = 0, wsum = 0, total = 0;
  
  DISCOVERY_FIELDS.forEach((sec: any) => sec.fields.forEach((f: any) => {
    total++;
    const v = (state.discovery as any)[f.k];
    const ok = (f.t === 'text' || f.t === 'select') 
      ? String(v || '').length > 0 
      : Number(v) > 0;
    if (ok) {
      filled++;
      const cls = state.classifications[f.k];
      wsum += (CLS_WEIGHT[cls] ?? 0.6);
    }
  }));
  
  const completeness = total ? filled / total : 0;
  const clsAvg = filled ? wsum / filled : 0;
  
  const en = BENEFIT_DEFS.map(d => state.roi.b[d.id]).filter(x => x && x.en);
  const benAvg = en.length 
    ? en.reduce((a, x) => a + (CONF_W[x.conf] ?? 0.65), 0) / en.length 
    : 0;
  
  const score = Math.round(100 * (0.45 * completeness + 0.35 * clsAvg + 0.20 * benAvg));
  
  return {
    score,
    completeness,
    filled,
    total,
    label: score >= 75 ? 'Tinggi' : score >= 50 ? 'Sedang' : 'Rendah',
    cls: score >= 75 ? 'conf-hi' : score >= 50 ? 'conf-md' : 'conf-lo'
  };
}