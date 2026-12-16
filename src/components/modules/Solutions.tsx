import { useMemo } from 'react';
import { Radar } from 'react-chartjs-2';
import type { ChartOptions } from 'chart.js';
import { useStore } from '../../store/useStore';
import { useResolvedTheme } from '../../store/useTheme';
import { Card } from '../ui/Card';
import { KPI } from '../ui/KPI';
import { LearnPanel } from '../ui/LearnPanel';
import { OfferedProducts } from '../ui/OfferedProducts';
import { SOLUTIONS } from '../../utils/constants';
import type { SolutionOption } from '../../utils/constants';
import { calcRecommendation, calcSolutionScores, counts } from '../../utils/calculations';
import { fmtIDR, fmtShort } from '../../utils/formatters';
import { chartPalette, compactLegend } from '../../utils/charts';

const OPTIONS: SolutionOption[] = ['A', 'B', 'C'];

const RADAR_OPTIONS: ChartOptions<'radar'> = {
  plugins: compactLegend,
  scales: { r: { min: 0, max: 100, ticks: { stepSize: 25, backdropColor: 'transparent' } } }
};

const SCORE_ROWS: Array<{ label: string; key: 'feas' | 'risk' | 'afford' | 'lowOpex' | 'value'; labelKey?: 'feasLabel' | 'riskLabel' }> = [
  { label: 'Kelayakan Teknis', key: 'feas', labelKey: 'feasLabel' },
  { label: 'Risiko Implementasi', key: 'risk', labelKey: 'riskLabel' },
  { label: 'Keterjangkauan Biaya', key: 'afford' },
  { label: 'Opex Rendah', key: 'lowOpex' },
  { label: 'Nilai Manfaat (dengan cakupan)', key: 'value' }
];

