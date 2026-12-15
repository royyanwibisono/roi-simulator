import { useMemo } from 'react';
import { useStore } from '../../store/useStore';
import { Card } from '../ui/Card';
import { KPI } from '../ui/KPI';
import { LearnPanel } from '../ui/LearnPanel';
import { SENS_CASES, SENS_PARAMS } from '../../utils/constants';
import { calcSensitivity } from '../../utils/calculations';
import { fmtIDR, fmtN, fmtPct } from '../../utils/formatters';

export function Sensitivity() {
  const store = useStore();
  const { sens, updateSens, applySensCase } = store;
  const sv = useMemo(() => calcSensitivity(store), [store]);

  const maxImpact = Math.max(...sv.torn.map((t) => t.dRoi), 1);
  const topDrivers = sv.torn.slice(0, 3);

  return (
    <div>
      <p className="mb-4 max-w-[900px] text-[13px] text-ink-soft">
        Geser slider untuk menguji asumsi — hasil berubah <b className="text-navy-900">real-time</b>. Slider adalah
        posisi relatif terhadap nilai dasar (100%).
      </p>

      <Card
        title="Kasus Simulasi"
        hint="preset rentang — base, best, worst"
        actions={
          <div className="flex flex-wrap gap-2">
            {Object.entries(SENS_CASES).map(([key, value]) => (
              <button
                key={key}
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => applySensCase(value.v)}
              >
                {value.l}
              </button>
            ))}
          </div>
        }
      >
        <div className="grid gap-2.5 lg:grid-cols-2">
          {SENS_PARAMS.map((p) => {
            const value = sens[p.id] ?? p.d;
            return (
              <div
                key={p.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b border-dashed border-line pb-2 last:border-0 lg:border-0 lg:pb-0"
              >
                <label className="text-[13px] font-semibold text-ink" htmlFor={`sens-${p.id}`}>
                  {p.l}
                </label>
                <output className="font-num text-[13px] font-bold text-navy-900" htmlFor={`sens-${p.id}`}>
                  {value}%
                </output>
                <input
                  id={`sens-${p.id}`}
                  className="slider col-span-2"
                  type="range"
                  min={p.min}
                  max={p.max}
                  step={1}
                  value={value}
                  onChange={(e) => updateSens(p.id, Number(e.target.value))}
                />
              </div>
            );
          })}
        </div>
      </Card>

      <div className="mb-4 grid grid-cols-2 gap-3.5 lg:grid-cols-5">
        <KPI
          label="Client ROI"
          value={fmtPct(sv.roi.roiPct, 0)}
          accent={sv.roi.roiPct >= 0 ? 'green' : 'red'}
        />
        <KPI
          label="Client Payback"
          value={sv.roi.payback ? `${sv.roi.payback} bln` : `≥ ${sv.roi.months} bln`}
          accent="gold"
        />
        <KPI label="TOHO Gross Margin" value={fmtPct(sv.toho.gmTotal, 0)} />
        <KPI label="MRR" value={fmtIDR(sv.toho.mrr)} />
        <KPI label="Break-even" value={`${fmtN(sv.toho.beCustomers, 1)} cust`} accent="purple" />
      </div>

      <Card
        title="Tornado — Variabel Paling Sensitif"
        hint="pergeseran ±20%: bar = ROI klien, kolom = MRR bulan ke-36"
      >
        <div className="space-y-2">
          {sv.torn.map((row) => (
            <div key={row.id} className="grid grid-cols-[minmax(0,190px)_1fr_auto] items-center gap-3 text-[13px]">
              <span className="truncate text-ink-soft" title={row.l}>
                {row.l}
              </span>
              {row.dRoi > 0 ? (
                <div
                  className={`h-3.5 rounded ${row.dir === 'cost' ? 'bg-neg' : 'bg-blue'}`}
                  style={{ width: `${Math.max(4, (row.dRoi / maxImpact) * 100)}%` }}
                  title={`${row.dRoi.toFixed(0)} poin ROI klien`}
                />
              ) : (
                <span className="text-2xs italic text-ink-muted">
                  tidak memengaruhi ROI klien
                </span>
              )}
              <span className="font-num font-semibold text-navy-900">
                ±{row.dRoi.toFixed(0)} pt
                <span className="ml-2 text-2xs font-normal text-ink-muted">
                  MRR&nbsp;B36 ±{fmtIDR(row.dMrr)}
                </span>
              </span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-2xs text-ink-muted">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded bg-blue" /> manfaat
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded bg-neg" /> biaya
          </span>
          <span>Bar terpanjang = variabel paling kritis bagi ROI klien.</span>
          <span>
            MRR B36 = rentang MRR pada bulan ke-36 proyeksi. Parameter TOHO (growth, churn, operational cost) tidak
            mengubah ROI klien, hanya model bisnis TOHO — lihat kolomnya.
          </span>
        </div>
      </Card>

      {sv.roi.roiPct < 0 ? (
        <div className="banner banner-err">
          <span>
            <b>ROI negatif.</b> Variabel paling berdampak: {topDrivers.map((t) => t.l).join(', ')}. Kurangi scope,
            validasi baseline, atau mulai dari pilot project.
          </span>
        </div>
      ) : (
        <div className="banner banner-info">
          <span>
            <b>ROI positif.</b> Rentang dampak variabel terbesar ±{sv.torn[0]?.dRoi.toFixed(0) ?? 0} poin ROI. Uji juga{' '}
            <b>Worst Case</b> sebelum menyajikan ke klien.
          </span>
        </div>
      )}

      <Card title="Kasus Terburuk & Terbaik" bodyClassName="p-0">
        <div className="overflow-x-auto">
          <table className="tbl min-w-[560px]">
            <thead>
              <tr>
                <th>Parameter</th>
                <th className="r">Slider saat ini</th>
                <th className="r">ROI pada +20%</th>
                <th className="r">ROI pada −20%</th>
              </tr>
            </thead>
            <tbody>
              {sv.torn.slice(0, 6).map((row) => (
                <tr key={row.id}>
                  <th className="!text-left font-bold text-navy-900">{row.l}</th>
                  <td className="r">{sens[row.id] ?? 100}%</td>
                  <td className="r">{fmtPct(row.rUp, 0)}</td>
                  <td className="r">{fmtPct(row.rDn, 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <LearnPanel contentKey="lcSens" title="Membaca Sensitivity Analysis" />
    </div>
  );
}
