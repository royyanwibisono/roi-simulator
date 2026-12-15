import React, { useMemo, useState } from 'react';
import { useStore } from '../../store/useStore';
import { Card } from '../ui/Card';
import { KPI } from '../ui/KPI';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { BENEFIT_DEFS, SCENARIOS, PERIODS, COVERAGE_DEF } from '../../utils/constants';
import { fmtIDR, fmtShort, fmtPct } from '../../utils/formatters';
import { calcROI } from '../../utils/calculations';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, LineElement, PointElement, Tooltip, Legend,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, LineElement, PointElement, Tooltip, Legend);

export function ROI() {
  const state = useStore();
  const { updateROI } = useStore();
  const [covEditOpt, setCovEditOpt] = useState<'A' | 'B' | 'C'>(state.solution.selectedOption || 'B');
  const r = useMemo(() => calcROI(state), [state]);

  const cashData: any = {
    labels: r.cash.map((c) => `B${c.m}`),
    datasets: [
      {
        label: 'Net cash flow',
        data: r.cash.map((c) => c.net),
        backgroundColor: r.cash.map((c) => (c.net >= 0 ? 'rgba(24,138,94,.55)' : 'rgba(196,66,63,.55)')),
      },
      {
        label: 'Cumulative',
        data: r.cash.map((c) => c.cum),
        type: 'line',
        borderColor: '#C9A227',
        backgroundColor: '#C9A227',
        tension: 0.3,
        pointRadius: 2,
        borderWidth: 2,
        fill: false,
      },
    ],
  };

  const benIds = Object.keys(r.benefitShare);
  const benData = {
    labels: benIds.map((id) => BENEFIT_DEFS.find((b) => b.id === id)?.l || id),
    datasets: [{
      data: benIds.map((id) => Math.round(r.benefitShare[id] * 100)),
      backgroundColor: ['#188A5E', '#C9A227', '#2E86C1', '#7D3C98', '#CA6F1E', '#1ABC9C', '#E74C3C', '#5D6D7E'],
    }],
  };

  const scenData = {
    labels: Object.values(SCENARIOS).map((s) => s.label),
    datasets: [{
      label: 'ROI %',
      data: Object.keys(SCENARIOS).map((k) => Math.round(calcROI({ ...state, roi: { ...state.roi, scenario: k as any } } as any).roiPct)),
      backgroundColor: Object.keys(SCENARIOS).map((k) => {
        const roi = calcROI({ ...state, roi: { ...state.roi, scenario: k as any } } as any).roiPct;
        return roi >= 0 ? 'rgba(24,138,94,.6)' : 'rgba(196,66,63,.6)';
      }),
    }],
  };

  return (
    <div>
      <div className="mb-4 text-sm text-gray-600">
        Mengukur manfaat finansial bagi <b>KLIEN</b> — terpisah dari profit TOHO.
      </div>

            <Card title="Cakupan Manfaat per Opsi (Coverage)">
        <div className="mb-4">
          <label className="text-xs font-semibold text-gray-600">Opsi yang diedit cakupannya</label>
          <div className="flex gap-2 mt-1">
            {(['A', 'B', 'C'] as const).map(k => (
              <Button
                key={k}
                variant={covEditOpt === k ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setCovEditOpt(k)}
              >
                Opsi {k}
              </Button>
            ))}
          </div>
          <div className="text-xs text-gray-500 mt-2">
            Perhitungan ROI saat ini memakai cakupan <b>Opsi {state.solution.selectedOption || 'B'}</b> (opsi aktif di Solution Mapping).
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {BENEFIT_DEFS.map((b, i) => (
            <div key={b.id}>
              <label className="text-xs font-semibold text-gray-600">{b.l} (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-right"
                value={state.roi.coverage[covEditOpt]?.[i] ?? 100}
                onChange={(e) => {
                  const newCoverage = { ...state.roi.coverage };
                  newCoverage[covEditOpt] = [...(newCoverage[covEditOpt] || COVERAGE_DEF[covEditOpt])];
                  newCoverage[covEditOpt][i] = Number(e.target.value);
                  updateROI('coverage', newCoverage);
                }}
              />
            </div>
          ))}
        </div>
        <label className="flex items-center gap-2 mt-4 text-sm">
          <input
            type="checkbox"
            checked={state.roi.b.visibility?.monetize || false}
            onChange={(e) => updateROI('b', {
              ...state.roi.b,
              visibility: { ...state.roi.b.visibility, monetize: e.target.checked }
            })}
          />
          <span>Monetisasi "Improved Asset Visibility" — hanya bila ada dasar konversi terverifikasi</span>
        </label>
      </Card>

      <Card title="Parameter Simulasi">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-gray-600">Simulation Period</label>
            <div className="flex gap-2 mt-1">
              {PERIODS.map((p) => (
                <button
                  key={p}
                  className={`px-3 py-1.5 text-sm rounded-lg border ${
                    state.roi.period === p ? 'bg-white border-blue shadow' : 'bg-gray-100 border-gray-200'
                  }`}
                  onClick={() => updateROI('period', p)}
                >
                  {p} bln
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600">Scenario</label>
            <div className="flex gap-2 mt-1">
              {Object.entries(SCENARIOS).map(([k, v]) => (
                <button
                  key={k}
                  className={`px-3 py-1.5 text-sm rounded-lg border ${
                    state.roi.scenario === k ? 'bg-white border-blue shadow' : 'bg-gray-100 border-gray-200'
                  }`}
                  onClick={() => updateROI('scenario', k)}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
          <Input
            label="Discount Rate (%)"
            type="number"
            value={state.roi.discountRate}
            onChange={(e) => updateROI('discountRate', Number(e.target.value))}
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={state.roi.rampUp}
              onChange={(e) => updateROI('rampUp', e.target.checked)}
            />
            Terapkan ramp-up 3 bulan pertama (50%, 75%, 100%)
          </label>
        </div>
      </Card>

      <Card title="Business Benefit Calculation">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-800 text-white">
              <tr>
                <th className="p-2">Aktif</th>
                <th className="p-2 text-left">Manfaat</th>
                <th className="p-2 text-left">Baseline & Konversi</th>
                <th className="p-2 text-right">Per Bulan</th>
                <th className="p-2">Confidence</th>
              </tr>
            </thead>
            <tbody>
              {BENEFIT_DEFS.map((b) => {
                const st = state.roi.b[b.id];
                const row = r.ben.find((x) => x.id === b.id);
                return (
                  <tr key={b.id} className="border-b">
                    <td className="p-2 text-center">
                      <input
                        type="checkbox"
                        checked={st?.en || false}
                        onChange={(e) => updateROI('b', { ...state.roi.b, [b.id]: { ...st, en: e.target.checked } })}
                      />
                    </td>
                    <td className="p-2">
                      <b>{b.l}</b>
                      {b.nonFin && <div className="text-xs text-teal-700">Non-Financial</div>}
                      <div className="text-xs text-gray-500">{b.formula}</div>
                    </td>
                    <td className="p-2">
                      {b.fields.map((fl) => (
                        <div key={fl.k} className="mb-1">
                          <label className="text-xs text-gray-600">{fl.l}</label>
                          <input
                            type="number"
                            className="w-full px-2 py-1 border rounded text-sm text-right"
                            value={st?.f?.[fl.k] ?? fl.d}
                            onChange={(e) =>
                              updateROI('b', {
                                ...state.roi.b,
                                [b.id]: { ...st, f: { ...st?.f, [fl.k]: Number(e.target.value) } },
                              })
                            }
                          />
                        </div>
                      ))}
                    </td>
                    <td className="p-2 text-right font-bold">{row ? fmtIDR(row.monthly) : '—'}</td>
                    <td className="p-2">
                      <select
                        className="px-2 py-1 border rounded text-xs"
                        value={st?.conf || 'medium'}
                        onChange={(e) => updateROI('b', { ...state.roi.b, [b.id]: { ...st, conf: e.target.value as any } })}
                      >
                        <option value="high">HIGH</option>
                        <option value="medium">MEDIUM</option>
                        <option value="low">LOW</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-blue-50">
                <td colSpan={3} className="p-2 font-bold">Total manfaat monetisasi</td>
                <td className="p-2 text-right font-bold">{fmtIDR(r.benMonthlyTotal)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <KPI label="Initial Investment" value={fmtIDR(r.initial)} sub={r.model.toUpperCase()} />
        <KPI label="TCO" value={fmtIDR(r.tco)} sub={`${r.months} bulan`} accent="purple" />
        <KPI label="Total Benefit" value={fmtIDR(r.totalBenefit)} accent="teal" />
        <KPI label="Net Benefit" value={fmtIDR(r.netBenefit)} accent="green" />
        <KPI label="ROI" value={fmtPct(r.roiPct, 0)} accent={r.roiPct >= 0 ? 'green' : 'red'} />
        <KPI label="Payback" value={r.payback ? `${r.payback} bulan` : `≥ ${r.months} bln`} accent="gold" />
        <KPI label="NPV" value={fmtIDR(r.npv)} sub={`@ ${fmtPct(state.roi.discountRate, 0)}`} />
        <KPI label="Monthly Cost" value={fmtIDR(r.monthly)} />
      </div>

      <Card title="Cash Flow & Payback">
        <div className="h-64">
          <Bar
            data={cashData}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              scales: { y: { ticks: { callback: (v) => fmtShort(v as number) } } },
            }}
          />
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4">
        <Card title="Komposisi Manfaat">
          <div className="h-64">
            <Doughnut data={benData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </Card>
        <Card title="ROI per Skenario">
          <div className="h-64">
            <Bar
              data={scenData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: { y: { ticks: { callback: (v) => v + '%' } } },
              }}
            />
          </div>
        </Card>
      </div>

      {r.roiPct < 0 && (
        <div className="bg-red-100 border-l-4 border-red p-4 rounded-r-lg mt-4">
          <b>ROI negatif</b> — pertimbangkan: kurangi scope, validasi baseline, negosiasi subscription, atau mulai pilot project.
        </div>
      )}
      {!r.payback && r.roiPct >= 0 && (
        <div className="bg-amber-100 border-l-4 border-amber p-4 rounded-r-lg mt-4">
          <b>Payback tidak tercapai</b> dalam {r.months} bulan. Perpanjang periode atau turunkan scope.
        </div>
      )}
    </div>
  );
}