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
