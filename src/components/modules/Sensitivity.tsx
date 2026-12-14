import React, { useMemo } from 'react';
import { useStore } from '../../store/useStore';
import { Card } from '../ui/Card';
import { KPI } from '../ui/KPI';
import { Button } from '../ui/Button';
import { SENS_PARAMS, SENS_CASES } from '../../utils/constants';
import { fmtIDR, fmtPct, fmtN } from '../../utils/formatters';
import { calcSensitivity } from '../../utils/calculations';

export function Sensitivity() {
  const state = useStore();
  const { updateSens } = useStore();
  const sv = useMemo(() => calcSensitivity(state), [state]);

  const maxD = Math.max(...sv.torn.map((x) => x.dRoi), 1);

  return (
    <div>
      <div className="mb-4 text-sm text-gray-600">
        Geser slider untuk menguji asumsi — hasil berubah <b>real-time</b>.
      </div>

      <Card title="Kasus Simulasi">
        <div className="flex gap-2 mb-4">
          {Object.entries(SENS_CASES).map(([k, v]) => (
            <Button key={k} variant="ghost" size="sm" onClick={() => {
              Object.entries(v.v).forEach(([key, val]) => updateSens(key, val));
            }}>
              {v.l}
            </Button>
          ))}
        </div>
        <div className="space-y-3">
          {SENS_PARAMS.map((p) => (
            <div key={p.id} className="grid grid-cols-[220px_1fr_80px] gap-3 items-center pb-2 border-b border-dashed">
              <label className="text-sm font-semibold text-gray-700">{p.l}</label>
              <input
                type="range"
                min={p.min}
                max={p.max}
                step={1}
                value={state.sens[p.id]}
                onChange={(e) => updateSens(p.id, Number(e.target.value))}
                className="w-full accent-gold"
              />
              <div className="text-sm font-bold text-navy-900 text-right">{state.sens[p.id]}%</div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <KPI label="Client ROI" value={fmtPct(sv.roi.roiPct, 0)} accent={sv.roi.roiPct >= 0 ? 'green' : 'red'} />
        <KPI label="Client Payback" value={sv.roi.payback ? `${sv.roi.payback} bln` : `≥ ${sv.roi.months} bln`} accent="gold" />
        <KPI label="TOHO Gross Margin" value={fmtPct(sv.toho.gmTotal, 0)} />
        <KPI label="MRR" value={fmtIDR(sv.toho.mrr)} />
        <KPI label="Break-even" value={`${fmtN(sv.toho.beCustomers, 1)} cust`} accent="purple" />
      </div>

      <Card title="Tornado — Variabel Paling Sensitif">
        <div className="space-y-2">
          {sv.torn.map((x) => {
            const w = Math.max(4, (x.dRoi / maxD) * 100);
            return (
              <div key={x.id} className="grid grid-cols-[180px_1fr_70px] gap-3 items-center text-sm">
                <span>{x.l}</span>
                <div>
                  <div
                    className={`h-4 rounded ${x.dir === 'cost' ? 'bg-red-600' : 'bg-blue'}`}
                    style={{ width: `${w}%` }}
                  />
                </div>
                <span className="text-right font-mono">±{x.dRoi.toFixed(0)} pt</span>
              </div>
            );
          })}
        </div>
        <div className="mt-4 text-xs text-gray-500">
          Bar terpanjang = variabel paling kritis. <span className="inline-block w-3 h-3 bg-blue rounded mr-1"></span>manfaat <span className="inline-block w-3 h-3 bg-red-600 rounded mr-1"></span>biaya
        </div>
      </Card>

      {sv.roi.roiPct < 0 ? (
        <div className="bg-red-100 border-l-4 border-red p-4 rounded-r-lg">
          <b>ROI negatif.</b> Variabel paling berdampak: {sv.torn.slice(0, 3).map((x) => x.l).join(', ')}.
          Kurangi scope, validasi baseline, atau mulai pilot project.
        </div>
      ) : (
        <div className="bg-green-100 border-l-4 border-green p-4 rounded-r-lg">
          <b>ROI positif.</b> Rentang dampak variabel terbesar ±{sv.torn[0]?.dRoi.toFixed(0)} poin ROI.
          Uji juga <b>Worst Case</b> sebelum menyajikan ke klien.
        </div>
      )}
    </div>
  );
}