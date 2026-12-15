/**
 * One-off generator: extracts the data layer from the reference prototype
 * (docs/z.ai.roi.html) and emits src/utils/constants.ts.
 * Removed after use.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const HTML = fs.readFileSync(path.join(ROOT, 'docs', 'z.ai.roi.html'), 'utf8');

const s = HTML.lastIndexOf('<script>');
const e = HTML.lastIndexOf('</script>');
const js = HTML.slice(s + '<script>'.length, e);

function findDecl(name) {
  const marker = 'const ' + name + ' = ';
  let idx = js.indexOf(marker);
  if (idx < 0) throw new Error('not found: ' + name);
  let i = js.indexOf('=', idx) + 1;
  let depth = 0;
  let out = '';
  while (i < js.length) {
    const ch = js[i];
    if (ch === "'" || ch === '"' || ch === '`') {
      const q = ch;
      out += ch;
      i++;
      while (i < js.length) {
        if (js[i] === '\\') { out += js[i] + js[i + 1]; i += 2; continue; }
        out += js[i];
        if (js[i] === q) { i++; break; }
        i++;
      }
      continue;
    }
    if (ch === '/' && js[i + 1] === '/') {
      const nl = js.indexOf('\n', i);
      out += js.slice(i, nl);
      i = nl;
      continue;
    }
    if (ch === '/' && js[i + 1] === '*') {
      const end = js.indexOf('*/', i);
      out += js.slice(i, end + 2);
      i = end + 2;
      continue;
    }
    if (ch === '{' || ch === '[' || ch === '(') depth++;
    else if (ch === '}' || ch === ']' || ch === ')') depth--;
    if (ch === ';' && depth === 0) break;
    out += ch;
    i++;
  }
  return out.trim();
}

const TARGETS = [
  ['PALETTE', null],
  ['SCEN', 'SCENARIOS'],
  ['PERIODS', null],
  ['CLS_OPTS', null],
  ['CLS_CHIP', 'Record<string, string>'],
  ['DAMAGE_RATE', 'Record<string, number>'],
  ['DISCOVERY_FIELDS', 'DiscoverySection[]'],
  ['CHALLENGES', 'Challenge[]'],
  ['PROBLEMS', 'Problem[]'],
  ['PROB_CATS', 'ProblemCategory[]'],
  ['STATUS_OPTS', null],
  ['COST_LINES', 'CostLine[]'],
  ['COST_GROUP_LABEL', 'Record<string, string>'],
  ['SOLUTIONS', 'Solution[]'],
  ['BENEFIT_DEFS', 'BenefitDef[]'],
  ['COVERAGE_DEF', 'Record<string, number[]>'],
  ['TOHO_FIELDS', 'TohoSection[]'],
  ['SENS_PARAMS', 'SensitivityParam[]'],
  ['SENS_CASES', 'Record<string, { l: string; v: Record<string, number> }>'],
  ['LEARNING', 'Record<string, LearningSection[]>'],
  ['GLOSSARY', 'Array<[string, string]>'],
  ['LEARNING_LENSES', 'string[]']
];

const chunks = TARGETS.map(([name, type]) => {
  const body = findDecl(name);
  const exportName = type === 'SCENARIOS' ? 'SCENARIOS' : name;
  const annot = type && type !== 'SCENARIOS' ? ': ' + type : '';
  return `export const ${exportName}${annot} = ${body};`;
});

const header = `/**
 * Domain data and reference content for the TOHO GPS ROI simulator.
 * Ported 1:1 from the approved prototype (docs/z.ai.roi.html) so the
 * prototype remains a readable specification of this data.
 */

/* ---------- Enums & literal unions ---------- */
export type ProblemCategoryId = 'hardware' | 'connectivity' | 'software' | 'operations';
export type Priority = 'high' | 'medium' | 'low';
export type AssessmentStatus = 'not' | 'investigating' | 'verified' | 'resolved';
export type Confidence = 'high' | 'medium' | 'low';
export type CostGroup = 'hardware' | 'software' | 'service';
export type CostFrequency = 'once' | 'monthly';
export type SolutionOption = 'A' | 'B' | 'C';

export interface Problem {
  id: string;
  cat: ProblemCategoryId;
  name: string;
  desc: string;
  sym: string[];
  causes: string[];
  verify: string;
  opImpact: string;
  finImpact: string;
  prio: Priority;
  action: string;
}

export interface ProblemCategory {
  id: ProblemCategoryId;
  l: string;
  icon: string;
}

export interface Challenge {
  id: string;
  l: string;
}

export interface CostLine {
  id: string;
  g: CostGroup;
  l: string;
  basis: string;
  freq: CostFrequency;
  def: number;
  tag: string | null;
  /** Per option: [enabled, override price?] */
  prof: Record<string, number[]>;
}

export interface Solution {
  id: SolutionOption;
  name: string;
  tagline: string;
  scope: string[];
  valueMult: number;
  risk: 'low' | 'medium' | 'high';
  riskL: string;
  when: string;
}

export interface BenefitField {
  k: string;
  l: string;
  t: 'money' | 'num' | 'pct' | 'area';
  d: number | string;
}

export interface BenefitDef {
  id: string;
  l: string;
  formula: string;
  fields: BenefitField[];
  conv: string;
  source: string;
  conf: Confidence;
  nonFin?: boolean;
}

export interface DiscoveryField {
  k: string;
  l: string;
  t: 'text' | 'num' | 'select' | 'area';
  ph?: string;
  opts?: string[];
  min?: number;
  money?: boolean;
  cls: string;
}

export interface DiscoverySection {
  sec: string;
  fields: DiscoveryField[];
}

export interface TohoField {
  k: string;
  l: string;
  t: 'money' | 'num' | 'pct';
  d: number;
  internal?: boolean;
}

export interface TohoSection {
  sec: string;
  fields: TohoField[];
}

export interface SensitivityParam {
  id: string;
  l: string;
  min: number;
  max: number;
  d: number;
}

export interface LearningSection {
  h: string;
  p: string;
}

/* ---------- Weights used by the data confidence score ---------- */
export const CLS_WEIGHT: Record<string, number> = { verified: 1, client: 0.75, assumption: 0.6, unverified: 0.45 };
export const CONF_W: Record<string, number> = { high: 1, medium: 0.65, low: 0.35 };

`;

const out = header + chunks.join('\n\n') + '\n';
fs.writeFileSync(path.join(ROOT, 'src', 'utils', 'constants.ts'), out, 'utf8');
console.log('written lines:', out.split('\n').length);
