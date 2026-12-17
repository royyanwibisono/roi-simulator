import { useMemo } from 'react';
import { Bar, Chart, Doughnut } from 'react-chartjs-2';
import type { ChartOptions } from 'chart.js';
import { useStore } from '../../store/useStore';
import { useResolvedTheme } from '../../store/useTheme';
import { Card } from '../ui/Card';
import { KPI } from '../ui/KPI';
import { Input } from '../ui/Input';
import { LearnPanel } from '../ui/LearnPanel';
import { OfferedProducts } from '../ui/OfferedProducts';
import { ConfidenceChip } from '../ui/Chip';
import { BENEFIT_DEFS, COVERAGE_DEF, PERIODS, PRODUCT_SEGMENT_LABEL, SCENARIOS } from '../../utils/constants';
import type { BenefitDef, Confidence, SolutionOption } from '../../utils/constants';
import { calcROI, offeredCounts, roiScenarioList } from '../../utils/calculations';
import { fmtIDR, fmtPct } from '../../utils/formatters';
import { chartPalette, compactLegend, moneyAxis, percentAxis } from '../../utils/charts';
import type { BarLineData } from '../../utils/charts';

const CONFIDENCE_LEVELS: Confidence[] = ['high', 'medium', 'low'];
const SHORT_LABEL: Record<string, string> = { 'Reduced ': '', 'Improved ': '', 'Better ': '' };

function shortenBenefit(label: string): string {
  return Object.keys(SHORT_LABEL).reduce((acc, prefix) => acc.replace(prefix, ''), label);
}

