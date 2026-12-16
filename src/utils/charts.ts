import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  RadialLinearScale,
  Tooltip
} from 'chart.js';
import type { ChartData } from 'chart.js';
import { PALETTE } from './constants';
import { fmtShort } from './formatters';
import type { ResolvedTheme } from './theme';

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  RadialLinearScale,
  Tooltip
);

ChartJS.defaults.font.family =
  "'Segoe UI Variable Text','Segoe UI',system-ui,-apple-system,Roboto,'Helvetica Neue',Arial,sans-serif";
ChartJS.defaults.font.size = 11;
ChartJS.defaults.color = '#44536B';

export interface ChartPalette {
  blue: string;
  gold: string;
  teal: string;
  /** Strong line / hardware colour that has to stay visible on the active surface. */
  navy: string;
  navyFill: string;
  pos: string;
  neg: string;
  multi: string[];
  options: Record<'A' | 'B' | 'C', string>;
}

interface ChartChrome {
  text: string;
  grid: string;
  tooltipBg: string;
  tooltipTitle: string;
  tooltipBody: string;
  tooltipBorder: string;
}

const CHROME: Record<ResolvedTheme, ChartChrome> = {
  light: {
    text: '#44536B',
    grid: 'rgba(21,34,56,.08)',
    tooltipBg: '#0B1526',
    tooltipTitle: '#FFFFFF',
    tooltipBody: '#E2E9F5',
    tooltipBorder: 'rgba(255,255,255,.12)'
  },
  dark: {
    text: '#B4C2D8',
    grid: 'rgba(180,194,216,.14)',
    tooltipBg: '#1B2B47',
    tooltipTitle: '#F2F6FC',
    tooltipBody: '#DCE5F3',
    tooltipBorder: 'rgba(180,194,216,.28)'
  }
};

const PALETTES: Record<ResolvedTheme, ChartPalette> = {
  light: {
    blue: '#2E6BE6',
    gold: '#C9A227',
    teal: '#0E8F9C',
    navy: '#16294B',
    navyFill: 'rgba(22,41,75,.12)',
    pos: 'rgba(24,138,94,.55)',
    neg: 'rgba(196,66,63,.55)',
    multi: PALETTE,
    options: { A: '#2E6BE6', B: '#C9A227', C: '#0E8F9C' }
  },
  dark: {
    blue: '#5B8DF0',
    gold: '#D9B33C',
    teal: '#2FB3BF',
    navy: '#A9BEE0',
    navyFill: 'rgba(169,190,224,.16)',
    pos: 'rgba(61,174,128,.7)',
    neg: 'rgba(224,112,109,.7)',
    multi: ['#A9BEE0', '#5B8DF0', '#8FB4FF', '#D9B33C', '#EBD183', '#2FB3BF', '#9B82CE', '#3DAE80', '#E0706D', '#9AA9C2'],
    options: { A: '#5B8DF0', B: '#D9B33C', C: '#2FB3BF' }
  }
};

export function chartPalette(theme: ResolvedTheme): ChartPalette {
  return PALETTES[theme];
}

/** Updates Chart.js global defaults so grids, ticks, legends and tooltips follow the theme. */
export function applyChartTheme(theme: ResolvedTheme): void {
  const chrome = CHROME[theme];
  ChartJS.defaults.color = chrome.text;
  ChartJS.defaults.borderColor = chrome.grid;
  ChartJS.defaults.plugins.tooltip.backgroundColor = chrome.tooltipBg;
  ChartJS.defaults.plugins.tooltip.titleColor = chrome.tooltipTitle;
  ChartJS.defaults.plugins.tooltip.bodyColor = chrome.tooltipBody;
  ChartJS.defaults.plugins.tooltip.borderColor = chrome.tooltipBorder;
}

/**
 * Combo charts (bars + cumulative line) must be typed over the union of the
 * series types, which is why they are rendered with the generic <Chart>.
 */
export type BarLineData = ChartData<'bar' | 'line', number[], string>;

/** Shared axis formatting so every chart speaks rupiah consistently. */
export const moneyAxis = {
  ticks: { callback: (value: string | number) => fmtShort(Number(value)) }
};

export const percentAxis = {
  ticks: { callback: (value: string | number) => `${value}%` }
};

export const compactLegend = {
  legend: {
    position: 'bottom' as const,
    labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true, padding: 12 }
  }
};

export { PALETTE };
