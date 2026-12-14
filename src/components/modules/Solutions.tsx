import React, { useMemo } from 'react';
import { useStore } from '../../store/useStore';
import { Card } from '../ui/Card';
import { KPI } from '../ui/KPI';
import { Button } from '../ui/Button';
import { SOLUTIONS } from '../../utils/constants';
import { fmtShort, fmtIDR } from '../../utils/formatters';
import { calcRecommendation, calcSolutionScores, counts } from '../../utils/calculations';
import { Radar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

export function Solutions() {
  const state = useStore();
  const reco = useMemo(() => calcRecommendation(state), [state]);
  const scores = useMemo(() => calcSolutionScores(state), [state]);
  const c = counts(state);

  const radarData = {
    labels: ['Kelayakan', 'Risiko (rendah=baik)', 'Keterjangkauan', 'Opex Rendah', 'Nilai Manfaat'],
    datasets: (['A', 'B', 'C'] as const).map((k) => ({
      label: `Opsi ${k}`,
      data: [scores[k].feas, 100 - scores[k].risk, scores[k].afford, scores[k].lowOpex, scores[k].value],
      borderColor: k === 'A' ? '#4C8DFF' : k === 'B' ? '#E9B949' : '#39C4F0',
      backgroundColor: (k === 'A' ? '#4C8DFF' : k === 'B' ? '#E9B949' : '#39C4F0') + '33',
      pointBackgroundColor: k === 'A' ? '#4C8DFF' : k === 'B' ? '#E9B949' : '#39C4F0',
      borderWidth: 2,
      fill: true,
    })),
  };

  return (
    <div>
      <div className="mb-4 text-sm text-gray-600">
        Tiga pendekatan solusi dievaluasi berdasarkan kondisi aktual klien — <b>bukan target penjualan</b>.
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <KPI label="Rekomendasi Engine" value={`Option ${reco.rec}`} sub={`damage rate ${Math.round(reco.damageRate * 100)}%`} accent="gold" />
        <KPI label="Damage Rate" value={`${Math.round(reco.damageRate * 100)}%`} sub={`${c.damaged} dari ${c.unit} unit`} />
        <KPI label="Kondisi Hardware" value={(state.discovery.hwCondition || '').split(' – ')[0]} />
        <KPI label="Opsi Dipilih User" value={state.solution.selectedOption ? `Option ${state.solution.selectedOption}` : 'belum dipilih'} />
      </div>

      <div className="bg-blue-50 border-l-4 border-blue p-4 rounded-r-lg mb-6">
        <b>Alasan rekomendasi engine:</b>
        <ul className="mt-2 ml-4 list-disc text-sm">
          {reco.reasons.map((r, i) => <li key={i}>{r}</li>)}
        </ul>
        {reco.financialNote === 'neg' && (
          <p className="mt-2 text-sm"><b>Catatan finansial:</b> ROI simulasi negatif — pertimbangkan pilot project.</p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {SOLUTIONS.map((o) => {
          const snap = reco.snap[o.id as 'A' | 'B' | 'C'];
          const isSel = state.solution.selectedOption === o.id;
          const isRec = reco.rec === o.id;
          return (
            <div key={o.id} className={`relative border-2 rounded-xl bg-white p-4 ${isSel ? 'border-blue bg-blue-50' : 'border-gray-200'}`}>
              {isRec && (
                <span className="absolute -top-3 right-3 bg-gold-100 text-gold-800 text-xs font-bold px-2 py-1 rounded">
                  Rekomendasi Engine
                </span>
              )}
              <h4 className="font-bold text-sm mb-1">{o.name}</h4>
              <div className="text-xs text-gray-500 mb-2">{o.tagline}</div>
              <ul className="text-xs text-gray-600 ml-4 list-disc mb-3">
                {o.scope.slice(0, 5).map((s, i) => <li key={i}>{s}</li>)}
              </ul>
              <div className="flex gap-2 flex-wrap text-xs mb-3">
                <span className="bg-gray-100 px-2 py-1 rounded">One-time: <b>{fmtShort(snap.oneTime)}</b></span>
                <span className="bg-gray-100 px-2 py-1 rounded">Monthly: <b>{fmtShort(snap.monthly)}</b></span>
                <span className="bg-gray-100 px-2 py-1 rounded">Risk: <b>{o.riskL}</b></span>
              </div>
              <Button
                variant={isSel ? 'ghost' : 'gold'}
                size="sm"
                className="w-full"
                onClick={() => useStore.getState().selectOption(o.id as 'A' | 'B' | 'C')}
              >
                {isSel ? '✓ Opsi aktif' : 'Gunakan Opsi ini'}
              </Button>
            </div>
          );
        })}
      </div>

      <Card title="Skor Multi-Dimensi (0–100)">
        <div className="grid grid-cols-2 gap-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-navy-800 text-white">
                <tr>
                  <th className="p-2 text-left">Dimensi</th>
                  <th className="p-2 text-right">A</th>
                  <th className="p-2 text-right">B</th>
                  <th className="p-2 text-right">C</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Kelayakan Teknis', 'feas', 'feasLabel'],
                  ['Risiko Implementasi', 'risk', 'riskLabel'],
                  ['Keterjangkauan Biaya', 'afford', ''],
                  ['Opex Rendah', 'lowOpex', ''],
                  ['Nilai Manfaat', 'value', ''],
                ].map(([label, key, labelKey]) => (
                  <tr key={label} className="border-b">
                    <td className="p-2 font-bold">{label}</td>
                    {(['A', 'B', 'C'] as const).map((k) => (
                      <td key={k} className="p-2 text-right">
                        {scores[k][key as 'feas']}
                        {labelKey && (
                          <span className="ml-1 text-xs bg-green-100 text-green-800 px-1 rounded">
                            {scores[k][labelKey as 'feasLabel']}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="h-64">
            <Radar
              data={radarData}
              options={{
                plugins: { legend: { position: 'bottom' } },
                scales: { r: { min: 0, max: 100, ticks: { stepSize: 25 } } },
              }}
            />
          </div>
        </div>
      </Card>

      <Card title="Perbandingan Opsi">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-800 text-white">
              <tr>
                <th className="p-2 text-left">Kriteria</th>
                {SOLUTIONS.map((o) => <th key={o.id} className="p-2 text-right">{o.id}</th>)}
              </tr>
            </thead>
            <tbody>
              <tr className="border-b">
                <td className="p-2 font-bold">Technical Feasibility</td>
                {SOLUTIONS.map((o) => <td key={o.id} className="p-2 text-right">{Math.round(reco.feas[o.id as 'A' | 'B' | 'C'] * 100)}%</td>)}
              </tr>
              <tr className="border-b">
                <td className="p-2 font-bold">Initial Investment</td>
                {SOLUTIONS.map((o) => <td key={o.id} className="p-2 text-right">{fmtIDR(reco.snap[o.id as 'A' | 'B' | 'C'].oneTime)}</td>)}
              </tr>
              <tr className="border-b">
                <td className="p-2 font-bold">Monthly Cost</td>
                {SOLUTIONS.map((o) => <td key={o.id} className="p-2 text-right">{fmtIDR(reco.snap[o.id as 'A' | 'B' | 'C'].monthly)}</td>)}
              </tr>
              <tr className="border-b">
                <td className="p-2 font-bold">Implementation Risk</td>
                {SOLUTIONS.map((o) => <td key={o.id} className="p-2 text-right">{o.riskL}</td>)}
              </tr>
              <tr>
                <td className="p-2 font-bold">Expected Business Value</td>
                {SOLUTIONS.map((o) => <td key={o.id} className="p-2 text-right">{Math.round(o.valueMult * 100)}%</td>)}
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}