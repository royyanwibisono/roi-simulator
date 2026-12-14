import React, { useMemo } from 'react';
import { useStore } from '../../store/useStore';
import { Card } from '../ui/Card';
import { KPI } from '../ui/KPI';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { COST_LINES, COST_GROUP_LABEL, DAMAGE_RATE, PERIODS } from '../../utils/constants';
import { fmtIDR, fmtShort } from '../../utils/formatters';
import { calcCosts, counts } from '../../utils/calculations';
import { Doughnut, Bar } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement } from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);

export function Costs() {
  const state = useStore();
  const { updateDiscovery, updateCosts } = useStore();
  const c = counts(state);
  const cost = useMemo(() => calcCosts(state), [state]);
  const months = PERIODS.includes(state.roi.period) ? state.roi.period : 12;

  const mixData = {
    labels: ['Hardware', 'Software', 'Service'],
    datasets: [{
      data: ['hardware', 'software', 'service'].map((g) =>
        Math.round(cost.byGroup[g].once + cost.byGroup[g].monthly)
      ),
      backgroundColor: ['#2E86C1', '#C9A227', '#188A5E'],
      borderWidth: 2,
    }],
  };

  const optsData = {
    labels: ['Option A', 'Option B', 'Option C'],
    datasets: [
      { label: 'One-time', data: ['A', 'B', 'C'].map((k) => optionSnapshot(state, k).oneTime), backgroundColor: '#2E86C1' },
      { label: `Monthly × ${months}`, data: ['A', 'B', 'C'].map((k) => Math.round(optionSnapshot(state, k).monthly * months)), backgroundColor: '#C9A227' },
    ],
  };

  return (
    <div>
      <div className="mb-4 text-sm text-gray-600">
        Seluruh asumsi biaya dapat diedit. Pilih <b>model bisnis</b> untuk mengubah struktur pembayaran.
      </div>

      <Card title="Jumlah Unit & Personel">
        <div className="grid grid-cols-2 gap-4">
          <Input label="Number of Vehicles" type="number" value={state.discovery.vehicles}
            onChange={(e) => updateDiscovery('vehicles', Number(e.target.value))} />
          <Input label="Number of Heavy Equipment" type="number" value={state.discovery.heavyEquipment}
            onChange={(e) => updateDiscovery('heavyEquipment', Number(e.target.value))} />
          <Input label="Number of Field Personnel" type="number" value={state.discovery.personnel}
            onChange={(e) => updateDiscovery('personnel', Number(e.target.value))} />
          <Input label="Estimasi unit rusak (damaged)" type="number" value={state.costs.damagedUnits}
            onChange={(e) => updateCosts('damagedUnits', Number(e.target.value))} />
          <Input label="Unit diganti unit baru (replacement)" type="number" value={state.costs.replacedUnits}
            onChange={(e) => updateCosts('replacedUnits', Number(e.target.value))} />
          <Input label="Unit di area blindspot" type="number" value={state.costs.blindspotUnits}
            onChange={(e) => updateCosts('blindspotUnits', Number(e.target.value))} />
        </div>
      </Card>

      <Card title="Model Bisnis">
        <div className="flex gap-2 mb-2">
          {(['capex', 'opex', 'hybrid'] as const).map((m) => (
            <button
              key={m}
              className={`px-4 py-2 text-sm font-semibold rounded-lg border ${
                state.costs.businessModel === m
                  ? 'bg-white text-navy-900 border-blue shadow'
                  : 'bg-gray-100 text-gray-600 border-gray-200'
              }`}
              onClick={() => updateCosts('businessModel', m)}
            >
              {m.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="text-xs text-gray-500">
          {state.costs.businessModel === 'capex' && 'CAPEX: seluruh one-time dibayar di awal.'}
          {state.costs.businessModel === 'opex' && 'OPEX: one-time diamortisasi ke biaya bulanan.'}
          {state.costs.businessModel === 'hybrid' && 'Hybrid: hardware di awal (CAPEX); setup/integrasi bulanan.'}
        </div>
      </Card>

      {(['hardware', 'software', 'service'] as const).map((g) => (
        <Card key={g} title={COST_GROUP_LABEL[g]}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-navy-800 text-white">
                <tr>
                  <th className="p-2">Aktif</th>
                  <th className="p-2 text-left">Item Biaya</th>
                  <th className="p-2 text-right">Harga (IDR)</th>
                  <th className="p-2 text-right">Qty</th>
                  <th className="p-2 text-right">Freq</th>
                  <th className="p-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {cost.lines.filter((l) => l.g === g).map((l) => {
                  const lineDef = COST_LINES.find((cl) => cl.id === l.id)!;
                  return (
                    <tr key={l.id} className="border-b">
                      <td className="p-2 text-center">
                        <input
                          type="checkbox"
                          checked={l.enabled}
                          onChange={(e) => updateCosts('en_' + l.id, e.target.checked)}
                        />
                      </td>
                      <td className="p-2 font-bold">{l.l}</td>
                      <td className="p-2">
                        <input
                          type="number"
                          className="w-32 px-2 py-1 border rounded text-right text-sm"
                          value={state.costs[l.id]}
                          onChange={(e) => updateCosts(l.id, Number(e.target.value))}
                        />
                      </td>
                      <td className="p-2 text-right">{l.qty}</td>
                      <td className="p-2 text-right">
                        <span className={`text-xs px-2 py-0.5 rounded ${l.freq === 'once' ? 'bg-blue-100 text-blue-800' : 'bg-teal-100 text-teal-800'}`}>
                          {l.freq === 'once' ? 'One-time' : 'Monthly'}
                        </span>
                      </td>
                      <td className="p-2 text-right font-bold">{l.enabled ? fmtIDR(l.total) : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ))}

      <div className="grid grid-cols-4 gap-4 mb-6">
        <KPI label="One-Time Cost" value={fmtIDR(cost.oneTime)} />
        <KPI label="Monthly Recurring" value={fmtIDR(cost.monthly)} />
        <KPI label="Annual Recurring" value={fmtIDR(cost.monthly * 12)} />
        <KPI label={`TCV (${months} bln)`} value={fmtIDR(cost.oneTime + cost.monthly * months)} accent="gold" />
      </div>

      <Card title="Struktur Biaya & Perbandingan Opsi">
        <div className="grid grid-cols-2 gap-4">
          <div className="h-64">
            <Doughnut data={mixData} options={{ responsive: true, maintainAspectRatio: false, cutout: '55%' }} />
          </div>
          <div className="h-64">
            <Bar
              data={optsData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: { x: { stacked: true }, y: { stacked: true } },
              }}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}

function optionSnapshot(state: any, opt: 'A' | 'B' | 'C') {
  const c = counts(state);
  let oneTime = 0, monthly = 0;
  COST_LINES.forEach((l) => {
    const pr = l.prof[opt];
    if (!pr || !pr[0]) return;
    const val = pr.length > 1 ? pr[1] : l.def;
    const basis = l.basis;
    const qty = basis === 'flat' ? 1 : (c as any)[basis] || 0;
    if (l.freq === 'once') oneTime += val * qty;
    else monthly += val * qty;
  });
  return { oneTime, monthly };
}