export function ROI() {
  const store = useStore();
  const palette = chartPalette(useResolvedTheme());
  const { roi, solution, updateROI } = store;
  const r = useMemo(() => calcROI(store), [store]);
  const scenarioResults = useMemo(() => roiScenarioList(store), [store]);
  const activeOption: SolutionOption = solution.selectedOption ?? 'B';
  const oc = offeredCounts(store);

  const cashData: BarLineData = {
    labels: r.cash.map((row) => `B${row.m}`),
    datasets: [
      {
        label: 'Net cash flow',
        data: r.cash.map((row) => Math.round(row.net)),
        backgroundColor: r.cash.map((row) => (row.net >= 0 ? palette.pos : palette.neg)),
        borderRadius: 2
      },
      {
        label: 'Cumulative',
        data: r.cash.map((row) => Math.round(row.cum)),
        type: 'line' as const,
        borderColor: palette.gold,
        backgroundColor: 'transparent',
        tension: 0.3,
        pointRadius: 2,
        borderWidth: 2
      }
    ]
  };

  const benefitIds = Object.keys(r.benefitShare);
  const benefitData = {
    labels: benefitIds.map((id) => BENEFIT_DEFS.find((b) => b.id === id)?.l ?? id),
    datasets: [
      {
        data: benefitIds.map((id) => Math.round(r.benefitShare[id] * 100)),
        backgroundColor: palette.multi,
        borderWidth: 0
      }
    ]
  };

  const scenarioData = {
    labels: scenarioResults.map((s) => s.label),
    datasets: [
      {
        label: 'ROI %',
        data: scenarioResults.map((s) => Math.round(s.roiPct)),
        backgroundColor: scenarioResults.map((s) => (s.roiPct >= 0 ? palette.pos : palette.neg)),
        borderRadius: 3
      }
    ]
  };

  const cashOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: compactLegend,
    scales: { y: moneyAxis }
  };

  const scenarioOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: percentAxis }
  };

  const donutOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '52%',
    plugins: { legend: { ...compactLegend.legend, position: 'right' } }
  };

  const updateBenefit = (def: BenefitDef, patch: Record<string, unknown>) => {
    updateROI('b', { ...roi.b, [def.id]: { ...roi.b[def.id], ...patch } });
  };

  const setCoverage = (index: number, value: number) => {
    const coverage = { ...roi.coverage };
    coverage[activeOption] = [...(coverage[activeOption] ?? COVERAGE_DEF[activeOption])];
    coverage[activeOption][index] = value;
    updateROI('coverage', coverage);
  };

  return (
    <div>
      <p className="mb-4 max-w-[900px] text-[13px] text-ink-soft">
        Mengukur manfaat finansial bagi <b className="text-heading">KLIEN</b> — terpisah dari profit TOHO. Setiap
        kategori manfaat memerlukan baseline, persentase improvement, sumber data, dan tingkat keyakinan.
      </p>

      <OfferedProducts className="mb-4" />

      {oc.unit === 0 && (
        <div className="banner banner-info">
          <span>
            Tidak ada <b>GPS Kendaraan</b> atau <b>GPS Alat Berat</b> yang ditawarkan — manfaat untuk kedua produk itu
            otomatis dinonaktifkan dari perhitungan ROI. Aktifkan produknya di Cost Estimation bila relevan.
          </span>
        </div>
      )}

      <Card title="Parameter Simulasi">
        <div className="grid gap-4 lg:grid-cols-2">
          <div>
            <span className="lbl">Simulation Period</span>
            <div className="seg">
              {PERIODS.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`seg-btn ${roi.period === p ? 'seg-btn-on' : ''}`}
                  aria-pressed={roi.period === p}
                  onClick={() => updateROI('period', p)}
                >
                  {p} bln
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="lbl">Scenario (multiplier persentase manfaat)</span>
            <div className="seg flex-wrap">
              {Object.entries(SCENARIOS).map(([key, value]) => (
                <button
                  key={key}
                  type="button"
                  className={`seg-btn ${roi.scenario === key ? 'seg-btn-on' : ''}`}
                  aria-pressed={roi.scenario === key}
                  title={value.desc}
                  onClick={() => updateROI('scenario', key)}
                >
                  {value.label} ×{value.mult}
                </button>
              ))}
            </div>
          </div>
          <Input
            label="Discount Rate (%) — tahunan, untuk NPV"
            type="number"
            min={0}
            max={50}
            value={roi.discountRate}
            onChange={(e) => updateROI('discountRate', Number(e.target.value))}
          />
          <label className="flex items-start gap-2 self-end text-[13px] text-ink-soft">
            <input
              type="checkbox"
              className="mt-1 accent-blue"
              checked={roi.rampUp}
              onChange={(e) => updateROI('rampUp', e.target.checked)}
            />
            <span>
              Terapkan ramp-up 3 bulan pertama (50% → 75% → 100%)
              <span className="mt-0.5 block text-2xs text-ink-muted">
                Manfaat tidak langsung penuh karena perubahan proses butuh waktu.
              </span>
            </span>
          </label>
        </div>
      </Card>

      <Card
        title="Cakupan Manfaat per Opsi (Coverage)"
        hint="berapa persen potensi manfaat yang benar-benar terwujud pada tiap opsi"
      >
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span className="chip chip-blue">Opsi {activeOption} aktif</span>
          <p className="text-2xs text-ink-muted">
            Perhitungan ROI memakai cakupan <b>Opsi {activeOption}</b> (opsi aktif di Solution Mapping). Nilai
            ×cakupan tampil di kolom “Cov” pada tabel manfaat.
          </p>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFIT_DEFS.map((b, i) => (
            <Input
              key={b.id}
              label={`${shortenBenefit(b.l)} (%)`}
              type="number"
              min={0}
              max={100}
              value={roi.coverage[activeOption]?.[i] ?? 100}
              onChange={(e) => setCoverage(i, Number(e.target.value))}
            />
          ))}
        </div>

        <label className="mt-3 flex items-start gap-2 text-[13px] text-ink-soft">
          <input
            type="checkbox"
            className="mt-1 accent-blue"
            checked={roi.b.visibility?.monetize ?? false}
            onChange={(e) => {
              const visibility = BENEFIT_DEFS.find((def) => def.id === 'visibility');
              if (visibility) updateBenefit(visibility, { monetize: e.target.checked });
            }}
          />
          <span>
            Monetisasi “Improved Asset Visibility”
            <span className="mt-0.5 block text-2xs text-ink-muted">
              Hanya aktifkan bila ada dasar konversi terverifikasi — default tetap non-finansial.
            </span>
          </span>
        </label>
      </Card>

      <Card title="Business Benefit Calculation" bodyClassName="p-0">
        <div className="overflow-x-auto">
          <table className="tbl min-w-[860px]">
            <thead>
              <tr>
                <th className="w-12">Aktif</th>
                <th>Manfaat &amp; Formula</th>
                <th className="w-[320px]">Baseline &amp; Konversi</th>
                <th className="r">Cov</th>
                <th className="r">Per Bulan</th>
                <th className="r">Confidence</th>
              </tr>
            </thead>
            <tbody>
              {BENEFIT_DEFS.map((b) => {
                const st = roi.b[b.id];
                const row = r.ben.find((x) => x.id === b.id);
                return (
                  <tr key={b.id} className={row && !row.eligible ? 'opacity-60' : ''}>
                    <td className="text-center">
                      <input
                        type="checkbox"
                        className="accent-blue"
                        checked={st?.en ?? false}
                        aria-label={`Aktifkan ${b.l}`}
                        onChange={(e) => updateBenefit(b, { en: e.target.checked })}
                      />
                    </td>
                    <td>
                      <b className="text-heading">{b.l}</b>
                      {b.nonFin && <span className="ml-2 chip chip-teal">Non-Finansial</span>}
                      {b.segments && b.segments.length > 0 && (
                        <span
                          className={`ml-2 chip ${row?.eligible ? 'chip-blue' : 'chip-amber'}`}
                          title="Produk yang dapat mewujudkan manfaat ini"
                        >
                          {row?.eligible
                            ? b.segments.map((seg) => PRODUCT_SEGMENT_LABEL[seg]).join(' / ')
                            : `Tidak dihitung — butuh ${b.segments
                                .map((seg) => PRODUCT_SEGMENT_LABEL[seg])
                                .join(' atau ')}`}
                        </span>
                      )}
                      <div className="mt-0.5 text-2xs text-ink-muted">{b.formula}</div>
                    </td>
                    <td>
                      {b.fields.map((field) => (
                        <div key={field.k} className="mb-1.5 last:mb-0">
                          <span className="block text-2xs text-ink-muted">{field.l}</span>
                          {field.t === 'area' ? (
                            <textarea
                              className="inp min-h-[54px] text-2xs"
                              value={String(st?.f?.[field.k] ?? '')}
                              onChange={(e) => updateBenefit(b, { f: { ...st?.f, [field.k]: e.target.value } })}
                            />
                          ) : (
                            <input
                              type="number"
                              className="inp inp-num py-1.5 text-2xs"
                              value={Number(st?.f?.[field.k] ?? 0)}
                              onChange={(e) => updateBenefit(b, { f: { ...st?.f, [field.k]: Number(e.target.value) } })}
                            />
                          )}
                        </div>
                      ))}
                    </td>
                    <td className="r">{row ? Math.round(row.cov * 100) : 100}%</td>
                    <td className="r font-bold text-heading">{row && row.monthly > 0 ? fmtIDR(row.monthly) : '—'}</td>
                    <td className="r">
                      <select
                        className="rounded-md border border-line bg-surface px-1.5 py-1 text-2xs"
                        value={st?.conf ?? 'medium'}
                        aria-label={`Confidence ${b.l}`}
                        onChange={(e) => updateBenefit(b, { conf: e.target.value })}
                      >
                        {CONFIDENCE_LEVELS.map((level) => (
                          <option key={level} value={level}>
                            {level.toUpperCase()}
                          </option>
                        ))}
                      </select>
                      <div className="mt-1 flex justify-end">
                        <ConfidenceChip conf={st?.conf ?? 'medium'} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4}>Total manfaat monetisasi per bulan</td>
                <td className="r">{fmtIDR(r.benMonthlyTotal)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>

      <p className="mb-3 text-2xs text-ink-muted">
        Nilai biaya diambil dari Cost Estimation: One-Time Cost {fmtIDR(r.cost.oneTime)} + Monthly Recurring{' '}
        {fmtIDR(r.cost.monthly)} × {r.months} bln = <b className="text-heading">{fmtIDR(r.cost.oneTime + r.cost.monthly * r.months)}</b>.
        Model {r.model.toUpperCase()} membagi pembayaran menjadi Initial Investment {fmtIDR(r.initial)} + Monthly Cost{' '}
        {fmtIDR(r.monthly)} × {r.months} bln = <b className="text-heading">{fmtIDR(r.tco)}</b>.
      </p>

      <div className="mb-4 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <KPI label="Initial Investment" value={fmtIDR(r.initial)} sub={`${r.model.toUpperCase()} · dibayar di awal`} />
        <KPI label="TCO" value={fmtIDR(r.tco)} sub={`${r.months} bulan`} accent="purple" />
        <KPI label="Total Benefit" value={fmtIDR(r.totalBenefit)} sub="selama periode" accent="teal" />
        <KPI label="Net Benefit" value={fmtIDR(r.netBenefit)} sub="benefit − TCO" accent="green" />
        <KPI
          label="ROI"
          value={fmtPct(r.roiPct, 0)}
          sub={SCENARIOS[r.scenario].label}
          accent={r.roiPct >= 0 ? 'green' : 'red'}
        />
        <KPI
          label="Payback"
          value={r.payback ? `${r.payback} bulan` : `≥ ${r.months} bln`}
          sub={r.ramp ? 'dengan ramp-up' : 'tanpa ramp-up'}
          accent="gold"
        />
        <KPI label="NPV" value={fmtIDR(r.npv)} sub={`@ ${fmtPct(roi.discountRate, 0)} per tahun`} />
        <KPI
          label="Monthly Cost"
          value={fmtIDR(r.monthly)}
          sub={
            r.model === 'capex'
              ? 'biaya berjalan'
              : `termasuk amortisasi ${fmtIDR((r.monthly - r.cost.monthly) * r.months)}`
          }
        />
      </div>

      {r.roiPct < 0 && (
        <div className="banner banner-err">
          <span>
            <b>ROI negatif.</b> Pertimbangkan: kurangi scope, validasi baseline manfaat, negosiasi subscription, atau
            mulai dari pilot project.
          </span>
        </div>
      )}
      {r.payback === null && r.roiPct >= 0 && (
        <div className="banner banner-warn">
          <span>
            <b>Payback tidak tercapai dalam {r.months} bulan.</b> Perpanjang periode simulasi atau turunkan scope.
          </span>
        </div>
      )}

      <Card title="Cash Flow & Payback">
        <div className="h-[260px]">
          <Chart<'bar' | 'line'> type="bar" data={cashData} options={cashOptions} />
        </div>
        <p className="mt-2 text-2xs text-ink-muted">
          Payback = bulan pertama cumulative net cash flow mencapai ≥ 0. Ramp-up (bila aktif) menunda titik ini secara
          realistis.
        </p>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Komposisi Manfaat">
          <div className="h-[250px]">
            {benefitIds.length ? (
              <Doughnut data={benefitData} options={donutOptions} />
            ) : (
              <p className="text-[13px] text-ink-muted">
                Belum ada manfaat yang menghasilkan nilai — isi baseline pada tabel manfaat.
              </p>
            )}
          </div>
        </Card>
        <Card title="ROI per Skenario">
          <div className="h-[250px]">
            <Bar data={scenarioData} options={scenarioOptions} />
          </div>
          <p className="mt-2 text-2xs text-ink-muted">
            Skenario hanya mengskalakan persentase improvement, bukan biaya. Sajikan Conservative sebagai rentang bawah.
          </p>
        </Card>
      </div>

      <LearnPanel contentKey="roi" title="ROI Klien — Formula & Contoh" />
    </div>
  );
}