export function Solutions() {
  const store = useStore();
  const palette = chartPalette(useResolvedTheme());
  const { discovery, solution, selectOption, setModule } = store;
  const reco = useMemo(() => calcRecommendation(store), [store]);
  const scores = useMemo(() => calcSolutionScores(store), [store]);
  const c = counts(store);
  const selected = solution.selectedOption;

  const radarData = {
    labels: ['Kelayakan', 'Risiko (rendah=baik)', 'Keterjangkauan', 'Opex Rendah', 'Nilai Manfaat'],
    datasets: OPTIONS.map((k) => ({
      label: `Opsi ${k}`,
      data: [scores[k].feas, 100 - scores[k].risk, scores[k].afford, scores[k].lowOpex, scores[k].value],
      borderColor: palette.options[k],
      backgroundColor: `${palette.options[k]}33`,
      pointBackgroundColor: palette.options[k],
      borderWidth: 2,
      fill: true
    }))
  };

  return (
    <div>
      <p className="mb-4 max-w-[900px] text-[13px] text-ink-soft">
        Tiga pendekatan solusi dievaluasi berdasarkan kondisi aktual klien — <b className="text-heading">bukan target
        penjualan</b>. Opsi dengan nilai kontrak tertinggi tidak otomatis direkomendasikan.
      </p>

      <OfferedProducts className="mb-4" />

      <div className="mb-4 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <KPI
          label="Rekomendasi Engine"
          value={`Option ${reco.rec}`}
          sub={`berbasis damage rate ${Math.round(reco.damageRate * 100)}% & kebutuhan fitur`}
          accent="gold"
        />
        <KPI
          label="Damage Rate (estimasi)"
          value={`${Math.round(reco.damageRate * 100)}%`}
          sub={`${c.damaged} dari ${c.unit} unit`}
        />
        <KPI
          label="Kondisi Hardware"
          value={<span className="text-base">{String(discovery.hwCondition || '—').split(' – ')[0]}</span>}
          sub={discovery.connCondition ? `konektivitas: ${String(discovery.connCondition).split(' – ')[0]}` : '—'}
        />
        <KPI
          label="Opsi Dipilih User"
          value={<span className="text-base">{selected ? `Option ${selected}` : 'belum dipilih'}</span>}
          sub="dapat override rekomendasi"
        />
      </div>

      <div className="banner banner-info">
        <div>
          <b>Alasan rekomendasi engine</b>
          <ul className="ml-4 mt-1.5 list-disc space-y-1">
            {reco.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
          {reco.financialNote === 'neg' && (
            <p className="mt-2">
              <b>Catatan finansial:</b> ROI simulasi negatif — pertimbangkan pilot project / assessment lebih lanjut
              sebelum komitmen penuh.
            </p>
          )}
          {reco.financialNote === 'long' && (
            <p className="mt-2">
              <b>Catatan finansial:</b> payback lebih dari 18 bulan — pertimbangkan implementasi bertahap untuk
              menurunkan investasi awal.
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {SOLUTIONS.map((option) => {
          const snap = reco.snap[option.id];
          const isSelected = selected === option.id;
          const isRecommended = reco.rec === option.id;
          return (
            <article
              key={option.id}
              className={`relative flex flex-col rounded-card border-2 bg-surface p-4 ${
                isSelected ? 'border-blue bg-blue-50/40' : 'border-line'
              }`}
            >
              {isRecommended && (
                <span className="absolute -top-2.5 right-3 chip chip-gold">Rekomendasi Engine</span>
              )}
              <h4 className="pr-24 text-[13.5px] font-bold uppercase tracking-wide text-heading">{option.name}</h4>
              <p className="mt-1 text-2xs text-ink-muted">{option.tagline}</p>

              <ul className="mt-2.5 mb-3 ml-4 list-disc space-y-0.5 text-2xs text-ink-soft">
                {option.scope.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>

              <div className="mb-3 flex flex-wrap gap-1.5 text-2xs">
                <span className="rounded bg-paper px-2 py-1">
                  One-time: <b className="font-num">{fmtShort(snap.oneTime)}</b>
                </span>
                <span className="rounded bg-paper px-2 py-1">
                  Monthly: <b className="font-num">{fmtShort(snap.monthly)}</b>
                </span>
                <span className="rounded bg-paper px-2 py-1">
                  Risk: <b>{option.riskL}</b>
                </span>
              </div>

              <p className="mb-3 text-2xs leading-relaxed text-ink-muted">
                <b className="text-ink-soft">Cocok ketika:</b> {option.when}
              </p>

              <button
                type="button"
                className={`btn btn-sm mt-auto w-full ${isSelected ? 'btn-ghost' : 'btn-gold'}`}
                onClick={() => selectOption(option.id)}
                aria-pressed={isSelected}
              >
                {isSelected ? '✓ Opsi aktif — profil biaya diterapkan' : 'Gunakan Opsi ini (terapkan profil biaya)'}
              </button>
            </article>
          );
        })}
      </div>

      <Card
        title="Skor Multi-Dimensi (0–100)"
        hint="Kelayakan & risiko = kondisi lapangan; keterjangkauan & opex = normalisasi biaya; nilai = potensi manfaat × cakupan opsi"
        className="mt-4"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Dimensi</th>
                  {OPTIONS.map((k) => (
                    <th key={k} className="r">
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SCORE_ROWS.map((row) => (
                  <tr key={row.key}>
                    <th className="!text-left font-bold text-heading">{row.label}</th>
                    {OPTIONS.map((k) => (
                      <td key={k} className="r">
                        <b className="font-num">{scores[k][row.key]}</b>
                        {row.labelKey && (
                          <span className="ml-1.5">{scores[k][row.labelKey]}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <div className="h-[280px]">
              <Radar data={radarData} options={RADAR_OPTIONS} />
            </div>
            <p className="mt-2 text-2xs text-ink-muted">
              Radar: profil tiap opsi pada 5 dimensi — gunakan untuk diskusi trade-off, bukan untuk memilih opsi
              termahal.
            </p>
          </div>
        </div>
      </Card>

      <Card
        title="Perbandingan Opsi"
        hint="Technical feasibility & business value = skor relatif; biaya dihitung dari profil masing-masing opsi"
      >
        <div className="overflow-x-auto">
          <table className="tbl min-w-[520px]">
            <thead>
              <tr>
                <th>Kriteria</th>
                {OPTIONS.map((k) => (
                  <th key={k} className="r">
                    {k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th className="!text-left font-bold text-heading">Technical Feasibility</th>
                {OPTIONS.map((k) => (
                  <td key={k} className="r">
                    {Math.round(reco.feas[k] * 100)}%
                  </td>
                ))}
              </tr>
              <tr>
                <th className="!text-left font-bold text-heading">Initial Investment (one-time)</th>
                {OPTIONS.map((k) => (
                  <td key={k} className="r">
                    {fmtIDR(reco.snap[k].oneTime)}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="!text-left font-bold text-heading">Operational Cost (monthly)</th>
                {OPTIONS.map((k) => (
                  <td key={k} className="r">
                    {fmtIDR(reco.snap[k].monthly)}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="!text-left font-bold text-heading">Implementation Risk</th>
                {OPTIONS.map((k) => (
                  <td key={k} className="r">
                    {SOLUTIONS.find((s) => s.id === k)?.riskL}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="!text-left font-bold text-heading">Expected Business Value (relatif)</th>
                {OPTIONS.map((k) => (
                  <td key={k} className="r">
                    {Math.round((SOLUTIONS.find((s) => s.id === k)?.valueMult ?? 0) * 100)}%
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-2xs text-ink-muted">
          Cakupan manfaat opsi aktif dapat disesuaikan di modul{' '}
          <button type="button" className="font-semibold text-blue underline" onClick={() => setModule('roi')}>
            Client ROI Simulator
          </button>
          .
        </p>
      </Card>

      <LearnPanel contentKey="solutions" title="Solution Mapping" />
    </div>
  );
}
